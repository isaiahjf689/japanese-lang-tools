// Grammar check: map each token to the grammar it needs, then compare with the learner's checklist.
// Tokens are kuromoji tokens: { surface_form, pos, pos_detail_1, basic_form, reading }.

/** [label shown to the learner and the AI, checklist names that cover it (any one is enough)] */
export const GRULES = [
  ['verbs (dictionary form)', ['る-Verb (Dictionary)', 'う-Verb (Dictionary)']],
  ['polite verbs 〜ます/〜ました', ['Verb + にいく', 'です']],
  ['verb past 〜た', ['う-Verb (Past)']],
  ['verb negative 〜ない', ['る-Verb (Negative)']],
  ['て-form', ['Verb + て + B', 'Adjective + て + B', 'Adjective + て・Noun + で', 'ている①', 'ている②', 'ている③', 'てください']],
  ['〜ている', ['ている①', 'ている②', 'ている③']],
  ['〜たい', ['たい']], ['volitional 〜よう/〜ましょう', ['Verb［よう］', 'ましょう']], ['potential 〜られる', ['れる・られる (Potential)']],
  ['い-adjectives', ['い-Adjectives']], ['いい', ['いい', 'い-Adjectives']], ['な-adjective + な', ['な-Adjectives']],
  ['だ', ['だ']], ['です', ['だ', 'です', 'だった・でした']], ['だった/でした', ['だった・でした']],
  ['じゃない', ['じゃない', 'じゃなかった']], ['じゃなかった', ['じゃなかった']],
  ['を', ['を']], ['に', ['に']], ['へ', ['へ']], ['で', ['で']], ['と', ['と']], ['や', ['や']], ['の', ['の', '〜んです・のです']],
  ['か (question)', ['か', 'Question-phrase + か']], ['ね', ['ね']], ['よ', ['よ']], ['から', ['から']], ['ので', ['ので']], ['のに', ['のに']],
  ['けど', ['けど・だけど']], ['し', ['し〜し']], ['たり', ['たり〜たりする']], ['って', ['って']], ['ば', ['ば']], ['でも (even/any)', ['でも']],
];
export const MISSING_PARTICLE = 'missing particle';
const RULES = new Map(GRULES);

/** The grammar label a token needs, or null if it needs nothing. */
export function gramNeed(t, i) {
  const x = t[i], p = x.pos, d = x.pos_detail_1, s = x.surface_form, b = x.basic_form;
  const prev = t[i - 1] || {}, prev2 = t[i - 2] || {};
  if (p === '助詞') {
    if (s === 'じゃ' || (s === 'では' && (t[i + 1] || {}).basic_form === 'ない')) return 'じゃない';
    if ((s === 'て' || s === 'で') && d === '接続助詞') return 'て-form';
    if (s === 'か') return 'か (question)';
    if (s === 'でも' && d === '副助詞') return 'でも (even/any)';
    if (s === 'けれど' || s === 'けれども') return 'けど';
    if (s === 'だり') return 'たり';
    return RULES.has(s) ? s : null;
  }
  if (p === '助動詞') {
    if (b === 'だ') {
      if (s === 'だ' && prev.pos === '動詞') return 'verb past 〜た'; // 読んだ, 泳いだ: past tense, not the copula
      if (s.startsWith('だっ')) return 'だった/でした';
      if (s === 'な') return 'な-adjective + な';
      if (s === 'で') return 'て-form';
      return 'だ';
    }
    if (b === 'です') return s === 'でし' ? 'だった/でした' : 'です'; // でし(た) is past; でしょ(う) is not
    if (b === 'ます') return 'polite verbs 〜ます/〜ました';
    if (b === 'ない') {
      if (prev.surface_form === 'じゃ' || prev.surface_form === 'では' || prev.pos === '形容詞') return null;
      return 'verb negative 〜ない';
    }
    if (b === 'た') {
      if (['だ', 'です', 'ます'].includes(prev.basic_form) || prev.pos === '形容詞') return null;
      if (prev.basic_form === 'ない') {
        if (prev2.surface_form === 'じゃ' || prev2.surface_form === 'では') return 'じゃなかった';
        if (prev2.pos === '形容詞') return null;
        return 'verb negative 〜ない';
      }
      return 'verb past 〜た';
    }
    if (b === 'たい') return '〜たい';
    if (b === 'う' && (prev.basic_form === 'だ' || prev.basic_form === 'です')) return null; // だろう / でしょう: already counted as だ / です
    if (b === 'う' || b === 'よう') return 'volitional 〜よう/〜ましょう';
    if (b === 'れる' || b === 'られる') return 'potential 〜られる';
    if (b === 'ぬ' || b === 'ん') return 'verb negative 〜ない';
    return null;
  }
  if (p === '動詞') return d === '非自立' ? (b === 'いる' ? '〜ている' : 'て-form') : 'verbs (dictionary form)';
  if (p === '形容詞' && d === '自立') return b === 'いい' || b === 'よい' ? 'いい' : 'い-adjectives';
  return null;
}

/** A plain noun right before a verb or adjective with no particle (本見る, 学校行く): broken without one. */
function missingParticle(x, n) {
  if (!n || x.pos !== '名詞' || !['一般', '代名詞', '固有名詞'].includes(x.pos_detail_1)) return false;
  return (n.pos === '動詞' && n.pos_detail_1 === '自立') || (n.pos === '形容詞' && n.pos_detail_1 === '自立') ||
    (n.pos === '名詞' && n.pos_detail_1 === '形容動詞語幹');
}

/**
 * Forms the learner hasn't checked. Empty when no grammar is checked at all (nothing to enforce).
 * @param {object[]} t tokens
 * @param {Set<string>} known checked grammar names
 * @param {{strict?: boolean}} opts strict also flags missing particles (Reader stories; Chat is casual and allows dropping them)
 * @returns {Map<object, string>} token -> label
 */
export function gramViolations(t, known, { strict = false } = {}) {
  const out = new Map();
  if (!known.size) return out;
  t.forEach((x, i) => {
    const l = gramNeed(t, i);
    if (l && !RULES.get(l).some((n) => known.has(n))) out.set(x, l);
  });
  if (strict) t.forEach((x, i) => { if (!out.has(x) && missingParticle(x, t[i + 1])) out.set(x, MISSING_PARTICLE); });
  return out;
}

/** Grammar labels the AI must not use yet. */
export function forbiddenGrammar(known) {
  if (!known.size) return [];
  return GRULES.filter(([, any]) => !any.some((n) => known.has(n))).map(([l]) => l);
}
