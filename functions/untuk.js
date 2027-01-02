/* MYRIDERKU — ✨ Untuk Anda (suapan produk peribadi) + 💛 Kami Rindu Anda (pelanggan senyap). Kos sifar.
   Suis: untukAnda, kamiRindu (lalai MATI). DATA SEBENAR sahaja; TIADA wang/diskaun MYRIDERKU, TIADA harga rekaan.
   Imbasan (≤ sekali / 30 minit, kunci transaksi): vorders status 'selesai' 120 hari →
     ua/pop       = populariti item 7 hari {v|id: kuantiti} (JSON)
     ua/prof/{u}  = { s:{v:[bil, akhir]}, i:{"v|id":q}, last }   (profil pesanan pelanggan sendiri; pelayan sahaja)
   Untuk Anda — skor item yang SEDANG dijual di kedai buka & diluluskan:
     pernah pesan item (+40) · kedai biasa dipesan (+25) · kedai diikuti (+15) · laris 7 hari (≤+25) · dekat (≤+20)
     · ada gambar (+8) · harga promosi/Flash aktif (+12). Maks 2 item sekedai. Harga = harga pelanggan (markup rasmi).
   Kami Rindu Anda — kerja harian: pelanggan yang pesanan selesai terakhirnya 14–90 hari lalu, tidak dihubungi 30 hari:
     SATU push + notifikasi dalam app, kandungan daripada kedai kegemaran SEBENAR (Flash aktif → harga promosi → menu
     baharu → peringatan mesra). Maks 300 seorang sehari. Rekod: rindu/sent/{uid}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { openNow } = require('./waktu');

const UID = /^[A-Za-z0-9_-]{1,128}$/, IID = /^[A-Za-z0-9_-]{1,64}$/;
const baca = require('./lib/baca');
const DAY = 864e5, SCAN = 30 * 60e3, KEEP = 120 * DAY, POPD = 7 * DAY;
const QUIET_MIN = 14 * DAY, QUIET_MAX = 90 * DAY, GAP = 30 * DAY, PER_RUN = 300;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const vPrice = (b) => { const base = r2(Math.max(0, +b || 0)); return r2(base + Math.max(1, r2(base * 0.10))); };
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const km = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const tOf = (o) => Number((o.t && o.t.selesai) || o.doneAt || o.updatedAt || o.createdAt || 0);
function fsOf(m, now) {   // Flash aktif (sama syarat dengan flash.js)
  const f = m && m.fs; if (!f || typeof f !== 'object') return null;
  const p = r2(f.p), base = r2(m.p);
  if (!(p > 0 && base > 0 && p < base) || !(+f.end > now) || !((+f.start || 0) <= now + 60000)) return null;
  return p;
}
const imgOf = (m) => { const u = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img); return /^https:\/\//.test(String(u || '')) ? String(u).slice(0, 400) : null; };

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat, push } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async (k) => !!(feat && await feat.isOn(k));

  /** Bina populariti & profil pelanggan daripada pesanan selesai sebenar. */
  async function refresh(now, force) {
    let go = false;
    await db.ref('ua/lock').transaction((t) => { go = !!force || !(t && now - Number(t) < SCAN); return go ? now : undefined; });
    if (!go) return false;
    const vo = await baca.kedai(db, now - KEEP - 14 * DAY), pop = {}, prof = {};
    for (const [v, list] of Object.entries(vo)) {
      if (!UID.test(v)) continue;
      for (const o of Object.values(list || {})) {
        if (!o || o.status !== 'selesai') continue;
        const t = tOf(o), cu = String(o.customerUid || ''); if (!t || now - t > KEEP) continue;
        const its = Object.values(o.items || {}).filter((x) => x && IID.test(String(x.id || '')) && +x.q > 0);
        if (now - t <= POPD) its.forEach((x) => { const k = v + '|' + x.id; pop[k] = (pop[k] || 0) + Math.min(50, +x.q); });
        if (!UID.test(cu) || cu === v) continue;
        const p = prof[cu] || (prof[cu] = { s: {}, i: {}, last: 0 });
        const s = p.s[v] || (p.s[v] = [0, 0]); s[0]++; s[1] = Math.max(s[1], t); p.last = Math.max(p.last, t);
        its.forEach((x) => { const k = v + '|' + x.id; p.i[k] = (p.i[k] || 0) + Math.min(50, +x.q); });
      }
    }
    const up = { pop: JSON.stringify(pop), at: now };
    for (const [u, p] of Object.entries(prof)) up['prof/' + u] = { s: JSON.stringify(p.s), i: JSON.stringify(p.i), last: p.last };
    await db.ref('ua').update(up);
    return true;
  }
  const profOf = async (uid) => { const p = await val('ua/prof/' + uid); if (!p) return { s: {}, i: {}, last: 0 }; try { return { s: JSON.parse(p.s || '{}'), i: JSON.parse(p.i || '{}'), last: +p.last || 0 }; } catch (_) { return { s: {}, i: {}, last: 0 }; } };

  const ops = {};
  ops.list = async (uid, d) => {
    if (!(await on('untukAnda'))) return { ok: true, enabled: false, items: [] };
    const now = Date.now();
    await refresh(now).catch((e) => console.warn('untuk refresh', e.message));
    const [shops, vend, menus, popS, fol, me, hol] = await Promise.all([val('vshops'), val('vendors'), val('vmenu'), val('ua/pop'), uid ? val('social/follows/' + uid) : null, uid ? profOf(uid) : { s: {}, i: {} }, val('publicConfig/cutiUmum')]);
    let pop = {}; try { pop = JSON.parse(popS || '{}'); } catch (_) {}
    const maxPop = Math.max(1, ...Object.values(pop));
    const lat = +d.lat, lng = +d.lng, loc = Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const out = [];
    for (const [v, sh] of Object.entries(shops || {})) {
      if (!UID.test(v) || !sh || sh.open !== true || !sh.name || v === uid || !openNow(sh, now, hol).ok) continue;
      const vd = (vend || {})[v]; if (!vd || vd.approved !== true || vd.suspended === true || sh.suspended === true) continue;
      const dist = loc && sh.lat != null && sh.lng != null ? km(lat, lng, +sh.lat, +sh.lng) : null;
      if (dist != null && dist > 25) continue;
      for (const [id, m] of Object.entries((menus || {})[v] || {})) {
        if (!IID.test(id) || !m || m.on === false || m.st === 0 || !m.n || !(+m.p > 0) || m.cb) continue;   // 🍱 set combo: harga khas (lihat marketplace.comboOf)
        const fp = fsOf(m, now), pp = m.pp != null && +m.pp > 0 && +m.pp < +m.p ? r2(m.pp) : null;
        const eff = fp || pp || r2(m.p), k = v + '|' + id, img = imgOf(m);
        let sc = 0; const why = [];
        if (me.i[k]) { sc += 40; why.push('🔁 Anda pernah pesan'); }
        else if (me.s[v]) { sc += 25; why.push('❤️ Kedai biasa anda'); }
        if (fol && fol[v]) { sc += 15; if (!why.length) why.push('⭐ Kedai yang anda ikuti'); }
        if (pop[k]) { sc += 25 * pop[k] / maxPop; if (pop[k] >= 3 && why.length < 2) why.push('🔥 Laris minggu ini'); }
        if (dist != null) { sc += Math.max(0, 20 * (1 - dist / 15)); if (!why.length) why.push('📍 ' + (dist < 1 ? Math.round(dist * 1000) + ' m' : dist.toFixed(1) + ' km')); }
        if (img) sc += 8;
        if (fp || pp) { sc += 12; why.unshift(fp ? '⚡ Flash Sale' : '🏷️ Harga promosi'); }
        const was = eff < r2(m.p) ? vPrice(m.p) : null;
        out.push({ v, id, n: clean(m.n, 60), shop: clean(sh.name, 40), img, price: vPrice(eff), was, pct: was ? Math.round((1 - vPrice(eff) / was) * 100) : null,
          end: fp ? +m.fs.end : null, fq: fp ? Math.max(0, +m.fs.qty || 0) : null, fid: fp ? String(m.fs.id || '') : null,
          sold7: pop[k] >= 3 ? pop[k] : null, km: dist != null ? Math.round(dist * 10) / 10 : null, why: why.slice(0, 2), sc: Math.round(sc * 10) / 10 });
      }
    }
    out.sort((a, b) => b.sc - a.sc || (b.img ? 1 : 0) - (a.img ? 1 : 0));
    const per = {}, items = [];
    for (const x of out) { per[x.v] = (per[x.v] || 0) + 1; if (per[x.v] > 2) continue; delete x.sc; items.push(x); if (items.length >= 24) break; }
    // ⚡ Baki Flash sebenar (flashSold, sama seperti flash.js)
    await Promise.all(items.filter((x) => x.fid).map(async (x) => { const n = Number(await val('flashSold/' + x.v + '/' + x.id + '/' + x.fid + '/n')) || 0; x.left = Math.max(0, x.fq - n); }));
    items.forEach((x) => { delete x.fid; delete x.fq; });
    // 🛵 Aktiviti sebenar 3 jam terakhir (tanpa nama/uid pelanggan): "Seseorang baru pesan X di Y"
    const recent = [];
    await Promise.all(Object.keys(per).slice(0, 30).map(async (v) => {
      const L = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(now - 3 * 3600e3).limitToLast(3).once('value')).val() || {};
      for (const o of Object.values(L)) { if (!o || ['batal', 'tolak', 'ditolak'].includes(o.status) || o.customerUid === uid) continue; const it = Object.values(o.items || {}).find((y) => y && y.n); if (it) recent.push({ n: clean(it.n, 40), shop: clean(((shops || {})[v] || {}).name, 30), at: +o.createdAt }); }
    }));
    recent.sort((a, b) => b.at - a.at);
    return { ok: true, enabled: true, items, personal: !!(me.last), recent: recent.slice(0, 8) };
  };

  /** 💛 Kami Rindu Anda — dipanggil oleh kerja harian. */
  async function rindu(now) {
    now = now || Date.now();
    if (!(await on('kamiRindu'))) return { sent: 0, off: true };
    await refresh(now).catch((e) => console.warn('rindu refresh', e.message));
    const [profs, sent, shops, vend, menus, ev] = await Promise.all([val('ua/prof'), val('rindu/sent'), val('vshops'), val('vendors'), val('vmenu'), db.ref('berita/ev').orderByChild('at').startAt(now - QUIET_MIN).once('value').then((s) => s.val() || {})]);
    let n = 0; const res = [];
    for (const [u, p] of Object.entries(profs || {})) {
      if (n >= PER_RUN) break;
      if (!UID.test(u) || !p) continue;
      const last = +p.last || 0; if (!(now - last >= QUIET_MIN && now - last <= QUIET_MAX)) continue;
      if (sent && sent[u] && now - Number(sent[u]) < GAP) continue;
      let s = {}; try { s = JSON.parse(p.s || '{}'); } catch (_) {}
      const fav = Object.entries(s).filter(([v]) => { const vd = (vend || {})[v], sh = (shops || {})[v]; return UID.test(v) && vd && vd.approved === true && vd.suspended !== true && sh && sh.name && sh.suspended !== true; })
        .sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])[0];
      if (!fav) continue;
      const v = fav[0], sh = shops[v], nm = clean(sh.name, 40), menu = (menus || {})[v] || {};
      let body = null;
      for (const m of Object.values(menu)) { if (!m || m.on === false || m.st === 0 || !m.n) continue; const fp = fsOf(m, now); if (fp) { body = '⚡ Flash Sale di ' + nm + ': ' + clean(m.n, 40) + ' kini RM' + vPrice(fp).toFixed(2) + ' (dahulu RM' + vPrice(m.p).toFixed(2) + '). Stok terhad!'; break; } }
      if (!body) for (const m of Object.values(menu)) { if (!m || m.on === false || m.st === 0 || !m.n) continue; if (m.pp != null && +m.pp > 0 && +m.pp < +m.p) { body = '🏷️ ' + clean(m.n, 40) + ' di ' + nm + ' kini RM' + vPrice(m.pp).toFixed(2) + ' (dahulu RM' + vPrice(m.p).toFixed(2) + ').'; break; } }
      if (!body) { const e = Object.values(ev).find((x) => x && x.v === v && x.t === 'menu'); if (e) body = clean(e.text, 120); }
      if (!body) body = nm + ' masih menanti pesanan anda. Pesan semula dengan satu tekan — rider hantar terus ke pintu.';
      let first = false;
      await db.ref('rindu/sent/' + u).transaction((x) => { first = !(x && now - Number(x) < GAP); return first ? now : undefined; });
      if (!first) continue;
      const title = '💛 Kami rindu anda!';
      await db.ref('social/notif/' + u).push({ at: now, read: false, t: 'umum', fromN: 'MYRIDERKU', text: title + ' ' + body, shop: v }).catch(() => {});
      if (push && push.toUser) await push.toUser(u, ['customer'], { title, body, url: 'customer-shop.html?kedai=' + v, tag: 'rindu' }).catch(() => {});
      n++; res.push(u);
    }
    await db.ref('rindu/log/' + new Date(now + 8 * 3600e3).toISOString().slice(0, 10)).set({ at: now, sent: n });
    return { sent: n, uids: res };
  }

  const api = {};
  api.untukAnda = async (req) => {
    const d = req.data || {}, op = String(d.op || 'list');
    if (op === 'list') return ops.list(req.auth && req.auth.uid, d);
    requireAuth(req);
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    if (op === 'refresh') { await refresh(Date.now(), true); return { ok: true }; }
    if (op === 'rinduRun') { const r = await rindu(Date.now()); return { ok: true, sent: r.sent, off: !!r.off }; }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, refresh, rindu };
};
