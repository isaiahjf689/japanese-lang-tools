// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { levelOf, rows, STORY_READY } from '../helpers.js';
import { storyPrompt, repairPrompt } from '../../src/lib/prompts/story.js';
import { reviewPrompt } from '../../src/lib/prompts/review.js';
import { systemPrompt, splitReply } from '../../src/lib/prompts/chat.js';
import { POS, allowedRows, listText, practicePrompt, groupByPos } from '../../src/lib/prompts/practice.js';

const level = levelOf();

describe('reader prompts', () => {
  it('sentences mode: count by length, focus on the newest grammar point, no questions', () => {
    const p = storyPrompt(level, { type: 'sentences', len: 1000, pct: 0, topic: '' });
    expect(p).toMatch(/^Write 18 short, unconnected Japanese example sentences/);
    expect(p).toContain('FOCUS: the learner just started on "です" (To be, is (polite)). Use it naturally in about half of the sentences.');
    expect(p).toContain('questions must be an empty list.');
    expect(p).toContain('NOT LEARNED YET, DO NOT USE AT ALL:');
    expect(p).toMatch(/contexts: for each sentence.*never translate/);
  });

  it('stories get no context lines; repairs keep them in sync', () => {
    expect(storyPrompt(level, { type: 'story', len: 300, pct: 0, topic: '' })).toContain('contexts must be an empty list.');
    const p = repairPrompt(level, { title: 'T', text: 'a\nb', questions: [], contexts: ['(You, to a friend)', '(A shop clerk)'] }, { badWords: ['x'], pct: 0 });
    expect(p).toContain('CONTEXTS (one per line):\n(You, to a friend)\n(A shop clerk)');
    expect(p).toContain('return contexts with one line per sentence');
  });

  it('story mode with new words and a topic', () => {
    const p = storyPrompt(levelOf(STORY_READY), { type: 'dialogue', len: 600, pct: 5, topic: 'the beach' });
    expect(p).toMatch(/^Write a dialogue between two people .* about 600 characters long, about: the beach\./);
    expect(p).toContain('at most 5% of the words');
    expect(p).toContain('Write 3 short comprehension questions');
  });

  it('lists the allowed words for the model', () => {
    expect(storyPrompt(level, { type: 'story', len: 300, pct: 0, topic: '' }).split('ALLOWED WORDS\n')[1].split(' ')).toHaveLength(level.allowed.size);
  });

  it('repair: only the lines that apply', () => {
    const prev = { title: 'T', text: '本', questions: [{ q: 'Q', a: 'A' }] };
    const p = repairPrompt(level, prev, { badWords: ['寒い'], badGrammar: [], pct: 0 });
    expect(p).toContain('WORDS TO REMOVE: 寒い');
    expect(p).not.toContain('GRAMMAR TO REMOVE');
    expect(p).not.toContain('BROKEN SENTENCES');
    expect(p).toContain('new_words must be an empty list.');
    expect(p).toContain('QUESTIONS:\nQ (A)');
  });

  it('review: names allowed new words', () => {
    expect(reviewPrompt(level, '本', [{ word: '駅' }])).toContain('plus these new words: 駅');
  });
});

describe('chat prompts', () => {
  it('role, grammar limits and format', () => {
    const p = systemPrompt(level, 'friend', 0);
    expect(p).toContain('ROLE: You are my close Japanese friend');
    expect(p).toContain('NOT LEARNED YET, NEVER USE:');
    expect(p).toContain('Never use a word that is not on the list.');
  });

  it('splits replies at the --- line', () => {
    expect(splitReply('元気？\n---\nNote here')).toEqual({ jp: '元気？', notes: 'Note here' });
    expect(splitReply('元気？')).toEqual({ jp: '元気？', notes: '' });
  });
});

describe('practice prompt', () => {
  const all = new Set(POS.map(([k]) => k));
  it('filters by part of speech and groups words', () => {
    const nouns = allowedRows(rows, 200, 5, new Set(['noun']));
    expect(nouns.every((r) => r[5] === 'noun')).toBe(true);
    expect(groupByPos(allowedRows(rows, 200, 5, all)).map(([k]) => k)[0]).toBe('noun');
  });

  it('builds rules from the options', () => {
    const list = listText({ ka: 200, wk: 5, rows: allowedRows(rows, 200, 5, all), grammar: ['だ'] });
    expect(list).toMatch(/^Allowed vocabulary \(Kaishi 1–200 \+ WaniKani levels 1–5\)/);
    expect(list).toMatch(/GRAMMAR: だ$/);
    const p = practicePrompt({ list, hasGram: true, practice: new Set(['story', 'scenarios']), nuance: false, newPct: 3 });
    expect(p).toContain('1. Scenarios:');
    expect(p).toContain('2. Short story:');
    expect(p).toContain('at or under 3% of the words');
    expect(p).not.toContain('PARTICLE NUANCE');
    expect(practicePrompt({ list, hasGram: false, practice: new Set(), nuance: true, newPct: 0 })).toContain('Ask me what kind of practice I want.');
  });
});
