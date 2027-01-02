/* MYRIDERKU — 🧑‍💼 Tindakan Admin ke atas SATU pesanan (callable `penjaga` {op:'tugas'|'status'|'padam', orderId}).
   Menggantikan tulisan terus dari admin.html, supaya wang sentiasa ikut status:
     tugas  : sama syarat wang seperti Rider menerima sendiri (bayaran disahkan, baki dikunci; kunci Rider lama dilepaskan).
     status : diambil/selesai melalui aliran Rider sebenar (escrow, komisen, settlement SEDIA ADA); batal melepaskan kunci & memulangkan
              bayaran online ke senarai "Perlu Dipulangkan"; baru melepaskan Rider dan menawarkan semula.
     padam  : hanya pesanan ditutup yang tiada kesan wang.
   Tiada formula, kadar atau harga di sini. Setiap tindakan direkod dalam adminAudit. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const kunci = require('./lib/kunci'), { tx } = require('./lib/tx');
const FINAL = ['selesai', 'batal', 'dibatalkan', 'tolak', 'ditolak'], AWAL = ['baru', 'semakan_admin', 'jadual'];
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
const gagal = (m) => { throw new HttpsError('failed-precondition', m); };

module.exports = (db, w) => {
  const api = {}, val = async (p) => (await db.ref(p).once('value')).val();
  const kedai = async (id, o) => { const m = o && o.marketplace; return m && m.vendorUid ? val('vorders/' + m.vendorUid + '/' + (m.oid || id)) : null; };
  const dibayar = (o, vo) => o.paymentStatus === 'paid' || !!(vo && vo.paymentStatus === 'paid');
  const bergerak = (o) => (o.vendorPaidAt ? 'Kedai sudah dibayar dari wallet Rider. Perlu semakan wang dahulu.' : o.tb && o.tb.resit ? 'Rider sudah membeli barang (ada resit). Perlu semakan wang dahulu.' : null);
  /** Ubah satu pesanan sahaja (lib/kunci.js). f(o, vo, now, lepas) pulangkan sebab gagal, atau null jika berjaya. */
  async function ubah(id, f) {
    const vo = await kedai(id, await val('orders/' + id));
    const r = await kunci.ubah(db, id, (o, now, lepas) => f(o, vo, now, lepas));
    if (r.sebab) gagal(r.sebab === 'not-found' ? 'Pesanan tidak ditemui.' : r.sebab);
    return { o: r.order, vo };
  }
  const audit = (action, id, by, x) => db.ref('adminAudit').push(Object.assign({ action, ref: id, by, at: Date.now() }, x));

  async function tugas(id, rid, by) {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(rid)) throw new HttpsError('invalid-argument', 'Pilih Rider dahulu.');
    const o0 = await val('orders/' + id);
    if (o0 && o0.vehicle === 'Kereta' && await w.isOn('kenderaanKereta') && (await val('kenderaan/' + rid)) !== 'Kereta') gagal('Pesanan ini perlukan kereta. Pilih pemandu kereta yang sudah disahkan.');
    let lama = null;
    const semak = (o, vo) => {
      if (![...AWAL, 'diterima', 'diambil'].includes(o.status)) return 'Pesanan ini sudah ditutup.';
      if (o.riderUid === rid && !AWAL.includes(o.status)) return 'Rider ini sudah memegang pesanan ini.';
      if (o.payHold || (o.pay === 'online' && !dibayar(o, vo))) return 'Bayaran pelanggan belum disahkan. Sahkan bayaran dahulu, kemudian tugaskan Rider.';
      if (o.customerUid && o.customerUid === rid) return 'Rider tidak boleh menghantar pesanan akaun sendiri.';
      return null;
    };
    const layak = (r) => (!r || r.approved !== true || r.suspended === true ? 'Rider ini belum diluluskan atau sedang digantung.' : null);
    const jumlah = (o) => (o.pay === 'cash' ? r2(o.need) : 0);
    const sudah = (o) => (o.walletReservedBy === rid && !o.walletReservationReleased ? r2(o.walletReservedAmount != null ? o.walletReservedAmount : o.need) : 0);
    if (!o0) gagal('Pesanan tidak ditemui.');
    const r0 = await val('riders/' + rid), x0 = semak(o0, await kedai(id, o0)) || layak(r0) || bergerak(o0); if (x0) gagal(x0);
    /* 1) Kunci baki Rider baharu dahulu; 2) tuntut pesanan. Jika langkah 2 gagal, kunci tadi dilepaskan semula. */
    const need = jumlah(o0), ada = sudah(o0), rRef = db.ref('riders/' + rid);
    if (o0.pay === 'cash') {
      let x = null;
      await tx(rRef, (r) => {
        if (r === null) { x = layak(null); return r; }
        x = layak(r); if (x) return;
        const held = r2(r.walletReserved);
        if (r2(r.wallet) - r2(held - ada) < need) { x = 'Baki wallet Rider tidak mencukupi untuk pesanan tunai ini (perlu RM' + need.toFixed(2) + '). Pilih Rider lain atau minta Rider top up.'; return; }
        if (need > 0) r.walletReserved = r2(held + need);
        return r;
      });
      if (x) gagal(x);
    }
    try {
      await ubah(id, (o, vo, now, lepas) => {
        const b = semak(o, vo) || bergerak(o); if (b) return b;
        if (o.pay !== o0.pay || jumlah(o) !== need || sudah(o) !== ada) return 'Pesanan baru sahaja berubah. Cuba sekali lagi.';
        lama = o.riderUid || null; kunci.lepasSemua(o, now, lepas);
        if (need > 0) { o.walletReservedBy = rid; o.walletReservedAmount = need; o.walletReservationReleased = false; o.walletReservationReleasedAt = null; }
        o.riderUid = rid; o.riderName = s(r0.name, 80); o.riderPhone = s(r0.phone, 24); o.riderPlate = s(r0.plate, 24); o.riderKend = null; o.riderLoc = null;
        if (AWAL.includes(o.status)) { o.status = 'diterima'; o.t = Object.assign({}, o.t || {}, { diterima: now }); }
        return null;
      });
    } catch (e) {
      /* HttpsError = tuntutan pasti TIDAK berlaku → lepaskan semula. Ralat sambungan = tidak pasti → baki kekal dikunci (selamat) dan Penjaga memaparkannya. */
      if (need > 0 && e instanceof HttpsError) await tx(rRef, (r) => { if (r === null) return r; r.walletReserved = Math.max(0, r2(r2(r.walletReserved) - need)); return r; });
      throw e;
    }
    await audit('tugas_rider', id, by, { rider: rid, dari: lama });
    await w.clear(id).catch(() => {});
    return { ok: true, orderId: id, status: await val('orders/' + id + '/status') };
  }

  async function status(id, ke, sebab, by) {
    const o0 = await val('orders/' + id); if (!o0) gagal('Pesanan tidak ditemui.');
    if (o0.status === ke) return { ok: true, orderId: id, status: ke };
    if (FINAL.includes(o0.status)) gagal('Pesanan ini sudah ditutup. Statusnya tidak boleh diubah supaya rekod wang kekal betul.');
    if (ke === 'diterima') gagal('Pilih Rider di "Tugaskan rider". Status akan bertukar sendiri.');
    if (ke === 'diambil' || ke === 'selesai') {
      if (!o0.riderUid) gagal('Tugaskan Rider dahulu.');
      if (!['diterima', 'diambil'].includes(o0.status)) gagal('Tugaskan Rider dahulu.');
      if (o0.pay === 'online') {
        const m = o0.marketplace && o0.marketplace.vendorUid ? await val('vorders/' + o0.marketplace.vendorUid + '/' + (o0.marketplace.oid || id)) : null;
        if (!dibayar(o0, m)) gagal('Bayaran pelanggan belum disahkan. Sahkan bayaran dahulu.');
      }
      if (o0.status === 'diterima') await w.rider(o0.riderUid, { orderId: id, action: 'pickup' });
      if (ke === 'selesai') await w.rider(o0.riderUid, { orderId: id, action: 'complete', cashConfirmed: true });
      await audit('status_pesanan', id, by, { dari: o0.status, ke });
      return { ok: true, orderId: id, status: ke };
    }
    if (ke === 'baru') {
      await ubah(id, (o, vo, now, lepas) => {
        if (!['diterima', 'semakan_admin'].includes(o.status)) return 'Hanya pesanan yang belum diambil boleh ditawarkan semula.';
        const b = bergerak(o); if (b) return b;
        kunci.lepasSemua(o, now, lepas);
        for (const k of ['riderUid', 'riderName', 'riderPhone', 'riderPlate', 'riderKend', 'riderLoc', 'walletReservedBy', 'walletReservedAmount', 'walletReservationReleased', 'walletReservationReleasedAt']) o[k] = null;
        o.status = 'baru'; o.t = Object.assign({}, o.t || {}, { baru: now }); return null;
      });
      await audit('status_pesanan', id, by, { dari: o0.status, ke });
      const o = await val('orders/' + id); if (o && !o.payHold) await w.offer(id, o).catch(() => {});
      return { ok: true, orderId: id, status: ke };
    }
    if (ke !== 'batal') throw new HttpsError('invalid-argument', 'Status tidak sah.');
    const nota = s(sebab, 200).trim(); if (nota.length < 5) throw new HttpsError('invalid-argument', 'Tulis sebab ringkas (sekurang-kurangnya 5 huruf).');
    let bebas = 0;
    const hasil = await ubah(id, (o, vo, now, lepas) => {
      if (FINAL.includes(o.status)) return 'Pesanan ini sudah ditutup.';
      const b = bergerak(o); if (b) return b;
      if (o.marketplace && +o.marketplace.parts > 1) return 'Pesanan pukal berbilang Rider perlu disemak satu demi satu.';
      if (vo && (vo.status === 'selesai' || vo.settlement)) return 'Kedai sudah menyerahkan barang dan jualan sudah dikira. Perlu semakan wang dahulu.';
      for (const x of [o, vo]) if (x && x.payment && x.payment.status === 'proof_submitted') return 'Pelanggan sudah menghantar resit. Semak bayaran dahulu.';
      bebas = kunci.lepasSemua(o, now, lepas);
      o.status = 'batal'; o.cancelledBy = 'admin'; o.cancelledAt = now; o.reason = 'Dibatalkan Admin: ' + nota; o.riderLoc = null; o.t = Object.assign({}, o.t || {}, { batal: now });
      if (vo && !FINAL.includes(vo.status)) o.vendorStatus = 'batal';
      return null;
    });
    if (hasil.vo) await kunci.batalKedai(db, o0.marketplace.vendorUid, o0.marketplace.oid || id, hasil.o.reason, Date.now());
    await audit('status_pesanan', id, by, { dari: o0.status, ke, note: nota, lepas: bebas });
    await w.clear(id).catch(() => {});
    const m = o0.marketplace, p = await w.pulang(m ? m.oid || id : id, m ? m.vendorUid : null);
    return { ok: true, orderId: id, status: ke, lepas: bebas, pulang: p && p.rm ? p.rm : 0 };
  }

  async function padam(id, by) {
    const o = await val('orders/' + id); if (!o) gagal('Pesanan tidak ditemui.');
    if (!FINAL.includes(o.status)) gagal('Pesanan ini masih berjalan. Batalkan dahulu, kemudian padam.');
    const l = (await db.ref('ledger').orderByChild('orderId').equalTo(id).limitToFirst(1).once('value')).exists();
    if (o.status === 'selesai' || l || o.paymentStatus === 'paid' || (o.payment && o.payment.proof) || o.vendorPaidAt || o.settlement || o.lateRefund || o.kunciOp || (o.walletReservedBy && !o.walletReservationReleased))
      gagal('Pesanan ini ada rekod wang, jadi ia disimpan sebagai bukti. Ia tidak mengganggu senarai aktif.');
    await audit('padam_pesanan', id, by, { salinan: { ref: s(o.ref, 40), status: o.status, createdAt: +o.createdAt || null, price: r2(o.price) } });
    await db.ref().update({ ['orders/' + id]: null, ['orderContacts/' + id]: null, ['proofs/' + id]: null, ['proofs/' + id + 'p']: null, ['proofsP/' + id]: null });
    return { ok: true, orderId: id };
  }

  api.OPS = ['tugas', 'status', 'padam'];
  api.jalan = (op, d, by) => {
    const id = String(d.orderId || ''); if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    return op === 'tugas' ? tugas(id, String(d.riderUid || ''), by) : op === 'status' ? status(id, String(d.ke || ''), d.sebab, by) : padam(id, by);
  };
  return api;
};
