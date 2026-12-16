import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import FavoriteButton from "../../src/components/BookGrid/BookCard/FavoriteButton/FavoriteButton";
import BookGrid from "../../src/components/BookGrid/BookGrid";
import { useFavorites } from "../../src/favorites/useFavorites";
import { seedFavorites, seedSession, storedFavorites } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

describe("FavoriteButton", () => {
  it("sends logged-out visitors to the login page without saving", async () => {
    renderApp(<FavoriteButton slug="dune" />);
    const button = screen.getByRole("button", { name: "Log in to favorite" });
    expect(button).not.toHaveAttribute("aria-pressed");
    await userEvent.click(button);
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
    expect(localStorage).toHaveLength(0);
  });

  it("saves and removes the slug when logged in", async () => {
    seedSession();
    renderApp(<FavoriteButton slug="dune" />);
    await userEvent.click(screen.getByRole("button", { name: "Add to favorites" }));
    expect(storedFavorites()).toEqual(["dune"]);

    const remove = screen.getByRole("button", { name: "Remove from favorites" });
    expect(remove).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(remove);
    expect(storedFavorites()).toEqual([]);
  });

  it("starts pressed for a saved favorite", () => {
    seedSession();
    seedFavorites(["dune"]);
    renderApp(<FavoriteButton slug="dune" />);
    expect(screen.getByRole("button", { pressed: true })).toBeInTheDocument();
  });
});

describe("BookGrid", () => {
  it("shares favorites with the rest of the app, and stars books without an ISBN", async () => {
    function Outside() {
      return <p>Saved: {useFavorites().favorites.join(",")}</p>;
    }
    seedSession();
    renderApp(
      <>
        <Outside />
        <BookGrid books={[{ slug: "emma", title: "Emma", author: "Jane Austen", score: 7 }]} />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to favorites" }));
    expect(screen.getByText("Saved: emma")).toBeInTheDocument();
  });
});
