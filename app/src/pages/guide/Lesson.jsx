// One lesson: title, "on this page" jumps, the text, then previous / next. Marks itself read at the end.
// Swipe left / right for next / previous; pull down at the top for the contents.
import { useEffect, useRef } from 'react';
import Blocks, { headingId } from './Blocks.jsx';
import { useSwipe, SWIPE } from '../../lib/useSwipe.js';

const titleOf = (l) => (l.id.endsWith('.0') ? l.chapterTitle : l.title);
const go = (hash) => { location.hash = hash; };

/** Shows where a swipe will take you, fading in as you drag. */
function SwipeHint({ drag, prev, next }) {
  if (drag.kind === 'h') {
    const target = drag.dx < 0 ? next : prev;
    const p = Math.min(1, Math.abs(drag.dx) / SWIPE.dist);
    return (
      <div className={'g-swipe ' + (drag.dx < 0 ? 'to-next' : 'to-prev')} style={{ opacity: 0.25 + 0.75 * p }} aria-hidden="true">
        {target ? <>{drag.dx < 0 ? 'Next ›' : '‹ Previous'}<b>{titleOf(target)}</b></> : <b>{drag.dx < 0 ? 'Last lesson' : 'First lesson'}</b>}
      </div>
    );
  }
  if (drag.kind === 'pull') {
    const p = Math.min(1, drag.dy / SWIPE.pull);
    return (
      <div className="g-pull" style={{ opacity: 0.25 + 0.75 * p, transform: `translate(-50%, ${Math.min(drag.dy, SWIPE.pull) * 0.5}px)` }} aria-hidden="true">
        {p >= 1 ? 'Release for contents' : '↓ Contents'}
      </div>
    );
  }
  return null;
}

export default function Lesson({ lesson, meta, prev, next, size, setSize, onRead }) {
  const end = useRef(null), root = useRef(null);
  const drag = useSwipe(root, {
    onLeft: () => next && go(`#guide/${next.id}`),
    onRight: () => prev && go(`#guide/${prev.id}`),
    onDown: () => go('#guide'),
  });
  useEffect(() => {
    const el = end.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) onRead(lesson.id); }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const subs = lesson.blocks.filter((b) => b.t === 'h');
  const jump = (id) => document.getElementById(headingId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <article className="g-lesson" ref={root}>
      <SwipeHint drag={drag} prev={prev} next={next} />
      <div className="g-top">
        <a href="#guide" className="g-back">‹ Contents</a>
        <div className="g-size" role="group" aria-label="Text size">
          <button aria-label="Smaller text" disabled={size <= 0} onClick={() => setSize(size - 1)}>A−</button>
          <button aria-label="Larger text" disabled={size >= 3} onClick={() => setSize(size + 1)}>A+</button>
        </div>
      </div>
      <div className="g-kicker">Chapter {meta.chapter} · {meta.chapterTitle}</div>
      <h1><span className="num">{lesson.id.endsWith('.0') ? '' : lesson.id}</span>{lesson.id.endsWith('.0') ? `${lesson.title}: Introduction` : lesson.title}</h1>
      {subs.length > 1 && (
        <nav className="g-toc" aria-label="On this page">
          {subs.map((h) => <button key={h.id} onClick={() => jump(h.id)}><span className="num">{h.id.split('.').pop()}</span>{h.text}</button>)}
        </nav>
      )}
      <div className="g-body"><Blocks blocks={lesson.blocks} /></div>
      <div ref={end} className="g-end" />
      <nav className="g-pn">
        {prev ? <a href={`#guide/${prev.id}`} className="g-prev"><span>‹ Previous</span>{titleOf(prev)}</a> : <span />}
        {next ? <a href={`#guide/${next.id}`} className="g-next"><span>Next ›</span>{titleOf(next)}</a> : <span />}
      </nav>
      <p className="g-tip">Swipe left or right for the next or previous lesson. Pull down at the top for the contents.</p>
    </article>
  );
}
