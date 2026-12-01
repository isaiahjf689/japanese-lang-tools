// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tokenize, data } from '../helpers.js';
import { parseVocab, lessonVocab, flatLessons, runsText } from '../../src/lib/guide/guide.js';
import { segment, define } from '../../src/lib/guide/define.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../../public/guide/${f}`, import.meta.url), 'utf8'));
const index = read('index.json');
const dict = read('dict.json').words;

describe('extracted guide', () => {
  it('has every chapter and lesson', () => {
    expect(index.chapters.map((c) => c.title)).toEqual(['Introduction', 'The Writing System', 'Basic Grammar', 'Essential Grammar', 'Special Expressions', 'Advanced Topics']);
    expect(flatLessons(index)).toHaveLength(64);
    expect(index.license).toMatch(/NonCommercial-ShareAlike/);
  });

  it('keeps lessons word for word, with their structure', () => {
    const l = read('3.2.json');
    expect(l.blocks.filter((b) => b.t === 'h').map((b) => b.id)).toEqual(['3.2.1', '3.2.2', '3.2.3', '3.2.4']);
    const firstP = l.blocks.find((b) => b.t === 'p');
    expect(runsText(firstP.runs)).toMatch(/^One of the trickiest part of Japanese is that there is no verb for the state-of-being/);
    expect(firstP.runs).toContainEqual([' only', 'b'].map((x, i) => (i ? x : 'only')));
    const box = l.blocks.find((b) => b.t === 'box');
    expect(box.title).toBe('Declaring that something is so using 「だ」');
    const ex = l.blocks.find((b, i) => b.t === 'ol' && runsText(l.blocks[i - 1]?.runs) === 'Examples');
    expect(ex.items.map((it) => runsText(it.runs))).toEqual(['人だ。\nIs person.', '学生だ。\nIs student.', '元気だ。\nIs well.']);
    expect(ex.items[0].runs).toContainEqual(['だ', 'h']); // orange highlight kept
  });

  it('kanji are normal kanji, not the PDF’s radical code points', () => {
    expect(JSON.stringify(read('3.2.json'))).not.toMatch(/[⺀-⿟]/);
  });

  it('tables keep columns and header cells', () => {
    const t = read('3.6.json').blocks.find((b) => b.t === 'table');
    expect(t.title).toBe('Negative form conjugation examples');
    expect(t.rows[0].map((c) => runsText(c.h))).toEqual(['ru-verb', 'u-verb', 'exception']);
    expect(runsText(t.rows[1][2])).toBe('する → しない');
  });
});

describe('vocabulary lines', () => {
  it.each([
    ['学生【がく・せい】- student', { word: '学生', reading: 'がくせい', meaning: 'student', type: '' }],
    ['持つ【も・つ】(u-verb) - to hold', { word: '持つ', reading: 'もつ', meaning: 'to hold', type: 'u-verb' }],
    ['えんぴつ - pencil', { word: 'えんぴつ', reading: '', meaning: 'pencil', type: '' }],
  ])('%s', (line, expected) => expect(parseVocab(line)).toMatchObject(expected));

  it('collects a lesson’s vocabulary', () => {
    const v = lessonVocab(read('3.2.json').blocks);
    expect(v.get('元気')).toMatchObject({ reading: 'げんき', meaning: 'healthy; lively' });
  });
});

describe('tap to define', () => {
  const known = (w) => !!dict[w] || data.all.has(w);
  const groups = async (s) => segment(await tokenize(s), known);

  it('groups compounds and skips punctuation', async () => {
    const g = await groups('日本語の本を読んでいます。');
    expect(g.filter((x) => x.tap).map((x) => x.surface)).toContain('日本語');
    expect(g.find((x) => x.surface === '。').tap).toBe(false);
  });

  it('lesson vocabulary, then your deck, then the dictionary', async () => {
    const [g] = await groups('学生');
    const info = define(g, { vocab: lessonVocab(read('3.2.json').blocks), deckLookup: data.lookup, dict });
    expect(info.sources.map((s) => s.label)).toEqual(['This lesson', 'Your deck', 'Dictionary']);
    expect(info.sources[0].meanings[0]).toBe('student');
  });

  it('particles get their particle meaning, conjugated words their dictionary form', async () => {
    const g = await groups('私は本を食べない');
    const ha = define(g.find((x) => x.surface === 'は'), { vocab: new Map(), deckLookup: () => null, dict });
    expect(ha.pos).toBe('particle');
    expect(ha.sources[0].meanings[0]).toMatch(/topic/);
    const tabenai = define(g.find((x) => x.surface.startsWith('食べ')), { vocab: new Map(), deckLookup: () => null, dict });
    expect(tabenai.word).toBe('食べる');
    expect(tabenai.from).toMatch(/^食べ/);
    expect(tabenai.sources.at(-1).meanings[0]).toBe('to eat');
  });
});

describe('lesson text for summaries', async () => {
  const { lessonText, summaryPrompt } = await import('../../src/lib/guide/summary.js');
  it('keeps headings, examples, boxes and tables', () => {
    const t = lessonText(read('3.6.json').blocks);
    expect(t).toContain('## 3.6.1 Conjugating verbs into the negative');
    expect(t).toContain('アリスは食べない。 / As for Alice, does not eat.');
    expect(t).toContain('Table: Negative form conjugation examples');
    expect(t).toContain('[Conjugation rules for negative verbs]');
    expect(summaryPrompt({ id: '3.6', title: 'Negative Verbs', blocks: [] })).toMatch(/patterns.*key_points.*you_can_now/s);
  });
});
