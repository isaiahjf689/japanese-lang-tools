// Prompts used while reading: sentence translations and grading comprehension answers.

export const TRANS_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['translations'],
  properties: { translations: { type: 'array', items: { type: 'string' }, description: 'One natural English translation per numbered sentence, same order and count.' } },
};

/** sents: strings, or { text, context } where context says who is speaking (fills in dropped subjects). */
export const translatePrompt = (sents) =>
  `Translate each numbered Japanese sentence into natural, simple English for a beginner learner. Keep the meaning faithful (including nuance from particles like よ/ね or contrastive は) but don't over-explain. Where a context is given, use it to fill in who a dropped subject or topic is. Return exactly ${sents.length} translations in order.\n\n${sents.map((x, i) => (typeof x === 'string' ? `${i + 1}. ${x}` : `${i + 1}. ${x.text}${x.context ? `  (context: ${x.context})` : ''}`)).join('\n')}`;

export const gradePrompt = (text, qs, answers) =>
  `You are grading a beginner Japanese learner's answers to comprehension questions about this text. Be brief and encouraging but honest. For each question say correct / partly / wrong, and one short line why. If they answered in Japanese, also flag any unnatural Japanese, especially particles. Plain text, no markdown.

TEXT:
${text}

${qs.map((q, i) => `Q${i + 1}: ${q.q}\nExpected: ${q.a}\nLearner: ${answers[i] || '(blank)'}`).join('\n\n')}`;

/** Shown instead of AI grading when no key is set. */
export const expectedAnswers = (qs, answers) =>
  qs.map((q, i) => `${i + 1}. ${q.q}\nYou: ${answers[i] || '(blank)'}\nExpected: ${q.a}`).join('\n\n');
