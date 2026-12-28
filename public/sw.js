/* Daily Path offline shell service worker */
const CACHE_NAME = '__DAILY_PATH_CACHE_NAME__';
const PRECACHE_URLS = (() => {
  const raw = '__DAILY_PATH_PRECACHE_URLS__';
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['./', './index.html'];
  } catch {
    return ['./', './index.html', './manifest.webmanifest', './icon.svg'];
  }
})();

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('daily-path-shell-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache or intercept cross-origin requests. External links stay optional and user-initiated.
  if (url.origin !== self.location.origin) return;

  // Navigation requests fall back to cached index.html when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html').then((cached) => cached || Response.error())),
    );
    return;
  }

  // Same-origin static assets: cache-first with background refresh fallback.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then((fallback) => fallback || Response.error()));
    }),
  );
});
