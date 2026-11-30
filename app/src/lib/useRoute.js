// Hash routing: #reader (default), #chat, #settings. Hash URLs work on GitHub Pages with no server config.
import { useEffect, useState } from 'react';

export const ROUTES = [['reader', 'Reader'], ['chat', 'Chat'], ['settings', 'Settings']];
const IDS = ROUTES.map(([id]) => id);

export const routeFromHash = (hash) => {
  const id = String(hash || '').replace(/^#\/?/, '');
  return IDS.includes(id) ? id : 'reader';
};

export function useRoute() {
  const [route, setRoute] = useState(() => routeFromHash(location.hash));
  useEffect(() => {
    const onHash = () => { setRoute(routeFromHash(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
