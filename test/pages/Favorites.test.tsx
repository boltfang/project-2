import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Favorites from "../../src/pages/Favorites";
import { getBookCatalog, getBookDetailsForBooks } from "../../src/services/OpenBookRank";
import { catalog, seedFavorites, seedSession, storedFavorites } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

vi.mock("../../src/services/OpenBookRank");

beforeEach(() => {
  vi.mocked(getBookCatalog).mockReset().mockResolvedValue(catalog);
  vi.mocked(getBookDetailsForBooks)
    .mockReset()
    .mockResolvedValue(new Map([["dune", { pages: 412, hasAwards: true }]]));
});

describe("Favorites", () => {
  it("asks visitors to log in and does not load the catalogue", () => {
    renderApp(<Favorites />);
    expect(screen.getByText("Please log in to view your favorite books.")).toBeInTheDocument();
    expect(getBookCatalog).not.toHaveBeenCalled();
  });

  it("shows a loading message until the catalogue arrives", async () => {
    const request = Promise.withResolvers<typeof catalog>();
    vi.mocked(getBookCatalog).mockReturnValue(request.promise);
    seedSession();
    seedFavorites(["dune"]);
    renderApp(<Favorites />);
    expect(screen.getByText("Loading book catalogue...")).toBeInTheDocument();
    expect(screen.queryByText("You haven't saved any books yet.")).not.toBeInTheDocument();

    request.resolve(catalog);
    expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.queryByText("Loading book catalogue...")).not.toBeInTheDocument();
  });

  it("shows the books while their details are still loading", async () => {
    const request =
      Promise.withResolvers<Awaited<ReturnType<typeof getBookDetailsForBooks>>>();
    vi.mocked(getBookDetailsForBooks).mockReturnValue(request.promise);
    seedSession();
    seedFavorites(["dune"]);
    renderApp(<Favorites />);
    expect(await screen.findByText(/loading page counts and awards/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dune" })).toBeInTheDocument();

    request.resolve(new Map([["dune", { pages: 412, hasAwards: true }]]));
    expect(await screen.findByText("412 pages · Has awards")).toBeInTheDocument();
    expect(screen.queryByText(/loading page counts and awards/)).not.toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    seedSession();
    renderApp(<Favorites />);
    expect(await screen.findByText("You haven't saved any books yet.")).toBeInTheDocument();
    expect(getBookDetailsForBooks).not.toHaveBeenCalled();
  });

  it("shows only the saved books, matched by slug, with their details", async () => {
    seedSession();
    seedFavorites(["dune", "emma"]);
    renderApp(<Favorites />);
    expect(await screen.findByText("412 pages · Has awards")).toBeInTheDocument();
    expect(screen.getByText("2 saved books")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Emma" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Mystery Draft" })).not.toBeInTheDocument();
  });

  it("does not match a saved ISBN", async () => {
    seedSession();
    seedFavorites(["9780441013593"]);
    renderApp(<Favorites />);
    expect(await screen.findByText("You haven't saved any books yet.")).toBeInTheDocument();
  });

  it("removes a card as soon as it is un-favorited", async () => {
    seedSession();
    seedFavorites(["dune", "emma"]);
    renderApp(<Favorites />);
    const card = (await screen.findByRole("heading", { name: "Dune" })).closest("article")!;
    await userEvent.click(within(card).getByRole("button", { name: "Remove from favorites" }));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Dune" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("heading", { name: "Emma" })).toBeInTheDocument();
    expect(storedFavorites()).toEqual(["emma"]);
  });

  it("shows a catalogue error and recovers on retry", async () => {
    vi.mocked(getBookCatalog).mockRejectedValueOnce(new Error("offline"));
    seedSession();
    seedFavorites(["dune"]);
    renderApp(<Favorites />);
    expect(await screen.findByRole("alert")).toHaveTextContent("offline");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("still shows the books when their details fail to load", async () => {
    vi.mocked(getBookDetailsForBooks).mockRejectedValue(new Error("details down"));
    seedSession();
    seedFavorites(["dune"]);
    renderApp(<Favorites />);
    expect(await screen.findByRole("alert")).toHaveTextContent("details down");
    expect(screen.getByRole("heading", { name: "Dune" })).toBeInTheDocument();
  });
});
