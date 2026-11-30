// Persistent settings in localStorage (JSON values), shared by every page.
// Keys are kept identical to the pre-React app so saved data carries over:
//   vl-*  level, grammar, practice prompt (Settings)
//   rd-*  AI provider/key, Reader options, saved stories, history
//   ch-*  Chat roles, histories, costs
import { useSyncExternalStore } from 'react';

const listeners = new Set();

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Saves a value. Returns false if storage is unavailable or full. */
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((fn) => fn(key));
    return true;
  } catch {
    return false;
  }
}

export function subscribe(fn) {
  listeners.add(fn);
  const onStorage = (e) => e.key && fn(e.key); // other tabs
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

// Snapshot cache so useSyncExternalStore gets a stable value per key.
const cache = new Map();
function snapshot(key, fallback) {
  const raw = (() => { try { return localStorage.getItem(key); } catch { return null; } })();
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;
  const value = raw == null ? fallback : (() => { try { return JSON.parse(raw); } catch { return fallback; } })();
  cache.set(key, { raw, value });
  return value;
}

/** React state backed by localStorage; every component using the same key stays in sync. */
export function useStored(key, fallback) {
  const value = useSyncExternalStore(
    (cb) => subscribe((k) => { if (k === key) cb(); }),
    () => snapshot(key, fallback),
  );
  return [value, (next) => save(key, typeof next === 'function' ? next(snapshot(key, fallback)) : next)];
}
