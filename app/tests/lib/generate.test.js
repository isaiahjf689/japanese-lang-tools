// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { levelOf, analyzer } from '../helpers.js';
import { generateStory, cleanStory, pastedStory } from '../../src/lib/reader/generate.js';
import { applyReview } from '../../src/lib/reader/applyReview.js';

const level = levelOf();
const analyze = analyzer(level);
const story = (text, extra = {}) => ({ title: '朝', text, new_words: [], questions: [], ...extra });
const CLEAN = story('今日は元気です。\n私は本が好きです。');

/** Fake ask: replies from a script by prompt kind, and records each call. */
function script({ writes, review }) {
  const calls = [];
  let w = 0;
  const ask = async (prompt, opts) => {
    const kind = prompt.startsWith('You are a native Japanese editor') ? 'review' : prompt.startsWith('You are fixing') ? 'repair' : 'write';
    calls.push({ kind, job: opts.job, prompt });
    if (kind === 'review') return structuredClone(review);
    return structuredClone(writes[Math.min(w++, writes.length - 1)]);
  };
  return { ask, calls };
}

const opts = (o = {}) => ({ type: 'story', len: 300, pct: 0, topic: '', review: false, ...o });

describe('generateStory', () => {
  it('stops after the first draft when everything is on the list', async () => {
    const { ask, calls } = script({ writes: [CLEAN] });
    const out = await generateStory({ level, options: opts(), ask, analyze });
    expect(calls.map((c) => c.kind)).toEqual(['write']);
    expect(calls[0].job).toBe('writer');
    expect(out.message).toBe('Done. Every word and grammar point is on your list.');
  });

  it('repairs unknown words with the reviewer model, at most twice', async () => {
    const statuses = [];
    const { ask, calls } = script({ writes: [story('今日は寒いです。'), story('今日は寒いです。'), story('今日は寒いです。')] });
    const out = await generateStory({ level, options: opts(), ask, analyze, onStatus: (s) => statuses.push(s) });
    expect(calls.map((c) => [c.kind, c.job])).toEqual([['write', 'writer'], ['repair', 'reviewer'], ['repair', 'reviewer']]);
    expect(calls[1].prompt).toContain('WORDS TO REMOVE: 寒い');
    expect(statuses).toContain('Fixing 1 word you don\'t know yet…');
    expect(out.message).toBe('Done, but 1 word (yellow) slipped through anyway.');
  });

  it('keeps the best attempt', async () => {
    const { ask } = script({ writes: [story('今日は寒いです。'), CLEAN] });
    const out = await generateStory({ level, options: opts(), ask, analyze });
    expect(out.story.text).toBe(CLEAN.text);
  });

  it('asks for grammar repairs, including dropped particles', async () => {
    const { ask, calls } = script({ writes: [story('私は毎日本読む。'), CLEAN] });
    await generateStory({ level, options: opts(), ask, analyze });
    expect(calls[1].prompt).toContain('GRAMMAR TO REMOVE (not learned yet): verbs (dictionary form)');
    expect(calls[1].prompt).toContain('BROKEN SENTENCES');
  });

  it('sentences mode: repairs a short draft, then writes one context line per final sentence', async () => {
    const eight = Array.from({ length: 8 }, () => '私は元気です。').join('\n');
    const calls = [];
    const ask = async (prompt) => {
      calls.push(prompt);
      if (prompt.startsWith('These are unconnected')) return { contexts: ['(You, to a friend)', '(You, at school)'] }; // fewer than 8: padded
      return calls.length === 1 ? story('私は元気です。\n本が好きです。') : story(eight);
    };
    const out = await generateStory({ level, options: opts({ type: 'sentences', len: 300 }), ask, analyze });
    expect(calls[1]).toContain('add new sentences until it has 8');
    expect(out.story.text).toBe(eight);
    expect(calls.at(-1)).toMatch(/^These are unconnected[\s\S]*8\. 私は元気です。$/);
    expect(out.story.contexts).toHaveLength(8);
    expect(out.story.contexts.slice(0, 3)).toEqual(['(You, to a friend)', '(You, at school)', '']);
  });

  it('says when fewer sentences than asked could be written', async () => {
    const ask = async (p) => (p.startsWith('These are unconnected') ? { contexts: [] } : story('私は元気です。'));
    const out = await generateStory({ level, options: opts({ type: 'sentences', len: 300 }), ask, analyze });
    expect(out.message).toMatch(/Only 1 of 8 sentences/);
  });

  it('ignores the new-words table when new words are off (no excuses)', () => {
    expect(cleanStory(story('駅', { new_words: [{ word: '駅' }] }), 0).new_words).toEqual([]);
    expect(cleanStory(story('駅', { new_words: [{ word: '駅' }, null] }), 2).new_words).toEqual([{ word: '駅' }]);
  });

  it('retries once on a garbled reply but not on API errors', async () => {
    let n = 0;
    const flaky = async () => { if (n++ === 0) throw new Error('Couldn\'t read the AI\'s story'); return CLEAN; };
    await expect(generateStory({ level, options: opts(), ask: flaky, analyze })).resolves.toBeTruthy();
    const broken = async () => { throw new Error('API error 401'); };
    await expect(generateStory({ level, options: opts(), ask: broken, analyze })).rejects.toThrow('API error 401');
  });

  it('runs the naturalness review and records failures without losing the story', async () => {
    const review = { changes: [{ original: '今日は元気です。', revised: '今日も元気です。', reason: 'flow' }], text: '今日も元気です。\n私は本が好きです。' };
    const ok = await generateStory({ level, options: opts({ review: true }), ...script({ writes: [CLEAN], review }), analyze });
    expect(ok.story.text).toBe(review.text);
    expect(ok.story.review).toEqual({ changes: [review.changes[0]], reverted: 0, dropped: false });

    const failing = { ask: async (p) => { if (p.startsWith('You are a native')) throw new Error('boom'); return CLEAN; } };
    const bad = await generateStory({ level, options: opts({ review: true }), ...failing, analyze });
    expect(bad.story.text).toBe(CLEAN.text);
    expect(bad.story.review).toEqual({ error: 'boom' });
  });
});

describe('applyReview', () => {
  it('undoes only the changes that add unknown words', async () => {
    const before = await analyze(CLEAN.text);
    const rv = {
      changes: [
        { original: '今日は元気です。', revised: '今日はとても寒いです。', reason: 'adds 寒い' },
        { original: '私は本が好きです。', revised: '私も本が好きです。', reason: 'fine' },
      ],
      text: '今日はとても寒いです。\n私も本が好きです。',
    };
    const out = await applyReview(CLEAN, before, rv, analyze);
    expect(out.text).toBe('今日は元気です。\n私も本が好きです。');
    expect(out.reverted).toBe(1);
    expect(out.changes.map((c) => c.reason)).toEqual(['fine']);
  });

  it('rebuilds the text from the change list when the full text does not match', async () => {
    const before = await analyze(CLEAN.text);
    const rv = { changes: [{ original: '私は本が好きです。', revised: '私も本が好きです。', reason: 'x' }], text: 'something else' };
    expect((await applyReview(CLEAN, before, rv, analyze)).text).toBe('今日は元気です。\n私も本が好きです。');
  });
});

it('titles pasted text from its start', () => {
  expect(pastedStory('今日は とても いい 天気でしたね、本当に。').title).toBe('今日はとてもいい天気でしたね…');
  expect(pastedStory('短い').title).toBe('短い');
});
