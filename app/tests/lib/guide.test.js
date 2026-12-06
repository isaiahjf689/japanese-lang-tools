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
    expect(flatLessons(index)).toHaveLength(70);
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

describe('practice pages', async () => {
  const { isCorrect, normalize, lessonNum, isPracticeId } = await import('../../src/lib/guide/drill.js');
  const ex = read('3.2-ex.json');
  const drills = ex.blocks.filter((b) => b.t === 'drill');

  it('3.2 exercises sit right after 3.2', () => {
    const ids = flatLessons(index).map((l) => l.id);
    expect(ids.slice(ids.indexOf('3.2'), ids.indexOf('3.2') + 3)).toEqual(['3.2', '3.2-ex', '3.3']);
    expect(lessonNum('3.2-ex')).toBe('3.2');
    expect(isPracticeId('3.2-ex') && !isPracticeId('3.2')).toBe(true);
  });

  it('has all three exercises with the expected counts', () => {
    expect(drills.map((d) => d.items.length)).toEqual([20, 12, 8]);
    expect(lessonVocab(ex.blocks).get('中学校')).toMatchObject({ reading: 'ちゅうがっこう', meaning: 'middle school' });
  });

  it('checks answers forgivingly', () => {
    const [, two, qa] = drills;
    expect(isCorrect('大学だ。', two.items[0].a)).toBe(true);
    expect(isCorrect('だいがくだ', two.items[0].a)).toBe(true);
    expect(isCorrect(' 高校では ない ', two.items[1].a)).toBe(true);
    expect(isCorrect('高校だ', two.items[1].a)).toBe(false);
    expect(isCorrect('', two.items[0].a)).toBe(false);
    // Q5: これ？ about something away from the answerer → それ
    expect(isCorrect('それじゃない', qa.items[4].a, qa.items[4].pre)).toBe(true);
    expect(isCorrect('これじゃない', qa.items[4].a, qa.items[4].pre)).toBe(false);
    // the whole answer, うん included, works too; female answers drop だ
    expect(isCorrect('うん、友達。', qa.items[0].a, qa.items[0].pre)).toBe(true);
    expect(isCorrect('友達だ', qa.items[0].a, qa.items[0].pre)).toBe(false);
    expect(normalize('ＡＢ　だ。')).toBe('abだ');
  });
});


describe('3.3 particle exercises', async () => {
  const { isCorrect } = await import('../../src/lib/guide/drill.js');
  const drills = read('3.3-ex.json').blocks.filter((b) => b.t === 'drill');

  it('sits right after 3.3, with all three exercises', () => {
    const ids = flatLessons(index).map((l) => l.id);
    expect(ids[ids.indexOf('3.3') + 1]).toBe('3.3-ex');
    expect(drills.map((d) => d.items.length)).toEqual([10, 6, 10]);
  });

  it('checks sentences and particle blanks', () => {
    const [one, two, three] = drills;
    expect(isCorrect('これは何？', one.items[3].a)).toBe(true);
    expect(isCorrect('これはなん', one.items[3].a)).toBe(true);
    expect(isCorrect('これが何', one.items[3].a)).toBe(false);
    expect(isCorrect('も', two.items[0].a, two.items[0].pre, two.items[0].post)).toBe(true);
    expect(isCorrect('今日は雨だ。昨日も雨だった。', two.items[0].a, two.items[0].pre, two.items[0].post)).toBe(true);
    expect(isCorrect('は', two.items[0].a, two.items[0].pre, two.items[0].post)).toBe(false);
    expect(three.items.map((it) => it.a[0]).join('')).toBe('はがははもははがはは');
  });
});

describe('3.4–3.7 exercises', async () => {
  const { isCorrect } = await import('../../src/lib/guide/drill.js');
  const drills = (id) => read(`${id}.json`).blocks.filter((b) => b.t === 'drill');
  const item = (id, d, q) => drills(id)[d].items.find((it) => it.q === q);

  it('each practice page follows its lesson', () => {
    const ids = flatLessons(index).map((l) => l.id);
    for (const n of ['3.4', '3.5', '3.6', '3.7']) expect(ids[ids.indexOf(n) + 1]).toBe(`${n}-ex`);
  });

  it('adjectives: n/a for i-adjective declaratives, いい → よ', () => {
    const [conj, sent] = drills('3.4-ex');
    expect(conj.items).toHaveLength(52);
    expect(isCorrect('N/A', conj.items[0].a)).toBe(true); // 面白い declarative
    expect(isCorrect('いいくない', conj.items[29].a)).toBe(false);
    expect(isCorrect('よくない', conj.items[29].a)).toBe(true);
    expect(isCorrect('静かだ', conj.items[32].a)).toBe(true);
    expect(sent.items.filter((it) => it.a)).toHaveLength(12);
  });

  it('verbs: classification, negative, past, past negative', () => {
    expect(item('3.5-ex', 0, '入る').a).toEqual(['u-verb']);
    expect(item('3.5-ex', 0, '来る').a).toEqual(['exception']);
    expect(isCorrect('こない', item('3.6-ex', 0, '来る').a)).toBe(true);
    expect(isCorrect('買わない', item('3.6-ex', 0, '買う').a)).toBe(true);
    expect(isCorrect('行った', item('3.7-ex', 0, '行く').a)).toBe(true);
    expect(isCorrect('行いた', item('3.7-ex', 0, '行く').a)).toBe(false);
    expect(isCorrect('泳いだ', item('3.7-ex', 0, '泳ぐ').a)).toBe(true);
    expect(isCorrect('死ななかった', item('3.7-ex', 1, '死ぬ').a)).toBe(true);
  });
});

describe('Tofugu links', async () => {
  const { TOFUGU } = await import('../../src/lib/guide/tofugu.js');
  const ids = new Set();
  const walk = (bs) => bs.forEach((b) => { if (b.t === 'h') ids.add(b.id); if (b.t === 'box') walk(b.blocks); });
  for (const l of flatLessons(index)) { ids.add(l.id); walk(read(`${l.id}.json`).blocks); }

  it('point at headings or lessons that exist', () => {
    expect(Object.keys(TOFUGU).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('marks lessons that have one', async () => {
    const { hasTofugu } = await import('../../src/lib/guide/tofugu.js');
    expect(['3.1', '3.8', '3.10', '5.9', '6.10'].map(hasTofugu)).toEqual([false, true, true, true, false]);
  });

  it('are Tofugu https links with titles', () => {
    for (const links of Object.values(TOFUGU)) for (const l of links) {
      expect(l.url).toMatch(/^https:\/\/www\.tofugu\.com\/japanese(-grammar)?\/[a-z-]+\/$/);
      expect(l.title).toBeTruthy();
    }
  });
});
