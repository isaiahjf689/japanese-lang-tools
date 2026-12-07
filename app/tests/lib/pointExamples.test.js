// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { levelOf, analyzer } from '../helpers.js';
import { generatePoint, pointPrompt, pointId } from '../../src/lib/guide/pointExamples.js';
import { offWords } from '../../src/lib/wordcheck.js';

const level = levelOf();
const offList = async (jp) => offWords(await analyzer(level)(jp));
const point = { title: 'Particle に', url: 'https://www.tofugu.com/japanese-grammar/particle-ni/' };

describe('point examples', () => {
  it('ids a point by its link', () => {
    expect(pointId(point.url)).toBe('particle-ni');
    expect(pointId('https://www.tofugu.com/japanese/ni-vs-de/')).toBe('ni-vs-de');
  });

  it('asks for marked sentences on the point, with only the allowed words', () => {
    const p = pointPrompt(level, point, '3.8.2 The 「に」 particle');
    expect(p).toContain('GRAMMAR POINT: Particle に');
    expect(p).toContain('3.8.2 The 「に」 particle');
    expect(p).toMatch(/Put ⟦ and ⟧ around/);
    expect(p).toContain('ALLOWED WORDS');
    expect(p).not.toMatch(/tofugu\.com/);
  });

  it('replaces sentences that still have unknown words, once', async () => {
    const calls = [];
    const ask = async (prompt) => {
      calls.push(prompt);
      if (calls.length === 1) return { items: [{ jp: '私は⟦食べない⟧。', en: 'I do not eat.' }, { jp: '今日は⟦寒くない⟧。', en: 'Today is not cold.' }] };
      return { items: [{ jp: '先生は⟦食べない⟧。', en: 'The teacher does not eat.' }] };
    };
    const out = await generatePoint({ point, section: '3.8.2', level, ask, offList });
    expect(calls[1]).toMatch(/not on the list: 寒い/);
    expect(out).toHaveLength(2);
    expect(out[0].runs).toEqual(['私は', ['食べない', 'h'], '。', '\nI do not eat.']);
    expect(out[1].runs[0]).toBe('先生は');
    expect(out.every((x) => x.still.length === 0)).toBe(true);
  });
});
