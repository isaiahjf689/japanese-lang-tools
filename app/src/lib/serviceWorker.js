// Registers sw.js and reports when a new version has taken over (to show the update banner).
import { useEffect, useState } from 'react';

const CHECK_EVERY_MS = 60_000;

export function useAppUpdated() {
  const [updated, setUpdated] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller; // first install isn't an "update"
    const onChange = () => hadController && setUpdated(true);
    sw.addEventListener('controllerchange', onChange);

    let timer = null;
    const cleanup = [];
    sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      const check = () => { if (document.visibilityState === 'visible' && navigator.onLine !== false) reg.update().catch(() => {}); };
      timer = setInterval(check, CHECK_EVERY_MS);
      for (const [target, ev] of [[document, 'visibilitychange'], [window, 'focus'], [window, 'online']]) {
        target.addEventListener(ev, check);
        cleanup.push(() => target.removeEventListener(ev, check));
      }
    }).catch(() => {});

    return () => { sw.removeEventListener('controllerchange', onChange); clearInterval(timer); cleanup.forEach((f) => f()); };
  }, []);
  return [updated, () => setUpdated(false)];
}
