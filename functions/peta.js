/* MYRIDERKU — 🗺️ Peta Permintaan Rider (kos sifar, TIADA harga surge).
   Rider diluluskan (atau Admin) melihat, ikut kawasan (kawasan.js):
     • Menunggu rider  = pesanan penghantaran status 'baru' (belum diambil Rider) — lokasi ambil
     • Sedang dihantar = status 'diterima' / 'diambil'
     • Rider online    = Rider diluluskan, online, lokasi segar ≤ 10 minit
     • Biasanya        = purata hantaran selesai sejam pada jam ini (28 hari lalu, ikut lokasi ambil) — anggaran, bukan janji
   Tahap: 🔥 Perlukan rider / 🟠 Sibuk / 🟢 Tenang / ⚪ Sunyi. Harga & upah TIDAK berubah ikut tahap; tiada jaminan tugasan.
   Data agregat sahaja: tiada alamat, nama, telefon atau ID pelanggan/rider lain. Cache 60 saat; pola sejarah dikira semula setiap 6 jam
   (peta/pola). Suis Admin: petaPermintaan (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MYT = 8 * 3600e3, DAY = 864e5, FRESH = 10 * 60e3, POLA_TTL = 6 * 3600e3, LIVE_TTL = 60e3, WIN = 28;
const hav = (a, b) => { const R = 6371, t = (x) => x * Math.PI / 180, dLa = t(b.lat - a.lat), dLo = t(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const hourOf = (ms) => Math.floor(((ms + MYT) % DAY) / 3600e3);
const r1 = (n) => Math.round(n * 10) / 10;

/** Tahap kawasan (fungsi tulen, diuji). */
function level(x) {
  const demand = x.waiting * 2 + x.active + x.usual;
  if (x.waiting > 0 && x.riders === 0) return 'panas';
  if (demand <= 0.3) return 'sunyi';
  const ratio = demand / Math.max(x.riders, 0.5);
  if (ratio >= 3 || x.waiting >= 3) return 'panas';
  if (ratio >= 1.5) return 'sibuk';
  return 'tenang';
}
const LV = { panas: '🔥 Perlukan rider', sibuk: '🟠 Sibuk', tenang: '🟢 Tenang', sunyi: '⚪ Sunyi' };

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, kawasan = deps.kawasan, nowFn = deps.now || (() => Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const byStatus = async (s) => (await db.ref('orders').orderByChild('status').equalTo(s).once('value')).val() || {};
  const ptOf = (o) => (o && o.pick && Number.isFinite(+o.pick.lat) && Number.isFinite(+o.pick.lng)) ? { lat: +o.pick.lat, lng: +o.pick.lng, addr: o.pick.addr } : null;

  /** Pola sejarah: hantaran selesai sejam ikut kawasan × jam (purata 28 hari). */
  async function pola(A, now, force) {
    const c = await val('peta/pola');
    if (!force && c && now - +c.at < POLA_TTL && c.data) { try { return JSON.parse(c.data); } catch (_) {} }
    const done = await byStatus('selesai'), from = now - WIN * DAY, cnt = {};
    for (const o of Object.values(done)) {
      const t = +((o.t && o.t.selesai) || o.createdAt || 0); if (t < from || t > now) continue;
      const p = ptOf(o); if (!p) continue;
      const a = kawasan.areaOf(p, A); if (!a) continue;
      const row = (cnt[a] = cnt[a] || new Array(24).fill(0)); row[hourOf(t)]++;
    }
    const out = {}; for (const [a, row] of Object.entries(cnt)) out[a] = row.map((n) => r1(n / WIN));
    await db.ref('peta/pola').set({ at: now, data: JSON.stringify(out) });
    return out;
  }

  let live = { at: 0, data: null };
  async function compute(now) {
    if (live.data && now - live.at < LIVE_TTL) return live.data;
    const [A, baru, diterima, diambil, riders] = await Promise.all([kawasan.areas(), byStatus('baru'), byStatus('diterima'), byStatus('diambil'), db.ref('riders').orderByChild('online').equalTo(true).once('value').then((x) => x.val() || {})]);
    const P = await pola(A, now, false), h = hourOf(now);
    const z = {}; const get = (k) => (z[k] = z[k] || { waiting: 0, active: 0, riders: 0 });
    for (const o of Object.values(baru)) { if (o && !o.riderUid) { const p = ptOf(o), a = p && kawasan.areaOf(p, A); if (a) get(a).waiting++; } }
    for (const o of Object.values(diterima).concat(Object.values(diambil))) { const p = ptOf(o), a = p && kawasan.areaOf(p, A); if (a) get(a).active++; }
    for (const r of Object.values(riders)) {
      if (!r || r.approved !== true || r.suspended === true || r.online !== true || now - +r.t > FRESH || !Number.isFinite(+r.lat) || !Number.isFinite(+r.lng)) continue;
      const a = kawasan.areaOf({ lat: +r.lat, lng: +r.lng }, A); if (a) get(a).riders++;
    }
    const areas = Object.entries(A).map(([k, a]) => {
      const x = Object.assign({ waiting: 0, active: 0, riders: 0 }, z[k]), row = P[k] || [];
      x.usual = +row[h] || 0;
      const nx = [1, 2, 3].map((i) => +row[(h + i) % 24] || 0), peak = row.length ? row.indexOf(Math.max(...row)) : -1;
      const lv = level(x);
      return { k, n: a.n, lat: a.lat, lng: a.lng, r: a.r, waiting: x.waiting, active: x.active, riders: x.riders, usual: x.usual,
        next: Math.max(...nx), soon: nx[0] > x.usual * 1.5 && nx[0] >= 0.5, peakHour: peak >= 0 && row[peak] >= 0.3 ? peak : null, lv, lvN: LV[lv] };
    });
    const rank = { panas: 0, sibuk: 1, tenang: 2, sunyi: 3 };
    areas.sort((p, q) => rank[p.lv] - rank[q.lv] || (q.waiting - p.waiting) || (q.usual + q.next - p.usual - p.next) || p.n.localeCompare(q.n));
    live = { at: now, data: { at: now, hour: h, areas } };
    return live.data;
  }

  const api = {
    petaRider: async (req) => {
      const uid = requireAuth(req), admin = isAdmin(req), now = nowFn();
      if (!(await feat.isOn('petaPermintaan')) && !admin) throw new HttpsError('failed-precondition', 'Peta Permintaan belum diaktifkan.');
      let me = null;
      if (!admin) {
        const r = await val('riders/' + uid);
        if (!r || r.approved !== true || r.suspended === true) throw new HttpsError('permission-denied', 'Untuk Rider yang diluluskan sahaja.');
        if (Number.isFinite(+r.lat) && Number.isFinite(+r.lng)) me = { lat: +r.lat, lng: +r.lng, fresh: now - +r.t <= FRESH, online: r.online === true };
      }
      const d = await compute(now);
      const areas = d.areas.map((a) => Object.assign({}, a, me ? { km: r1(hav(me, a)) } : {}));
      const mine = me ? (areas.slice().sort((p, q) => p.km - q.km)[0] || {}).k || null : null;
      return { at: d.at, hour: d.hour, areas, me: me ? { lat: me.lat, lng: me.lng, fresh: me.fresh, online: me.online, area: mine } : null,
        note: 'Panduan sahaja berdasarkan data sebenar. Upah tidak berubah ikut tahap, dan tiada jaminan tugasan.' };
    },
  };
  return { api, compute, pola };
};
module.exports.level = level;
