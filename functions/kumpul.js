/* MYRIDERKU — 🧺 Hantar Berkumpulan (kos sifar, tiada perubahan wang).
   Bila pesanan baharu diambil dari lokasi yang SAMA (≤ 300 m) dengan job seorang Rider yang masih di peringkat 'diterima'
   (belum ambil barang), pesanan itu ditawarkan DAHULU kepada Rider itu (tempoh eksklusif biasa 60 saat). Jika Rider menolak
   atau tiada jawapan, pesanan dibuka kepada semua seperti biasa.
   Adil untuk semua pihak:
   - Pelanggan: hanya jika lencongan untuk pelanggan yang dihantar kedua ≤ 2 km (laluan terbaik dipilih); tambang TIDAK berubah.
   - Rider: setiap job dibayar penuh seperti biasa (dua upah, satu perjalanan ke kedai). Maksimum 2 job aktif ketika suis HIDUP.
   - Vendor/MYRIDERKU: tiada perubahan formula, komisen, wallet atau settlement.
   Suis Admin: hantarBerkumpulan (lalai MATI). */
'use strict';
const PICK_KM = 0.3, DETOUR_KM = 2, MAX_AGE = 45 * 60e3, MAX_ACTIVE = 2;
const hav = (a, b) => { const R = 6371, t = (x) => x * Math.PI / 180, dLa = t(b.lat - a.lat), dLo = t(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const pt = (p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) ? { lat: +p.lat, lng: +p.lng } : null;

/** Lencongan minimum (km) untuk pelanggan yang dihantar kedua, dengan memilih susunan hantar terbaik. */
function lencong(pick, a, b) {
  const pa = hav(pick, a), pb = hav(pick, b), ab = hav(a, b);
  return Math.min(pa + ab - pb, pb + ab - pa);
}

/** Bilangan job aktif (diterima/diambil) setiap Rider. */
async function aktif(db) {
  const [d, m] = await Promise.all(['diterima', 'diambil'].map((s) => db.ref('orders').orderByChild('status').equalTo(s).once('value').then((x) => x.val() || {})));
  const n = {}; for (const o of Object.values(Object.assign({}, m, d))) if (o && o.riderUid) n[o.riderUid] = (n[o.riderUid] || 0) + 1;
  return { n, diterima: d };
}

/** Rider yang layak menerima pesanan ini sebagai job berkumpulan: [[uid, refPertama, lencongKm]] (terbaik dahulu, maks 2). */
async function pilih(db, orderId, order, eligible) {
  const p = pt(order.pick), q = pt(order.drop); if (!p || !q) return [];
  const { n, diterima } = await aktif(db), now = Date.now(), out = [];
  for (const [id, a] of Object.entries(diterima)) {
    if (id === orderId || !a || !a.riderUid || !eligible.has(a.riderUid) || (n[a.riderUid] || 0) >= MAX_ACTIVE) continue;
    const ap = pt(a.pick), ad = pt(a.drop); if (!ap || !ad || a.t && a.t.diambil) continue;
    if (now - Number((a.t && a.t.diterima) || a.createdAt || 0) > MAX_AGE) continue;
    if (hav(ap, p) > PICK_KM) continue;
    const L = lencong(p, ad, q); if (L > DETOUR_KM) continue;
    out.push([a.riderUid, String(a.ref || id).slice(0, 40), Math.round(L * 10) / 10]);
  }
  const seen = new Set();
  return out.sort((x, y) => x[2] - y[2]).filter(([u]) => !seen.has(u) && seen.add(u)).slice(0, 2);
}

/** acceptOrder (suis HIDUP): had 2 job aktif seorang Rider. */
async function penuh(db, uid) {
  const L = (await db.ref('orders').orderByChild('riderUid').equalTo(uid).once('value')).val() || {};
  return Object.values(L).filter((o) => o && (o.status === 'diterima' || o.status === 'diambil')).length >= MAX_ACTIVE;
}

module.exports = { pilih, penuh, lencong, MAX_ACTIVE, DETOUR_KM };
