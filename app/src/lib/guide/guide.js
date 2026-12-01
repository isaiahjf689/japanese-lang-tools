// Tae Kim's Japanese Grammar Guide: contents, lessons (fetched on demand) and the guide dictionary.
// The guide is (c) Tae Kim, CC BY-NC-SA 3.0. dict.json is derived from JMdict (EDRDG), CC BY-SA 4.0.
import { useEffect, useState } from 'react';

const cache = new Map();
const getJSON = (url) => {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Couldn’t load ${url}`); return r.json(); }).catch((e) => { cache.delete(url); throw e; }));
  return cache.get(url);
};

export const loadIndex = () => getJSON('guide/index.json');
export const loadLesson = (id) => getJSON(`guide/${id}.json`);
export const loadDict = () => getJSON('guide/dict.json').then((d) => d.words);

/** { value, error } for a promise-returning loader; re-runs when key changes. */
export function useLoad(loader, key) {
  const [state, setState] = useState({ value: null, error: null });
  useEffect(() => {
    if (key === null) return;
    let live = true;
    setState((s) => ({ value: s.key === key ? s.value : null, error: null, key }));
    loader().then((value) => live && setState({ value, error: null, key }), (error) => live && setState({ value: null, error, key }));
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

/** All lessons in reading order: [{ id, title, chapter, chapterTitle, subs }] */
export const flatLessons = (index) => index.chapters.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c.n, chapterTitle: c.title })));

export const runsText = (runs) => (runs || []).map((r) => (typeof r === 'string' ? r : r[0])).join('');

// Vocabulary lines look like: 学生【がく・せい】- student   /   えんぴつ - pencil   /   持つ【も・つ】(u-verb) - to hold
const VOCAB = /^\s*(.+?)(?:【(.+?)】)?\s*(?:\(([^)]*)\))?\s*-\s+(.+)$/;
export function parseVocab(text) {
  const [first, ...rest] = text.split('\n');
  const m = first.match(VOCAB);
  if (!m) return null;
  return { word: m[1].trim(), reading: (m[2] || '').replace(/・/g, ''), type: m[3] || '', meaning: m[4].trim(), note: rest.join('\n') };
}

/** Is this list a "Vocabulary" list (the label right before it)? */
export const isVocabList = (blocks, i) => blocks[i].t === 'ol' && blocks[i - 1]?.t === 'label' && /^vocabulary/i.test(runsText(blocks[i - 1].runs));

/** Lesson vocabulary: word → { reading, meaning, type }, as the guide defines it. */
export function lessonVocab(blocks) {
  const out = new Map();
  blocks.forEach((b, i) => {
    if (!isVocabList(blocks, i)) return;
    for (const it of b.items) {
      const v = parseVocab(runsText(it.runs));
      if (!v) continue;
      // 家【1) うち; 2) いえ】 style readings, and 来る【く・る】 → keep the word as written
      for (const w of v.word.split(/[／/]/)) if (w && !out.has(w)) out.set(w.trim(), v);
    }
  });
  return out;
}
