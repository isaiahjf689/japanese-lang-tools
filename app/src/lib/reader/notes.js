// Notes on sentences (key = sentence index) or the whole story (key = 'story'), saved with the story.
import { save } from '../storage.js';
import { libUpdate } from './library.js';
import { READING_QUESTION } from '../prompts/chat.js';

export const STORY = 'story';
export const NOTE_COLORS = [['yellow', 'Yellow'], ['green', 'Green'], ['blue', 'Blue'], ['pink', 'Pink']];

/** Returns the new notes object (note = null deletes). */
export function withNote(notes, key, note) {
  const next = { ...(notes || {}) };
  if (note && note.text.trim()) next[key] = { text: note.text.trim(), color: note.color || 'yellow' };
  else delete next[key];
  return next;
}

export const saveNotes = (libId, notes) => libId && libUpdate(libId, { notes });

/** The message sent to the tutor: what I'm reading, plus my note. */
export function tutorQuestion({ title, sentence, story, note, context }) {
  const what = sentence ? `This sentence:\n${sentence}${context ? `\nContext given with it: ${context}` : ''}` : `This whole story:\n${story}`;
  return {
    content: `${READING_QUESTION}\nFrom my graded reader story "${title}".\n\n${what}\n\nMy note / question:\n${note || '(no note: just explain it)'}`,
    display: `📖 ${sentence || title}\n${note ? '✎ ' + note : ''}`.trim(),
  };
}

/** Hands a question to the Chat page (it sends it on open) and switches there. */
export function askTutor(q) {
  save('ch-ask', q);
  save('ch-role', 'tutor');
  location.hash = '#chat';
}
