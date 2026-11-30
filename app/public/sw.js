// VERSION and FILES are filled in at build time (vite.config.js) from the hashed build output,
// so every deploy is a new version and installed copies update on their own.
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
// Third-party hosts whose files are safe to cache (fonts). Everything else, including AI API calls,
// always goes straight to the network and is never stored.
const CACHE_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Site files: network first (so updates show up right away), cache as offline fallback.
// Libraries and fonts: cache first (they never change at a pinned URL).
// Everything else, including AI API calls, is left alone and never stored.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const own = url.origin === self.location.origin;
  if (e.request.method !== 'GET' || !(own || CACHE_HOSTS.includes(url.hostname))) return;
  if (own && url.pathname.endsWith('/version.json')) return; // update check: always straight to the network
  const save = res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  };
  // Big files that never change (tokenizer + its 18 MB dictionary): cache first.
  if (own && /\/(dict|vendor)\//.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
    return;
  }
  if (own) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(save).catch(() =>
      caches.match(e.request, { ignoreSearch: true }).then(hit => hit ||
        (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(save)));
  }
});
