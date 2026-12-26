/* MYRIDERKU — 💰 Bajet Saya (kos sifar). Pelanggan taip bajet (cth RM10) → menu kedai BUKA berdekatan yang muat
   TERMASUK anggaran upah hantar. Harga item dikira dengan fungsi harga RASMI pelayan (marketplace.priceCart: markup
   max(RM1,10%), Flash aktif, Set Combo) — tiada harga rekaan. Upah = fin.deliveryFare (tambang rasmi) atas anggaran jarak
   jalan (garis lurus × 1.3, dibundar ke atas); jumlah sebenar dikira semula semasa checkout. Tiada wang/diskaun MYRIDERKU.
   Suis Admin: bajetSaya (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { openNow } = require('./waktu');
const fin = require('./lib/finance');
const mk = require('./marketplace');

const UID = /^[A-Za-z0-9_-]{1,128}$/, IID = /^[A-Za-z0-9_-]{1,64}$/;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const hav = (a, b, c, d) => { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const imgOf = (m) => { const u = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img); return /^https:\/\//.test(String(u || '')) ? String(u).slice(0, 400) : null; };
const MAX_KM = 10, ROAD = 1.3, PER_SHOP = 3, LIMIT = 40;

module.exports = (db, requireAuth, deps) => {
  deps = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async (k) => !!(deps.feat && await deps.feat.isOn(k));

  async function cari(uid, d) {
    if (!(await on('bajetSaya'))) return { ok: true, enabled: false, items: [] };
    const rm = r2(d.rm), hantar = d.ambil !== true;
    if (!(rm >= 2 && rm <= 500)) throw new HttpsError('invalid-argument', 'Masukkan bajet antara RM2 hingga RM500.');
    const lat = +d.lat, lng = +d.lng, loc = Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    if (!loc) throw new HttpsError('failed-precondition', 'Benarkan lokasi supaya kami boleh cari kedai berdekatan.');
    const now = Date.now();
    const [shops, vend, menus, hol, fOn, cOn] = await Promise.all([val('vshops'), val('vendors'), val('vmenu'), val('publicConfig/cutiUmum'), on('flashSale'), on('setCombo')]);
    const out = [];
    for (const [v, sh] of Object.entries(shops || {})) {
      if (!UID.test(v) || v === uid || !sh || sh.open !== true || !sh.name || sh.suspended === true || sh.lat == null || sh.lng == null) continue;
      const vd = (vend || {})[v]; if (!vd || vd.approved !== true || vd.suspended === true) continue;
      if (!openNow(sh, now, hol).ok) continue;
      const k0 = hav(lat, lng, +sh.lat, +sh.lng); if (k0 > MAX_KM) continue;
      const kmR = Math.max(1, Math.ceil(k0 * ROAD * 10) / 10), fee = hantar ? r2(fin.deliveryFare(kmR, 'Motor')) : 0;
      if (fee >= rm) continue;
      const menu = (menus || {})[v] || {}, mine = [];
      for (const [id, m] of Object.entries(menu)) {
        if (!IID.test(id) || !m || m.on === false || m.st === 0 || !m.n || !(+m.p > 0)) continue;
        let it; try { it = mk.priceCart(menu, { x: { id, q: 1 } }, { flash: fOn, combo: cOn, now }).items.i0; } catch (_) { continue; }
        const total = r2(it.cp + fee); if (total > rm) continue;
        let jimat = null;
        if (m.cb) { const c = mk.comboOf(menu, m); if (c && !c.bad) { const sumC = r2(Object.entries(m.cb).reduce((a, [cid, n]) => { const cm = menu[cid]; const b = r2((cm.pp != null && +cm.pp < +cm.p) ? +cm.pp : +cm.p); return a + r2(b + mk.vMarkup(b)) * Math.round(+n); }, 0)); if (sumC > it.cp) jimat = r2(sumC - it.cp); } }
        mine.push({ v, id, n: clean(m.n, 60), shop: clean(sh.name, 40), img: imgOf(m), cp: it.cp, fee, total, km: Math.round(k0 * 10) / 10, baki: r2(rm - total), cb: it.cb || null, jimat, fs: !!it.fs });
      }
      mine.sort((a, b) => b.total - a.total);
      out.push(...mine.slice(0, PER_SHOP));
    }
    // paling memanfaatkan bajet dahulu, kemudian paling dekat
    out.sort((a, b) => (a.baki - b.baki) || (a.km - b.km));
    return { ok: true, enabled: true, rm, hantar, items: out.slice(0, LIMIT), nota: hantar ? 'Upah hantar ialah anggaran; jumlah sebenar dikira semasa checkout.' : 'Ambil sendiri: tiada upah hantar.' };
  }

  const api = {};
  api.bajet = async (req) => {
    const d = req.data || {}, op = String(d.op || 'cari');
    if (op !== 'cari') throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    return cari(req.auth ? req.auth.uid : null, d);
  };
  return api;
};
