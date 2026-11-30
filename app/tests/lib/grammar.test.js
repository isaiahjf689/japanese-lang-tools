// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { tokenize } from '../helpers.js';
import { gramNeed, gramViolations, forbiddenGrammar, GRULES } from '../../src/lib/grammar.js';
import { GRAMMAR, grammarKey, parseGrammarKeys, checkedGrammarLabels } from '../../src/lib/grammarList.js';

const needs = async (s) => { const t = await tokenize(s); return t.map((x, i) => gramNeed(t, i)).filter(Boolean); };

describe('gramNeed', () => {
  it.each([
    ['本を読んだ。', ['を', 'verbs (dictionary form)', 'verb past 〜た']], // だ after a verb is past tense
    ['雨でしょう。', ['です']],
    ['本を読んだだろう。', ['を', 'verbs (dictionary form)', 'verb past 〜た', 'だ']],
    ['猫じゃない。', ['じゃない']],
    ['猫じゃなかった。', ['じゃない', 'じゃなかった']],
    ['静かだった。', ['だった/でした']],
    ['寒くない。', ['い-adjectives']], // adjective ない is not a verb negative
    ['行きたい。', ['verbs (dictionary form)', '〜たい']],
    ['食べましょう。', ['verbs (dictionary form)', 'polite verbs 〜ます/〜ました', 'volitional 〜よう/〜ましょう']],
    ['いいですね。', ['いい', 'です', 'ね']],
  ])('%s', async (s, expected) => {
    expect(await needs(s)).toEqual(expected);
  });
});

describe('violations and forbidden list', () => {
  it('maps each unchecked form to its label', async () => {
    const t = await tokenize('本を読む。');
    expect([...gramViolations(t, new Set(['を'])).values()]).toEqual(['verbs (dictionary form)']);
  });

  it('one checklist item can cover a form (ている① covers て-form)', async () => {
    const t = await tokenize('読んでいる。');
    const v = gramViolations(t, new Set(['る-Verb (Dictionary)', 'ている①']));
    expect(v.size).toBe(0);
  });

  it('lists every rule as forbidden except what is covered', () => {
    expect(forbiddenGrammar(new Set())).toEqual([]);
    const f = forbiddenGrammar(new Set(['だ']));
    expect(f).not.toContain('だ');
    expect(f).not.toContain('です'); // だ covers plain です
    expect(f).toHaveLength(GRULES.length - 2);
  });
});

describe('grammar checklist', () => {
  it('keys round-trip to names', () => {
    const k = grammarKey(0, 0);
    expect(k).toBe('0|だ|To be, is');
    expect(parseGrammarKeys([k])).toEqual([{ name: 'だ', desc: 'To be, is' }]);
  });

  it('disambiguates repeated names for the practice prompt', () => {
    const iNo = GRAMMAR[0][1].findIndex(([g]) => g === 'の');
    expect(checkedGrammarLabels(new Set([grammarKey(0, iNo), grammarKey(0, 0)]))).toEqual(['だ', 'の (Possession)']);
  });

  it('every grammar rule points at real checklist names', () => {
    const names = new Set(GRAMMAR.flatMap(([, it]) => it.map(([g]) => g)));
    for (const [label, any] of GRULES) for (const n of any) expect(names.has(n), `${label} → ${n}`).toBe(true);
  });
});
