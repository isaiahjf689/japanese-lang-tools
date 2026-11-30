// Rated stories and a level-up tip.
import { useStored } from '../../lib/storage.js';
import { HIST_KEY, RATING_LABEL, levelTip } from '../../lib/reader/history.js';

export default function History() {
  const [h] = useStored(HIST_KEY, []);
  return (
    <section className="card">
      <h2>Your reading</h2>
      <div className="tip">{levelTip(h)}</div>
      <table className="hist">
        <thead><tr><th>Story</th><th className="n">Known</th><th className="n">Lookups</th><th className="n hide-sm">字/min</th><th>Rating</th></tr></thead>
        <tbody>
          {h.length ? h.slice(0, 15).map((x, i) => (
            <tr key={i}>
              <td><span lang="ja">{x.title}</span><br /><span className="note">{x.date} · Kaishi {x.ka} + WK {x.wk}</span></td>
              <td className="n">{x.pct}%</td><td className="n">{x.lookups}</td><td className="n hide-sm">{x.cpm}</td>
              <td>{RATING_LABEL[x.rating] || ''}</td>
            </tr>
          )) : <tr><td colSpan={5} className="note">No stories rated yet.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
