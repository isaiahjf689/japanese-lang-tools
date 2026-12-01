// "My words" for one lesson: rewrites that page's examples once (per level), caches them, and reports progress.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { ask, hasKey } from '../../lib/ai/index.js';
import { useAnalyze } from '../../lib/useChecker.js';
import { offWords } from '../../lib/wordcheck.js';
import { collectExamples, rewriteLesson, loadMine, saveMine, mineIsStale } from '../../lib/guide/examples.js';

/** Per page: turning it on rewrites only this lesson; other lessons stay as written until you turn it on there. */
export function useMyWords(lesson, level, data) {
  const [onMap, setOnMap] = useStored('gd-mine-on', {});
  const on = !!(onMap && typeof onMap === 'object' && onMap[lesson.id]);
  const setOn = (v) => setOnMap((m) => ({ ...(m && typeof m === 'object' ? m : {}), [lesson.id]: v }));
  const [mine, setMine] = useState(() => loadMine(lesson.id));
  const [status, setStatus] = useState({ busy: false, msg: '', err: false });
  const analyze = useAnalyze(data, level);
  const running = useRef(null);
  const count = collectExamples(lesson.blocks).length;

  useEffect(() => { setMine(loadMine(lesson.id)); setStatus({ busy: false, msg: '', err: false }); }, [lesson.id]);

  const run = useCallback(async () => {
    if (!level || !data || running.current === lesson.id) return;
    if (!hasKey()) { setStatus({ busy: false, msg: 'Add your API key on the Settings page to rewrite examples with your words.', err: true }); return; }
    running.current = lesson.id;
    setStatus({ busy: true, msg: 'Rewriting examples with your words…', err: false });
    try {
      const items = await rewriteLesson({
        lesson, level, ask,
        offList: async (jp) => offWords(await analyze(jp)),
        onProgress: (n, total) => setStatus({ busy: true, msg: `Rewriting examples with your words… ${n} of ${total}`, err: false }),
      });
      saveMine(lesson.id, level, items);
      if (running.current === lesson.id) { setMine(loadMine(lesson.id)); setStatus({ busy: false, msg: '', err: false }); }
    } catch (e) {
      setStatus({ busy: false, msg: e.message || String(e), err: true });
    }
    running.current = null;
  }, [lesson, level, data, analyze]);

  // Turning it on for a lesson that hasn't been rewritten yet starts the rewrite.
  useEffect(() => { if (on && count && !mine && level && data && !status.busy && !status.err) run(); }, [on, mine, level, data, lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const items = on && mine ? mine.items : null;
  return {
    on, setOn, count, items, status,
    stale: on && level && mineIsStale(mine, level),
    still: items ? Object.values(items).filter((x) => x.still?.length && !x.same).length : 0,
    changed: items ? Object.values(items).filter((x) => !x.same).length : 0,
    redo: run,
  };
}
