// The card that pops up for a tapped word: the lesson's own definition, your deck, and the dictionary.
import { useRef } from 'react';
import CopyButton from '../../components/CopyButton.jsx';
import { useDismiss } from '../../lib/useDismiss.js';

export default function WordCard({ info, onClose }) {
  const ref = useRef(null);
  useDismiss(!!info, ref, onClose);
  if (!info) return null;
  const fromDict = info.sources.some((s) => s.label === 'Dictionary');
  return (
    <div className="wcard" ref={ref} role="dialog" aria-label={`Meaning of ${info.word}`}>
      <button className="wc-x" aria-label="Close" onClick={onClose}>×</button>
      <div className="wc-head">
        <span className="wc-w" lang="ja">{info.word}</span>
        {info.reading && info.reading !== info.word && <span className="wc-r" lang="ja">{info.reading}</span>}
        <CopyButton className="wc-copy" text={info.word} aria-label={`Copy ${info.word}`} />
      </div>
      <div className="wc-meta">
        {info.pos && <span className="wc-pos">{info.pos}</span>}
        {info.from && <span>from <span lang="ja">{info.from}</span></span>}
      </div>
      {info.sources.length ? info.sources.map((s, i) => (
        <div className="wc-src" key={i}>
          <span className={'wc-l wc-' + s.label.split(' ')[0].toLowerCase()}>{s.label}</span>
          {s.label === 'Dictionary' && s.reading && s.reading !== info.reading && <span className="wc-r2" lang="ja">{s.reading}</span>}
          {s.meanings.length > 1
            ? <ol>{s.meanings.map((m, k) => <li key={k}>{m}</li>)}</ol>
            : <div className="wc-m">{s.meanings[0]}</div>}
          {s.tags && <div className="wc-tags">{s.tags}</div>}
        </div>
      )) : <div className="wc-m wc-none">No dictionary entry for this one (it may be a name or part of a longer word).</div>}
      {fromDict && <div className="wc-credit">Dictionary: JMdict, © EDRDG, CC BY-SA 4.0</div>}
    </div>
  );
}
