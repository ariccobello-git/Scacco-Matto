// Funzionamento offline: il gioco e il motore restano disponibili senza rete.
const CACHE = 'sm-v1.3.0';
const CORE = ['./', 'index.html', 'privacy.html', 'css/app.css', 'js/app.js', 'js/board.js', 'js/engine.js', 'js/coach.js', 'js/api.js', 'js/daily.js', 'js/legends.data.js', 'js/i18n.js', 'js/privacy-i18n.js',
  'vendor/chess.js', 'engine/stockfish.js', 'engine/stockfish.wasm', 'fonts/instrument-sans.woff2', 'icons/icon.svg',
  ...['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'].map((p) => `pieces/${p}.svg`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // le API non passano mai dalla cache
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
