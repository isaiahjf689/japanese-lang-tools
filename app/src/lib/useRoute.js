// Hash routing: #reader (default), #chat, #settings. Hash URLs work on GitHub Pages with no server config.
// Each tab keeps its own scroll position.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export const ROUTES = [['reader', 'Reader'], ['chat', 'Chat'], ['settings', 'Settings']];
const IDS = ROUTES.map(([id]) => id);

export const routeFromHash = (hash) => {
  const id = String(hash || '').replace(/^#\/?/, '');
  return IDS.includes(id) ? id : 'reader';
};

export function useRoute() {
  const [route, setRoute] = useState(() => routeFromHash(location.hash));
  const current = useRef(route), scroll = useRef({});
  useEffect(() => {
    const onHash = () => {
      scroll.current[current.current] = window.scrollY; // remember where we were on the tab we're leaving
      current.current = routeFromHash(location.hash);
      setRoute(current.current);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useLayoutEffect(() => { window.scrollTo(0, scroll.current[route] || 0); }, [route]);
  return route;
}
