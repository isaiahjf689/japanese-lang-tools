// Word check: group tokens into dictionary words and classify each as known / new / off-list / grammar.
import { hira, hasJapanese } from './text.js';
import { gramViolations } from './grammar.js';

/** Helper verbs that are part of grammar (〜ている, 〜てみる…), never vocabulary. */
export const FREE_VERBS = new Set(['する', 'いる', 'ある', 'なる', 'くる', 'いく', 'おく', 'しまう', 'みる']);

export const baseOf = (x) => (x.basic_form && x.basic_form !== '*' ? x.basic_form : x.surface_form);

export const isGramTok = (x) =>
  ['助詞', '助動詞', '記号', 'フィラー', '感動詞'].includes(x.pos) ||
  ['非自立', '接尾', '数', '固有名詞'].includes(x.pos_detail_1) ||
  (x.pos === '動詞' && FREE_VERBS.has(x.basic_form));

export const makeIsAllowed = (level) => (w) => level.allowed.has(w) || level.kanaAllowed.has(hira(w));

/**
 * Groups one paragraph's tokens. Longest dictionary match over up to 4 tokens (日本+語 → 日本語),
 * but only glued together when that helps: not when the pieces are already fine on their own.
 * @param {object[]} t tokens
 * @param {{level, dict:Set<string>, newWords?:Map, strict?:boolean}} ctx
 * @returns {object[]} groups: { toks, base, surface, reading, kind, info?, gx? }
 */
export function groupTokens(t, { level, dict, newWords = new Map(), strict = false }) {
  const isAllowed = makeIsAllowed(level);
  const tokOk = (x) => isGramTok(x) || isAllowed(baseOf(x)) || isAllowed(x.surface_form);
  const viol = gramViolations(t, level.known, { strict });
  const groups = [];
  for (let i = 0; i < t.length;) {
    let g = null;
    for (let j = Math.min(t.length, i + 4); j > i + 1; j--) {
      const span = t.slice(i, j);
      const s = span.map((x) => x.surface_form).join('');
      const sb = span.slice(0, -1).map((x) => x.surface_form).join('') + baseOf(t[j - 1]);
      const hit = dict.has(s) ? s : dict.has(sb) ? sb : newWords.has(s) ? s : null;
      if (hit && (isAllowed(hit) || !span.every(tokOk))) { g = { toks: span, base: hit }; break; }
    }
    if (!g) g = { toks: [t[i]], base: baseOf(t[i]) };
    i += g.toks.length;
    g.surface = g.toks.map((y) => y.surface_form).join('');
    g.reading = hira(g.toks.map((y) => (y.reading && y.reading !== '*' ? y.reading : y.surface_form)).join(''));
    if ((g.toks.length === 1 && isGramTok(g.toks[0])) || !hasJapanese(g.surface)) g.kind = 'gram';
    else if (isAllowed(g.base) || isAllowed(g.surface)) g.kind = 'known';
    else {
      g.info = newWords.get(g.base) || newWords.get(g.surface) || null;
      g.kind = g.info ? 'new' : 'off';
    }
    const gx = g.toks.map((y) => viol.get(y)).filter(Boolean);
    if (gx.length) g.gx = [...new Set(gx)];
    groups.push(g);
  }
  return groups;
}

/** Summary counts over grouped paragraphs. */
export function summarize(paras) {
  let content = 0, known = 0;
  const unknown = new Map(), gramOff = new Map();
  for (const g of paras.flat()) {
    if (g.kind !== 'gram') {
      content++;
      if (g.kind === 'known') known++;
      else unknown.set(g.base, g);
    }
    for (const l of g.gx || []) gramOff.set(l, (gramOff.get(l) || 0) + 1);
  }
  return { paras, content, known, unknown, gramOff };
}

export const offWords = (r) => [...r.unknown.values()].filter((g) => g.kind === 'off').map((g) => g.base);
export const knownPct = (r) => (r.content ? Math.round((100 * r.known) / r.content) : 100);

/** new_words from the AI → Map(word → entry) */
export const newWordMap = (list) => new Map((list || []).map((x) => [String(x.word || '').replace(/^〜/, ''), x]));

export const paragraphs = (text) => String(text).replace(/\r/g, '').split(/\n+/).map((s) => s.trim()).filter(Boolean);

/**
 * Full check of a text.
 * @param {(s:string)=>Promise<object[]>} tokenize
 */
export async function analyzeText(text, { tokenize, level, dict, newWords, strict = true }) {
  const paras = paragraphs(text);
  const toks = await Promise.all(paras.map(tokenize));
  const nw = newWordMap(newWords);
  return summarize(toks.map((t) => groupTokens(t, { level, dict, newWords: nw, strict })));
}
