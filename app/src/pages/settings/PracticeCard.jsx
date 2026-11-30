// Practice types and options for the copy-paste prompt, with copy buttons.
import { useState } from 'react';
import { useStored } from '../../lib/storage.js';
import NumberField from '../../components/NumberField.jsx';
import { PRACTICE } from '../../lib/prompts/practice.js';

function CopyButton({ text, label, primary, onFail }) {
  const [shown, setShown] = useState(label);
  const flash = (t) => { setShown(t); setTimeout(() => setShown(label), 1600); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); flash('Copied'); } catch { onFail(); flash('Select the text below'); }
  };
  return <button className={'btn' + (primary ? ' primary' : '')} onClick={copy}>{shown}</button>;
}

export default function PracticeCard({ prompt, list, onCopyFail }) {
  const [prac, setPrac] = useStored('vl-prac', ['scenarios']);
  const [nuance, setNuance] = useStored('vl-nuanceOn', true);
  const [newOn, setNewOn] = useStored('vl-newOn', false);
  const [newPct, setNewPct] = useStored('vl-newPct', 2);
  const toggle = (k, on) => setPrac(on ? [...new Set([...prac, k])] : prac.filter((x) => x !== k));
  return (
    <div className="practice">
      <div className="bar"><h2>Practice type</h2><span className="note">{prac.length} selected</span></div>
      <div className="pos">
        {PRACTICE.map(([k, l]) => (
          <label key={k}><input type="checkbox" checked={prac.includes(k)} onChange={(e) => toggle(k, e.target.checked)} /> {l}</label>
        ))}
      </div>
      <div className="newrow">
        <label className="newtog"><input type="checkbox" checked={nuance} onChange={(e) => setNuance(e.target.checked)} /> Explain particle nuance</label>
      </div>
      <div className="newrow">
        <label className="newtog"><input type="checkbox" checked={newOn} onChange={(e) => setNewOn(e.target.checked)} /> Allow new words</label>
        <label className={'newpct' + (newOn ? '' : ' off')}>
          up to <NumberField value={newPct} onChange={setNewPct} min={1} max={20} fallback={2} disabled={!newOn} /> % of the text
        </label>
      </div>
      <div className="copyrow">
        <CopyButton text={prompt} label="Copy prompt" primary onFail={() => onCopyFail('prompt')} />
        <CopyButton text={list} label="Copy list only" onFail={() => onCopyFail('list')} />
      </div>
      <p className="note">The prompt includes your rules, practice types, word list and grammar. Paste it into a fresh AI chat.</p>
    </div>
  );
}

/** Practice options as the prompt builder wants them. */
export function usePracticeOptions() {
  const [prac] = useStored('vl-prac', ['scenarios']);
  const [nuance] = useStored('vl-nuanceOn', true);
  const [newOn] = useStored('vl-newOn', false);
  const [newPct] = useStored('vl-newPct', 2);
  return { practice: new Set(prac), nuance, newPct: newOn ? newPct : 0 };
}
