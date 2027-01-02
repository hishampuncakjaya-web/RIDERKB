/* MYRIDERKU — 📱 Kad QR Saya: data awam untuk halaman imbasan qr.html. KIRAAN SAHAJA (tiada nama, uid atau lokasi individu).
   kedai = kedai aktif (tidak digantung), buka = sedang buka, dekat = buka dalam 10 km dari pengimbas (jika lokasi dikongsi),
   rider = rider standby dalam 8 km (hanya jika suis riderStandby AKTIF). Suis Admin: kadQr (lalai MATI). Tiada wang disentuh. */
'use strict';
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
module.exports = (db, deps) => {
  const { feat } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const api = {};
  api.kadQr = async (req) => {
    const d = req.data || {};
    if (!(feat && await feat.isOn('kadQr'))) return { ok: true, enabled: false };
    const lat = +d.lat, lng = +d.lng, p = Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const shops = (await val('vshops')) || {}; let kedai = 0, buka = 0, dekat = 0;
    for (const s of Object.values(shops)) {
      if (!s || s.suspended === true || s.archived === true || !s.name) continue; kedai++;
      if (s.open === true) { buka++; if (p && s.lat != null && km(lat, lng, +s.lat, +s.lng) <= 10) dekat++; }
    }
    let rider = null;
    if (p && await feat.isOn('riderStandby')) { const now = Date.now(); rider = Object.values((await val('standby/r')) || {}).filter((x) => x && +x.until > now && km(lat, lng, +x.lat, +x.lng) <= 8).length; }
    const code = String(d.ref || '').toUpperCase(), sah = /^[A-Z0-9]{4,16}$/.test(code) && !!(await val('refCodes/' + code));
    return { ok: true, enabled: true, kedai, buka, dekat: p ? dekat : null, rider, sah };
  };
  return { api };
};
