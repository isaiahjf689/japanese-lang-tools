// Contents: continue where you left off, search, and every chapter with read checkmarks.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { takeEnter } from './transition.js';
import { flatLessons } from '../../lib/guide/guide.js';
import { lessonNum } from '../../lib/guide/drill.js';
import { hasTofugu } from '../../lib/guide/tofugu.js';

export default function GuideHome({ index, read, last }) {
  const [q, setQ] = useState('');
  const root = useRef(null);
  useLayoutEffect(() => { const d = takeEnter(); if (d && root.current) root.current.classList.add('g-in-contents'); }, []);
  const all = useMemo(() => flatLessons(index), [index]);
  const done = all.filter((l) => read.includes(l.id)).length;
  const resume = all.find((l) => l.id === last) || all.find((l) => !read.includes(l.id)) || all[0];
  const query = q.trim().toLowerCase();
  const match = (l) => !query || `${l.id} ${l.title} ${l.subs.join(' ')}`.toLowerCase().includes(query);

  return (
    <div className="g-home" ref={root}>
      <header className="g-hero">
        <div className="g-kicker">Tae Kim</div>
        <h1>Japanese Grammar Guide</h1>
        <p className="g-sub">Tap any Japanese word for its meaning.</p>
        <div className="g-progress" aria-label={`${done} of ${all.length} lessons read`}>
          <div className="g-bar"><span style={{ width: `${(100 * done) / all.length}%` }} /></div>
          <span>{done} / {all.length} read</span>
        </div>
      </header>

      <a className="g-resume" href={`#guide/${resume.id}`}>
        <span className="g-resume-k">{last ? 'Continue' : done ? 'Next up' : 'Start reading'}</span>
        <span className="g-resume-t"><span className="num">{lessonNum(resume.id)}</span>{resume.title}</span>
        <span className="g-resume-c">Chapter {resume.chapter} · {resume.chapterTitle}</span>
      </a>

      <a className="g-resume g-prac-link" href="#guide/practice">
        <span className="g-resume-k">Practice problems</span>
        <span className="g-resume-t">Mixed exercises on everything up to a section</span>
      </a>

      <input className="g-search" type="search" placeholder="Search lessons (e.g. て-form, conditionals)" value={q} onChange={(e) => setQ(e.target.value)} />

      {index.chapters.map((c) => {
        const lessons = c.lessons.map((l) => ({ ...l, chapter: c.n })).filter(match);
        if (!lessons.length) return null;
        const n = c.lessons.filter((l) => read.includes(l.id)).length;
        return (
          <section className="g-ch" key={c.n}>
            <div className="g-ch-h">
              <span className="g-ch-n">{c.n}</span>
              <div><h2>{c.title}</h2><span className="g-ch-p">{n} / {c.lessons.length} read</span></div>
            </div>
            <ol className="g-ls">
              {lessons.map((l) => (
                <li key={l.id}>
                  <a href={`#guide/${l.id}`} className={read.includes(l.id) ? 'done' : ''}>
                    <span className="num">{l.id.endsWith('.0') ? '' : lessonNum(l.id)}</span>
                    <span className="g-lt">{l.id.endsWith('.0') ? 'Introduction' : l.title}{l.practice && <span className="g-tag">Practice</span>}{hasTofugu(l.id) && <span className="g-tag g-tag-tf" title="Has a matching Tofugu article">Tofugu</span>}</span>
                    <span className="g-ck" aria-label={read.includes(l.id) ? 'read' : undefined}>{read.includes(l.id) ? '✓' : '›'}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        );
      })}

      <footer className="g-credit">
        <p><em>Japanese Grammar Guide</em> by Tae Kim (2012 edition), shared under <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 3.0</a>. Text reproduced as written; only the layout is changed.</p>
        <p>Word meanings: your deck, the guide&apos;s own vocabulary lists, and <a href="https://www.edrdg.org/edrdg/licence.html" target="_blank" rel="noopener noreferrer">JMdict</a>, the property of the Electronic Dictionary Research and Development Group, used under the Group&apos;s licence (CC BY-SA 4.0).</p>
      </footer>
    </div>
  );
}
