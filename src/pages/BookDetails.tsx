import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import "./BookDetails.css";
import BookCover from "../components/BookCover";
import BookRating from "../components/BookRating";
import {
  getBookCatalog,
  getBookDetailsForBooks,
  type BookCatalogEntry,
} from "../services/OpenBookRank";

export default function BookDetailsPage() {
  const { slug = "" } = useParams();
  const { state } = useLocation();
  const fromFavorites = state?.from === "/favorites";

  const [book, setBook] = useState<BookCatalogEntry>();
  const [pages, setPages] = useState<number>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBook() {
      setLoading(true);
      setBook(undefined);
      setPages(undefined);

      try {
        const allBooks = await getBookCatalog();
        const foundBook = allBooks.find((item) => item.slug === slug);

        if (!active || !foundBook) return;
        setBook(foundBook);

        const details = await getBookDetailsForBooks([foundBook]);
        if (active) setPages(details.get(foundBook.slug)?.pages);
      } catch {
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBook();

    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <main className="bookDetails">
      <Link to={fromFavorites ? "/favorites" : "/explore"} replace>
        {fromFavorites ? "Back to Favorites" : "Back to Explore"}
      </Link>

      {loading && !book && <p role="status">Loading book…</p>}

      {book && (
        <article>
          <BookCover book={book} />
          <section>
            <h1>{book.title}</h1>
            <p>by {book.author}</p>
            <BookRating score={book.score ?? null} />

            {book.year !== undefined && <p>Published: {book.year}</p>}
            {book.isbn && <p>ISBN: {book.isbn}</p>}
            {pages !== undefined && <p>Pages: {pages}</p>}

            {book.url && (
              <a href={book.url} target="_blank" rel="noreferrer">
                View on BookRank
              </a>
            )}
          </section>
        </article>
      )}
    </main>
  );
}
