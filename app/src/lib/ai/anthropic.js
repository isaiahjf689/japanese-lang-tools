import { load, save } from '../storage.js';
import { postJSON, apiError } from './http.js';
import { parseJSON } from './json.js';

const URL = 'https://api.anthropic.com/v1/messages';
const headers = (key) => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' });

// Some models (with built-in thinking) reject a forced tool_choice. Remember which, so we only pay for the failure once.
const NO_FORCE_KEY = 'rd-noforce';
const noForce = () => new Set(load(NO_FORCE_KEY, []));
const markNoForce = (model) => save(NO_FORCE_KEY, [...noForce().add(model)]);
const ASK_FOR_TOOL = '\n\nReturn your answer by calling the respond tool.';

function completionBody({ model, prompt, schema, maxTokens, forced }) {
  const body = { model, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] };
  if (schema) {
    body.tools = [{ name: 'respond', description: 'Return your answer in this exact structure.', input_schema: schema }];
    body.tool_choice = forced ? { type: 'tool', name: 'respond' } : { type: 'auto' };
    if (!forced) body.messages[0].content = prompt + ASK_FOR_TOOL;
  }
  return body;
}

/** One-shot completion. With a schema, returns the parsed object (via a forced "respond" tool); without, plain text. */
export async function complete({ key, model }, { prompt, schema = null, maxTokens = 6000 }) {
  let forced = !noForce().has(model);
  let res = await postJSON(URL, headers(key), completionBody({ model, prompt, schema, maxTokens, forced }));
  if (!res.ok && schema && forced && /tool_choice/i.test(res.j?.error?.message || '')) {
    markNoForce(model);
    forced = false;
    res = await postJSON(URL, headers(key), completionBody({ model, prompt, schema, maxTokens, forced }));
  }
  if (!res.ok) throw apiError(res);
  const j = res.j;
  if (j.stop_reason === 'max_tokens') throw new Error('Claude ran out of room before finishing. Try again or pick a shorter length.');
  if (j.stop_reason === 'refusal') throw new Error('Claude declined to write this one. Try a different topic.');
  const tool = (j.content || []).find((c) => c.type === 'tool_use');
  if (schema && tool?.input) return tool.input;
  const txt = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  if (!txt.trim()) throw new Error(`Claude sent back an empty reply (stop reason: ${j.stop_reason || 'unknown'}). Try again.`);
  return schema ? parseJSON(txt) : txt;
}

/** Multi-turn chat with prompt caching on the system prompt and the latest message. */
export async function chat({ key, model }, { system, messages, maxTokens }) {
  maxTokens = maxTokens || 1000;
  const msgs = messages.map((m, i) => ({
    role: m.role,
    content: i === messages.length - 1 ? [{ type: 'text', text: m.content, cache_control: { type: 'ephemeral' } }] : m.content,
  }));
  const res = await postJSON(URL, headers(key), {
    model, max_tokens: maxTokens, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: msgs,
  });
  if (!res.ok) throw apiError(res);
  const u = res.j.usage || {};
  return {
    text: (res.j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''),
    cutOff: res.j.stop_reason === 'max_tokens',
    usage: { in: u.input_tokens || 0, cr: u.cache_read_input_tokens || 0, cw: u.cache_creation_input_tokens || 0, out: u.output_tokens || 0 },
  };
}
