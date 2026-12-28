/* 📇 Butiran & hubungi dalam admin.html SEBENAR, telefon 360px. Firebase & server tiruan; semua nama dan nombor adalah rekaan. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + (m || ''))); if (!x) bad++; };
  const s = http.createServer((q, r) => fs.readFile(path.join(R, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(q.url.split('?')[0])] || 'text/plain' }); r.end(b); })); await new Promise((r) => s.listen(0, r));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message));
  await p.route((u) => u.hostname !== 'localhost', (x) => x.abort());
  const adm = /admins=\[['"]([^'"]+)/.exec(fs.readFileSync(path.join(R, 'admin.html'), 'utf8')), cfg = /[\w.+-]+@gmail\.com/.exec(fs.readFileSync(path.join(R, 'database.rules.json'), 'utf8'))[0];
  await p.addInitScript((AE) => {
    const t = Date.now() - 5 * 864e5, DB = {
      orders: { satu1: { ref: 'RKB-UJI1', status: 'diterima', pay: 'cash', price: 9, km: 4, service: 'Barang', vehicle: 'Motor', createdAt: t, t: { diterima: t + 6e5 }, name: 'pelanggan ujian', customerUid: 'C1', riderUid: 'R1', riderName: 'rider ujian', pick: { addr: 'Tempat Ambil Ujian', lat: 5, lng: 102 }, drop: { addr: 'Tempat Hantar Ujian', lat: 5.1, lng: 102.1 }, notes: 'Hati-hati <b>x</b>' },
        dua22: { ref: 'KDI-UJI2', status: 'baru', pay: 'online', paymentStatus: 'paid', price: 5, km: 2, service: 'Kedai', vehicle: 'Motor', createdAt: Date.now(), name: 'pembeli ujian', customerUid: 'C2', pick: { addr: 'Kedai Ujian', lat: 5, lng: 102 }, drop: { addr: 'Rumah Ujian', lat: 5, lng: 102.1 }, marketplace: { vendorUid: 'V1' } } },
      orderContacts: { satu1: { phone: '010-000 0001', recv: 'penerima ujian', recvPhone: '0100000002' }, dua22: { phone: '0100000003' } },
      riders: { R1: { approved: true, name: 'rider ujian', phone: '0100000004', plate: 'uji 1', email: 'rider@contoh.my' } }, vendors: { V1: { approved: true, name: 'pemilik ujian', shop: 'kedai ujian', phone: '0100000005', email: 'kedai@contoh.my' } }, vshops: { V1: { name: 'kedai ujian' } },
      vorders: { V1: { dua22: { ref: 'KDI-UJI2', status: 'siap', pay: 'online', paymentStatus: 'paid', createdAt: Date.now(), name: 'pembeli ujian', phone: '0100000003', customerUid: 'C2', delivery: true, addr: 'Rumah Ujian', items: { i0: { n: 'Nasi', q: 2 } }, t: { diterima: Date.now() } } } } };
    window.__w = []; const get = (P) => P.split('/').filter(Boolean).reduce((a, k) => (a == null ? null : a[k] === undefined ? null : a[k]), DB), sn = (v) => ({ val: () => v, exists: () => v != null, forEach() {}, child: () => sn(null), numChildren: () => 0 });
    const ref = (P) => new Proxy(function () {}, { get: (o, k) => k === 'then' ? undefined : k === 'once' || k === 'get' ? () => Promise.resolve(sn(get(P))) : k === 'on' ? (e, f) => { if (e === 'value') setTimeout(() => f(sn(get(P))), 30); return f; } : k === 'child' ? (x) => ref(P + '/' + x) : /^(set|update|remove|push|transaction)$/.test(k) ? () => { window.__w.push(P + ':' + String(k)); return Promise.resolve(); } : k === 'off' ? () => {} : k === 'onDisconnect' ? () => ref(P) : () => ref(P), apply: () => ref(P) });
    const u = { uid: 'A', email: AE, emailVerified: true, getIdToken: () => Promise.resolve('x'), getIdTokenResult: () => Promise.resolve({ claims: {} }), providerData: [] }, db = () => ({ ref: (x) => ref(x || '') }); db.ServerValue = { TIMESTAMP: 1 };
    const au = () => ({ currentUser: u, onAuthStateChanged: (f) => { setTimeout(() => f(u), 50); return () => {}; }, onIdTokenChanged() {}, setPersistence: () => Promise.resolve(), getRedirectResult: () => Promise.resolve({}), signOut() {} }); au.Auth = { Persistence: { LOCAL: 1 } };
    const fn = (n) => (d) => Promise.resolve({ data: n === 'adminListCustomers' ? [{ uid: 'C1', name: 'nama akaun lain', phone: '0100000001', email: 'pelanggan@contoh.my', status: 'active' }] : n === 'penjaga' && d && d.op === 'gantung' ? { list: [{ id: 'satu1', ref: 'RKB-UJI1', status: 'diterima', at: t, rm: 9, pay: 'cash', rider: 'rider ujian', kunci: 9, halang: null }] } : {} });
    const a = { auth: au, database: db, functions: () => ({ httpsCallable: fn }), name: 'x', options: {} }; window.firebase = { apps: [a], initializeApp: () => a, app: () => a, auth: au, database: db, functions: () => a.functions() };
    let v; Object.defineProperty(window, 'MYRIDERKU_V81', { configurable: true, get: () => v, set: (x) => { v = x; if (x) { x.penjaga = (op, d) => { if (['tugas', 'status', 'padam'].includes(op)) { (window.__p = window.__p || []).push(Object.assign({ op }, d)); return window.__tolak ? Promise.reject({ code: 'functions/failed-precondition', message: window.__tolak }) : Promise.resolve({ data: { ok: true, pulang: op === 'status' ? 5 : 0 } }); } return fn('penjaga')(Object.assign({ op }, d)); }; x.adminListCustomers = () => fn('adminListCustomers')(); } } });
  }, cfg || (adm && adm[1]));
  await p.goto('http://localhost:' + s.address().port + '/admin.html?tab=order&f=aktif', { waitUntil: 'load' }).catch(() => {});
  await p.waitForSelector('#tgBox [data-bt] .ssO', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { for (const e of [...document.body.children]) if (e.id !== 'osBg' && getComputedStyle(e).position === 'fixed' && e.offsetHeight > 300) e.remove(); });
  const tx = (q) => p.evaluate((x) => (document.querySelector(x) || {}).innerText || '', q), K = await tx('#tgBox');
  ok('kad tergantung: Pelanggan, Penerima & Rider dengan nama huruf besar dan telefon', /PELANGGAN UJIAN/.test(K) && /PENERIMA UJIAN/.test(K) && /RIDER UJIAN/.test(K) && ['010-000 0001', '0100000002', '0100000004'].every((n) => K.includes(n)), K.slice(0, 300));
  ok('akaun: e-mel, status & ID; nama akaun berbeza ditunjukkan', /pelanggan@contoh\.my · Aktif/.test(K) && /rider@contoh\.my · Aktif/.test(K) && /ID akaun: C1/.test(K) && /NAMA AKAUN LAIN/.test(K));
  ok('kaedah & status bayaran diasingkan; nota selamat daripada HTML', /Kaedah bayaran\s+Tunai/.test(K) && /Status bayaran\s+Belum dikutip/.test(K) && K.includes('<b>x</b>'));
  await p.evaluate(() => scrollBy(0, tgBox.getBoundingClientRect().top - 60)); if (process.env.OUT) { await p.screenshot({ path: process.env.OUT + '/s1.png' }); await p.evaluate(() => scrollBy(0, 640)); await p.screenshot({ path: process.env.OUT + '/s2.png' }); }
  const wa = await p.evaluate(async () => { const L = []; window.open = () => null; document.addEventListener('click', (e) => e.preventDefault()); for (let i = 0; i < 2; i++) { const a = document.querySelector('#tgBox a[data-ss="r"]'); a.click(); L.push(decodeURIComponent(a.href)); } return L; });
  ok('WhatsApp Rider: nombor betul, ada nombor pesanan, ayat bergilir', wa.every((x) => x.includes('wa.me/60100000004') && x.includes('#RKB-UJI1')) && wa[0] !== wa[1], wa[0]);
  await p.evaluate(() => { document.querySelector('[data-f="semua"]').click(); document.querySelector('#list [data-ok="dua22"]').open = true; }); await p.waitForTimeout(400);
  const D = await tx('#list [data-ok="dua22"]');
  ok('pesanan kedai: kedai, pemilik, akaun, barang, belum ada Rider, sudah dibayar', /KEDAI UJIAN/.test(D) && /PEMILIK UJIAN/.test(D) && /kedai@contoh\.my · Aktif/.test(D) && /2× Nasi/.test(D) && /BELUM ADA RIDER/.test(D) && /Sudah dibayar/.test(D), D.slice(0, 600));
  if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/s3.png' });
  /* 🔒 Wang ikut status: tugas / status / padam melalui server, bukan tulisan terus */
  const M = await p.evaluate(async () => {
    const tidur = (n) => new Promise((r) => setTimeout(r, n)), T = [], K = '#list [data-ok="dua22"] '; window.prompt = () => 'uji batal'; window.confirm = () => true; window.__p = [];
    const pilih = async (a, v) => { const e = document.querySelector(K + '[data-a="' + a + '"]'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await tidur(150); T.push((document.querySelector('#toast,.toast') || {}).textContent || ''); };
    await pilih('assign', 'R1'); await pilih('status', 'batal'); document.querySelector(K + '[data-a="del"]').click(); await tidur(150);
    window.__tolak = 'Bayaran pelanggan belum disahkan.'; await pilih('status', 'selesai');
    return { p: window.__p, T, st: document.querySelector(K + '[data-a="status"]').value };
  });
  ok('tugas, status & padam dihantar ke server dengan ID pesanan', M.p.map((x) => x.op + ':' + x.orderId + ':' + (x.riderUid || x.ke || '')).join() === 'tugas:dua22:R1,status:dua22:batal,padam:dua22:,status:dua22:selesai' && M.p[1].sebab === 'uji batal', JSON.stringify(M));
  ok('jika ditolak: sebab dipaparkan & pilihan kembali kepada status sebenar', /belum disahkan/.test(M.T[2]) && M.st === 'baru' && /Perlu Dipulangkan/.test(M.T[1]), JSON.stringify(M));
  ok('tulisan butang jelas (bukan putih atas putih)', await p.evaluate(() => [...document.querySelectorAll('.ssB')].every((e) => { const c = getComputedStyle(e); return c.color !== c.backgroundColor; })));
  for (const [k, n] of [['v', 'KEDAI UJIAN'], ['c', null]]) { await p.evaluate((x) => document.querySelector('#list [data-ok="dua22"] [data-ssk="' + x + '"]').click(), k); await p.waitForTimeout(400); ok('butang Akaun membuka profil: ' + k, await p.evaluate((x) => { const d = [...document.body.children].filter((e) => e.style.zIndex === '99999').pop(); const t = d && d.innerText.toUpperCase(); if (d) d.remove(); return !!t && (!x || t.includes(x)); }, n)); }
  await p.evaluate(() => { osShut(); }); await p.waitForTimeout(300); await p.evaluate(() => { document.querySelector('#vLiveList details[data-sv]').open = true; }); await p.waitForTimeout(400);
  ok('pemantauan pesanan kedai: butiran dibuka & kekal', await p.evaluate(() => { renderVendorLive(); const d = document.querySelector('#vLiveList details[data-sv]'); return d.open && /0100000005/.test(d.innerText); }));
  ok('muat dalam 360px; sasaran sentuh ≥44px', await p.evaluate(() => document.documentElement.scrollWidth <= 361 && [...document.querySelectorAll('.ssB')].filter((e) => e.offsetWidth).every((e) => e.offsetHeight >= 44)));
  ok('baca sahaja: tiada tulisan ke orders/vorders/riders/vendors', !(await p.evaluate(() => window.__w)).some((x) => /^(orders|vorders|riders|vendors)/.test(x)));
  ok('tiada ralat JavaScript', !er.length, er.slice(0, 3).join(' | '));
  await b.close(); s.close(); process.exit(bad ? 1 : 0);
})();
