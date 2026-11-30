// Saved stories (this device only), newest first, under rd-lib.
import { load, save } from '../storage.js';
import { today } from '../text.js';

export const LIB_KEY = 'rd-lib';
const LIB_MAX = 300;

export const libGet = () => load(LIB_KEY, []);

/** Saves a story and returns its id. Drops the oldest stories if localStorage (~5 MB) fills up. */
export function libSave(st, source, { ka, wk }) {
  const item = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    date: today(), source,
    title: st.title || 'Story', text: st.text, trans: st.trans || null,
    new_words: st.new_words || [], questions: st.questions || [], contexts: st.contexts || [], review: st.review || null, ka, wk,
  };
  const lib = [item, ...libGet()];
  for (let keep = Math.min(lib.length, LIB_MAX); keep > 0; keep = Math.floor(keep * 0.8)) {
    if (save(LIB_KEY, lib.slice(0, keep))) break;
  }
  return item.id;
}

export function libUpdate(id, patch) {
  save(LIB_KEY, libGet().map((x) => (x.id === id ? { ...x, ...patch } : x)));
}

export const libDelete = (id) => save(LIB_KEY, libGet().filter((x) => x.id !== id));

export const libSearch = (lib, q) => {
  q = q.trim().toLowerCase();
  return q ? lib.filter((x) => (x.title + ' ' + x.text).toLowerCase().includes(q)) : lib;
};
