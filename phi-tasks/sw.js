// Service worker: guarda la app en caché para que funcione sin conexión.
// Sube el número de versión cuando cambies archivos, para que el iPhone baje la nueva.
const CACHE = 'phi-v39';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'pfpanel.js', 'pfpanel.css', 'collab.js', 'news.js', 'config.js', 'vendor/supabase.js', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/logo.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k.startsWith('phi-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero, sin usar la caché HTTP del navegador (para recibir siempre la última versión);
// si no hay conexión, se usa la copia guardada.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === self.location.origin;
  e.respondWith(fetch(e.request, sameOrigin ? { cache: 'no-cache' } : undefined).then((r) => {
    if (sameOrigin && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Aviso del pomodoro enviado por el servidor (llega aunque el teléfono esté bloqueado)
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Deltask', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'pomodoro', renotify: true, vibrate: [200, 100, 200], data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const url = (e.notification.data && e.notification.data.url) || './';
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    if (c) { if (url !== './') c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
