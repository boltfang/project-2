import './BookCard.css';
import type { Book } from '../../../types/Book';

export default function BookCard(props: { book: Book }) {
  const book = props.book;
  let stars = '';

  if (book.score !== null) {
    const filledStars = Math.round(book.score / 2);
    stars = '★'.repeat(filledStars) + '☆'.repeat(5 - filledStars);
  }

  return (
    <article className="bookCard">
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
