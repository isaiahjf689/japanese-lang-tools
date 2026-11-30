// Model choice for one job: a Claude dropdown (plus Custom…) for Anthropic, a text box for other providers.
import { useState } from 'react';
import { useStored } from '../lib/storage.js';
import { CLAUDE_MODELS, DEFAULTS, modelKey } from '../lib/models.js';

const isListed = (v) => CLAUDE_MODELS.some(([id]) => id === v);

export default function ModelPicker({ job, label, className = 'f' }) {
  const [prov] = useStored('rd-prov', 'anthropic');
  const [value, setValue] = useStored(modelKey(job, prov), '');
  const fallback = DEFAULTS[job][prov];
  const current = (value || '').trim() || fallback;
  const [custom, setCustom] = useState(false);
  const claude = prov === 'anthropic';
  const showInput = !claude || custom || !isListed(current);

  return (
    <label className={className}>
      {label}
      {claude && (
        <select
          aria-label={label}
          value={showInput ? 'custom' : current}
          onChange={(e) => {
            if (e.target.value === 'custom') { setCustom(true); setValue(''); return; }
            setCustom(false);
            setValue(e.target.value);
          }}
        >
          {CLAUDE_MODELS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          <option value="custom">Custom…</option>
        </select>
      )}
      {showInput && (
        <input
          autoComplete="off"
          aria-label={`${label} (model ID)`}
          placeholder={claude ? 'Model ID' : fallback}
          value={value}
          autoFocus={claude && custom}
          onChange={(e) => setValue(e.target.value.trim())}
        />
      )}
    </label>
  );
}
