import { it, expect } from 'vitest';
import { newerBuildLive, APP_VERSION } from '../../src/lib/serviceWorker.js';

const server = (body, ok = true) => async () => ({ ok, json: async () => body });

it('knows its own build', () => expect(APP_VERSION).toBe('test-build'));

it('flags a different build on the server', async () => {
  expect(await newerBuildLive(server({ version: 'abc123' }))).toBe(true);
  expect(await newerBuildLive(server({ version: 'test-build' }))).toBe(false);
});

it('stays quiet when offline or the file is missing', async () => {
  expect(await newerBuildLive(async () => { throw new TypeError('offline'); })).toBe(false);
  expect(await newerBuildLive(server({}, false))).toBe(false);
});
