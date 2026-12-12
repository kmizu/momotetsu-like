/* global ASSETS, VERSION */
const prefix = 'rail-stars:' + self.registration.scope + ':';
const cacheId = prefix + VERSION;
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(cacheId)
      .then((cache) =>
        cache.addAll(
          ASSETS.map((path) => new Request(new URL(path, self.registration.scope), { cache: 'reload' })),
        ),
      ),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith(prefix) && k !== cacheId) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const key = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : req;
  e.respondWith(
    caches
      .open(cacheId)
      .then((cache) => cache.match(key))
      .then((hit) => hit || fetch(req)),
  );
});
