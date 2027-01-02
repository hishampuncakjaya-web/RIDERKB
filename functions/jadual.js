/* MYRIDERKU — 🗓️ Pesanan Dijadualkan (pra-pesanan) & 🌙 Mod Ramadan (kos sifar, tiada AI/API luar).
   Pra-pesanan = pesanan kedai biasa (harga, bayaran, escrow, formula TIDAK berubah) + medan sched {at, kind}.
   - Vendor pilih sendiri "Terima pra-pesanan" (vshops/{v}/pre) — dan "Terima pesanan sahur" (vshops/{v}/sahur) semasa Ramadan.
   - Slot: setiap 15 minit, sekurang-kurangnya 45 minit dari sekarang, maksimum 3 hari ke hadapan, 7:00 pagi–10:30 malam (MYT);
     semasa Ramadan juga slot "sebelum berbuka" (2 jam terakhir sebelum Maghrib) & "sahur" (sebelum imsak, kedai sahur sahaja).
   - Butang Terima vendor (yang memanggil Rider) dikunci sehingga LEAD (60 minit) sebelum slot — dikuatkuasa di pelayan.
     Sebelum itu vendor boleh "Sahkan pra-pesanan" (maklumkan pelanggan, tiada perubahan status).
   - Lindungi peniaga: pra-pesanan Tunai hanya untuk akaun yang sudah ada sekurang-kurangnya satu pesanan selesai;
     selepas kedai sahkan, pelanggan tidak boleh batal kurang 2 jam sebelum slot (urusan melalui kedai/Admin).
   Mod Ramadan: Admin tetapkan tarikh mula/akhir & waktu berbuka/imsak (awal & akhir bulan; di antaranya dianggar secara linear).
   Paparan menyebut "anggaran — rujuk jadual waktu solat rasmi". Data: settings/ramadan, jadualIdx/{orderId} = {v, at}.
   Suis Admin: jadualPesanan, modRamadan (lalai MATI). */
