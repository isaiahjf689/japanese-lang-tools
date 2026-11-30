// Provider, API key and base URL. Shared by Reader and Chat; the key never leaves the browser except to the provider.
import { useStored } from '../../lib/storage.js';
import { PROVIDERS } from '../../lib/models.js';

const CONSOLE = {
  anthropic: ['https://console.anthropic.com', 'console.anthropic.com', ' (API keys are billed separately from a Claude subscription)'],
  openai: ['https://platform.openai.com', 'platform.openai.com', ''],
  gemini: ['https://aistudio.google.com', 'aistudio.google.com', ''],
};

export default function AiProvider() {
  const [prov, setProv] = useStored('rd-prov', 'anthropic');
  const [key, setKey] = useStored(`rd-key-${prov}`, '');
  const [base, setBase] = useStored('rd-base', '');
  const [href, host, extra] = CONSOLE[prov];
  return (
    <section className="ai">
      <h2>AI provider</h2>
      <div className="airow">
        <label className="f">Provider
          <select value={prov} onChange={(e) => setProv(e.target.value)}>
            {PROVIDERS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
        </label>
        <label className="f">API key
          <input type="password" autoComplete="off" placeholder="Paste your key" value={key} onChange={(e) => setKey(e.target.value.trim())} />
        </label>
      </div>
      {prov === 'openai' && (
        <div className="airow">
          <label className="f">Base URL (OpenAI-compatible)
            <input autoComplete="off" placeholder="https://api.openai.com/v1" value={base} onChange={(e) => setBase(e.target.value.trim())} />
          </label>
        </div>
      )}
      <p className="note">
        {key ? 'Key saved on this device. ' : 'No key yet. '}
        Get one at <a href={href}>{host}</a>{extra}. It stays in this browser and is only sent to that provider.
      </p>
    </section>
  );
}
