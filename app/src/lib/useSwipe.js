// Touch swipes: left / right (next / previous) and a pull-down from the top of the page.
import { useEffect, useRef, useState } from 'react';

export const SWIPE = { dist: 70, pull: 90, maxMs: 800 };

/**
 * What a finished (or in-progress) drag means.
 * @param {{dx:number, dy:number, ms:number, atTop:boolean}} d
 * @returns {'left'|'right'|'down'|null}
 */
export function classifySwipe({ dx, dy, ms = 0, atTop = false }) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax >= SWIPE.dist && ax > ay * 2 && ms <= SWIPE.maxMs) return dx < 0 ? 'left' : 'right';
  if (atTop && dy >= SWIPE.pull && ay > ax * 2) return 'down';
  return null;
}

/** Elements a swipe may start on without triggering anything (they scroll sideways or are overlays). */
const IGNORE = '.tbl-scroll, .g-toc, .wcard, input, textarea, select';

/**
 * Attaches swipe handling to an element.
 * @returns {{ dx:number, dy:number, kind:'h'|'pull'|null }} live drag, for showing a hint
 */
export function useSwipe(ref, { onLeft, onRight, onDown, onMove, onCancel }, enabled = true) {
  const [drag, setDrag] = useState({ dx: 0, dy: 0, kind: null });
  const handlers = useRef({ onLeft, onRight, onDown, onMove, onCancel });
  handlers.current = { onLeft, onRight, onDown, onMove, onCancel };

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    let start = null;
    const reset = () => { start = null; setDrag({ dx: 0, dy: 0, kind: null }); };
    const cancel = () => { if (start) handlers.current.onCancel?.(); reset(); };
    const down = (e) => {
      if (e.touches.length !== 1 || e.target.closest?.(IGNORE)) { start = null; return; }
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, t: Date.now(), atTop: window.scrollY <= 2 };
    };
    const move = (e) => {
      if (!start) return;
      const t = e.touches[0], dx = t.clientX - start.x, dy = t.clientY - start.y;
      const kind = Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 12 ? 'h'
        : start.atTop && dy > 12 && dy > Math.abs(dx) * 1.5 ? 'pull' : null;
      setDrag({ dx, dy, kind });
      handlers.current.onMove?.(dx, dy, kind);
    };
    const up = (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const s = classifySwipe({ dx: t.clientX - start.x, dy: t.clientY - start.y, ms: Date.now() - start.t, atTop: start.atTop });
      reset();
      const h = handlers.current;
      if (s === 'left' && h.onLeft?.() !== false) return;
      if (s === 'right' && h.onRight?.() !== false) return;
      if (s === 'down' && h.onDown?.() !== false) return;
      h.onCancel?.();
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
    el.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
    };
  }, [ref, enabled]);

  return drag;
}
