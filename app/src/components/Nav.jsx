import { ROUTES } from '../lib/useRoute.js';

export default function Nav({ route }) {
  return (
    <nav className="tn" aria-label="Tools">
      {ROUTES.map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined}>{label}</a>
      ))}
    </nav>
  );
}
