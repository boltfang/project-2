import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeEntry } from "../helpers/fixtures";

type Service = typeof import("../../src/services/OpenBookRank");

const raw = {
  id: "1",
  slug: "dune",
  title: "Dune",
  author: "Frank Herbert",
  url: "https://openbookrank.com/books/dune",
  categories: ["sci-fi"],
};

let service: Service;
const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const json = (value: unknown) => new Response(JSON.stringify(value));
const ndjson = (...rows: unknown[]) =>
  new Response(rows.map((row) => JSON.stringify(row)).join("\n"));

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  // The service caches requests at module level, so load a fresh copy for each test.
  vi.resetModules();
  service = await import("../../src/services/OpenBookRank");
});

describe("getAllCategories", () => {
  it("returns the categories", async () => {
    fetchMock.mockResolvedValue(json({ categories: [{ category: "sci-fi" }] }));
    await expect(service.getAllCategories()).resolves.toEqual([{ category: "sci-fi" }]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://openbookrank.com/api/v1/rankings/index.json",
    );
  });

  it("throws on an HTTP error", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 503, statusText: "Down" }));
    await expect(service.getAllCategories()).rejects.toThrow(
      "Failed to fetch all categories: 503 Down",
    );
  });
});

describe("getBookCatalog", () => {
  it("parses NDJSON with either line ending and skips blank lines", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        `${JSON.stringify(raw)}\r\n\n${JSON.stringify({ ...raw, slug: "emma" })}\n`,
      ),
    );
    const books = await service.getBookCatalog();
    expect(books.map((book) => book.slug)).toEqual(["dune", "emma"]);
  });

  it("maps optional fields and drops values of the wrong type", async () => {
    fetchMock.mockResolvedValue(
      ndjson(
        { ...raw, year: 1965, score: 9.1, openlibrary: "OL1M" },
        { ...raw, year: "1965", score: null, openlibrary: "" },
      ),
    );
    const [full, sparse] = await service.getBookCatalog();
    expect(full).toMatchObject({ year: 1965, score: 9.1, openLibraryId: "OL1M" });
    expect(sparse.year).toBeUndefined();
    expect(sparse.score).toBeUndefined();
    expect(sparse.openLibraryId).toBeUndefined();
  });

  it.each([
    ["prefers isbn13", { isbn13: "978", isbns: ["111"] }, "978"],
    ["falls back to the first usable isbns entry", { isbn13: "", isbns: [null, "", "111"] }, "111"],
    ["is undefined when there is none", {}, undefined],
  ])("isbn: %s", async (_label, fields, expected) => {
    fetchMock.mockResolvedValue(ndjson({ ...raw, ...fields }));
    expect((await service.getBookCatalog())[0].isbn).toBe(expected);
  });

  it("reports the line number of malformed JSON", async () => {
    fetchMock.mockResolvedValue(new Response(`${JSON.stringify(raw)}\n{oops`));
    await expect(service.getBookCatalog()).rejects.toThrow(
      "Invalid BookRank catalogue JSON on line 2.",
    );
  });

  it.each([
    ["a missing slug", { ...raw, slug: undefined }],
    ["non-string categories", { ...raw, categories: [1] }],
    ["a non-object row", 42],
  ])("rejects %s", async (_label, row) => {
    fetchMock.mockResolvedValue(ndjson(row));
    await expect(service.getBookCatalog()).rejects.toThrow(
      "Invalid BookRank catalogue entry on line 1.",
    );
  });

  it("shares one request between callers", async () => {
    fetchMock.mockResolvedValue(ndjson(raw));
    await Promise.all([service.getBookCatalog(), service.getBookCatalog()]);
    await service.getBookCatalog();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not cache a failure", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 500, statusText: "Oops" }));
    await expect(service.getBookCatalog()).rejects.toThrow("500 Oops");
    fetchMock.mockResolvedValueOnce(ndjson(raw));
    await expect(service.getBookCatalog()).resolves.toHaveLength(1);
  });
});

describe("getBookDetailsForBooks", () => {
  const books = (count: number) =>
    Array.from({ length: count }, (_, index) => makeEntry({ slug: `book-${index}` }));

  it("maps pages and awards by slug, and encodes the URL", async () => {
    fetchMock.mockResolvedValueOnce(json({ pages: 412, awards: ["Hugo"] }));
    fetchMock.mockResolvedValueOnce(json({ awards: [] }));
    const details = await service.getBookDetailsForBooks([
      makeEntry({ slug: "a/b" }),
      makeEntry({ slug: "emma" }),
    ]);
    expect(details.get("a/b")).toEqual({ pages: 412, hasAwards: true });
    expect(details.get("emma")).toEqual({ pages: undefined, hasAwards: false });
    expect(fetchMock).toHaveBeenCalledWith("https://openbookrank.com/api/v1/books/a%2Fb.json");
  });

  it("runs at most four requests at once and reports progress", async () => {
    let running = 0;
    let peak = 0;
    fetchMock.mockImplementation(async () => {
      peak = Math.max(peak, ++running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      return json({ awards: [] });
    });
    const onProgress = vi.fn();
    const details = await service.getBookDetailsForBooks(books(9), { onProgress });
    expect(details.size).toBe(9);
    expect(peak).toBe(4);
    expect(onProgress.mock.calls).toEqual([
      [4, 9],
      [8, 9],
      [9, 9],
    ]);
  });

  it("stops between batches when cancelled", async () => {
    fetchMock.mockImplementation(async () => json({ awards: [] }));
    const controller = new AbortController();
    await expect(
      service.getBookDetailsForBooks(books(8), {
        signal: controller.signal,
        onProgress: () => controller.abort(),
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("caches successes", async () => {
    fetchMock.mockImplementation(async () => json({ awards: [] }));
    await service.getBookDetailsForBooks(books(1));
    await service.getBookDetailsForBooks(books(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries after a failure", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 404, statusText: "Not Found" }));
    await expect(service.getBookDetailsForBooks(books(1))).rejects.toThrow(
      'Failed to fetch BookRank details for "book-0": 404 Not Found',
    );
    fetchMock.mockResolvedValueOnce(json({ awards: [] }));
    await expect(service.getBookDetailsForBooks(books(1))).resolves.toHaveProperty("size", 1);
  });

  it("rejects a response without an awards list", async () => {
    fetchMock.mockResolvedValue(json({ pages: 1 }));
    await expect(service.getBookDetailsForBooks(books(1))).rejects.toThrow(
      'Invalid BookRank details response for "book-0".',
    );
  });
});
