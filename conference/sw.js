// Conference: guarda la lista y el programa de cada evento para usarlos sin señal,
// y muestra los avisos antes de cada charla de tu agenda.
const CACHE = 'conference-v12';
const EV = 'cgch-2026/';
const FILES = ['./', 'index.html', 'manifest.json', 'icons/logo.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'welcome.js',
  'fonts/raleway-400.woff2', 'fonts/raleway-500.woff2', 'fonts/raleway-600.woff2', 'fonts/raleway-700.woff2',
  ...['', 'index.html', 'style.css', 'app.js', 'news.js', 'data.js', 'map.js', 'route.js'].map((f) => EV + f),
  ...['p8', 'p9', 'p10', 'p11', 'p12', 'p13', 'p124', 'p125', 'p126', 'p127', 'p128', 'p132', 'p133', 'p134', 'p135', 'p136'].map((f) => `${EV}img/${f}.webp`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('conference-') && k !== CACHE) || k.startsWith('cgch-')).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // imágenes satelitales: se guardan al verlas para usarlas sin señal
  if (e.request.method === 'GET' && u.hostname === 'server.arcgisonline.com') {
    e.respondWith(caches.open('conf-tiles').then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const fallback = u.pathname.includes('/' + EV) ? EV + 'index.html' : 'index.html';
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match(fallback))));
});

// Aviso antes de una charla de tu agenda (llega aunque la app esté cerrada)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  const id = (d.tag || '').startsWith('cgch-') && d.tag !== 'cgch-test' ? d.tag.slice(5) : '';
  e.waitUntil(self.registration.showNotification(d.title || 'Conference', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'conference', renotify: true, vibrate: [200, 100, 200], data: { url: EV + (id ? '?abrir=' + id : '') } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || EV, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { if (c.url.includes('/' + EV)) { c.postMessage({ open: url }); return c.focus(); } return c.focus().then(() => c.navigate(url)); }
    return self.clients.openWindow(url);
  }));
});
