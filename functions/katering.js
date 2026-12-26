/* MYRIDERKU — 🍱 Tempahan Pukal & Katering Majlis (kos sifar). Suis Admin: tempahanPukal (lalai MATI).
   Aliran (harga, markup, upah, komisen & settlement TIDAK berubah — pesanan akhir melalui createMarketplaceOrder biasa):
     1. Kedai hidupkan vshops/{v}/pukal = { on, min (pax minimum), notice (jam notis) }.
     2. Pelanggan (akaun sebenar) hantar PERMINTAAN: tarikh/masa, bilangan pax, jenis majlis, item & kuantiti → pukal/{id} status 'minta'.
        Tiada bayaran lagi. Anggaran harga = harga biasa pelanggan (pelayan).
     3. Kedai Terima / Tolak (dengan nota). Push kepada pelanggan.
     4. Pelanggan "Teruskan & bayar": checkout biasa dengan item yang SAMA → createMarketplaceOrder({pukal:{id}}).
        WAJIB bayar dahulu (online; bukan Tunai) — kedai masak banyak, elak pesanan hilang. Pesanan menjadi pra-pesanan
        (sched) yang sudah disahkan kedai: butang Terima dibuka 60 minit sebelum slot (sedia ada), stok biasa tidak ditolak.
        Pelanggan tidak boleh batal dalam tempoh 24 jam sebelum majlis.
   Indeks pelayan sahaja: pukalV/{v}/{id}, pukalC/{uid}/{id}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const MYT = 8 * 3600e3, DAY = 864e5, H = 3600e3, STEP = 15 * 60e3, MAX_DAYS = 30, OPEN = 7 * 60, CLOSE = 22 * 60 + 30;
const LOCK_MS = 24 * H, PAY_BY_MS = 2 * H, MAX_OPEN = 3, MAX_PAX = 1000, MAX_Q = 1000, MAX_RIDERS = 5;
const EV = { kenduri: 'Kenduri / Walimah', mesyuarat: 'Mesyuarat / Pejabat', tahlil: 'Tahlil / Doa Selamat', berbuka: 'Berbuka Puasa', harijadi: 'Hari Jadi / Parti', sekolah: 'Sekolah / Program', lain: 'Lain-lain' };
const NOTICES = [12, 24, 48, 72];
const text = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const UID = (v) => { const s = String(v || ''); if (!/^[A-Za-z0-9_-]{1,128}$/.test(s)) throw new HttpsError('invalid-argument', 'ID tidak sah.'); return s; };
const r2 = (n) => Math.round(Number(n) * 100) / 100;

/** Tetapan kedai yang sah (fungsi tulen). */
function cfgOf(shop) {
  const p = (shop && shop.pukal) || {};
  const min = Math.min(500, Math.max(5, Math.round(+p.min) || 20));
  const notice = NOTICES.includes(+p.notice) ? +p.notice : 24;
  return { on: p.on === true, min, notice };
}
function label(at) {
  const d = new Date(at + MYT), dd = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'][d.getUTCDay()];
  const h = d.getUTCHours(), m = d.getUTCMinutes(), h12 = ((h + 11) % 12) + 1;
  return dd + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1) + ' ' + h12 + ':' + String(m).padStart(2, '0') + (h < 12 ? ' pagi' : h < 19 ? ' petang' : ' malam');
}
/** Masa majlis yang sah (fungsi tulen). */
function atOk(at, notice, now) {
  at = Math.round(+at);
  if (!Number.isFinite(at) || at % STEP) return 'Masa tidak sah.';
  if (at < now + notice * H) return 'Kedai ini perlukan notis sekurang-kurangnya ' + notice + ' jam.';
  if (at > now + MAX_DAYS * DAY) return 'Tempahan hanya sehingga ' + MAX_DAYS + ' hari ke hadapan.';
  const mins = Math.floor(((at + MYT) % DAY) / 60e3);
  if (mins < OPEN || mins > CLOSE) return 'Masa majlis mesti antara 7:00 pagi dan 10:30 malam.';
  return null;
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, nowFn = deps.now || (() => Date.now());
  const mk = () => require('./marketplace');
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('tempahanPukal'));
  const note = (uid, role, title, body) => { try { if (push && push.toUser) Promise.resolve(push.toUser(uid, [role], { title, body })).catch(() => {}); } catch (_) {} };
  const realUser = (req) => { const p = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; if (!p || p === 'anonymous') throw new HttpsError('unauthenticated', 'Sila log masuk (E-mel atau Google) untuk membuat tempahan pukal.'); };
  const pub = (id, r, side) => {
    const o = { id, v: r.v, shop: r.shop, at: r.at, label: label(r.at), pax: r.pax, ev: r.ev, evN: EV[r.ev] || EV.lain, items: r.items, est: r.est, delivery: !!r.delivery,
      note: r.note || '', reply: r.reply || '', riders: r.delivery ? Math.max(1, +r.riders || 1) : 0, status: r.status, createdAt: r.createdAt, orderId: r.orderId || null };
    if (side === 'v') Object.assign(o, { name: r.name, phone: r.phone });
    return o;
  };
  const priceItems = (menu, items) => {
    const list = (Array.isArray(items) ? items : []).slice(0, 40).map((x) => ({ id: text(x && x.id, 40), q: Math.round(+(x && x.q)) }));
    if (!list.length) throw new HttpsError('invalid-argument', 'Pilih sekurang-kurangnya satu item.');
    return mk().priceCart(menu || {}, list, { flash: false, maxQ: MAX_Q, noStock: true });
  };

  async function minta(req) {
    const uid = requireAuth(req); realUser(req);
    if (!(await on())) throw new HttpsError('failed-precondition', 'Tempahan Pukal belum dibuka.');
    const d = req.data || {}, v = UID(d.v), now = nowFn();
    const [shop, vendor, menu, cust] = await Promise.all([val('vshops/' + v), val('vendors/' + v), val('vmenu/' + v), val('customers/' + uid)]);
    if (!shop || !shop.name || shop.suspended === true || (vendor && (vendor.suspended === true || vendor.approved === false))) throw new HttpsError('failed-precondition', 'Kedai tidak menerima tempahan.');
    if (v === uid) throw new HttpsError('failed-precondition', 'Tidak boleh menempah dari kedai sendiri.');
    if (cust && cust.status === 'blocked') throw new HttpsError('permission-denied', 'Akaun disekat oleh Pasukan MYRIDERKU.');
    const c = cfgOf(shop); if (!c.on) throw new HttpsError('failed-precondition', 'Kedai ini tidak menerima tempahan pukal.');
    const pax = Math.round(+d.pax);
    if (!(pax >= c.min && pax <= MAX_PAX)) throw new HttpsError('invalid-argument', 'Bilangan pax minimum kedai ini ialah ' + c.min + '.');
    const bad = atOk(d.at, c.notice, now); if (bad) throw new HttpsError('invalid-argument', bad);
    const name = text(d.name, 60), phone = text(d.phone, 20);
    if (name.length < 2 || phone.replace(/\D/g, '').length < 9) throw new HttpsError('invalid-argument', 'Nama dan telefon diperlukan.');
    const priced = priceItems(menu, d.items);
    const mine = Object.keys((await val('pukalC/' + uid)) || {});
    const open = (await Promise.all(mine.slice(-20).map((id) => val('pukal/' + id + '/status')))).filter((s) => s === 'minta').length;
    if (open >= MAX_OPEN) throw new HttpsError('resource-exhausted', 'Anda ada ' + open + ' permintaan yang belum dijawab. Tunggu jawapan kedai dahulu.');
    const lock = await tx(db.ref('ratelimit/pk_' + uid), (last) => (last && now - Number(last) < 20000) ? undefined : now);
    if (!lock.committed) throw new HttpsError('resource-exhausted', 'Sila tunggu sebentar.');
    const items = {}; Object.values(priced.items).forEach((x, i) => { items['i' + i] = { id: x.id, n: x.n, q: x.q, cp: x.cp }; });
    const id = db.ref('pukal').push().key;
    const r = { v, uid, shop: text(shop.name, 60), name, phone, at: Math.round(+d.at), pax, ev: EV[d.ev] ? d.ev : 'lain', items, est: priced.total,
      delivery: d.delivery !== false, note: text(d.note, 300), status: 'minta', createdAt: now };
    await db.ref().update({ ['pukal/' + id]: r, ['pukalV/' + v + '/' + id]: now, ['pukalC/' + uid + '/' + id]: now });
    note(v, 'vendor', '🍱 Tempahan pukal baharu', pax + ' pax · ' + (EV[r.ev]) + ' · ' + label(r.at) + '. Sila Terima atau Tolak.');
    return { ok: true, id, req: pub(id, r) };
  }

  async function listFor(idxPath, side) {
    const ids = Object.entries((await val(idxPath)) || {}).sort((a, b) => b[1] - a[1]).slice(0, 30).map((x) => x[0]);
    const rows = await Promise.all(ids.map(async (id) => [id, await val('pukal/' + id)]));
    const now = nowFn();
    return rows.filter(([, r]) => r).map(([id, r]) => {
      if ((r.status === 'minta' || r.status === 'terima') && now > r.at - PAY_BY_MS) r.status = 'tamat';   // paparan: luput tanpa pesanan
      return pub(id, r, side);
    });
  }

  async function jawab(req) {
    const uid = requireAuth(req), d = req.data || {}, id = UID(d.id), ok = d.ok === true, reply = text(d.reply, 200), nR = Math.round(+d.riders || 1);
    if (ok && !(nR >= 1 && nR <= MAX_RIDERS)) throw new HttpsError('invalid-argument', 'Bilangan rider mesti 1 hingga ' + MAX_RIDERS + '.');
    let out = 'nf', r0 = null;
    await tx(db.ref('pukal/' + id), (r) => {
      if (r === null) return r;
      if (r.v !== uid && !isAdmin(req)) { out = 'forbidden'; return; }
      if (r.status !== 'minta') { out = 'done'; return; }
      if (ok && nowFn() > r.at - PAY_BY_MS) { out = 'late'; return; }
      r.status = ok ? 'terima' : 'tolak'; r.reply = reply; if (ok) r.riders = r.delivery ? nR : 1; r.answeredAt = nowFn(); out = 'ok'; r0 = r; return r;
    });
    const m = { nf: 'Permintaan tidak ditemui.', forbidden: 'Bukan permintaan kedai anda.', done: 'Permintaan ini sudah dijawab atau dibatalkan.', late: 'Masa majlis terlalu hampir untuk diterima.' };
    if (out !== 'ok') throw new HttpsError('failed-precondition', m[out]);
    note(r0.uid, 'customer', ok ? '✅ Tempahan pukal diterima' : '❌ Tempahan pukal ditolak', r0.shop + (ok ? ' boleh sediakan ' + r0.pax + ' pax untuk ' + label(r0.at) + (r0.riders > 1 ? ' (' + r0.riders + ' rider)' : '') + '. Teruskan & bayar untuk sahkan.' : (reply ? ': ' + reply : ' tidak dapat menerima tempahan ini.')));
    return { ok: true, status: r0.status };
  }

  async function batal(req) {
    const uid = requireAuth(req), id = UID((req.data || {}).id);
    let out = 'nf', r0 = null;
    await tx(db.ref('pukal/' + id), (r) => {
      if (r === null) return r;
      if (r.uid !== uid) { out = 'forbidden'; return; }
      if (r.status !== 'minta' && r.status !== 'terima') { out = 'done'; return; }
      r.status = 'batal'; r.cancelledAt = nowFn(); out = 'ok'; r0 = r; return r;
    });
    if (out !== 'ok') throw new HttpsError('failed-precondition', out === 'done' ? 'Permintaan ini tidak boleh dibatalkan lagi.' : 'Permintaan tidak ditemui.');
    note(r0.v, 'vendor', 'Tempahan pukal dibatalkan', r0.pax + ' pax · ' + label(r0.at) + ' dibatalkan pelanggan.');
    return { ok: true };
  }

  /** Dipanggil createMarketplaceOrder (d.pukal): sahkan permintaan diterima, item sama, bayar dahulu. Tiada tulisan. */
  async function forOrder({ uid, vendorUid, id, items, at, pay, voucher }) {
    id = UID(id);
    if (!(await on())) throw new HttpsError('failed-precondition', 'Tempahan Pukal belum dibuka.');
    const r = await val('pukal/' + id);
    if (!r || r.uid !== uid || r.v !== vendorUid) throw new HttpsError('failed-precondition', 'Tempahan pukal tidak ditemui.');
    if (r.status !== 'terima') throw new HttpsError('failed-precondition', r.status === 'dipesan' ? 'Tempahan ini sudah dibayar/dipesan.' : 'Kedai belum menerima tempahan ini.');
    if (Math.round(+at) !== r.at) throw new HttpsError('failed-precondition', 'Masa majlis tidak sepadan dengan tempahan.');
    if (nowFn() > r.at - PAY_BY_MS) throw new HttpsError('failed-precondition', 'Tempahan ini sudah luput (bayaran mesti dibuat sekurang-kurangnya 2 jam sebelum majlis).');
    if (pay !== 'online') throw new HttpsError('failed-precondition', 'Tempahan pukal perlu dibayar dahulu (Bayar Online). Tunai tidak diterima untuk tempahan pukal.');
    if (voucher) throw new HttpsError('failed-precondition', 'Baucar tidak boleh digunakan untuk tempahan pukal.');
    const want = {}; Object.values(r.items || {}).forEach((x) => { want[x.id] = (want[x.id] || 0) + x.q; });
    const got = {}; Object.values(items || {}).forEach((x) => { const k = text(x && x.id, 40); got[k] = (got[k] || 0) + Math.round(+(x && x.q)); });
    const same = Object.keys(want).length === Object.keys(got).length && Object.keys(want).every((k) => got[k] === want[k]);
    if (!same) throw new HttpsError('failed-precondition', 'Item troli tidak sama dengan tempahan yang diterima kedai.');
    return { at: r.at, kind: 'pukal', label: label(r.at) + ' · ' + r.pax + ' pax · ' + (EV[r.ev] || EV.lain), pk: { id, pax: r.pax, ev: r.ev, riders: r.delivery ? Math.min(MAX_RIDERS, Math.max(1, +r.riders || 1)) : 1 } };
  }
  /** Tempah permintaan untuk satu pesanan (sebelum vorders dicipta). */
  async function reserve(id, orderId) {
    let ok = false;
    await tx(db.ref('pukal/' + id), (r) => {
      if (r === null) return r;
      if (r.status === 'dipesan' && r.orderId === orderId) { ok = true; return; }
      if (r.status !== 'terima') return;
      r.status = 'dipesan'; r.orderId = orderId; r.orderedAt = nowFn(); ok = true; return r;
    });
    if (!ok) throw new HttpsError('failed-precondition', 'Tempahan ini sudah dibayar/dipesan.');
  }
  async function release(id, orderId) {
    await tx(db.ref('pukal/' + id), (r) => { if (!r || r.status !== 'dipesan' || r.orderId !== orderId) return; r.status = 'terima'; delete r.orderId; return r; });
  }
  async function orderCancelled(id) { try { await db.ref('pukal/' + id).update({ status: 'batal', cancelledAt: nowFn() }); } catch (_) {} }

  const api = {
    katering: async (req) => {
      const d = req.data || {}, op = String(d.op || '');
      if (op === 'minta') return minta(req);
      if (op === 'jawab') return jawab(req);
      if (op === 'batal') return batal(req);
      if (op === 'a_pelanggan') {   // 👤 Admin: senarai & profil pelanggan katering (Tempahan Pukal) — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
        const want = String(d.uid || ''), idx = want ? { [UID(want)]: (await val('pukalC/' + want)) || {} } : ((await val('pukalC')) || {});
        const who = async (u) => { const [c, r, vv] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = vv || {};
          return { name: text(C.name || R.name || V0.name, 60) || null, phone: text(C.phone || R.phone || V0.phone, 20) || null, email: text(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
        const sum = (L) => { const c = (st) => L.filter((r) => r.status === st).length, paid = L.filter((r) => r.status === 'dipesan');
          return { n: L.length, minta: c('minta'), terima: c('terima'), dipesan: paid.length, tolak: c('tolak'), batal: c('batal'), tamat: c('tamat'), pax: paid.reduce((a, r) => a + (+r.pax || 0), 0),
            rm: Math.round(paid.reduce((a, r) => a + (+r.est || 0), 0) * 100) / 100, last: L.reduce((a, r) => Math.max(a, +r.createdAt || 0), 0), kedai: new Set(L.map((r) => r.v)).size }; };
        if (!want) {
          const list = (await Promise.all(Object.keys(idx).filter((u) => /^[A-Za-z0-9_-]{1,128}$/.test(u)).map(async (u) => {
            const L = await listFor('pukalC/' + u, 'v'); if (!L.length) return null; const w = await who(u), x = sum(L); return Object.assign({ uid: u }, w, { name: w.name || text(L[0].name, 60) || null, phone: w.phone || text(L[0].phone, 20) || null }, x);
          }))).filter(Boolean).sort((a, b) => b.last - a.last).slice(0, 150);
          return { ok: true, total: list.length, list };
        }
        const L = await listFor('pukalC/' + want, 'v'), w = await who(want);
        return { ok: true, uid: want, who: Object.assign(w, { name: w.name || (L[0] && text(L[0].name, 60)) || null, phone: w.phone || (L[0] && text(L[0].phone, 20)) || null }), stat: sum(L),
          list: L.map((r) => ({ id: r.id, shop: r.shop, label: r.label, pax: r.pax, evN: r.evN, status: r.status, est: r.est, delivery: r.delivery, note: r.note, createdAt: r.createdAt })) };
      }
      if (op === 'a_penyedia') {   // 👤 Admin: senarai & profil penyedia katering — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
        const want = String(d.uid || '');
        const stat = (L) => { const c = (st) => L.filter((r) => r.status === st).length; return { n: L.length, minta: c('minta'), terima: c('terima'), dipesan: c('dipesan'), tolak: c('tolak'), batal: c('batal'), tamat: c('tamat'), pax: L.filter((r) => r.status === 'dipesan').reduce((a, r) => a + (+r.pax || 0), 0) }; };
        if (!want) {
          const shops = (await val('vshops')) || {}, idx = (await val('pukalV')) || {}, out = [];
          for (const [v, sh] of Object.entries(shops)) { const cf = cfgOf(sh), n = Object.keys(idx[v] || {}).length; if (!cf.on && !n) continue;
            out.push({ uid: v, shop: text(sh && sh.name, 60), on: cf.on, min: cf.min, notice: cf.notice, n, open: !!(sh && sh.open), addr: text(sh && sh.addr, 120) }); }
          return { ok: true, list: out.sort((a, b) => (b.on - a.on) || (b.n - a.n)).slice(0, 200) };
        }
        const v = UID(want), [sh, vd] = await Promise.all([val('vshops/' + v), val('vendors/' + v)]), V0 = vd || {}, S0 = sh || {};
        const L = await listFor('pukalV/' + v, 'v');
        return { ok: true, uid: v, shop: text(S0.name || V0.shop, 60), pemilik: text(V0.name, 60), phone: text(V0.phone, 20), email: text(V0.email, 120), addr: text(S0.addr, 160),
          lat: S0.lat == null ? null : +S0.lat, lng: S0.lng == null ? null : +S0.lng, cat: text(S0.cat, 40), open: !!S0.open, vendorOk: V0.approved === true && !V0.suspended && !V0.archived,
          cfg: cfgOf(S0), stat: stat(L), list: L.map((r) => ({ id: r.id, label: r.label, pax: r.pax, evN: r.evN, status: r.status, est: r.est, delivery: r.delivery, name: r.name || '', createdAt: r.createdAt })) };
      }
      const uid = requireAuth(req);
      if (op === 'saya') return { on: await on(), list: await listFor('pukalC/' + uid, 'c'), lockH: LOCK_MS / H };
      if (op === 'vendor') {
        const shop = await val('vshops/' + uid);
        return { on: await on(), cfg: cfgOf(shop), notices: NOTICES, list: await listFor('pukalV/' + uid, 'v') };
      }
      if (op === 'info') return { on: await on(), ev: EV, maxDays: MAX_DAYS, open: OPEN, close: CLOSE, payByH: PAY_BY_MS / H, lockH: LOCK_MS / H };
      throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    },
  };
  return { api, forOrder, reserve, release, orderCancelled };
};
module.exports.cfgOf = cfgOf;
module.exports.atOk = atOk;
module.exports.label = label;
module.exports.LOCK_MS = LOCK_MS;
module.exports.EV = EV;
module.exports.MAX_RIDERS = MAX_RIDERS;
