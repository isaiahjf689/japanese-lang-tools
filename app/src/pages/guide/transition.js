// Page transitions in the guide: the direction the next page should enter from.
let enter = null; // 'next' | 'prev' | 'contents' | null

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Navigate with an animation hint for the page that appears next. */
export function navigate(hash, dir) {
  enter = reducedMotion() ? null : dir;
  location.hash = hash;
}

/** The entering page reads (and clears) its animation. */
export function takeEnter() {
  const e = enter;
  enter = null;
  return e;
}

/** Slides the current page out, then navigates. */
export function leave(el, hash, dir) {
  if (!el || reducedMotion()) { navigate(hash, dir); return; }
  el.style.transition = 'transform .2s cubic-bezier(.4,0,.9,.6), opacity .2s ease-in';
  el.style.transform = dir === 'next' ? 'translateX(-105%)' : dir === 'prev' ? 'translateX(105%)' : 'translateY(38vh)';
  el.style.opacity = '0';
  setTimeout(() => navigate(hash, dir), 190);
}
