// The reading page: seal, tools, new-words table, the text, and "I finished reading".
import { forwardRef, useState } from 'react';
import { charCount } from '../../lib/text.js';
import { knownPct } from '../../lib/wordcheck.js';
import { ask, hasKey } from '../../lib/ai/index.js';
import { fetchTranslations } from '../../lib/reader/translations.js';
import { libUpdate } from '../../lib/reader/library.js';
import { speak, stopSpeaking, canSpeak } from '../../lib/speech.js';
import FuriganaSelect, { useFurigana } from '../../components/FuriganaSelect.jsx';
import CopyButton from '../../components/CopyButton.jsx';
import { STORY, withNote, saveNotes, tutorQuestion, askTutor } from '../../lib/reader/notes.js';
import NoteEditor from './NoteEditor.jsx';
import ReviewPanel from './ReviewPanel.jsx';
import StoryText from './StoryText.jsx';

function meta(story, res) {
  const g = res.gramOff.size;
  return `${charCount(story.text)} characters · ${res.content} words · ${res.unknown.size} not on your list` +
    (g ? ` · ${g} grammar point${g > 1 ? 's' : ''} you haven't checked` : '');
}

const Booklet = forwardRef(function Booklet({ reading, onWord, activeWord, onFinish, onError }, ref) {
  const { story, res, libId } = reading;
  const [furi] = useFurigana();
  const [highlight, setHighlight] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [trans, setTrans] = useState(story.trans?.length ? story.trans : null);
  const [loadingAll, setLoadingAll] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [notes, setNotes] = useState(story.notes || {});
  const [editingStory, setEditingStory] = useState(false);

  const setNote = (key, note) => {
    const next = withNote(notes, key, note);
    setNotes(next);
    story.notes = next;
    saveNotes(libId, next);
  };
  /** Saves the note (if any), then hands sentence or story + note to the Tutor chat. */
  const askAbout = (key, note, sentence, context) => {
    if (!hasKey()) { onError('Add your API key on the Settings page to ask the tutor.'); return; }
    if (note.text.trim()) setNote(key, note);
    stopSpeaking();
    askTutor(tutorQuestion({ title: story.title || 'Story', sentence, context, story: story.text, note: note.text.trim() }));
  };
  const storyNote = notes[STORY];

  const loadTrans = async () => {
    if (trans) return true;
    if (!hasKey()) { onError('Add your API key on the Settings page to see meanings.'); return false; }
    try {
      const t = await fetchTranslations(res.paras, ask, story.contexts);
      setTrans(t);
      story.trans = t;
      if (libId) libUpdate(libId, { trans: t });
      return true;
    } catch (e) { onError(e.message || String(e)); return false; }
  };

  const toggleAll = async () => {
    if (showAll) { setShowAll(false); return; }
    setLoadingAll(true);
    const ok = await loadTrans();
    setLoadingAll(false);
    if (ok) setShowAll(true);
  };

  const listen = () => {
    if (!canSpeak()) { onError('Your browser has no text-to-speech.'); return; }
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    speak(story.text, () => setSpeaking(false));
    setSpeaking(true);
  };

  const finish = () => { if (speaking) { stopSpeaking(); setSpeaking(false); } onFinish(); };

  return (
    <article className="book" ref={ref}>
      <div className="seal" aria-label="Known word coverage"><b>{knownPct(res)}%</b><span>known</span></div>
      <h2 lang="ja">{story.title || 'Story'}</h2>
      <p className="meta">{meta(story, res)}</p>
      <div className="tools">
        <FuriganaSelect />
        <button className="btn" onClick={listen}>{speaking ? '■ Stop' : '▶ Listen'}</button>
        <button className="btn" aria-pressed={highlight} onClick={() => setHighlight(!highlight)}>Highlight new</button>
        <CopyButton text={story.text} label="Copy story" />
        <button className="btn" aria-pressed={showAll} onClick={toggleAll}>{loadingAll ? 'Loading…' : 'All meanings'}</button>
      </div>
      <ReviewPanel review={story.review} />
      {story.new_words.length > 0 && (
        <table className="newtbl">
          <thead><tr><th>New word</th><th>Reading</th><th>Meaning</th></tr></thead>
          <tbody>{story.new_words.map((w, i) => <tr key={i}><td lang="ja">{w.word}</td><td>{w.reading}</td><td>{w.meaning}</td></tr>)}</tbody>
        </table>
      )}
      {storyNote && !editingStory && <button className={`note-txt story-note note-${storyNote.color}`} lang="en" onClick={() => setEditingStory(true)}>✎ Story note: {storyNote.text}</button>}
      <div className={storyNote ? `story-noted note-${storyNote.color}` : undefined}>
        <StoryText
          paras={res.paras} contexts={story.contexts} furi={furi} highlight={highlight} activeWord={activeWord} onWord={onWord}
          trans={trans} showAll={showAll} loadTrans={loadTrans}
          notes={notes} onNote={setNote} onAsk={(note, sentence, i, context) => askAbout(i, note, sentence, context)}
        />
      </div>
      {editingStory && (
        <NoteEditor
          note={storyNote} label="Note on the whole story"
          onSave={(n) => { setNote(STORY, n); setEditingStory(false); }}
          onDelete={() => { setNote(STORY, null); setEditingStory(false); }}
          onAsk={(n) => askAbout(STORY, n, null)}
          onClose={() => setEditingStory(false)}
        />
      )}
      <div className="row">
        <button className="btn primary" onClick={finish}>I finished reading</button>
        <button className="btn" aria-expanded={editingStory} onClick={() => setEditingStory(!editingStory)}>{storyNote ? 'Edit story note' : 'Story note'}</button>
      </div>
    </article>
  );
});

export default Booklet;
