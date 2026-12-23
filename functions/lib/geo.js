/* MYRIDERKU — jarak garis lurus (km). Jarak jalan SENTIASA ≥ garis lurus, jadi ia lantai selamat untuk jarak yang dihantar klien. */
'use strict';
function lurusKm(a, b) {
  const la1 = Number(a && a.lat), lo1 = Number(a && a.lng), la2 = Number(b && b.lat), lo2 = Number(b && b.lng);
  if (![la1, lo1, la2, lo2].every(Number.isFinite)) return 0;
  const R = 6371, t = Math.PI / 180, x = Math.sin((la2 - la1) * t / 2) ** 2 + Math.cos(la1 * t) * Math.cos(la2 * t) * Math.sin((lo2 - lo1) * t / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
/** Jarak untuk tambang: tidak kurang daripada garis lurus (dibundar ke atas 0.1 km). Pulangkan { km, laras } — laras bila klien hantar lebih pendek. */
function kmSah(clientKm, a, b) {
  const lurus = Math.ceil(lurusKm(a, b) * 10) / 10, c = Math.round(Number(clientKm) * 10) / 10;
  return lurus > c ? { km: lurus, laras: { klien: c, lurus } } : { km: c, laras: null };
}
module.exports = { lurusKm, kmSah };
