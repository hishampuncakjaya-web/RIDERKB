/* MYRIDERKU — 🚀 Pusat Pelancaran Bandar (Admin sahaja). Kos sifar; baca sahaja; TIADA wang disentuh.
   Untuk setiap kawasan (senarai kawasan.js + settings/kawasan Admin), daripada data SEBENAR 30 hari:
     kedai diluluskan / buka sekarang · pesanan selesai (lokasi ambil/hantar dalam kawasan) · rider aktif
     (rider yang menyelesaikan pesanan di kawasan itu) · pelanggan unik · permintaan Kedai Dicari (lokasi dalam kawasan).
   Status: 🟢 SEDIA (≥10 kedai, ≥3 rider, ≥30 pesanan) · 🟡 HAMPIR (≥3 kedai / ≥1 rider / ≥5 permintaan) · 🔴 BELUM.
   Tindakan seterusnya dijana daripada jurang sebenar. Pesanan di luar semua kawasan dikumpul ke "Luar kawasan"
   dengan titik tengah anggaran — petunjuk kawasan baharu untuk didaftarkan di settings/kawasan.
   Cache bandar/cache 10 minit. Tiada nama pelanggan/rider didedahkan; kiraan sahaja. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const DAY = 864e5, CACHE = 10 * 60e3, UID = /^[A-Za-z0-9_-]{6,128}$/;
const OPEN = ['semakan', 'dicari', 'dijemput', 'mendaftar'];

module.exports = (db, requireAuth, isAdmin, deps) => {
  const { kawasan } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const geoOf = (p) => (p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && (+p.lat || +p.lng) ? { lat: +p.lat, lng: +p.lng, addr: p.addr || '' } : null);

  async function compute(now) {
    const A = await kawasan.areas(), areaOf = kawasan.areaOf;
    const from = now - 30 * DAY;
    const [vend, shops, cand, ordS] = await Promise.all([val('vendors'), val('vshops'), val('grow/cand'),
      db.ref('orders').orderByChild('createdAt').startAt(from - 30 * DAY).once('value').then((s) => s.val() || {})]);
    const Z = {}; const z = (k) => Z[k] || (Z[k] = { kedai: 0, buka: 0, pesanan: 0, rider: new Set(), pelanggan: new Set(), minta: 0, sokong: 0 });
    for (const k of Object.keys(A)) z(k);
    for (const [v, sh] of Object.entries(shops || {})) {
      const vd = (vend || {})[v]; if (!UID.test(v) || !sh || !vd || vd.approved !== true || vd.suspended === true || sh.suspended === true) continue;
      const a = areaOf(sh, A); if (!a) continue; z(a).kedai++; if (sh.open === true) z(a).buka++;
    }
    const out = { n: 0, lat: 0, lng: 0, pts: 0 };
    for (const o of Object.values(ordS)) {
      if (!o || o.status !== 'selesai') continue;
      const t = +((o.t && o.t.selesai) || o.createdAt || 0); if (t < from) continue;
      const g = geoOf(o.drop) || geoOf(o.pick); const a = g ? (areaOf(g, A) || (geoOf(o.pick) && areaOf(geoOf(o.pick), A))) : null;
      if (!a) { out.n++; if (g) { out.lat += g.lat; out.lng += g.lng; out.pts++; } continue; }
      const x = z(a); x.pesanan++; if (o.riderUid) x.rider.add(String(o.riderUid)); if (o.customerUid) x.pelanggan.add(String(o.customerUid));
    }
    for (const c of Object.values(cand || {})) {
      if (!c || !OPEN.includes(c.status)) continue;
      const g = geoOf(c.geo); const a = g ? areaOf(g, A) : null; if (!a) continue;
      z(a).minta++; z(a).sokong += Math.max(0, +((c.src || {}).supporters) || 0);
    }
    const rows = Object.entries(Z).map(([k, x]) => {
      const rider = x.rider.size, pel = x.pelanggan.size;
      const st = x.kedai >= 10 && rider >= 3 && x.pesanan >= 30 ? 'sedia' : (x.kedai >= 3 || rider >= 1 || x.minta >= 5 ? 'hampir' : 'belum');
      const next = [];
      if (x.kedai < 10) next.push('Daftar ' + (10 - x.kedai) + ' kedai lagi' + (x.minta ? ' (mulakan dengan ' + x.minta + ' kedai yang dicari pelanggan)' : ''));
      if (rider < 3) next.push('Rekrut ' + (3 - rider) + ' rider aktif lagi');
      if (x.kedai >= 3 && x.pesanan < 30) next.push('Galakkan pesanan: Flash Sale kedai + kongsi pautan kawasan');
      if (x.kedai && x.buka === 0) next.push('Tiada kedai buka sekarang — hubungi vendor');
      return { k, n: (A[k] && A[k].n) || k, st, kedai: x.kedai, buka: x.buka, pesanan: x.pesanan, rider, pelanggan: pel, minta: x.minta, sokong: x.sokong, next: next.slice(0, 3) };
    });
    const ord = { sedia: 0, hampir: 1, belum: 2 };
    rows.sort((p, q) => ord[p.st] - ord[q.st] || (q.pesanan + q.kedai * 3 + q.minta * 2) - (p.pesanan + p.kedai * 3 + p.minta * 2));
    const luar = { pesanan: out.n, pusat: out.pts ? { lat: +(out.lat / out.pts).toFixed(4), lng: +(out.lng / out.pts).toFixed(4) } : null };
    return { at: now, rows, luar, jumlah: { sedia: rows.filter((r) => r.st === 'sedia').length, hampir: rows.filter((r) => r.st === 'hampir').length, belum: rows.filter((r) => r.st === 'belum').length } };
  }

  const api = {};
  api.bandar = async (req) => {
    requireAuth(req);
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const now = Date.now(), d = req.data || {};
    if (d.op !== 'segar') { const c = await val('bandar/cache'); if (c && now - (+c.at || 0) < CACHE) return Object.assign({ ok: true }, JSON.parse(c.j)); }
    const r = await compute(now);
    await db.ref('bandar/cache').set({ at: now, j: JSON.stringify(r) });
    return Object.assign({ ok: true }, r);
  };
  return { api, compute };
};
