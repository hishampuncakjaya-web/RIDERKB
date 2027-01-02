/* MYRIDERKU — ✅ Pesanan Kedai Selesai Sendiri (suis selesaiKedaiAuto, lalai MATI).
   Masalah: selepas Rider menghantar, jualan kedai hanya dikira bila kedai menekan "Selesai". Jika terlupa, duit jualan online kedai tersangkut.
   Cara: bila Rider menanda selesai, pesanan direkod dalam siapAuto/{masa_id}. Selepas TEMPOH (2 jam) ia diselesaikan dengan laluan SEDIA ADA
   (settleMarketplace), sama seperti kedai menekan "Selesai" sendiri. Kedai masih boleh menekan lebih awal.
   DITAHAN jika: ada tuntutan pelanggan yang masih terbuka, online belum dibayar, bayaran sudah dipulangkan, atau ada Rider (pesanan pukal) belum siap.
   Hanya pesanan yang dihantar SELEPAS suis dihidupkan. Tiada formula, kadar atau syarat wallet diubah. */
'use strict';
const { sekali } = require('./lib/tx');
const TEMPOH = 2 * 3600e3, LUPUT = 30 * 864e5, ID = /^[A-Za-z0-9_-]{1,128}$/;

module.exports = (db, deps) => {
  const nowF = deps.now || Date.now, val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => deps.isOn('selesaiKedaiAuto');

  /** Dipanggil selepas Rider menanda penghantaran pesanan kedai selesai. Tidak pernah melempar. */
  async function rekod(v, id) {
    try { if (ID.test(String(v)) && ID.test(String(id)) && await on()) { const t = nowF(); await db.ref('siapAuto/' + t + '_' + id).set({ v, id, at: t }); } } catch (e) { console.error('siapAuto rekod', id, e.message); }
  }

  /** 'selesai' | 'sudah' | 'tahan' | 'tamat' (tidak perlu dicuba lagi). */
  async function satu(v, id) {
    const o = await val('vorders/' + v + '/' + id); if (!o) return 'tamat';
    if (['batal', 'ditolak'].includes(o.status) || o.pos || o.delivery !== true || o.paymentStatus === 'refunded' || o.lateRefund) return 'tamat';
    if (o.status === 'selesai') {   // kedai sudah menekan, atau percubaan lepas terganggu selepas status ditukar → pastikan jualan dikira (idempoten)
      if (!(o.settlement && o.settlement.version)) await deps.settle().settleMarketplace(v, id);
      return 'sudah';
    }
    if (o.status !== 'siap' || o.riderStatus !== 'selesai' || (o.pay === 'online' && o.paymentStatus !== 'paid')) return 'tahan';
    const c = o.customerUid ? await val('claimsO/' + id + '_' + o.customerUid) : null;
    if (c && await val('claimsOpen/' + c)) return 'tahan';
    let ok = false;
    await sekali(db.ref('vorders/' + v + '/' + id), (x) => {
      ok = false; if (x === null) return x;
      if (x.status !== 'siap' || x.riderStatus !== 'selesai') return;
      x.status = 'selesai'; x.t = Object.assign({}, x.t || {}, { selesai: nowF() }); x.selesaiAuto = true; ok = true; return x;
    });
    if (!ok) return 'tahan';
    await deps.settle().settleMarketplace(v, id);
    const d = await val('orders/' + id);
    if (d && d.marketplace && d.marketplace.vendorUid === v) await db.ref('orders/' + id + '/vendorStatus').set('selesai');
    if (deps.syncParts) await deps.syncParts(v, id, { vendorStatus: 'selesai' });
    if (deps.cop) await deps.cop().onDone(v, id);
    if (deps.push) await Promise.resolve(deps.push.toUser(v, ['vendor'], { title: '✅ Pesanan #' + String(o.ref || id).slice(0, 20) + ' selesai', body: 'Barang sudah sampai kepada pelanggan. Kami bantu tandakan selesai supaya jualan anda terus dikira 🤍', tag: 'siapauto-' + id })).catch(() => {});
    return 'selesai';
  }

  async function sapu(paksa) {
    if (!(await on())) return { off: true };
    const t = nowF();
    if (!paksa) { const g = await db.ref('settings/operasi/siapAutoAt').transaction((x) => (x && t - x < 10 * 60e3 ? undefined : t)); if (!g.committed) return { skip: true }; }
    const L = (await db.ref('siapAuto').orderByKey().endAt(String(t - TEMPOH) + '_\uf8ff').limitToFirst(60).once('value')).val() || {};
    let n = 0;
    for (const [k, x] of Object.entries(L)) {
      try {
        const r = x && x.v && x.id ? await satu(x.v, x.id) : 'tamat'; if (r === 'selesai') n++;
        if (r !== 'tahan' || t - Number(x.at) > LUPUT) await db.ref('siapAuto/' + k).remove();
        else await db.ref().update({ ['siapAuto/' + k]: null, ['siapAuto/' + t + '_' + x.id]: x });   // cuba lagi kemudian; pesanan lain tidak tersekat
      } catch (e) { console.error('siapAuto', k, e.message); }
    }
    return { n };
  }
  return { rekod, sapu, satu, TEMPOH };
};
