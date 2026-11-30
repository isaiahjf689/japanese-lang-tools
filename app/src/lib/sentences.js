// Splits a paragraph's word groups into sentences: after 。！？, and after a closing 」 that follows them,
// except when the quote continues the sentence (「…。」と言った / って).

const END = /[。！？!?]$/;

export function splitSentences(groups) {
  const out = [];
  let cur = [];
  groups.forEach((g, i) => {
    cur.push(g);
    const s = g.surface, next = groups[i + 1];
    const endsHere = END.test(s) && !(next && /^[」』）)]/.test(next.surface));
    const quoteEnds = /^[」』]$/.test(s) && i > 0 && END.test(groups[i - 1].surface) && !(next && /^(と|って|っ|とか)/.test(next.surface));
    if (endsHere || quoteEnds) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** All sentences of an analysis as plain strings, in reading order. */
export const sentenceTexts = (paras) => paras.flatMap((p) => splitSentences(p).map((s) => s.map((g) => g.surface).join('')));
