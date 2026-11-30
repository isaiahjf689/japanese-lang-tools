// Word data: data.json rows are [word, reading, meaning, kaishiIndex, wkLevel, partOfSpeech].
import { useEffect, useState } from 'react';

let promise = null;

/** Builds lookup structures from raw rows. Exported for tests. */
export function indexRows(rows) {
  const byWord = new Map();
  const all = new Set();
  for (const r of rows) {
    const w = r[0].replace(/^〜/, '');
    all.add(w);
    if (!byWord.has(w)) byWord.set(w, r);
  }
  return {
    rows,
    all,
    lookup: (w) => byWord.get(w) || byWord.get('〜' + w) || null,
  };
}

export function loadData(url = 'data.json') {
  promise = promise || fetch(url).then((r) => r.json()).then(indexRows);
  return promise;
}

/** React hook: { data, error } */
export function useData() {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    loadData().then(
      (data) => live && setState({ data, error: null }),
      (error) => live && setState({ data: null, error }),
    );
    return () => { live = false; };
  }, []);
  return state;
}
