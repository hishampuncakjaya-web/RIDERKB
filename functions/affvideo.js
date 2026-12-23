/* MYRIDERKU Affiliate — Video Affiliate (kos sifar).
   Affiliate memuat naik video di TikTok / YouTube / Facebook / Instagram (akaun mereka sendiri; MYRIDERKU tidak menyimpan video),
   kemudian menghantar PAUTAN video ke sini. Pasukan Pengesahan menyemak; video yang diluluskan dipaparkan di halaman kedai sebagai pautan.
   Tiada bonus wang: Affiliate dibayar melalui komisen produk / ganjaran sedia ada bila jualan berlaku. Jualan melalui pautan
   bertanda video (vd=ID) dikira dalam statistik video.

   Data (pelayan sahaja; Rules root .read/.write = false):
     affVideos/{id}       = { uid, code, url, plat, v, pid?, title, cap?, status:'pending'|'approved'|'rejected'|'removed',
                              at, reviewedAt?, note?, reports?, stats:{orders, sales, sen} }
     affVideoBy/{uid}/{id} = true
     affVideoShop/{v}/{id} = at         (hanya video diluluskan; untuk paparan kedai)
     affVideoUrl/{hash}    = id         (elak pautan sama dihantar dua kali) */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const ID_RE = /^[A-Za-z0-9_-]{6,40}$/, UID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const DAY_LIMIT = 5, PENDING_LIMIT = 30;

/** Sahkan & normalkan pautan video. Hanya platform yang dibenarkan; https sahaja. */
function parseVideo(raw) {
  let u; try { u = new URL(String(raw || '').trim().slice(0, 400)); } catch (_) { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, ''), p = u.pathname.replace(/\/+$/, '');
  if (h === 'tiktok.com' && /^\/@[\w.-]{1,40}\/video\/\d{8,25}$/.test(p)) return { plat: 'tiktok', url: 'https://www.tiktok.com' + p };
  if ((h === 'vm.tiktok.com' || h === 'vt.tiktok.com') && /^\/[A-Za-z0-9]{5,20}$/.test(p)) return { plat: 'tiktok', url: 'https://' + h + p + '/' };
  if (h === 'youtube.com' && /^\/shorts\/[\w-]{11}$/.test(p)) return { plat: 'youtube', url: 'https://www.youtube.com' + p };
  if (h === 'youtube.com' && p === '/watch' && /^[\w-]{11}$/.test(u.searchParams.get('v') || '')) return { plat: 'youtube', url: 'https://www.youtube.com/watch?v=' + u.searchParams.get('v') };
  if (h === 'youtu.be' && /^\/[\w-]{11}$/.test(p)) return { plat: 'youtube', url: 'https://www.youtube.com/watch?v=' + p.slice(1) };
  if (h === 'instagram.com' && /^\/(reel|reels|p)\/[\w-]{5,40}$/.test(p)) return { plat: 'instagram', url: 'https://www.instagram.com' + p.replace('/reels/', '/reel/') + '/' };
  if (h === 'fb.watch' && /^\/[\w-]{5,30}$/.test(p)) return { plat: 'facebook', url: 'https://fb.watch' + p + '/' };
  if (h === 'facebook.com' && (/^\/(reel|watch)\/?\d{0,25}$/.test(p) || /^\/[\w.-]{1,80}\/videos\/[\w.-]{0,80}\/?\d{8,25}$/.test(p) || /^\/share\/[rv]\/[\w-]{5,30}$/.test(p))) {
    const v = u.searchParams.get('v'); return { plat: 'facebook', url: 'https://www.facebook.com' + p + (p === '/watch' && /^\d{8,25}$/.test(v || '') ? '?v=' + v : '') };
  }
  return null;
}

