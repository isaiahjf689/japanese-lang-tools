// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { practiceLessons, lessonsUpTo, practicePrompt, cleanPractice, estimateTokens, PRACTICE_SCHEMA, KIND_KEYS } from '../../src/lib/guide/practice.js';
import { isCorrect } from '../../src/lib/guide/drill.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../../public/guide/${f}`, import.meta.url), 'utf8'));
const index = read('index.json');

describe('practice problems', () => {
  it('offers sections from Basic Grammar on, without the exercise pages', () => {
    const all = practiceLessons(index);
    expect(all[0].id).toBe('3.1');
    expect(all.some((l) => l.id.endsWith('-ex'))).toBe(false);
    expect(lessonsUpTo(index, '3.5').map((l) => l.id)).toEqual(['3.1', '3.2', '3.3', '3.4', '3.5']);
    expect(lessonsUpTo(index, 'nope')).toEqual([]);
  });

  it('sends every section up to the pick, weights the newest, and rules out EN → JP', () => {
    const lessons = lessonsUpTo(index, '3.4').map((l) => read(`${l.id}.json`));
    const p = practicePrompt({ lessons, kinds: ['particles', 'meaning'], count: 20, words: ['学生', '先生'] });
    for (const id of ['3.1', '3.2', '3.3', '3.4']) expect(p).toContain(`=== SECTION ${id} `);
    expect(p).not.toContain('SECTION 3.5');
    expect(p).toMatch(/40% should test section 3\.4/);
    expect(p).toMatch(/Never ask the learner to translate English into Japanese/);
    expect(p).toContain('- particles:');
    expect(p).not.toContain('- reorder:');
    expect(p).toContain('KNOWN WORDS (2)\n学生 先生');
    expect(estimateTokens(p)).toBeGreaterThan(1000);
  });

  it('schema lists every kind', () => {
    expect(PRACTICE_SCHEMA.properties.sections.items.properties.kind.enum).toEqual(KIND_KEYS);
  });

  it('cleans AI output into drill items', () => {
    const r = cleanPractice({ sections: [
      { kind: 'particles', title: 'Fill in', items: [
        { pre: '学校', post: '行く。', answers: ['に', 'へ'], why: 'Target', tests: '3.8' },
        { pre: '', answers: ['に'], why: 'nothing to show' },
      ] },
      { kind: 'meaning', title: 'Meaning', items: [
        { q: '学生じゃない。', choices: ['Is a student.', 'Is not a student.', 'Was a student.'], answers: ['Is not a student.'], why: 'じゃない is negative', tests: '3.2' },
        { q: 'bad', choices: ['a', 'b'], answers: ['c'], why: 'answer not in choices' },
      ] },
      { kind: 'weird', title: 'Empty', items: [] },
    ] });
    expect(r.sections).toHaveLength(2);
    const [fill, mean] = r.sections;
    expect(fill.items).toHaveLength(1);
    expect(fill.items[0]).toMatchObject({ pre: '学校', post: '行く。', a: ['に', 'へ'], short: true, tests: '3.8' });
    expect(isCorrect('へ', fill.items[0].a, fill.items[0].pre, fill.items[0].post)).toBe(true);
    expect(isCorrect('学校に行く', fill.items[0].a, fill.items[0].pre, fill.items[0].post)).toBe(true);
    expect(mean.items).toHaveLength(1);
    expect(mean.items[0].a).toEqual(['Is not a student.']);
    expect([...mean.items[0].choices].sort()).toEqual(['Is a student.', 'Is not a student.', 'Was a student.']);
    expect(cleanPractice(null)).toEqual({ sections: [] });
  });
});
