// Guarda la app y el programa para usarla sin señal en el campus.
const CACHE = 'cgch-v10';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'news.js', 'data.js', 'map.js', 'route.js', 'manifest.json', 'icons/logo.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'fonts/raleway-400.woff2', 'fonts/raleway-500.woff2', 'fonts/raleway-600.woff2', 'fonts/raleway-700.woff2',
  'img/p8.webp', 'img/p9.webp', 'img/p10.webp', 'img/p11.webp', 'img/p12.webp', 'img/p13.webp', 'img/p124.webp', 'img/p125.webp', 'img/p126.webp', 'img/p127.webp', 'img/p128.webp', 'img/p132.webp', 'img/p133.webp', 'img/p134.webp', 'img/p135.webp', 'img/p136.webp'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cgch-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match('index.html'))));
});

// Aviso antes de una charla de tu agenda (llega aunque la app esté cerrada)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  const id = (d.tag || '').startsWith('cgch-') ? d.tag.slice(5) : '';
  e.waitUntil(self.registration.showNotification(d.title || 'CGCh 2026', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'cgch', renotify: true, vibrate: [200, 100, 200], data: { url: id ? './?abrir=' + id : './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
