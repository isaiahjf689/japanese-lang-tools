// React glue for the word checker: one shared tokenizer, analysis bound to the current level.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { tokenizer } from './tokenizer.js';
import { analyzeText, groupTokens } from './wordcheck.js';

/** { ready:boolean, error:string|null } for the dictionary load. Starts loading on first use. */
export function useTokenizerStatus() {
  const [state, setState] = useState({ ready: false, error: null });
  useEffect(() => {
    let live = true;
    tokenizer.ready().then(
      () => live && setState({ ready: true, error: null }),
      (e) => live && setState({ ready: false, error: e.message || String(e) }),
    );
    return () => { live = false; };
  }, []);
  return state;
}

/** analyze(text, newWords) → full analysis (strict: missing particles count, as in Reader stories). */
export function useAnalyze(data, level) {
  return useCallback(async (text, newWords = []) => {
    await tokenizer.ready();
    return analyzeText(text, { tokenize: tokenizer.tokenize, level, dict: data.all, newWords, strict: true });
  }, [data, level]);
}

/** Tokens for a text, or null while tokenizing. Cached per text across the whole app. */
const tokenCache = new Map();
export function useTokens(text) {
  const [toks, setToks] = useState(() => tokenCache.get(text) || null);
  useEffect(() => {
    if (tokenCache.has(text)) { setToks(tokenCache.get(text)); return; }
    let live = true;
    tokenizer.ready().then(() => tokenizer.tokenize(text)).then((t) => {
      tokenCache.set(text, t);
      if (live) setToks(t);
    }, () => {});
    return () => { live = false; };
  }, [text]);
  void toks; // state only triggers the re-render; the cache is the source of truth (never stale for a new text)
  return tokenCache.get(text) || null;
}

/**
 * Word groups for a chat message, or null while tokenizing. Changing the level re-checks
 * instantly without re-tokenizing.
 */
export function useGroups(text, data, level) {
  const toks = useTokens(text);
  return useMemo(() => (toks && data && level ? groupTokens(toks, { level, dict: data.all }) : null), [toks, data, level]);
}
