// Guide text with its original styling (bold, italic, orange highlight, links), where every Japanese word is tappable.
import { useId, useMemo } from 'react';
import { useTokens } from '../../lib/useChecker.js';
import { segment } from '../../lib/guide/define.js';
import { useGuide } from './GuideContext.js';

const JP_SPLIT = /([぀-ヿ㐀-鿿々〆ー〜]+)/;

/** Japanese words in a stretch of text, each a tap target once the tokenizer and dictionary are ready. */
function Tappable({ text }) {
  const ctx = useGuide();
  const uid = useId(); // identifies this occurrence, so only the tapped だ lights up, not every だ
  const tokens = useTokens(text);
  const groups = useMemo(() => (tokens && ctx ? segment(tokens, ctx.known) : null), [tokens, ctx?.known]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!groups) return text;
  return groups.map((g, i) => (g.tap ? (
    <span
      key={i} className={'gw' + (ctx.active?.key === `${uid}:${i}` ? ' on' : '')}
      role="button" tabIndex={0}
      onClick={() => ctx.open({ ...g, key: `${uid}:${i}` })}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ctx.open({ ...g, key: `${uid}:${i}` }); } }}
    >{g.surface}</span>
  ) : <span key={i}>{g.surface}</span>));
}

/** Plain string with its Japanese parts made tappable. */
export function JString({ text }) {
  return text.split(JP_SPLIT).map((part, i) => (i % 2 ? <Tappable key={i} text={part} /> : part));
}

function Run({ r }) {
  if (typeof r === 'string') return <JString text={r} />;
  const [text, st, url] = r;
  if (url) return <a href={url} target="_blank" rel="noopener noreferrer">{text}</a>;
  let el = <JString text={text} />;
  if (st.includes('h')) el = <span className="hl">{el}</span>;
  if (st.includes('i')) el = <em>{el}</em>;
  if (st.includes('b')) el = <strong>{el}</strong>;
  return el;
}

export default function JText({ runs }) {
  return (runs || []).map((r, i) => <Run key={i} r={r} />);
}

/** Splits runs at '\n' into lines of runs. */
export function splitLines(runs) {
  const lines = [[]];
  for (const r of runs || []) {
    const [text, ...rest] = typeof r === 'string' ? [r] : r;
    text.split('\n').forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1].push(rest.length ? [part, ...rest] : part);
    });
  }
  return lines;
}

const hasJP = (runs) => /[぀-ヿ㐀-鿿]/.test((runs || []).map((r) => (typeof r === 'string' ? r : r[0])).join(''));

/** List item: one line per original line; a Japanese first line (examples) is set larger. */
export function Lines({ runs }) {
  const lines = splitLines(runs);
  return lines.map((l, i) => (
    <span key={i} className={'ln' + (i === 0 && hasJP(l) && lines.length > 1 ? ' jp' : '') + (i > 0 ? ' sub' : '')}>
      <JText runs={l} />
    </span>
  ));
}
