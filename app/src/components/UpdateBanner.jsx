import { useAppUpdated } from '../lib/serviceWorker.js';

export default function UpdateBanner() {
  const [updated, dismiss] = useAppUpdated();
  if (!updated) return null;
  return (
    <div className="upd" role="status">
      <span>App updated to the latest version.</span>
      <button type="button" className="upd-r" onClick={() => location.reload()}>Reload</button>
      <button type="button" className="upd-x" aria-label="Dismiss" onClick={dismiss}>×</button>
    </div>
  );
}
