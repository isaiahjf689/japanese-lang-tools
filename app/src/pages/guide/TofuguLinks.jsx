// Tofugu links for a heading or lesson, each with a 例 button: fresh example sentences for that grammar point,
// written only with your words. The article itself stays on Tofugu; only the link is shown here.
import { useCallback, useEffect, useRef, useState } from 'react';
import { tofuguFor } from '../../lib/guide/tofugu.js';
import { ask, hasKey } from '../../lib/ai/index.js';
import { useAnalyze } from '../../lib/useChecker.js';
import { offWords } from '../../lib/wordcheck.js';
import { generatePoint, loadPoint, savePoint, pointIsStale, pointId } from '../../lib/guide/pointExamples.js';
import { useLevelCtx } from './GuideContext.js';
import { Lines } from './JText.jsx';

const busyAt = new Set(); // points being written right now, so reopening a panel doesn't start a second run

function PointExamples({ point, section, level, data }) {
  const id = pointId(point.url);
  const [saved, setSaved] = useState(() => loadPoint(id));
  const [status, setStatus] = useState({ busy: busyAt.has(id), msg: '', err: false });
  const analyze = useAnalyze(data, level);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const run = useCallback(async () => {
    if (busyAt.has(id)) return;
    if (!hasKey()) { setStatus({ busy: false, msg: 'Add your API key on the Settings page to write examples with your words.', err: true }); return; }
    busyAt.add(id);
    setStatus({ busy: true, msg: `Writing ${point.title} examples with your words…`, err: false });
    try {
      const items = await generatePoint({ point, section, level, ask, offList: async (jp) => offWords(await analyze(jp)) });
      savePoint(id, level, items);
      if (live.current) { setSaved(loadPoint(id)); setStatus({ busy: false, msg: '', err: false }); }
    } catch (e) {
      if (live.current) setStatus({ busy: false, msg: e.message || String(e), err: true });
    }
    busyAt.delete(id);
  }, [id, point, section, level, analyze]);

  // Opening a point with nothing saved writes its examples.
  useEffect(() => { if (!saved && !status.busy && !status.err) run(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const stale = pointIsStale(saved, level);
  const still = saved ? saved.items.filter((x) => x.still?.length).length : 0;
  let note;
  if (status.busy || status.err) note = status.msg;
  else if (stale) note = 'Written for an earlier level of yours.';
  else if (saved) note = `${saved.items.length} examples with your words` + (still ? ` · ${still} still have a word you don't know` : '');

  return (
    <section className="g-pt" aria-label={`${point.title} examples with your words`}>
      {note && (
        <div className={'mw-bar' + (status.err ? ' err' : '') + (status.busy ? ' busy' : '')} role="status">
          <span>{note}</span>
          {!status.busy && (
            <button onClick={run}>{stale ? `Rewrite for Kaishi ${level.ka} + WK ${level.wk}` : status.err ? 'Try again' : 'New set'}</button>
          )}
        </div>
      )}
      {saved && (
        <ol className="g-pt-list">
          {saved.items.map((x, i) => (
            <li key={i}>
              <Lines runs={x.runs} />
              {x.still?.length > 0 && <span className="mine-still">Not on your list yet: {x.still.join('、')}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** "Tofugu" links for a heading or lesson id, with 例 examples; nothing when there's no matching article. */
export default function TofuguLinks({ id, section = '' }) {
  const links = tofuguFor(id);
  const lv = useLevelCtx();
  const [open, setOpen] = useState(null);
  if (!links.length) return null;
  const point = links.find((l) => l.url === open);
  return (
    <>
      <div className="g-ext">
        <span className="g-ext-k">Tofugu</span>
        {links.map((l) => (
          <span key={l.url} className={'g-tf-pair' + (open === l.url ? ' on' : '')}>
            <a href={l.url} target="_blank" rel="noopener noreferrer">{l.title} ↗</a>
            {lv && (
              <button
                className="g-tf-ex" aria-pressed={open === l.url} aria-label={`Examples with my words: ${l.title}`}
                title="Example sentences for this point, written with your words"
                onClick={() => setOpen(open === l.url ? null : l.url)}
              >例</button>
            )}
          </span>
        ))}
      </div>
      {point && lv && <PointExamples key={point.url} point={point} section={section} level={lv.level} data={lv.data} />}
    </>
  );
}
