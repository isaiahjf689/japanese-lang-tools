// Context lines for Sentences mode, written last from the finished sentences so they always line up.

export const CONTEXT_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['contexts'],
  properties: { contexts: { type: 'array', items: { type: 'string' }, description: 'One context line per numbered sentence, same order and count.' } },
};

export const contextPrompt = (lines) =>
  `These are unconnected Japanese example sentences for a beginner learner. For each numbered sentence, write one short English line in parentheses saying who is speaking to whom and in what situation, e.g. "(You, telling a friend how you've been lately)". Give enough to know who any dropped subject or topic is. Never translate or paraphrase the sentence itself. Return exactly ${lines.length} lines in order.

${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
