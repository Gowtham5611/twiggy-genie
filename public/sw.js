// Minimal safe PWA Service Worker.
// SAFETY RULE: NEVER cache API routes, MCP, HTML pages, personal data, or safety results.
// ONLY static non-personal shell icons are cached.
const STATIC_CACHE = 'twiggy-static-v1';
const STATIC_ALLOWLIST = new Set(['/icon.svg', '/manifest.webmanifest']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(['/icon.svg'])).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache API, MCP, auth, HTML, or safety-checked routes.
  if (!STATIC_ALLOWLIST.has(url.pathname)) {
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      });
    }),
  );
});
