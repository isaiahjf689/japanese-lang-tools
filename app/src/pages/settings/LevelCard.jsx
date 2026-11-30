// Kaishi count, WaniKani level, part-of-speech filter, and the word-count seal.
import { useEffect, useRef } from 'react';
import NumberField from '../../components/NumberField.jsx';
import { POS } from '../../lib/prompts/practice.js';

const ALL_POS = POS.map(([k]) => k);

export default function LevelCard({ ka, setKa, wk, setWk, pos, setPos, count }) {
  const seal = useRef(null);
  useEffect(() => {
    const el = seal.current;
    if (!el) return;
    el.classList.add('bump');
    const t = setTimeout(() => el.classList.remove('bump'), 200);
    return () => clearTimeout(t);
  }, [count]);
  const toggle = (k, on) => setPos(on ? [...new Set([...pos, k])] : pos.filter((x) => x !== k));
  return (
    <div className="top">
      <div>
        <div className="inputs">
          <label className="f">Kaishi words known<NumberField value={ka} onChange={setKa} max={1500} step={10} /></label>
          <label className="f">WaniKani level<NumberField value={wk} onChange={setWk} max={60} /></label>
        </div>
        <div className="pos">
          {POS.map(([k, l]) => (
            <label key={k}><input type="checkbox" checked={pos.includes(k)} onChange={(e) => toggle(k, e.target.checked)} /> {l}</label>
          ))}
        </div>
        <div className="presets">
          <button className="btn" onClick={() => setPos(['noun', 'na-adj'])}>Nouns + na-adj only</button>
          <button className="btn" onClick={() => setPos(ALL_POS)}>All types</button>
        </div>
      </div>
      <div className="seal" ref={seal}><b>{count}</b><span>words</span></div>
    </div>
  );
}
