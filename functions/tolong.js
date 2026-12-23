/* MYRIDERKU — 🛍️ Tolong Belikan (dibina di atas servis "Beli Barang / Pasar" sedia ada). Suis: tolongBelikan (lalai MATI).
   - Pelanggan: kedai (mana-mana, termasuk yang belum di MYRIDERKU), senarai belian (1–20 baris), HAD BELANJA (RM10–300),
     dan pilihan jika barang tiada (tanya / ganti setara / jangan beli).
   - Harga barang dibayar TUNAI kepada Rider ikut resit (sama seperti aliran Beli Barang sedia ada). Had belanja = itemEst,
     jadi wallet Rider dikunci sekurang-kurangnya tambang + had (escrow sedia ada). Tambang, komisen, wallet & settlement TIDAK berubah.
   - Rider: ambil gambar resit + isi jumlah (≤ had). Pelanggan dimaklumkan (notis bergambar resit) & nampak di skrin jejak.
   - Kedai yang kerap dibeli direkod (tbKedai) → calon Jemput Peniaga untuk Admin.
   Callable tolong: info (awam) · resit (Rider ditugaskan) · lihat (pemilik pesanan / Rider) · a_kedai (Admin). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const SVC = 'Beli Barang / Pasar';
const GANTI = { tanya: 'Telefon saya dahulu', ganti: 'Ganti jenama setara (harga hampir sama)', jangan: 'Jangan beli jika tiada' };
const HAD_MIN = 10, HAD_MAX = 300, MAX_LINES = 20;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const keyOf = (n) => s(n, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const ACTIVE = ['diterima', 'diambil'];

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, media, push } = deps || {};
  const on = () => feat.isOn('tolongBelikan');
  const val = async (p) => (await db.ref(p).once('value')).val();

  /** createCustomerOrder: null jika bukan servis ini / suis MATI. Baling ralat jelas jika borang tidak lengkap. */
  async function forOrder(src, service, pay) {
    if (service !== SVC || !(await on())) return null;
    const t = src && src.tb;
    if (!t || typeof t !== 'object') throw new HttpsError('invalid-argument', 'Isi borang Tolong Belikan (kedai, senarai & had belanja).');
    const kedai = s(t.kedai, 80);
    if (kedai.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan nama kedai / tempat membeli.');
    const list = (Array.isArray(t.list) ? t.list : Object.values(t.list || {})).map((x) => ({ n: s(x && x.n, 60), q: s(x && x.q, 20) })).filter((x) => x.n.length >= 2);
    if (!list.length || list.length > MAX_LINES) throw new HttpsError('invalid-argument', 'Senarai belian mesti 1 hingga ' + MAX_LINES + ' barang.');
    const had = r2(t.had);
    if (!(had >= HAD_MIN && had <= HAD_MAX)) throw new HttpsError('invalid-argument', 'Had belanja mesti RM' + HAD_MIN + ' hingga RM' + HAD_MAX + '.');
    if (!GANTI[t.ganti]) throw new HttpsError('invalid-argument', 'Pilih tindakan jika barang tiada.');
    if (pay !== 'cash') throw new HttpsError('failed-precondition', 'Tolong Belikan: harga barang dibayar tunai kepada Rider ikut resit. Pilih Tunai.');
    return { tb: { kedai, list, had, ganti: t.ganti, gantiN: GANTI[t.ganti] }, itemEst: had };
  }
  /** Selepas pesanan dicipta: rekod kedai (calon Jemput Peniaga). Tidak pernah menggagalkan pesanan. */
  async function noteShop(tb, lat, lng) {
    try {
      const k = keyOf(tb.kedai); if (!k) return;
      await db.ref('tbKedai/' + k).transaction((c) => { c = c || { n: 0, name: tb.kedai }; c.n = (+c.n || 0) + 1; c.last = Date.now(); if (lat != null) { c.lat = lat; c.lng = lng; } return c; });
    } catch (_) {}
  }

  const api = {};
  api.tolong = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await on(), ganti: GANTI, hadMin: HAD_MIN, hadMax: HAD_MAX, maxLines: MAX_LINES };
    const uid = requireAuth(req);
    if (op === 'resit') {
      const id = s(d.orderId, 128); if (!/^[A-Za-z0-9_-]{6,128}$/.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = await val('orders/' + id);
      if (!o || !o.tb) throw new HttpsError('not-found', 'Pesanan Tolong Belikan tidak ditemui.');
      if (o.riderUid !== uid) throw new HttpsError('permission-denied', 'Hanya Rider yang ditugaskan.');
      if (!ACTIVE.includes(o.status)) throw new HttpsError('failed-precondition', 'Resit hanya boleh dihantar semasa pesanan aktif.');
      const rm = r2(d.jumlah);
      if (!(rm >= 0.5)) throw new HttpsError('invalid-argument', 'Isi jumlah resit.');
      if (rm > o.tb.had) throw new HttpsError('failed-precondition', 'Jumlah melebihi had belanja pelanggan (RM' + o.tb.had.toFixed(2) + '). Hubungi pelanggan dan beli dalam had sahaja.');
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(d.img || ''))) throw new HttpsError('invalid-argument', 'Gambar resit wajib.');
      const up = await media.upTo(String(d.img), 'myriderku/resit-tb', id);   // Cloudinary (tiada Base64 dalam pangkalan data)
      const resit = { rm, img: up.url, at: now, n: s(d.nota, 120) };
      await db.ref('orders/' + id + '/tb/resit').set(resit);
      if (push) push.toOrder(id, o.customerUid, { title: '🧾 Resit Tolong Belikan · RM' + rm.toFixed(2), body: 'Rider sudah membeli barang anda di ' + o.tb.kedai + '. Bayar barang RM' + rm.toFixed(2) + ' kepada Rider semasa terima.', url: 'customer-track.html?id=' + encodeURIComponent(id), tag: 'ord-' + id, img: up.url, acts: [{ t: '🧾 Lihat resit', u: 'customer-track.html?id=' + encodeURIComponent(id) }] }).catch(() => {});
      return { ok: true, resit };
    }
    if (op === 'lihat') {
      const id = s(d.orderId, 128), o = /^[A-Za-z0-9_-]{6,128}$/.test(id) ? await val('orders/' + id) : null;
      if (!o || !o.tb) throw new HttpsError('not-found', 'Tiada maklumat Tolong Belikan.');
      if (o.customerUid !== uid && o.riderUid !== uid && !isAdmin(req)) throw new HttpsError('permission-denied', 'Tiada akses.');
      return { ok: true, tb: o.tb, fare: o.price, pay: o.pay, status: o.status };
    }
    if (op === 'a_kedai') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const all = (await db.ref('tbKedai').orderByChild('n').limitToLast(30).once('value')).val() || {};
      return { ok: true, list: Object.entries(all).map(([k, x]) => ({ k, name: x.name, n: x.n, last: x.last })).sort((a, b) => b.n - a.n) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forOrder, noteShop, SVC };
};
