// Entry point for every AI call. Provider and key come from Settings; the model from the job.
import * as anthropic from './anthropic.js';
import * as openai from './openai.js';
import * as gemini from './gemini.js';
import { aiSettings, modelFor } from '../models.js';

const PROVIDER = { anthropic, openai, gemini };

export const NO_KEY = 'Add your API key on the Settings page first.';
export const hasKey = () => !!aiSettings().key;

function settingsFor(job, model) {
  const s = aiSettings();
  if (!s.key) throw new Error(NO_KEY);
  return { ...s, model: model || modelFor(job, s.prov) };
}

/**
 * One-shot request. With a JSON schema, returns a parsed object; without, text.
 * @param {string} job 'writer' | 'reviewer' (picks the model)
 */
export function ask(prompt, { job = 'writer', model, schema = null, maxTokens = 6000 } = {}) {
  const s = settingsFor(job, model);
  return PROVIDER[s.prov].complete(s, { prompt, schema, maxTokens });
}

/** Multi-turn chat. Returns { text, usage, model }. */
export async function chatCall(job, system, messages, { maxTokens } = {}) {
  const s = settingsFor(job);
  const r = await PROVIDER[s.prov].chat(s, { system, messages, maxTokens });
  return { ...r, model: s.model };
}
