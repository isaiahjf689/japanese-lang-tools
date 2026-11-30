// One chat bubble. AI replies are checked word by word; English notes sit under a dashed line.
import { useGroups } from '../../lib/useChecker.js';
import { splitReply } from '../../lib/prompts/chat.js';
import { speak } from '../../lib/speech.js';
import Word from '../../components/Word.jsx';

// Line breaks in a reply are kept by white-space: pre-wrap on .jp (the tokenizer keeps "\n" as its own token).
const Checked = ({ groups, furi, activeWord, onWord }) =>
  groups.map((g, i) => <Word key={i} g={g} furi={furi} active={g === activeWord} onOpen={onWord} />);

function AiMessage({ content, data, level, furi, activeWord, onWord }) {
  const { jp, notes } = splitReply(content);
  const groups = useGroups(jp, data, level);
  const off = groups ? groups.filter((g) => g.kind === 'off').length : 0;
  const goff = groups ? groups.filter((g) => g.gx).length : 0;
  return (
    <div className="msg ai">
      <div className="bub">
        <div className="jp" lang="ja">
          {groups ? <Checked groups={groups} furi={furi} activeWord={activeWord} onWord={onWord} /> : jp}
        </div>
        {notes && <div className="notes">{notes}</div>}
        <div className="mtools">
          <button onClick={() => speak(jp)}>▶ Listen</button>
          {off > 0 && <span>{off} word{off > 1 ? 's' : ''} off your list</span>}
          {goff > 0 && <span>{goff} grammar you haven&apos;t checked</span>}
        </div>
      </div>
    </div>
  );
}

export default function Message({ m, ...rest }) {
  if (m.role === 'user') {
    if (m.ask) return <div className="msg me"><div className="bub"><div className="ask-label">{m.followUp ? 'Follow-up' : 'Reading question'}</div><div className="ask">{m.display}</div></div></div>;
    return <div className="msg me"><div className="bub"><div className="jp" lang="ja">{m.content}</div></div></div>;
  }
  if (m.english) return <div className="msg ai"><div className="bub"><div className="en-reply">{m.content}</div></div></div>;
  return <AiMessage content={m.content} {...rest} />;
}
