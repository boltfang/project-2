export default function BookRating({ score }: { score: number | null }) {
  let stars = '';

  if (score !== null) {
    const filledStars = Math.round(score / 2);
    stars = '★'.repeat(filledStars) + '☆'.repeat(5 - filledStars);
  }

  return (
    <p className="bookRating">
      {score === null
        ? 'Not yet rated'
        : `${stars} (${score.toFixed(1)}/10)`}
    </p>
  );
}
