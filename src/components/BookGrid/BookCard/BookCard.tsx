import { useState } from 'react';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import './BookCard.css';
import type { Book } from '../../../types/Book';
import FavoriteButton from './FavoriteButton/FavoriteButton';

/** Renders a book's metadata and tries available cover sources in priority order. */
export default function BookCard(props: { book: Book }) {
  const book = props.book;
  const [coverSourceIndex, setCoverSourceIndex] = useState(0);
  const [coverUnavailable, setCoverUnavailable] = useState(false);
  let stars = '';

  if (book.score !== null) {
    const filledStars = Math.round(book.score / 2);
    stars = '★'.repeat(filledStars) + '☆'.repeat(5 - filledStars);
  }

  // Prefer BookRank's image, then use Open Library IDs if it has no cover.
  const coverUrls = [
    `https://openbookrank.com/covers/${encodeURIComponent(book.slug)}-m.webp`,
    ...(book.openLibraryId
      ? [
          `https://covers.openlibrary.org/b/olid/${encodeURIComponent(book.openLibraryId)}-M.jpg?default=false`,
        ]
      : []),
    ...(book.isbn
      ? [
          `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(book.isbn)}-M.jpg?default=false`,
        ]
      : []),
  ];
  const coverUrl = coverUrls[coverSourceIndex];

  return (
    <article className="bookCard">
      <div className="bookCover">
        <FavoriteButton slug={book.slug} />
        {coverUrl && !coverUnavailable ? (
          <img
            src={coverUrl}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            onError={() => {
              if (coverSourceIndex + 1 < coverUrls.length) {
                setCoverSourceIndex((index) => index + 1);
              } else {
                setCoverUnavailable(true);
              }
            }}
          />
        ) : (
          <MenuBookIcon className="bookCoverFallback" titleAccess="Cover unavailable" />
        )}
      </div>
      <h3>{book.title}</h3>
      <p>
        {book.author}
        {book.year !== undefined && ` · ${book.year}`}
      </p>

      <p className="bookRating">
        {book.score === null
          ? 'Not yet rated'
          : `${stars} (${book.score.toFixed(1)}/10)`}
      </p>

      {(book.pages !== undefined || book.hasAwards !== undefined) && (
        <p>
          {book.pages !== undefined && `${book.pages} pages`}
          {book.pages !== undefined && book.hasAwards !== undefined && ' · '}
          {book.hasAwards !== undefined &&
            (book.hasAwards ? 'Has awards' : 'No recorded awards')}
        </p>
      )}

      {book.url && (
        <a href={book.url} target="_blank" rel="noreferrer">
          View on BookRank
        </a>
      )}
    </article>
  );
}
