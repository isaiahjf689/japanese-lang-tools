// Saved stories: search, reopen, two-tap delete.
import { useEffect, useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { charCount } from '../../lib/text.js';
import { LIB_KEY, libDelete, libSearch } from '../../lib/reader/library.js';
import { HIST_KEY } from '../../lib/reader/history.js';

const STEP = 20;
const RATED = { easy: 'too easy', right: 'just right', hard: 'too hard' };

function DeleteButton({ item }) {
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  return (
    <button className={'del' + (sure ? ' sure' : '')} aria-label={`Delete ${item.title}`} onClick={() => (sure ? libDelete(item.id) : setSure(true))}>
      {sure ? 'Delete?' : '×'}
    </button>
  );
}

export default function Library({ onOpen }) {
  const [lib] = useStored(LIB_KEY, []);
  const [hist] = useStored(HIST_KEY, []);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(STEP);
  const rating = new Map(hist.filter((h) => h.id).map((h) => [h.id, h.rating]));
  const list = libSearch(lib, q);
  return (
    <section className="card">
      <h2>Saved stories {lib.length > 0 && <span className="note">· {lib.length}</span>}</h2>
      <input type="search" placeholder="Search saved stories" value={q} onChange={(e) => { setQ(e.target.value); setShown(STEP); }} />
      <ul className="lib">
        {list.length ? list.slice(0, shown).map((x) => (
          <li key={x.id}>
            <button className="open" onClick={() => onOpen(x)}>
              <b lang="ja">{x.title}</b>
              <span>
                {x.date} · {charCount(x.text)}字 · Kaishi {x.ka} + WK {x.wk}{x.source === 'paste' ? ' · pasted' : ''}
                {rating.get(x.id) ? ' · ' + RATED[rating.get(x.id)] : ''}
              </span>
            </button>
            <DeleteButton item={x} />
          </li>
        )) : <li className="empty">{q ? 'No matches.' : 'Stories you generate or paste are saved here automatically.'}</li>}
      </ul>
      {list.length > shown && <button className="btn" onClick={() => setShown(shown + STEP)}>Show more</button>}
    </section>
  );
}
