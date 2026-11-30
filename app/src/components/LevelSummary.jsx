// "Using Kaishi 200 + WK 5 · 812 words · 14 grammar points · change"
export default function LevelSummary({ level, error, className = 'level', compact = false }) {
  if (error) return <div className={className}>Could not load the word list. Reload the page.</div>;
  if (!level) return <div className={className}>Loading your list…</div>;
  const change = <a href="#settings">change</a>;
  return compact ? (
    <span className={className}>Kaishi {level.ka} + WK {level.wk} · {level.allowed.size} words · {level.grammar.length} grammar · {change}</span>
  ) : (
    <div className={className}>
      Using <b>Kaishi {level.ka} + WK {level.wk}</b> · <b>{level.allowed.size}</b> words · <b>{level.grammar.length}</b> grammar points · {change}
    </div>
  );
}
