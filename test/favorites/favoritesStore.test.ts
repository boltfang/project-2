import { describe, expect, it, vi } from "vitest";
import {
  addSlug,
  loadFavorites,
  normalizeSlug,
  removeSlug,
  saveFavorites,
} from "../../src/favorites/favoritesStore";
import { favoritesKey } from "../helpers/fixtures";

describe("normalizeSlug", () => {
  it("removes whitespace and lowercases, but keeps hyphens", () => {
    expect(normalizeSlug(" The-Great Gatsby\t")).toBe("the-greatgatsby");
  });
});

describe("addSlug", () => {
  it("returns a new array with the normalized slug", () => {
    const before = ["dune"];
    expect(addSlug(before, " EMMA ")).toEqual(["dune", "emma"]);
    expect(before).toEqual(["dune"]);
  });

  it("returns the same array when the slug is already there", () => {
    const before = ["dune"];
    expect(addSlug(before, "DUNE")).toBe(before);
  });
});

describe("removeSlug", () => {
  it("returns a new array without the slug", () => {
    const before = ["dune", "emma"];
    expect(removeSlug(before, "Dune")).toEqual(["emma"]);
    expect(before).toEqual(["dune", "emma"]);
  });

  it("returns the same array when the slug is not there", () => {
    const before = ["dune"];
    expect(removeSlug(before, "emma")).toBe(before);
  });
});

describe("loadFavorites and saveFavorites", () => {
  it("round-trips favorites and keeps users separate", () => {
    saveFavorites("1", ["dune"]);
    saveFavorites("2", ["emma"]);
    expect(loadFavorites("1")).toEqual(["dune"]);
    expect(loadFavorites("2")).toEqual(["emma"]);
  });

  it("does not read the old ISBN-based key", () => {
    localStorage.setItem("project2.favorites.1", JSON.stringify(["9780441013593"]));
    expect(loadFavorites("1")).toEqual([]);
  });

  it.each([
    ["missing", null],
    ["malformed JSON", "[oops"],
    ["not an array", '{"dune":true}'],
    ["an array with non-strings", '["dune",1]'],
  ])("returns an empty list when the data is %s", (_label, raw) => {
    if (raw !== null) localStorage.setItem(favoritesKey("1"), raw);
    expect(loadFavorites("1")).toEqual([]);
  });

  it("returns an empty list when storage cannot be read", () => {
    const getItem = vi.fn(() => {
      throw new Error("blocked");
    });
    vi.stubGlobal("localStorage", { getItem });
    expect(loadFavorites("1")).toEqual([]);
    expect(getItem).toHaveBeenCalled();
  });
});
