// Small Japanese-text helpers.

export const hira = (s) => String(s || '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export const hasKanji = (s) => /[一-鿿々]/.test(s);
export const isKana = (s) => /^[぀-ヿー]+$/.test(s);
export const hasJapanese = (s) => /[぀-ヿ一-鿿]/.test(s);
export const charCount = (s) => String(s || '').replace(/\s/g, '').length;

/** Removes spaces between Japanese characters (models sometimes space words out like 私は 本が 好き). */
export const noSpaces = (t) =>
  String(t || '').replace(/([぀-ヿ一-鿿々ー、。「」『』！？])[ 　]+(?=[぀-ヿ一-鿿々ー「」『』])/g, '$1');

/** Local date as YYYY-MM-DD (not UTC, so evening stories aren't stamped tomorrow). */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
