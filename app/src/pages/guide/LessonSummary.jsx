// End-of-page summary: patterns taught, key points, and what you can now say. Cached per lesson.
import { useState } from 'react';
import { ask, hasKey } from '../../lib/ai/index.js';
import { SUMMARY_SCHEMA, summaryPrompt, loadSummary, saveSummary, cleanSummary } from '../../lib/guide/summary.js';
import { JString } from './JText.jsx';

export default function LessonSummary({ lesson }) {
  const [sum, setSum] = useState(() => loadSummary(lesson.id));
  const [status, setStatus] = useState({ busy: false, err: '' });

  const run = async () => {
    if (!hasKey()) { setStatus({ busy: false, err: 'Add your API key on the Settings page to summarize pages.' }); return; }
    setStatus({ busy: true, err: '' });
    try {
      const s = cleanSummary(await ask(summaryPrompt(lesson), { schema: SUMMARY_SCHEMA, job: 'reviewer', maxTokens: 4000 }));
      if (!s.patterns.length && !s.key_points.length) throw new Error('The summary came back empty. Try again.');
      saveSummary(lesson.id, s);
      setSum(loadSummary(lesson.id));
      setStatus({ busy: false, err: '' });
    } catch (e) {
      setStatus({ busy: false, err: e.message || String(e) });
    }
  };

  if (!sum) {
    return (
      <section className="g-sum g-sum-empty">
        <button className="btn primary" disabled={status.busy} onClick={run}>{status.busy ? 'Summarizing…' : 'Summarize this page'}</button>
        <p className={'g-sum-note' + (status.err ? ' err' : '')}>{status.err || 'The patterns it teaches, what to understand, and what it lets you say.'}</p>
      </section>
    );
  }

  return (
    <section className="g-sum" aria-label="Page summary">
      <div className="g-sum-h">
        <h2>Summary</h2>
        <button className="g-sum-redo" disabled={status.busy} onClick={run}>{status.busy ? 'Redoing…' : 'Redo'}</button>
      </div>
      {status.err && <p className="g-sum-note err">{status.err}</p>}

      {sum.patterns.length > 0 && <>
        <h3>Patterns</h3>
        <ul className="g-sum-pat">
          {sum.patterns.map((p, i) => (
            <li key={i}>
              <div className="sp-form"><JString text={p.form} /></div>
              <div className="sp-mean"><JString text={p.meaning} /></div>
              {p.example && <div className="sp-ex"><span lang="ja"><JString text={p.example} /></span><span className="sp-en">{p.example_en}</span></div>}
            </li>
          ))}
        </ul>
      </>}

      {sum.key_points.length > 0 && <>
        <h3>Key points</h3>
        <ul className="g-sum-key">{sum.key_points.map((k, i) => <li key={i}><JString text={k} /></li>)}</ul>
      </>}

      {sum.you_can_now.length > 0 && <>
        <h3>What you can say now</h3>
        <ul className="g-sum-now">
          {sum.you_can_now.map((y, i) => (
            <li key={i}>
              <div className="sn-what"><JString text={y.what} /></div>
              {y.example && <div className="sp-ex"><span lang="ja"><JString text={y.example} /></span><span className="sp-en">{y.example_en}</span></div>}
            </li>
          ))}
        </ul>
      </>}
    </section>
  );
}
