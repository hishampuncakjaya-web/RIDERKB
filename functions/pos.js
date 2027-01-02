/* 📦 Pos Vendor ke Negeri Lain (suis posVendor, MATI lalai). Keputusan Pengasas 26 Dis 2026: "Cara B" —
   Vendor guna akaun kurier sendiri (cth. EasyParcel), MYRIDERKU tidak keluar modal & tidak mengambil margin pos.

   Aliran:
   1. Vendor tetapkan caj pos rata kedai: Semenanjung (sm) dan/atau Sabah/Sarawak/Labuan (ss), RM0–100.
   2. Pelanggan pilih "Pos" semasa checkout (Ambil Sendiri + alamat pos). BAYAR ONLINE SAHAJA (tiada Tunai merentas negeri).
      Caj pos dikira di PELAYAN daripada kadar kedai (bukan dari pelanggan) dan ditambah pada jumlah pesanan → masuk amountDue.
   3. Vendor pos sendiri, masukkan kurier + No. Jejak (AWB). Vendor TIDAK boleh tanda "Selesai" sendiri untuk pesanan pos.
   4. Selesai bila pelanggan tekan "Diterima", atau automatik 7 hari selepas dipos (keputusan Pengasas 19 Dis).
   5. Penyelesaian: formula komisen sedia ada (splitMarketplace) TIDAK diubah. Caj pos 100% kepada Vendor melalui entri
      ledger berasingan 'vendor_postage' (ID tetap → tiada gandaan), dikenakan pada wallet sama seperti vendor_sale. */
'use strict';
const { sekali } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');

const ZON = { sm: 'Semenanjung', ss: 'Sabah / Sarawak / Labuan' };
const KURIER = ['J&T Express', 'Pos Laju', 'Ninja Van', 'DHL eCommerce', 'Flash Express', 'City-Link', 'Skynet', 'GDEX', 'Shopee Xpress', 'Lain-lain'];
const AUTO_MS = 7 * 864e5;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const r2 = (n) => Math.round(Number(n) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** Kadar sah: 0–100, 2 titik perpuluhan; null = zon tidak dihantar. */
const kadar = (v) => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100 ? r2(n) : undefined; };
const posOf = (shop) => {
  const p = shop && shop.pos; if (!p || p.on !== true) return null;
  const sm = kadar(p.sm), ss = kadar(p.ss);
  const z = {}; if (sm != null) z.sm = sm; if (ss != null) z.ss = ss;
  return Object.keys(z).length ? z : null;
};

