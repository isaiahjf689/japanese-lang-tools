// A practice drill: type each answer, check it on Enter / leaving the box, reveal answers, score, reset.
// Answers are saved on this device per lesson.
import { useEffect, useState } from 'react';
import { JString } from './JText.jsx';
import { isCorrect, loadDrill, saveDrill } from '../../lib/guide/drill.js';

const blank = (n) => ({ values: Array(n).fill(''), checked: Array(n).fill(false), shown: Array(n).fill(false) });
function initial(lessonId, block) {
  const n = block.items.length, s = loadDrill(lessonId, block.id);
  if (!s || !Array.isArray(s.values) || s.values.length !== n) return blank(n);
  return { values: s.values, checked: s.checked || Array(n).fill(false), shown: s.shown || Array(n).fill(false) };
}

function Row({ item, n, value, checked, shown, onChange, onCheck, onShow }) {
  const ok = checked && isCorrect(value, item.a, item.pre);
  const state = shown ? 'shown' : !checked || !value.trim() ? '' : ok ? 'ok' : 'bad';
  return (
    <li className={'dr-row' + (state ? ' ' + state : '')}>
      <div className="dr-q">{n != null && <span className="dr-n">{n}.</span>}<JString text={item.q} /></div>
      <div className="dr-a">
        {item.lab && <span className="dr-lab" lang="ja">{item.lab}</span>}
        {item.pre && <span className="dr-fix" lang="ja">{item.pre}</span>}
        <input
          lang="ja" type="text" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          value={value} placeholder="•••" aria-label={`Answer: ${item.head ? item.head + ' ' : ''}${item.q}`}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onCheck}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onCheck(); } }}
        />
        {item.post && <span className="dr-fix" lang="ja">{item.post}</span>}
        <span className="dr-mark" aria-hidden="true">{state === 'ok' ? '✓' : state === 'bad' ? '✗' : ''}</span>
        {!shown && state !== 'ok' && <button className="dr-show" onClick={onShow}>Show</button>}
      </div>
      {item.note && <div className="dr-note">{item.note}</div>}
      {shown && <div className="dr-ans" lang="ja">{item.pre || ''}<JString text={item.a[0]} />{item.post || ''}</div>}
      <span className="sr-only" role="status">{state === 'ok' ? 'Correct' : state === 'bad' ? 'Not quite' : ''}</span>
    </li>
  );
}

export default function Drill({ block, lessonId }) {
  const [st, setSt] = useState(() => initial(lessonId, block));
  useEffect(() => { saveDrill(lessonId, block.id, st); }, [st, lessonId, block.id]);
  const set = (field, i, v) => setSt((s) => ({ ...s, [field]: s[field].map((x, k) => (k === i ? v : x)) }));

  const total = block.items.length;
  const right = block.items.filter((it, i) => !st.shown[i] && st.checked[i] && isCorrect(st.values[i], it.a, it.pre)).length;
  const wrong = block.items.filter((it, i) => !st.shown[i] && st.checked[i] && st.values[i].trim() && !isCorrect(st.values[i], it.a, it.pre)).length;

  let num = 0;
  const groups = [];
  block.items.forEach((it, i) => {
    if (it.head || !groups.length) groups.push({ head: it.head, rows: [] });
    groups[groups.length - 1].rows.push(
      <Row
        key={i} item={it} n={block.numbered ? ++num : null}
        value={st.values[i]} checked={st.checked[i]} shown={st.shown[i]}
        onChange={(v) => setSt((s) => ({ ...s, values: s.values.map((x, k) => (k === i ? v : x)), checked: s.checked.map((x, k) => (k === i ? false : x)) }))}
        onCheck={() => set('checked', i, true)}
        onShow={() => set('shown', i, true)}
      />,
    );
  });

  return (
    <div className="drill">
      {groups.map((g, i) => (
        <div className="dr-group" key={i}>
          {g.head && <div className="dr-head" lang="ja"><JString text={g.head} /></div>}
          <ol className="dr-list">{g.rows}</ol>
        </div>
      ))}
      <div className="dr-foot">
        <span className="dr-score" aria-live="polite">{right} / {total} right{wrong ? ` · ${wrong} to fix` : ''}</span>
        <button className="btn" onClick={() => setSt((s) => ({ ...s, checked: s.checked.map(() => true) }))}>Check all</button>
        <button className="btn" onClick={() => setSt((s) => ({ ...s, shown: s.shown.map(() => true) }))}>Show answers</button>
        <button className="btn" onClick={() => setSt(blank(total))}>Reset</button>
      </div>
    </div>
  );
}
