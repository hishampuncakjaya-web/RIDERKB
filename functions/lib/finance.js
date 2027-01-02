/* MYRIDERKU — formula kewangan rasmi Pengasas (V93). Fungsi tulen, tiada akses database.
   Semua pengiraan dalam SEN (integer) untuk mengelak ralat titik terapung; jumlah bahagian SENTIASA = jumlah asal.

   Tambang penghantaran (fare):
     Rider 79% · MYRIDERKU 19% · Pembimbing Customer 2% jika layak.
     Tiada Pembimbing layak → Rider 79% · MYRIDERKU 21% · Pembimbing 0%.
     (Dis 2026, 'ganti bila kosong'): jika pelanggan tiada Affiliate layak, 2% itu diberi kepada Affiliate yang menjemput Rider
     (settle.js, kind mentor_rider_fare_2pct). Pecahan 79/19/2 tidak berubah; hanya penerima 2% yang diganti.
   Caj hujan: diasingkan daripada tambang, 100% Rider.
   Tip: 100% Rider.
   Marketplace: bahagian MYRIDERKU = markup platform (+ caj pesanan kecil).
     Pembimbing Vendor 10% dan Pembimbing Customer 5% DARIPADA bahagian MYRIDERKU (maksimum 15%).
     Vendor menerima harga penuh produk (dasar 'vendor_full_price_plus_platform_markup_v1').

   KEPUTUSAN TERBUKA (tidak diputuskan di sini — lihat laporan):
     - Caj kereta (+RM10) dianggap sebahagian tambang (seperti kod LIVE), jadi tertakluk 79/19/2. D5.
     - Syarat "layak" Pembimbing: dikawal oleh pemanggil (eligibleMentor); ganjaran direkod 'pending' dan memerlukan kelulusan Admin. D7. */
'use strict';

const FORMULA_VERSION = 'founder-2026-12-v1';
const RATES = Object.freeze({ rider: 79, platform: 19, mentor: 2, mkVendorMentor: 10, mkCustomerMentor: 5 });

const toSen = (rm) => {
  const n = Number(rm);
  if (!Number.isFinite(n) || n < 0 || n > 1e6) throw new Error('Nilai wang tidak sah: ' + rm);
  return Math.round(n * 100);
};
const toRm = (sen) => Math.round(sen) / 100;
const pct = (sen, p) => Math.floor((sen * p) / 100); // bulat ke bawah; baki sen pergi kepada MYRIDERKU

/** Tambang asas: RM5 bagi 5 KM pertama + RM1/KM tambahan (+RM10 kereta). Kekal sama seperti kod LIVE. */
function deliveryFare(km, vehicle) {
  const k = Number(km);
  if (!Number.isFinite(k) || k <= 0 || k > 250) throw new Error('Jarak tidak sah');
  return toRm(toSen(5 + Math.max(0, k - 5) + (vehicle === 'Kereta' ? 10 : 0)));
}

/**
 * Pecahan bagi satu penghantaran.
 * @param {{fare:number, rainFee?:number, tip?:number, eligibleMentor?:boolean}} p  nilai dalam RM
 * @returns pecahan dalam SEN + RM, serta jumlah dibayar Customer.
 */
function splitDelivery(p) {
  const fare = toSen(p.fare), rain = toSen(p.rainFee || 0), tip = toSen(p.tip || 0);
  const riderFare = pct(fare, RATES.rider);
  const mentor = p.eligibleMentor ? pct(fare, RATES.mentor) : 0;
  const platform = fare - riderFare - mentor;               // 19% (+2% jika tiada Pembimbing) + baki pembundaran
  const rider = riderFare + rain + tip;
  const out = {
    version: FORMULA_VERSION,
    sen: { fare, rain, tip, customerTotal: fare + rain + tip, rider, riderFare, platform, mentor },
  };
  out.rm = Object.fromEntries(Object.entries(out.sen).map(([k, v]) => [k, toRm(v)]));
  if (out.sen.rider + out.sen.platform + out.sen.mentor !== out.sen.customerTotal) throw new Error('Pecahan tidak seimbang');
  return out;
}

/**
 * Pecahan bagi pesanan marketplace (tidak termasuk upah penghantaran, yang dipecah oleh splitDelivery).
 * @param {{sub:number, markup:number, small?:number, vendorMentor?:boolean, customerMentor?:boolean}} p
 */
function splitMarketplace(p) {
  const sub = toSen(p.sub), markup = toSen(p.markup), small = toSen(p.small || 0);
  const share = markup + small;                              // bahagian MYRIDERKU
  const vendorMentor = p.vendorMentor ? pct(share, RATES.mkVendorMentor) : 0;
  const customerMentor = p.customerMentor ? pct(share, RATES.mkCustomerMentor) : 0;
  const platform = share - vendorMentor - customerMentor;
  const out = {
    version: FORMULA_VERSION,
    sen: { sub, markup, small, customerTotal: sub + share, vendor: sub, platformShare: share, platform, vendorMentor, customerMentor },
  };
  out.rm = Object.fromEntries(Object.entries(out.sen).map(([k, v]) => [k, toRm(v)]));
  if (out.sen.vendor + out.sen.platform + out.sen.vendorMentor + out.sen.customerMentor !== out.sen.customerTotal) throw new Error('Pecahan marketplace tidak seimbang');
  if (vendorMentor + customerMentor > pct(share, 15)) throw new Error('Ganjaran melebihi 15%');
  return out;
}

/** Caj pengeluaran ditanggung pemohon: jumlah bersih = amaun - caj. */
function withdrawalNet(amountRm, feeRm) {
  const a = toSen(amountRm), f = toSen(feeRm || 0);
  if (f >= a) throw new Error('Caj melebihi amaun');
  return { sen: { amount: a, fee: f, net: a - f }, rm: { amount: toRm(a), fee: toRm(f), net: toRm(a - f) } };
}

/** Formula B berkuat kuasa untuk pesanan ini? (sebab jika tidak). Pesanan lama ikut tarikh aktif Admin; pesanan baharu sentiasa Formula B.
    SEMUA_B: mulai tarikh ini setiap pesanan kedai / penghantaran bertanda Formula B diselesaikan walaupun tarikh aktif belum ditetapkan. */
const SEMUA_B = Date.UTC(2027, 0, 2, 16);
function kuatkuasa(o, cfg) {
  const mula = Number(cfg && cfg.formulaStart) || 0, dibuat = Number(o && o.createdAt) || 0;
  if (mula && dibuat >= mula) return '';
  if (o && o.formula === FORMULA_VERSION && dibuat >= SEMUA_B) return '';
  return mula ? 'before-formula-start' : 'formula-not-active';
}

module.exports = { kuatkuasa, SEMUA_B, FORMULA_VERSION, RATES, toSen, toRm, deliveryFare, splitDelivery, splitMarketplace, withdrawalNet };
