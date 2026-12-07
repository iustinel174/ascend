// Ascend service worker: offline app shell. Paths are relative to the SW scope,
// so it works at a domain root and under a GitHub Pages subpath (/repo-name/).
const CACHE = 'ascend-v2';
const scope = self.registration.scope; // e.g. https://user.github.io/ascend/
const SHELL = ['', 'manifest.webmanifest', 'icon.svg', 'icons/apple-touch-icon.png'].map((p) => new URL(p, scope).href);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  if (req.mode === 'navigate') {
    // Network first so updates arrive; fall back to the cached shell offline.
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(scope, copy)); return res; }).catch(() => caches.match(scope)));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && (req.url.includes('/assets/') || req.url.includes('/icons/'))) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
