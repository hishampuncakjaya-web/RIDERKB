/* MYRIDERKU — 📸 Bukti Serahan (Fasa A cegah tuntutan; suis cegahTuntutan, lalai MATI). Kos sifar.
   - Vendor: gambar bungkusan semasa "Siap" (pesanan penghantaran) → bukti keadaan barang SEBELUM diserahkan kepada Rider.
   - Rider : gambar ambil & hantar disimpan di Cloudinary (bukan Base64) bila Cloudinary dikonfigurasi.
   - Kod serahan 4 digit: pelanggan nampak kod dalam app, beri kepada Rider selepas terima barang → alternatif gambar hantar.
   Pelayan menguatkuasa (bila suis HIDUP): Siap perlukan gambar bungkusan (jika Cloudinary sedia); Ambil perlukan gambar ambil;
   Selesai perlukan gambar hantar ATAU kod serahan sah. TIADA wang bergerak. Gambar Base64 lama tidak dipadam.
   Nod: buktiImg/{orderId}/{siap|pickup|drop} = {url, at, by}; buktiKod/{orderId} = {c, at, n} (pelayan sahaja). */
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const ID = /^[A-Za-z0-9_-]{6,128}$/;

module.exports = function (db, requireAuth, deps) {
  const { feat, media } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('cegahTuntutan');
  const ready = () => { try { return !!(media && media.ready && media.ready()); } catch (_) { return false; } };
  const oid = (v) => { const s = String(v || ''); if (!ID.test(s)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.'); return s; };
  const IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

  const api = {};
  api.on = on; api.ready = ready;

  /** Rider: bukti ambil/hantar ke Cloudinary (dipanggil oleh riderSaveProof bila suis HIDUP & Cloudinary sedia). */
  api.riderProof = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const orderId = oid(d.orderId), kind = String(d.kind || ''), img = String(d.image || d.data || '');
    if (!['pickup', 'drop'].includes(kind)) throw new HttpsError('invalid-argument', 'Jenis bukti tidak sah.');
    if (!IMG.test(img)) throw new HttpsError('invalid-argument', 'Gambar tidak sah.');
    const o = await val('orders/' + orderId);
    if (!o) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
    if (o.riderUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    if (kind === 'pickup' ? o.status !== 'diterima' : o.status !== 'diambil') throw new HttpsError('failed-precondition', kind === 'pickup' ? 'Bukti ambil hanya sebelum barang diambil.' : 'Bukti hantar hanya semasa penghantaran.');
    const r = await media.upTo(img, 'myriderku/bukti', orderId + '_' + kind);
    const now = Date.now();
    await db.ref().update({ ['buktiImg/' + orderId + '/' + kind]: { url: r.url, at: now, by: uid }, [(kind === 'pickup' ? 'proofsP/' : 'proofs/') + orderId]: r.url,
      ['orders/' + orderId + '/' + (kind === 'pickup' ? 'pickPhoto' : 'dropPhoto')]: now });
    return { ok: true, orderId, kind };
  };

  api.bukti = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'status') return { ok: true, on: await on(), pack: (await on()) && ready() };
    if (!(await on())) throw new HttpsError('failed-precondition', 'Ciri bukti serahan belum diaktifkan.');

    if (op === 'siap') {   // Vendor: gambar bungkusan
      const orderId = oid(d.orderId), img = String(d.img || '');
      const o = await val('vorders/' + uid + '/' + orderId);
      if (!o) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik kedai anda.');
      if (o.status !== 'diterima') throw new HttpsError('failed-precondition', 'Gambar bungkusan diambil semasa pesanan sedang disediakan.');
      if (!IMG.test(img)) throw new HttpsError('invalid-argument', 'Gambar tidak sah.');
      const r = await media.upTo(img, 'myriderku/bukti', orderId + '_siap');
      await db.ref().update({ ['buktiImg/' + orderId + '/siap']: { url: r.url, at: now, by: uid }, ['vorders/' + uid + '/' + orderId + '/packPhoto']: now });
      return { ok: true };
    }
    if (op === 'kod') {   // Pelanggan: dapatkan kod serahan (dijana sekali)
      const orderId = oid(d.orderId), o = await val('orders/' + orderId);
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (!['diterima', 'diambil'].includes(o.status)) return { ok: true, kod: null, done: o.status === 'selesai' };
      let c = null;
      await db.ref('buktiKod/' + orderId).transaction((k) => { if (k && k.c) { c = k.c; return k; } c = String(crypto.randomInt(0, 10000)).padStart(4, '0'); return { c, at: now, n: 0 }; });
      return { ok: true, kod: c };
    }
    if (op === 'kod_sah') {   // Rider: sahkan kod daripada pelanggan
      const orderId = oid(d.orderId), kod = String(d.kod || '').replace(/\D/g, '');
      const o = await val('orders/' + orderId);
      if (!o || o.riderUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (o.status !== 'diambil') throw new HttpsError('failed-precondition', 'Kod hanya boleh disahkan semasa penghantaran.');
      const cur = await val('buktiKod/' + orderId);
      let res = 'none';
      if (cur && cur.c) await db.ref('buktiKod/' + orderId).transaction((k) => {
        if (!k || !k.c) { res = 'none'; return k; }   // panggilan pertama boleh null (cache) — biar pelayan ulang dengan data sebenar
        if ((+k.n || 0) >= 5) { res = 'locked'; return; }
        if (k.c === kod) { res = 'ok'; k.okAt = now; return k; }
        res = 'bad'; k.n = (+k.n || 0) + 1; return k;
      });
      if (res === 'none') throw new HttpsError('failed-precondition', 'Pelanggan belum membuka kod serahan. Minta pelanggan buka pesanan dalam app, atau ambil gambar bukti hantar.');
      if (res === 'locked') throw new HttpsError('resource-exhausted', 'Terlalu banyak cubaan salah. Sila ambil gambar bukti hantar.');
      if (res === 'bad') throw new HttpsError('invalid-argument', 'Kod salah. Semak semula dengan pelanggan.');
      await db.ref('orders/' + orderId + '/dropCode').set(now);
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api };
};