module.exports = (db, requireAuth, deps) => {
  const on = () => deps.feat.isOn('posVendor');
  const api = { ZON, KURIER, AUTO_MS };

  /** createMarketplaceOrder: pulangkan medan pos yang disahkan pelayan, atau null jika bukan pesanan pos. */
  api.forOrder = async ({ d, shop, pay, delivery }) => {
    const p = d && d.pos; if (!p || typeof p !== 'object') return null;
    if (!(await on())) throw new HttpsError('failed-precondition', 'Pos ke negeri lain belum dibuka.');
    if (delivery) throw new HttpsError('invalid-argument', 'Pilih sama ada Pos atau Rider, bukan kedua-duanya.');
    if (pay !== 'online') throw new HttpsError('failed-precondition', 'Pesanan pos perlu dibayar online.');
    const z = posOf(shop); if (!z) throw new HttpsError('failed-precondition', 'Kedai ini belum membuka pos.');
    const zon = String(p.zon || ''); if (!ZON[zon]) throw new HttpsError('invalid-argument', 'Pilih kawasan pos.');
    if (z[zon] == null) throw new HttpsError('failed-precondition', 'Kedai ini belum menghantar ke ' + ZON[zon] + '.');
    const nama = text(p.nama, 60), tel = text(p.tel, 20), alamat = text(p.alamat, 250), poskod = String(p.poskod || '').trim(), negeri = text(p.negeri, 40);
    if (nama.length < 2 || tel.replace(/\D/g, '').length < 9) throw new HttpsError('invalid-argument', 'Nama dan telefon penerima diperlukan.');
    if (alamat.length < 10) throw new HttpsError('invalid-argument', 'Alamat pos terlalu ringkas.');
    if (!/^\d{5}$/.test(poskod)) throw new HttpsError('invalid-argument', 'Poskod mesti 5 digit.');
    if (negeri.length < 3) throw new HttpsError('invalid-argument', 'Pilih negeri.');
    const rm = z[zon];
    if (p.rm != null && Math.abs(Number(p.rm) - rm) > 0.011) throw new HttpsError('failed-precondition', 'Caj pos kedai telah berubah. Sila semak semula.');
    return { zon, rm, nama, tel, alamat, poskod, negeri };
  };

  /** Selesaikan pesanan pos (pelanggan "Diterima" atau auto 7 hari). Idempoten. */
  const selesai = async (v, id, by) => {
    const ref = db.ref('vorders/' + v + '/' + id);
    let ok = false;
    await sekali(ref, (o) => {
      ok = false;
      if (o === null) return o;
      if (!o.pos || !o.pos.dipos || o.status !== 'siap') return;
      o.status = 'selesai'; o.t = Object.assign({}, o.t || {}, { selesai: Date.now() }); o.pos.terima = { at: Date.now(), by };
      ok = true; return o;
    });
    if (!ok) return false;
    await db.ref('posPending/' + id).remove().catch(() => {});
    try { await deps.settle().settleMarketplace(v, id); } catch (e) { console.error('pos settle', id, e); }
    try { await deps.cop().onDone(v, id); } catch (e) { console.error('pos cop', id, e); }
    return true;
  };
  api.selesai = selesai;

  /** Sapuan harian: auto-selesai pos yang dipos > 7 hari lalu tanpa tekan "Diterima". */
  api.sapu = async () => {
    if (!(await on())) return { n: 0 };
    const L = (await db.ref('posPending').orderByChild('at').endAt(Date.now() - AUTO_MS).limitToFirst(200).once('value')).val() || {};
    let n = 0;
    for (const [id, x] of Object.entries(L)) { if (x && x.v && !(deps.tahan && await deps.tahan(x.v, id)) && await selesai(x.v, id, 'auto7')) n++; }
    return { n };
  };

  /** Simpan kurier + No. Jejak dan tanda pesanan sebagai "dipos" (oleh Vendor, atau oleh sambungan Delyva bila kurier mengambil bungkusan). */
  api.catat = async (uid, id, kurier, awb) => {
    const ref = db.ref('vorders/' + uid + '/' + id); let out = 'not-found';
    await sekali(ref, (o) => {
      if (o === null) { out = 'not-found'; return o; }
      if (!o.pos) { out = 'bukan-pos'; return; }
      if (o.status !== 'siap') { out = 'status'; return; }
      const now = Date.now();
      o.pos = Object.assign({}, o.pos, { kurier, awb, dipos: o.pos.dipos || now, ubah: now });
      out = 'ok'; return o;
    });
    if (out !== 'ok') throw new HttpsError('failed-precondition', { 'not-found': 'Pesanan tidak ditemui.', 'bukan-pos': 'Ini bukan pesanan pos.', status: 'Tanda pesanan "Siap" dahulu (semua item disahkan) sebelum memasukkan No. Jejak.' }[out]);
    const o = (await ref.once('value')).val();
    await db.ref('posPending/' + id).set({ v: uid, at: o.pos.dipos });
    if (deps.push) Promise.resolve(deps.push.toUser(o.customerUid, ['customer'], { title: '📦 Pesanan anda sudah dipos', body: kurier + ' · No. Jejak ' + awb + '. Tekan "Diterima" bila bungkusan sampai.', url: '/customer-shop.html' })).catch(() => {});
    return { ok: true, kurier, awb };
  };

  api.kedaiPos = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'status') {   // awam: kadar pos kedai (untuk checkout)
      if (!(await on())) return { enabled: false };
      const v = String(d.v || ''); if (!ID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const z = posOf((await db.ref('vshops/' + v).once('value')).val());
      return { enabled: true, pos: z, zon: ZON };
    }
    if (!(await on())) return { enabled: false };
    const uid = requireAuth(req);
    if (op === 'terima') {   // pelanggan: barang sudah sampai
      const v = String(d.v || ''), id = String(d.orderId || '');
      if (!ID.test(v) || !ID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = (await db.ref('vorders/' + v + '/' + id).once('value')).val();
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (!o.pos || !o.pos.dipos) throw new HttpsError('failed-precondition', 'Kedai belum mengepos pesanan ini.');
      if (o.status === 'selesai') return { ok: true, already: true };
      if (!(await selesai(v, id, 'customer'))) throw new HttpsError('failed-precondition', 'Status pesanan telah berubah.');
      return { ok: true };
    }
    const vend = (await db.ref('vendors/' + uid).once('value')).val();
    if (!vend || vend.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    if (op === 'get') return { enabled: true, pos: ((await db.ref('vshops/' + uid + '/pos').once('value')).val()) || null, zon: ZON, kurier: KURIER };
    if (op === 'set') {
      const sm = kadar(d.sm), ss = kadar(d.ss);
      if (sm === undefined || ss === undefined) throw new HttpsError('invalid-argument', 'Caj pos mesti antara RM0 hingga RM100.');
      const onP = d.on === true;
      if (onP && sm == null && ss == null) throw new HttpsError('invalid-argument', 'Isi caj pos sekurang-kurangnya satu kawasan.');
      await db.ref('vshops/' + uid + '/pos').set({ on: onP, sm, ss, at: Date.now() });
      return { ok: true, pos: { on: onP, sm, ss } };
    }
    if (op === 'hantar') {   // vendor: sudah pos, simpan No. Jejak
      const id = String(d.orderId || ''); if (!ID.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const kurier = KURIER.includes(d.kurier) ? d.kurier : null; if (!kurier) throw new HttpsError('invalid-argument', 'Pilih kurier.');
      const awb = String(d.awb || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9-]{6,30}$/.test(awb)) throw new HttpsError('invalid-argument', 'No. Jejak tidak sah (6–30 huruf/nombor).');
      return api.catat(uid, id, kurier, awb);
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };
  return api;
};
