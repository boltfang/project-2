import { Link, useLocation } from 'react-router';
import type { Book } from '../../../types/Book';
import BookCover from '../../BookCover';
import BookRating from '../../BookRating';
import './BookCard.css';

export default function BookCard({ book }: { book: Book }) {
  const { pathname } = useLocation();
  return (
    <article className="bookCard">
      <BookCover book={book} />
      <h3>{book.title}</h3>
      <p>
        {book.author}
        {book.year !== undefined && ` · ${book.year}`}
      </p>

      <BookRating score={book.score} />

      {(book.pages !== undefined || book.hasAwards !== undefined) && (
        <p>
          {book.pages !== undefined && `${book.pages} pages`}
          {book.pages !== undefined && book.hasAwards !== undefined && ' · '}
          {book.hasAwards !== undefined &&
            (book.hasAwards ? 'Has awards' : 'No recorded awards')}
        </p>
      )}

      <Link
        to={"/books/" + encodeURIComponent(book.slug)}
        state={{ from: pathname }}
        aria-label={"View Details for " + book.title}
      >
        View Details
      </Link>
    </article>
  );
}
