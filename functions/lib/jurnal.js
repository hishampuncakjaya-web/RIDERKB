/* MYRIDERKU — Jurnal catatan bergu (double-entry), diterbitkan daripada lejar. Fungsi tulen; tiada akses pangkalan data.
   Setiap entri lejar menjadi satu pasangan debit/kredit, jadi jumlah debit SENTIASA sama dengan jumlah kredit.
   'pelanggan' = wang pelanggan yang dipegang (pesanan dalam proses, kredit, E-baucar) sebelum diagihkan. */
'use strict';
const AKAUN = {
  bank: ['Bank & gerbang bayaran', 'aset'], pelanggan: ['Wang pelanggan dipegang', 'liabiliti'], rider: ['Wallet Rider', 'liabiliti'], vendor: ['Wallet Kedai', 'liabiliti'], mentor: ['Wallet Affiliate', 'liabiliti'],
  belum: ['Hasil pengguna belum dikreditkan', 'liabiliti'], ganjaran: ['Ganjaran Affiliate menunggu', 'liabiliti'], keluar: ['Pengeluaran dalam proses', 'liabiliti'], perkeso: ['Caruman PERKESO Rider (amanah)', 'liabiliti'], pulang: ['Pulangan perlu dibayar', 'liabiliti'],
  h_komisen: ['Hasil penghantaran', 'hasil'], h_markup: ['Hasil barang kedai', 'hasil'], h_iklan: ['Hasil Iklan & Vendor Pro', 'hasil'], h_lain: ['Hasil lain', 'hasil'],
  k_gerbang: ['Kos gerbang bayaran', 'kos'], k_pindah: ['Kos pindahan bank', 'kos'], k_pulang: ['Pulangan aduan ditanggung MYRIDERKU', 'kos'], k_laras: ['Pelarasan Admin', 'kos'],
};
const MEMO = new Set(['rider_cash_collected', 'tb_baki_kredit', 'ebaucar_use']);

/** Satu entri lejar → [debit, kredit, sen positif] atau null (rekod sahaja). Kind tidak dikenali → 'asing'. */
function pasangan(id, e) {
  const n = +e.amountSen || 0, st = e.status, w = String(e.account || '').split(':')[0], adu = /^adu_/.test(id);
  if (!n || st === 'void' || MEMO.has(e.kind)) return null;
  const arah = (dr, cr) => (n >= 0 ? [dr, cr, n] : [cr, dr, -n]);            // arah bagi amaun positif
  const milik = e.applyTo ? (st === 'applied' ? w : 'belum') : null;
  switch (e.kind) {
    case 'payment_in': return arah('bank', 'pelanggan');
    case 'payment_fee_in': return arah('bank', 'h_lain');
    case 'kedaipro_in': return arah('bank', 'h_iklan');
    case 'gateway_cost': return arah('bank', 'k_gerbang');
    case 'withdraw_cost': return arah('bank', 'k_pindah');
    case 'ebaucar_in': return arah('bank', 'pelanggan');
    case 'ebaucar_caj': return arah('pelanggan', 'h_lain');
    case 'platform_fare': return arah('pelanggan', 'h_komisen');
    case 'platform_markup': return arah('pelanggan', 'h_markup');
    case 'rider_perkeso': return milik ? arah('perkeso', milik) : null;
    case 'perkeso_bayar': return ['perkeso', 'bank', Math.abs(n)];
    case 'refund_due': return [adu ? 'k_pulang' : 'pelanggan', 'pulang', Math.abs(n)];
    case 'refund_tutup': return ['pulang', adu ? 'k_pulang' : 'h_lain', Math.abs(n)];
    case 'payment_refund': return ['pulang', 'bank', Math.abs(n)];
    case 'tb_kredit_pulang': return ['pelanggan', 'bank', Math.abs(n)];
    case 'vendor_payout_manual': return ['pelanggan', 'bank', Math.abs(n)];
    case 'withdraw_paid': return ['keluar', 'bank', n];
    case 'withdraw_fee': return ['keluar', 'h_lain', n];
    case 'withdraw_hold': case 'withdraw_release': return st === 'applied' ? arah('keluar', w) : null;
    case 'admin_adjust': return st === 'applied' ? arah('k_laras', w) : null;
  }
  if (/^mentor_/.test(e.kind)) return ['reversed', 'rejected'].includes(st) ? arah('pelanggan', 'h_lain') : arah('pelanggan', st === 'applied' ? 'mentor' : 'ganjaran');
  if (e.kind === 'product_aff') return st === 'applied' ? arah('pelanggan', 'mentor') : null;    // ditolak daripada Kedai hanya apabila diluluskan
  if (['rider_earning', 'rider_tip', 'rider_commission_due', 'rider_markup_due', 'rider_vendor_pay', 'tb_item_rider', 'vendor_sale', 'vendor_cod_sale', 'vendor_markup_due', 'vendor_postage', 'vendor_aff_fee', 'wallet_topup'].includes(e.kind)) return milik ? arah('pelanggan', milik) : null;
  return 'asing';
}

/** Ringkasan jurnal: baki setiap akaun (positif = baki normal), untung rugi, entri yang tidak dikenali. */
function ringkas(lejar) {
  const dr = {}, cr = {}, asing = {}; let n = 0, D = 0, C = 0;
  for (const [id, e] of Object.entries(lejar || {})) {
    const p = e && pasangan(id, e); if (!p) continue;
    if (p === 'asing') { asing[e.kind] = (asing[e.kind] || 0) + 1; continue; }
    dr[p[0]] = (dr[p[0]] || 0) + p[2]; cr[p[1]] = (cr[p[1]] || 0) + p[2]; D += p[2]; C += p[2]; n++;
  }
  const baki = {}; for (const k of Object.keys(AKAUN)) { const debit = ['aset', 'kos'].includes(AKAUN[k][1]), v = (dr[k] || 0) - (cr[k] || 0); baki[k] = debit ? v : -v; }
  const jum = (t) => Object.keys(AKAUN).filter((k) => AKAUN[k][1] === t).reduce((a, k) => a + baki[k], 0);
  const hasil = jum('hasil'), kos = jum('kos'), aset = jum('aset'), liabiliti = jum('liabiliti');
  return { n, debit: D, kredit: C, baki, hasil, kos, untung: hasil - kos, aset, liabiliti, seimbang: D === C && aset === liabiliti + hasil - kos, asing };
}
module.exports = { AKAUN, pasangan, ringkas };
