// Browser shims for page tests: a Worker that runs kuromoji in-process, data.json from disk, and an AI fetch hook.
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { rows, getTokenizer } from '../helpers.js';

class TokWorker {
  postMessage({ id, cmd, text }) {
    getTokenizer().then((t) => {
      const out = cmd === 'tokenize'
        ? t.tokenize(String(text || '')).map((x) => ({ surface_form: x.surface_form, pos: x.pos, pos_detail_1: x.pos_detail_1, basic_form: x.basic_form, reading: x.reading }))
        : undefined;
      setTimeout(() => this.onmessage?.({ data: { id, ok: true, out } }), 0);
    });
  }
}

// Load the 18 MB dictionary once up front, and give UI waits room on slow CI machines.
beforeAll(() => getTokenizer());
configure({ asyncUtilTimeout: 10_000 });

/** Set per test: (url, body) => json reply for AI calls. */
export const ai = { reply: null, calls: [] };

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
  ai.reply = null;
  ai.calls = [];
  vi.stubGlobal('Worker', TokWorker);
  vi.stubGlobal('fetch', async (url, init) => {
    if (String(url).endsWith('data.json')) return { ok: true, json: async () => rows };
    if (String(url).startsWith('guide/')) { // the real guide files
      const f = new URL('../../public/' + String(url), import.meta.url);
      return { ok: true, json: async () => JSON.parse(readFileSync(f, 'utf8')) };
    }
    const body = JSON.parse(init.body);
    ai.calls.push({ url: String(url), body });
    const json = ai.reply(String(url), body);
    return json.error ? { ok: false, status: 500, json: async () => json } : { ok: true, status: 200, json: async () => json };
  });
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.matchMedia = window.matchMedia || (() => ({ matches: true }));
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

export const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
export const get = (k) => JSON.parse(localStorage.getItem(k));
export const tool = (input) => ({ content: [{ type: 'tool_use', name: 'respond', input }], stop_reason: 'tool_use' });
export const text = (t, usage = {}) => ({ content: [{ type: 'text', text: t }], usage });
