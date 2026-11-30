// Test fixtures: the real word data and the real kuromoji dictionary, run in Node.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import kuromoji from 'kuromoji';
import { indexRows } from '../src/lib/data.js';
import { buildLevel } from '../src/lib/level.js';
import { analyzeText } from '../src/lib/wordcheck.js';

const pub = (p) => fileURLToPath(new URL('../public/' + p, import.meta.url));

export const rows = JSON.parse(readFileSync(pub('data.json'), 'utf8'));
export const data = indexRows(rows);

let tok = null;
export function getTokenizer() {
  tok = tok || new Promise((res, rej) => kuromoji.builder({ dicPath: pub('dict/') }).build((e, t) => (e ? rej(e) : res(t))));
  return tok;
}
export const tokenize = async (s) => (await getTokenizer()).tokenize(s);

/** Grammar keys as saved by Settings. */
export const BASIC = ['0|だ|To be, is', '0|は|As for… (topic)', '0|が|Subject / identification particle', '0|好き|Like, fond of', '0|い-Adjectives|Adjectives ending in い', '1|です|To be, is (polite)'];
export const STORY_READY = [...BASIC, '0|る-Verb (Dictionary)|Ichidan verbs', '0|う-Verb (Dictionary)|Godan verbs', '0|を|Object marking particle', '0|に|In, at, to, for, on'];

export const levelOf = (gram = BASIC, ka = 600, wk = 7) => buildLevel(rows, ka, wk, gram);

export const analyzer = (level, opts = {}) => (text, newWords = []) =>
  analyzeText(text, { tokenize, level, dict: data.all, newWords, ...opts });

/** One summary line per word: surface:kind[!grammar] */
export const kinds = (res) => res.paras.flat().map((g) => `${g.surface}:${g.kind}${g.gx ? '!' + g.gx.join('+') : ''}`);

/** Fake fetch: records request bodies and answers from a list (or a function). */
export function fakeFetch(answer) {
  const calls = [];
  const fn = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url: String(url), headers: init.headers, body });
    const r = typeof answer === 'function' ? answer(body, calls.length - 1, String(url)) : answer[calls.length - 1];
    return { ok: r.ok ?? true, status: r.status ?? 200, json: async () => r.json };
  };
  fn.calls = calls;
  return fn;
}
