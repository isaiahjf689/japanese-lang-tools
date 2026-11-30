// Applies a naturalness review, but never lets it add words or grammar the learner doesn't know.
import { noSpaces } from '../text.js';
import { offWords } from '../wordcheck.js';

const problems = (r) => new Set([...offWords(r), ...[...(r.gramOff || new Map()).keys()].map((l) => '§' + l)]);

/**
 * @param {{text:string,new_words:object[]}} story
 * @param {object} before analysis of story.text
 * @param {{changes?:object[], text?:string}} rv the reviewer's reply
 * @param {(text:string, newWords:object[])=>Promise<object>} analyze
 * @returns {Promise<{text, res, changes, reverted?:number, dropped?:boolean}>}
 */
export async function applyReview(story, before, rv, analyze) {
  const had = problems(before);
  const added = (r) => [...problems(r)].filter((w) => !had.has(w));
  const changes = (Array.isArray(rv.changes) ? rv.changes : []).filter((c) => c && c.original && c.revised && c.original !== c.revised);
  let text = noSpaces(typeof rv.text === 'string' && rv.text.trim() ? rv.text : story.text);
  // If the full text doesn't match the change list, rebuild it from the changes.
  if (changes.length && !changes.every((c) => text.includes(c.revised))) {
    text = story.text;
    for (const c of changes) text = text.split(c.original).join(c.revised);
  }
  let res = await analyze(text, story.new_words), bad = added(res), reverted = 0;
  if (bad.length) {
    for (const c of changes) {
      const cr = await analyze(c.revised, story.new_words);
      if ([...problems(cr)].some((w) => bad.includes(w))) { text = text.split(c.revised).join(c.original); c.reverted = true; reverted++; }
    }
    res = await analyze(text, story.new_words);
    if (added(res).length) return { text: story.text, res: before, changes: [], dropped: true };
  }
  return { text, res, changes: changes.filter((c) => !c.reverted), reverted };
}
