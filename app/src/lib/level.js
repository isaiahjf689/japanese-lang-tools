// The learner's level: which words and grammar are allowed, from the Settings page.
import { useMemo } from 'react';
import { hira, isKana } from './text.js';
import { parseGrammarKeys } from './grammarList.js';
import { useStored } from './storage.js';

export const BASIC_GRAMMAR_FALLBACK = 'は が を に で の と も か ね よ, だ/です and their forms, basic verb and adjective forms';

/**
 * Builds the allowed-word sets and grammar list.
 * @returns {{ka:number, wk:number, grammar:{name:string,desc:string}[], known:Set<string>, allowed:Set<string>, kanaAllowed:Set<string>}}
 */
export function buildLevel(rows, ka, wk, grammarKeys) {
  const allowed = new Set();
  const kanaAllowed = new Set();
  for (const r of rows || []) {
    if ((r[3] && r[3] <= ka) || (r[4] && r[4] <= wk)) {
      const w = r[0].replace(/^〜/, '');
      allowed.add(w);
      if (isKana(w)) kanaAllowed.add(hira(w));
    }
  }
  const grammar = parseGrammarKeys(grammarKeys);
  return { ka, wk, grammar, known: new Set(grammar.map((g) => g.name)), allowed, kanaAllowed };
}

/** React hook: the current level, recomputed whenever Settings change. */
export function useLevel(data) {
  const [ka] = useStored('vl-ka', 200);
  const [wk] = useStored('vl-wk', 5);
  const [gram] = useStored('vl-gram2', []);
  return useMemo(() => (data ? buildLevel(data.rows, ka, wk, gram) : null), [data, ka, wk, gram]);
}

export const grammarText = (level) => (level.grammar.length ? level.grammar.map((g) => g.name).join(' / ') : BASIC_GRAMMAR_FALLBACK);

/** Connected stories need verbs plus を and に; before that, unconnected sentences read far more naturally. */
export function storyReady(level) {
  const K = level.known;
  if (!K.size) return true;
  return (K.has('る-Verb (Dictionary)') || K.has('う-Verb (Dictionary)')) && K.has('を') && K.has('に');
}

/** The grammar point ticked most recently: stories use it on purpose. */
export const focusPoint = (level) => (level.grammar.length ? level.grammar[level.grammar.length - 1] : null);
