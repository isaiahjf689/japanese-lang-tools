// Builds public/guide/dict.json: JMdict entries for every word in the grammar guide, for tap-to-define.
//
// Usage: node scripts/build-guide-dict.mjs <path to @johnmorrisdotca/jisho package> public/guide
// The package's data files are read as text (JMdict rows, tab-separated); none of its code is run.
//
// JMdict is the property of the Electronic Dictionary Research and Development Group (EDRDG), used under the
// Creative Commons Attribution-ShareAlike 4.0 licence and the Group's conditions: https://www.edrdg.org/edrdg/licence.html.
// dict.json is derived from it and shared under the same licence.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import kuromoji from 'kuromoji';

const [pkg, guideDir] = process.argv.slice(2);
const wordsDir = join(pkg, 'dist/data/words');

// ---- JMdict rows: reading \t written|forms \t flags \t sense \t sense…  (sense = marks¦gloss¦gloss)
const entries = new Map(); // key (written form or reading) -> [{ r, w, c, s: [[gloss…]…] }]
for (const f of readdirSync(wordsDir).filter((f) => /^r\w+\.data\.js$/.test(f))) {
  for (const m of readFileSync(join(wordsDir, f), 'utf8').matchAll(/^\s+("(?:[^"\\]|\\.)*"),?$/gm)) {
    const [reading, written, flags, ...senses] = JSON.parse(m[1]).split('\t');
    const e = {
      r: reading,
      w: written ? written.split('|') : [],
      c: flags.includes('C'),
      s: senses.map((x) => x.split('¦').slice(1).filter(Boolean)).filter((g) => g.length),
    };
    if (!e.s.length) continue;
    for (const k of new Set([...e.w, reading])) {
      if (!entries.has(k)) entries.set(k, []);
      entries.get(k).push(e);
    }
  }
}
console.log('JMdict keys:', entries.size);

// ---- every Japanese stretch of text in the guide
const index = JSON.parse(readFileSync(join(guideDir, 'index.json'), 'utf8'));
const texts = [];
const runsText = (runs) => runs.map((r) => (typeof r === 'string' ? r : r[0])).join('');
const walk = (blocks) => {
  for (const b of blocks) {
    if (b.t === 'h') texts.push(b.text);
    if (b.runs) texts.push(runsText(b.runs));
    if (b.items) b.items.forEach((it) => texts.push(runsText(it.runs)));
    if (b.title) texts.push(b.title);
    if (b.blocks) walk(b.blocks);
    if (b.rows) b.rows.forEach((row) => row.forEach((c) => texts.push(runsText(c.h || c))));
  }
};
for (const ch of index.chapters) for (const l of ch.lessons) walk(JSON.parse(readFileSync(join(guideDir, `${l.id}.json`), 'utf8')).blocks);
const JP = /[぀-ヿ㐀-鿿々〆ー]+/g;
const segments = [...new Set(texts.flatMap((t) => t.match(JP) || []))];
console.log('Japanese segments:', segments.length);

const tok = await new Promise((res, rej) => kuromoji.builder({ dicPath: 'public/dict/' }).build((e, t) => (e ? rej(e) : res(t))));
const base = (x) => (x.basic_form && x.basic_form !== '*' ? x.basic_form : x.surface_form);
const wanted = new Set();
for (const seg of segments) {
  const t = tok.tokenize(seg);
  for (let i = 0; i < t.length; i++) {
    wanted.add(base(t[i])); wanted.add(t[i].surface_form);
    for (let j = i + 2; j <= Math.min(t.length, i + 4); j++) { // compounds like 日本語, 勉強する
      const span = t.slice(i, j);
      wanted.add(span.map((x) => x.surface_form).join(''));
      wanted.add(span.slice(0, -1).map((x) => x.surface_form).join('') + base(span[span.length - 1]));
    }
  }
  wanted.add(seg);
}

// ---- keep common entries first, at most 3 per key, 3 senses each, 4 glosses per sense
const out = {};
let n = 0;
for (const k of wanted) {
  const list = entries.get(k);
  if (!list) continue;
  let sorted = [...list].sort((a, b) => (b.c - a.c) || (b.w.includes(k) - a.w.includes(k)));
  const kanaOnly = (e) => !e.w.length;
  // Common meanings exist? Drop the rare ones (学生 is not a Heian-period scholar here). Keep kana-only
  // entries for kana keys, since those are the particles and grammar words (は the particle, not 葉).
  if (sorted.some((e) => e.c)) sorted = sorted.filter((e) => e.c || (kanaOnly(e) && k === e.r));
  // [reading, flags (c = common, k = kana-only), sense, sense…]
  sorted = [...new Set([...sorted.slice(0, 3), ...sorted.filter(kanaOnly).slice(0, 2)])];
  out[k] = sorted.map((e) => [e.r, (e.c ? 'c' : '') + (kanaOnly(e) ? 'k' : ''), ...e.s.slice(0, 3).map((g) => g.slice(0, 4).join('; '))]);
  n++;
}
const json = JSON.stringify({
  source: 'JMdict (EDRDG), CC BY-SA 4.0, https://www.edrdg.org/edrdg/licence.html',
  words: out,
});
writeFileSync(join(guideDir, 'dict.json'), json);
console.log('dictionary keys kept:', n, 'size:', (json.length / 1024).toFixed(0), 'KB');
