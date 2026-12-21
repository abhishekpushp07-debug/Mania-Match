const CACHE_PREFIX = 'mania-match-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v12-bollypop-1`;
const APP_FILES = new Set([
  '/',
  '/styles.css', '/showtime.css', '/fredoka.woff2',
  '/dew.css',
  '/match.css',
  '/journey.css',
  '/journey.mjs',
  '/petal.svg',
  '/app.mjs',
  '/match.mjs',
  '/round-clock.mjs', '/daily.mjs',
  '/match-engine.mjs',
  "/burst.mjs", "/sound.mjs", "/drag.mjs", "/round-replay.mjs", "/colour-v1.mjs", "/colour-v2.mjs", "/current.mjs",
  '/match-bank.mjs',
  '/submit.mjs',
  '/pwa.mjs',
  '/splash.webp', '/banner.webp', '/deals.mjs', '/tickets.mjs', '/arena.mjs', '/arena.css',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([...APP_FILES]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (request.method === 'GET' && url.origin === self.location.origin && APP_FILES.has(path)) {
    event.respondWith(networkFirst(request, path));
  }
});

async function networkFirst(request, path) {
  const response = await fetch(request).catch(() => undefined);
  if (response?.ok) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(path, response.clone());
    } catch {
      // The online response still works when browser storage is unavailable.
    }
  }
  if (response && response.status < 500) return response;
  const cache = await caches.open(CACHE_NAME);
  return await cache.match(path) ?? response ?? Response.error();
}
