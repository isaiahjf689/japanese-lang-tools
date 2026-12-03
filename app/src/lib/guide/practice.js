// Practice problems: every Tae Kim section from 3.1 up to the one you pick goes to the AI, which writes
// a mixed set of exercises (no English → Japanese translation) in the same item format as the practice drills.
import { load, save } from '../storage.js';
import { flatLessons, loadLesson } from './guide.js';
import { lessonText } from './summary.js';
import { isPracticeId } from './drill.js';

/** Sections you can practice: Basic Grammar onward (chapter 3+), lessons only (not the -ex pages). */
export const practiceLessons = (index) => flatLessons(index).filter((l) => l.chapter >= 3 && !isPracticeId(l.id));

/** The sections from the first one up to and including `upTo`. */
export function lessonsUpTo(index, upTo) {
  const all = practiceLessons(index);
  const at = all.findIndex((l) => l.id === upTo);
  return at < 0 ? [] : all.slice(0, at + 1);
}

export const KINDS = [
  ['particles', 'Fill in particles', 'A Japanese sentence with one particle missing. Type the particle.'],
  ['conjugation', 'Conjugate', 'A word plus a target form (e.g. 食べる → past negative). Type the form.'],
  ['choose', 'Pick the right form', 'A sentence with a blank and 3–4 options for the grammar that fits.'],
  ['meaning', 'What does it mean?', 'A Japanese sentence; pick the English meaning from 3–4 options. Wrong options should be near misses that hinge on the grammar (tense, negation, who does what, nuance).'],
  ['fix', 'Spot the mistake', 'A Japanese sentence with exactly one grammar mistake. Choices are 3–4 pieces of the sentence; pick the wrong piece.'],
  ['transform', 'Transform', 'Rewrite a Japanese sentence into another form (casual ↔ polite, positive → negative, present → past, two sentences → one with a connector, etc.). Type the whole new sentence.'],
  ['reorder', 'Unscramble', 'Japanese pieces in scrambled order, separated by " / ". Type the sentence in the right order.'],
  ['respond', 'Best reply', 'One line of Japanese dialogue; pick the natural reply from 3–4 Japanese options.'],
  ['reading', 'Read and answer', 'A short Japanese passage (3–6 sentences) in the section passage field, then questions about it with 3–4 answer options in simple Japanese.'],
];
export const KIND_KEYS = KINDS.map(([k]) => k);

const item = {
  type: 'object', additionalProperties: false, required: ['answers', 'why', 'tests'],
  properties: {
    q: { type: 'string', description: 'The prompt line shown above the answer (sentence to transform, scrambled pieces, conjugation task, question). Omit if pre/post carry it.' },
    pre: { type: 'string', description: 'Text right before the blank, e.g. "私" for 私___学生だ。' },
    post: { type: 'string', description: 'Text right after the blank, e.g. "学生だ。"' },
    choices: { type: 'array', items: { type: 'string' }, description: 'Options to tap (choose / meaning / fix / respond / reading). Omit for typed answers.' },
    answers: { type: 'array', items: { type: 'string' }, description: 'Every accepted answer. For tap items: exactly one, copied character for character from choices. For typed items: every correct variant (kanji and kana spellings, with/without optional particles).' },
    why: { type: 'string', description: 'One or two plain-English sentences on why the answer is right (and why the tempting wrong one is wrong).' },
    tests: { type: 'string', description: 'Section number it tests, e.g. "3.5"' },
  },
};

export const PRACTICE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['sections'],
  properties: {
    sections: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['kind', 'title', 'items'],
        properties: {
          kind: { type: 'string', enum: KIND_KEYS },
          title: { type: 'string', description: 'Short English instruction, e.g. "Fill in the missing particle."' },
          passage: { type: 'string', description: 'Only for reading: the Japanese passage.' },
          items: { type: 'array', items: item },
        },
      },
    },
  },
};

/** The lessons as plain text, in order, each marked with its number. */
export const corpusText = (lessons) => lessons.map((l) => `=== SECTION ${l.id} ${l.title} ===\n${lessonText(l.blocks)}`).join('\n\n');

/** Fetches every section up to `upTo`. */
export const loadCorpus = async (index, upTo) => Promise.all(lessonsUpTo(index, upTo).map((l) => loadLesson(l.id)));

/** Rough token count (Japanese ~1 token per character, English ~4 characters per token). */
export function estimateTokens(text) {
  let jp = 0;
  for (const ch of text) if (ch.charCodeAt(0) > 0x2fff) jp++;
  return Math.round(jp + (text.length - jp) / 4);
}

