// Reading history (rated stories) under rd-hist, and level-up tips from the last three.
import { load, save } from '../storage.js';

export const HIST_KEY = 'rd-hist';
export const RATINGS = [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']];
export const RATING_LABEL = Object.fromEntries(RATINGS);

export const histGet = () => load(HIST_KEY, []);
export const histAdd = (entry) => save(HIST_KEY, [entry, ...histGet()].slice(0, 100));

export function levelTip(h) {
  const last = h.slice(0, 3);
  if (last.length < 3) return 'Read a few stories and rate them. Tips on when to level up show up here.';
  const easy = last.filter((x) => x.rating === 'easy').length, hard = last.filter((x) => x.rating === 'hard').length;
  const avgL = last.reduce((a, x) => a + x.lookups, 0) / 3;
  if (easy >= 2 && avgL < 3) return 'Your last stories were easy with almost no lookups. Time to level up: raise your Kaishi count, or allow 5% new words.';
  if (hard >= 2 || avgL > 12) return 'Your last stories were a struggle. Try a shorter length, turn new words off, or stay at this level a bit longer.';
  return "You're at a good level. Keep reading at this difficulty.";
}
