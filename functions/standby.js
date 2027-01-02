/* MYRIDERKU — 🛵 Rider Standby Kawasan. Suis: riderStandby (lalai MATI). Kos sifar; TIADA wang/dispatch/formula disentuh.
   Rider yang diluluskan (KYC) tekan "Saya sedia" untuk 1–4 jam di lokasinya sekarang → standby/r/{uid} = {at, until, lat, lng}.
   Pelanggan & Vendor nampak KIRAAN sahaja ("🛵 3 rider sedia berhampiran", jejari 8 km) — tiada nama, uid atau lokasi rider.
   Rider nampak berapa pesanan penghantaran sedang menunggu rider dalam 8 km (orders status 'baru', tanpa rider).
   Amaran sahaja (tidak menyekat pesanan) supaya pesanan tidak hilang bila rider lupa tekan "Sedia". */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const R_KM = 8, HOURS = [1, 2, 3, 4];
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const pt = (d) => { const lat = +d.lat, lng = +d.lng; return Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: +lat.toFixed(4), lng: +lng.toFixed(4) } : null; };

module.exports = (db, requireAuth, isAdmin, deps) => {
  const { feat } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('riderStandby'));
  async function near(p, now, skip) {
    const all = (await val('standby/r')) || {}; let n = 0, until = 0;
    for (const [u, x] of Object.entries(all)) { if (!x || u === skip || !(+x.until > now) || km(p.lat, p.lng, +x.lat, +x.lng) > R_KM) continue; n++; until = Math.max(until, +x.until); }
    return { n, until: n ? until : null };
  }
  const api = {};
  api.riderStandby = async (req) => {
    const d = req.data || {}, op = String(d.op || 'kira'), now = Date.now();
    if (!(await on())) return { ok: true, enabled: false };
    if (op === 'kira') { const p = pt(d); if (!p) return { ok: true, enabled: true, n: null }; const r = await near(p, now); return { ok: true, enabled: true, n: r.n, until: r.until, km: R_KM }; }
    const uid = requireAuth(req);
    const rd = (await val('riders/' + uid)) || {};
    if (rd.approved !== true || rd.suspended === true) throw new HttpsError('permission-denied', 'Hanya Rider yang diluluskan.');
    if (op === 'sedia') {
      const p = pt(d), h = Math.round(+d.jam); if (!p) throw new HttpsError('invalid-argument', 'Lokasi diperlukan. Hidupkan GPS.');
      if (!HOURS.includes(h)) throw new HttpsError('invalid-argument', 'Tempoh tidak sah.');
      const x = { at: now, until: now + h * 3600e3, lat: p.lat, lng: p.lng };
      await db.ref('standby/r/' + uid).set(x); return { ok: true, enabled: true, until: x.until };
    }
    if (op === 'henti') { await db.ref('standby/r/' + uid).remove(); return { ok: true, enabled: true }; }
    if (op === 'saya') {
      const me = await val('standby/r/' + uid), p = pt(d) || (me && pt(me));
      let tunggu = 0, rakan = 0;
      if (p) {
        const os = (await db.ref('orders').orderByChild('status').equalTo('baru').once('value')).val() || {};
        for (const o of Object.values(os)) if (o && !o.riderUid && o.pick && Number.isFinite(+o.pick.lat) && km(p.lat, p.lng, +o.pick.lat, +o.pick.lng) <= R_KM && now - (+o.createdAt || 0) < 3 * 3600e3) tunggu++;
        rakan = (await near(p, now, uid)).n;
      }
      return { ok: true, enabled: true, sedia: !!(me && +me.until > now), until: me && +me.until > now ? +me.until : null, tunggu, rakan, km: R_KM };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api };
};
