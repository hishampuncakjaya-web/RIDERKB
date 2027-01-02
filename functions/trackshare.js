/* MYRIDERKU — Kongsi Jejak (pautan jejak awam untuk penerima).
   trackShareCreate (callable): Pelanggan pesanan / Vendor kedai pesanan / Admin → token rawak (bukan ID pesanan).
       trackShare/{token} = { o: orderId, by: uid, at }      (pelayan sahaja; Rules lalai menolak klien)
       orders/{id}/shareTok/{uid} = token                    (guna semula token yang sama bagi orang yang sama)
   trackPublic (HTTP GET ?t=token): data RINGKAS & selamat sahaja — status, kemajuan, lokasi Rider semasa aktif,
       pin hantar, pin ambil dibundarkan (~100 m), nama pendek Rider, No. plat separa. TIADA telefon, harga, cara bayar,
       alamat bertulis atau ID pengguna. Selepas Selesai/Batal: hanya status akhir (tiada lokasi/Rider); luput 24 jam kemudian.
   Tiada perubahan Rules, komisen, wallet atau aliran pesanan. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const ID = /^[A-Za-z0-9_-]{6,128}$/, TOK = /^[A-Za-z0-9_-]{20,64}$/;
const ACTIVE = ['baru', 'diterima', 'diambil'], ENDED = ['selesai', 'batal'];
const KEEP_MS = 24 * 3600 * 1000, GPS_FRESH_MS = 5 * 60 * 1000;

const vendorOf = (o) => (o && ((o.marketplace && o.marketplace.vendorUid) || o.vendorUid)) || null;
const shortName = (n) => String(n || '').trim().split(/\s+/)[0].slice(0, 16) || 'Rider';
const maskPlate = (p) => { const s = String(p || '').replace(/\s+/g, '').toUpperCase(); if (s.length < 4) return s ? s[0] + '***' : ''; return s.slice(0, 2) + '*'.repeat(Math.max(2, s.length - 3)) + s.slice(-1); };
const pt = (p, dp) => { const lat = Number(p && p.lat), lng = Number(p && p.lng); if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null; const k = Math.pow(10, dp); return { lat: Math.round(lat * k) / k, lng: Math.round(lng * k) / k }; };
const endedAt = (o) => Number((o.t && (o.t.selesai || o.t.batal)) || o.completedAt || o.cancelledAt || o.updatedAt || 0) || 0;

module.exports = (db, requireAuth, isAdmin) => {
  const api = {};

  api.trackShareCreate = async (req) => {
    const uid = requireAuth(req), orderId = String((req.data || {}).orderId || '');
    if (!ID.test(orderId)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
    const o = (await db.ref('orders/' + orderId).once('value')).val();
    if (!o) throw new HttpsError('not-found', 'Penghantaran untuk pesanan ini belum dicipta.');
    if (o.customerUid !== uid && vendorOf(o) !== uid && !isAdmin(req)) throw new HttpsError('permission-denied', 'Anda tidak boleh berkongsi jejak pesanan ini.');
    if (!ACTIVE.includes(String(o.status))) throw new HttpsError('failed-precondition', 'Pesanan ini telah tamat — pautan jejak tidak lagi dikongsi.');
    const mine = o.shareTok && o.shareTok[uid];
    if (mine && TOK.test(mine) && (await db.ref('trackShare/' + mine + '/o').once('value')).val() === orderId) return { ok: true, token: mine };
    const n = o.shareTok ? Object.keys(o.shareTok).length : 0;
    if (n >= 10) throw new HttpsError('resource-exhausted', 'Terlalu banyak pautan untuk pesanan ini.');
    const token = crypto.randomBytes(18).toString('base64url');
    await db.ref('trackShare/' + token).set({ o: orderId, by: uid, at: Date.now() });
    await db.ref('orders/' + orderId + '/shareTok/' + uid).set(token);
    return { ok: true, token };
  };

  /* Bentuk data awam (diuji terus; juga digunakan oleh trackPublic) */
  api.publicView = (o, rc, now) => {
    now = now || Date.now();
    const st = String(o.status || ''), t = o.t || {};
    const out = { st, ref: String(o.ref || '').slice(0, 20), svc: String(o.service || '').slice(0, 40), veh: (o.riderKend || o.vehicle) === 'Kereta' ? 'Kereta' : 'Motor',
      at: { dibuat: o.createdAt || null, diterima: t.diterima || o.acceptedAt || null, tibaAmbil: o.arrivedAt || null, diambil: t.diambil || o.pickedAt || null, tibaHantar: o.arrivedDropAt || null, selesai: t.selesai || null },
      rc: rc || null };
    if (o.hadiah) out.hadiah = { dari: String(o.hadiah.dari || '').slice(0, 40), ucapan: String(o.hadiah.ucapan || '').slice(0, 200) };   // kad ucapan untuk penerima (tiada harga)
    if (o.sumbang) out.sumbang = { nama: String(o.sumbang.nama || '').slice(0, 80) };
    if (ENDED.includes(st)) { out.ended = true; out.endedAt = endedAt(o) || null; return out; }
    out.wait = !!(o.payHold && st === 'baru');
    out.drop = pt(o.drop, 6);
    out.pick = pt(o.pick, 3);   // dibundarkan ~100 m: cukup untuk peta, bukan alamat tepat pengirim
    if ((st === 'diterima' || st === 'diambil') && (o.riderUid || o.riderName)) {
      out.rider = { n: shortName(o.riderName), plate: maskPlate(o.riderPlate) };
      const L = o.riderLoc, lt = Number(L && L.t);
      if (L && Number.isFinite(lt) && now - lt <= GPS_FRESH_MS) { const p = pt(L, 5); if (p) out.loc = { lat: p.lat, lng: p.lng, t: lt }; }
    }
    return out;
  };

  api.trackPublic = async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.set('Access-Control-Allow-Origin', '*');   // data awam ringkas sahaja (tanpa kuki/token)
    res.set('Content-Type', 'application/json; charset=utf-8');
    const tok = String((req.query && req.query.t) || '');
    const send = (code, body) => res.status(code).send(JSON.stringify(body));
    if (!TOK.test(tok)) return send(400, { error: 'bad' });
    const ix = (await db.ref('trackShare/' + tok).once('value')).val();
    if (!ix || !ID.test(String(ix.o || ''))) return send(404, { error: 'not-found' });
    const o = (await db.ref('orders/' + ix.o).once('value')).val();
    if (!o) return send(404, { error: 'not-found' });
    const now = Date.now();
    if (ENDED.includes(String(o.status)) && endedAt(o) && now - endedAt(o) > KEEP_MS) return send(410, { error: 'expired' });
    let rc = null;
    try { const c = (await db.ref('pembimbing/' + ix.by + '/code').once('value')).val(); if (typeof c === 'string' && /^[A-Z0-9]{4,16}$/.test(c)) rc = c; } catch (_) { /* pilihan */ }
    return send(200, api.publicView(o, rc, now));
  };
  return api;
};
