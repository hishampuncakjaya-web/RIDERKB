/* MYRIDERKU — 📰 Berita Kawasan. Suis: beritaKawasan (lalai MATI). Kos sifar.
   Suapan "apa yang baru berlaku" di kawasan pelanggan, daripada DATA SEBENAR sahaja (tiada berita rekaan / politik / gosip):
     • 🆕 Kedai baharu menyertai   • 🟢 Kedai dibuka   • 🍽️ Menu baharu   • 🏷️ Harga promosi produk   • 🎁 Promosi kedai
     • ⚡ Flash Sale aktif (flashIdx)   • 📣 Hebahan rasmi MYRIDERKU (hebahan Admin aktif untuk Customer/Semua)
   Menu & kedai tidak menyimpan masa dicipta, dan pencetus RTDB tidak berjalan di Vercel — jadi perubahan dikesan dengan
   membandingkan keadaan semasa dengan keadaan yang diingati (berita/st), sekurang-kurangnya 5 minit sekali (kunci transaksi).
   Imbasan pertama hanya MENGINGATI keadaan (tiada banjir "berita" untuk data lama).
   Harga dipaparkan = harga pelanggan (markup rasmi sama seperti marketplace). Tiada angka jualan kedai lain dipaparkan.
   Data: berita/st/{s|m}/... (keadaan), berita/ev/{id} (≤7 hari, ≤200), berita/like/{id}/{uid}, berita/likeN/{id}, berita/lock. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const UID = /^[A-Za-z0-9_-]{1,128}$/, EID = /^[A-Za-z0-9_-]{1,64}$/;
const SCAN = 5 * 60e3, KEEP = 7 * 864e5, MAXEV = 200, BUKA_GAP = 12 * 3600e3, RADIUS = 25;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const vPrice = (b) => { const base = r2(Math.max(0, +b || 0)); return r2(base + Math.max(1, r2(base * 0.10))); };
const rm = (n) => 'RM' + r2(n).toFixed(2);
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const hash = (s) => { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('beritaKawasan'));
  const real = (req) => { const p = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; return p && p !== 'anonymous'; };

  /** Bandingkan keadaan kedai/menu sekarang dengan yang diingati → tulis peristiwa baharu. */
  async function scan(now) {
    let go = false;
    await db.ref('berita/lock').transaction((t) => { go = false; if (t && now - Number(t) < SCAN) return; go = true; return now; });
    if (!go) return 0;
    const [shops, vend, menus, st] = await Promise.all([val('vshops'), val('vendors'), val('vmenu'), val('berita/st')]);
    const S = (st && st.s) || {}, M = (st && st.m) || {}, seeded = !!(st && st.seeded);
    const upd = {}, evs = [];
    const add = (t, v, sh, text, extra) => evs.push(Object.assign({ t, v, shop: clean(sh.name, 40) || 'Kedai', text: clean(text, 120), at: now, lat: +sh.lat || null, lng: +sh.lng || null }, extra || {}));
    for (const [v, sh] of Object.entries(shops || {})) {
      if (!UID.test(v) || !sh || typeof sh !== 'object') continue;
      const vd = (vend || {})[v] || {};
      if (vd.approved !== true || vd.suspended === true || sh.suspended === true || !sh.name) continue;
      const old = S[v], open = sh.open === true ? 1 : 0, ph = sh.promo ? hash(clean(sh.promo, 80)) : '';
      const nw = { o: open, p: ph, b: (old && old.b) || 0 };
      if (seeded && !old) add('kedai', v, sh, '🆕 ' + clean(sh.name, 40) + ' kini menyertai MYRIDERKU' + (sh.cat ? ' · ' + clean(sh.cat, 30) : ''));
      else if (seeded && old) {
        if (open && !old.o && now - (old.b || 0) > BUKA_GAP) { add('buka', v, sh, '🟢 ' + clean(sh.name, 40) + ' sudah dibuka — boleh pesan sekarang'); nw.b = now; }
        if (ph && ph !== old.p) add('promoKedai', v, sh, '🎁 ' + clean(sh.promo, 80));
      }
      upd['s/' + v] = nw;
      const menu = (menus || {})[v] || {}, km0 = M[v] || {};
      for (const [id, m] of Object.entries(menu)) {
        if (!EID.test(id) || !m || typeof m !== 'object') continue;
        const live = m.on !== false && m.st !== 0 && m.n && +m.p > 0;
        const pp = live && m.pp != null && +m.pp > 0 && +m.pp < +m.p ? 2 : 1;
        if (!live) { if (km0[id]) upd['m/' + v + '/' + id] = null; continue; }
        if (seeded && !km0[id]) add('menu', v, sh, '🍽️ Menu baharu di ' + clean(sh.name, 40) + ': ' + clean(m.n, 50) + ' · ' + rm(vPrice(pp === 2 ? m.pp : m.p)), { img: Array.isArray(m.img) ? String(m.img[0] || '').slice(0, 300) || null : null });
        else if (seeded && km0[id] === 1 && pp === 2) add('promo', v, sh, '🏷️ ' + clean(m.n, 50) + ' kini ' + rm(vPrice(m.pp)) + ' (dahulu ' + rm(vPrice(m.p)) + ') di ' + clean(sh.name, 40));
        if (km0[id] !== pp) upd['m/' + v + '/' + id] = pp;
      }
    }
    if (!seeded) upd.seeded = true;
    await db.ref('berita/st').update(upd);
    for (const e of evs.slice(0, 40)) await db.ref('berita/ev').push(e);
    // buang lama
    const all = (await db.ref('berita/ev').orderByChild('at').once('value')).val() || {};
    const keys = Object.keys(all).sort((a, b) => (all[a].at || 0) - (all[b].at || 0));
    const del = {};
    keys.forEach((k, i) => { if ((all[k].at || 0) < now - KEEP || i < keys.length - MAXEV) del[k] = null; });
    if (Object.keys(del).length) await db.ref('berita/ev').update(del);
    return evs.length;
  }

  const ops = {};
  /** Awam: senarai berita (ikut lokasi jika diberi). */
  ops.list = async (uid, d) => {
    if (!(await on())) return { ok: true, enabled: false, items: [] };
    const now = Date.now();
    await scan(now).catch((e) => console.warn('berita scan', e.message));
    const lat = +d.lat, lng = +d.lng, loc = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng);
    const near = (x) => !loc || !(x.lat && x.lng) || km(lat, lng, x.lat, x.lng) <= RADIUS;
    const out = [];
    const ev = (await db.ref('berita/ev').orderByChild('at').startAt(now - KEEP).once('value')).val() || {};
    for (const [id, x] of Object.entries(ev)) if (x && near(x)) out.push({ id, t: x.t, v: x.v, shop: x.shop, text: x.text, at: x.at, img: x.img || null });
    // ⚡ Flash Sale aktif (data hidup)
    const fi = (await val('flashIdx')) || {};
    for (const [k, x] of Object.entries(fi)) {
      if (!x || !(+x.end > now) || !(+x.base > +x.p) || !UID.test(String(x.v || ''))) continue;
      const sh = (await val('vshops/' + x.v)) || {};
      if (sh.open === false || !near({ lat: +sh.lat, lng: +sh.lng })) continue;
      out.push({ id: 'fs_' + k.slice(0, 60), t: 'flash', v: x.v, shop: clean(x.shop || sh.name, 40), text: '⚡ Flash Sale: ' + clean(x.n, 50) + ' kini ' + rm(vPrice(x.p)) + ' (-' + Math.round((1 - x.p / x.base) * 100) + '%) di ' + clean(x.shop || sh.name, 40) + ' — stok terhad', at: +x.at || now, end: +x.end });
    }
    // 📣 Hebahan rasmi aktif
    const hb = (await db.ref('hebahan/msgs').orderByChild('at').startAt(now - KEEP).once('value')).val() || {};
    for (const [k, x] of Object.entries(hb)) if (x && x.active === true && (x.aud === 'customer' || x.aud === 'semua')) out.push({ id: 'hb_' + k, t: 'rasmi', shop: 'MYRIDERKU', text: '📣 ' + clean(x.title, 60) + ' — ' + clean(x.body, 140), at: +x.at || now, url: x.url || null });
    out.sort((a, b) => b.at - a.at);
    const items = out.slice(0, 40);
    const [ln, mine] = await Promise.all([val('berita/likeN'), uid ? Promise.all(items.map((x) => val('berita/like/' + x.id + '/' + uid))) : []]);
    items.forEach((x, i) => { x.likes = Number((ln || {})[x.id]) || 0; x.liked = !!(mine && mine[i]); });
    return { ok: true, enabled: true, items, now };
  };
  /** ❤️ Suka / batal suka (akaun sebenar; sekali setiap pengguna). */
  ops.suka = async (uid, d, req) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Ciri ini belum diaktifkan.');
    if (!real(req)) throw new HttpsError('failed-precondition', 'Log masuk dengan akaun anda dahulu.');
    const id = String(d.id || ''); if (!/^[A-Za-z0-9_-]{2,80}$/.test(id)) throw new HttpsError('invalid-argument', 'Berita tidak sah.');
    const want = d.on !== false; let ch = false;
    await db.ref('berita/like/' + id + '/' + uid).transaction((c) => { ch = !!c !== want; return want ? (c || Date.now()) : null; });   // tidak batal (elak teka awal null)
    if (ch) await db.ref('berita/likeN/' + id).transaction((n) => Math.max(0, (Number(n) || 0) + (want ? 1 : -1)));
    return { ok: true, liked: want, likes: Number(await val('berita/likeN/' + id)) || 0 };
  };

  const api = {};
  api.berita = async (req) => {
    const d = req.data || {}, op = String(d.op || 'list');
    if (op === 'list') return ops.list(req.auth && req.auth.uid, d);
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d, req);
  };
  return { api, scan };
};
