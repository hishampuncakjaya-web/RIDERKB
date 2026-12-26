/* MYRIDERKU — Gambar produk Vendor melalui Cloudinary Free (signed upload).
   Seni bina: Firebase RTDB kekal pangkalan data utama (metadata + URL HTTPS). Fail imej sebenar di Cloudinary.
   KESELAMATAN:
   - API Secret HANYA di backend (Secret Manager: CLOUDINARY_API_SECRET). Tidak dihantar ke pelayar, tidak disimpan di RTDB.
   - Pelayar hanya menerima tandatangan sekali guna untuk SATU public_id dalam folder kedai sendiri.
   - Rekod produk (img/imageUrls/cloudinaryPublicIds) hanya ditulis oleh pelayan selepas imej disahkan melalui Cloudinary
     Admin API (format JPEG/PNG/WebP, ≤5MB, milik folder kedai itu, ditandatangani oleh kita). URL rawak daripada klien ditolak.
   - Had penggunaan: 30 tandatangan sehari setiap Vendor; kuota bulanan Cloudinary dipantau, muat naik dihentikan pada 100%.
   - Tiada naik taraf pelan automatik; gambar sedia ada tidak pernah dipadam kerana kuota.
   - Imej lama dipadam hanya bila tiada produk lain dalam kedai itu masih merujuknya. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');

const MAX_IMG = 3, MAX_BYTES = 5 * 1024 * 1024, FORMATS = ['jpg', 'jpeg', 'png', 'webp'];
const DAILY_SIGN = 30, WARN_PCT = 80, USAGE_TTL = 6 * 3600 * 1000, PENDING_TTL = 24 * 3600 * 1000;
const NOT_SET = 'BELUM_DITETAPKAN';
const { shapeWarnings } = require('./lib/cldcred');

module.exports = function (db, requireAuth, isAdmin, cfgFns) {
  // Ujian emulator sahaja: global.__cldFetch menggantikan Cloudinary (tiada rangkaian/akaun dalam ujian).
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  const api = {};
  // Emulator sahaja: CLOUDINARY_API_BASE menghala ke stub tempatan untuk ujian UI. Produksi sentiasa api.cloudinary.com.
  const BASE = () => (process.env.FUNCTIONS_EMULATOR === 'true' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.CLOUDINARY_API_BASE || '') ? process.env.CLOUDINARY_API_BASE : 'https://api.cloudinary.com');
  const val = async (p) => (await db.ref(p).once('value')).val();
  const cfg = () => {
    const g = (f) => { try { const v = String(f() || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(cfgFns.cloudName), apiKey: g(cfgFns.apiKey), apiSecret: g(cfgFns.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName));
    return c;
  };
  /* Semakan pasangan API Key + API Secret (Admin API /ping, Basic auth). Pasangan yang sama digunakan untuk tandatangan,
     jadi jika ini gagal (401/403), setiap muat naik akan ditolak "Invalid Signature". Cache dalam memori sahaja (10 minit);
     tiada nilai/cincangan rahsia disimpan. Gagal rangkaian/tidak diketahui → tidak menyekat (Cloudinary tetap mengesahkan). */
  const CRED_TTL = 10 * 60 * 1000; let credMemo = null;
  async function credCheck(c, force) {
    const key = crypto.createHash('sha256').update(c.cloudName + '|' + c.apiKey + '|' + c.apiSecret).digest('hex');   // memori sahaja
    if (!force && credMemo && credMemo.key === key && Date.now() - credMemo.at < CRED_TTL) return credMemo.out;
    let out;
    try {
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/ping', { headers: { Authorization: auth(c) } });
      const j = await r.json().catch(() => ({}));
      if (r.ok) out = { state: 'ok' };
      else if (r.status === 401 || r.status === 403) out = { state: 'salah', http: r.status, message: String((j.error && j.error.message) || '').replace(/[0-9a-f]{40}/gi, '…').slice(0, 160) };
      else out = { state: 'tidak-disemak', http: r.status };
    } catch (e) { out = { state: 'tidak-disemak', message: 'rangkaian: ' + String(e.message || e).slice(0, 80) }; }
    out.at = Date.now(); credMemo = { key, at: Date.now(), out };
    if (out.state === 'salah') await db.ref('imgUsage/credBad').set({ at: out.at, http: out.http || null }).catch(() => {});
    else if (out.state === 'ok') await db.ref('imgUsage/credBad').remove().catch(() => {});
    return out;
  }
  const BAD_CRED = 'Muat naik gambar belum boleh digunakan: tetapan Cloudinary di pelayan MYRIDERKU tidak sah (API Key dan API Secret tidak sepadan). Admin perlu membetulkan tetapan. Produk anda tetap boleh disimpan tanpa gambar.';
  const NOT_CONFIGURED = 'Muat naik gambar belum diaktifkan. Pasukan MYRIDERKU perlu tetapkan Cloudinary (Cloud Name, API Key dan API Secret). Produk masih boleh disimpan tanpa gambar.';
  const sign = (params, secret) => {
    const s = Object.keys(params).filter((k) => params[k] !== '' && params[k] != null).sort().map((k) => k + '=' + params[k]).join('&');
    return crypto.createHash('sha1').update(s + secret).digest('hex');
  };
  const auth = (c) => 'Basic ' + Buffer.from(c.apiKey + ':' + c.apiSecret).toString('base64');
  const itemIdOk = (s) => /^[A-Za-z0-9_-]{6,40}$/.test(String(s || ''));
  const folderOf = (uid) => 'myriderku/products/' + uid;
  const pidKey = (pid) => String(pid).split('/').pop();
  const isCloudUrl = (u, c) => typeof u === 'string' && u.startsWith('https://res.cloudinary.com/' + c.cloudName + '/');

  async function vendorOf(uid) {
    const v = await val('vendors/' + uid);
    if (!v || v.approved !== true || v.suspended === true) throw new HttpsError('permission-denied', 'Akaun Vendor belum diluluskan atau sedang digantung.');
    return v;
  }

  /* --- Pemantauan kuota bulanan Cloudinary (cache 6 jam) --- */
  async function usage(c, force) {
    const cache = (await val('imgUsage/cache')) || null;
    if (!force && cache && Date.now() - (cache.at || 0) < USAGE_TTL) return cache;
    try {
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/usage', { headers: { Authorization: auth(c) } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('usage ' + r.status + ' ' + ((j.error && j.error.message) || ''));
      const cr = j.credits || {};
      const pct = Number.isFinite(+cr.used_percent) ? +cr.used_percent : (cr.limit ? (100 * (+cr.usage || 0)) / +cr.limit : 0);
      const out = { at: Date.now(), pct: Math.round(pct * 10) / 10, credits: { usage: +cr.usage || 0, limit: +cr.limit || 0 }, plan: String(j.plan || ''),
        storageBytes: (j.storage && +j.storage.usage) || 0, bandwidthBytes: (j.bandwidth && +j.bandwidth.usage) || 0, level: pct >= 100 ? 'habis' : pct >= WARN_PCT ? 'amaran' : 'ok' };
      await db.ref('imgUsage/cache').set(out);
      if (out.level !== 'ok') await db.ref('imgUsage/alerts/' + new Date().toISOString().slice(0, 7)).update({ [out.level]: out.at });
      return out;
    } catch (e) {
      console.error('cloudinary usage', e.message);
      return cache;   // gagal semak ≠ sekat; Cloudinary sendiri menolak bila kuota habis dan klien boleh cuba semula
    }
  }

  /* --- 1. Tandatangan muat naik (satu imej) --- */
  api.productImageSign = async (req) => {
    const uid = requireAuth(req); await vendorOf(uid);
    const itemId = String((req.data || {}).itemId || '');
    if (!itemIdOk(itemId)) throw new HttpsError('invalid-argument', 'ID produk tidak sah.');
    const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', NOT_CONFIGURED);
    if ((await credCheck(c, false)).state === 'salah') throw new HttpsError('failed-precondition', BAD_CRED);
    const u = await usage(c, false);
    if (u && u.pct >= 100) throw new HttpsError('resource-exhausted', 'Kuota percuma muat naik gambar MYRIDERKU bulan ini telah habis. Gambar sedia ada kekal dipaparkan. Cuba lagi apabila kuota dibuka semula.');
    const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
    let over = false;
    await db.ref('imgRL/' + uid + '/' + day).transaction((n) => { over = false; if ((n || 0) >= DAILY_SIGN) { over = true; return; } return (n || 0) + 1; });
    if (over) throw new HttpsError('resource-exhausted', 'Had muat naik gambar hari ini (' + DAILY_SIGN + ') telah dicapai. Cuba lagi esok.');
    const ts = Math.floor(Date.now() / 1000), publicId = 'p_' + itemId + '_' + crypto.randomBytes(6).toString('hex');
    const params = { allowed_formats: 'jpg,png,webp', folder: folderOf(uid), public_id: publicId, timestamp: ts };
    await db.ref('imgPending/' + uid + '/' + publicId).set({ itemId, at: Date.now() });
    return { cloudName: c.cloudName, apiKey: c.apiKey, timestamp: ts, signature: sign(params, c.apiSecret), folder: params.folder, publicId,
      allowedFormats: params.allowed_formats, uploadUrl: BASE() + '/v1_1/' + c.cloudName + '/image/upload', maxBytes: MAX_BYTES };
  };

  async function resource(c, pid) {
    const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/resources/image/upload/' + pid.split('/').map(encodeURIComponent).join('/'), { headers: { Authorization: auth(c) } });
    if (r.status === 404) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new HttpsError('unavailable', 'Tidak dapat mengesahkan gambar dengan Cloudinary. Cuba lagi.');
    return j;
  }
  async function destroy(c, pid) {
    const ts = Math.floor(Date.now() / 1000), p = { public_id: pid, timestamp: ts };
    const body = new URLSearchParams({ public_id: pid, timestamp: String(ts), api_key: c.apiKey, signature: sign(p, c.apiSecret) });
    const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/destroy', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
    const j = await r.json().catch(() => ({}));
    return r.ok && (j.result === 'ok' || j.result === 'not found');
  }
  const pidsOf = (item) => (item && Array.isArray(item.cloudinaryPublicIds) ? item.cloudinaryPublicIds.filter((x) => typeof x === 'string' && x) : []);
  /** Padam imej yang dibuang HANYA jika tiada produk lain dalam kedai masih merujuknya. */
  async function cleanup(c, uid, removed, exceptItem) {
    if (!removed.length || !c.ok) return [];
    const menu = (await val('vmenu/' + uid)) || {};
    const used = new Set();
    for (const [id, m] of Object.entries(menu)) { if (id === exceptItem) continue; pidsOf(m).forEach((p) => used.add(p)); (Array.isArray(m && m.img) ? m.img : []).forEach((u) => removed.forEach((p) => { if (String(u).includes('/' + p + '.') || String(u).endsWith('/' + p)) used.add(p); })); }
    const gone = [];
    for (const p of removed) {
      if (used.has(p) || !p.startsWith(folderOf(uid) + '/')) continue;
      try { if (await destroy(c, p)) gone.push(p); else await db.ref('imgTrash/' + uid + '/' + pidKey(p)).set({ pid: p, at: Date.now() }); }
      catch (e) { console.error('destroy', p, e.message); await db.ref('imgTrash/' + uid + '/' + pidKey(p)).set({ pid: p, at: Date.now() }); }
    }
    return gone;
  }

  /* --- 2. Tetapkan gambar produk (selepas muat naik) --- */
  api.productImagesSet = async (req) => {
    const uid = requireAuth(req); await vendorOf(uid);
    const d = req.data || {}, itemId = String(d.itemId || '');
    if (!itemIdOk(itemId)) throw new HttpsError('invalid-argument', 'ID produk tidak sah.');
    const keep = Array.isArray(d.keep) ? d.keep.map(String) : [], add = Array.isArray(d.add) ? d.add.map(String) : [];
    if (keep.length + add.length > MAX_IMG) throw new HttpsError('invalid-argument', 'Maksimum ' + MAX_IMG + ' gambar setiap produk.');
    const item = await val('vmenu/' + uid + '/' + itemId);
    if (!item) throw new HttpsError('not-found', 'Produk tidak ditemui dalam kedai anda. Simpan produk dahulu.');
    const c = cfg();
    if (add.length && !c.ok) throw new HttpsError('failed-precondition', NOT_CONFIGURED);
    // Gambar dikekalkan MESTI sudah ada pada produk ini (tiada URL rawak daripada klien).
    const curImg = Array.isArray(item.img) ? item.img.map(String) : [], curPids = pidsOf(item);
    for (const u of keep) if (!curImg.includes(u)) throw new HttpsError('permission-denied', 'Gambar tidak sah untuk produk ini.');
    const pending = (await val('imgPending/' + uid)) || {};
    const urls = keep.slice(), pids = curPids.filter((p) => keep.some((u) => isCloudUrl(u, c) && (u.includes('/' + p + '.') || u.endsWith('/' + p))));
    for (const pid of add) {
      if (!pid.startsWith(folderOf(uid) + '/p_' + itemId + '_') || !/^[A-Za-z0-9/_-]{10,200}$/.test(pid)) throw new HttpsError('permission-denied', 'Gambar bukan milik produk kedai anda.');
      if (pids.includes(pid)) continue;   // cuba semula: elak gambar berganda
      const pk = pidKey(pid);
      if (!pending[pk] && !curPids.includes(pid)) throw new HttpsError('permission-denied', 'Gambar ini tidak dimuat naik melalui MYRIDERKU.');
      const r = await resource(c, pid);
      if (!r) throw new HttpsError('not-found', 'Gambar belum diterima oleh Cloudinary. Muat naik semula.');
      const fmt = String(r.format || '').toLowerCase();
      if (!FORMATS.includes(fmt) || !(+r.bytes > 0) || +r.bytes > MAX_BYTES || !/^https:\/\//.test(String(r.secure_url || ''))) {
        await destroy(c, pid).catch(() => {});
        throw new HttpsError('invalid-argument', 'Gambar ditolak: hanya JPEG, PNG atau WebP, maksimum 5MB.');
      }
      urls.push(String(r.secure_url)); pids.push(pid);
    }
    const uniq = [...new Set(urls)].slice(0, MAX_IMG);
    const now = Date.now();
    await db.ref('vmenu/' + uid + '/' + itemId).update({ img: uniq.length ? uniq : null, imageUrls: uniq.length ? uniq : null, cloudinaryPublicIds: pids.length ? pids : null,
      imageCount: uniq.length, productId: itemId, updatedAt: now });
    const upd = {}; add.forEach((p) => { upd[pidKey(p)] = null; }); if (Object.keys(upd).length) await db.ref('imgPending/' + uid).update(upd);
    const removed = curPids.filter((p) => !pids.includes(p));
    const deleted = await cleanup(c, uid, removed, itemId);
    if (uniq[0] && !((await val('vshops/' + uid + '/thumb')))) await db.ref('vshops/' + uid + '/thumb').set(uniq[0]).catch(() => {});
    return { ok: true, itemId, imageUrls: uniq, imageCount: uniq.length, deleted: deleted.length };
  };

  /* --- 3. Produk dipadam → bersihkan imej yang tidak lagi dirujuk --- */
  api.onMenuItemWritten = async (uid, itemId, before, after) => {
    if (!before || after) return null;
    const c = cfg(); if (!c.ok) return null;
    return cleanup(c, uid, pidsOf(before), itemId);
  };

  /* --- 4. Admin: status konfigurasi & kuota (tiada rahsia dipulangkan) --- */
  api.adminImageStatus = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const c = cfg();
    const out = { configured: c.ok, cloudName: c.cloudName || null, apiKeySet: !!c.apiKey, apiSecretSet: !!c.apiSecret, warnPct: WARN_PCT, dailyLimitPerVendor: DAILY_SIGN,
      setup: c.ok ? null : ['Daftar akaun Cloudinary Free (tanpa kad kredit).', 'Cloudinary Console → Settings → API Keys: salin Cloud Name, API Key dan API Secret (pasangan yang sama).',
        'Vercel → projek API → Settings → Environment Variables: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (tampal nilai sahaja, tanpa tanda petik). Atau satu pemboleh ubah CLOUDINARY_URL=cloudinary://KEY:SECRET@CLOUD.',
        'Redeploy projek Vercel, kemudian tekan Semak semula di sini.'] };
    if (c.ok) {
      out.credentials = await credCheck(c, !!(req.data && req.data.refresh));
      out.usage = await usage(c, !!(req.data && req.data.refresh));
    }
    out.warnings = shapeWarnings(c);
    const trash = (await val('imgTrash')) || {};
    out.pendingDeletes = Object.values(trash).reduce((a, x) => a + Object.keys(x || {}).length, 0);
    return out;
  };

  api._sign = sign;
  api._credReset = () => { credMemo = null; };
  api.PENDING_TTL = PENDING_TTL;
  return api;
};
