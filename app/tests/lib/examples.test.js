// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { levelOf, analyzer } from '../helpers.js';
import { collectExamples, toMarked, fromMarked, rewriteLesson, examplesPrompt } from '../../src/lib/guide/examples.js';
import { offWords } from '../../src/lib/wordcheck.js';

const lesson = JSON.parse(readFileSync(new URL('../../public/guide/3.6.json', import.meta.url), 'utf8'));
const level = levelOf();
const offList = async (jp) => offWords(await analyzer(level)(jp));

describe('examples', () => {
  it('finds example sentences (not vocabulary or rules)', () => {
    const ex = collectExamples(lesson.blocks);
    expect(ex.length).toBeGreaterThan(5);
    expect(toMarked(ex[0].runs)).toEqual({ jp: 'アリスは⟦食べない⟧。', en: 'As for Alice, does not eat.' });
  });

  it('round-trips the highlight', () => {
    expect(fromMarked('私は⟦食べない⟧。', 'I do not eat.')).toEqual(['私は', ['食べない', 'h'], '。', '\nI do not eat.']);
  });

  it('asks to keep grammar and swap only vocabulary', () => {
    const p = examplesPrompt(level, lesson, [{ key: '3.0', jp: 'アリスは⟦食べない⟧。', en: 'As for Alice, does not eat.' }]);
    expect(p).toMatch(/swap out vocabulary the learner doesn't know/);
    expect(p).toMatch(/keep the markers/);
    expect(p).toContain('[3.0] アリスは⟦食べない⟧。');
  });
});

describe('rewriteLesson', () => {
  it('keeps unchanged ones flagged, retries words still unknown once', async () => {
    const ex = collectExamples(lesson.blocks).slice(0, 2);
    const mini = { ...lesson, blocks: lesson.blocks }; // use the real lesson
    const calls = [];
    const ask = async (prompt) => {
      calls.push(prompt);
      const keys = [...prompt.matchAll(/^\[([^\]]+)\]/gm)].map((m) => m[1]);
      if (calls.length === 1) return { items: keys.map((k) => ({ key: k, jp: k === ex[0].key ? '今日は⟦寒くない⟧。' : toMarked(collectExamples(lesson.blocks).find((x) => x.key === k).runs).jp, en: 'x' })) };
      return { items: keys.filter((k) => k === ex[0].key).map((k) => ({ key: k, jp: '私は⟦食べない⟧。', en: 'I do not eat.' })) };
    };
    const out = await rewriteLesson({ lesson: mini, level, ask, offList });
    expect(calls[1]).toMatch(/still not on the list: 寒い/);
    expect(out[ex[0].key].runs).toEqual(['私は', ['食べない', 'h'], '。', '\nI do not eat.']);
    expect(out[ex[0].key].still).toEqual([]);
    expect(out[ex[1].key].same).toBe(true);
  });
});
