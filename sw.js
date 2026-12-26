const CACHE = 'ironlog-hd-v35';
const CORE = ['./', './index.html', './social.js?v=29', './exercises.js?v=17', './recommend.js?v=31?v=17', './dino-bg.js?v=18', './pro-follow.js?v=22', './profile.js?v=28', './today-parts.js?v=33', './session-mini.js?v=35', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Range requests (video seeking / iOS video): let the browser fetch from network directly
  if (req.headers.has('range')) return;
  const isMedia = /\.(mp4|jpg|jpeg|png|webp)$/i.test(url.pathname);
  if (isMedia) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req))));
    return;
  }
  // page / js / manifest: network-first (bypass HTTP cache), fall back to cache offline
  e.respondWith(fetch(req, { cache: 'no-store' }).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))));
});
