/* MYRIDERKU — 📍 Pin Lokasi Salah (suis pinSalah, lalai MATI).
   Pin pelanggan salah → Rider dahulu tersekat (had 300 m) bersama barang. Kini Rider pemilik job boleh:
     • sampai  : sudah bersama pelanggan di lokasi sebenar. GPS, jarak dari pin asal dan sebab direkod; job diteruskan seperti biasa
                 dengan bukti WAJIB (gambar atau kod pelanggan), walaupun suis cegahTuntutan MATI (disemak di riderStatus).
     • bantuan : pelanggan tidak menjawab / lokasi sebenar jauh → Admin diberitahu. Pesanan TIDAK berubah. Boleh juga semasa mencari lokasi AMBIL.
   Tiada perubahan harga, upah, komisen, wallet atau pin asal. Pelanggan dan Admin diberitahu setiap kali (cegah salah guna).
   Data: orders/{id}/pinSalah, orders/{id}/pinBantuan, pinSalahKira/{rider}/{id} (pelayan sahaja). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const ID = /^[A-Za-z0-9_-]{6,128}$/, HAD_M = 300, HARI30 = 30 * 864e5, JEDA = 5 * 60e3, KERAP = 3;
const SEBAB = { pin_tersilap: 'Pelanggan tersalah letak pin', tukar_tempat: 'Pelanggan minta tempat lain', pin_umum: 'Pin di tempat umum, bukan rumah', lain: 'Lain-lain' };
const BANTU = { tidak_jawab: 'Pelanggan tidak menjawab', terlalu_jauh: 'Lokasi sebenar terlalu jauh', alamat_tiada: 'Alamat tidak dijumpai', lain: 'Lain-lain' };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const jarak = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return Math.round(12742000 * Math.asin(Math.sqrt(x))); };
const teksJarak = (m) => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m';

module.exports = (db, requireAuth0, { isOn, push, txn }) => {
  const nombor = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
  const titik = (d) => { const lat = nombor(d.lat), lng = nombor(d.lng); return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0) ? { lat: +lat.toFixed(6), lng: +lng.toFixed(6) } : null; };

  async function pinSalah(req) {
    const uid = requireAuth0(req) || req.auth.uid, d = req.data || {}, op = String(d.op || ''), id = String(d.orderId || '');
    if (!['sampai', 'bantuan'].includes(op)) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    if (!ID.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    if (!(await isOn('pinSalah'))) throw new HttpsError('failed-precondition', 'Bantuan pin lokasi belum dibuka. Hubungi Admin ya 🤍');
    const senarai = op === 'sampai' ? SEBAB : BANTU, sebab = String(d.sebab || '');
    if (!Object.prototype.hasOwnProperty.call(senarai, sebab)) throw new HttpsError('invalid-argument', 'Pilih satu sebab dahulu.');
    const loc = titik(d), nota = clean(d.nota, 200), now = Date.now();
    if (op === 'sampai' && !loc) throw new HttpsError('failed-precondition', 'GPS belum dapat dikesan. Hidupkan lokasi telefon, kemudian cuba lagi.');
    if (op === 'sampai' && d.hubungi !== true) throw new HttpsError('failed-precondition', 'Hubungi pelanggan dahulu dan sahkan lokasi sebenar.');
    let hasil = 'tiada', dist = null, o = null, ambil = false;
    const t = await txn(db.ref('orders/' + id), (x) => {
      hasil = 'tiada'; if (x === null) return x;
      if (x.riderUid !== uid) { hasil = 'bukan'; return; }
      ambil = op === 'bantuan' && x.status === 'diterima';   // belum ambil barang: jarak dikira dari pin ambil
      if (x.status !== 'diambil' && !ambil) { hasil = 'status'; return; }
      const p = (ambil ? x.pick : x.drop) || {}, ada = Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && p.lat != null && p.lng != null;
      dist = loc && ada ? jarak(loc, { lat: +p.lat, lng: +p.lng }) : null;
      if (op === 'sampai') {
        if (x.pinSalah) { hasil = 'sudah'; o = x; return; }
        if (dist != null && dist <= HAD_M) { hasil = 'dekat'; return; }
        x.pinSalah = { at: now, by: uid, sebab, nota, lat: loc.lat, lng: loc.lng, dist };
      } else {
        if (x.pinBantuan && now - (+x.pinBantuan.at || 0) < JEDA && (x.pinBantuan.tahap || 'hantar') === (ambil ? 'ambil' : 'hantar')) { hasil = 'sudah'; o = x; return; }
        x.pinBantuan = { at: now, by: uid, sebab, nota, loc, dist, tahap: ambil ? 'ambil' : 'hantar' };
      }
      hasil = 'ok'; o = x; return x;
    });
    if (hasil === 'sudah') return { ok: true, already: true };
    if (!t.committed || hasil !== 'ok') throw new HttpsError(hasil === 'bukan' ? 'permission-denied' : 'failed-precondition', { tiada: 'Pesanan tidak ditemui.', bukan: 'Pesanan ini bukan milik anda.',
      status: 'Ini hanya untuk barang yang sudah diambil dan belum selesai.', dekat: 'Anda sudah dekat dengan pin. Tekan "Dah sampai di lokasi hantar" seperti biasa.' }[hasil] || 'Belum berjaya. Cuba lagi ya 🤍');

    /* Selepas rekod disimpan: pemberitahuan sahaja. Kegagalan di sini tidak membatalkan rekod. */
    try {
      let kali = 0;
      if (op === 'sampai') {
        await db.ref('pinSalahKira/' + uid + '/' + id).set(now);
        kali = Object.values((await db.ref('pinSalahKira/' + uid).once('value')).val() || {}).filter((v) => +v > now - HARI30).length;
      }
      const r = (await db.ref('riders/' + uid).once('value')).val() || {}, ref = clean(o.ref || id, 30);
      const butir = senarai[sebab] + (dist != null ? ' · ' + teksJarak(dist) + ' dari pin' : '') + (nota ? ' · ' + nota : '') + (kali >= KERAP ? ' · ⚠️ Rider ini ' + kali + ' kali dalam 30 hari' : '');
      await db.ref('reports').push({ t: now, type: op === 'sampai' ? 'pin' : 'pin_bantuan', from: 'rider', uid, orderId: id, ref, name: clean(r.name, 80), phone: clean(r.phone, 24), msg: (op === 'sampai' ? '📍 Pin salah: ' : '🆘 Rider perlukan bantuan lokasi ' + (ambil ? 'AMBIL' : 'hantar') + ': ') + butir, loc });
      await push.toAdmins({ title: op === 'sampai' ? '📍 Pin lokasi pelanggan salah' : '🆘 Rider perlukan bantuan lokasi ' + (ambil ? 'ambil' : 'hantar'), body: 'Pesanan ' + ref + ': ' + butir + '.', url: 'admin.html?tab=order', tag: 'pin-' + op + '-' + id, utama: op === 'bantuan' }, 'pin').catch(() => {});
      if (op === 'sampai') await push.toOrder(id, o.customerUid, { title: '📍 Rider di lokasi baharu anda', body: 'Rider memaklumkan dia sudah bersama anda, ' + (dist != null ? teksJarak(dist) + ' dari pin asal' : 'di luar pin asal') + '. Jika ini tidak betul, beritahu kami segera ya 🤍', url: 'customer-track.html?id=' + id, tag: 'pin-' + id, k: 'pin' }).catch(() => {});
    } catch (e) { console.error('pinSalah notis', id, e && e.message); }
    return { ok: true, dist };
  }
  return { pinSalah };
};