/**
 * @param {{lessons:object[], kinds:string[], count:number, words?:string[]}} o
 */
export function practicePrompt({ lessons, kinds, count, words }) {
  const last = lessons[lessons.length - 1];
  const chosen = KINDS.filter(([k]) => kinds.includes(k));
  return `You're writing grammar practice problems for a beginner studying Tae Kim's Japanese grammar guide. Below are all the sections they've studied, in order, up to section ${last.id} (${last.title}).

RULES
1. Grammar: use ONLY grammar taught in these sections. Nothing from later in the guide, even if it's common.
2. Coverage: write ${count} problems in total. About 40% should test section ${last.id}, the newest one. Spread the rest across the earlier sections, favoring sentences that combine several points (for example a new form plus particles and conjugations learned earlier). Skip the writing-system sections; test grammar.
3. Variety: use these exercise kinds, split roughly evenly, each kind as its own section with a short English instruction:
${chosen.map(([k, , d]) => `   - ${k}: ${d}`).join('\n')}
4. Never ask the learner to translate English into Japanese. English appears only in instructions, meaning options and explanations.
5. Vocabulary: ${words?.length ? 'prefer the KNOWN WORDS below and the words in the sections\' own vocabulary lists. Use anything else only when there is no way around it, and keep it simple and common.' : 'use the words from the sections\' own vocabulary lists and simple, common words.'} Write words in kanji the way the guide does. No furigana, no romaji.
6. Natural Japanese only: every sentence should be something a native speaker would actually say. Don't copy the guide's example sentences; write new ones.
7. Typed answers must be short and checkable. List every correct variant in answers (kanji and kana spellings, じゃ / では, optional particles). Punctuation and spaces are ignored when checking.
8. Tap answers: exactly one option is right; wrong options should be plausible mistakes a learner would make, not nonsense. Put the right one in a random position.
9. Mix the difficulty: a few easy warm-ups, mostly solid practice, a few that make them think.
10. why: explain each answer in plain English, pointing back to the rule. tests: the section number the problem is mainly about.

HOW ITEMS ARE SHOWN
- A blank inside a sentence: put the text before it in pre and after it in post (for example pre "学校", post "行く。", answers ["に", "へ"]).
- A prompt line plus a typed answer: put the prompt in q (for conjugation: "食べる → negative"; for reorder: "学生 / は / 私 / だ").
- A question with options: q plus choices.
${words?.length ? `\nKNOWN WORDS (${words.length})\n${words.join(' ')}\n` : ''}
SECTIONS
${corpusText(lessons)}`;
}

const str = (x) => (typeof x === 'string' ? x.trim() : '');
function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Keeps only usable items, shapes them as drill items, and shuffles the options. */
export function cleanPractice(r) {
  const sections = [];
  for (const s of Array.isArray(r?.sections) ? r.sections : []) {
    const items = [];
    for (const it of Array.isArray(s?.items) ? s.items : []) {
      const a = (Array.isArray(it?.answers) ? it.answers : []).map(str).filter(Boolean);
      if (!a.length) continue;
      const out = { a, why: str(it.why), tests: str(it.tests) };
      for (const k of ['q', 'pre', 'post']) if (str(it[k])) out[k] = str(it[k]);
      if (!out.q && !out.pre && !out.post) continue;
      const choices = [...new Set((Array.isArray(it.choices) ? it.choices : []).map(str).filter(Boolean))];
      if (choices.length) {
        if (!choices.includes(a[0])) continue; // the right answer must be one of the options
        out.a = [a[0]];
        out.choices = shuffle(choices);
      }
      if (!out.choices && out.a.every((x) => x.length <= 2) && (out.pre || out.post)) out.short = true;
      items.push(out);
    }
    if (items.length) sections.push({ kind: KIND_KEYS.includes(s.kind) ? s.kind : 'choose', title: str(s.title), passage: str(s.passage), items });
  }
  return { sections };
}

// The last generated set, plus your picks, are kept on this device.
const SET_KEY = 'gd-prac-set';
export const loadSet = () => load(SET_KEY, null);
export function saveSet(set) {
  const old = loadSet();
  if (old?.at) old.sections?.forEach((_, i) => { try { localStorage.removeItem(`gd-drill-${drillLessonId(old)}-s${i}`); } catch { /* ignore */ } });
  save(SET_KEY, set);
}
export const drillLessonId = (set) => `practice-${set.at}`;
