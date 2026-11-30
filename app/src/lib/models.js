// Model choices, defaults and prices.
import { load } from './storage.js';

export const PROVIDERS = [
  ['anthropic', 'Anthropic (Claude)'],
  ['openai', 'OpenAI / compatible'],
  ['gemini', 'Google Gemini'],
];

export const CLAUDE_MODELS = [
  ['claude-haiku-5-5', 'Haiku 5.5 · cheapest'],
  ['claude-sonnet-5-5', 'Sonnet 5.5 · best value'],
  ['claude-opus-5-5', 'Opus 5.5 · smarter'],
  ['claude-fable-5-2', 'Fable 5.2 · top tier, priciest'],
];

const OTHER = { openai: 'gpt-5-mini', gemini: 'gemini-3.5-flash' };

/** Default model for each job. */
export const DEFAULTS = {
  writer: { anthropic: 'claude-haiku-5-5', ...OTHER },
  reviewer: { anthropic: 'claude-sonnet-5-5', ...OTHER },
  tutor: { anthropic: 'claude-sonnet-5-5', ...OTHER },
  friend: { anthropic: 'claude-haiku-5-5', ...OTHER },
  gf: { anthropic: 'claude-haiku-5-5', ...OTHER },
};

/** USD per million tokens [input, output]. */
export const PRICE = {
  'claude-fable-5-2': [8, 40],
  'claude-haiku-5-5': [0.1, 0.5],
  'claude-sonnet-5-5': [2, 10],
  'claude-opus-5-5': [4, 20],
  'claude-haiku-4-5': [1, 5],
  'gpt-5-mini': [0.25, 2],
};

/** Estimated cost in USD. Cache reads bill at ~10% of input, cache writes at ~125%. */
export function costOf(model, u) {
  const p = PRICE[model];
  if (!p) return null;
  return (u.in * p[0] + u.cr * p[0] * 0.1 + u.cw * p[0] * 1.25 + u.out * p[1]) / 1e6;
}

/** Storage key of the saved model for a job (keys match the old pages). */
export const modelKey = (job, prov) =>
  job === 'writer' ? `rd-model-${prov}` : job === 'reviewer' ? `rd-revmodel-${prov}` : `ch-model-${prov}-${job}`;

/** Provider settings shared by every page (set on Settings). */
export function aiSettings() {
  const prov = load('rd-prov', 'anthropic');
  return {
    prov,
    key: load(`rd-key-${prov}`, ''),
    base: (load('rd-base', '') || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  };
}

/** The model to use for a job: the saved choice, else the default. */
export const modelFor = (job, prov = aiSettings().prov) => (load(modelKey(job, prov), '') || '').trim() || DEFAULTS[job][prov];
