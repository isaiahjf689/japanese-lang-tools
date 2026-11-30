// Keeps the app current and says when a newer deploy is live (to show the update banner).
//
// Detection compares this bundle's build id with version.json on the server, instead of waiting for
// service-worker events: on iOS those can fire before React is listening and get missed.
import { useEffect, useState } from 'react';

/* global __APP_VERSION__ */
export const APP_VERSION = typeof __APP_VERSION__ === 'undefined' ? 'dev' : __APP_VERSION__;
const CHECK_EVERY_MS = 60_000;

/** True when the server has a different build than the one running. */
export async function newerBuildLive(fetchImpl = fetch) {
  try {
    const r = await fetchImpl(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return false;
    const { version } = await r.json();
    return !!version && version !== APP_VERSION;
  } catch {
    return false; // offline: nothing to say
  }
}

export function useAppUpdated() {
  const [updated, setUpdated] = useState(false);
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let reg = null, live = true;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { reg = r; }).catch(() => {});
    }
    const check = async () => {
      if (document.visibilityState !== 'visible' || navigator.onLine === false) return;
      reg?.update().catch(() => {}); // keep the offline copy fresh too
      if (live && (await newerBuildLive())) setUpdated(true);
    };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    const events = [[document, 'visibilitychange'], [window, 'focus'], [window, 'online']];
    events.forEach(([t, ev]) => t.addEventListener(ev, check));
    return () => { live = false; clearInterval(timer); events.forEach(([t, ev]) => t.removeEventListener(ev, check)); };
  }, []);
  return [updated, () => setUpdated(false)];
}
