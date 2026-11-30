import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { load, save, useStored } from '../../src/lib/storage.js';
import { libSave, libGet, libUpdate, libDelete, libSearch } from '../../src/lib/reader/library.js';
import { histAdd, histGet, levelTip } from '../../src/lib/reader/history.js';
import { withUserTurn, toSend, formatCost, setHist, getHist, addCost, clearChat } from '../../src/lib/chat/conversation.js';
import { START } from '../../src/lib/prompts/chat.js';

beforeEach(() => localStorage.clear());

describe('storage', () => {
  it('reads values saved by the old pages (same keys, JSON)', () => {
    localStorage.setItem('vl-ka', '350');
    localStorage.setItem('rd-key-anthropic', '"sk-ant-x"');
    expect(load('vl-ka', 200)).toBe(350);
    expect(load('rd-key-anthropic', '')).toBe('sk-ant-x');
    expect(load('missing', 'd')).toBe('d');
  });

  it('falls back on corrupt values', () => {
    localStorage.setItem('vl-ka', '{oops');
    expect(load('vl-ka', 200)).toBe(200);
  });

  it('keeps every hook on the same key in sync', () => {
    const a = renderHook(() => useStored('vl-wk', 5)), b = renderHook(() => useStored('vl-wk', 5));
    act(() => a.result.current[1](9));
    expect(b.result.current[0]).toBe(9);
    act(() => save('vl-wk', 12));
    expect(a.result.current[0]).toBe(12);
    act(() => a.result.current[1]((n) => n + 1));
    expect(localStorage.getItem('vl-wk')).toBe('13');
  });
});

describe('library', () => {
  it('saves newest first with the level it was written at', () => {
    const id1 = libSave({ title: 'A', text: 'あ' }, 'ai', { ka: 200, wk: 5 });
    const id2 = libSave({ title: 'B', text: 'い' }, 'paste', { ka: 300, wk: 6 });
    expect(libGet().map((x) => [x.id, x.title, x.source, x.ka])).toEqual([[id2, 'B', 'paste', 300], [id1, 'A', 'ai', 200]]);
    libUpdate(id1, { trans: ['A.'] });
    expect(libGet()[1].trans).toEqual(['A.']);
    expect(libSearch(libGet(), 'い').map((x) => x.title)).toEqual(['B']);
    libDelete(id2);
    expect(libGet().map((x) => x.title)).toEqual(['A']);
  });
});

describe('history', () => {
  const rate = (rating, lookups) => histAdd({ title: 't', rating, lookups });
  it('caps at 100 and tips after three ratings', () => {
    expect(levelTip(histGet())).toMatch(/Read a few stories/);
    rate('easy', 1); rate('easy', 0); rate('right', 2);
    expect(levelTip(histGet())).toMatch(/Time to level up/);
    rate('hard', 20); rate('hard', 15);
    expect(levelTip(histGet())).toMatch(/struggle/);
    for (let i = 0; i < 120; i++) rate('right', 5);
    expect(histGet()).toHaveLength(100);
    expect(levelTip(histGet())).toMatch(/good level/);
  });
});

describe('chat conversation', () => {
  it('always opens with a user turn', () => {
    expect(withUserTurn([], 'こんにちは')).toEqual([{ role: 'user', content: START, hidden: true }, { role: 'user', content: 'こんにちは' }]);
    expect(withUserTurn([], null)).toEqual([{ role: 'user', content: START, hidden: true }]);
    const h = [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }];
    expect(withUserTurn(h, 'c')).toHaveLength(3);
  });

  it('sends the last 40 turns, starting with a user turn', () => {
    const h = Array.from({ length: 81 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: String(i), hidden: i === 0 }));
    const sent = toSend(h);
    expect(sent[0]).toEqual({ role: 'user', content: START });
    expect(sent).toHaveLength(41);
    expect(sent.every((m) => !('hidden' in m))).toBe(true);
  });

  it('keeps 80 turns per role plus a running cost', () => {
    setHist('friend', Array.from({ length: 90 }, (_, i) => ({ role: 'user', content: String(i) })));
    expect(getHist('friend')).toHaveLength(80);
    addCost('friend', 0.004); addCost('friend', 0.02);
    expect(formatCost(load('ch-cost-friend', 0))).toBe('this chat ≈ 2¢');
    expect(formatCost(0.004)).toBe('this chat ≈ <1¢');
    clearChat('friend');
    expect([getHist('friend'), load('ch-cost-friend', 1)]).toEqual([[], 0]);
  });
});
