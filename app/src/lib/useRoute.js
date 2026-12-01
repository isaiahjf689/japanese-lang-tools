// Hash routing: #reader (default), #guide (and #guide/3.2 for a lesson), #chat, #settings.
// Hash URLs work on GitHub Pages with no server config.
// Each tab keeps its own scroll position.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export const ROUTES = [['reader', 'Reader'], ['guide', 'Guide'], ['chat', 'Chat'], ['settings', 'Settings']];
const IDS = ROUTES.map(([id]) => id);

export const routeFromHash = (hash) => {
  const id = String(hash || '').replace(/^#\/?/, '').split('/')[0];
  return IDS.includes(id) ? id : 'reader';
};

/** Last full hash seen for each tab (#guide/3.2), so the nav returns you to where you were. */
const lastHash = {};
export const hrefFor = (id) => lastHash[id] || `#${id}`;

export function useRoute() {
  const [route, setRoute] = useState(() => routeFromHash(location.hash));
  const current = useRef(route), scroll = useRef({});
  useEffect(() => {
    if (location.hash) lastHash[routeFromHash(location.hash)] = location.hash;
    const onHash = () => {
      scroll.current[current.current] = window.scrollY; // remember where we were on the tab we're leaving
      current.current = routeFromHash(location.hash);
      lastHash[current.current] = location.hash || `#${current.current}`;
      setRoute(current.current);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useLayoutEffect(() => { window.scrollTo(0, scroll.current[route] || 0); }, [route]);
  return route;
}

/** The part of the hash after the route: '#guide/3.2' → '3.2'. */
export const hashParam = (hash) => String(hash || '').replace(/^#\/?/, '').split('/').slice(1).join('/') || null;

export function useHashParam() {
  const [param, setParam] = useState(() => hashParam(location.hash));
  useEffect(() => {
    const on = () => setParam(hashParam(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return param;
}
