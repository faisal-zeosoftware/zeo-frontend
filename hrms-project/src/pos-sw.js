/* v1.94.0 ZEO POS – the service worker of the till (light offline, phase 1): the app's screens and files are kept in the cache so the till
   opens without the internet. Network first (a new version is always taken when online), the cache only when the network fails.
   The API is never cached here – the till keeps its own data in IndexedDB. */
const CACHE = 'zeo-pos-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/index.html']).catch(() => undefined))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zeo-pos-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.includes('/api/')) return;
  const nav = r.mode === 'navigate';
  e.respondWith(fetch(r).then(res => {
    if (res && res.ok && (nav || /\.(js|css|woff2?|svg|png|ico|json|webmanifest)$/.test(u.pathname))) {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(nav ? '/index.html' : r, copy));
    }
    return res;
  }).catch(() => caches.match(nav ? '/index.html' : r).then(m => m || (nav ? caches.match('/') : undefined)).then(m => m || Response.error())));
});
