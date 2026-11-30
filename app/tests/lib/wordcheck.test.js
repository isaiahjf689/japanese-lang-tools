// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { levelOf, analyzer, kinds, STORY_READY, data } from '../helpers.js';
import { buildLevel, storyReady, focusPoint } from '../../src/lib/level.js';
import { knownPct, offWords } from '../../src/lib/wordcheck.js';

const STATION = [{ word: '駅', reading: 'えき', meaning: 'station' }];

describe('level', () => {
  it('allows words up to the Kaishi count or WaniKani level', () => {
    const small = buildLevel(data.rows, 10, 0, []), big = levelOf();
    expect(small.allowed.size).toBeLessThan(big.allowed.size);
    expect(big.allowed.has('本')).toBe(true);
    expect(big.allowed.has('寒い')).toBe(false);
  });

  it('is story-ready only with a verb form plus を and に', () => {
    expect(storyReady(levelOf())).toBe(false);
    expect(storyReady(levelOf(STORY_READY))).toBe(true);
    expect(storyReady(levelOf([]))).toBe(true); // nothing checked: nothing to enforce
  });

  it('focuses on the most recently ticked grammar point', () => {
    expect(focusPoint(levelOf(STORY_READY)).name).toBe('に');
    expect(focusPoint(levelOf([]))).toBe(null);
  });
});

describe('word check', () => {
  const check = analyzer(levelOf());

  it('marks known, off-list and grammar words', async () => {
    expect(kinds(await check('今日は寒いです。'))).toEqual(['今日:known', 'は:gram', '寒い:off', 'です:gram', '。:gram']);
  });

  it('glues tokens into one dictionary word when that helps (日本+語)', async () => {
    expect(kinds(await check('日本語の本を読んでいます。'))[0]).toBe('日本語:known');
  });

  it('accepts words from the AI new-words table as new', async () => {
    const r = await check('駅へ行きました。', STATION);
    expect(kinds(r)[0]).toBe('駅:new');
    expect(offWords(r)).toEqual([]);
    expect(r.unknown.get('駅').info.meaning).toBe('station');
  });

  it('flags grammar that is not checked yet', async () => {
    const r = await check('日本語の本を読んでいます。');
    expect([...r.gramOff.keys()]).toEqual(expect.arrayContaining(['の', 'を', 'verbs (dictionary form)', 'て-form', '〜ている']));
  });

  it('flags a dropped particle in strict mode only', async () => {
    const strict = kinds(await check('私は毎日本読む。'));
    const casual = kinds(await analyzer(levelOf(), { strict: false })('私は毎日本読む。'));
    expect(strict.some((k) => k.includes('missing particle'))).toBe(true);
    expect(casual.some((k) => k.includes('missing particle'))).toBe(false);
  });

  it('enforces no grammar when none is checked', async () => {
    const r = await analyzer(levelOf([]))('日本語の本を読んでいます。');
    expect(r.gramOff.size).toBe(0);
  });

  it('computes coverage', async () => {
    const r = await check('今日は寒いです。');
    expect([r.content, r.known, knownPct(r)]).toEqual([2, 1, 50]);
  });
});
