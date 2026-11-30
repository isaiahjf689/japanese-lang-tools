// Generate a story or paste one in.
import { useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { storyReady, focusPoint } from '../../lib/level.js';
import { SENTENCE_COUNT } from '../../lib/prompts/story.js';
import ModelPicker from '../../components/ModelPicker.jsx';

const LENGTHS = [['300', 'Short'], ['600', 'Medium'], ['1000', 'Long']];
const lengthLabel = (v, l, sent) => (sent ? `${l} (${SENTENCE_COUNT[v]} sentences)` : `${l} (~${v} 字)`);

export default function SetupCard({ level, options, busy, status, onGenerate, onPaste }) {
  const [mode, setMode] = useStored('rd-mode', 'gen');
  const [paste, setPaste] = useState('');
  const { raw, set } = options;
  const sent = raw.type === 'sentences';
  const focus = level && focusPoint(level);

  return (
    <section className="card">
      <div className="tabs">
        <button className="btn" aria-pressed={mode === 'gen'} onClick={() => setMode('gen')}>Generate</button>
        <button className="btn" aria-pressed={mode === 'paste'} onClick={() => setMode('paste')}>Paste text</button>
      </div>

      {mode === 'gen' ? (
        <div>
          <div className="row">
            <label className="f">Type
              <select value={raw.type} onChange={(e) => set.type(e.target.value)}>
                <option value="sentences">Sentences (unconnected)</option>
                <option value="story">Short story</option>
                <option value="dialogue">Dialogue</option>
                <option value="diary">Diary entry</option>
              </select>
            </label>
            <label className="f">Length
              <select value={raw.len} onChange={(e) => set.len(e.target.value)}>
                {LENGTHS.map(([v, l]) => <option key={v} value={v}>{lengthLabel(v, l, sent)}</option>)}
              </select>
            </label>
            <label className="f">New words
              <select value={raw.pct} onChange={(e) => set.pct(e.target.value)}>
                <option value="0">None</option><option value="2">Up to 2%</option><option value="5">Up to 5%</option><option value="8">Up to 8%</option>
              </select>
            </label>
          </div>
          {!sent && level && !storyReady(level) && (
            <div className="warn">
              Heads up: connected stories need verbs plus を and に, and you haven&apos;t checked all of those yet. Stories at your level tend to come out stiff or broken.{' '}
              <button type="button" onClick={() => set.type('sentences')}>Switch to Sentences</button>
            </div>
          )}
          {focus && <div className="note">Focus: {focus.name}{focus.desc ? ` (${focus.desc})` : ''}, your most recently checked grammar point.</div>}
          <div className="row">
            <label className="f">Topic (optional)
              <input value={raw.topic} onChange={(e) => set.topic(e.target.value)} placeholder={sent ? 'Theme, e.g. at school (optional)' : 'e.g. a rainy day at the station'} />
            </label>
          </div>
          <div className="row center">
            <button className="btn primary" disabled={busy || !level} onClick={onGenerate}>Generate story</button>
            <label className="chk"><input type="checkbox" checked={raw.review} onChange={(e) => set.review(e.target.checked)} /> Naturalness check</label>
          </div>
          <details className="set">
            <summary>Models</summary>
            <div className="row">
              <ModelPicker job="writer" label="Story writer" />
              <ModelPicker job="reviewer" label="Naturalness reviewer" />
            </div>
            <p className="note">Provider and API key are on the <a href="#settings">Settings</a> page.</p>
          </details>
        </div>
      ) : (
        <div>
          <label className="f">Japanese text<textarea lang="ja" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste a story here" /></label>
          <div className="row"><button className="btn primary" disabled={busy || !level} onClick={() => onPaste(paste.trim())}>Read this</button></div>
        </div>
      )}
      <div className={'status' + (status.err ? ' err' : '')} role="status">{status.msg}</div>
    </section>
  );
}
