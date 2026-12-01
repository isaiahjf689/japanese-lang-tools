import { ROUTES, hrefFor } from '../lib/useRoute.js';

export default function Nav({ route }) {
  return (
    <nav className="tn" aria-label="Tools">
      {ROUTES.map(([id, label]) => (
        // Tapping the tab you're on goes to its top level (Guide → contents); another tab resumes where you were.
        <a key={id} href={route === id ? `#${id}` : hrefFor(id)} aria-current={route === id ? 'page' : undefined}>{label}</a>
      ))}
    </nav>
  );
}
