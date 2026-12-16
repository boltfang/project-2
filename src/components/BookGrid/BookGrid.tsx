import BookCard from './BookCard/BookCard';
import type { Book } from '../../types/Book';
import './BookGrid.css';

export default function BookGrid(props: { books: Book[] }) {
  return (
    <div className="bookGrid">
      {props.books.map((book) => (
        <BookCard key={book.slug} book={book} />
      ))}
    </div>
  );
}
