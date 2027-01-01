const CACHE = 'myriderku-v96-580';
/* Pasang RINGAN: hanya halaman utama app ini. Dahulu 107 fail (≈2 MB, termasuk Admin & Rider) dimuat turun ke setiap telefon pada setiap versi baharu.
   Fail lain disimpan apabila benar-benar digunakan. */
const UTAMA = ({ r: './rider.html', v: './vendor.html', a: './admin.html' })[new URL('./', self.location).pathname.split('/').filter(Boolean).pop()] || './customer.html';
const SHELL = [UTAMA, './icon-192.png'];
const HALAMAN = /(\.html|\/)$/i, GAMBAR = /\.(png|jpe?g|webp|svg|webmanifest)$/i;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), buka = await clients.matchAll({ type: 'window', includeUncontrolled: true }).catch(() => []);
    const kini = buka.map(w => new URL(w.url)).filter(u => u.origin === location.origin && u.href.startsWith(self.registration.scope)).map(u => u.origin + u.pathname);   // halaman yang sedang dibuka
    await Promise.allSettled([...new Set(SHELL.map(u => new URL(u, self.location).href).concat(kini))].map(u => c.add(u)));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    /* Bawa halaman & gambar dari versi lama (tanpa muat turun) supaya app tidak kosong/lambat sejurus selepas kemas kini. Halaman tetap rangkaian dahulu. */
    const c = await caches.open(CACHE), lama = (await caches.keys()).filter(k => k !== CACHE && k !== STATIK && /^myriderku-/.test(k));
    for (const k of lama) {
      try { const o = await caches.open(k); for (const q of await o.keys()) { const u = new URL(q.url); if (u.origin === location.origin && !u.search && (HALAMAN.test(u.pathname) || GAMBAR.test(u.pathname)) && !(await c.match(q))) { const r = await o.match(q); if (r) await c.put(q, r); } } } catch (_) {}
    }
    await Promise.all((await caches.keys()).filter(k => k !== CACHE && k !== STATIK).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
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
const SINI = u => String(u).replace(/^https:\/\/((www\.)?myriderku\.com|riderkb-fe7e1\.(web\.app|firebaseapp\.com))(?=\/|$)/, location.origin);   // notis dibuka di alamat app yang dipasang (log masuk kekal)
self.addEventListener('notificationclick', e => {
  const nd = e.notification.data || {}, act = e.action && (nd.acts || []).find(x => x.a === e.action);
  const url = SINI((act && act.u) || nd.url || 'rider.html');   // butang: buka halaman berkaitan (tindakan sebenar tetap disahkan dalam app)
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const page = url.split('?')[0].split('/').pop();
    for (const c of cs) { if (page && c.url.indexOf(page) >= 0 && 'focus' in c) return (act && c.url !== url && 'navigate' in c ? c.navigate(url).then(w => (w || c).focus()) : c.focus()); }
    return clients.openWindow(url);
  }));
});
/* 🚀 Strategi pantas (Dis 2026) — sebelum ini SEMUA fail menunggu rangkaian tanpa had masa, jadi di internet perlahan
   atau sejurus selepas deploy (cache dikosongkan) app kelihatan HANG. Kini:
   • fail bertanda versi (?v=…): terus dari cache (STATIK — kekal merentas deploy), kemas kini di latar;
   • halaman: rangkaian dahulu tetapi maksimum 2.5 s, kemudian guna salinan cache;
   • fail lain: salinan cache serta-merta, versi baharu dimuat di latar untuk lawatan seterusnya. */
const STATIK = 'myriderku-statik-1';
const TO = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); no(e); }); });
const simpan = (cn, req, r) => { if (!r || !r.ok || r.type === 'opaque') return; const cp = r.clone(); caches.open(cn).then(c => c.put(req, cp)).catch(() => {}); };
const buangVersiLama = (req) => caches.open(STATIK).then(c => c.keys().then(ks => { const u = new URL(req.url); ks.forEach(k => { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) c.delete(k); }); })).catch(() => {});
const rangkaianDulu = (req, cn, fb) => {
  const net = fetch(req).then(r => { simpan(cn, req, r); return r; });
  return TO(net, 2500).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' })
    .then(h => h || net.catch(() => (fb ? caches.match(fb) : undefined)))   // tiada salinan: terus tunggu rangkaian; luar talian: halaman utama
    .then(r => r || Response.error()));
};
/* Fail ?v= yang sudah tersimpan disemak SEKALI bagi setiap versi app (dahulu setiap kali app dibuka, ≈70 permintaan). */
const semakSekali = async (req, ambil) => {
  try { const c = await caches.open(CACHE), k = new URL('./__semak__?u=' + encodeURIComponent(req.url), self.location).href;
    if (await c.match(k)) return;
    const r = await ambil(); if (r && r.ok) await c.put(k, new Response('1')); } catch (_) {}
};
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') { e.respondWith(rangkaianDulu(req, CACHE, UTAMA)); return; }
  if (url.origin === location.origin) {
    if (/[?&]v=/.test(url.search) && /\.(js|css|png|svg|webp|jpg|woff2?)$/i.test(url.pathname)) {
      e.respondWith(caches.match(req).then(hit => {
        const ambil = () => fetch(req).then(r => { if (r.ok) { simpan(STATIK, req, r); buangVersiLama(req); } return r; });
        if (hit) { e.waitUntil(semakSekali(req, ambil)); return hit; }
        const net = ambil();
        return net.catch(() => caches.match(req, { ignoreSearch: true }));
      }));
      return;
    }
    // fail tanpa versi (cth. firebase-config.js): salinan cache serta-merta + kemas kini di latar; kali pertama: rangkaian
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { simpan(CACHE, req, r); return r; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => Response.error());
    }));
    return;
  }
  // Leaflet CDN: cache dahulu (kekal merentas deploy)
  if (url.hostname === 'cdnjs.cloudflare.com') {
    if (!/\/\d+\.\d+/.test(url.pathname)) return;   // hanya fail bernombor versi (tidak berubah)
    e.respondWith(caches.match(url.href).then(hit => hit || fetch(url.href, { mode: 'cors', credentials: 'omit' })
      .then(r => { simpan(STATIK, url.href, r); return r; }).catch(() => fetch(req))));
  }
  // peta, laluan, alamat, cuaca: terus ke rangkaian (data langsung)
});
