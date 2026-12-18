import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../src/App";
import { categories, seedFavorites, seedSession, storedFavorites } from "../helpers/fixtures";

// Runs the real app from end to end: only the network is faked.
const rows = [
  { slug: "dune", title: "Dune", author: "Frank Herbert", isbn13: "9780441013593" },
  { slug: "emma", title: "Emma", author: "Jane Austen" },
].map((book) => ({ ...book, id: book.slug, url: "https://example.com", categories: [] }));

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("books.ndjson")) {
        return new Response(rows.map((row) => JSON.stringify(row)).join("\n"));
      }
      if (url.endsWith("rankings/index.json")) {
        return new Response(JSON.stringify({ categories }));
      }
      return new Response(JSON.stringify({ pages: 100, awards: [] }));
    }),
  );
});

describe("App", () => {
  it("switches theme", async () => {
    render(<App />);
    await screen.findByText("2 books match.");
    expect(document.documentElement.dataset.theme).toBe("light");
    await userEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("shows the not-found page, with the nav bar, for an unknown address", async () => {
    window.history.replaceState(null, "", "/abc/def");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Back to Explore" }));
    expect(await screen.findByText("2 books match.")).toBeInTheDocument();
    expect(screen.queryByText("Page not found")).not.toBeInTheDocument();
  });

  it("opens a book's details from Explore and from Favorites, and goes back", async () => {
    const user = userEvent.setup();
    seedSession();
    seedFavorites(["emma"]);
    render(<App />);

    await user.click(await screen.findByRole("link", { name: "View Details for Dune" }));
    expect(window.location.pathname).toBe("/books/dune");
    expect(await screen.findByText("Pages: 100")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dune" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Back to Explore" }));
    expect(await screen.findByText("2 books match.")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Favorites" }));
    await user.click(await screen.findByRole("link", { name: "View Details for Emma" }));
    expect(await screen.findByText("by Jane Austen")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Back to Favorites" }));
    expect(await screen.findByRole("heading", { name: "My Favorites" })).toBeInTheDocument();
  });

  it("keeps the user logged in after the page is reloaded", async () => {
    seedSession();
    window.history.replaceState(null, "", "/favorites");
    const firstVisit = render(<App />);
    expect(await screen.findByText("User 1")).toBeInTheDocument();
    firstVisit.unmount();

    render(<App />);
    expect(await screen.findByText("User 1")).toBeInTheDocument();
    expect(await screen.findByText("You haven't saved any books yet.")).toBeInTheDocument();
  });

  it("logs in, stars a book, finds it in Favorites, un-stars it and logs out", async () => {
    const user = userEvent.setup();
    render(<App />);

    // A logged-out visitor who clicks a star is sent to log in.
    const stars = await screen.findAllByRole("button", { name: "Log in to favorite" });
    await user.click(stars[0]);
    await user.type(screen.getByLabelText(/Email/), "user1@example.com");
    await user.type(screen.getByLabelText(/Password/), "Password1");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    // Star Emma, which has no ISBN.
    const heading = await screen.findByRole("heading", { name: "Emma" });
    expect(window.location.pathname).toBe("/explore");
    await user.click(
      within(heading.closest("article")!).getByRole("button", { name: "Add to favorites" }),
    );
    expect(storedFavorites()).toEqual(["emma"]);

    await user.click(screen.getByRole("link", { name: "Favorites" }));
    expect(await screen.findByRole("heading", { name: "Emma" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Dune" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove from favorites" }));
    expect(await screen.findByText("You haven't saved any books yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(
      await screen.findByText("Please log in to view your favorite books."),
    ).toBeInTheDocument();
  });
});
