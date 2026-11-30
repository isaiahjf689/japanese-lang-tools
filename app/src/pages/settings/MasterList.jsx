// Every word in the data, searchable, optionally limited to the allowed list.
import { useMemo, useState } from 'react';
import { useStored } from '../../lib/storage.js';

const PAGE = 200, MORE = 300;
const COLS = ['Word', 'Reading', 'Meaning', 'Type', 'Kaishi #', 'WK lvl'];

export function filterRows(rows, q, allowedSet) {
  q = q.trim().toLowerCase();
  return rows.filter((r) => (!allowedSet || allowedSet.has(r)) && (!q || r[0].includes(q) || r[1].includes(q) || r[2].toLowerCase().includes(q)));
}

export default function MasterList({ rows, allowed }) {
  const [q, setQ] = useStored('vl-q', '');
  const [only, setOnly] = useStored('vl-only', false);
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => filterRows(rows, q, only ? new Set(allowed) : null), [rows, q, only, allowed]);
  return (
    <section>
      <input type="search" placeholder="Search word, reading or meaning" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
      <div className="pos">
        <label><input type="checkbox" checked={only} onChange={(e) => { setOnly(e.target.checked); setShown(PAGE); }} /> Only words in my allowed list</label>
      </div>
      <p className="note">{list.length.toLocaleString()} of {rows.length.toLocaleString()} words</p>
      <table className="stack">
        <thead><tr>{COLS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {list.slice(0, shown).map((r, i) => (
            <tr key={i}>
              <td className="w" data-l="Word">{r[0]}</td><td data-l="Reading">{r[1]}</td><td data-l="Meaning">{r[2]}</td>
              <td data-l="Type">{r[5]}</td><td className="n" data-l="Kaishi #">{r[3] || ''}</td><td className="n" data-l="WK lvl">{r[4] || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {list.length > shown && <div className="more"><button className="btn" onClick={() => setShown(shown + MORE)}>Show more</button></div>}
    </section>
  );
}
