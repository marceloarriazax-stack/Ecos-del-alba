// Ecos del Alba: guarda el juego para jugar sin internet.
// Las partidas viven en el almacenamiento del navegador (no en esta caché), así que actualizar o borrar la caché no las toca.
const CACHE = 'ecos-alba-100d78ccb0';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-192.png', './icons/maskable-512.png', './icons/apple-180.png', './icons/favicon-64.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ecos-alba-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const timeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('lento')), ms); p.then(r => { clearTimeout(t); ok(r); }, er => { clearTimeout(t); no(er); }); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === self.location.origin;
  if (same) {
    // primero la red (para recibir versiones nuevas), y si no hay internet o tarda, la copia guardada
    const key = req.mode === 'navigate' ? './index.html' : req;
    e.respondWith(timeout(fetch(req, { cache: 'no-cache' }), req.mode === 'navigate' ? 9000 : 6000).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(key, cp)); } return r; })
      .catch(() => caches.match(key, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    return;
  }
  // letras del juego y librería del cooperativo: copia guardada primero y se renueva por detrás
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || /peerjs/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => { const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; })));
  }
});
