// "My words": the guide's example sentences rewritten with vocabulary the learner already knows.
// Only vocabulary changes: the grammar each example teaches, particles, conjugation and the highlighted part stay.
// Originals are never modified (they live in the guide files); rewrites are stored per lesson on this device.
import { load, save } from '../storage.js';
import { allowedWords } from '../prompts/shared.js';
import { runsText, isVocabList } from './guide.js';

const JP = /[぀-ヿ一-鿿]/;
/** An example sentence line, not an English rule that mentions 「る」 */
const mostlyJapanese = (t) => (t.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length > (t.match(/[A-Za-z]/g) || []).length;
const OPEN = '⟦', CLOSE = '⟧';
const BATCH = 30;

/** Example sentences in a lesson: list items whose first line is Japanese and whose next line is English. */
export function collectExamples(blocks, prefix = '') {
  const out = [];
  blocks.forEach((b, i) => {
    if (b.t === 'box') out.push(...collectExamples(b.blocks, `${prefix}${i}/`));
    if ((b.t !== 'ol' && b.t !== 'ul') || isVocabList(blocks, i)) return;
    b.items.forEach((it, k) => {
      const lines = runsText(it.runs).split('\n');
      if (lines.length > 1 && mostlyJapanese(lines[0]) && !JP.test(lines[1].slice(0, 3))) out.push({ key: `${prefix}${i}.${k}`, runs: it.runs });
    });
  });
  return out;
}

/** First line with ⟦highlights⟧, and the rest (English) as plain text. */
export function toMarked(runs) {
  let s = '';
  for (const r of runs) {
    if (typeof r === 'string') s += r;
    else if (r[1].includes('h')) s += r[0].replace(/^([^\n]*)/, `${OPEN}$1${CLOSE}`).replace(`${OPEN}${CLOSE}`, '');
    else s += r[0];
  }
  const [jp, ...en] = s.split('\n');
  return { jp, en: en.join('\n') };
}

/** Back to runs: ⟦…⟧ becomes the orange highlight. */
export function fromMarked(jp, en) {
  const runs = [];
  String(jp).split(/(⟦[^⟧]*⟧)/).forEach((part) => {
    if (!part) return;
    if (part.startsWith(OPEN)) runs.push([part.slice(1, -1), 'h']);
    else runs.push(part);
  });
  if (en) runs.push('\n' + en);
  return runs;
}

export const plainJp = (jp) => String(jp).replace(/[⟦⟧]/g, '');

export const EXAMPLES_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['key', 'jp', 'en'],
        properties: {
          key: { type: 'string', description: 'The key given with the example' },
          jp: { type: 'string', description: 'The Japanese sentence with only the vocabulary swapped, ⟦ ⟧ kept around the taught part' },
          en: { type: 'string', description: 'The English line(s) updated to the new meaning, same style' },
        },
      },
    },
  },
};

export function examplesPrompt(level, lesson, items, stillBad = null) {
  return `You're adapting the example sentences of a Japanese grammar lesson ("${lesson.id} ${lesson.title}" from Tae Kim's guide) for a learner who only knows the words in ALLOWED WORDS.

For each example, swap out vocabulary the learner doesn't know for words from ALLOWED WORDS, and keep everything else the same:
- the grammar the example demonstrates, the particles, the conjugation, the sentence pattern, length and politeness
- every word that is already allowed (change as little as possible)
- never swap particles, grammar words, conjugation endings, numbers or people's names, or a word that is itself the point of the example (an exception verb being taught, a counter, a set phrase the lesson explains)
- the part between ⟦ and ⟧ is what the lesson teaches: keep the markers around the matching part of the new sentence
- the new sentence must still make sense and sound natural
Then rewrite the English to match the new sentence, in the same style (keep things like "(lit: …)" or "As for …, …" phrasing). If nothing needs to change, return the example exactly as given.
${stillBad ? `\nIn your last version these words were still not on the list: ${stillBad.join('、')}. Replace them too.\n` : ''}
EXAMPLES
${items.map((x) => `[${x.key}] ${x.jp}\n${x.en}`).join('\n\n')}

ALLOWED WORDS
${allowedWords(level)}`;
}

/**
 * Rewrites every example in a lesson.
 * @param {(jp:string)=>Promise<string[]>} offList words in a sentence that are not allowed
 * @returns {Promise<Record<string, {runs, still:string[]}>>}
 */
export async function rewriteLesson({ lesson, level, ask, offList, onProgress = () => {} }) {
  const all = collectExamples(lesson.blocks).map((x) => ({ key: x.key, ...toMarked(x.runs) }));
  const out = {};
  for (let i = 0; i < all.length; i += BATCH) {
    onProgress(Math.min(i + BATCH, all.length), all.length);
    const batch = all.slice(i, i + BATCH);
    let got = await askBatch(level, lesson, batch, ask);
    // One more pass for sentences that still have unknown words.
    const bad = [];
    for (const x of batch) {
      const r = got[x.key];
      if (r) r.still = await offList(plainJp(r.jp));
      if (r?.still.length) bad.push(x);
    }
    if (bad.length) {
      const words = [...new Set(bad.flatMap((x) => got[x.key].still))];
      const again = await askBatch(level, lesson, bad.map((x) => ({ ...x, jp: got[x.key].jp, en: got[x.key].en })), ask, words).catch(() => ({}));
      for (const x of bad) {
        const r = again[x.key];
        if (!r) continue;
        r.still = await offList(plainJp(r.jp));
        if (r.still.length < got[x.key].still.length) got = { ...got, [x.key]: r };
      }
    }
    for (const x of batch) {
      const r = got[x.key];
      if (r && r.jp.trim()) out[x.key] = { runs: fromMarked(r.jp, r.en), still: r.still || [], same: plainJp(r.jp) === plainJp(x.jp) };
    }
  }
  return out;
}

async function askBatch(level, lesson, batch, ask, stillBad) {
  const res = await ask(examplesPrompt(level, lesson, batch, stillBad), { schema: EXAMPLES_SCHEMA, job: 'reviewer', maxTokens: 8000 });
  const map = {};
  for (const r of Array.isArray(res?.items) ? res.items : []) {
    if (r && typeof r.key === 'string' && typeof r.jp === 'string') map[r.key.replace(/^\[|\]$/g, '')] = { jp: r.jp, en: String(r.en || '') };
  }
  return map;
}

// ---- storage: one key per lesson, tagged with the level it was written for
const keyOf = (id) => `gd-mine-${id}`;
export const loadMine = (id) => load(keyOf(id), null);
export const saveMine = (id, level, items) => save(keyOf(id), { ka: level.ka, wk: level.wk, at: Date.now(), items });
export const clearMine = (id) => save(keyOf(id), null);
export const mineIsStale = (mine, level) => !!mine && (mine.ka !== level.ka || mine.wk !== level.wk);
