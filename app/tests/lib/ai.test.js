import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fakeFetch } from '../helpers.js';
import { ask, chatCall, NO_KEY } from '../../src/lib/ai/index.js';
import { costOf, modelFor } from '../../src/lib/models.js';

const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const SCHEMA = { type: 'object', properties: { a: { type: 'string' } } };
const toolReply = (input) => ({ json: { content: [{ type: 'tool_use', name: 'respond', input }], stop_reason: 'tool_use' } });

beforeEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

describe('ask', () => {
  it('needs a key', () => expect(() => ask('hi')).toThrow(NO_KEY));

  it('Anthropic: forces the respond tool and returns its input', async () => {
    set('rd-key-anthropic', 'k');
    const f = fakeFetch([toolReply({ a: 'x' })]);
    vi.stubGlobal('fetch', f);
    expect(await ask('p', { schema: SCHEMA })).toEqual({ a: 'x' });
    const { url, headers, body } = f.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.tool_choice).toEqual({ type: 'tool', name: 'respond' });
  });

  it('Anthropic: falls back to tool_choice auto and remembers the model', async () => {
    set('rd-key-anthropic', 'k');
    set('rd-model-anthropic', 'claude-sonnet-5-5');
    const f = fakeFetch([{ ok: false, status: 400, json: { error: { message: 'tool_choice forces tool use is not supported' } } }, toolReply({ a: 'y' }), toolReply({ a: 'z' })]);
    vi.stubGlobal('fetch', f);
    expect(await ask('p', { schema: SCHEMA })).toEqual({ a: 'y' });
    expect(f.calls[1].body.tool_choice).toEqual({ type: 'auto' });
    expect(f.calls[1].body.messages[0].content).toMatch(/calling the respond tool/);
    expect(JSON.parse(localStorage.getItem('rd-noforce'))).toEqual(['claude-sonnet-5-5']);
    await ask('p', { schema: SCHEMA });
    expect(f.calls[2].body.tool_choice).toEqual({ type: 'auto' }); // no wasted forced attempt next time
  });

  it('Anthropic: explains max_tokens and empty replies', async () => {
    set('rd-key-anthropic', 'k');
    vi.stubGlobal('fetch', fakeFetch([{ json: { content: [], stop_reason: 'max_tokens' } }, { json: { content: [], stop_reason: 'end_turn' } }]));
    await expect(ask('p')).rejects.toThrow(/ran out of room/);
    await expect(ask('p')).rejects.toThrow(/empty reply/);
  });

  it('uses the reviewer model for reviewer jobs', async () => {
    set('rd-key-anthropic', 'k');
    const f = fakeFetch([{ json: { content: [{ type: 'text', text: 'ok' }] } }]);
    vi.stubGlobal('fetch', f);
    expect(await ask('p', { job: 'reviewer' })).toBe('ok');
    expect(f.calls[0].body.model).toBe('claude-sonnet-5-5');
  });

  it('OpenAI-compatible: strict json_schema at the saved base URL', async () => {
    set('rd-prov', 'openai'); set('rd-key-openai', 'k'); set('rd-base', 'https://example.test/v1/');
    const f = fakeFetch([{ json: { choices: [{ message: { content: '{"a":"x"}' } }] } }]);
    vi.stubGlobal('fetch', f);
    expect(await ask('p', { schema: SCHEMA })).toEqual({ a: 'x' });
    expect(f.calls[0].url).toBe('https://example.test/v1/chat/completions');
    expect(f.calls[0].body.response_format.json_schema.strict).toBe(true);
    expect(f.calls[0].body.model).toBe('gpt-5-mini');
  });

  it('Gemini: response schema converted to its format', async () => {
    set('rd-prov', 'gemini'); set('rd-key-gemini', 'k');
    const f = fakeFetch([{ json: { candidates: [{ content: { parts: [{ text: '{"a":"x"}' }] } }] } }]);
    vi.stubGlobal('fetch', f);
    expect(await ask('p', { schema: SCHEMA })).toEqual({ a: 'x' });
    expect(f.calls[0].url).toContain('gemini-3.5-flash:generateContent');
    expect(f.calls[0].body.generationConfig.responseSchema.type).toBe('OBJECT');
  });

  it('surfaces the provider error message', async () => {
    set('rd-key-anthropic', 'k');
    vi.stubGlobal('fetch', fakeFetch([{ ok: false, status: 401, json: { error: { message: 'invalid x-api-key' } } }]));
    await expect(ask('p')).rejects.toThrow('invalid x-api-key');
  });
});

describe('chatCall', () => {
  it('caches the system prompt and the latest message, and reports usage', async () => {
    set('rd-key-anthropic', 'k');
    const f = fakeFetch([{ json: { content: [{ type: 'text', text: 'こんにちは' }], usage: { input_tokens: 10, cache_read_input_tokens: 1000, cache_creation_input_tokens: 0, output_tokens: 20 } } }]);
    vi.stubGlobal('fetch', f);
    const r = await chatCall('tutor', 'SYS', [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: 'c' }]);
    const { body } = f.calls[0];
    expect(body.model).toBe('claude-sonnet-5-5');
    expect(body.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(body.messages[2].content[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(body.messages[0].content).toBe('a');
    expect(r).toEqual({ text: 'こんにちは', cutOff: false, usage: { in: 10, cr: 1000, cw: 0, out: 20 }, model: 'claude-sonnet-5-5' });
  });

  it('per-role model choice', () => {
    set('ch-model-anthropic-gf', 'claude-opus-5-5');
    expect(modelFor('gf')).toBe('claude-opus-5-5');
    expect(modelFor('friend')).toBe('claude-haiku-5-5');
  });
});

it('estimates cost with cache pricing', () => {
  // Sonnet: $2 in / $10 out per million; cache reads 10%, writes 125%
  expect(costOf('claude-sonnet-5-5', { in: 1e6, cr: 1e6, cw: 1e6, out: 1e6 })).toBeCloseTo(2 + 0.2 + 2.5 + 10);
  expect(costOf('unknown-model', { in: 1, cr: 0, cw: 0, out: 1 })).toBe(null);
});
