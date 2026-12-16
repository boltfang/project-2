import { useState } from 'react';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import type { Book } from '../types/Book';
import FavoriteButton from './BookGrid/BookCard/FavoriteButton/FavoriteButton';
import './BookCover.css';

export default function BookCover({ book }: { book: Pick<Book, 'title' | 'slug' | 'isbn' | 'openLibraryId'> }) {
  const [coverSourceIndex, setCoverSourceIndex] = useState(0);
  const [coverUnavailable, setCoverUnavailable] = useState(false);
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
  );
}
