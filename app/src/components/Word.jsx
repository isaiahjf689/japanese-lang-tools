// One checked word: furigana, highlight for new/off-list words, purple underline for unchecked grammar.
import { hasKanji, hira } from '../lib/text.js';

export function showFurigana(g, mode) {
  if (!hasKanji(g.surface) || g.reading === hira(g.surface)) return false;
  return mode === 'all' || (mode === 'unknown' && (g.kind === 'new' || g.kind === 'off'));
}

export default function Word({ g, furi, highlight = true, active = false, onOpen }) {
  const inner = showFurigana(g, furi) ? <ruby>{g.surface}<rt>{g.reading}</rt></ruby> : g.surface;
  const cls = ['w'];
  if (highlight && (g.kind === 'new' || g.kind === 'off')) cls.push(g.kind);
  if (highlight && g.gx) cls.push('gx');
  if (active) cls.push('on');
  if (g.kind === 'gram' && !g.gx) return <span className="w">{inner}</span>;
  const open = () => onOpen(g);
  return (
    <span
      className={cls.join(' ')}
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
    >
      {inner}
    </span>
  );
}
