/* MYRIDERKU — 📦 Hantar Barang & Dokumen (dibina di atas servis "Bungkusan / Pos" sedia ada; createCustomerOrder, harga,
   escrow, komisen & aliran bayaran TIDAK berubah). Suis: hantarBarang (lalai MATI).
   - Jenis: Dokumen / Kecil / Sederhana / Besar (Besar = Kereta sahaja, dikuatkuasa pelayan).
   - Penerima: nama + telefon WAJIB (disimpan di orderContacts — hanya Admin & Rider yang ditugaskan boleh baca).
   - Nilai diisytihar (RM0–500): had tuntutan barang; TIDAK dikutip & TIDAK masuk escrow.
   - Pengirim mesti sahkan bukan barang larangan → asas menolak tuntutan barang larangan (selaras Cegah Tuntutan).
   - Callable hantar: info (awam), penerima (pemilik pesanan sahaja — untuk hantar jejak & kod kepada penerima). */
const { HttpsError } = require('firebase-functions/v2/https');

const SVC = 'Bungkusan / Pos';
const JENIS = {
  dokumen: { n: 'Dokumen', d: 'Surat, fail, sampul' },
  kecil: { n: 'Bungkusan kecil', d: '≤ 5 kg, muat dalam raga/beg' },
  sederhana: { n: 'Bungkusan sederhana', d: '≤ 10 kg, kotak kasut/kotak sederhana' },
  besar: { n: 'Bungkusan besar', d: '> 10 kg atau besar — Kereta sahaja', kereta: true },
};
const LARANGAN = ['Wang tunai, emas & barang kemas', 'Dadah, ubat terkawal, rokok/vape tanpa cukai', 'Senjata, bahan letupan & bahan mudah terbakar', 'Haiwan hidup', 'Barang curi atau barang tiruan', 'Cecair tidak bertutup rapi'];
const NILAI_MAX = 500;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);

function telMY(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '6' + d; else if (d.startsWith('1')) d = '60' + d;
  return /^601\d{8,9}$/.test(d) ? d : null;
}

module.exports = function (db, requireAuth, deps) {
  const { feat } = deps || {};
  const on = () => feat.isOn('hantarBarang');
  const api = {};
  /* Dipanggil oleh createCustomerOrder. Pulang null bila suis MATI atau bukan servis bungkusan (aliran lama kekal). */
  api.forOrder = async (src, vehicle, service) => {
    if (service !== SVC || !(await on())) return null;
    const p = (src && src.parcel) || {};
    const j = JENIS[p.jenis];
    if (!j) throw new HttpsError('invalid-argument', 'Pilih jenis barang (Dokumen / Kecil / Sederhana / Besar).');
    if (j.kereta && vehicle !== 'Kereta') throw new HttpsError('invalid-argument', 'Bungkusan besar mesti dihantar dengan Kereta.');
    const nama = s(p.nama, 60), tel = telMY(p.tel);
    if (nama.length < 2) throw new HttpsError('invalid-argument', 'Nama penerima diperlukan.');
    if (!tel) throw new HttpsError('invalid-argument', 'No. telefon penerima tidak sah (cth: 0123456789).');
    const nilai = Math.round((Number(p.nilai) || 0) * 100) / 100;
    if (!(nilai >= 0 && nilai <= NILAI_MAX)) throw new HttpsError('invalid-argument', 'Nilai barang diisytihar mesti antara RM0 dan RM' + NILAI_MAX + '. Barang bernilai lebih tinggi tidak diterima.');
    if (p.sah !== true) throw new HttpsError('failed-precondition', 'Sahkan barang anda bukan barang larangan.');
    const titik = (p.titik && deps.titik) ? await deps.titik.forParcel(p.titik, src.drop) : null;   // 📍 Titik Ambil (lokasi hantar = kedai)
    return Object.assign({ parcel: { jenis: p.jenis, jenisN: j.n, nilai, sah: true }, recv: nama, recvPhone: tel }, titik ? { titik } : {});
  };
  api.hantar = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'info') return { ok: true, on: await on(), jenis: JENIS, larangan: LARANGAN, nilaiMax: NILAI_MAX };
    if (op === 'penerima') {
      const uid = requireAuth(req), id = s(d.orderId, 64);
      if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const o = (await db.ref('orders/' + id).once('value')).val();
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Bukan pesanan anda.');
      if (!o.parcel) throw new HttpsError('failed-precondition', 'Pesanan ini bukan Hantar Barang.');
      if (['selesai', 'batal'].includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan ini telah tamat.');
      const c = (await db.ref('orderContacts/' + id).once('value')).val() || {};
      return { ok: true, nama: s(c.recv, 60), tel: c.recvPhone || null };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api };
};
module.exports.SVC = SVC; module.exports.JENIS = JENIS; module.exports.telMY = telMY;
