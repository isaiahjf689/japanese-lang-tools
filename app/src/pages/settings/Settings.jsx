import { useMemo, useState } from 'react';
import { useStored } from '../../lib/storage.js';
import { checkedGrammarLabels } from '../../lib/grammarList.js';
import { POS, allowedRows, listText, practicePrompt } from '../../lib/prompts/practice.js';
import AiProvider from './AiProvider.jsx';
import LevelCard from './LevelCard.jsx';
import PracticeCard, { usePracticeOptions } from './PracticeCard.jsx';
import AllowedList from './AllowedList.jsx';
import GrammarChecklist from './GrammarChecklist.jsx';
import MasterList from './MasterList.jsx';

export default function Settings({ data, error, active = true }) {
  const [ka, setKa] = useStored('vl-ka', 200);
  const [wk, setWk] = useStored('vl-wk', 5);
  const [pos, setPos] = useStored('vl-pos', POS.map(([k]) => k));
  const [gram] = useStored('vl-gram2', []);
  const [tab, setTab] = useStored('vl-tab', 'gen');
  const [preview, setPreview] = useState({ open: false, which: 'prompt' });
  const opts = usePracticeOptions();

  const rows = useMemo(() => (data ? allowedRows(data.rows, ka, wk, new Set(pos)) : []), [data, ka, wk, pos]);
  const grammar = useMemo(() => checkedGrammarLabels(new Set(gram)), [gram]);
  const list = listText({ ka, wk, rows, grammar });
  const prompt = practicePrompt({ list, hasGram: grammar.length > 0, ...opts });

  return (
    <div className="wrap pg-settings" hidden={!active}>
      <h1>Settings</h1>
      <p className="sub">Your AI key and your level. The Reader and Chat use everything set here.</p>
      <AiProvider />

      <h2 className="sech">Your level</h2>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'gen'} onClick={() => setTab('gen')}>Generator</button>
        <button role="tab" aria-selected={tab === 'master'} onClick={() => setTab('master')}>Master list</button>
      </div>

      {error && <p className="empty">Couldn’t load the word list. Reload the page.</p>}

      {tab === 'gen' ? (
        <section>
          <LevelCard ka={ka} setKa={setKa} wk={wk} setWk={setWk} pos={pos} setPos={setPos} count={rows.length} />
          <PracticeCard prompt={prompt} list={list} onCopyFail={(which) => setPreview({ open: true, which })} />
          <AllowedList rows={rows} />
          <GrammarChecklist />
          <details open={preview.open || undefined} onToggle={(e) => setPreview({ ...preview, open: e.currentTarget.open })}>
            <summary className="note">Preview the copied prompt</summary>
            <pre>{preview.which === 'list' ? list : prompt}</pre>
          </details>
          <p className="note">Parts of speech were tagged automatically, so a few words may be in the wrong group. Words written differently in the two sources (kana in one, kanji in the other) can appear twice.</p>
        </section>
      ) : (
        data && <MasterList rows={data.rows} allowed={rows} />
      )}
    </div>
  );
}
