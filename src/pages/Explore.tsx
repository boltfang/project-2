import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Pagination,
  Typography,
} from "@mui/material";
import FilterSidebar, { type Filters } from "../components/FilterSection";
import BookGrid from "../components/BookGrid/BookGrid";
import type { Book } from "../types/Book";
import {
  getBookCatalog,
  getBookDetailsForBooks,
  type BookCatalogEntry,
  type BookDetails,
} from "../services/OpenBookRank";

const BOOKS_PER_PAGE = 52;

interface DetailLoadState {
  books: readonly BookCatalogEntry[];
  status: "loading" | "ready" | "error";
  completed: number;
  details?: Map<string, BookDetails>;
  error?: string;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Loads the catalogue once, filters it client-side, and fetches book details
 * only when page-count or award filters require them.
 */
export default function Explore() {
  const [filters, setFilters] = useState<Filters>({ categories: [] });
  const [catalog, setCatalog] = useState<BookCatalogEntry[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string>();
  const [catalogRetry, setCatalogRetry] = useState(0);
  const [detailLoad, setDetailLoad] = useState<DetailLoadState>();
  const [detailRetry, setDetailRetry] = useState(0);
  const [page, setPage] = useState(1);

  // Share the cached catalogue request and ignore its result after unmount.
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    setCatalogError(undefined);

    getBookCatalog()
      .then((books) => {
        if (active) {
          setCatalog(books);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCatalogError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [catalogRetry]);

  const handleFiltersChange = useCallback((nextFilters: Filters) => {
    setFilters(nextFilters);
    setPage(1);
  }, []);

  // Apply search and catalogue fields before any detail requests or pagination.
  const candidateBooks = useMemo(
    () =>
      catalog.filter((book) => {
        const searchTerm = filters.search?.trim().toLocaleLowerCase();
        if (
          searchTerm &&
          !book.title.toLocaleLowerCase().includes(searchTerm) &&
          !book.author.toLocaleLowerCase().includes(searchTerm)
        ) {
          return false;
        }
        if (
          filters.categories.length > 0 &&
          !book.categories.some((category) =>
            filters.categories.includes(category),
          )
        ) {
          return false;
        }
        if (
          filters.yearFrom !== undefined &&
          (book.year === undefined || book.year < filters.yearFrom)
        ) {
          return false;
        }
        if (
          filters.yearTo !== undefined &&
          (book.year === undefined || book.year > filters.yearTo)
        ) {
          return false;
        }
        if (
          filters.minRating !== undefined &&
          (book.score === undefined || book.score < filters.minRating)
        ) {
          return false;
        }
        return true;
      }),
    [
      catalog,
      filters.categories,
      filters.minRating,
      filters.search,
      filters.yearFrom,
      filters.yearTo,
    ],
  );

  const needsBookDetails =
    filters.pagesFrom !== undefined ||
    filters.pagesTo !== undefined ||
    filters.hasAwards === true;

  // Debounce detail requests while filters change, and abort stale work.
  useEffect(() => {
    if (!needsBookDetails) {
      setDetailLoad(undefined);
      return;
    }

    const controller = new AbortController();
    setDetailLoad({
      books: candidateBooks,
      status: "loading",
      completed: 0,
    });

    const timeout = window.setTimeout(() => {
      getBookDetailsForBooks(candidateBooks, {
        signal: controller.signal,
        onProgress: (completed) => {
          setDetailLoad((current) =>
            current?.books === candidateBooks
              ? { ...current, completed }
              : current,
          );
        },
      })
        .then((details) => {
          if (!controller.signal.aborted) {
            setDetailLoad({
              books: candidateBooks,
              status: "ready",
              completed: candidateBooks.length,
              details,
            });
          }
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setDetailLoad({
              books: candidateBooks,
              status: "error",
              completed: 0,
              error: getErrorMessage(error),
            });
          }
        });
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [candidateBooks, detailRetry, needsBookDetails]);

  const activeDetailLoad =
    detailLoad?.books === candidateBooks ? detailLoad : undefined;
  const detailLoading =
    needsBookDetails &&
    (activeDetailLoad === undefined || activeDetailLoad.status === "loading");

  // Apply page and award filters after the required detail data is ready.
  const matchingBooks = useMemo(() => {
    if (!needsBookDetails) {
      return candidateBooks;
    }
    if (
      activeDetailLoad?.status !== "ready" ||
      activeDetailLoad.details === undefined
    ) {
      return [];
    }

    return candidateBooks.filter((book) => {
      const details = activeDetailLoad.details?.get(book.slug);
      if (!details) {
        return false;
      }
      if (
        filters.pagesFrom !== undefined &&
        (details.pages === undefined || details.pages < filters.pagesFrom)
      ) {
        return false;
      }
      if (
        filters.pagesTo !== undefined &&
        (details.pages === undefined || details.pages > filters.pagesTo)
      ) {
        return false;
      }
      return filters.hasAwards !== true || details.hasAwards;
    });
  }, [
    activeDetailLoad,
    candidateBooks,
    filters.hasAwards,
    filters.pagesFrom,
    filters.pagesTo,
    needsBookDetails,
  ]);

  const pageCount = Math.max(1, Math.ceil(matchingBooks.length / BOOKS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visibleBooks = useMemo(
    () =>
      matchingBooks.slice(
        (currentPage - 1) * BOOKS_PER_PAGE,
        currentPage * BOOKS_PER_PAGE,
      ),
    [currentPage, matchingBooks],
  );
  const visibleCardBooks: Book[] = useMemo(
    () =>
      visibleBooks.map((book) => {
        const details =
          activeDetailLoad?.status === "ready"
            ? activeDetailLoad.details?.get(book.slug)
            : undefined;
        return {
          slug: book.slug,
          title: book.title,
          author: book.author,
          score: book.score ?? null,
          year: book.year,
          pages: details?.pages,
          hasAwards: details?.hasAwards,
          url: book.url,
          openLibraryId: book.openLibraryId,
          isbn: book.isbn,
        };
      }),
    [activeDetailLoad, visibleBooks],
  );

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 3,
        p: 3,
        textAlign: "left",
      }}
    >
      <FilterSidebar onChange={handleFiltersChange} />
      <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
          Books
        </Typography>

        {catalogLoading && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <CircularProgress size={20} />
            <Typography>Loading book catalogue…</Typography>
          </Box>
        )}
        {catalogError && (
          <Alert
            severity="error"
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => setCatalogRetry((retry) => retry + 1)}
              >
                Retry
              </Button>
            }
          >
            Could not load the BookRank catalogue: {catalogError}
          </Alert>
        )}

        {!catalogLoading && !catalogError && (
          <>
            {detailLoading && (
              <Box
                role="status"
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}
              >
                <CircularProgress size={20} />
                <Typography>
                  Checking {activeDetailLoad?.completed ?? 0} of{" "}
                  {candidateBooks.length} candidate books for page count and
                  awards…
                </Typography>
              </Box>
            )}

            {activeDetailLoad?.status === "error" && (
              <Alert
                severity="error"
                action={
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => setDetailRetry((retry) => retry + 1)}
                  >
                    Retry
                  </Button>
                }
              >
                Could not load all candidate book details. No partial results
                are shown. {activeDetailLoad.error}
              </Alert>
            )}

            {!detailLoading && activeDetailLoad?.status !== "error" && (
              <>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {matchingBooks.length.toLocaleString()} books match
                  {needsBookDetails ? " all filters" : ""}.
                </Typography>

                {matchingBooks.length === 0 ? (
                  <Typography>No books match these filters.</Typography>
                ) : (
                  <Box sx={{ display: "grid", gap: 1.5 }}>
                    <BookGrid books={visibleCardBooks} />
                    {pageCount > 1 && (
                      <Pagination
                        count={pageCount}
                        page={currentPage}
                        onChange={(_event, nextPage) => setPage(nextPage)}
                        sx={{ justifySelf: "center", mt: 1 }}
                      />
                    )}
                  </Box>
                )}
              </>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
