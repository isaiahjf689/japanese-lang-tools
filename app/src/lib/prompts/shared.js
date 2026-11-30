// Pieces every level-limited prompt uses.
import { forbiddenGrammar } from '../grammar.js';
import { grammarText } from '../level.js';

export const KEEP_PARTICLES =
  'Never leave out a particle a sentence needs (like を before an object, as in 本を読む) just because that particle isn\'t allowed: rewrite the sentence so it doesn\'t need it, or cut it. Write normal Japanese with no spaces between words.';

export const allowedWords = (level) => [...level.allowed].join(' ');
export const grammarList = grammarText;
export const forbidden = (level) => forbiddenGrammar(level.known);
