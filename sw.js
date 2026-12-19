/* solaris-viper — Offline-Capable PWA Service Worker */
const CACHE_NAME = 'solaris-viper-pwa-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './solaris_viper.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Network-first for HTML navigations so GitHub Pages updates arrive immediately when online,
  // with full offline fallback from cache when in airplane mode.
  if (
    req.mode === 'navigate' ||
    url.pathname.endsWith('/solaris_viper.html') ||
    url.pathname.endsWith('/index.html') ||
    url.pathname.endsWith('/')
  ) {
    const cacheKey = url.pathname.endsWith('/solaris_viper.html') ? './solaris_viper.html' : './index.html';
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(cacheKey, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(cacheKey)
            .then((m) => m || caches.match('./solaris_viper.html'))
            .then((m) => m || caches.match('./index.html'))
            .then((m) => m || caches.match('./'))
        )
    );
    return;
  }

  // Cache-first with background refresh for icons, manifest, and runtime static scripts
  event.respondWith(
    caches.match(req).then((cached) => {
      const netFetch = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || netFetch;
    })
  );
});
