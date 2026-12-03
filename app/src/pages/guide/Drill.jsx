// A practice drill: type each answer (or tap a choice), checked on Enter / leaving the box; reveal answers,
// score, reset. Items without answers are plain dialogue lines. Answers are saved on this device per lesson.
import { useEffect, useState } from 'react';
import { JString } from './JText.jsx';
import { isCorrect, loadDrill, saveDrill } from '../../lib/guide/drill.js';

const blank = (n) => ({ values: Array(n).fill(''), checked: Array(n).fill(false), shown: Array(n).fill(false) });
function initial(lessonId, block) {
  const n = block.items.length, s = loadDrill(lessonId, block.id);
  if (!s || !Array.isArray(s.values) || s.values.length !== n) return blank(n);
  return { values: s.values, checked: s.checked || Array(n).fill(false), shown: s.shown || Array(n).fill(false) };
}

const right = (it, v) => isCorrect(v, it.a, it.pre, it.post);

/** A dialogue line with nothing to fill in. */
function Line({ item }) {
  return (
    <li className="dr-row line">
      <div className="dr-a">
        {item.lab && <span className="dr-lab" lang="ja">{item.lab}</span>}
        <span className="dr-fix" lang="ja"><JString text={item.pre || ''} /></span>
      </div>
    </li>
  );
}

function Row({ item, n, value, checked, shown, onChange, onCheck, onPick, onShow }) {
  const ok = checked && right(item, value);
  const state = shown ? 'shown' : !checked || !value.trim() ? '' : ok ? 'ok' : 'bad';
  const label = `Answer: ${item.head ? item.head + ' ' : ''}${item.q || `${item.pre || ''}___${item.post || ''}`}`;
  return (
    <li className={'dr-row' + (state ? ' ' + state : '') + (item.short ? ' short' : '') + (item.choices ? ' pick' : '')}>
      {item.q && <div className="dr-q">{n != null && <span className="dr-n">{n}.</span>}<JString text={item.q} /></div>}
      <div className="dr-a">
        {!item.q && n != null && <span className="dr-n">{n}.</span>}
        {item.lab && <span className="dr-lab" lang="ja">{item.lab}</span>}
        {item.pre && <span className="dr-fix" lang="ja"><JString text={item.pre} /></span>}
        {item.choices ? (
          <span className="dr-choices" role="group" aria-label={label}>
            {item.choices.map((c) => (
              <button key={c} aria-pressed={value === c} className={value === c ? 'on' : ''} onClick={() => onPick(c)}>{c}</button>
            ))}
          </span>
        ) : (
          <input
            lang="ja" type="text" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
            value={value} placeholder="•••" aria-label={label}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onCheck}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); onCheck(); } }}
          />
        )}
        {item.post && <span className="dr-fix" lang="ja"><JString text={item.post} /></span>}
        <span className="dr-mark" aria-hidden="true">{state === 'ok' ? '✓' : state === 'bad' ? '✗' : ''}</span>
        {!shown && state !== 'ok' && <button className="dr-show" onClick={onShow}>Show</button>}
      </div>
      {item.note && <div className="dr-note">{item.note}</div>}
      {shown && <div className="dr-ans" lang="ja">{item.lab || ''}{item.pre || ''}<b><JString text={item.a[0]} /></b>{item.post || ''}</div>}
      {item.why && (shown || state === 'ok') && <div className="dr-why">{item.tests && <span className="dr-tests">{item.tests}</span>}<JString text={item.why} /></div>}
      <span className="sr-only" role="status">{state === 'ok' ? 'Correct' : state === 'bad' ? 'Not quite' : ''}</span>
    </li>
  );
}

export default function Drill({ block, lessonId }) {
  const [st, setSt] = useState(() => initial(lessonId, block));
  useEffect(() => { saveDrill(lessonId, block.id, st); }, [st, lessonId, block.id]);
  const at = (arr, i, v) => arr.map((x, k) => (k === i ? v : x));

  const live = block.items.map((it, i) => [it, i]).filter(([it]) => it.a);
  const total = live.length;
  const nRight = live.filter(([it, i]) => !st.shown[i] && st.checked[i] && right(it, st.values[i])).length;
  const nWrong = live.filter(([it, i]) => !st.shown[i] && st.checked[i] && st.values[i].trim() && !right(it, st.values[i])).length;

  let num = 0;
  const groups = [];
  block.items.forEach((it, i) => {
    if (it.head || it.group || !groups.length) groups.push({ head: it.head, rows: [] });
    groups[groups.length - 1].rows.push(!it.a ? <Line key={i} item={it} /> : (
      <Row
        key={i} item={it} n={block.numbered ? ++num : null}
        value={st.values[i]} checked={st.checked[i]} shown={st.shown[i]}
        onChange={(v) => setSt((s) => ({ ...s, values: at(s.values, i, v), checked: at(s.checked, i, false) }))}
        onCheck={() => setSt((s) => ({ ...s, checked: at(s.checked, i, true) }))}
        onPick={(v) => setSt((s) => ({ ...s, values: at(s.values, i, v), checked: at(s.checked, i, true) }))}
        onShow={() => setSt((s) => ({ ...s, shown: at(s.shown, i, true) }))}
      />
    ));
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
        <span className="dr-score" aria-live="polite">{nRight} / {total} right{nWrong ? ` · ${nWrong} to fix` : ''}</span>
        <button className="btn" onClick={() => setSt((s) => ({ ...s, checked: s.checked.map(() => true) }))}>Check all</button>
        <button className="btn" onClick={() => setSt((s) => ({ ...s, shown: s.shown.map(() => true) }))}>Show answers</button>
        <button className="btn" onClick={() => setSt(blank(block.items.length))}>Reset</button>
      </div>
    </div>
  );
}
