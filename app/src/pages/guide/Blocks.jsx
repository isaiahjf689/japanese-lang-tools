// Renders a lesson's blocks: headings, labels, paragraphs, vocabulary, examples, rule boxes, tables and practice drills.
import { Fragment, useState } from 'react';
import JText, { JString, splitLines } from './JText.jsx';
import Drill from './Drill.jsx';
import { isVocabList, parseVocab, runsText } from '../../lib/guide/guide.js';
import { tofuguFor } from '../../lib/guide/tofugu.js';

const hasJP = (runs) => /[぀-ヿ㐀-鿿]/.test(runsText(runs));
export const headingId = (id) => 'g-' + id.replace(/\./g, '-');

/** List item: one line per original line; a Japanese first line (examples) is set larger. */
function Lines({ runs }) {
  const lines = splitLines(runs);
  return lines.map((l, i) => (
    <span key={i} className={'ln' + (i === 0 && hasJP(l) && lines.length > 1 ? ' jp' : '') + (i > 0 ? ' sub' : '')}>
      <JText runs={l} />
    </span>
  ));
}

/** An example item: the "my words" version when there is one, with the original a tap away. */
function Item({ runs, mine }) {
  const [orig, setOrig] = useState(false);
  if (!mine || mine.same) return <Lines runs={runs} />;
  return (
    <>
      <span className="mine-row">
        <span className="mine-txt"><Lines runs={mine.runs} /></span>
        <button className={'orig-b' + (orig ? ' on' : '')} aria-label="Show the original sentence" aria-expanded={orig} onClick={() => setOrig(!orig)}>原</button>
      </span>
      {mine.still?.length > 0 && <span className="mine-still">Not on your list yet: {mine.still.join('、')}</span>}
      {orig && <span className="orig"><span className="orig-k">Original</span><Lines runs={runs} /></span>}
    </>
  );
}

function VocabList({ block }) {
  return (
    <ol className="vocab" start={block.start}>
      {block.items.map((it, i) => {
        const text = runsText(it.runs), v = parseVocab(text);
        if (!v) return <li key={i}><Lines runs={it.runs} /></li>;
        const raw = text.split('\n')[0].match(/【(.+?)】/);
        return (
          <li key={i}>
            <span className="vw"><JString text={v.word} /></span>
            {raw && <span className="vr">{raw[1]}</span>}
            {v.type && <span className="vt">{v.type}</span>}
            <span className="vm">{v.meaning}</span>
            {v.note && <span className="vn"><JString text={v.note} /></span>}
          </li>
        );
      })}
    </ol>
  );
}

function Table({ block }) {
  return (
    <figure className="tbl">
      {block.title && <figcaption><JString text={block.title} /></figcaption>}
      <div className="tbl-scroll">
        <table>
          <tbody>
            {block.rows.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (c && !Array.isArray(c) && c.h
                  ? <th key={j}><Lines runs={c.h} /></th>
                  : <td key={j}><Lines runs={c} /></td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** "Also on Tofugu" links for a heading or lesson id; nothing when there's no matching article. */
export function TofuguLinks({ id }) {
  const links = tofuguFor(id);
  if (!links.length) return null;
  return (
    <div className="g-ext">
      <span className="g-ext-k">Tofugu</span>
      {links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.title} ↗</a>)}
    </div>
  );
}

/** mine: { key → rewritten example } or null; path: key prefix for blocks inside boxes; lessonId: where drills save answers. */
export default function Blocks({ blocks, mine = null, path = '', lessonId = '' }) {
  const item = (i, k, it) => <Item runs={it.runs} mine={mine?.[`${path}${i}.${k}`]} />;
  return blocks.map((b, i) => {
    switch (b.t) {
      case 'h': return (
        <Fragment key={i}>
          <h3 id={headingId(b.id)}>{!b.id.includes('-ex') && <span className="num">{b.id}</span>}<JString text={b.text} /></h3>
          <TofuguLinks id={b.id} />
        </Fragment>
      );
      case 'label': return <div key={i} className="lbl"><JText runs={b.runs} /></div>;
      case 'p': return <p key={i}><JText runs={b.runs} /></p>;
      case 'ol':
        if (isVocabList(blocks, i)) return <VocabList key={i} block={b} />;
        return <ol key={i} className="items" start={b.start} style={{ '--start': b.start }}>{b.items.map((it, k) => <li key={k}>{item(i, k, it)}</li>)}</ol>;
      case 'ul': return <ul key={i} className="items">{b.items.map((it, k) => <li key={k}>{item(i, k, it)}</li>)}</ul>;
      case 'box': return (
        <aside key={i} className="box">
          {b.title && <div className="box-t"><JString text={b.title} /></div>}
          <Blocks blocks={b.blocks} mine={mine} path={`${path}${i}/`} lessonId={lessonId} />
        </aside>
      );
      case 'table': return <Table key={i} block={b} />;
      case 'drill': return <Drill key={i} block={b} lessonId={lessonId} />;
      default: return null;
    }
  });
}
