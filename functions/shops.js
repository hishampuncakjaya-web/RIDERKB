/* MYRIDERKU V93 — Gambar kedai & penilaian bintang.
   Gambar: dirakam Vendor sendiri (gambar sebenar), dimampatkan di telefon, disimpan di vcover/{uid} melalui pelayan,
           dihidangkan oleh fungsi HTTP shopCover (cache CDN 1 hari, versi ?v=). Tiada akses klien terus ke vcover.
   Penilaian: hanya pelanggan pesanan marketplace yang SELESAI, sekali sahaja; purata dikira di pelayan (vshops/{v}/rating).
              5 ulasan terkini disimpan ringkas di vshops/{v}/reviews (nama disingkatkan untuk privasi). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const UID = /^[A-Za-z0-9_-]{1,128}$/, ID = /^[A-Za-z0-9_-]{6,128}$/;
const IMG = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/;

module.exports = (db, requireAuth, isAdmin, deps) => {
  const api = {};
  const adilOn = async () => { const f = deps && (typeof deps.feat === 'function' ? deps.feat() : deps.feat); return !!(f && await f.isOn('adilSendiri').catch(() => false)); };
  api.vendorSetCover = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const target = isAdmin(req) && d.vendorUid ? String(d.vendorUid) : uid;
    if (!UID.test(target)) throw new HttpsError('invalid-argument', 'ID kedai tidak sah.');
    const v = (await db.ref('vendors/' + target).once('value')).val();
    if (!v || (v.approved !== true && !isAdmin(req)) || v.suspended === true) throw new HttpsError('permission-denied', 'Akaun kedai belum diluluskan.');
    const img = String(d.image || '');
    if (!d.remove) {
      if (img.length > 360000 || !IMG.test(img)) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~260KB selepas mampatan).');
      const at = Date.now();
      await db.ref('vcover/' + target).set({ d: img, at });
      await db.ref('vshops/' + target + '/coverV').set(at);
      return { ok: true, v: at };
    }
    await db.ref('vcover/' + target).remove();
    await db.ref('vshops/' + target + '/coverV').remove();
    return { ok: true, removed: true };
  };
  api.shopCover = async (req, res) => {
    const u = String((req.query && req.query.u) || '');
    if (!UID.test(u)) return res.status(400).send('bad');
    const c = (await db.ref('vcover/' + u).once('value')).val();
    const m = c && IMG.exec(String(c.d || ''));
    if (!m) { res.set('Cache-Control', 'public, max-age=300'); return res.status(404).send('none'); }
    res.set('Content-Type', 'image/' + m[1]);
    res.set('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    res.set('Access-Control-Allow-Origin', '*');
    return res.status(200).send(Buffer.from(m[2], 'base64'));
  };
  const short = (n) => { const p = String(n || 'Pelanggan').trim().split(/\s+/); return (p[0] || 'Pelanggan').slice(0, 14) + (p[1] ? ' ' + p[1][0] + '.' : ''); };
  api.rateOrder = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const vendorUid = String(d.vendorUid || ''), orderId = String(d.orderId || '');
    if (!UID.test(vendorUid) || !ID.test(orderId)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
    const stars = Math.round(Number(d.stars));
    if (!(stars >= 1 && stars <= 5)) throw new HttpsError('invalid-argument', 'Bintang mesti 1 hingga 5.');
    const text = String(d.comment || '').replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, 140);
    const ref = db.ref('vorders/' + vendorUid + '/' + orderId);
    const o = (await ref.once('value')).val();
    if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Hanya pelanggan pesanan ini boleh menilai.');
    if (o.status !== 'selesai') throw new HttpsError('failed-precondition', 'Penilaian dibuka selepas pesanan selesai.');
    if (uid === vendorUid && await adilOn()) throw new HttpsError('failed-precondition', 'Penilaian untuk kedai sendiri tidak dikira, supaya ulasan kekal adil untuk semua pelanggan.');   // ⚖️ suis adilSendiri
    let fresh = false; const at = Date.now();
    await tx(ref.child('rating'), (cur) => { if (cur) { fresh = false; return; } fresh = true; return { stars, t: at, ...(text ? { c: text } : {}), by: 'server' }; });
    if (!fresh) throw new HttpsError('already-exists', 'Pesanan ini sudah dinilai.');
    await tx(db.ref('vshops/' + vendorUid + '/rating'), (r) => { r = r || { sum: 0, count: 0 }; r.sum = (r.sum || 0) + stars; r.count = (r.count || 0) + 1; r.avg = Math.round((r.sum / r.count) * 10) / 10; return r; });
    if (text) {
      const rv = db.ref('vshops/' + vendorUid + '/reviews');
      await tx(rv, (list) => { const a = Array.isArray(list) ? list : Object.values(list || {}); a.unshift({ n: short(o.name), s: stars, c: text, at }); return a.slice(0, 5); });
    }
    return { ok: true };
  };
  api.adminRebuildShopRatings = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const all = (await db.ref('vorders').once('value')).val() || {}, adil = await adilOn();
    const out = {};
    for (const [v, orders] of Object.entries(all)) {
      let sum = 0, count = 0; const reviews = [];
      for (const o of Object.values(orders || {})) {
        const s = o && o.rating && Math.round(Number(o.rating.stars));
        if (adil && o.customerUid === v) continue;   // ⚖️ penilaian kedai sendiri tidak dikira
        if (s >= 1 && s <= 5) { sum += s; count++; if (o.rating.c) reviews.push({ n: short(o.name), s, c: String(o.rating.c).replace(/[<>]/g, ' ').slice(0, 140), at: Number(o.rating.t) || 0 }); }
      }
      if (count) {
        const r = { sum, count, avg: Math.round((sum / count) * 10) / 10 };
        await db.ref('vshops/' + v + '/rating').set(r);
        await db.ref('vshops/' + v + '/reviews').set(reviews.sort((a, b) => b.at - a.at).slice(0, 5));
        out[v] = r;
      }
    }
    return { ok: true, shops: Object.keys(out).length, ratings: out };
  };
  return api;
};
