// Practice pages: fill-in answers, checked forgivingly (kanji or kana, punctuation and spaces ignored, では for じゃ).
import { load, save } from '../storage.js';

/** Lesson ids like 3.2-ex are practice pages for lesson 3.2. */
export const isPracticeId = (id) => /-ex$/.test(id || '');
/** The number shown for a lesson: 3.2-ex → 3.2 */
export const lessonNum = (id) => String(id || '').replace(/-ex$/, '');

/** Normalized for comparison: full-width → half-width, katakana stays, no spaces or punctuation. */
export function normalize(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s。、．，.,!?！？「」『』()（）・〜~]/g, '')
    .replace(/では/g, 'じゃ');
}

/**
 * Is this answer right? `pre` / `post` are the fixed text around the blank (e.g. 「うん、」 … 「。」),
 * so typing the whole sentence works too.
 */
export function isCorrect(input, answers, pre = '', post = '') {
  let v = normalize(input);
  const p = normalize(pre), q = normalize(post);
  if (p && v.startsWith(p) && v !== p) v = v.slice(p.length);
  if (q && v.endsWith(q) && v !== q) v = v.slice(0, -q.length);
  if (!v) return false;
  return answers.some((a) => normalize(a) === v);
}

const keyOf = (lessonId, drillId) => `gd-drill-${lessonId}-${drillId}`;
/** Saved state for one drill: { values: string[], shown: boolean[] } */
export const loadDrill = (lessonId, drillId) => load(keyOf(lessonId, drillId), null);
export const saveDrill = (lessonId, drillId, state) => save(keyOf(lessonId, drillId), state);
