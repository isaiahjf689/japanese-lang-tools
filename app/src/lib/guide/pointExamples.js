// "Examples with my words" for a Tofugu-linked grammar point: fresh example sentences for that point,
// written only with vocabulary the learner knows. Nothing from Tofugu is copied: the article is only a link,
// and the sentences are generated from the point's name and the Tae Kim section it belongs to.
// Stored per point on this device, tagged with the level it was written for (like "My words").
import { load, save } from '../storage.js';
import { allowedWords, grammarList } from '../prompts/shared.js';
import { fromMarked, plainJp } from './examples.js';

export const POINT_COUNT = 8;

/** Storage id for a Tofugu link: its last path part ("particle-ni", "ni-vs-de"). */
export const pointId = (url) => String(url).replace(/\/+$/, '').split('/').pop();

export const POINT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['jp', 'en'],
        properties: {
          jp: { type: 'string', description: 'One Japanese example sentence, ⟦ ⟧ around the part that shows the grammar point' },
          en: { type: 'string', description: 'A close English translation' },
        },
      },
    },
  },
};

/**
 * @param {{title:string}} point the Tofugu link (its title names the grammar point)
 * @param {string} section the Tae Kim section heading it sits under ("3.8.2 The 「に」 particle")
 * @param {string[]|null} stillBad words a previous attempt used that aren't allowed
 */
export function pointPrompt(level, point, section, stillBad = null, count = POINT_COUNT) {
  return `Write ${count} example sentences that teach one Japanese grammar point to a learner with a small vocabulary.

GRAMMAR POINT: ${point.title}
(from the section "${section}" of Tae Kim's grammar guide)

Rules:
- Every sentence must clearly use the grammar point. Put ⟦ and ⟧ around the part that shows it (for example 学校⟦に⟧行く).
- Vocabulary: use ONLY words from ALLOWED WORDS. Particles, conjugation endings, numbers and people's names are free.
- Other grammar: stick to the learner's grammar below as much as you can, plus the grammar point itself.
- Short, natural sentences a native speaker would actually say. Vary them: different words, and where the point allows it, affirmative and negative, casual and polite, present and past.
- If the point is a contrast (like "に vs で"), split the sentences between both sides so the difference is clear.
- The English is a close translation that makes the point's meaning obvious (add "(lit: …)" only when it helps).
- Write normal Japanese with no spaces between words.
${stillBad ? `\nLast time these words were not on the list: ${stillBad.join('、')}. Don't use them.\n` : ''}
LEARNER'S GRAMMAR
${grammarList(level)}

ALLOWED WORDS
${allowedWords(level)}`;
}

const clean = (res) => (Array.isArray(res?.items) ? res.items : [])
  .filter((r) => r && typeof r.jp === 'string' && r.jp.trim())
  .map((r) => ({ jp: r.jp.trim(), en: String(r.en || '').trim() }));

/**
 * Generates the examples for one point, then replaces any that still use unknown words (one more pass).
 * @param {(jp:string)=>Promise<string[]>} offList words in a sentence that are not allowed
 * @returns {Promise<{runs, still:string[]}[]>}
 */
export async function generatePoint({ point, section, level, ask, offList }) {
  const opts = { schema: POINT_SCHEMA, job: 'reviewer', maxTokens: 4000 };
  const got = clean(await ask(pointPrompt(level, point, section), opts));
  if (!got.length) throw new Error('No examples came back. Try again.');
  for (const x of got) x.still = await offList(plainJp(x.jp));
  const bad = got.filter((x) => x.still.length);
  if (bad.length) {
    const words = [...new Set(bad.flatMap((x) => x.still))];
    const again = clean(await ask(pointPrompt(level, point, section, words, bad.length), opts).catch(() => ({})));
    for (const r of again) r.still = await offList(plainJp(r.jp));
    // Swap a bad sentence for a clean replacement where there is one.
    const good = again.filter((r) => !r.still.length);
    for (let i = 0; i < got.length && good.length; i++) if (got[i].still.length) got[i] = good.shift();
  }
  return got.map((x) => ({ runs: fromMarked(x.jp, x.en), still: x.still }));
}

// ---- storage
const keyOf = (id) => `gd-pt-${id}`;
export const loadPoint = (id) => load(keyOf(id), null);
export const savePoint = (id, level, items) => save(keyOf(id), { ka: level.ka, wk: level.wk, at: Date.now(), items });
export const pointIsStale = (saved, level) => !!saved && !!level && (saved.ka !== level.ka || saved.wk !== level.wk);
