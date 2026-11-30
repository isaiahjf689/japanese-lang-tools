// Fetches line-by-line English for a story in one call (cached on the story by the caller).
import { sentenceTexts } from '../sentences.js';
import { TRANS_SCHEMA, translatePrompt } from '../prompts/reading.js';

export async function fetchTranslations(paras, ask) {
  const sents = sentenceTexts(paras);
  const r = await ask(translatePrompt(sents), { schema: TRANS_SCHEMA, job: 'writer', maxTokens: 3000 });
  const t = Array.isArray(r?.translations) ? r.translations.map(String) : [];
  if (!t.length) throw new Error('No translations came back. Try again.');
  return t;
}
