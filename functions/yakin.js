/* ✅ BUKTI KEPERCAYAAN — data SEBENAR sahaja untuk membina keyakinan pengguna. Suis Admin: buktiPercaya (MATI lalai).
   op 'stat'  (awam): kedai disahkan aktif, rider lulus KYC, pesanan selesai bulan ini, masa balas Chat Admin (median),
                      jaminan yang sedang aktif. Setiap angka DISEMBUNYIKAN jika belum mencapai ambang (elak gambaran salah).
                      Cache 30 minit di publik/bukti (pelayan sahaja).
   op 'kedai' (awam): { sah } — vendor diluluskan Admin & tidak digantung.
   op 'rider' (pelanggan pesanan sahaja): { kyc } — rider pesanan ini lulus pengesahan identiti (kyc/{uid}/status = approved).
   Tiada wang, komisen atau data peribadi didedahkan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MIN = 60e3, CACHE = 30 * MIN, HARI = 864e5;
const AMBANG = { kedai: 10, rider: 5, pesanan: 30, balas: 5 };
const ID = /^[A-Za-z0-9_-]{6,40}$/;

module.exports = (db, deps) => {
  const feat = () => (deps && (typeof deps.feat === 'function' ? deps.feat() : deps.feat)) || null;
  const now = (deps && deps.now) || (() => Date.now());
  const on = async () => { const f = feat(); return !!(f && await f.isOn('buktiPercaya').catch(() => false)); };
  const val = async (p) => (await db.ref(p).once('value')).val();
  const awalBulan = (t) => { const d = new Date(t + 8 * 36e5); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 8 * 36e5; };   // MYT

  async function kira() {
    const t = now(), mula = awalBulan(t);
    const [vendors, shops, riders, kyc, orders, vorders, sup] = await Promise.all(['vendors', 'vshops', 'riders', 'kyc', 'orders', 'vorders', 'support/t'].map(val));
    let kedai = 0; for (const [u, v] of Object.entries(vendors || {})) if (v && v.approved === true && v.suspended !== true && shops && shops[u] && shops[u].suspended !== true) kedai++;
    let rider = 0; for (const [u, r] of Object.entries(riders || {})) if (r && r.approved === true && r.suspended !== true && kyc && kyc[u] && kyc[u].status === 'approved') rider++;
    let pesanan = 0;
    for (const o of Object.values(orders || {})) if (o && !o.marketplace && o.status === 'selesai' && Number((o.t || {}).selesai || o.completedAt || 0) >= mula) pesanan++;
    for (const L of Object.values(vorders || {})) for (const o of Object.values(L || {})) if (o && o.status === 'selesai' && Number((o.t || {}).selesai || o.updatedAt || 0) >= mula) pesanan++;   // pesanan kedai dikira sekali (vorders); orders.marketplace tidak dikira semula
    /* masa balas: dari mesej pengguna pertama yang belum dijawab → balasan Admin pertama, 30 hari lalu */
    const D = [];
    for (const th of Object.values(sup || {})) {
      const m = Object.values((th && th.m) || {}).filter((x) => x && Number(x.at) > t - 30 * HARI).sort((a, b) => a.at - b.at);
      let tunggu = null;
      for (const x of m) { if (x.from === 'user') { if (tunggu == null) tunggu = +x.at; } else if (x.from === 'admin' && tunggu != null) { D.push(Math.min(+x.at - tunggu, 24 * 60 * MIN)); tunggu = null; } }
    }
    D.sort((a, b) => a - b);
    const med = D.length ? D[Math.floor(D.length / 2)] : null;
    const f = feat(), J = {};
    for (const k of ['jaminanTepat', 'pusatTuntutan', 'bayaranOnline', 'cegahTuntutan']) J[k] = !!(f && await f.isOn(k).catch(() => false));
    return {
      at: t,
      kedai: kedai >= AMBANG.kedai ? kedai : null,
      rider: rider >= AMBANG.rider ? rider : null,
      pesanan: pesanan >= AMBANG.pesanan ? pesanan : null,
      balasMin: D.length >= AMBANG.balas ? Math.max(1, Math.round(med / MIN)) : null,
      jaminan: J
    };
  }

  const api = {};
  api.bukti = async (req) => {
    const d = (req && req.data) || {}, op = String(d.op || 'stat');
    if (!(await on())) return { enabled: false };
    if (op === 'stat') {
      const c = await val('publik/bukti');
      if (c && now() - Number(c.at || 0) < CACHE) return Object.assign({ enabled: true }, c);
      const s = await kira(); await db.ref('publik/bukti').set(JSON.parse(JSON.stringify(s)));
      return Object.assign({ enabled: true }, s);
    }
    if (op === 'kedai') {
      const v = String(d.v || ''); if (!ID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const [x, s] = await Promise.all([val('vendors/' + v), val('vshops/' + v)]);
      return { enabled: true, sah: !!(x && x.approved === true && x.suspended !== true && s && s.suspended !== true) };
    }
    if (op === 'rider') {
      const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'Sila log masuk.');
      const id = String(d.orderId || ''); if (!ID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = await val('orders/' + id);
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Hanya pelanggan pesanan ini.');
      if (!o.riderUid) return { enabled: true, kyc: false };
      const st = await val('kyc/' + o.riderUid + '/status');
      return { enabled: true, kyc: st === 'approved' };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, kira };
};
