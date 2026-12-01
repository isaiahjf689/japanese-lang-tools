import { useRef } from 'react';
import CopyButton from './CopyButton.jsx';
import { useDismiss } from '../lib/useDismiss.js';

// Bottom sheet with a tapped word's reading, meaning and where it sits in Kaishi / WaniKani.
const KIND = { known: 'On your list', new: 'New word', off: 'Not on your list', gram: 'Grammar' };

export function wordInfo(g, lookup) {
  const d = lookup(g.base) || lookup(g.surface);
  const tags = [];
  if (d?.[3]) tags.push('Kaishi #' + d[3]);
  if (d?.[4]) tags.push('WK ' + d[4]);
  tags.push(KIND[g.kind]);
  if (g.gx) tags.push('Grammar you haven’t checked: ' + g.gx.join(', '));
  return {
    word: g.base,
    reading: d ? d[1] : g.info?.reading || g.reading,
    meaning: d ? d[2] : g.info ? g.info.meaning : g.kind === 'gram' ? 'Grammar / particle' : 'Not in your word data',
    tags: tags.join(' · '),
  };
}

export default function WordPopup({ group, lookup, onClose }) {
  const ref = useRef(null);
  useDismiss(!!group, ref, onClose);
  if (!group) return null;
  const w = wordInfo(group, lookup);
  return (
    <div className="pop" ref={ref} role="dialog" aria-live="polite">
      <button className="px" aria-label="Close" onClick={onClose}>×</button>
      <div className="phead">
        <span className="pw">{w.word}</span><span className="pr">{w.reading}</span>
        <CopyButton className="pcopy" text={w.word} aria-label={`Copy ${w.word}`} />
      </div>
      <div className="pm">{w.meaning}</div>
      <div className="pt">{w.tags}</div>
    </div>
  );
}