'use strict';
const { sekali } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');
const { vPrice } = require('./marketplace');
const { activeFs } = require('./flash');
const MYT = 8 * 3600e3, DAY = 864e5, MIN = 60e3, STEP = 15 * MIN;
const LEAD_MS = 60 * MIN, AHEAD_MS = 45 * MIN, MAX_MS = 3 * DAY, PRE_LOCK_MS = 2 * 3600e3;
const OPEN_MIN = 7 * 60, CLOSE_MIN = 22 * 60 + 30;
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/, YMD = /^(20\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, ID = /^[A-Za-z0-9_-]{6,128}$/;
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const r2 = (n) => Math.round(n * 100) / 100;

const ymdMs = (s) => { const m = YMD.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - MYT : NaN; };   // 00:00 MYT
const dayStart = (ms) => Math.floor((ms + MYT) / DAY) * DAY - MYT;
const minOfDay = (ms) => Math.floor(((ms + MYT) % DAY) / MIN);
const hm = (s) => { const m = HHMM.exec(String(s || '')); return m ? +m[1] * 60 + +m[2] : NaN; };
const fmtHM = (min) => { const h = Math.floor(min / 60), m = min % 60, h12 = ((h + 11) % 12) + 1; return h12 + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam'); };
const label = (at) => { const d = new Date(at + MYT); return HARI[d.getUTCDay()] + ' ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1) + ', ' + fmtHM(minOfDay(at)); };

/** Konfigurasi Ramadan sah → {s, e, len, if0, if1, im0, im1} atau null. */
function cfgOk(c) {
  if (!c) return null;
  const s = ymdMs(c.start), e = ymdMs(c.end), if0 = hm(c.iftar && c.iftar[0]), if1 = hm(c.iftar && c.iftar[1]), im0 = hm(c.imsak && c.imsak[0]), im1 = hm(c.imsak && c.imsak[1]);
  if (![s, e, if0, if1, im0, im1].every(Number.isFinite) || e < s || (e - s) / DAY > 31) return null;
  return { s, e, len: Math.round((e - s) / DAY) + 1, if0, if1, im0, im1 };
}
/** Maklumat Ramadan bagi hari (MYT) yang mengandungi ms → {day, len, iftarAt, imsakAt, iftar, imsak} atau null. */
function ramadanDay(c, ms) {
  const k = cfgOk(c); if (!k) return null;
  const d0 = dayStart(ms), n = Math.round((d0 - k.s) / DAY) + 1;
  if (n < 1 || n > k.len) return null;
  const t = k.len > 1 ? (n - 1) / (k.len - 1) : 0, im = Math.round(k.im0 + (k.im1 - k.im0) * t), ift = Math.round(k.if0 + (k.if1 - k.if0) * t);
  return { day: n, len: k.len, iftarAt: d0 + ift * MIN, imsakAt: d0 + im * MIN, iftar: fmtHM(ift), imsak: fmtHM(im) };
}
/** Jenis slot: 'berbuka' | 'sahur' | 'biasa' | null (di luar waktu dibenarkan). */
function kindOf(at, ram) {
  if (ram) {
    if (at >= ram.iftarAt - 120 * MIN && at <= ram.iftarAt) return 'berbuka';
    if (at >= ram.imsakAt - 150 * MIN && at <= ram.imsakAt - 15 * MIN) return 'sahur';
  }
  const m = minOfDay(at);
  return m >= OPEN_MIN && m <= CLOSE_MIN ? 'biasa' : null;
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, custguard = deps.custguard;
  const nowFn = deps.now || (() => Date.now());
  const cfg = async () => (await db.ref('settings/ramadan').once('value')).val();
  const flags = async () => ({ pre: await feat.isOn('jadualPesanan'), ram: await feat.isOn('modRamadan') });

  /** Dipanggil oleh createMarketplaceOrder. Pulang {at, kind, label} atau lontar ralat jelas. */
  async function check({ shop, uid, at, pay }) {
    const f = await flags(), now = nowFn();
    at = Math.round(Number(at));
    if (!Number.isFinite(at) || at % STEP !== 0) throw new HttpsError('invalid-argument', 'Masa pra-pesanan tidak sah.');
    if (at < now + AHEAD_MS) throw new HttpsError('failed-precondition', 'Masa pra-pesanan mesti sekurang-kurangnya 45 minit dari sekarang.');
    if (at > now + MAX_MS) throw new HttpsError('failed-precondition', 'Pra-pesanan boleh dibuat sehingga 3 hari ke hadapan sahaja.');
    const ram = f.ram ? ramadanDay(await cfg(), at) : null;
    const kind = kindOf(at, ram);
    if (!kind) throw new HttpsError('failed-precondition', 'Slot pra-pesanan ialah antara 7:00 pagi hingga 10:30 malam.');
    if (!(f.pre || (ram && kind !== 'biasa'))) throw new HttpsError('failed-precondition', 'Pesanan dijadualkan belum diaktifkan.');
    if (!shop || shop.pre !== true) throw new HttpsError('failed-precondition', 'Kedai ini belum menerima pra-pesanan.');
    if (kind === 'sahur' && shop.sahur !== true) throw new HttpsError('failed-precondition', 'Kedai ini tidak menerima pesanan sahur.');
    if (pay === 'cash' && !(await custguard.hasDone(db, uid))) throw new HttpsError('failed-precondition', 'Pra-pesanan bayar tunai dibuka selepas anda ada sekurang-kurangnya satu pesanan selesai. Pilih bayaran online (Transfer/QR).');
    return { at, kind, label: label(at) };
  }
  async function indexOrder(orderId, vendorUid, at) { await db.ref('jadualIdx/' + orderId).set({ v: vendorUid, at }); }

  let bz = { at: 0, list: [] };
  async function bazar(now) {
    if (now - bz.at < 3 * MIN) return bz.list;
    const [shops, menus] = await Promise.all([db.ref('vshops').once('value'), db.ref('vmenu').once('value')]).then((x) => x.map((s) => s.val() || {}));
    const base = (m) => ((m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p);
    const img = (m) => { const u = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img); return /^https:\/\/[^\s"'<>]{8,400}$/.test(String(u || '')) ? u : null; };
    const out = [];
    for (const [v, s] of Object.entries(shops)) {
      if (!s || s.suspended === true || s.approved === false || !(s.open || s.pre)) continue;
      for (const [k, m] of Object.entries(menus[v] || {})) {
        if (!m || m.rb !== true || !m.n || !(+m.p > 0) || m.on === false || m.st === 0 || !/^[A-Za-z0-9_-]{1,64}$/.test(k)) continue;
        const fs = activeFs(m, now);
        const bz0 = s.bz && s.bz.on !== false && s.bz.tapak ? { tapak: String(s.bz.tapak).slice(0, 60), lot: String(s.bz.lot || '').slice(0, 12) } : null;
        out.push(Object.assign({ v, shop: String(s.name || '').slice(0, 40), k, n: String(m.n).slice(0, 40), cp: r2(vPrice(fs ? fs.p : base(m))), img: img(m), open: !!s.open, pre: s.pre === true,
          lat: s.lat != null ? Math.round(+s.lat * 1e3) / 1e3 : null, lng: s.lng != null ? Math.round(+s.lng * 1e3) / 1e3 : null }, bz0 || {}));
      }
    }
    out.sort((a, b) => (b.open - a.open) || (b.pre - a.pre) || a.cp - b.cp);
    bz = { at: now, list: out.slice(0, 400) };   // 🏮 halaman Bazar penuh; laman utama papar 30 pertama
    return bz.list;
  }

  const ops = {
    async info(req) {
      const f = await flags(), now = nowFn(), c = f.ram ? await cfg() : null;
      const days = [0, 1, 2, 3].map((i) => ramadanDay(c, now + i * DAY)).filter(Boolean);
      const today = f.ram ? ramadanDay(c, now) : null, next = !today && f.ram && cfgOk(c) && cfgOk(c).s > now ? cfgOk(c).s : null;
      return { pre: f.pre, ram: f.ram && (days.length > 0 || !!next), today, days, startsAt: next, lead: LEAD_MS / MIN, ahead: AHEAD_MS / MIN, maxDays: 3, open: OPEN_MIN, close: CLOSE_MIN,
        note: 'Waktu berbuka & imsak ialah anggaran. Rujuk jadual waktu solat rasmi kawasan anda.' };
    },
    async bazar(req, d) {
      const f = await flags(), now = nowFn();
      if (!f.ram || !(await cfg()) || !ramadanDay(await cfg(), now) && !ramadanDay(await cfg(), now + DAY)) return { items: [] };
      const all = await bazar(now);
      return { items: d && d.penuh === true ? all : all.slice(0, 30) };
    },
    /** 🏮 Vendor: daftar gerai di tapak bazar (peniaga bazar Ramadan). Hanya untuk kedai sendiri yang diluluskan. */
    async gerai(req, d) {
      const v = requireAuth(req), f = await flags();
      if (!f.ram) throw new HttpsError('failed-precondition', 'Mod Ramadan belum diaktifkan oleh Pasukan MYRIDERKU.');
      const vd = (await db.ref('vendors/' + v).once('value')).val();
      if (!vd || vd.approved !== true) throw new HttpsError('permission-denied', 'Akaun Vendor belum diluluskan.');
      if (d.on === false) { await db.ref('vshops/' + v + '/bz').remove(); bz.at = 0; return { ok: true, bz: null }; }
      const tapak = String(d.tapak || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60), lot = String(d.lot || '').replace(/[^A-Za-z0-9 -]/g, '').trim().slice(0, 12);
      if (tapak.length < 4) throw new HttpsError('invalid-argument', 'Isi nama tapak bazar (cth: Bazar Ramadan Stadium Sultan Muhammad IV).');
      const rec = { tapak, lot, on: true, at: nowFn() };
      await db.ref('vshops/' + v + '/bz').set(rec); bz.at = 0;
      return { ok: true, bz: rec };
    },
    /** Vendor: maklumkan pelanggan pra-pesanan disahkan (tiada perubahan status/bayaran). */
    async preOk(req, d) {
      const v = requireAuth(req), id = String(d.orderId || '');
      if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      let out = 'nf', o0 = null;
      await sekali(db.ref('vorders/' + v + '/' + id), (o) => {
        if (o === null) return o;
        if (o.status !== 'baru' || !o.sched) { out = 'bad'; return; }
        if (o.payHold) { out = 'unpaid'; return; }
        if (o.preOk) { out = 'dup'; return; }
        o.preOk = nowFn(); out = 'ok'; o0 = o; return o;
      });
      if (out === 'dup') return { ok: true, dup: true };
      if (out !== 'ok') throw new HttpsError('failed-precondition', { nf: 'Pesanan tidak ditemui.', bad: 'Hanya pra-pesanan baharu boleh disahkan.', unpaid: 'Pelanggan belum membayar (Transfer/QR).' }[out]);
      if (push && o0.customerUid) {
        const sh = (await db.ref('vshops/' + v + '/name').once('value')).val() || 'Kedai';
        try { await push.toUser(o0.customerUid, ['customer'], { title: '✅ Pra-pesanan disahkan', body: String(sh).slice(0, 40) + ' akan menyediakan pesanan anda untuk ' + label(+o0.sched.at) + '.', url: 'customer-shop.html?v=' + encodeURIComponent(v) + '&o=' + encodeURIComponent(id), tag: 'vord-' + id }); } catch (_) {}
      }
      return { ok: true };
    },
    async ramadanGet(req) { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return { cfg: await cfg() }; },
    async ramadanSet(req, d) {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const c = { start: String(d.start || ''), end: String(d.end || ''), iftar: [String(d.iftar0 || ''), String(d.iftar1 || '')], imsak: [String(d.imsak0 || ''), String(d.imsak1 || '')] };
      const k = cfgOk(c);
      if (!k) throw new HttpsError('invalid-argument', 'Semak tarikh (YYYY-MM-DD, tempoh ≤ 31 hari) dan waktu (HH:MM).');
      if (k.if0 < 17 * 60 || k.if1 < 17 * 60 || k.im0 > 7 * 60 || k.im1 > 7 * 60) throw new HttpsError('invalid-argument', 'Waktu berbuka mesti selepas 5:00 petang dan imsak sebelum 7:00 pagi.');
      c.at = nowFn(); await db.ref('settings/ramadan').set(c);
      return { ok: true, cfg: c, len: k.len };
    },
  };

  /** Peringatan vendor (2× sehari): pra-pesanan dalam ~14 jam akan datang yang belum diterima. */
  async function remind() {
    const now = nowFn(), all = (await db.ref('jadualIdx').once('value')).val() || {}, by = {}, del = {};
    for (const [id, x] of Object.entries(all)) {
      if (!x || !(+x.at > 0)) { del[id] = null; continue; }
      if (+x.at < now - DAY) { del[id] = null; continue; }
      if (+x.at < now || +x.at > now + 14 * 3600e3) continue;
      const st = (await db.ref('vorders/' + x.v + '/' + id + '/status').once('value')).val();
      if (st !== 'baru') continue;
      (by[x.v] = by[x.v] || []).push(+x.at);
    }
    if (Object.keys(del).length) await db.ref('jadualIdx').update(del);
    let sent = 0;
    for (const [v, ats] of Object.entries(by)) {
      ats.sort((a, b) => a - b);
      try { await push.toUser(v, ['vendor'], { title: '🗓️ ' + ats.length + ' pra-pesanan akan datang', body: 'Paling awal: ' + label(ats[0]) + '. Butang Terima dibuka 60 minit sebelum slot.', url: 'vendor.html', tag: 'jadual-' + v }); sent++; } catch (_) {}
    }
    return { vendors: sent };
  }

  const api = {
    jadual: async (req) => {
      const d = req.data || {}, op = String(d.op || '');
      if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
      return ops[op](req, d);
    },
  };
  return { api, check, indexOrder, remind };
};
Object.assign(module.exports, { LEAD_MS, PRE_LOCK_MS, ramadanDay, kindOf, cfgOk, label });
