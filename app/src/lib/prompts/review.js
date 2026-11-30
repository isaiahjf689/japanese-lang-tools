// Naturalness review: a second model edits for native phrasing without leaving the learner's level.
import { KEEP_PARTICLES, allowedWords, grammarList, forbidden } from './shared.js';

export const REVIEW_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['changes', 'text'],
  properties: {
    changes: {
      type: 'array', description: 'One entry per sentence you changed. Empty if nothing needed changing.',
      items: {
        type: 'object', additionalProperties: false, required: ['original', 'revised', 'reason'],
        properties: {
          original: { type: 'string', description: 'The sentence exactly as it was' },
          revised: { type: 'string', description: 'Your natural version' },
          reason: { type: 'string', description: 'One short English line: what sounded off' },
        },
      },
    },
    text: { type: 'string', description: 'The full text with your changes applied, same line breaks as before.' },
  },
};

export function reviewPrompt(level, text, newWords) {
  const no = forbidden(level);
  return `You are a native Japanese editor. Below is a short text written for a beginner learner under a strict vocabulary limit. Your only job is to make it sound like something a native speaker would actually write, without making it harder.

WHAT TO FIX
- Stiff, textbook or translated-sounding sentences
- Unnatural particle use and nuance: contrastive は vs が, も, よ/ね, particles a native would drop, overusing 私は
- Unnatural sentence endings, word order, or repetition

RULES
1. Keep the same story, meaning and paragraph breaks. Only change sentences that need it. If the text is already natural, change nothing.
2. Use only words from ALLOWED WORDS${newWords.length ? ' plus these new words: ' + newWords.map((w) => w.word).join('、') : ''}, plus particles, numbers and names. If the natural fix needs a word that isn't allowed, keep the sentence or rephrase it with allowed words.
3. Use only this grammar: ${grammarList(level)}.${no.length ? ` Never use: ${no.join(' / ')}.` : ''} Never add grammar the text doesn't already use unless it's on that list.
4. No furigana, no romaji, no English in the text. ${KEEP_PARTICLES}

TEXT
${text}

ALLOWED WORDS
${allowedWords(level)}`;
}
