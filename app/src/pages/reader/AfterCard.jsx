// After reading: stats, comprehension questions (AI-graded when a key is set) and a difficulty rating.
import { forwardRef, useState } from 'react';
import { ask, hasKey } from '../../lib/ai/index.js';
import { gradePrompt, expectedAnswers } from '../../lib/prompts/reading.js';
import { RATINGS } from '../../lib/reader/history.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const AfterCard = forwardRef(function AfterCard({ story, stats, onRate }, ref) {
  const qs = (story.questions || []).filter((q) => q && q.q);
  const [answers, setAnswers] = useState(() => qs.map(() => ''));
  const [feedback, setFeedback] = useState(null);
  const [checking, setChecking] = useState(false);
  const [rated, setRated] = useState(false);

  const check = async () => {
    const a = answers.map((x) => x.trim());
    if (!hasKey()) { setFeedback(expectedAnswers(qs, a)); return; }
    setChecking(true);
    setFeedback('Checking…');
    try { setFeedback(await ask(gradePrompt(story.text, qs, a), { maxTokens: 800 })); } catch (e) { setFeedback(e.message || String(e)); }
    setChecking(false);
  };

  const tiles = [[stats.pct + '%', 'known words'], [stats.lookups, 'lookups'], [mmss(stats.secs), 'reading time'], [stats.cpm, 'characters / min']];
  return (
    <section className="card" ref={ref}>
      <h2>How did it go?</h2>
      <div className="stats">{tiles.map(([b, s]) => <div className="stat" key={s}><b>{b}</b><span>{s}</span></div>)}</div>
      {qs.length > 0 && (
        <div className="qs">
          <h3>Comprehension</h3>
          <ol>
            {qs.map((q, i) => (
              <li key={i} lang="ja">{q.q}
                <input placeholder="Your answer (Japanese or English)" value={answers[i]} onChange={(e) => setAnswers(answers.map((x, j) => (j === i ? e.target.value : x)))} />
              </li>
            ))}
          </ol>
          <button className="btn" disabled={checking} onClick={check}>Check my answers</button>
          {feedback && <div className="fb">{feedback}</div>}
        </div>
      )}
      <p className="rate-h">Rate this story</p>
      <div className="rate">
        {RATINGS.map(([k, l]) => <button key={k} className="btn" disabled={rated} onClick={() => { onRate(k); setRated(true); }}>{l}</button>)}
      </div>
      <div className="status">{rated ? 'Saved.' : ''}</div>
    </section>
  );
});

export default AfterCard;
