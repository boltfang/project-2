import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Typography,
} from "@mui/material";

import BookGrid from "../components/BookGrid/BookGrid";
import type { Book } from "../types/Book";

import { useFavorites } from "../favorites/useFavorites";
import { loadFavorites, normalizeIsbn } from "../favorites/favoritesStore";
import { useAuth } from "../auth/useAuth";

import {
  getBookCatalog,
  getBookDetailsForBooks,
  type BookCatalogEntry,
  type BookDetails,
} from "../services/OpenBookRank";

export default function Favorites() {
  const { favorites: contextFavorites } = useFavorites();
  const { user, isAuthenticated, isLoading } = useAuth();

  const [catalog, setCatalog] = useState<BookCatalogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [retry, setRetry] = useState(0);

  const [details, setDetails] = useState<Map<string, BookDetails>>(new Map());
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string>();

  const favorites = useMemo(
  () => (user ? loadFavorites(user.id) : []),
    [user, contextFavorites],
  );
  // 1. Load the catalogue
  useEffect(() => {
    if (!isAuthenticated) {
      setCatalog([]);
      setError(undefined);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(undefined);

    getBookCatalog()
      .then((books) => {
        if (active) setCatalog(books);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retry, isAuthenticated]);

  // 2. Match favorites against the catalogue
  const matchingBooks = useMemo(() => {
    const favoriteIsbns = new Set(favorites.map(normalizeIsbn));
    return catalog.filter(
      (book) => book.isbn && favoriteIsbns.has(normalizeIsbn(book.isbn)),
    );
  }, [catalog, favorites]);

  // 3. Fetch page counts and awards in the background
  useEffect(() => {
    if (!isAuthenticated || matchingBooks.length === 0) {
      setDetailsLoading(false);
      setDetailsError(undefined);
      return;
    }

    let active = true;
    const controller = new AbortController();

    setDetailsLoading(true);
    setDetailsError(undefined);

    getBookDetailsForBooks(matchingBooks, { signal: controller.signal })
      .then((result) => {
        if (active) setDetails(result);
      })
      .catch((err: unknown) => {
        if (active) {
          setDetailsError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [matchingBooks, isAuthenticated]);

  // 4. Build the cards straight from the catalogue; details fill in when ready
  const visibleFavoriteBooks: Book[] = useMemo(
    () =>
      matchingBooks.map((book) => {
        const bookDetails = details.get(book.slug);
        return {
          slug: book.slug,
          title: book.title,
          author: book.author,
          score: book.score ?? null,
          year: book.year,
          pages: bookDetails?.pages,
          hasAwards: bookDetails?.hasAwards,
          url: book.url,
          openLibraryId: book.openLibraryId,
          isbn: book.isbn,
        };
      }),
    [matchingBooks, details],
  );

  // All early returns go AFTER every hook
  if (isLoading) return null;

  if (!isAuthenticated) {
    return (
      <Box component="main" sx={{ p: 3 }}>
        <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
          My Favorites
        </Typography>
        <Typography sx={{ mt: 2 }}>
          Please log in to view your favorite books.
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="main" sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        My Favorites
      </Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        Your saved books.
      </Typography>

      {loading && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CircularProgress size={20} />
          <Typography>Loading book catalogue...</Typography>
        </Box>
      )}

      {error && (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => setRetry((v) => v + 1)}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {detailsError && <Alert severity="error">{detailsError}</Alert>}

      {!loading && !error && (
        <>
          {visibleFavoriteBooks.length === 0 && (
            <Typography>You haven't saved any books yet.</Typography>
          )}

          {visibleFavoriteBooks.length > 0 && (
            <>
              <Typography variant="body2" sx={{ mb: 2 }}>
                {visibleFavoriteBooks.length} saved books
                {detailsLoading && " · loading page counts and awards…"}
              </Typography>
              <BookGrid books={visibleFavoriteBooks} />
            </>
          )}
        </>
      )}
    </Box>
  );
}