import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BookDetailsPage from "../../src/pages/BookDetails";
import { getBookCatalog, getBookDetailsForBooks } from "../../src/services/OpenBookRank";
import { catalog, dune, makeEntry, seedSession, storedFavorites } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

vi.mock("../../src/services/OpenBookRank");

type DetailsMap = Awaited<ReturnType<typeof getBookDetailsForBooks>>;

beforeEach(() => {
  vi.mocked(getBookCatalog).mockReset().mockResolvedValue(catalog);
  vi.mocked(getBookDetailsForBooks)
    .mockReset()
    .mockResolvedValue(new Map([["dune", { pages: 412, hasAwards: true }]]));
});

const renderDetails = (slug: string, from?: string) =>
  renderApp(
    <>
      <Link to="/books/emma">Go to Emma</Link>
      <Routes>
        <Route path="/books/:slug" element={<BookDetailsPage />} />
        <Route path="*" element={null} />
      </Routes>
    </>,
    { route: { pathname: `/books/${slug}`, state: from ? { from } : null } },
  );

describe("BookDetails", () => {
  it("shows everything known about the book", async () => {
    renderDetails("dune");
    expect(await screen.findByText("Pages: 412")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.getByText("by Frank Herbert")).toBeInTheDocument();
    expect(screen.getByText("★★★★★ (9.0/10)")).toBeInTheDocument();
    expect(screen.getByText("Published: 1965")).toBeInTheDocument();
    expect(screen.getByText("ISBN: 9780441013593")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Cover of Dune" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View on BookRank" })).toHaveAttribute(
      "href",
      dune.url,
    );
    expect(getBookDetailsForBooks).toHaveBeenCalledExactlyOnceWith([dune]);
  });

  it("leaves out the fields that are missing", async () => {
    vi.mocked(getBookCatalog).mockResolvedValue([
      makeEntry({ slug: "draft", title: "Draft", year: undefined, score: undefined, url: "" }),
    ]);
    vi.mocked(getBookDetailsForBooks).mockResolvedValue(
      new Map([["draft", { hasAwards: false }]]),
    );
    renderDetails("draft");
    expect(await screen.findByRole("heading", { name: "Draft" })).toBeInTheDocument();
    expect(screen.getByText("Not yet rated")).toBeInTheDocument();
    expect(screen.queryByText(/Published:|ISBN:|Pages:/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View on BookRank" })).not.toBeInTheDocument();
  });

  it("finds a book whose slug is encoded in the address", async () => {
    vi.mocked(getBookCatalog).mockResolvedValue([makeEntry({ slug: "a/b c", title: "Odd" })]);
    renderDetails(encodeURIComponent("a/b c"));
    expect(await screen.findByRole("heading", { name: "Odd" })).toBeInTheDocument();
  });

  it("shows a loading message until the catalogue arrives", async () => {
    const request = Promise.withResolvers<typeof catalog>();
    vi.mocked(getBookCatalog).mockReturnValue(request.promise);
    renderDetails("dune");
    expect(screen.getByRole("status")).toHaveTextContent("Loading book");

    request.resolve(catalog);
    expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the book while its page count is still loading", async () => {
    const request = Promise.withResolvers<DetailsMap>();
    vi.mocked(getBookDetailsForBooks).mockReturnValue(request.promise);
    renderDetails("dune");
    expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.queryByText(/Pages:/)).not.toBeInTheDocument();

    request.resolve(new Map([["dune", { pages: 412, hasAwards: true }]]));
    expect(await screen.findByText("Pages: 412")).toBeInTheDocument();
  });

  it("still shows the book when its page count fails to load", async () => {
    vi.mocked(getBookDetailsForBooks).mockRejectedValue(new Error("details down"));
    renderDetails("dune");
    expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.queryByText(/Pages:/)).not.toBeInTheDocument();
  });

  it("stops loading and keeps the way back when the book does not exist", async () => {
    renderDetails("no-such-book");
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Explore" })).toBeInTheDocument();
    expect(getBookDetailsForBooks).not.toHaveBeenCalled();
  });

  it("stops loading and keeps the way back when the catalogue fails to load", async () => {
    vi.mocked(getBookCatalog).mockRejectedValue(new Error("offline"));
    renderDetails("dune");
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Explore" })).toBeInTheDocument();
  });

  it("ignores a late response for the previous book", async () => {
    const duneDetails = Promise.withResolvers<DetailsMap>();
    vi.mocked(getBookDetailsForBooks)
      .mockReturnValueOnce(duneDetails.promise)
      .mockResolvedValueOnce(new Map([["emma", { pages: 474, hasAwards: false }]]));
    renderDetails("dune");
    await screen.findByRole("heading", { name: "Dune" });

    await userEvent.click(screen.getByRole("link", { name: "Go to Emma" }));
    expect(await screen.findByText("Pages: 474")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Emma" })).toBeInTheDocument();

    duneDetails.resolve(new Map([["dune", { pages: 412, hasAwards: true }]]));
    // Let the stale response reach the page before checking that nothing changed.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByText("Pages: 474")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Dune" })).not.toBeInTheDocument();
  });

  it.each([
    [undefined, "Back to Explore", "/explore"],
    ["/explore", "Back to Explore", "/explore"],
    ["/", "Back to Explore", "/explore"],
    ["/favorites", "Back to Favorites", "/favorites"],
  ])("when opened from %s, links %s", async (from, name, path) => {
    renderDetails("dune", from);
    await screen.findByText("Pages: 412");
    await userEvent.click(screen.getByRole("link", { name }));
    expect(screen.getByTestId("path").textContent).toBe(path);
  });

  it("lets a logged-in user favorite the book", async () => {
    seedSession();
    renderDetails("dune");
    await userEvent.click(await screen.findByRole("button", { name: "Add to favorites" }));
    expect(storedFavorites()).toEqual(["dune"]);
    expect(screen.getByRole("button", { name: "Remove from favorites" })).toBeInTheDocument();
  });
});
