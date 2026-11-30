// The story, one sentence per line: 訳 reveals its English, ⧉ copies it, ✎ adds a color-coded note.
import { useState } from 'react';
import Word from '../../components/Word.jsx';
import CopyButton from '../../components/CopyButton.jsx';
import NoteEditor from './NoteEditor.jsx';
import { splitSentences } from '../../lib/sentences.js';

export default function StoryText({ paras, contexts = [], furi, highlight, activeWord, onWord, trans, showAll, loadTrans, notes, onNote, onAsk }) {
  const [open, setOpen] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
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
          {contexts[pi] && <div className="ctx" lang="en">{contexts[pi]}</div>}
          {splitSentences(p).map((sent) => {
            const i = k++, shown = trans && (showAll || open.has(i)), note = notes[i];
            const text = sent.map((g) => g.surface).join('');
            return (
              <div className={'sl' + (note ? ` noted note-${note.color}` : '')} key={i}>
                <div className="jt">
                  {sent.map((g, gi) => <Word key={gi} g={g} furi={furi} highlight={highlight} active={g === activeWord} onOpen={onWord} />)}
                </div>
                <div className="sb">
                  <button className="trb" aria-expanded={!!shown} aria-label="Show meaning" onClick={() => toggle(i)}>
                    {loading === i ? '…' : '訳'}
                  </button>
                  <CopyButton className="trb" text={text} label="⧉" done="✓" failed="✕" aria-label="Copy sentence" />
                  <button className="trb" aria-label="Note on this sentence" aria-expanded={editing === i} onClick={() => setEditing(editing === i ? null : i)}>✎</button>
                </div>
                {shown && <div className="en" lang="en">{trans[i] || '(no translation)'}</div>}
                {note && editing !== i && <button className="note-txt" lang="en" onClick={() => setEditing(i)}>✎ {note.text}</button>}
                {editing === i && (
                  <NoteEditor
                    note={note} label="Note on this sentence"
                    onSave={(n) => { onNote(i, n); setEditing(null); }}
                    onDelete={() => { onNote(i, null); setEditing(null); }}
                    onAsk={(n) => onAsk(n, text, i, contexts[pi])}
                    onClose={() => setEditing(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
