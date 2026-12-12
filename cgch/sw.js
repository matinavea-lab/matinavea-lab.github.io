// Guarda la app y el programa para usarla sin señal en el campus.
const CACHE = 'cgch-v5';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'news.js', 'data.js', 'manifest.json', 'icons/logo.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'fonts/plex-400.woff2', 'fonts/plex-500.woff2', 'fonts/plex-600.woff2', 'fonts/plex-700.woff2',
  'img/p8.webp', 'img/p9.webp', 'img/p10.webp', 'img/p11.webp', 'img/p12.webp', 'img/p13.webp', 'img/p124.webp', 'img/p125.webp', 'img/p126.webp', 'img/p127.webp', 'img/p128.webp', 'img/p132.webp', 'img/p133.webp', 'img/p134.webp', 'img/p135.webp', 'img/p136.webp'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cgch-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match('index.html'))));
});
