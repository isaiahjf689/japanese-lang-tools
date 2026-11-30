// Write or edit a note, pick its color, or send it to the tutor.
import { useState } from 'react';
import { NOTE_COLORS } from '../../lib/reader/notes.js';

export default function NoteEditor({ note, label, onSave, onDelete, onAsk, onClose }) {
  const [text, setText] = useState(note?.text || '');
  const [color, setColor] = useState(note?.color || 'yellow');
  return (
    <div className={`note-ed note-${color}`} lang="en">
      <textarea aria-label={label} placeholder="Your note or question (e.g. why が and not は here?)" value={text} autoFocus onChange={(e) => setText(e.target.value)} />
      <div className="swatches" role="radiogroup" aria-label="Note color">
        {NOTE_COLORS.map(([c, name]) => (
          <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={name} className={`sw note-${c}`} onClick={() => setColor(c)} />
        ))}
      </div>
      <div className="note-actions">
        <button type="button" className="btn primary" onClick={() => onSave({ text, color })}>Save</button>
        <button type="button" className="btn" onClick={() => onAsk({ text, color })}>Ask tutor</button>
        {note ? <button type="button" className="btn" onClick={onDelete}>Delete</button> : <button type="button" className="btn" onClick={onClose}>Cancel</button>}
      </div>
    </div>
  );
}
