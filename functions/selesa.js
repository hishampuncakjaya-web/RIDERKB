/* ⏸️ Rehat Sekejap Kedai (suis rehatKedai) · ❤️ Menu Kegemaran (suis menuKegemaran) · 🛡️ Kongsi Syif Rider (suis kongsiSyif).
   Tiada sentuhan wang, komisen, wallet, settlement atau harga.
   - Rehat: vshops/{v}/rehat = masa buka semula (15/30/60 min). waktu.openNow menganggap kedai TUTUP sehingga masa itu
     (disahkan pelayan semasa pesanan dibuat) — kedai buka semula sendiri tanpa sentuhan Vendor. Maks 4 rehat sehari.
   - Kegemaran: fav/{uid}/{v}_{item} + favIdx/{v}_{item}/{uid}. Notifikasi Flash Sale kepada peminat item (flash.js).
   - Kongsi Syif: syif/{token} = {uid, at, exp}. Keluarga buka syif.html?t=… — nama ringkas, status (Online / Dalam penghantaran /
     Offline) & lokasi HANYA semasa Rider online (dikemas kini < 10 min). Tamat bila Rider tutup, offline > 30 min, atau 16 jam.
     Alamat pelanggan / butiran pesanan TIDAK didedahkan. */
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const MYT = 8 * 3600e3;
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10);
const ID = /^[A-Za-z0-9_-]{4,128}$/, TOK = /^[a-f0-9]{32}$/;

