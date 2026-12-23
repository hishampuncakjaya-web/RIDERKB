/* 📍 Petunjuk Lokasi Rumah (suis petunjukLokasi). Pelanggan simpan nota petunjuk + gambar pintu/pagar (Cloudinary, bukan Base64)
   bersama titik rumah. Rider HANYA nampak selepas menerima job, semasa job aktif, dan hanya jika titik hantar ≤ 300 m dari titik rumah.
   Laluan custHint/{uid} pelayan sahaja (rules root tertutup). Tiada wang disentuh. */
const { HttpsError } = require('firebase-functions/v2/https');
const NEAR_M = 300, AKTIF = { diterima: 1, diambil: 1 };
const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r, x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const pt = (lat, lng) => { lat = +lat; lng = +lng; return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng) ? { lat, lng } : null; };

module.exports = (db, requireAuth, deps) => {
  const api = {};
  api.petunjuk = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || '');
    if (!(await deps.feat.isOn('petunjukLokasi'))) return { enabled: false };
    const ref = db.ref('custHint/' + uid);
    if (op === 'saya') { const h = (await ref.once('value')).val(); return { enabled: true, hint: h ? { nota: h.nota, img: h.img || null, lat: h.lat, lng: h.lng, at: h.at } : null }; }
    if (op === 'simpan') {
      const nota = String(d.nota || '').replace(/\s+/g, ' ').trim().slice(0, 200), p = pt(d.lat, d.lng);
      if (nota.length < 5) throw new HttpsError('invalid-argument', 'Tulis petunjuk sekurang-kurangnya 5 aksara (cth. rumah pagar hijau sebelah surau).');
      if (!p) throw new HttpsError('invalid-argument', 'Lokasi rumah diperlukan. Tekan "Guna lokasi saya" dahulu.');
      const cur = (await ref.once('value')).val() || {};
      let img = cur.img || null;
      if (d.buangGambar === true) img = null;
      if (d.img) {
        if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(d.img))) throw new HttpsError('invalid-argument', 'Gambar tidak sah.');
        img = (await deps.media.upTo(String(d.img), 'myriderku/petunjuk', uid)).url;   // id tetap → gambar lama diganti
      }
      const rec = { nota, lat: p.lat, lng: p.lng, img, at: Date.now() };
      await ref.set(rec);
      return { enabled: true, hint: rec };
    }
    if (op === 'padam') { await ref.remove(); return { enabled: true, hint: null }; }
    if (op === 'rider') {
      const id = String(d.orderId || ''); if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const o = (await db.ref('orders/' + id).once('value')).val();
      if (!o || o.riderUid !== uid) throw new HttpsError('permission-denied', 'Petunjuk hanya untuk Rider pesanan ini.');
      if (!AKTIF[o.status]) return { enabled: true, ada: false, sebab: 'Petunjuk hanya tersedia semasa job aktif.' };
      const h = o.customerUid ? (await db.ref('custHint/' + o.customerUid).once('value')).val() : null;
      const drop = o.drop && pt(o.drop.lat, o.drop.lng);
      if (!h || !drop || hav(drop, h) > NEAR_M) return { enabled: true, ada: false };
      return { enabled: true, ada: true, nota: h.nota, img: h.img || null };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return api;
};
