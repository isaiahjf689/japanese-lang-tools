import { postJSON, apiError } from './http.js';
import { parseJSON, toGemini } from './json.js';

const url = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
const headers = (key) => ({ 'x-goog-api-key': key });
const textOf = (j) => (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');

export async function complete({ key, model }, { prompt, schema = null }) {
  const generationConfig = schema ? { responseMimeType: 'application/json', responseSchema: toGemini(schema) } : {};
  const res = await postJSON(url(model), headers(key), { contents: [{ parts: [{ text: prompt }] }], generationConfig });
  if (!res.ok) throw apiError(res);
  return schema ? parseJSON(textOf(res.j)) : textOf(res.j);
}

export async function chat({ key, model }, { system, messages }) {
  const res = await postJSON(url(model), headers(key), {
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
  });
  if (!res.ok) throw apiError(res);
  const u = res.j.usageMetadata || {}, cached = u.cachedContentTokenCount || 0;
  return { text: textOf(res.j), cutOff: res.j.candidates?.[0]?.finishReason === 'MAX_TOKENS', usage: { in: (u.promptTokenCount || 0) - cached, cr: cached, cw: 0, out: u.candidatesTokenCount || 0 } };
}
