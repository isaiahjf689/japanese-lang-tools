// Story generation: write → check word by word → up to 2 minimal repairs → optional naturalness review.
import { noSpaces } from '../text.js';
import { offWords } from '../wordcheck.js';
import { STORY_SCHEMA, SENTENCE_COUNT, storyPrompt, repairPrompt } from '../prompts/story.js';
import { REVIEW_SCHEMA, reviewPrompt } from '../prompts/review.js';
import { CONTEXT_SCHEMA, contextPrompt } from '../prompts/context.js';
import { paragraphs } from '../wordcheck.js';
import { applyReview } from './applyReview.js';

const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const FATAL = /API|key|declined|room/i;

/** Normalizes an AI story reply. New words are ignored when the learner allows none (no excuses). */
export function cleanStory(s, pct) {
  if (!s || typeof s.text !== 'string' || !s.text.trim()) throw new Error('The AI returned an empty story. Try again.');
  return {
    ...s,
    questions: Array.isArray(s.questions) ? s.questions : [],
    text: noSpaces(s.text),
    new_words: pct && Array.isArray(s.new_words) ? s.new_words.filter((x) => x && x.word) : [],
  };
}

/** Lower is better. count (Sentences mode): missing sentences count against the draft too. */
function score(r, pct, text, count) {
  const off = offWords(r), badG = [...r.gramOff.keys()];
  const newPct = r.content ? (100 * (r.content - r.known)) / r.content : 0;
  const short = count ? Math.max(0, count - paragraphs(text).length) : 0;
  return {
    off, badG, newPct, short,
    value: (off.length + badG.length) * 10 + Math.max(0, newPct - pct) + short * 5,
    clean: !off.length && !badG.length && newPct <= pct + 0.5 && !short,
  };
}

/**
 * @param {object} p
 * @param {object} p.level
 * @param {{type,len,pct,topic,review:boolean}} p.options
 * @param {(prompt, opts)=>Promise<object>} p.ask
 * @param {(text, newWords)=>Promise<object>} p.analyze
 * @param {(msg:string)=>void} [p.onStatus]
 * @returns {Promise<{story, res, message}>}
 */
export async function generateStory({ level, options, ask, analyze, onStatus = () => {} }) {
  const { pct } = options;
  const count = options.type === 'sentences' ? SENTENCE_COUNT[options.len] || 12 : 0;
  const askStory = async (prompt, job) => {
    try { return await ask(prompt, { schema: STORY_SCHEMA, job }); } catch (e) {
      if (FATAL.test(e.message)) throw e;
      onStatus('That reply came back garbled, asking again…');
      return ask(prompt, { schema: STORY_SCHEMA, job });
    }
  };

  let best = null, fix = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    onStatus(attempt === 1 ? 'Writing your story…' : `Fixing what you don't know yet (pass ${attempt - 1} of 2)…`);
    const prompt = attempt === 1 ? storyPrompt(level, options) : repairPrompt(level, best.story, { ...fix, pct, count });
    const story = cleanStory(await askStory(prompt, attempt === 1 ? 'writer' : 'reviewer'), pct);
    const res = await analyze(story.text, story.new_words);
    const sc = score(res, pct, story.text, count);
    if (!best || sc.value < best.score) best = { story, res, score: sc.value };
    if (sc.clean) break;
    const words = [...new Set(sc.off)];
    fix = { badWords: words.length || sc.badG.length || sc.short ? words : [...res.unknown.keys()], badGrammar: sc.badG };
    if (attempt === 1) {
      const what = [fix.badWords.length && plural(fix.badWords.length, 'word'), sc.badG.length && plural(sc.badG.length, 'grammar point')].filter(Boolean).join(' and ');
      onStatus(`Fixing ${what} you don't know yet…`);
    }
  }

  let { story, res } = best;
  story.review = null;
  if (options.review) {
    onStatus('Checking naturalness…');
    try {
      const rv = await ask(reviewPrompt(level, story.text, story.new_words), { schema: REVIEW_SCHEMA, job: 'reviewer' });
      const out = await applyReview(story, res, rv, analyze);
      story = { ...story, text: out.text, review: { changes: out.changes, reverted: out.reverted || 0, dropped: !!out.dropped } };
      res = out.res;
    } catch (e) {
      story.review = { error: e.message || String(e) };
    }
  }
  if (count) story = { ...story, contexts: await writeContexts(story.text, ask, onStatus) };
  const lines = paragraphs(story.text).length;
  const short = count && lines < count ? ` Only ${lines} of ${count} sentences could be written with what you know so far.` : '';
  return { story, res, message: doneMessage(story, res) + short };
}

/** One context line per sentence line, written from the final text. Never fatal: no contexts on failure. */
async function writeContexts(text, ask, onStatus) {
  const lines = paragraphs(text);
  onStatus('Adding context lines…');
  try {
    const r = await ask(contextPrompt(lines), { schema: CONTEXT_SCHEMA, job: 'writer', maxTokens: 2000 });
    const c = Array.isArray(r?.contexts) ? r.contexts.map((x) => String(x || '').trim()) : [];
    return lines.map((_, i) => c[i] || '');
  } catch {
    return [];
  }
}

export function doneMessage(story, res) {
  const off = offWords(res).length, g = res.gramOff.size;
  if (!off && !g) return 'Done. Every word and grammar point is on your list' + (story.new_words.length ? ' (plus the new-words table).' : '.');
  const left = [off && plural(off, 'word') + ' (yellow)', g && plural(g, 'grammar point') + ' (purple underline)'].filter(Boolean).join(' and ');
  return `Done, but ${left} slipped through anyway.`;
}

/** A pasted text becomes a story with a short title from its start. */
export function pastedStory(t) {
  const flat = t.replace(/\s+/g, '');
  return { title: flat.slice(0, 14) + (flat.length > 14 ? '…' : ''), text: t, new_words: [], questions: [], contexts: [] };
}
