// "Summarize this page": the patterns a lesson teaches, what to understand, and what it lets you say.
import { load, save } from '../storage.js';
import { runsText } from './guide.js';

const cellText = (c) => runsText(c && !Array.isArray(c) ? c.h : c);

/** The lesson as plain text (headings, paragraphs, lists, boxes, tables), for the model to read. */
export function lessonText(blocks, depth = 0) {
  const out = [];
  for (const b of blocks) {
    if (b.t === 'h') out.push(`\n## ${b.id} ${b.text}`);
    else if (b.t === 'label') out.push(`\n${runsText(b.runs)}:`);
    else if (b.t === 'p') out.push(runsText(b.runs));
    else if (b.t === 'ol' || b.t === 'ul') b.items.forEach((it, k) => out.push(`${b.t === 'ol' ? `${(b.start || 1) + k}.` : '-'} ${runsText(it.runs).replace(/\n/g, ' / ')}`));
    else if (b.t === 'box') out.push(`[${b.title || 'Box'}]`, lessonText(b.blocks, depth + 1), '[end]');
    else if (b.t === 'table') out.push(`Table: ${b.title}`, ...b.rows.map((r) => r.map(cellText).join(' | ')));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const SUMMARY_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['patterns', 'key_points', 'you_can_now'],
  properties: {
    patterns: {
      type: 'array', description: 'Each grammar pattern or form the page teaches, in the order taught',
      items: {
        type: 'object', additionalProperties: false, required: ['form', 'meaning', 'example', 'example_en'],
        properties: {
          form: { type: 'string', description: 'The pattern, e.g. "Noun + じゃない" or "Verb (ru) → drop る + ない"' },
          meaning: { type: 'string', description: 'What it means or does, one short line' },
          example: { type: 'string', description: 'A Japanese example taken from the page' },
          example_en: { type: 'string', description: 'Its English' },
        },
      },
    },
    key_points: { type: 'array', items: { type: 'string' }, description: 'The important things to understand: rules, exceptions, nuance, common mistakes' },
    you_can_now: {
      type: 'array', description: 'How this page expands what the learner can express',
      items: {
        type: 'object', additionalProperties: false, required: ['what', 'example', 'example_en'],
        properties: {
          what: { type: 'string', description: 'Something you can now say, in plain English' },
          example: { type: 'string', description: 'A short Japanese example using this page’s grammar' },
          example_en: { type: 'string' },
        },
      },
    },
  },
};

export const summaryPrompt = (lesson) => `Summarize this lesson from Tae Kim's Japanese grammar guide for a beginner who just read it.

Return:
1. patterns: every grammar pattern or form the page teaches, in the order it teaches them. For each: the form, what it means or does in one short line, and one example taken from the page with its English.
2. key_points: the important things to understand: the rules, exceptions, nuance and easy mistakes the page points out. Short, plain sentences. Only what the page actually says or clearly implies.
3. you_can_now: how this page expands what the learner can express in Japanese. Concrete things they can now say that they couldn't before, each with a short, natural example using this page's grammar and simple words, plus its English.

Plain text in every field, no markdown. Japanese in normal Japanese script, no romaji.

LESSON: ${lesson.id} ${lesson.title}

${lessonText(lesson.blocks)}`;

const keyOf = (id) => `gd-sum-${id}`;
export const loadSummary = (id) => load(keyOf(id), null);
export const saveSummary = (id, s) => save(keyOf(id), { ...s, at: Date.now() });

/** Keeps only well-formed entries. */
export function cleanSummary(r) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  return {
    patterns: arr(r?.patterns).filter((p) => p && p.form),
    key_points: arr(r?.key_points).map(String).filter(Boolean),
    you_can_now: arr(r?.you_can_now).filter((y) => y && y.what),
  };
}
