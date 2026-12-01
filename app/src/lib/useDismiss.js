// Closes a popup when you tap outside it or scroll, like a native sheet.
import { useEffect, useRef } from 'react';

/** Taps on these switch the popup to another word instead of just closing it. */
const WORD = '.gw, .w[role="button"]';
const SCROLL_SLACK = 24; // px: tiny jitters don't count

export function useDismiss(open, ref, onClose) {
  const close = useRef(onClose);
  close.current = onClose; // latest handler, without re-subscribing on every render
  useEffect(() => {
    const onClose = () => close.current();
    if (!open) return undefined;
    const startY = window.scrollY;
    const scrolled = new Map(); // element → its scrollTop when the popup opened
    const onDown = (e) => {
      if (ref.current?.contains(e.target) || e.target.closest?.(WORD)) return;
      onClose();
    };
    const onScroll = (e) => {
      const el = e.target === document ? null : e.target;
      if (el && ref.current?.contains(el)) return; // scrolling inside the card itself
      if (!el) { if (Math.abs(window.scrollY - startY) > SCROLL_SLACK) onClose(); return; }
      if (!scrolled.has(el)) scrolled.set(el, el.scrollTop);
      if (Math.abs(el.scrollTop - scrolled.get(el)) > SCROLL_SLACK) onClose();
    };
    // Wait a tick so the tap that opened the popup doesn't close it.
    const t = setTimeout(() => {
      document.addEventListener('pointerdown', onDown, true);
      document.addEventListener('scroll', onScroll, true); // capture: element scrolls (Chat's thread) don't bubble
    }, 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [open, ref]);
}
