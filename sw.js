/* Bildirim Geçmişi v0.4.0 — Kontrollü waiting + SKIP_WAITING + Modüler Çevrimdışı Önbellek */
const CACHE_NAME = 'bildirim-gecmisi-v6';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/config.js',
  './js/utils.js',
  './js/parser.js',
  './js/crypto.js',
  './js/db.js',
  './js/demo.js',
  './js/sw-client.js',
  './js/ui.js',
  './js/main.js',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  // Not: Yeni sürüm kullanıcı "Yenile" diyene kadar waiting durumunda bekler
  // (registerServiceWorker + SKIP_WAITING akışı gerçekten devreye girer)
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // version.json her zaman ağdan kontrol edilsin (önbelleğe alınmasın)
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      }).catch(() => cached || caches.match('./index.html'));

      return cached || fetchPromise;
    })
  );
});
