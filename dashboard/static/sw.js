const CACHE_NAME = 'arr-dashboard-v25';
const PRECACHE_ASSETS = [
  '/static/offline.html',
  '/manifest.webmanifest',
  '/manifest.webmanifest?v=4',
  '/static/favicon.png',
  '/static/favicon.png?v=3',
  '/static/icons/icon-192x192.png',
  '/static/icons/icon-192x192.png?v=3',
  '/static/icons/icon-512x512.png',
  '/static/icons/icon-512x512.png?v=3',
  '/static/icons/icon-maskable-192x192.png',
  '/static/icons/icon-maskable-192x192.png?v=3',
  '/static/icons/icon-maskable-512x512.png',
  '/static/icons/icon-maskable-512x512.png?v=3',
  '/static/icons/apple-touch-icon.png',
  '/static/icons/apple-touch-icon.png?v=3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            fetch(url, { credentials: 'same-origin' })
              .then((res) => {
                if (res.ok) return cache.put(url, res);
              })
              .catch(() => {})
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith('arr-dashboard-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API and auth traffic is always live.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/login' ||
    url.pathname === '/logout'
  ) {
    return;
  }

  // App shell / navigation: network-first, offline page as the fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => response)
        .catch(async () => {
          const offlinePage = await caches.match('/static/offline.html');
          if (offlinePage) return offlinePage;
          return new Response('Offline', {
            status: 503,
            headers: { 'Content-Type': 'text/plain' },
          });
        })
    );
    return;
  }

  // Hashed assets and static files: cache-first with background fill.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/static/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
      })
    );
  }
});
