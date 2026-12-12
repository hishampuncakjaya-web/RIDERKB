/* MYRIDERKU Customer App — Service Worker (skop /customer-app/ SAHAJA; tidak menyentuh sw.js LIVE di root).
   Prinsip: rangkaian dahulu untuk fail app (sentiasa versi terkini), cache hanya sebagai sandaran luar talian.
   TIDAK sekali-kali cache Firebase, Functions, OSRM, Nominatim, Open-Meteo atau jubin peta (data langsung).
   Push/FCM belum diaktifkan (menunggu D11 — kunci VAPID). */
const CACHE = 'myr-customer-v1';
const SHELL = ['./', './index.html', './app.js?v=2', './i18n.js?v=2', './app.css?v=2', './manifest.webmanifest', '../firebase-config.js', '../icon-customer-192.png', '../icon-customer-512.png'];
const CDN = ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)).concat(CDN.map(u => c.add(new Request(u, { mode: 'cors', credentials: 'omit' })))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('myr-customer-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  const ownFile = url.origin === location.origin && (url.pathname.startsWith(scope.pathname) || url.pathname === new URL('../firebase-config.js', scope).pathname || /\/icon-customer-|\/apple-touch-icon-customer/.test(url.pathname));
  if (req.mode === 'navigate' || ownFile) {
    e.respondWith(fetch(req).then(r => { if (r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(h => h || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
    return;
  }
  if (url.origin === 'https://unpkg.com' && url.pathname.startsWith('/leaflet@1.9.4/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
  }
  // Lain-lain (Firebase, API peta/cuaca): terus ke rangkaian, tiada cache.
});
