// Lenient JSON handling for models that return structured output as text.

/** Escapes raw newlines/tabs inside strings and drops trailing commas. */
export function fixJSON(src) {
  let out = '', inStr = false, esc = false;
  for (const ch of src) {
    if (inStr) {
      if (esc) { esc = false; out += ch; continue; }
      if (ch === '\\') { esc = true; out += ch; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      out += ch === '\n' ? '\\n' : ch === '\r' ? '' : ch === '\t' ? '\\t' : ch;
      continue;
    }
    if (ch === '"') inStr = true;
    out += ch;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

/** Pulls the first {...} object out of a reply (code fences, full-width braces and all). */
export function parseJSON(t) {
  const clean = String(t).replace(/^﻿/, '').replace(/```(?:json)?/gi, '').replace(/｛/g, '{').replace(/｝/g, '}');
  const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
  const peek = String(t).trim().slice(0, 140).replace(/\s+/g, ' ');
  if (a < 0 || b < a) throw new Error(`The AI's reply had no story in it. It started: "${peek || '(empty)'}"`);
  const body = clean.slice(a, b + 1);
  try { return JSON.parse(body); } catch {
    try { return JSON.parse(fixJSON(body)); } catch (e2) {
      throw new Error(`Couldn't read the AI's story (${e2.message}). It started: "${peek}"`);
    }
  }
}

/** Gemini wants an OpenAPI-style schema: upper-case types, no additionalProperties. */
export function toGemini(x) {
  if (Array.isArray(x)) return x.map(toGemini);
  if (!x || typeof x !== 'object') return x;
  const o = {};
  for (const [k, v] of Object.entries(x)) {
    if (k === 'additionalProperties') continue;
    o[k] = k === 'type' ? String(v).toUpperCase() : toGemini(v);
  }
  return o;
}
