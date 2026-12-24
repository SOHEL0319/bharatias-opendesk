const CACHE_VERSION = 'bharatias-opendesk-v2-ivory';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_ASSET_CACHE = `${CACHE_VERSION}-assets`;
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/ias-opendesk-logo.png',
];

const BYPASSED_HOST_FRAGMENTS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebaseio.com',
  'googleapis.com',
  'accounts.google.com',
];

function shouldBypassRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (request.headers && request.headers.has('authorization')) return true;
  if (url.origin !== self.location.origin) return true;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__/')) return true;
  if (BYPASSED_HOST_FRAGMENTS.some((host) => url.hostname.includes(host))) return true;
  return false;
}

function isStaticAssetRequest(url) {
  return /\.(?:js|css|png|jpg|jpeg|webp|svg|ico|woff2?|json|webmanifest)$/i.test(
    url.pathname,
  ) || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/geojson/');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined)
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
            .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_ASSET_CACHE)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_BHARATIAS_CACHE') {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key)))),
    );
  }
});

self.addEventListener('fetch', (event) => {
  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }

  if (shouldBypassRequest(event.request, url)) {
    return;
  }

  // App shell navigations: network-first with cached index.html fallback when offline
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then((cached) => cached || caches.match('/')),
        ),
    );
    return;
  }

  // Same-origin static assets (JS/CSS/GeoJSON/icons): stale-while-revalidate
  if (isStaticAssetRequest(url)) {
    event.respondWith(
      caches.open(RUNTIME_ASSET_CACHE).then((cache) =>
        cache.match(event.request).then((cachedResponse) => {
          const networkPromise = fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
                cache.put(event.request, networkResponse.clone()).catch(() => {});
              }
              return networkResponse;
            })
            .catch(() => undefined);

          return cachedResponse || networkPromise.then((res) => res || Response.error());
        }),
      ),
    );
  }
});
