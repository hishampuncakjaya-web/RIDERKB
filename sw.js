const CACHE = 'myriderku-v96-176';
const SHELL = ['./', './customer.html', './customer-track.html', './manifest-rider.webmanifest', './rider.html', './admin.html', './admin-pro.html', './admin-pro-radar.js?v=2', './vendor.html', './manifest-vendor.webmanifest', './app.css?v=mg-mg2', './theme.css?v=mg-mg2', './myriderku-brand.css?v=mg-mg2', './myriderku-ui.css?v=mg', './myriderku-ceria.css?v=mg', './myriderku-v37.css?v=38-mg', './myriderku-v38-design.css?v=39-mg', './myriderku-v41-fixes.css?v=41-mg','./myriderku-v43-complete.css?v=44-mg', './myriderku-v52-fixes.css?v=52-mg', './myriderku-v66-premium-ui.css?v=66-mg', './theme.js?v=mg', './common.js?v=109-mg', './customer-shop.html', './firebase-config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest-admin.webmanifest', './icon-customer-v5-192.png', './icon-customer-v5-512.png', './icon-rider-v5-192.png', './icon-rider-v5-512.png', './icon-vendor-v5-192.png', './icon-vendor-v5-512.png', './icon-admin-v5-192.png', './icon-admin-v5-512.png', './apple-touch-icon-customer-v5.png', './apple-touch-icon-rider-v5.png', './apple-touch-icon-vendor-v5.png', './apple-touch-icon-admin-v5.png', './icon-customer-v5-maskable-512.png', './icon-rider-v5-maskable-512.png', './icon-vendor-v5-maskable-512.png', './icon-admin-v5-maskable-512.png', './v81-callables.js?v=146', './k1-pay.js?v=6', './myriderku-pro.js?v=23-ui', './mrk-hidup.js?v=9', './mrk-copy.js?v=1', './myriderku-mascot.svg', './mrk-icons.js?v=1', './mrk-install.js?v=4', './myriderku-chat.js?v=93', './pembimbing.html', './komuniti.html', './health-check.js?v=80', './myriderku-standard.js?v=1', './myriderku-v88-callable-fix.css?v=87', './repair.html', './myriderku-admin-radar-v65.css?v=65-mg', './myriderku-v75-role-redesign.css?v=75-mg2', './myriderku-v93-brand.css?v=1', './vendor-2026.css?v=3-mg2', './rider-2026.css?v=1-mg2', './favicon.svg', './myriderku-brand-2027.css?v=1', './myriderku-ui-2028.css?v=20', './myriderku-admin-2027.css?v=1', './myriderku-console-2027.css?v=1', './myriderku-mark-tile.png', './myriderku-logo.png', './myriderku-logo-w.png', './rider-os.js?v=11', './rider-os.css?v=7', './rider-os-gate.jpg', './rider-os-helm.png', './mrk-loc.js?v=1', './mrk-grow.js?v=5', './mrk-hebahan.js?v=3', './mrk-sokongan.js?v=4', './mrk-tuntutan.js?v=4', './mrk-kedaipro.js?v=2','./mrk-alert.js?v=5', './mrk-sound.js?v=3', './kedai-dicari.html', './customer-home.js?v=1-mg', './akaun.html', './pasar.html', './wrapped.html', './menu-harian.html', './peta-rider.html', './wrapped-app.js?v=1', './mrk-wrapped.js?v=1', './pasar.js?v=2', './akaun.js?v=6', './akaun-auth.js?v=3-mg', './qrcode.js?v=1', './promo-kedai.js?v=4', './kongsi-jejak.js?v=3', './wallet-history.js?v=5', './home-c.jpg', './home-v.jpg', './home-r.jpg'];
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.concat(CDN).map(u => c.add(u)))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = { data: { body: e.data ? e.data.text() : '' } }; }
  const d = Object.assign({}, p.notification || {}, p.data || {});
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.some(c => c.visibilityState === 'visible' && c.focused)) return;   // app sedang dibuka: app sendiri sudah tunjuk notis
    let acts = []; try { acts = JSON.parse(d.acts || '[]').slice(0, 2); } catch (_) {}
    const opt = { body: d.body || '', tag: d.tag || 'rkb', renotify: true, requireInteraction: true, silent: false, vibrate: [300, 120, 300], icon: d.who || d.icon || 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './', acts } };
    if (d.img) opt.image = d.img;                                        // gambar besar (Android: dipapar bila notis dibuka)
    if (acts.length) opt.actions = acts.map(x => ({ action: x.a, title: x.t }));   // hingga 2 butang
    return self.registration.showNotification(d.title || 'MYRIDERKU', opt);
  }));
});
self.addEventListener('notificationclick', e => {
  const nd = e.notification.data || {}, act = e.action && (nd.acts || []).find(x => x.a === e.action);
  const url = (act && act.u) || nd.url || 'rider.html';   // butang: buka halaman berkaitan (tindakan sebenar tetap disahkan dalam app)
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const page = url.split('?')[0].split('/').pop();
    for (const c of cs) { if (page && c.url.indexOf(page) >= 0 && 'focus' in c) return (act && c.url !== url && 'navigate' in c ? c.navigate(url).then(w => (w || c).focus()) : c.focus()); }
    return clients.openWindow(url);
  }));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // halaman: rangkaian dahulu, cache jika luar talian
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req, {ignoreSearch:true}).then(h => h || caches.match('./customer.html'))));
    return;
  }
  // fail app sendiri: rangkaian dahulu (sentiasa versi terkini), cache jika luar talian
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req)));
    return;
  }
  // Leaflet CDN: cache dahulu, kemas kini di latar
  if (url.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
  // peta, laluan, alamat, cuaca: terus ke rangkaian (data langsung)
});
