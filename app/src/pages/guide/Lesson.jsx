// One lesson: title, "on this page" jumps, the text, then previous / next. Marks itself read at the end.
// Swipe left / right for next / previous; pull down at the top for the contents.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { leave, navigate, takeEnter, reducedMotion } from './transition.js';
import Blocks, { headingId } from './Blocks.jsx';
import TofuguLinks from './TofuguLinks.jsx';
import { LevelContext } from './GuideContext.js';
import { tofuguFor } from '../../lib/guide/tofugu.js';
import { useSwipe, SWIPE } from '../../lib/useSwipe.js';
import { useMyWords } from './useMyWords.js';
import LessonSummary from './LessonSummary.jsx';
import { isPracticeId, lessonNum } from '../../lib/guide/drill.js';

/** Status of "My words": progress, how many changed, words still unknown, redo. */
function MyWordsBar({ mw, level }) {
  if (!mw.on || !mw.count) return null;
  let text;
  if (mw.status.busy || mw.status.err) text = mw.status.msg;
  else if (mw.stale) text = 'These were rewritten for an earlier level of yours.';
  else if (mw.items) text = `${mw.changed} of ${mw.count} examples use your words` + (mw.still ? ` · ${mw.still} still have a word you don't know` : '') + '. Tap 原 for the original.';
  else return null;
  return (
    <div className={'mw-bar' + (mw.status.err ? ' err' : '') + (mw.status.busy ? ' busy' : '')} role="status">
      <span>{text}</span>
      {!mw.status.busy && (mw.items || mw.status.err || mw.stale) && level && (
        <button onClick={mw.redo}>{mw.stale ? `Rewrite for Kaishi ${level.ka} + WK ${level.wk}` : mw.status.err ? 'Try again' : 'Redo'}</button>
      )}
    </div>
  );
}

const titleOf = (l) => (l.id.endsWith('.0') ? l.chapterTitle : l.title);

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

export default function Lesson({ lesson, meta, prev, next, size, setSize, onRead, level, data }) {
  const mw = useMyWords(lesson, level, data);
  const end = useRef(null), root = useRef(null);
  const lv = useMemo(() => (level && data ? { level, data } : null), [level, data]);

  // Slide in from the side we came from.
  useLayoutEffect(() => {
    const dir = takeEnter();
    if (dir && root.current) root.current.classList.add(`g-in-${dir}`);
  }, []);

  // The page follows the finger (rubber-banding at the first / last lesson), then commits or springs back.
  const follow = (dx, dy, kind) => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    el.classList.remove('g-in-next', 'g-in-prev', 'g-in-contents');
    el.style.transition = 'none';
    if (kind === 'h') {
      const target = dx < 0 ? next : prev;
      const x = target ? dx : dx * 0.22;
      el.style.transform = `translateX(${x}px)`;
      el.style.opacity = String(1 - Math.min(0.35, Math.abs(x) / 900));
    } else if (kind === 'pull') {
      el.style.transform = `translateY(${Math.min(dy, 160) * 0.55}px)`;
    }
  };
  const springBack = () => {
    const el = root.current;
    if (!el) return;
    el.style.transition = 'transform .32s cubic-bezier(.2,.9,.3,1.15), opacity .25s';
    el.style.transform = '';
    el.style.opacity = '';
  };
  const drag = useSwipe(root, {
    onMove: follow,
    onCancel: springBack,
    onLeft: () => (next ? leave(root.current, `#guide/${next.id}`, 'next') : false),
    onRight: () => (prev ? leave(root.current, `#guide/${prev.id}`, 'prev') : false),
    onDown: () => leave(root.current, '#guide', 'contents'),
  });
  useEffect(() => {
    const el = end.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) onRead(lesson.id); }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [lesson.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const practice = isPracticeId(lesson.id);
  const subs = lesson.blocks.filter((b) => b.t === 'h');
  const jump = (id) => document.getElementById(headingId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <LevelContext.Provider value={lv}>
    <article className="g-lesson" ref={root}>
      <SwipeHint drag={drag} prev={prev} next={next} />
      <div className="g-top">
        <a href="#guide" className="g-back">‹ Contents</a>
        <div className="g-tools">
        {!practice && <button className="mw-tog" aria-pressed={mw.on} onClick={() => mw.setOn(!mw.on)} title="Rewrite this page's example sentences with words you know">My words</button>}
        <div className="g-size" role="group" aria-label="Text size">
          <button aria-label="Smaller text" disabled={size <= 0} onClick={() => setSize(size - 1)}>A−</button>
          <button aria-label="Larger text" disabled={size >= 3} onClick={() => setSize(size + 1)}>A+</button>
        </div>
        </div>
      </div>
      <div className="g-kicker">Chapter {meta.chapter} · {meta.chapterTitle}</div>
      <h1><span className="num">{lesson.id.endsWith('.0') ? '' : lessonNum(lesson.id)}</span>{lesson.id.endsWith('.0') ? `${lesson.title}: Introduction` : lesson.title}</h1>
      {subs.length > 1 && (
        <nav className="g-toc" aria-label="On this page">
          {subs.map((h) => <button key={h.id} onClick={() => jump(h.id)}>{!practice && <span className="num">{h.id.split('.').pop()}</span>}{h.text}{tofuguFor(h.id).length > 0 && <span className="g-tf-dot" role="img" aria-label="Tofugu article" />}</button>)}
        </nav>
      )}
      <TofuguLinks id={lesson.id} section={`${lesson.id} ${lesson.title}`} />
      {practice ? <p className="g-practice">Practice for {lessonNum(lesson.id)}. Type each answer (kanji or kana); it&apos;s checked when you press Enter or move on.</p> : <MyWordsBar mw={mw} level={level} />}
      <div className="g-body"><Blocks blocks={lesson.blocks} mine={practice ? null : mw.items} lessonId={lesson.id} /></div>
      {!practice && <LessonSummary lesson={lesson} />}
      {!practice && meta.chapter >= 3 && <a className="g-prac-here" href={`#guide/practice/${lesson.id}`}>Practice problems on everything up to {lessonNum(lesson.id) || meta.chapterTitle} ›</a>}
      <div ref={end} className="g-end" />
      <nav className="g-pn">
        {prev ? <a href={`#guide/${prev.id}`} className="g-prev" onClick={(e) => { e.preventDefault(); navigate(`#guide/${prev.id}`, 'prev'); }}><span>‹ Previous</span>{titleOf(prev)}</a> : <span />}
        {next ? <a href={`#guide/${next.id}`} className="g-next" onClick={(e) => { e.preventDefault(); navigate(`#guide/${next.id}`, 'next'); }}><span>Next ›</span>{titleOf(next)}</a> : <span />}
      </nav>
      <p className="g-tip">Swipe left or right for the next or previous lesson. Pull down at the top for the contents.</p>
    </article>
    </LevelContext.Provider>
  );
}
