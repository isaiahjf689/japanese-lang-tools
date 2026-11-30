// OpenAI and any OpenAI-compatible endpoint (base URL from Settings).
import { postJSON, apiError } from './http.js';
import { parseJSON } from './json.js';

const headers = (key) => ({ authorization: 'Bearer ' + key });

export async function complete({ key, model, base }, { prompt, schema = null }) {
  const body = { model, messages: [{ role: 'user', content: prompt }] };
  if (schema) body.response_format = { type: 'json_schema', json_schema: { name: 'story', strict: true, schema } };
  const res = await postJSON(base + '/chat/completions', headers(key), body);
  if (!res.ok) throw apiError(res);
  const txt = res.j.choices?.[0]?.message?.content || '';
  return schema ? parseJSON(txt) : txt;
}

export async function chat({ key, model, base }, { system, messages }) {
  const res = await postJSON(base + '/chat/completions', headers(key), { model, messages: [{ role: 'system', content: system }, ...messages] });
  if (!res.ok) throw apiError(res);
  const u = res.j.usage || {}, cached = u.prompt_tokens_details?.cached_tokens || 0;
  return {
    text: res.j.choices?.[0]?.message?.content || '',
    cutOff: res.j.choices?.[0]?.finish_reason === 'length',
    usage: { in: (u.prompt_tokens || 0) - cached, cr: cached, cw: 0, out: u.completion_tokens || 0 },
  };
}