module.exports = function (db, requireAuth, isAdmin, deps) {
  deps = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const txt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const pub = (id, x) => ({ id, plat: x.plat, url: x.url, title: x.title || '', pid: x.pid || null, cap: x.cap || '', at: x.at });
  const own = (id, x) => Object.assign(pub(id, x), { v: x.v, code: x.code, status: x.status, note: x.note || '', stats: x.stats || { orders: 0, sales: 0, sen: 0 } });

  async function activeAffiliate(uid) {
    const p = await val('pembimbing/' + uid);
    if (!p || !p.code) throw new HttpsError('failed-precondition', 'Buka halaman MYRIDERKU Affiliate dahulu untuk mendapatkan kod anda.');
    if (p.status && p.status !== 'active') throw new HttpsError('failed-precondition', 'Akaun Affiliate anda tidak aktif.');
    if (p.hold && p.hold.confirmedFraud) throw new HttpsError('permission-denied', 'Akaun Affiliate anda ditahan. Hubungi Pasukan Sokongan MYRIDERKU.');
    return p;
  }

  const OPS = {
    async submit(req) {
      const uid = req.auth.uid, d = req.data || {};
      const p = await activeAffiliate(uid);
      const vid = parseVideo(d.url);
      if (!vid) throw new HttpsError('invalid-argument', 'Pautan video tidak sah. Salin pautan video daripada TikTok, YouTube (Shorts), Facebook atau Instagram (Reels).');
      const v = String(d.v || ''); if (!UID_RE.test(v)) throw new HttpsError('invalid-argument', 'Pilih kedai yang dipromosikan.');
      const [sh, vd] = await Promise.all([val('vshops/' + v), val('vendors/' + v)]);
      if (!sh || sh.suspended === true || (vd && (vd.suspended === true || vd.approved === false))) throw new HttpsError('failed-precondition', 'Kedai ini tidak tersedia.');
      if (v === uid) throw new HttpsError('failed-precondition', 'Video kedai sendiri dikongsi dari app Vendor, bukan sebagai Affiliate.');
      let pid = null, title = txt(sh.name, 60);
      if (d.pid) {
        pid = String(d.pid); if (!/^[A-Za-z0-9_-]{1,40}$/.test(pid)) throw new HttpsError('invalid-argument', 'Produk tidak sah.');
        const m = await val('vmenu/' + v + '/' + pid); if (!m || !m.n) throw new HttpsError('failed-precondition', 'Produk tidak dijumpai.');
        title = txt(m.n, 60) + ' · ' + title;
      }
      const mine = (await val('affVideoBy/' + uid)) || {}, now = Date.now();
      const rows = await Promise.all(Object.keys(mine).slice(-200).map((id) => val('affVideos/' + id)));
      if (rows.filter((x) => x && now - x.at < 864e5).length >= DAY_LIMIT) throw new HttpsError('resource-exhausted', 'Had ' + DAY_LIMIT + ' video sehari. Cuba lagi esok.');
      if (rows.filter((x) => x && x.status === 'pending').length >= PENDING_LIMIT) throw new HttpsError('resource-exhausted', 'Terlalu banyak video menunggu semakan. Tunggu Pasukan Pengesahan menyemak dahulu.');
      const h = crypto.createHash('sha1').update(vid.url).digest('hex').slice(0, 24);
      const id = 'v' + now.toString(36) + crypto.randomBytes(4).toString('hex');
      const claim = await tx(db.ref('affVideoUrl/' + h), (c) => (c ? undefined : id));
      if (!claim.committed) throw new HttpsError('already-exists', 'Pautan video ini sudah pernah dihantar.');
      const rec = { uid, code: p.code, url: vid.url, plat: vid.plat, v, pid, title, cap: txt(d.cap, 120) || null, status: 'pending', at: now, stats: { orders: 0, sales: 0, sen: 0 } };
      await db.ref().update({ ['affVideos/' + id]: rec, ['affVideoBy/' + uid + '/' + id]: true });
      return { ok: true, video: own(id, rec) };
    },
    async mine(req) {
      const ids = Object.keys((await val('affVideoBy/' + req.auth.uid)) || {}).slice(-100);
      const rows = await Promise.all(ids.map(async (id) => { const x = await val('affVideos/' + id); return x && x.status !== 'removed' ? own(id, x) : null; }));
      return { videos: rows.filter(Boolean).sort((a, b) => b.at - a.at) };
    },
    async remove(req) {
      const id = String((req.data || {}).id || ''), x = ID_RE.test(id) ? await val('affVideos/' + id) : null;
      if (!x || x.uid !== req.auth.uid) throw new HttpsError('not-found', 'Video tidak dijumpai.');
      await db.ref().update({ ['affVideos/' + id + '/status']: 'removed', ['affVideoShop/' + x.v + '/' + id]: null });
      shopCache.delete(x.v);
      return { ok: true };
    },
    /** Vendor: video Affiliate yang diluluskan tentang kedai sendiri + statistik jualan sebenar. */
    async vendor(req) {
      const v = req.auth.uid, ids = Object.keys((await val('affVideoShop/' + v)) || {});
      const rows = await Promise.all(ids.map(async (id) => { const x = await val('affVideos/' + id); return x && x.status === 'approved' && x.v === v ? Object.assign(pub(id, x), { stats: x.stats || {} }) : null; }));
      return { videos: rows.filter(Boolean).sort((a, b) => b.at - a.at) };
    },
    /** Vendor laporkan video yang mengelirukan → dibenderakan untuk Admin (video kekal sehingga Pasukan Pengesahan memutuskan). */
    async report(req) {
      const id = String((req.data || {}).id || ''), x = ID_RE.test(id) ? await val('affVideos/' + id) : null;
      if (!x || x.v !== req.auth.uid) throw new HttpsError('not-found', 'Video tidak dijumpai.');
      const reason = txt((req.data || {}).reason, 200) || 'Tiada sebab';
      await db.ref('affVideos/' + id + '/reports/' + req.auth.uid).set({ reason, at: Date.now() });
      await db.ref('fraudFlags').push({ type: 'video-report', uid: x.uid, vendorUid: x.v, videoId: id, url: x.url, reason, at: Date.now() });
      return { ok: true };
    },
  };

  const ADMIN_OPS = {
    async adminList(req) {
      const st = String((req.data || {}).status || 'pending');
      const all = (await db.ref('affVideos').orderByChild('status').equalTo(st).limitToLast(200).once('value')).val() || {};
      const shops = {};
      const rows = await Promise.all(Object.entries(all).map(async ([id, x]) => {
        if (!(x.v in shops)) shops[x.v] = (await val('vshops/' + x.v + '/name')) || '';
        const p = await val('pembimbing/' + x.uid);
        return Object.assign(own(id, x), { uid: x.uid, shop: shops[x.v], reports: x.reports ? Object.keys(x.reports).length : 0, hold: !!(p && p.hold) });
      }));
      return { videos: rows.sort((a, b) => b.at - a.at) };
    },
    async adminReview(req) {
      const d = req.data || {}, id = String(d.id || ''), x = ID_RE.test(id) ? await val('affVideos/' + id) : null;
      if (!x) throw new HttpsError('not-found', 'Video tidak dijumpai.');
      const ok = d.approve === true, now = Date.now(), note = txt(d.note, 200) || null;
      if (ok && x.status === 'approved') return { ok: true, status: 'approved' };
      await db.ref().update({
        ['affVideos/' + id + '/status']: ok ? 'approved' : 'rejected', ['affVideos/' + id + '/reviewedAt']: now, ['affVideos/' + id + '/note']: note,
        ['affVideoShop/' + x.v + '/' + id]: ok ? now : null,
      });
      shopCache.delete(x.v);
      if (deps.notify) { try { await deps.notify(x.uid, ok ? 'Video anda diluluskan 🎬' : 'Video anda tidak diluluskan', ok ? 'Video kini dipaparkan di halaman kedai.' : (note || 'Lihat butiran di MYRIDERKU Affiliate.')); } catch (_) {} }
      return { ok: true, status: ok ? 'approved' : 'rejected' };
    },
  };

  /** Paparan awam (tetamu dibenarkan): video diluluskan bagi satu kedai. Tiada uid / kod Affiliate didedahkan. */
  const shopCache = new Map();
  async function shop(req) {
    const v = String((req.data || {}).v || ''); if (!UID_RE.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const c = shopCache.get(v); if (c && Date.now() - c.at < 120000) return { videos: c.list };
    const ids = Object.entries((await val('affVideoShop/' + v)) || {}).sort((a, b) => b[1] - a[1]).slice(0, 20).map((e) => e[0]);
    const rows = await Promise.all(ids.map(async (id) => { const x = await val('affVideos/' + id); return x && x.status === 'approved' && x.v === v ? pub(id, x) : null; }));
    const list = rows.filter(Boolean); if (list.length) shopCache.set(v, { at: Date.now(), list });   // senarai kosong tidak dicache (bacaan murah) if (shopCache.size > 500) shopCache.clear();
    return { videos: list };
  }

  const api = {};
  api.affVideo = async (req) => {
    const op = String((req.data || {}).op || '');
    if (op === 'shop') return shop(req);
    requireAuth(req);
    if (ADMIN_OPS[op]) { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return ADMIN_OPS[op](req); }
    if (OPS[op]) return OPS[op](req);
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  };

  /** Dipanggil semasa pesanan marketplace dibuat: sahkan video (diluluskan, kod sama, kedai sama) → kira pesanan. */
  api.attachOrder = async (vd, code, vendorUid) => {
    if (!ID_RE.test(String(vd || ''))) return null;
    const x = await val('affVideos/' + vd);
    if (!x || x.status !== 'approved' || x.code !== code || x.v !== vendorUid) return null;
    await tx(db.ref('affVideos/' + vd + '/stats/orders'), (n) => (Number(n) || 0) + 1);
    return vd;
  };
  api._ = { parseVideo };
  return api;
};
module.exports.parseVideo = parseVideo;
