// Practice problems (#guide/practice, or #guide/practice/4.3 to preselect a section): sends every section
// from 3.1 up to the one you pick to the AI and shows a mixed set of drills. The last set is kept.
import { useMemo, useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { ask, hasKey } from '../../lib/ai/index.js';
import { modelFor } from '../../lib/models.js';
import {
  KINDS, KIND_KEYS, PRACTICE_SCHEMA, practiceLessons, lessonsUpTo, loadCorpus, practicePrompt,
  cleanPractice, estimateTokens, loadSet, saveSet, drillLessonId,
} from '../../lib/guide/practice.js';
import { lessonNum } from '../../lib/guide/drill.js';
import { JString } from './JText.jsx';
import Drill from './Drill.jsx';

const COUNTS = [10, 20, 30];

export default function Practice({ index, read, preset, level }) {
  const options = useMemo(() => practiceLessons(index), [index]);
  const lastRead = [...options].reverse().find((l) => read.includes(l.id));
  const [saved, setSaved] = useStored('gd-prac-upto', null);
  const [upTo, setUpTo] = useState(() => [preset, saved, lastRead?.id, options[0]?.id].find((x) => x && options.some((l) => l.id === x)));
  const [kinds, setKinds] = useStored('gd-prac-kinds', KIND_KEYS);
  const [count, setCount] = useStored('gd-prac-count', 20);
  const [myWords, setMyWords] = useStored('gd-prac-mywords', true);
  const [set, setSet] = useState(loadSet);
  const [status, setStatus] = useState({ busy: false, msg: '', err: false });

  const n = lessonsUpTo(index, upTo).length;
  const toggle = (k) => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k]);
  const pick = (id) => { setUpTo(id); setSaved(id); };

  const run = async () => {
    if (!hasKey()) { setStatus({ busy: false, msg: 'Add your API key on the Settings page first.', err: true }); return; }
    if (!kinds.length) { setStatus({ busy: false, msg: 'Pick at least one kind of exercise.', err: true }); return; }
    setStatus({ busy: true, msg: `Loading ${n} sections…`, err: false });
    try {
      const lessons = await loadCorpus(index, upTo);
      const words = myWords && level ? [...level.allowed] : null;
      const prompt = practicePrompt({ lessons, kinds, count, words });
      const tk = estimateTokens(prompt);
      setStatus({ busy: true, msg: `Writing ${count} problems from ${n} sections (~${Math.round(tk / 1000)}k tokens sent to ${modelFor('reviewer')})…`, err: false });
      const r = cleanPractice(await ask(prompt, { schema: PRACTICE_SCHEMA, job: 'reviewer', maxTokens: 16000 }));
      if (!r.sections.length) throw new Error('No usable problems came back. Try again.');
      const meta = lessons[lessons.length - 1];
      const next = { ...r, at: Date.now(), upTo, title: meta.title, sent: tk };
      saveSet(next);
      setSet(next);
      setStatus({ busy: false, msg: '', err: false });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setStatus({ busy: false, msg: e.message || String(e), err: true });
    }
  };

  const total = set ? set.sections.reduce((a, s) => a + s.items.length, 0) : 0;

  return (
    <article className="g-lesson g-prac">
      <div className="g-top"><a href="#guide" className="g-back">‹ Contents</a></div>
      <div className="g-kicker">Tae Kim · Practice</div>
      <h1>Practice problems</h1>

      <section className="g-sum pr-setup">
        <label className="pr-f">
          <span>Everything up to</span>
          <select value={upTo || ''} onChange={(e) => pick(e.target.value)}>
            {index.chapters.filter((c) => c.n >= 3).map((c) => (
              <optgroup key={c.n} label={`${c.n}. ${c.title}`}>
                {options.filter((l) => l.chapter === c.n).map((l) => (
                  <option key={l.id} value={l.id}>{l.id.endsWith('.0') ? `${c.n} Introduction` : `${lessonNum(l.id)} ${l.title}`}{read.includes(l.id) ? ' ✓' : ''}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="g-sum-note">Sends {n} section{n === 1 ? '' : 's'} (3.1 → {upTo}). About 40% of the problems test the newest one.</p>

        <div className="pr-f"><span>Exercises</span>
          <div className="pr-chips">
            {KINDS.map(([k, l]) => <button key={k} aria-pressed={kinds.includes(k)} className={kinds.includes(k) ? 'on' : ''} onClick={() => toggle(k)}>{l}</button>)}
          </div>
        </div>

        <div className="pr-f"><span>How many</span>
          <div className="pr-chips">
            {COUNTS.map((c) => <button key={c} aria-pressed={count === c} className={count === c ? 'on' : ''} onClick={() => setCount(c)}>{c}</button>)}
          </div>
        </div>

        {level && (
          <label className="pr-check">
            <input type="checkbox" checked={myWords} onChange={(e) => setMyWords(e.target.checked)} />
            Use my words (Kaishi {level.ka} + WK {level.wk})
          </label>
        )}

        <button className="btn primary pr-go" disabled={status.busy || !upTo} onClick={run}>{status.busy ? 'Generating…' : set ? 'New set' : 'Generate'}</button>
        {status.msg && <p className={'g-sum-note' + (status.err ? ' err' : '')} role="status">{status.msg}</p>}
      </section>

      {set && (
        <div className="g-body pr-set" key={set.at}>
          <p className="pr-meta">{total} problems · up to {lessonNum(set.upTo)} {set.title}</p>
          {set.sections.map((s, i) => (
            <section key={i} className="pr-sec">
              <h2>{s.title || KINDS.find(([k]) => k === s.kind)?.[1]}</h2>
              {s.passage && <div className="pr-passage" lang="ja"><JString text={s.passage} /></div>}
              <Drill block={{ id: `s${i}`, items: s.items, numbered: true }} lessonId={drillLessonId(set)} />
            </section>
          ))}
        </div>
      )}
    </article>
  );
}
