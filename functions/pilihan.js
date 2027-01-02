/* 🎨 Saiz & Warna Produk (suis pilihanProduk, MATI lalai). Setiap pilihan berharga SAMA: modul ini tidak menyentuh harga, markup, stok atau wallet.
   vmenu/<vendor>/<item>.pl = [{ n: 'Saiz', o: ['S','M','L'] }, { n: 'Warna', o: [...] }]  (maks 2 kumpulan, 12 pilihan)
   Pesanan: d.pilih = { <idItem>: [['M','Merah'], ['L','Hitam'], …] } — satu baris bagi setiap unit → items.iN.pl = '1× M / Merah, 1× L / Hitam' */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

const kumpulan = (m) => {
  const a = m && m.pl ? (Array.isArray(m.pl) ? m.pl : Object.values(m.pl)) : [];
  return a.slice(0, 2).map((g) => ({ n: clean(g && g.n, 20) || 'Pilihan', o: Object.values((g && g.o) || {}).slice(0, 12).map((x) => clean(x, 20)).filter(Boolean) })).filter((g) => g.o.length);
};

/** Sahkan pilihan terhadap menu semasa dan tulis teks pilihan pada item. Item tanpa pilihan daripada pelanggan (app versi lama,
    pesanan berulang) tetap diterima dengan tanda jelas supaya kedai bertanya dahulu. */
function pakai(menu, items, pilih) {
  const P = pilih && typeof pilih === 'object' ? pilih : {}, guna = {};
  Object.values(items).forEach((x) => {
    const G = kumpulan(menu[x.id]); if (!G.length) return;
    const nama = G.map((g) => g.n).join(' & '), ada = Object.prototype.hasOwnProperty.call(P, x.id) ? P[x.id] : null;
    if (ada == null) { x.pl = '⚠️ ' + nama + ' belum dipilih, sila tanya pelanggan'; return; }
    const L = Array.isArray(ada) ? ada : Object.values(ada), dari = guna[x.id] || 0, kira = new Map();
    guna[x.id] = dari + x.q;
    if (L.length > 200 || L.length < dari + x.q) throw new HttpsError('invalid-argument', 'Pilih ' + nama + ' untuk setiap "' + clean(x.n, 40) + '" dahulu ya 🤍');
    L.slice(dari, dari + x.q).forEach((s) => {
      const S = Array.isArray(s) ? s : Object.values(s || {});
      const t = G.map((g, i) => { const v = clean(S[i], 20); if (!g.o.includes(v)) throw new HttpsError('failed-precondition', 'Pilihan ' + g.n + ' untuk "' + clean(x.n, 40) + '" baru sahaja berubah. Sila pilih semula ya 🤍'); return v; }).join(' / ');
      kira.set(t, (kira.get(t) || 0) + 1);
    });
    x.pl = [...kira].map(([t, n]) => n + '× ' + t).join(', ').slice(0, 300);
  });
}
module.exports = { kumpulan, pakai };
