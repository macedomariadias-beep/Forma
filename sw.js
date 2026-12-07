// FORMA — service worker: guarda os arquivos do app para funcionar sem internet.
// Ao publicar uma nova versão, aumente o número em VERSION.
const VERSION = 'forma-v1.0.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'app.css',
  'app.js', 'db.js', 'ui.js', 'timer.js', 'stats.js', 'charts.js', 'splits.js', 'backup.js',
  'library.js', 'figures.js', 'anatomy.js', 'pose.js', 'illustrations.js',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Arquivos do app: primeiro o cache (rápido e offline); atualiza em segundo plano.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error());
    }),
  );
});
