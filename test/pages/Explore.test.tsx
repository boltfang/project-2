import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Explore from "../../src/pages/Explore";
import {
  getAllCategories,
  getBookCatalog,
  getBookDetailsForBooks,
} from "../../src/services/OpenBookRank";
import { catalog, categories, dune, makeEntry } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

vi.mock("../../src/services/OpenBookRank");

beforeEach(() => {
  vi.mocked(getAllCategories).mockReset().mockResolvedValue(categories);
  vi.mocked(getBookCatalog).mockReset().mockResolvedValue(catalog);
  vi.mocked(getBookDetailsForBooks)
    .mockReset()
    .mockResolvedValue(
      new Map([
        ["dune", { pages: 412, hasAwards: true }],
        ["emma", { pages: 300, hasAwards: false }],
        ["mystery-draft", { hasAwards: false }],
      ]),
    );
});

const titles = () =>
  screen.queryAllByRole("article").map((card) => card.querySelector("h3")?.textContent);

async function renderExplore() {
  renderApp(<Explore />);
  await screen.findByText(/books match/);
  await screen.findByRole("checkbox", { name: "Classics" });
}

const setField = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

describe("Explore", () => {
  it("shows a loading message, then the whole catalogue", async () => {
    renderApp(<Explore />);
    expect(screen.getByText("Loading book catalogue…")).toBeInTheDocument();
    expect(await screen.findByText("3 books match.")).toBeInTheDocument();
    expect(titles()).toEqual(["Dune", "Emma", "Mystery Draft"]);
  });

  it("shows an error and recovers on retry", async () => {
    vi.mocked(getBookCatalog).mockRejectedValueOnce(new Error("offline"));
    renderApp(<Explore />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load the BookRank catalogue: offline",
    );
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("3 books match.")).toBeInTheDocument();
  });

  describe("catalogue filters", () => {
    it.each([
      ["title", " dUnE ", ["Dune"]],
      ["author", "austen", ["Emma"]],
    ])("searches by %s, ignoring case and outer spaces", async (_label, term, expected) => {
      await renderExplore();
      setField(screen.getByLabelText("Search books"), term);
      expect(titles()).toEqual(expected);
    });

    it("shows books in any of the selected categories", async () => {
      await renderExplore();
      await userEvent.click(screen.getByRole("checkbox", { name: "Classics" }));
      expect(titles()).toEqual(["Emma", "Mystery Draft"]);
      await userEvent.click(screen.getByRole("checkbox", { name: "Science Fiction" }));
      expect(titles()).toEqual(["Dune", "Emma", "Mystery Draft"]);
    });

    it("includes both ends of the year range and drops undated books", async () => {
      await renderExplore();
      setField(screen.getAllByLabelText("From")[0], "1815");
      setField(screen.getAllByLabelText("To")[0], "1965");
      expect(titles()).toEqual(["Dune", "Emma"]);
      setField(screen.getAllByLabelText("To")[0], "1964");
      expect(titles()).toEqual(["Emma"]);
    });

    it("applies the minimum rating and drops unrated books", async () => {
      await renderExplore();
      setField(screen.getByLabelText("Minimum (0–10)"), "7");
      expect(titles()).toEqual(["Dune", "Emma"]);
      setField(screen.getByLabelText("Minimum (0–10)"), "7.1");
      expect(titles()).toEqual(["Dune"]);
    });

    it("says so when nothing matches, and never loads details", async () => {
      await renderExplore();
      setField(screen.getByLabelText("Search books"), "zzz");
      expect(screen.getByText("No books match these filters.")).toBeInTheDocument();
      expect(getBookDetailsForBooks).not.toHaveBeenCalled();
    });
  });

  describe("detail filters", () => {
    it("loads details, then filters by awards", async () => {
      await renderExplore();
      await userEvent.click(screen.getByRole("checkbox", { name: "Has awards" }));
      expect(screen.getByRole("status")).toHaveTextContent("Checking 0 of 3 candidate books");
      expect(await screen.findByText("1 books match all filters.")).toBeInTheDocument();
      expect(titles()).toEqual(["Dune"]);
      expect(screen.getByText("412 pages · Has awards")).toBeInTheDocument();
    });

    it("filters by page range and drops books with no page count", async () => {
      await renderExplore();
      setField(screen.getAllByLabelText("From")[1], "300");
      expect(await screen.findByText("2 books match all filters.")).toBeInTheDocument();
      expect(titles()).toEqual(["Dune", "Emma"]);
      setField(screen.getAllByLabelText("To")[1], "411");
      expect(await screen.findByText("1 books match all filters.")).toBeInTheDocument();
      expect(titles()).toEqual(["Emma"]);
    });

    it("only checks books that pass the other filters", async () => {
      await renderExplore();
      setField(screen.getByLabelText("Search books"), "dune");
      await userEvent.click(screen.getByRole("checkbox", { name: "Has awards" }));
      await screen.findByText("1 books match all filters.");
      expect(getBookDetailsForBooks).toHaveBeenCalledTimes(1);
      expect(vi.mocked(getBookDetailsForBooks).mock.calls[0][0]).toEqual([dune]);
    });

    it("shows no partial results on failure, and recovers on retry", async () => {
      vi.mocked(getBookDetailsForBooks).mockRejectedValueOnce(new Error("details down"));
      await renderExplore();
      await userEvent.click(screen.getByRole("checkbox", { name: "Has awards" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("details down");
      expect(titles()).toEqual([]);
      await userEvent.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByText("1 books match all filters.")).toBeInTheDocument();
    });
  });

  it("shows 52 books per page, and returns to page 1 when a filter changes", async () => {
    vi.mocked(getBookCatalog).mockResolvedValue(
      Array.from({ length: 106 }, (_, i) =>
        makeEntry({ slug: `book-${i + 1}`, title: `Book ${i + 1}` }),
      ),
    );
    await renderExplore();
    expect(titles()).toHaveLength(52);
    fireEvent.click(screen.getByLabelText("Go to page 3"));
    expect(titles()).toEqual(["Book 105", "Book 106"]);

    setField(screen.getByLabelText("Search books"), "book");
    expect(titles()[0]).toBe("Book 1");
    expect(titles()).toHaveLength(52);
  });
});
