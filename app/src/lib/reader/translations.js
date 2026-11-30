// Fetches line-by-line English for a story in one call (cached on the story by the caller).
import { splitSentences } from '../sentences.js';
import { TRANS_SCHEMA, translatePrompt } from '../prompts/reading.js';

/** contexts: optional, one per paragraph (Sentences mode puts one sentence per line). */
export async function fetchTranslations(paras, ask, contexts = []) {
  const sents = paras.flatMap((p, pi) => splitSentences(p).map((s) => ({ text: s.map((g) => g.surface).join(''), context: contexts[pi] || '' })));
  const r = await ask(translatePrompt(sents), { schema: TRANS_SCHEMA, job: 'writer', maxTokens: 3000 });
  const t = Array.isArray(r?.translations) ? r.translations.map(String) : [];
  if (!t.length) throw new Error('No translations came back. Try again.');
  return t;
}
