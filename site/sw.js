// Bump VERSION whenever you change any file here so installed copies pick up the update.
const VERSION = 'jptools-v6';
const FILES = ['./', 'index.html', 'wanikanify.html', 'data.json', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
// Third-party hosts whose files are safe to cache (libraries and fonts). Everything else,
// including the WaniKani API, always goes straight to the network and is never stored.
const CACHE_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const own = url.origin === self.location.origin;
  if (e.request.method !== 'GET' || !(own || CACHE_HOSTS.includes(url.hostname))) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: own }).then(hit => hit ||
    fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => own && e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())
  ));
});
