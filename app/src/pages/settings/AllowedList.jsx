// Collapsible list of allowed words, grouped by part of speech.
import { useStored } from '../../lib/storage.js';
import { groupByPos } from '../../lib/prompts/practice.js';

export default function AllowedList({ rows }) {
  const [open, setOpen] = useStored('vl-alistOpen', false);
  const groups = groupByPos(rows);
  return (
    <details className="alist" open={open || undefined} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><h2>Your allowed list</h2><em>{rows.length} words</em></summary>
      <div className="groups">
        {groups.length ? groups.map(([k, l, words]) => (
          <div className="group" key={k}>
            <h3>{l} <em>{words.length}</em></h3>
            <div className="words">{words.map((w) => <span key={w}>{w}</span>)}</div>
          </div>
        )) : <p className="empty">No words match. Raise a number or tick more types.</p>}
      </div>
    </details>
  );
}
