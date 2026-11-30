// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { levelOf, analyzer } from '../helpers.js';
import { noSpaces, hira, charCount } from '../../src/lib/text.js';
import { splitSentences, sentenceTexts } from '../../src/lib/sentences.js';
import { parseJSON, fixJSON, toGemini } from '../../src/lib/ai/json.js';

describe('text helpers', () => {
  it('removes spaces models put between Japanese words', () => {
    expect(noSpaces('私は 本が 好き です。 Hello world')).toBe('私は本が好きです。 Hello world');
  });
  it('katakana → hiragana', () => expect(hira('ネコ')).toBe('ねこ'));
  it('counts characters without whitespace', () => expect(charCount('あい う\nえ')).toBe(4));
});

describe('splitSentences', () => {
  const check = analyzer(levelOf());
  it('splits after 。！？', async () => {
    const r = await check('今日は寒い。本が好き！元気？');
    expect(sentenceTexts(r.paras)).toEqual(['今日は寒い。', '本が好き！', '元気？']);
  });
  it('keeps a quote with the と/って that follows it', async () => {
    const r = await check('「元気？」と言った。駅へ行った。');
    expect(sentenceTexts(r.paras)).toEqual(['「元気？」と言った。', '駅へ行った。']);
  });
  it('ends at a closing quote that ends the sentence', async () => {
    const r = await check('「元気？」今日は寒い。');
    expect(splitSentences(r.paras[0]).length).toBe(2);
  });
});

describe('translation prompt', async () => {
  const { translatePrompt } = await import('../../src/lib/prompts/reading.js');
  it('adds the context after each sentence when there is one', () => {
    const p = translatePrompt([{ text: '毎日元気です。', context: '(You, to a friend)' }, { text: '本が好き。', context: '' }]);
    expect(p).toContain('1. 毎日元気です。  (context: (You, to a friend))');
    expect(p).toContain('2. 本が好き。\n'.trim());
  });
});

describe('lenient JSON', () => {
  it('reads fenced JSON with raw newlines and trailing commas', () => {
    expect(parseJSON('Here:\n```json\n{"text":"一行目\n二行目","a":[1,2,],}\n```')).toEqual({ text: '一行目\n二行目', a: [1, 2] });
  });
  it('handles full-width braces', () => expect(parseJSON('｛"a":1｝')).toEqual({ a: 1 }));
  it('explains a reply with no JSON', () => expect(() => parseJSON('Sorry!')).toThrow(/had no story in it.*Sorry!/));
  it('escapes only inside strings', () => expect(fixJSON('{"a":"x\ty"}\n')).toBe('{"a":"x\\ty"}\n'));
  it('converts schemas for Gemini', () => {
    expect(toGemini({ type: 'object', additionalProperties: false, properties: { a: { type: 'array', items: { type: 'string' } } } }))
      .toEqual({ type: 'OBJECT', properties: { a: { type: 'ARRAY', items: { type: 'STRING' } } } });
  });
});
