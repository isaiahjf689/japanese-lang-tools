// The story, one sentence per line, each with a 訳 button that reveals its English underneath.
import { useState } from 'react';
import Word from '../../components/Word.jsx';
import CopyButton from '../../components/CopyButton.jsx';
import { splitSentences } from '../../lib/sentences.js';

export default function StoryText({ paras, furi, highlight, activeWord, onWord, trans, showAll, loadTrans }) {
  const [open, setOpen] = useState(() => new Set());
  const [loading, setLoading] = useState(null);
  const toggle = async (k) => {
    if (open.has(k)) { setOpen(new Set([...open].filter((x) => x !== k))); return; }
    if (!trans) {
      setLoading(k);
      const ok = await loadTrans();
      setLoading(null);
      if (!ok) return;
    }
    setOpen((o) => new Set([...o, k]));
  };

  let k = 0;
  return (
    <div className="text" lang="ja">
      {paras.map((p, pi) => (
        <div className="para" key={pi}>
          {splitSentences(p).map((sent) => {
            const i = k++, shown = trans && (showAll || open.has(i));
            return (
              <div className="sl" key={i}>
                <div className="jt">
                  {sent.map((g, gi) => <Word key={gi} g={g} furi={furi} highlight={highlight} active={g === activeWord} onOpen={onWord} />)}
                </div>
                <div className="sb">
                  <button className="trb" aria-expanded={!!shown} aria-label="Show meaning" onClick={() => toggle(i)}>
                    {loading === i ? '…' : '訳'}
                  </button>
                  <CopyButton className="trb" text={sent.map((g) => g.surface).join('')} label="⧉" done="✓" failed="✕" aria-label="Copy sentence" />
                </div>
                {shown && <div className="en" lang="en">{trans[i] || '(no translation)'}</div>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
