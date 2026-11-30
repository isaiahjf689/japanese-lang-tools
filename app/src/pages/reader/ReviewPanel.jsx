// What the naturalness check changed, and why.
export function reviewSummary(rv) {
  if (rv.error) return 'Naturalness check failed: ' + rv.error;
  if (rv.dropped) return 'Naturalness check skipped: its fixes needed words you don’t know yet';
  const n = rv.changes.length;
  if (!n) return 'Naturalness check: already natural, no changes';
  return `Naturalness: ${n} line${n > 1 ? 's' : ''} adjusted` + (rv.reverted ? ` (${rv.reverted} undone for using unknown words)` : '');
}

export default function ReviewPanel({ review }) {
  if (!review) return null;
  return (
    <details className="rev">
      <summary>{reviewSummary(review)}</summary>
      {!review.error && !review.dropped && (
        <ol>
          {review.changes.map((c, i) => (
            <li key={i}>
              <div className="o" lang="ja">{c.original}</div>
              <div className="n" lang="ja">{c.revised}</div>
              <div className="why">{c.reason}</div>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
