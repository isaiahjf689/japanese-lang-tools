// Grammar points in Tae Kim order. Saved in the order they were ticked (the Reader's focus is the latest).
import { useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { GRAMMAR, grammarKey, checkedGrammarLabels } from '../../lib/grammarList.js';

export default function GrammarChecklist() {
  const [keys, setKeys] = useStored('vl-gram2', []);
  const sel = new Set(keys);
  const toggle = (k, on) => setKeys(on ? [...keys.filter((x) => x !== k), k] : keys.filter((x) => x !== k));
  return (
    <div className="gram">
      <div className="bar"><h2>Grammar you know</h2><span className="note">{checkedGrammarLabels(sel).length} checked</span></div>
      {GRAMMAR.map(([title, items], si) => {
        const n = items.filter((_, i) => sel.has(grammarKey(si, i))).length;
        return (
          <Section key={title} startOpen={si === 0 || n > 0}>
            <summary>{title} <em>{n}/{items.length}</em></summary>
            <ol>
              {items.map(([g, d], i) => {
                const k = grammarKey(si, i);
                return (
                  <li key={k}>
                    <label>
                      <input type="checkbox" checked={sel.has(k)} onChange={(e) => toggle(k, e.target.checked)} />
                      <b>{g}</b><span>{d}</span>
                    </label>
                  </li>
                );
              })}
            </ol>
          </Section>
        );
      })}
    </div>
  );
}

/** Opens on first render if it has ticks; afterwards the user's open/closed choice sticks. */
function Section({ startOpen, children }) {
  const [open] = useState(startOpen);
  return <details open={open || undefined}>{children}</details>;
}
