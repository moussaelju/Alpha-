const CACHE_NAME = 'alpha-qudrat-v1';
const OFFLINE_URL = '/offline.html';

// Minimal, hand-rolled service worker (no next-pwa dependency, to
// avoid touching next.config.js build behavior this late) — caches
// the app shell + offline fallback page, and serves cached responses
// when the network is unavailable. Not a full background-sync queue;
// see docs/08-CHANGELOG.md Phase 7 entry for the documented scope.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll([OFFLINE_URL, '/manifest.json'])).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Only cache successful, same-origin navigations for the
        // offline fallback path — not API/Supabase calls, which
        // should never be served stale.
        if (response.ok && event.request.mode === 'navigate') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match(OFFLINE_URL);
        }
        return caches.match(event.request);
      })
  );
});
