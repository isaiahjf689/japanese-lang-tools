// One lesson: title, "on this page" jumps, the text, then previous / next. Marks itself read at the end.
import { useEffect, useRef } from 'react';
import Blocks, { headingId } from './Blocks.jsx';

export default function Lesson({ lesson, meta, prev, next, size, setSize, onRead }) {
  const end = useRef(null);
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
    <article className="g-lesson">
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
        {prev ? <a href={`#guide/${prev.id}`} className="g-prev"><span>‹ Previous</span>{prev.id.endsWith('.0') ? prev.chapterTitle : prev.title}</a> : <span />}
        {next ? <a href={`#guide/${next.id}`} className="g-next"><span>Next ›</span>{next.id.endsWith('.0') ? next.chapterTitle : next.title}</a> : <span />}
      </nav>
    </article>
  );
}
