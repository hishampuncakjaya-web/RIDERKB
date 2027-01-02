/* MYRIDERKU — 🏅 Lencana SUPER GERAI & 📋 Kad Menu Harian Taman (kos sifar, data sebenar sahaja).
   SUPER GERAI: dikira semula setiap hari (superGeraiDaily 03:21 MYT) dari pesanan 30 hari terakhir:
     • ≥ 15 pesanan selesai • kadar tolak (ditolak oleh kedai) ≤ 5% • penilaian purata ≥ 4.5 daripada ≥ 5 penilaian dalam 30 hari
     • kedai aktif (tidak digantung/diarkib). Lencana hilang sendiri jika syarat tidak lagi dipenuhi. Tidak boleh dibeli.
     Simpanan pelayan sahaja: superGerai/{v} = {since, at, done, rej, avg, cnt}. Klien baca melalui callable (tiada perubahan rules).
   MENU HARIAN TAMAN: senarai kedai BUKA dalam satu kawasan (kawasan.js) + 3 item tersedia setiap kedai (Flash dahulu, kemudian termurah)
     dengan harga pelanggan sebenar (vPrice / harga Flash) — untuk dikongsi ke kumpulan WhatsApp taman sebagai kad gambar.
   Tiada kadar komisen, caj platform atau data peribadi. Suis Admin: superGerai, menuHarian (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { vPrice } = require('./marketplace');
const { activeFs } = require('./flash');
const UID = /^[A-Za-z0-9_-]{6,128}$/, SLUG = /^[a-z0-9-]{2,40}$/;
const RULE = { days: 30, minDone: 15, maxRej: 0.05, minAvg: 4.5, minCnt: 5 };
const r2 = (n) => Math.round(Number(n) * 100) / 100;

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, kawasan = deps.kawasan;
  const nowFn = deps.now || (() => Date.now());
  const api = {};
  const httpsImg = (m) => { const u = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img); return /^https:\/\/[^\s"'<>]{8,400}$/.test(String(u || '')) ? String(u) : ''; };
  const base = (m) => ((m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p);

  /* Statistik 30 hari satu kedai (data pesanan sebenar). */
  async function statsOf(v, now) {
    const from = now - RULE.days * 86400e3;
    const list = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(from).endAt(now).once('value')).val() || {};
    let done = 0, rej = 0, rs = 0, rc = 0;
    for (const o of Object.values(list)) {
      if (!o || typeof o !== 'object') continue;
      if (o.status === 'selesai') done++;
      else if (o.status === 'ditolak') rej++;
      const s = o.rating ? Math.round(Number(o.rating.stars)) : 0; if (s >= 1 && s <= 5) { rs += s; rc++; }
    }
    const decided = done + rej;
    return { done, rej, rate: decided ? Math.round(rej / decided * 1000) / 1000 : 0, avg: rc ? Math.round(rs / rc * 100) / 100 : 0, cnt: rc };
  }
  const meets = (st) => st.done >= RULE.minDone && st.rate <= RULE.maxRej && st.cnt >= RULE.minCnt && st.avg >= RULE.minAvg;
  const checks = (st) => [
    { k: 'done', n: 'Pesanan selesai (30 hari)', v: st.done, need: '≥ ' + RULE.minDone, ok: st.done >= RULE.minDone },
    { k: 'rej', n: 'Kadar tolak pesanan', v: Math.round(st.rate * 1000) / 10 + '%', need: '≤ ' + RULE.maxRej * 100 + '%', ok: st.rate <= RULE.maxRej },
    { k: 'cnt', n: 'Bilangan penilaian (30 hari)', v: st.cnt, need: '≥ ' + RULE.minCnt, ok: st.cnt >= RULE.minCnt },
    { k: 'avg', n: 'Purata penilaian', v: st.cnt ? st.avg.toFixed(1) + ' ★' : '—', need: '≥ ' + RULE.minAvg + ' ★', ok: st.cnt >= RULE.minCnt && st.avg >= RULE.minAvg },
  ];

  /* Kerja berjadual harian: kira semula semua kedai. */
  async function recompute(now) {
    now = now || nowFn();
    if (!(await feat.isOn('superGerai'))) return { off: true };
    const [shops, arch, cur] = await Promise.all([db.ref('vshops').once('value'), db.ref('settings/vendorArchive').once('value'), db.ref('superGerai').once('value')].map((p) => p.then((x) => x.val() || {})));
    const upd = {}; let on = 0, gained = 0, lost = 0;
    for (const [v, s] of Object.entries(shops)) {
      if (!UID.test(v) || !s || !s.name) continue;
      const active = s.suspended !== true && !arch[v];
      const st = active ? await statsOf(v, now) : null;
      if (st && meets(st)) {
        on++;
        const since = (cur[v] && cur[v].since) || now;
        upd[v] = { since, at: now, done: st.done, rej: st.rej, avg: st.avg, cnt: st.cnt };
        if (!cur[v]) {
          gained++;
          try { await push.toUser(v, ['vendor'], { title: '🏅 Tahniah! Kedai anda kini SUPER GERAI', body: 'Lencana Super Gerai kini dipaparkan kepada pelanggan. Kekalkan layanan cemerlang anda!', url: 'vendor.html', tag: 'super-gerai' }); } catch (e) { console.error('sg push', e.message); }
        }
      } else if (cur[v]) { upd[v] = null; lost++; }
    }
    for (const v of Object.keys(cur)) if (!(v in upd) && !shops[v]) upd[v] = null;
    if (Object.keys(upd).length) await db.ref('superGerai').update(upd);
    return { on, gained, lost };
  }
  async function superSet() {
    if (!(await feat.isOn('superGerai'))) return {};
    const cur = (await db.ref('superGerai').once('value')).val() || {};
    const out = {}; for (const v of Object.keys(cur)) if (UID.test(v)) out[v] = 1; return out;
  }

  async function menuHarian(slug) {
    const { A, by } = await kawasan.index();
    const now = nowFn(), sg = await superSet();
    if (!slug) {
      return { areas: Object.entries(A).map(([k, a]) => ({ k, n: a.n, open: (by[k] || []).filter(([, s]) => s.open).length })).filter((x) => x.open > 0).sort((p, q) => q.open - p.open || p.n.localeCompare(q.n)) };
    }
    if (!SLUG.test(slug) || !A[slug]) throw new HttpsError('not-found', 'Kawasan tidak ditemui.');
    const open = (by[slug] || []).filter(([, s]) => s.open).sort((p, q) => (sg[q[0]] ? 1 : 0) - (sg[p[0]] ? 1 : 0)).slice(0, 12);
    const shops = [];
    for (const [v, s] of open) {
      const menu = (await db.ref('vmenu/' + v).once('value')).val() || {};
      const items = Object.entries(menu).filter(([k, m]) => m && m.n && +m.p > 0 && m.on !== false && m.st !== 0 && /^[A-Za-z0-9_-]{1,64}$/.test(k)).map(([k, m]) => {
        const fs = activeFs(m, now); const unit = fs ? fs.p : base(m);
        return { n: String(m.n).slice(0, 40), cp: r2(vPrice(unit)), was: fs ? r2(vPrice(base(m))) : null, fs: !!fs, img: httpsImg(m) };
      }).sort((p, q) => (q.fs ? 1 : 0) - (p.fs ? 1 : 0) || p.cp - q.cp).slice(0, 3);
      if (!items.length) continue;
      shops.push({ v, slug: /^[a-z0-9-]{3,40}$/.test(String(s.slug || '')) ? s.slug : null, n: String(s.name).slice(0, 40), cat: String(s.cat || '').slice(0, 30), super: !!sg[v], rating: s.rating && +s.rating.count >= 3 ? { avg: Math.round(+s.rating.avg * 10) / 10, count: +s.rating.count } : null, items });
    }
    const d = new Date(now + 8 * 3600e3);
    return { area: { k: slug, n: A[slug].n }, date: d.toISOString().slice(0, 10), shops };
  }

  api.gerai = async (req) => {
    const d = req.data || {}; const op = String(d.op || '');
    const adm = req.auth ? !!isAdmin(req) : false;
    if (op === 'superList') return { on: await feat.isOn('superGerai'), list: await superSet() };
    if (op === 'menuHarian') {
      if (!adm && !(await feat.isOn('menuHarian'))) throw new HttpsError('failed-precondition', 'Kad Menu Harian belum diaktifkan.');
      return menuHarian(d.a ? String(d.a) : '');
    }
    if (op === 'mine') {
      const uid = requireAuth(req);
      if (!(await db.ref('vendors/' + uid).once('value')).exists()) throw new HttpsError('permission-denied', 'Untuk peniaga sahaja.');
      const on = await feat.isOn('superGerai');
      if (!on) return { on: false };
      const st = await statsOf(uid, nowFn()); const cur = (await db.ref('superGerai/' + uid).once('value')).val();
      return { on: true, super: !!cur, since: cur ? cur.since : null, checks: checks(st), meets: meets(st) };
    }
    if (op === 'recompute') { if (!adm) throw new HttpsError('permission-denied', 'Admin sahaja.'); return recompute(); }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, recompute, statsOf, superSet, RULE };
};
