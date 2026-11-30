import { useEffect, useRef, useState } from 'react';
import { useLevel } from '../../lib/level.js';
import { useAnalyze, useTokenizerStatus } from '../../lib/useChecker.js';
import { tokenizer } from '../../lib/tokenizer.js';
import { ask, hasKey } from '../../lib/ai/index.js';
import { generateStory, pastedStory } from '../../lib/reader/generate.js';
import { libSave, libGet } from '../../lib/reader/library.js';
import { load, save } from '../../lib/storage.js';
import { histAdd } from '../../lib/reader/history.js';
import { charCount, today } from '../../lib/text.js';
import { knownPct } from '../../lib/wordcheck.js';
import LevelSummary from '../../components/LevelSummary.jsx';
import WordPopup from '../../components/WordPopup.jsx';
import { useReaderOptions } from './useReaderOptions.js';
import SetupCard from './SetupCard.jsx';
import Booklet from './Booklet.jsx';
import AfterCard from './AfterCard.jsx';
import Library from './Library.jsx';
import History from './History.jsx';

const LOADING = 'Loading the word checker (first time takes a moment)…';
const scrollTo = (el) => el?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export default function Reader({ data, error, active = true }) {
  const level = useLevel(data);
  const options = useReaderOptions(level);
  const analyze = useAnalyze(data, level);
  const tok = useTokenizerStatus();
  const [status, setStatus] = useState(() => ({ msg: hasKey() ? '' : 'Add your API key on the Settings page to generate stories. Paste mode works without one.' }));
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(null); // { story, res, libId, key }
  const [stats, setStats] = useState(null);
  const [word, setWord] = useState(null);
  const session = useRef({ start: 0, lookups: new Set(), finished: false });
  const bookRef = useRef(null), afterRef = useRef(null);

  useEffect(() => { if (tok.error) setStatus({ msg: tok.error, err: true }); }, [tok.error]);
  useEffect(() => {
    if (!reading) return;
    if (reading.restoreY != null) window.scrollTo(0, reading.restoreY);
    else scrollTo(bookRef.current);
  }, [reading?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reopen the story you were reading if the app was closed (iOS often kills it in the background).
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || !level || !data) return;
    restored.current = true;
    const id = load('rd-open', null), x = id && libGet().find((y) => y.id === id);
    if (!x) return;
    const pos = load('rd-pos', null);
    analyze(x.text, x.new_words).then((res) => show({ ...x }, res, x.id, pos?.id === x.id && active ? pos.y : null), () => {});
  }, [level, data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember the scroll position when the app goes to the background.
  useEffect(() => {
    const remember = () => { if (document.visibilityState === 'hidden' && active && reading) save('rd-pos', { id: reading.libId, y: window.scrollY }); };
    document.addEventListener('visibilitychange', remember);
    window.addEventListener('pagehide', remember);
    return () => { document.removeEventListener('visibilitychange', remember); window.removeEventListener('pagehide', remember); };
  }, [active, reading]);
  useEffect(() => { if (stats) scrollTo(afterRef.current); }, [stats]);

  const show = (story, res, libId, restoreY = null) => {
    session.current = { start: Date.now(), lookups: new Set(), finished: false };
    setStats(null);
    setWord(null);
    save('rd-open', libId);
    setReading({ story, res, libId, key: Date.now(), restoreY });
  };

  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { console.error(e); setStatus({ msg: e.message || String(e), err: true }); }
    setBusy(false);
  };

  const generate = () => run(async () => {
    setStatus({ msg: LOADING });
    await tokenizer.ready(); // fail before paying for an AI call
    const out = await generateStory({ level, options: options.values, ask, analyze, onStatus: (msg) => setStatus({ msg }) });
    show(out.story, out.res, libSave(out.story, 'ai', level));
    setStatus({ msg: out.message });
  });

  const readPasted = (text) => {
    if (!text) { setStatus({ msg: 'Paste some Japanese first.', err: true }); return; }
    run(async () => {
      setStatus({ msg: LOADING });
      const st = pastedStory(text);
      show(st, await analyze(st.text, []), libSave(st, 'paste', level));
      setStatus({ msg: '' });
    });
  };

  const openSaved = (x) => run(async () => {
    setStatus({ msg: 'Opening saved story…' });
    show({ ...x }, await analyze(x.text, x.new_words), x.id);
    setStatus({ msg: '' });
  });

  const openWord = (g) => {
    setWord(g);
    if (g.kind !== 'gram' && !session.current.finished) session.current.lookups.add(g.base);
  };

  const finish = () => {
    const { story, res, libId } = reading;
    session.current.finished = true;
    const secs = Math.max(1, Math.round((Date.now() - session.current.start) / 1000));
    const chars = charCount(story.text);
    setStats({
      id: libId, title: story.title || 'Story', date: today(), pct: knownPct(res), lookups: session.current.lookups.size,
      secs, cpm: Math.round(chars / (secs / 60)), chars, ka: level.ka, wk: level.wk,
    });
  };

  return (
    <div className="wrap pg-reader" hidden={!active}>
      <h1>Graded reader</h1>
      <p className="sub">Stories built from your own word list, checked word by word.</p>
      <LevelSummary level={level} error={error} />
      <SetupCard level={level} options={options} busy={busy} status={status} onGenerate={generate} onPaste={readPasted} />
      {reading && (
        <Booklet key={reading.key} ref={bookRef} reading={reading} activeWord={word} onWord={openWord} onFinish={finish}
          onError={(msg) => setStatus({ msg, err: true })} />
      )}
      {reading && stats && <AfterCard key={reading.key + ':' + stats.secs} ref={afterRef} story={reading.story} stats={stats} onRate={(rating) => histAdd({ ...stats, rating })} />}
      <Library onOpen={openSaved} />
      <History />
      <WordPopup group={word} lookup={data?.lookup || (() => null)} onClose={() => setWord(null)} />
    </div>
  );
}
