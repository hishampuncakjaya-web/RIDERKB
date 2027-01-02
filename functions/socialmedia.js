/* MYRIDERKU — Gambar Komuniti melalui Cloudinary Free (FASA 0 Rider OS, keputusan Pengasas #1).
   Masalah asal: gambar siaran/stori/ulasan disimpan sebagai Base64 dalam RTDB (social/media, social/storyMedia).
   Keputusan Pengasas:
   - Muat naik gambar komuniti DIMATIKAN sementara (suis Kunci Ciri `gambarKomuniti`, lalai MATI) sehingga
     Cloud Name, API Key dan API Secret Cloudinary ditetapkan. Suis tidak boleh dihidupkan tanpa ketiga-tiga kunci.
   - Siaran teks, suka, komen, balasan dan stori teks terus berfungsi.
   - Gambar Base64 sedia ada TIDAK dipadam. Alat pindah (Admin) memuat naik salinan ke Cloudinary, mengesahkan URL
     benar-benar memaparkan imej, kemudian merekod social/mediaCld/{pid}. Data asal kekal sehingga Pengasas meluluskan.
   - Paparan mengutamakan URL Cloudinary yang disahkan; jika tiada, Base64 lama masih dipaparkan.
   KESELAMATAN: API Secret hanya di pelayan (environment variables). Pelayar tidak menerima tandatangan atau kunci;
   pelayan sendiri memuat naik (signed upload) dan hanya URL https://res.cloudinary.com/{cloud}/ diterima.
   KOS: Cloudinary Free sahaja. Kuota bulanan dibaca daripada imgUsage/cache (images.js); muat naik dihentikan pada 100%.
   Data: social/mediaCld/{pid} = { url, publicId, bytes, src: 'pindah'|'baru', srcLen, srcSha, at, verifiedAt, by }
         social/storyCld/{sid}  = { url, publicId, at }
         social/mediaMig/{errors/{pid}, last} */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { shallowKeys } = require('./lib/shallow');

const NOT_SET = 'BELUM_DITETAPKAN';
const IMG = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/=]+)$/;
const KEY = /^[A-Za-z0-9_-]{6,40}$/;
const OFF_MSG = 'Muat naik gambar Komuniti dihentikan sementara sehingga simpanan gambar Cloudinary siap. Siaran teks masih boleh dihantar.';
const MAX_BATCH = 20;

