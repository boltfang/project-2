import { Link } from 'react-router-dom';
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
      <p>{book.author}</p>

      <p className="bookRating">{book.score === null ? 'Not yet rated' : stars}</p>

      <Link to={`/books/${book.slug}`} aria-label={`View details for ${book.title}`}>
        View Details
      </Link>
    </article>
  );
}
