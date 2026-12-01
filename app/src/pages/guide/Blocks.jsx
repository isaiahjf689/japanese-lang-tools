// Renders a lesson's blocks: headings, labels, paragraphs, vocabulary, examples, rule boxes and tables.
import JText, { JString, splitLines } from './JText.jsx';
import { isVocabList, parseVocab, runsText } from '../../lib/guide/guide.js';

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

export default function Blocks({ blocks }) {
  return blocks.map((b, i) => {
    switch (b.t) {
      case 'h': return <h3 key={i} id={headingId(b.id)}><span className="num">{b.id}</span><JString text={b.text} /></h3>;
      case 'label': return <div key={i} className="lbl"><JText runs={b.runs} /></div>;
      case 'p': return <p key={i}><JText runs={b.runs} /></p>;
      case 'ol':
        if (isVocabList(blocks, i)) return <VocabList key={i} block={b} />;
        return <ol key={i} className="items" start={b.start} style={{ '--start': b.start }}>{b.items.map((it, k) => <li key={k}><Lines runs={it.runs} /></li>)}</ol>;
      case 'ul': return <ul key={i} className="items">{b.items.map((it, k) => <li key={k}><Lines runs={it.runs} /></li>)}</ul>;
      case 'box': return (
        <aside key={i} className="box">
          {b.title && <div className="box-t"><JString text={b.title} /></div>}
          <Blocks blocks={b.blocks} />
        </aside>
      );
      case 'table': return <Table key={i} block={b} />;
      default: return null;
    }
  });
}
