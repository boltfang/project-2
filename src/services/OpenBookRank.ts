const OPEN_BOOK_RANK_API_URL = "https://openbookrank.com/api/v1";
const OPEN_BOOK_RANK_BULK_URL = "https://openbookrank.com/open-data/books.ndjson";
const BOOK_DETAIL_CONCURRENCY = 4;

export interface Category {
  category: string;
  name: string;
  names: Record<string, string>;
  count: number;
  url: string;
  api: string;
}

export interface BookCatalogEntry {
  id: string;
  slug: string;
  title: string;
  author: string;
  year?: number;
  score?: number;
  categories: string[];
  url: string;
  openLibraryId?: string;
  isbn?: string;
}

export interface BookDetails {
  pages?: number;
  hasAwards: boolean;
}

interface CategoriesResponse {
  categories: Category[];
}

interface BookDetailsOptions {
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number) => void;
}

let bookCatalogRequest: Promise<BookCatalogEntry[]> | undefined;
const bookDetailsRequests = new Map<string, Promise<BookDetails>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Parses and validates one NDJSON catalogue record with a line-aware error. */
function parseCatalogEntry(line: string, lineNumber: number): BookCatalogEntry {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch (error) {
    throw new Error(`Invalid BookRank catalogue JSON on line ${lineNumber}.`, {
      cause: error,
    });
  }

  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.slug !== "string" ||
    typeof value.title !== "string" ||
    typeof value.author !== "string" ||
    typeof value.url !== "string" ||
    !Array.isArray(value.categories) ||
    value.categories.some((category) => typeof category !== "string")
  ) {
    throw new Error(`Invalid BookRank catalogue entry on line ${lineNumber}.`);
  }

  return {
    id: value.id,
    slug: value.slug,
    title: value.title,
    author: value.author,
    year: finiteNumber(value.year),
    score: finiteNumber(value.score),
    categories: value.categories,
    url: value.url,
    openLibraryId:
      typeof value.openlibrary === "string" && value.openlibrary.length > 0
        ? value.openlibrary
        : undefined,
    isbn:
      (typeof value.isbn13 === "string" && value.isbn13.length > 0
        ? value.isbn13
        : undefined) ??
      (Array.isArray(value.isbns)
        ? value.isbns.find(
            (isbn): isbn is string =>
              typeof isbn === "string" && isbn.length > 0,
          )
        : undefined),
  };
}

/** Downloads and parses the full BookRank catalogue. */
async function fetchBookCatalog(): Promise<BookCatalogEntry[]> {
  const response = await fetch(OPEN_BOOK_RANK_BULK_URL);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch BookRank catalogue: ${response.status} ${response.statusText}`,
    );
  }

  const text = await response.text();
  return text
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line, index) => parseCatalogEntry(line, index + 1));
}

/** Fetches the page-count and awards metadata for one book slug. */
async function fetchBookDetails(slug: string): Promise<BookDetails> {
  const response = await fetch(
    `${OPEN_BOOK_RANK_API_URL}/books/${encodeURIComponent(slug)}.json`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch BookRank details for "${slug}": ${response.status} ${response.statusText}`,
    );
  }

  const value: unknown = await response.json();
  if (!isRecord(value) || !Array.isArray(value.awards)) {
    throw new Error(`Invalid BookRank details response for "${slug}".`);
  }

  return {
    pages: finiteNumber(value.pages),
    hasAwards: value.awards.length > 0,
  };
}

/**
 * Reuses an in-flight or completed details request; failed requests are evicted
 * so a later attempt can retry.
 */
function getBookDetails(slug: string): Promise<BookDetails> {
  const cachedRequest = bookDetailsRequests.get(slug);
  if (cachedRequest) {
    return cachedRequest;
  }

  const request = fetchBookDetails(slug);
  bookDetailsRequests.set(slug, request);
  void request.catch(() => {
    if (bookDetailsRequests.get(slug) === request) {
      bookDetailsRequests.delete(slug);
    }
  });
  return request;
}

/** Fetches the category index used to populate the filter sidebar. */
async function getAllCategories(): Promise<Category[]> {
  const response = await fetch(`${OPEN_BOOK_RANK_API_URL}/rankings/index.json`);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch all categories: ${response.status} ${response.statusText}`,
    );
  }

  const data: CategoriesResponse = await response.json();
  return data.categories;
}

/**
 * Shares one catalogue request across callers and clears the cache on failure
 * so callers can retry.
 */
function getBookCatalog(): Promise<BookCatalogEntry[]> {
  if (!bookCatalogRequest) {
    bookCatalogRequest = fetchBookCatalog().catch((error: unknown) => {
      bookCatalogRequest = undefined;
      throw error;
    });
  }

  return bookCatalogRequest;
}

/**
 * Loads details in bounded batches, reporting progress and stopping between
 * batches when the caller's signal is aborted.
 */
async function getBookDetailsForBooks(
  books: readonly BookCatalogEntry[],
  { signal, onProgress }: BookDetailsOptions = {},
): Promise<Map<string, BookDetails>> {
  const details = new Map<string, BookDetails>();

  for (let offset = 0; offset < books.length; offset += BOOK_DETAIL_CONCURRENCY) {
    if (signal?.aborted) {
      throw new DOMException("Book details request was cancelled.", "AbortError");
    }

    const batch = books.slice(offset, offset + BOOK_DETAIL_CONCURRENCY);
    const batchDetails = await Promise.all(
      batch.map((book) => getBookDetails(book.slug)),
    );

    batch.forEach((book, index) => {
      details.set(book.slug, batchDetails[index]);
    });
    onProgress?.(offset + batch.length, books.length);
  }

  return details;
}

export { getAllCategories, getBookCatalog, getBookDetailsForBooks };