module.exports = function (db, feat, cfgFns) {
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  const BASE = () => (process.env.FUNCTIONS_EMULATOR === 'true' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.CLOUDINARY_API_BASE || '') ? process.env.CLOUDINARY_API_BASE : 'https://api.cloudinary.com');
  const val = async (p) => (await db.ref(p).once('value')).val();
  const cfg = () => {
    const g = (f) => { try { const v = String((f && f()) || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(cfgFns.cloudName), apiKey: g(cfgFns.apiKey), apiSecret: g(cfgFns.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName));
    return c;
  };
  const sign = (params, secret) => {
    const s = Object.keys(params).filter((k) => params[k] !== '' && params[k] != null).sort().map((k) => k + '=' + params[k]).join('&');
    return crypto.createHash('sha1').update(s + secret).digest('hex');
  };
  const cloudUrl = (u, c) => typeof u === 'string' && u.startsWith('https://res.cloudinary.com/' + c.cloudName + '/');
  async function quotaFull() { const u = await val('imgUsage/cache'); return !!(u && Number(u.pct) >= 100); }

  async function upload(dataUrl, folder, publicId) {
    const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', OFF_MSG);
    if (await quotaFull()) throw new HttpsError('resource-exhausted', 'Kuota percuma gambar MYRIDERKU bulan ini telah habis. Siaran teks masih boleh dihantar.');
    const ts = Math.floor(Date.now() / 1000), params = { folder, public_id: publicId, timestamp: ts, overwrite: 'false' };
    const form = new URLSearchParams(Object.assign({}, params, { file: dataUrl, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    let j;
    try {
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      j = await r.json().catch(() => ({}));
      if (!r.ok || !j.public_id) throw new Error('upload ' + r.status + ' ' + ((j.error && j.error.message) || ''));
    } catch (e) {
      console.error('komuniti upload', publicId, e.message);
      throw new HttpsError('unavailable', 'Gambar tidak dapat dimuat naik sekarang. Cuba lagi sebentar.');
    }
    if (!cloudUrl(j.secure_url, c)) throw new HttpsError('internal', 'URL gambar tidak sah daripada Cloudinary.');
    return { url: j.secure_url, publicId: j.public_id, bytes: +j.bytes || 0 };
  }
  /** Sahkan URL benar-benar memaparkan imej (GET, status 200, Content-Type image/*, saiz > 0). */
  async function verify(url) {
    try {
      const r = await fetchImpl(url, { method: 'GET' });
      const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
      if (!r.ok || !/^image\//.test(ct)) return false;
      const b = await r.arrayBuffer();
      return b && b.byteLength > 0;
    } catch (_) { return false; }
  }
  async function destroy(publicId) {   // terbaik-usaha: dipanggil hanya bila pemilik/Admin memadam siaran atau stori luput
    const c = cfg(); if (!c.ok || !publicId) return false;
    try {
      const ts = Math.floor(Date.now() / 1000), params = { public_id: publicId, timestamp: ts };
      const form = new URLSearchParams(Object.assign({}, params, { api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/destroy', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      return r.ok;
    } catch (e) { console.warn('komuniti destroy', publicId, e.message); return false; }
  }

  const api = {};
  api.ready = () => cfg().ok;
  api.on = async () => cfg().ok && await feat.isOn('gambarKomuniti');
  /** Gambar baharu (siaran / ulasan / stori). Suis mati → ditolak dengan mesej jelas; teks tidak terjejas. */
  api.take = async (img, kind, id) => {
    if (!img) return null;
    if (!(await api.on())) throw new HttpsError('failed-precondition', OFF_MSG);
    if (img.length > 360000 || !IMG.test(img)) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~260KB selepas mampatan).');
    const up = await upload(img, kind === 'stori' ? 'myriderku/stori' : 'myriderku/komuniti', (kind === 'stori' ? 'st_' : 'p_') + id);
    return Object.assign(up, { at: Date.now() });
  };
  /** Paparan: URL Cloudinary disahkan dahulu, kemudian Base64 lama (tidak dipadam). */
  api.postImg = async (pid) => { const c = await val('social/mediaCld/' + pid); return (c && c.url) || (await val('social/media/' + pid)) || null; };
  api.storyImg = async (sid) => { const c = await val('social/storyCld/' + sid); return (c && c.url) || (await val('social/storyMedia/' + sid)) || null; };
  /** Pasar MYRIDERKU: muat naik ke folder sendiri (pemanggil semak suis 'pasar'). Tiada Base64 dalam RTDB. */
  api.upTo = async (img, folder, id) => {
    if (!cfg().ok) throw new HttpsError('failed-precondition', 'Gambar belum dikonfigurasi (Cloudinary). Hubungi Pasukan Sokongan MYRIDERKU.');
    if (String(img).length > 360000 || !IMG.test(img)) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar (maks ~260KB selepas mampatan).');
    return upload(img, folder, id);
  };
  api.destroyId = (publicId) => destroy(publicId);
  api.drop = async (path) => { const c = await val(path); if (c && c.publicId) await destroy(c.publicId); };

  /* ---------- Admin: status & pindah Base64 → Cloudinary ---------- */
  api.status = async () => {   // kunci sahaja (shallow) — gambar tidak dimuat turun semasa semakan
    const [ids, done, errs, last] = await Promise.all([shallowKeys(db, 'social/media'), val('social/mediaCld'), val('social/mediaMig/errors'), val('social/mediaMig/last')]);
    const d = done || {};
    const migrated = ids.filter((pid) => d[pid] && d[pid].verifiedAt).length;
    return { ok: true, ready: cfg().ok, on: await api.on(), base64: { count: ids.length },
      migrated, pending: ids.length - migrated, errors: Object.keys(errs || {}).length, last: last || null,
      quotaFull: await quotaFull(), note: 'Data Base64 asal tidak dipadam oleh alat pindah. Pembuangan hanya melalui Tempoh Simpan Gambar yang dihidupkan Admin.' };
  };
  api.migrate = async (d, by) => {
    const c = cfg();
    if (!c.ok) throw new HttpsError('failed-precondition', 'Tetapkan CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY dan CLOUDINARY_API_SECRET dalam environment variables backend dahulu.');
    const limit = Math.max(1, Math.min(MAX_BATCH, Math.floor(Number(d.limit) || 10))), dry = d.dryRun === true;
    const [keys, done] = await Promise.all([shallowKeys(db, 'social/media'), val('social/mediaCld')]);
    const ids = keys.map((pid) => ({ pid, len: null }));
    const left = ids.filter((x) => !((done || {})[x.pid] && done[x.pid].verifiedAt)), todo = left.slice(0, limit);
    if (dry) return { ok: true, dryRun: true, wouldMigrate: todo.map((x) => ({ pid: x.pid })), pending: left.length };
    const res = [];
    for (const x of todo) {
      const src = String((await val('social/media/' + x.pid)) || '');
      if (!KEY.test(x.pid) || !IMG.test(src)) { res.push({ pid: x.pid, ok: false, why: 'bukan imej Base64 sah' }); await db.ref('social/mediaMig/errors/' + x.pid).set({ why: 'format', at: Date.now() }); continue; }
      try {
        // public_id tetap (p_{pid}) + overwrite=false: jalankan semula selamat, tiada salinan berganda
        let up;
        try { up = await upload(src, 'myriderku/komuniti', 'p_' + x.pid); }
        catch (e) { if (e.code === 'resource-exhausted') throw e; up = null; }
        if (!up) throw new Error('muat naik gagal');
        if (!(await verify(up.url))) throw new Error('URL tidak memaparkan imej');
        const rec = { url: up.url, publicId: up.publicId, bytes: up.bytes, src: 'pindah', srcLen: src.length,
          srcSha: crypto.createHash('sha256').update(src).digest('hex'), at: Date.now(), verifiedAt: Date.now(), by };
        await db.ref().update({ ['social/mediaCld/' + x.pid]: rec, ['social/mediaMig/errors/' + x.pid]: null });
        res.push({ pid: x.pid, ok: true, url: up.url });
      } catch (e) {
        if (e.code === 'resource-exhausted') { res.push({ pid: x.pid, ok: false, why: 'kuota habis' }); break; }
        await db.ref('social/mediaMig/errors/' + x.pid).set({ why: String(e.message || e).slice(0, 120), at: Date.now() });
        res.push({ pid: x.pid, ok: false, why: String(e.message || e).slice(0, 120) });
      }
    }
    const sum = { at: Date.now(), by, tried: res.length, ok: res.filter((r) => r.ok).length };
    await db.ref('social/mediaMig/last').set(sum);
    return { ok: true, results: res, summary: sum };
  };
  return api;
};
module.exports.OFF_MSG = OFF_MSG;
