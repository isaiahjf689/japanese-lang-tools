// Guide tab: Tae Kim's grammar guide, Sensei-style. #guide = contents, #guide/3.2 = a lesson.
// Remembers the last lesson, where you were in each one, and which ones you've read.
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useStored, load, save } from '../../lib/storage.js';
import { useHashParam, routeFromHash } from '../../lib/useRoute.js';
import { loadIndex, loadLesson, loadDict, useLoad, flatLessons, lessonVocab } from '../../lib/guide/guide.js';
import { define } from '../../lib/guide/define.js';
import { useLevel } from '../../lib/level.js';
import { GuideContext } from './GuideContext.js';
import GuideHome from './GuideHome.jsx';
import Lesson from './Lesson.jsx';
import WordCard from './WordCard.jsx';
import Practice from './Practice.jsx';

const POS_KEY = 'gd-pos';

export default function Guide({ data, active = true }) {
  const param = useHashParam();
  const kept = useRef(param);
  // Only the guide's own addresses change the lesson; while another tab is showing, keep the lesson you had open.
  if (routeFromHash(location.hash) === 'guide') kept.current = param;
  const id = kept.current;
  const index = useLoad(loadIndex, 'index');
  const dict = useLoad(loadDict, 'dict');
  const practice = /^practice(\/|$)/.test(id || '');
  const lesson = useLoad(() => loadLesson(id), practice ? null : id);
  const [read, setRead] = useStored('gd-read', []);
  const [last, setLast] = useStored('gd-last', null);
  const [size, setSize] = useStored('gd-size', 1);
  const [word, setWord] = useState(null);
  const level = useLevel(data);

  const all = useMemo(() => (index.value ? flatLessons(index.value) : []), [index.value]);
  const at = all.findIndex((l) => l.id === id);
  const vocab = useMemo(() => (lesson.value ? lessonVocab(lesson.value.blocks) : new Map()), [lesson.value]);

  // Remember the open lesson, and where you were in it.
  const shownId = !practice && lesson.value && lesson.value.id === id ? id : null;
  const homeY = useRef(0), placed = useRef(undefined);
  useLayoutEffect(() => {
    // Move the scroll only when the page itself changes (a lesson opens, or back to contents),
    // never on a tab switch: the app restores each tab's own position then.
    const page = shownId || (!id ? 'home' : practice ? id : null);
    if (!active || !page || placed.current === page) return;
    placed.current = page;
    setWord(null);
    if (shownId) { setLast(shownId); window.scrollTo(0, load(POS_KEY, {})[shownId] || 0); }
    else if (practice) window.scrollTo(0, 0);
    else window.scrollTo(0, homeY.current);
  }, [shownId, id, active, practice]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!active) return undefined;
    let t = null;
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (shownId) save(POS_KEY, { ...load(POS_KEY, {}), [shownId]: Math.round(window.scrollY) });
        else if (!id) homeY.current = window.scrollY;
      }, 200);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener('scroll', onScroll); };
  }, [active, shownId, id]);

  const ctx = useMemo(() => {
    if (!dict.value) return null;
    const d = dict.value, all = data?.all;
    return {
      known: (w) => !!d[w] || !!all?.has(w) || vocab.has(w),
      open: (g) => setWord(g),
      active: word,
    };
  }, [dict.value, data, vocab, word]);

  const info = word && dict.value ? define(word, { vocab, deckLookup: data?.lookup || (() => null), dict: dict.value }) : null;
  const markRead = useCallback((lid) => setRead((r) => (r.includes(lid) ? r : [...r, lid])), [setRead]);

  let body;
  if (index.error || (!practice && lesson.error)) body = <p className="g-err">Couldn&apos;t load the guide. Check your connection and try again.</p>;
  else if (!index.value) body = <p className="g-loading">Loading the guide…</p>;
  else if (practice) body = <Practice key={id} index={index.value} read={read} preset={id.split('/')[1]} level={level} />;
  else if (!id) body = <GuideHome index={index.value} read={read} last={last} />;
  else if (!shownId) body = <p className="g-loading">Loading lesson…</p>;
  else body = <Lesson key={lesson.value.id} lesson={lesson.value} meta={all[at] || {}} prev={all[at - 1]} next={all[at + 1]} size={size} setSize={setSize} onRead={markRead} level={level} data={data} />;

  return (
    <div className={`wrap pg-guide gsize-${size}`} hidden={!active}>
      <GuideContext.Provider value={ctx}>{body}</GuideContext.Provider>
      <WordCard info={info} onClose={() => setWord(null)} />
    </div>
  );
}
