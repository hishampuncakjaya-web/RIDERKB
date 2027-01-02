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
/** Had jarak satu perjalanan (arahan Pengasas 2 Jan 2027): Rider tidak membawa terlalu jauh. Sama dengan HAD_MOTOR / HAD_KERETA dalam app. */
const HAD = { Motor: 30, Kereta: 60 };
const ayatJauh = (v) => (v === 'Motor' ? 'Motor membawa sehingga ' + HAD.Motor + ' km sahaja supaya Rider selamat di jalan 🤍 Pilih Kereta atau tempat yang lebih dekat.' : 'Perjalanan ini terlalu jauh untuk seorang Rider (had ' + HAD.Kereta + ' km) 🤍 Rider boleh ambil barang anda dan serahkan di kaunter pos berdekatan.');
/* 🛣️ Semakan jarak jalan (suis semakJarak): server tanya laluan sendiri daripada peta percuma yang sama dengan app. */
const HOS = ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
const net = { fetch: null };   // ujian sahaja: gantikan fetch
async function jalanKm(a, b) {
  const f = net.fetch || (typeof fetch === 'function' ? fetch : null);
  if (!f) return null;
  const q = Number(a.lng) + ',' + Number(a.lat) + ';' + Number(b.lng) + ',' + Number(b.lat) + '?overview=false';
  for (const h of HOS) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 2500);
    try {
      const j = await (await f(h + q, { signal: ctl.signal, headers: { 'User-Agent': 'MYRIDERKU/1.0' } })).json();
      const m = j && j.routes && j.routes[0] && Number(j.routes[0].distance);
      if (m > 0) return Math.round(m / 100) / 10;
    } catch (_) { /* cuba pelayan peta seterusnya */ } finally { clearTimeout(t); }
  }
  return null;
}
/** Tolak bila jarak daripada telefon menjadikan upah lebih murah > RM0.50 berbanding jarak jalan. Harga TIDAK dinaikkan senyap:
 *  pelanggan lihat angka baharu dan sahkan sendiri. Peta tidak menjawab → cara lama kekal (pulang tanpa ralat). */
async function semakJalan({ km, a, b, vehicle, upah, maks, HttpsError }) {
  const jalan = await jalanKm(a, b);
  if (!jalan || jalan <= km) return;
  if (jalan > (maks || 250)) throw new HttpsError('failed-precondition', 'Jarak jalan sebenar ialah ' + jalan.toFixed(1) + ' km. ' + ayatJauh(vehicle));   // dahulu dilepaskan tanpa semakan
  const baru = upah(jalan, vehicle);
  if (baru - upah(km, vehicle) <= 0.5) return;
  throw new HttpsError('failed-precondition', 'Bukan salah anda 🤍 Jarak jalan sebenar ialah ' + jalan.toFixed(1) + ' km, jadi upah rider RM' + baru.toFixed(2) + '. Sila semak semula sebelum menghantar.', { kmBaru: jalan, upah: baru });
}
module.exports = { HAD, ayatJauh, lurusKm, kmSah, jalanKm, semakJalan, net };
