// The copy-paste practice prompt built on the Settings page (for use in any AI chat).

export const POS = [
  ['noun', 'Nouns'], ['na-adj', 'Na-adjectives'], ['i-adj', 'I-adjectives'], ['verb', 'Verbs'],
  ['adverb', 'Adverbs'], ['pre-noun', 'Pre-noun (この etc.)'], ['other', 'Expressions / other'],
];

export const PRACTICE = [
  ['scenarios', 'Scenarios', 'Scenarios: 10 short scenarios. For each, one line of English context, then the Japanese. I explain what’s happening; you correct me.'],
  ['dialogue', 'Dialogue', 'Dialogue: a 10–12 line conversation between two people in an everyday situation. I explain what’s happening; you correct me.'],
  ['story', 'Short story', 'Short story: about 150–200 characters. I summarize it in English; you correct me.'],
  ['jp2en', 'JP → EN sentences', 'Translate to English: 10 Japanese sentences, one at a time. Wait for my translation before giving the next one.'],
  ['en2jp', 'EN → JP sentences', 'Translate to Japanese: 10 English sentences, one at a time, that I can say using only the list. Correct my Japanese and point out anything that’s correct but unnatural.'],
  ['roleplay', 'Roleplay', 'Roleplay: pick an everyday situation and talk to me in Japanese as a character. Keep each line short and wait for my reply. Stay in character and put corrections in [brackets] after your line.'],
  ['questions', 'Reading questions', 'Reading questions: after any text, ask 3 simple questions about it in Japanese for me to answer in Japanese.'],
];

/** Allowed rows (deduplicated by word) filtered to the ticked parts of speech. */
export function allowedRows(rows, ka, wk, pos) {
  const seen = new Set(), out = [];
  for (const r of rows) {
    const [w, , , k, l, p] = r;
    if (!((k && k <= ka) || (l && l <= wk)) || seen.has(w)) continue;
    seen.add(w);
    if (pos.has(p)) out.push(r);
  }
  return out;
}

/** Rows grouped by part of speech: [[posKey, label, words[]]] in POS order. */
export function groupByPos(rows) {
  const by = {};
  for (const r of rows) (by[r[5]] = by[r[5]] || []).push(r[0]);
  return POS.filter(([k]) => by[k]).map(([k, l]) => [k, l, by[k]]);
}

export function listText({ ka, wk, rows, grammar }) {
  const head = `Allowed vocabulary (Kaishi 1–${ka} + WaniKani levels 1–${wk}), ${rows.length} words.` +
    (grammar.length ? ' Use only these words and these grammar points (in Tae Kim order).' : ' Use only these words.');
  return head + '\n\n' + groupByPos(rows).map(([, l, ws]) => `${l.toUpperCase()}: ${ws.join(' ')}`).join('\n\n') +
    (grammar.length ? `\n\nGRAMMAR: ${grammar.join(' / ')}` : '');
}

const NUANCE = `

PARTICLE NUANCE
After I answer each item (never before, so you don't give it away), add a short "Nuance" note for any particle doing more than its basic job: contrastive は, exhaustive が, も, よ/ね, a dropped particle, and so on. Say what it adds and whether my answer caught it. When you correct my Japanese, flag particles that are grammatical but sound unnatural or say something I didn't mean, and show the natural version.`;

const CHECK_START = `CHECK BEFORE ANSWERING
If you can run code: tokenize your text and compare each word against the list.
If you can't: go through it word by word yourself.`;

/**
 * @param {{list:string, hasGram:boolean, practice:Set<string>, nuance:boolean, newPct:number}} o newPct 0 = no new words
 */
export function practicePrompt({ list, hasGram, practice, nuance, newPct: nw }) {
  const tasks = PRACTICE.filter(([k]) => practice.has(k)).map(([, , t]) => t);
  const rule2 = hasGram
    ? "2. GRAMMAR: particles, だ/です forms, conjugations and sentence-ending words must come from the GRAMMAR list. Don't use any particle or grammar that isn't on it, even common ones. Only numbers and people's names are free."
    : "2. Exceptions: numbers, people's names, the basic particles は が を に で の と も か ね よ, だ/です and their forms, and basic conjugations of allowed verbs and adjectives. No other particles or grammar.";
  const taskText = tasks.length
    ? (tasks.length > 1 ? 'Do these one at a time, in order. Wait for me to say "next" before moving on.\n' : '') +
      tasks.map((t, i) => `${tasks.length > 1 ? i + 1 + '. ' : ''}${t}`).join('\n')
    : 'Ask me what kind of practice I want.';
  const rule3 = nw
    ? `3. NEW WORDS: you may use words that aren't on the list, but they must stay at or under ${nw}% of the words in each text (don't count names). New words are vocabulary only, never particles or grammar. Pick useful, common words, and reuse them so they stick. Before each text, put a NEW WORDS table: word | reading | meaning. Anything not on the list and not in the table is not allowed.`
    : "3. If a word you need isn't on the list, rephrase. Never sneak it in.";
  const check = nw
    ? `${CHECK_START}\nEvery off-list word must be in the NEW WORDS table, and new words must be ${nw}% or less of the total. Rewrite until both are true. Then, under the text, write "New words: X of Y (Z%)".`
    : `${CHECK_START}\nRewrite until nothing is off-list. Then, under the text, write "Off-list: none", or list any word you couldn't avoid.`;
  return `You're writing Japanese practice material for me. I'm a beginner.

RULES
1. Use only the vocabulary${hasGram ? ' and grammar' : ''} in the ALLOWED LIST below${nw ? ', plus the new words allowed by rule 3' : ''}.
${rule2}
${rule3}
4. Natural Japanese only. Short sentences. No furigana, no romaji.
5. Don't translate unless I ask.
6. Use particles the way a native speaker would, nuance included: は for topic and contrast, が for focus and new information, も replacing は/が/を, よ vs ね for stance, and dropping particles where casual speech normally does. Every line should mean exactly what a native would mean by it.${nuance ? NUANCE : ''}

${check}

PRACTICE
${taskText}

ALLOWED LIST
${list}`;
}
