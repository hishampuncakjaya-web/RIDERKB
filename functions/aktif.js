/* MYRIDERKU — ⏱️ Rider Aktif (kos sifar). Data sebenar sahaja, tiada komisen/pendapatan dipaparkan.
   - Masa ONLINE: app Rider (Command Centre) menghantar "ping" ~setiap 5 minit HANYA semasa ONLINE dengan GPS sebenar.
     Pelayan menambah min(jarak masa sejak ping lepas, 6 minit); ping < 4 minit diabaikan; jurang > 10 minit = sesi baharu (0).
   - Streak: hari berturut-turut (MYT) dengan sekurang-kurangnya 30 minit ONLINE; hari ini dikira jika sudah cukup.
   - "Kawasan sibuk": bilangan pesanan BARU sebenar (bukan payHold) yang lokasi ambilnya dalam 5 km dari lokasi terakhir Rider.
   Data: riderOn/{uid} = { last, lat, lng, d: { yyyymmdd: minit } }. Suis Admin: riderAktif (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MYT = 8 * 3600e3, DAY = 864e5, MIN = 60e3, STREAK_MIN = 30, NEAR_KM = 5;
const ymd = (ms) => new Date(ms + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const hav = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, nowFn = deps.now || Date.now;
  const val = async (p) => (await db.ref(p).once('value')).val();

  async function rider(uid) {
    const r = (await val('riders/' + uid)) || {};
    if (r.approved !== true || r.suspended === true) throw new HttpsError('permission-denied', 'Akaun Rider belum diluluskan atau sedang digantung.');
    return r;
  }
  function stats(rec, now) {
    const d = (rec && rec.d) || {}, today = ymd(now);
    let streak = 0;
    for (let i = (+(d[today] || 0) >= STREAK_MIN ? 0 : 1); i < 400; i++) { if (+(d[ymd(now - i * DAY)] || 0) >= STREAK_MIN) streak++; else break; }
    let week = 0; for (let i = 0; i < 7; i++) week += +(d[ymd(now - i * DAY)] || 0);
    return { hari: Math.round(+(d[today] || 0)), minggu: Math.round(week), streak, sasaran: STREAK_MIN, cukup: +(d[today] || 0) >= STREAK_MIN };
  }
  async function sibuk(lat, lng) {
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
    const src = (await db.ref('orders').orderByChild('status').equalTo('baru').once('value')).val() || {};   // pertanyaan berindeks (sama seperti listRiderOrders)
    let n = 0;
    for (const o of Object.values(src)) {
      if (!o || o.status !== 'baru' || o.riderUid || o.payHold || !o.pick || o.pick.lat == null) continue;
      if (hav(lat, lng, +o.pick.lat, +o.pick.lng) <= NEAR_KM) n++;
    }
    return n;
  }

  const ops = {
    async ping(uid, d) {
      await rider(uid);
      const lat = +d.lat, lng = +d.lng;
      if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) throw new HttpsError('invalid-argument', 'Lokasi GPS tidak sah.');
      const now = nowFn(), ref = db.ref('riderOn/' + uid);
      const r = await ref.transaction((cur) => {
        cur = cur || {}; const last = +cur.last || 0, gap = now - last;
        if (last && gap < 4 * MIN) return undefined;                                // terlalu kerap: abaikan
        const add = last && gap <= 10 * MIN ? Math.min(gap, 6 * MIN) / MIN : 0;      // jurang besar = sesi baharu
        const k = ymd(now), dd = cur.d || {};
        dd[k] = Math.round(((+dd[k] || 0) + add) * 10) / 10;
        Object.keys(dd).sort().slice(0, Math.max(0, Object.keys(dd).length - 60)).forEach((x) => { delete dd[x]; });   // simpan 60 hari
        return { last: now, lat: Math.round(lat * 1e4) / 1e4, lng: Math.round(lng * 1e4) / 1e4, d: dd };
      });
      const rec = r.snapshot.val();
      return Object.assign({ ok: true, dikira: r.committed, sibuk: await sibuk(lat, lng) }, stats(rec, now));
    },
    async saya(uid) {
      await rider(uid);
      const now = nowFn(), rec = await val('riderOn/' + uid);
      return Object.assign({ ok: true, sibuk: rec && rec.lat != null ? await sibuk(+rec.lat, +rec.lng) : null }, stats(rec, now));
    },
  };

  return {
    stats, ymd,
    api: {
      riderAktif: async (req) => {
        const uid = requireAuth(req), d = req.data || {}, op = String(d.op || '');
        if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
        if (!(await feat.isOn('riderAktif'))) throw new HttpsError('failed-precondition', 'Rider Aktif belum diaktifkan oleh Pasukan MYRIDERKU.');
        return ops[op](uid, d, req);
      },
    },
  };
};
