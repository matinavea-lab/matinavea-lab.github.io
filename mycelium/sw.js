// Service worker de Mycelium RP: guarda la app para que funcione en terreno sin señal.
// Sube el número de versión cuando cambies archivos.
const CACHE = 'myc-v5';
const FILES = ['./', 'index.html', 'style.css', 'core.js', 'app.js', 'pfpanel.js', 'pfpanel.css', 'news.js', 'config.js', 'vendor/supabase.js', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/logo.svg',
  'fonts/plex-400.woff2', 'fonts/plex-500.woff2', 'fonts/plex-600.woff2', 'fonts/plex-700.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('myc-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero para la app; las librerías de cdnjs (mapa, Excel, QR) se guardan para usarlas sin señal.
// Nunca se guardan respuestas del servidor de datos.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), same = u.origin === self.location.origin, lib = u.hostname === 'cdnjs.cloudflare.com';
  if (!same && !lib) return;
  if (lib) { e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }))); return; }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((h) => h || caches.match('index.html'))));
});
