// Story generation: write → check word by word → up to 2 minimal repairs → optional naturalness review.
import { noSpaces } from '../text.js';
import { offWords } from '../wordcheck.js';
import { STORY_SCHEMA, storyPrompt, repairPrompt } from '../prompts/story.js';
import { REVIEW_SCHEMA, reviewPrompt } from '../prompts/review.js';
import { applyReview } from './applyReview.js';

const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const FATAL = /API|key|declined|room/i;

/** Normalizes an AI story reply. New words are ignored when the learner allows none (no excuses). */
export function cleanStory(s, pct) {
  if (!s || typeof s.text !== 'string' || !s.text.trim()) throw new Error('The AI returned an empty story. Try again.');
  return {
    ...s,
    questions: Array.isArray(s.questions) ? s.questions : [],
    contexts: Array.isArray(s.contexts) ? s.contexts.map((c) => String(c || '').trim()) : [],
    text: noSpaces(s.text),
    new_words: pct && Array.isArray(s.new_words) ? s.new_words.filter((x) => x && x.word) : [],
  };
}

function score(r, pct) {
  const off = offWords(r), badG = [...r.gramOff.keys()];
  const newPct = r.content ? (100 * (r.content - r.known)) / r.content : 0;
  return { off, badG, newPct, value: (off.length + badG.length) * 10 + Math.max(0, newPct - pct), clean: !off.length && !badG.length && newPct <= pct + 0.5 };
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
    const prompt = attempt === 1 ? storyPrompt(level, options) : repairPrompt(level, best.story, { ...fix, pct });
    const story = cleanStory(await askStory(prompt, attempt === 1 ? 'writer' : 'reviewer'), pct);
    const res = await analyze(story.text, story.new_words);
    const sc = score(res, pct);
    if (!best || sc.value < best.score) best = { story, res, score: sc.value };
    if (sc.clean) break;
    const words = [...new Set(sc.off)];
    fix = { badWords: words.length || sc.badG.length ? words : [...res.unknown.keys()], badGrammar: sc.badG };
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
  return { story, res, message: doneMessage(story, res) };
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
