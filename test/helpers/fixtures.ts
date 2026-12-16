import type { Session, User } from "../../src/auth/types";
import type { BookCatalogEntry, Category } from "../../src/services/OpenBookRank";

export const user1: User = { id: "1", name: "User 1", email: "user1@example.com" };

export const SESSION_KEY = "project2.session";
export const favoritesKey = (userId: string) => `project2.favorites.v2.${userId}`;

export function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    user: user1,
    sessionId: "mock-session",
    expiresAt: Date.now() + 60_000,
    ...overrides,
  };
}

/** Puts a valid session in storage so AuthProvider starts logged in. */
export function seedSession(user: User = user1): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(makeSession({ user })));
}

export function seedFavorites(slugs: string[], userId = user1.id): void {
  localStorage.setItem(favoritesKey(userId), JSON.stringify(slugs));
}

export function storedFavorites(userId = user1.id): unknown {
  return JSON.parse(localStorage.getItem(favoritesKey(userId)) ?? "null");
}

export function makeEntry(overrides: Partial<BookCatalogEntry> = {}): BookCatalogEntry {
  const slug = overrides.slug ?? "dune";
  return {
    id: slug,
    slug,
    title: "Dune",
    author: "Frank Herbert",
    year: 1965,
    score: 9,
    categories: ["sci-fi"],
    url: `https://openbookrank.com/books/${slug}`,
    ...overrides,
  };
}

export const dune = makeEntry({ isbn: "9780441013593" });
// Deliberately has no ISBN: it must still be possible to favorite it.
export const emma = makeEntry({
  slug: "emma",
  title: "Emma",
  author: "Jane Austen",
  year: 1815,
  score: 7,
  categories: ["classics"],
});
export const unrated = makeEntry({
  slug: "mystery-draft",
  title: "Mystery Draft",
  author: "Anon",
  year: undefined,
  score: undefined,
  categories: ["classics", "fantasy"],
});
export const catalog = [dune, emma, unrated];

export function makeCategory(category: string, name: string): Category {
  return { category, name, names: { en: name }, count: 1, url: "", api: "" };
}

export const categories = [
  makeCategory("sci-fi", "Science Fiction"),
  makeCategory("classics", "Classics"),
];
