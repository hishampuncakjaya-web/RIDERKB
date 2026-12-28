/* MYRIDERKU — Baki kedai yang MASIH perlu dibayar secara manual (Admin & Vendor guna kiraan yang sama).
   Satu jualan hanya ada SATU laluan bayaran:
     tunai           → kedai sudah menerima wang (terus, atau ke wallet kedai semasa Rider ambil barang)
     online + kiraan → masuk melalui wallet kedai (settlement)
     online lama     → bayaran manual (💸) — ini sahaja yang dikira "belum dibayar" */
(function (g) {
  'use strict';
  var r2 = function (n) { return Math.round((+n || 0) * 100) / 100; };
  function siap(o) { return (o.t && +o.t.selesai) || +o.createdAt || 0; }
  function sub(o) { return o.sub != null ? +o.sub || 0 : Object.values(o.items || {}).reduce(function (a, i) { return a + (+i.p || 0) * (+i.q || 0); }, 0); }
  function laluan(o) {
    if (!o || o.status !== 'selesai') return '';
    if (o.pay === 'cash') return 'tunai';
    if (o.settlement && o.settlement.version) return o.settlement.mode === 'online' ? 'wallet' : 'tunai';
    return o.paymentStatus === 'unpaid' ? 'belum-bayar' : 'manual';
  }
  /** last = masa bayaran manual terakhir. net/n/tot/upto: perlu dibayar manual. tunggu: jualan online belum masuk wallet. */
  function kira(list, last) {
    var x = { net: 0, tot: 0, n: 0, upto: 0, tunggu: 0 };
    (list || []).forEach(function (o) {
      var l = laluan(o), t = o ? siap(o) : 0;
      if (l === 'wallet' && o.settlement.wallet === false) x.tunggu += sub(o);
      if (l !== 'manual' || !(t > (last || 0))) return;
      x.net += sub(o); x.tot += +o.total || 0; x.n++; x.upto = Math.max(x.upto, t);
    });
    x.net = r2(x.net); x.tot = r2(x.tot); x.tunggu = r2(x.tunggu); return x;
  }
  var api = { laluan: laluan, kira: kira };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.MRKBakiKedai = api;
})(typeof window !== 'undefined' ? window : this);
