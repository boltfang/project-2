import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAuth } from "../../src/auth/useAuth";
import { useFavorites } from "../../src/favorites/useFavorites";
import { seedFavorites, seedSession, storedFavorites } from "../helpers/fixtures";
import { Providers } from "../helpers/render";

const renderFavorites = () =>
  renderHook(() => ({ auth: useAuth(), favorites: useFavorites() }), { wrapper: Providers });

describe("FavoritesProvider", () => {
  it("loads the logged-in user's saved favorites", () => {
    seedSession();
    seedFavorites(["dune"]);
    seedFavorites(["emma"], "2");
    const { result } = renderFavorites();
    expect(result.current.favorites.favorites).toEqual(["dune"]);
    expect(result.current.favorites.isFavorite("DUNE")).toBe(true);
    expect(result.current.favorites.isFavorite("emma")).toBe(false);
  });

  it("adds, removes and persists favorites", () => {
    seedSession();
    const { result } = renderFavorites();
    act(() => result.current.favorites.addFavorite("Dune"));
    expect(storedFavorites()).toEqual(["dune"]);
    act(() => result.current.favorites.removeFavorite("dune"));
    expect(result.current.favorites.favorites).toEqual([]);
    expect(storedFavorites()).toEqual([]);
  });

  it("toggles a favorite on and off", () => {
    seedSession();
    const { result } = renderFavorites();
    act(() => result.current.favorites.toggleFavorite("dune"));
    expect(result.current.favorites.isFavorite("dune")).toBe(true);
    act(() => result.current.favorites.toggleFavorite("dune"));
    expect(result.current.favorites.isFavorite("dune")).toBe(false);
  });

  it("does nothing when logged out", () => {
    const { result } = renderFavorites();
    act(() => result.current.favorites.toggleFavorite("dune"));
    act(() => result.current.favorites.removeFavorite("dune"));
    expect(result.current.favorites.favorites).toEqual([]);
    expect(localStorage).toHaveLength(0);
  });

  it("clears favorites from view on logout but keeps them for the next login", async () => {
    seedSession();
    seedFavorites(["dune"]);
    const { result } = renderFavorites();
    act(() => result.current.auth.logout());
    expect(result.current.favorites.favorites).toEqual([]);
    expect(storedFavorites()).toEqual(["dune"]);

    await act(() =>
      result.current.auth.login({ email: "user1@example.com", password: "Password1" }),
    );
    expect(result.current.favorites.favorites).toEqual(["dune"]);
  });
});

describe("useFavorites", () => {
  it("throws outside a FavoritesProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useFavorites())).toThrow(
      "useFavorites must be used within a FavoritesProvider",
    );
  });
});
