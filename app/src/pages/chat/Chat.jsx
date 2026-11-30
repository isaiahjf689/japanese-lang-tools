import { useEffect, useRef, useState } from 'react';
import { load, save, useStored } from '../../lib/storage.js';
import { useLevel } from '../../lib/level.js';
import { chatCall } from '../../lib/ai/index.js';
import { costOf } from '../../lib/models.js';
import { ROLES, ROLE_IDS, systemPrompt, FOLLOW_UP, isEnglish } from '../../lib/prompts/chat.js';
import { histKey, costKey, getHist, setHist, addCost, clearChat, withUserTurn, toSend, formatCost } from '../../lib/chat/conversation.js';
import LevelSummary from '../../components/LevelSummary.jsx';
import FuriganaSelect, { useFurigana } from '../../components/FuriganaSelect.jsx';
import ModelPicker from '../../components/ModelPicker.jsx';
import WordPopup from '../../components/WordPopup.jsx';
import Message from './Message.jsx';

export default function Chat({ data, error, active = true }) {
  const level = useLevel(data);
  const [role, setRole] = useStored('ch-role', 'tutor');
  const [hist] = useStored(histKey(role), []);
  const [cost] = useStored(costKey(role), 0);
  const [pct, setPct] = useStored('ch-new', '0');
  const [furi] = useFurigana();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [word, setWord] = useState(null);
  const thread = useRef(null), box = useRef(null);

  useEffect(() => { const t = thread.current; if (t) t.scrollTop = t.scrollHeight; }, [hist, busy, err, active]);
  useEffect(() => { setWord(null); setErr(''); }, [role]);
  useEffect(() => { const t = box.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; } }, [input]);

  /**
   * start: let the AI open the chat. ask: a question from the Reader ({ content, display }),
   * which goes to the tutor and is answered in English.
   */
  async function send(start, ask = null) {
    if (busy || !level) return;
    const fromInput = !start && !ask;
    const text = ask ? ask.content : input.trim();
    if (!start && !text) return;
    const r = ask ? 'tutor' : role;
    const prev = getHist(r);
    // An English reply right after a reading-question answer is a follow-up: keep answering in English.
    if (!ask && !start && prev.at(-1)?.english && isEnglish(text)) ask = { content: `${FOLLOW_UP}\n${text}`, display: text, followUp: true };
    const h = withUserTurn(prev, start ? null : ask ? ask.content : text, ask ? { ask: true, display: ask.display, followUp: !!ask.followUp } : {});
    setHist(r, h);
    if (fromInput) setInput('');
    setErr('');
    setBusy(true);
    try {
      const reply = await chatCall(r, systemPrompt(level, r, +pct), toSend(h), ask ? { maxTokens: 1500 } : {});
      const content = (reply.text.trim() || '…') + (reply.cutOff ? '\n\n(…cut off: the reply hit its length limit. Ask me to continue.)' : '');
      setHist(r, [...getHist(r), { role: 'assistant', content, ...(ask ? { english: true } : {}) }]);
      const c = costOf(reply.model, reply.usage);
      if (c != null) addCost(r, c);
    } catch (e) {
      console.error(e);
      setErr(e.message || String(e));
    }
    setBusy(false);
  }

  // A question handed over from the Reader: send it once, as soon as the word list is loaded.
  useEffect(() => {
    if (!level || !active) return;
    const ask = load('ch-ask', null);
    if (!ask) return;
    save('ch-ask', null);
    send(false, ask);
  }, [level, active]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = hist.filter((m) => !m.hidden);
  return (
    <div className="pg-chat" hidden={!active}>
      <header className="top">
        <h1>Chat</h1>
        <div className="roles" role="group" aria-label="Role">
          {ROLE_IDS.map((id) => <button key={id} className="role" aria-pressed={role === id} onClick={() => setRole(id)}>{ROLES[id].name}</button>)}
        </div>
        <div className="bar">
          <LevelSummary level={level} error={error} compact className="" />
          <FuriganaSelect />
          <span>{formatCost(cost)}</span>
          <button className="lnk" onClick={() => !busy && clearChat(role)}>New conversation</button>
        </div>
        <details className="set">
          <summary>Chat settings</summary>
          <div className="grid">
            {ROLE_IDS.map((id) => <ModelPicker key={id} job={id} label={`${ROLES[id].name} model`} />)}
          </div>
          <div className="grid">
            <label className="f">New words
              <select value={pct} onChange={(e) => setPct(e.target.value)}>
                <option value="0">None</option><option value="2">Up to 2%</option><option value="5">Up to 5%</option>
              </select>
            </label>
          </div>
          <p className="note">Provider and API key are on the <a href="#settings">Settings</a> page. Costs shown are estimates from token counts.</p>
        </details>
      </header>

      <main className="thread" ref={thread} aria-live="polite">
        {visible.length ? visible.map((m, i) => (
          <Message key={i} m={m} data={data} level={level} furi={furi} activeWord={word} onWord={setWord} />
        )) : (
          <div className="empty">Say something in Japanese, or <span className="nowrap"><button className="lnk big" onClick={() => send(true)}>let {ROLES[role].name.toLowerCase()} start</button>.</span></div>
        )}
        {busy && <div className="typing">…</div>}
        {err && <div className="err">{err}</div>}
      </main>

      <div className="composer"><div className="in">
        <textarea
          ref={box} rows={1} lang="ja" placeholder="日本語で話してみて…" aria-label="Message" value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends on desktop; on phones Enter is a newline and the button sends.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); send(false); }
          }}
        />
        <button className="send" disabled={busy} onClick={() => send(false)}>Send</button>
      </div></div>

      <WordPopup group={word} lookup={data?.lookup || (() => null)} onClose={() => setWord(null)} />
    </div>
  );
}
