// Word segmentation and look-up for tap-to-define in the guide: every word gets a meaning
// from the lesson's own vocabulary list, your deck, or JMdict.
import { hira } from '../text.js';
import { baseOf } from '../wordcheck.js';

const POS = {
  名詞: 'noun', 動詞: 'verb', 形容詞: 'i-adjective', 副詞: 'adverb', 助詞: 'particle', 助動詞: 'auxiliary verb',
  連体詞: 'pre-noun adjectival', 接続詞: 'conjunction', 感動詞: 'interjection', 接頭詞: 'prefix', フィラー: 'filler',
};

const isPunct = (x) => x.pos === '記号' || !/[぀-ヿ㐀-鿿々〆ー]/.test(x.surface_form);

/**
 * Groups tokens into tappable words: the longest run of up to 4 tokens that is a dictionary word
 * (日本+語 → 日本語), else single tokens. Punctuation is not tappable.
 * @param {(w:string)=>boolean} known whether a string is a word in any dictionary we have
 */
export function segment(tokens, known) {
  const out = [];
  for (let i = 0; i < tokens.length;) {
    let g = null;
    for (let j = Math.min(tokens.length, i + 4); j > i + 1; j--) {
      const span = tokens.slice(i, j);
      if (span.some(isPunct)) continue;
      const s = span.map((x) => x.surface_form).join('');
      const sb = span.slice(0, -1).map((x) => x.surface_form).join('') + baseOf(span[span.length - 1]);
      const hit = known(s) ? s : known(sb) ? sb : null;
      if (hit) { g = { toks: span, base: hit }; break; }
    }
    if (!g) g = { toks: [tokens[i]], base: baseOf(tokens[i]) };
    i += g.toks.length;
    g.surface = g.toks.map((x) => x.surface_form).join('');
    g.reading = hira(g.toks.map((x) => (x.reading && x.reading !== '*' ? x.reading : x.surface_form)).join(''));
    g.pos = g.toks.length === 1 ? g.toks[0].pos : g.toks[g.toks.length - 1].pos === '動詞' ? '動詞' : g.toks[0].pos;
    g.tap = !(g.toks.length === 1 && isPunct(g.toks[0]));
    out.push(g);
  }
  return out;
}

/** Picks JMdict entries: kana-only entries for particles and auxiliaries, else the one whose reading matches. */
function pickEntries(list, g) {
  if (!list?.length) return [];
  const grammar = g.pos === '助詞' || g.pos === '助動詞';
  const kana = list.filter((e) => e[1].includes('k'));
  if (grammar && kana.length) return kana.slice(0, 1);
  // Reading only identifies the entry for an unconjugated word (食べない's reading isn't 食べる's).
  const match = g.base === g.surface && list.find((e) => hira(e[0]) === g.reading);
  return match ? [match] : list.slice(0, 2);
}

/**
 * Everything we know about a tapped word.
 * @returns {{ word, from, reading, pos, sources: { label, reading?, meanings: string[], tags?: string }[] }}
 */
export function define(g, { vocab, deckLookup, dict }) {
  const sources = [];
  const keys = [...new Set([g.base, g.surface])];

  const v = keys.map((k) => vocab.get(k)).find(Boolean);
  if (v) sources.push({ label: 'This lesson', reading: v.reading, meanings: [v.meaning + (v.type ? ` (${v.type})` : '')], tags: v.note || '' });

  const d = keys.map((k) => deckLookup(k)).find(Boolean);
  if (d) {
    const tags = [d[3] && `Kaishi #${d[3]}`, d[4] && `WaniKani ${d[4]}`].filter(Boolean).join(' · ');
    sources.push({ label: 'Your deck', reading: d[1], meanings: [d[2]], tags });
  }

  const key = keys.find((k) => dict[k]);
  for (const e of pickEntries(key && dict[key], g)) {
    sources.push({ label: 'Dictionary', reading: e[0], meanings: e.slice(2) });
  }

  return {
    word: g.base,
    from: g.base !== g.surface ? g.surface : '',
    reading: sources.find((s) => s.reading)?.reading || g.reading,
    pos: POS[g.pos] || '',
    sources,
  };
}
