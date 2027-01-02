/* Ujian service worker: notis kaya (gambar pengirim, gambar besar, 2 butang) & klik butang. sw.js SEBENAR dijalankan dengan 'self' tiruan. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = {}, shown = [], opened = []; let clientsList = [];
const self = { location: 'https://x/c/sw.js', addEventListener: (t, f) => { L[t] = f; }, registration: { showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); } }, clients: { claim: () => {} }, skipWaiting: () => {} };
const ctx = { self, caches: { open: async () => ({ addAll: async () => {} }), keys: async () => [] }, clients: { matchAll: async () => clientsList, openWindow: async (u) => { opened.push(u); } }, location: { origin: 'https://x' }, fetch: () => {}, URL, console };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../sw.js'), 'utf8'), ctx);
const res = [], ok = (c, m) => res.push((c ? 'PASS ' : 'FAIL ') + m);
const ev = (o) => { let p; o.waitUntil = (x) => { p = x; }; return [o, () => p]; };
(async () => {
  let [e, w] = ev({ data: { json: () => ({ data: { title: 'Kedai Ali · Pesanan siap', body: 'Pesanan anda sudah siap.', url: 'https://x/customer-shop.html?v=V&o=O', tag: 't', who: 'https://res.cloudinary.com/d/kedai.jpg', img: 'https://res.cloudinary.com/d/produk.jpg', acts: JSON.stringify([{ a: 'a0', t: '📍 Lihat pesanan', u: 'https://x/customer-shop.html?v=V&o=O' }, { a: 'a1', t: 'Bantuan', u: 'https://x/akaun.html' }]) } }) } });
  L.push(e); await w();
  const [t, o] = shown[0] || [];
  ok(t === 'Kedai Ali · Pesanan siap' && o.icon === 'https://res.cloudinary.com/d/kedai.jpg' && o.badge === 'icon-192.png', 'Gambar kedai di kiri (icon), lencana kekal logo MYRIDERKU');
  ok(o.image === 'https://res.cloudinary.com/d/produk.jpg', 'Gambar besar');
  ok(o.actions.length === 2 && o.actions[0].title === '📍 Lihat pesanan', '2 butang');
  shown.length = 0; [e, w] = ev({ data: { json: () => ({ data: { title: 'Biasa', body: 'x', url: 'https://x/rider.html' } }) } }); L.push(e); await w();
  ok(shown[0][1].icon === 'icon-192.png' && !shown[0][1].image && !shown[0][1].actions, 'Notis lama (tanpa medan baharu) kekal seperti dahulu');
  shown.length = 0; [e, w] = ev({ data: { json: () => ({ data: { title: 'X', acts: '{rosak' } }) } }); L.push(e); await w();
  ok(shown.length === 1, 'Data butang rosak tidak menghalang notis');
  const note = { data: o.data, close: () => {} };
  [e, w] = ev({ notification: note, action: 'a1' }); L.notificationclick(e); await w();
  ok(opened[0] === 'https://x/akaun.html', 'Tekan butang kedua → buka halamannya ' + opened[0]);
  [e, w] = ev({ notification: note, action: '' }); L.notificationclick(e); await w();
  ok(opened[1] === 'https://x/customer-shop.html?v=V&o=O', 'Tekan notis → buka pautan utama');
  let nav = null; clientsList = [{ url: 'https://x/customer-shop.html', focus: function () { return this; }, navigate: async (u) => { nav = u; return null; } }];
  [e, w] = ev({ notification: note, action: 'a0' }); L.notificationclick(e); await w();
  ok(nav === 'https://x/customer-shop.html?v=V&o=O', 'App sudah terbuka → butang bawa ke pesanan itu');
  clientsList = []; opened.length = 0;
  for (const u of ['https://riderkb-fe7e1.web.app/rider.html?a=1', 'https://myriderku.com/', 'https://myriderku.com.jahat.my/x']) { [e, w] = ev({ notification: { data: { url: u }, close: () => {} }, action: '' }); L.notificationclick(e); await w(); }
  ok(opened[0] === 'https://x/rider.html?a=1' && opened[1] === 'https://x/', 'Notis dibuka di alamat app yang dipasang (kekal log masuk)');
  ok(opened[2] === 'https://myriderku.com.jahat.my/x', 'Alamat lain tidak disamakan dengan alamat rasmi');
  res.forEach((r) => console.log(r)); const f = res.filter((r) => r.startsWith('FAIL')).length; console.log(`\nJUMLAH NOTIS KAYA SW: ${res.length - f}/${res.length} PASS`); process.exit(f ? 1 : 0);
})();
