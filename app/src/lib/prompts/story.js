// Prompts for writing a reader text and repairing words/grammar the learner doesn't know.
import { MISSING_PARTICLE } from '../grammar.js';
import { focusPoint } from '../level.js';
import { KEEP_PARTICLES, allowedWords, grammarList, forbidden } from './shared.js';

export const STORY_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['title', 'text', 'new_words', 'questions'],
  properties: {
    title: { type: 'string', description: 'Short Japanese title' },
    text: { type: 'string', description: 'The Japanese text. Paragraphs (or dialogue lines) separated by \\n.' },
    new_words: {
      type: 'array', description: 'Every word used that is not on the allowed list. Empty if none.',
      items: { type: 'object', additionalProperties: false, required: ['word', 'reading', 'meaning'], properties: { word: { type: 'string' }, reading: { type: 'string' }, meaning: { type: 'string' } } },
    },
    questions: {
      type: 'array', description: '3 comprehension questions in Japanese',
      items: { type: 'object', additionalProperties: false, required: ['q', 'a'], properties: { q: { type: 'string', description: 'Question in Japanese' }, a: { type: 'string', description: 'Short answer in English' } } },
    },
  },
};

export const SENTENCE_COUNT = { 300: 8, 600: 12, 1000: 18 };

const KIND = {
  story: 'a short story',
  dialogue: 'a dialogue between two people (put each line on its own line, starting with the speaker name and a colon)',
  diary: 'a diary entry',
};

/** @param {{type:string, len:number, pct:number, topic:string}} opts */
export function storyPrompt(level, { type, len, pct, topic }) {
  const sent = type === 'sentences', count = SENTENCE_COUNT[len] || 12, f = focusPoint(level), no = forbidden(level);
  const head = sent
    ? `Write ${count} short, unconnected Japanese example sentences for a beginner learner${topic ? `, loosely themed around: ${topic}` : ''}. Each sentence must stand on its own and be something a native speaker would naturally say. Vary them: statements, questions, likes and dislikes, descriptions. Put each sentence on its own line.`
    : `Write ${KIND[type]} in Japanese for a beginner learner, about ${len} characters long${topic ? `, about: ${topic}` : ''}.`;
  const focus = f ? `\nFOCUS: the learner just started on "${f.name}"${f.desc ? ` (${f.desc})` : ''}. Use it naturally in ${sent ? 'about half of the sentences' : 'at least 3 places'}.` : '';
  return `${head}${focus}

RULES
1. Use only words from ALLOWED WORDS, plus particles and numbers and people's names.
2. Grammar: use only these grammar points and particles: ${grammarList(level)}. Nothing else, even common particles.${no.length ? `\n   NOT LEARNED YET, DO NOT USE AT ALL: ${no.join(' / ')}. If that rules out verbs, write with nouns, adjectives and だ/です only.` : ''}
3. ${pct ? `You may use new words not on the list, but at most ${pct}% of the words in the text. List every one in "new_words". New words are vocabulary only, never grammar.` : 'Do not use any word that is not on the list, not even with an explanation. Rephrase instead. new_words must be an empty list.'}
4. ${KEEP_PARTICLES}
5. Natural Japanese a native would write: short sentences, particles used with their real nuance (contrastive は, focus が, よ/ね stance). No furigana, no romaji.
6. ${sent ? 'Keep every sentence simple and complete. No story needed.' : 'Give it a simple plot or point so it\'s enjoyable, not a list of sentences.'}
7. ${sent ? 'questions must be an empty list.' : 'Write 3 short comprehension questions in Japanese using the same words and grammar, each with a short English answer.'}

Return a Japanese title, the text (${sent ? 'one sentence per line' : 'paragraphs or dialogue lines separated by line breaks'}), every new word you used with its reading and meaning (empty list if none), and ${sent ? 'an empty questions list' : 'the 3 questions with short English answers'}.

ALLOWED WORDS
${allowedWords(level)}`;
}

/**
 * Minimal-edit repair of a previous attempt.
 * count: Sentences mode; the fix must keep exactly this many sentences (replace, never delete).
 */
export function repairPrompt(level, prev, { badWords, badGrammar = [], pct, count = 0 }) {
  const gram = badGrammar.filter((l) => l !== MISSING_PARTICLE), no = forbidden(level);
  const lines = [
    badWords.length && `WORDS TO REMOVE: ${badWords.join('、')}`,
    gram.length && `GRAMMAR TO REMOVE (not learned yet): ${gram.join(' / ')}`,
    badGrammar.includes(MISSING_PARTICLE) && 'BROKEN SENTENCES: some sentences drop a required particle (e.g. 本見る). Rewrite those sentences so they are complete and natural with allowed grammar only, or cut them.',
    no.length && `Never use: ${no.join(' / ')}. If that rules out verbs, use nouns, adjectives and だ/です only.`,
  ].filter(Boolean).map((l) => l + '\n').join('');
  return `You are fixing a short Japanese text for a beginner. It used words the learner does not know.

${lines}

Edit the text minimally: rewrite only the sentences containing those words or grammar, using only ALLOWED WORDS (plus particles, numbers and names) and only this grammar: ${grammarList(level)}. Keep everything else exactly the same. ${count
    ? `These are ${count} unconnected sentences, one per line, and the result must still have exactly ${count} lines. If a sentence can't be saved with allowed words and grammar, replace it with a different simple, natural sentence that can. Never delete a line.${prev.text.split('\n').filter((l) => l.trim()).length < count ? ` The text currently has fewer than ${count} lines: add new sentences until it has ${count}.` : ''}`
    : 'If a sentence can\'t be saved with allowed words, change what happens in it or drop it, as long as the story still makes sense.'} ${KEEP_PARTICLES}
${pct ? `The learner allows up to ${pct}% new words; list any you keep in new_words.` : 'Do not keep or add any word that is not allowed. new_words must be an empty list.'}
Keep the title and questions unless they contain removed words.

TITLE: ${prev.title}
TEXT:
${prev.text}

QUESTIONS:
${(prev.questions || []).map((q) => `${q.q} (${q.a})`).join('\n')}

ALLOWED WORDS
${allowedWords(level)}`;
}