module.exports = (db, requireAuth, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => deps.feat.isOn(k);
  const member = (req) => { const uid = requireAuth(req), p = req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; if (p === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar akaun untuk guna ciri ini.'); return uid; };
  const api = {};

  /* ---------- ⏸️ Rehat Sekejap Kedai ---------- */
  api.rehatKedai = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || '');
    if (!(await on('rehatKedai'))) return { enabled: false };
    const v = await val('vendors/' + uid); if (!v || v.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.');
    const now = Date.now();
    if (op === 'mula') {
      const min = +d.min; if (![15, 30, 60].includes(min)) throw new HttpsError('invalid-argument', 'Pilih 15, 30 atau 60 minit.');
      const r = await db.ref('rehatHari/' + ymd(now) + '/' + uid).transaction((n) => ((+n || 0) >= 4 ? undefined : (+n || 0) + 1));
      if (!r.committed) throw new HttpsError('resource-exhausted', 'Maksimum 4 kali rehat sehari. Guna suis Tutup jika perlu berhenti lebih lama.');
      const hingga = now + min * 60e3; await db.ref('vshops/' + uid + '/rehat').set(hingga);
      return { enabled: true, ok: true, hingga };
    }
    if (op === 'tamat') { await db.ref('vshops/' + uid + '/rehat').remove(); return { enabled: true, ok: true }; }
    const h = +(await val('vshops/' + uid + '/rehat')) || 0;
    return { enabled: true, hingga: h > now ? h : null, baki: Math.max(0, 4 - (+(await val('rehatHari/' + ymd(now) + '/' + uid)) || 0)) };
  };

  /* ---------- ❤️ Menu Kegemaran ---------- */
  api.kegemaran = async (req) => {
    const d = req.data || {}, op = String(d.op || 'senarai');
    if (!(await on('menuKegemaran'))) return { enabled: false };
    const uid = member(req);
    if (op === 'tukar') {
      const v = String(d.v || ''), i = String(d.item || ''); if (!ID.test(v) || !ID.test(i)) throw new HttpsError('invalid-argument', 'Item tidak sah.');
      const k = v + '_' + i, cur = await val('fav/' + uid + '/' + k);
      if (cur) { await db.ref().update({ ['fav/' + uid + '/' + k]: null, ['favIdx/' + k + '/' + uid]: null }); return { enabled: true, suka: false }; }
      const m = await val('vmenu/' + v + '/' + i); if (!m || !m.n) throw new HttpsError('not-found', 'Menu tidak ditemui.');
      const n = Object.keys((await val('fav/' + uid)) || {}).length; if (n >= 100) throw new HttpsError('resource-exhausted', 'Maksimum 100 menu kegemaran.');
      await db.ref().update({ ['fav/' + uid + '/' + k]: { v, i, at: Date.now() }, ['favIdx/' + k + '/' + uid]: 1 });
      return { enabled: true, suka: true };
    }
    const F = (await val('fav/' + uid)) || {}, now = Date.now();
    const rows = await Promise.all(Object.keys(F).map(async (k) => {
      const f = F[k], [m, s] = await Promise.all([val('vmenu/' + f.v + '/' + f.i), val('vshops/' + f.v)]);
      if (!m || !s) return null;
      const fs = m.fs && +m.fs.end > now && +m.fs.start <= now && (+m.fs.qty || 0) > 0;
      const im = (Array.isArray(m.imageUrls) && m.imageUrls[0]) || (Array.isArray(m.img) ? m.img[0] : '');
      return { v: f.v, item: f.i, n: String(m.n).slice(0, 60), kedai: String(s.name || 'Kedai').slice(0, 40), img: /^https:/.test(im || '') ? im : '', ada: m.on !== false && m.st !== 0, buka: s.open === true && !(+s.rehat > now), flash: !!fs, at: f.at };
    }));
    return { enabled: true, list: rows.filter(Boolean).sort((a, b) => (b.flash - a.flash) || (b.buka - a.buka) || (b.at - a.at)), ids: Object.keys(F) };
  };
  /** Dipanggil oleh flash.js selepas Flash Sale dicipta: maklumkan peminat item (kecuali yang sudah dimaklumkan sebagai pengikut). */
  api.flashFav = async (v, item, msg, skip) => {
    if (!(await on('menuKegemaran')) || !deps.push || !deps.push.toUser) return 0;
    const fans = Object.keys((await val('favIdx/' + v + '_' + item)) || {}).filter((u) => !(skip && skip[u])).slice(0, 1000);
    await Promise.all(fans.map((u) => deps.push.toUser(u, ['customer'], msg).catch(() => null)));
    return fans.length;
  };

  /* ---------- 🛡️ Kongsi Syif Rider ---------- */
  const status = async (uid) => {
    const r = (await val('riders/' + uid)) || {}, now = Date.now(), fresh = r.t && now - +r.t < 10 * 60e3;
    let st = r.online === true && fresh ? 'online' : 'offline';
    if (st === 'online') { const L = (await db.ref('orders').orderByChild('riderUid').equalTo(uid).limitToLast(20).once('value')).val() || {}; if (Object.values(L).some((o) => o && ['diterima', 'diambil'].includes(o.status))) st = 'hantar'; }
    return { r, st, fresh, now };
  };
  api.kongsiSyif = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (!(await on('kongsiSyif'))) return { enabled: false };
    if (op === 'lihat') {   // keluarga: sesiapa yang ada pautan (token 128-bit ialah kuncinya; tiada log masuk)
      const t = String(d.t || ''); const s = TOK.test(t) ? await val('syif/' + t) : null;
      if (!s) throw new HttpsError('not-found', 'Pautan syif tidak sah atau sudah tamat.');
      const x = await status(s.uid);
      const offLong = !(x.r.online === true) && (!x.r.t || x.now - +x.r.t > 30 * 60e3) && x.now - s.at > 30 * 60e3;
      if (x.now > +s.exp || offLong) { await db.ref().update({ ['syif/' + t]: null, ['riders/' + s.uid + '/syifTok']: null }); throw new HttpsError('not-found', 'Syif sudah tamat. Rider selamat offline 👋'); }
      const nm = String(x.r.name || 'Rider').trim().split(/\s+/)[0].slice(0, 16);
      return { enabled: true, nama: nm, st: x.st, kemas: x.r.t ? +x.r.t : null, lok: x.st !== 'offline' && isFinite(+x.r.lat) && isFinite(+x.r.lng) ? [+(+x.r.lat).toFixed(4), +(+x.r.lng).toFixed(4)] : null, mula: s.at, tamat: +s.exp };
    }
    const uid = member(req);
    const r = await val('riders/' + uid); if (!r || r.approved !== true) throw new HttpsError('permission-denied', 'Untuk Rider yang diluluskan sahaja.');
    if (op === 'buka') {
      const old = r.syifTok; if (old && TOK.test(old)) { const s = await val('syif/' + old); if (s && Date.now() < +s.exp) return { enabled: true, t: old, tamat: +s.exp }; }
      const t = crypto.randomBytes(16).toString('hex'), exp = Date.now() + 16 * 3600e3;
      await db.ref().update({ ['syif/' + t]: { uid, at: Date.now(), exp }, ['riders/' + uid + '/syifTok']: t });
      return { enabled: true, t, tamat: exp };
    }
    if (op === 'tutup') { if (r.syifTok && TOK.test(r.syifTok)) await db.ref('syif/' + r.syifTok).remove(); await db.ref('riders/' + uid + '/syifTok').remove(); return { enabled: true, ok: true }; }
    const s = r.syifTok && TOK.test(r.syifTok) ? await val('syif/' + r.syifTok) : null;
    return { enabled: true, t: s && Date.now() < +s.exp ? r.syifTok : null, tamat: s ? +s.exp : null };
  };
  return api;
};
