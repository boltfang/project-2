import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BookCard from "../../src/components/BookGrid/BookCard/BookCard";
import type { Book } from "../../src/types/Book";
import { renderApp } from "../helpers/render";

const book: Book = { slug: "dune", title: "Dune", author: "Frank Herbert", score: 9 };
const renderCard = (overrides: Partial<Book> = {}) =>
  renderApp(<BookCard book={{ ...book, ...overrides }} />);

describe("BookCard", () => {
  it("shows the title, author, year and a link to the details page", () => {
    renderCard({ year: 1965 });
    expect(screen.getByRole("heading", { name: "Dune" })).toBeInTheDocument();
    expect(screen.getByText("Frank Herbert · 1965")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Details for Dune" })).toHaveAttribute(
      "href",
      "/books/dune",
    );
  });

  it("leaves out the year, page count and awards when they are missing", () => {
    renderCard();
    expect(screen.getByText("Frank Herbert")).toBeInTheDocument();
    expect(screen.queryByText(/pages|awards/)).not.toBeInTheDocument();
  });

  it("encodes the slug in the details link", () => {
    renderCard({ slug: "a/b c" });
    expect(screen.getByRole("link")).toHaveAttribute("href", "/books/a%2Fb%20c");
  });

  it.each([
    [10, "★★★★★ (10.0/10)"],
    [7.2, "★★★★☆ (7.2/10)"],
    [0, "☆☆☆☆☆ (0.0/10)"],
    [null, "Not yet rated"],
  ])("shows a score of %s as %s", (score, text) => {
    renderCard({ score });
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each([
    [{ pages: 412, hasAwards: true }, "412 pages · Has awards"],
    [{ pages: 412 }, "412 pages"],
    [{ hasAwards: false }, "No recorded awards"],
  ])("shows details %o", (details, text) => {
    renderCard(details);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("tries each cover source in turn, then shows a placeholder", () => {
    renderCard({ openLibraryId: "OL1M", isbn: "978" });
    const cover = () => screen.getByRole("img", { name: "Cover of Dune" });
    expect(cover()).toHaveAttribute("src", "https://openbookrank.com/covers/dune-m.webp");
    fireEvent.error(cover());
    expect(cover()).toHaveAttribute("src", expect.stringContaining("/b/olid/OL1M-M.jpg"));
    fireEvent.error(cover());
    expect(cover()).toHaveAttribute("src", expect.stringContaining("/b/isbn/978-M.jpg"));
    fireEvent.error(cover());
    expect(screen.queryByRole("img", { name: "Cover of Dune" })).not.toBeInTheDocument();
    expect(screen.getByTitle("Cover unavailable")).toBeInTheDocument();
  });
});
