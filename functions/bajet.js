/* MYRIDERKU — 💰 Bajet Saya (kos sifar). Pelanggan taip bajet (cth RM10) → menu kedai BUKA berdekatan yang muat
   TERMASUK anggaran upah hantar. Harga item dikira dengan fungsi harga RASMI pelayan (marketplace.priceCart: markup
   max(RM1,10%), Flash aktif, Set Combo) — tiada harga rekaan. Upah = fin.deliveryFare (tambang rasmi) atas anggaran jarak
   jalan (garis lurus × 1.3, dibundar ke atas); jumlah sebenar dikira semula semasa checkout. Tiada wang/diskaun MYRIDERKU.
   Suis Admin: bajetSaya (lalai MATI).
   🎡 op 'roda' (suis rodaMakan, lalai MATI): menu sebenar kedai MAKANAN yang buka berdekatan, dikumpul ikut kategori roda. */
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
/* 🎡 Kategori roda: dikenal pasti daripada nama & kategori menu vendor (tiada data rekaan). Satu menu boleh masuk lebih satu kategori. */
const RODA = [
  ['nasi', /\b(nasi|briyani|biryani|beriani|bubur|lontong|ketupat|lemang|rice)\b/i],
  ['mi', /\b(mi|mee|mie|maggi|bihun|mihun|kue ?tiau?w|koay ?teow|kuey ?teow|laksa|laksam|pasta|spa[gh]h?etti|ramen|udon|noodles?)\b/i],
  ['pedas', /\b(pedas|sambal|cili|berapi|spicy|samyang|tomyam|tom yam|asam pedas|penyet|mala)\b/i],
  ['kuah', /\b(sup|soto|bakso|tomyam|tom yam|kuah|kari|gulai|singgang|laksa|ramen|bubur|soup|curry|rebus)\b/i],
  ['manis', /\b(kek|cake|brownies?|donut|donat|kuih|ais ?krim|aiskrim|coklat|cendol|pengat|puding|pudding|waffle|cookies?|biskut|dessert|manisan|tart|apam|cream ?puff|ice ?cream|bubur kacang)\b/i],
  ['minum', /\b(teh|tea|kopi|coffee|latte|milo|sirap|jus|juice|air|minuman|smoothie|milkshake|shake|matcha|nescafe|boba|soda|limau ais|drinks?)\b/i]];
const MAX_KM = 10, ROAD = 1.3, PER_SHOP = 3, LIMIT = 40, RODA_KEDAI = 15, RODA_SE_KEDAI = 4;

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

  /** 🎡 Menu sebenar untuk roda. Harga = fungsi harga rasmi; tiada hadiah, diskaun atau wang MYRIDERKU. */
  async function roda(uid, d) {
    if (!(await on('rodaMakan'))) return { ok: true, enabled: false, kat: {} };
    const lat = typeof d.lat === 'number' ? d.lat : NaN, lng = typeof d.lng === 'number' ? d.lng : NaN;
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng))) throw new HttpsError('failed-precondition', 'Benarkan lokasi supaya kami boleh cari kedai berdekatan.');
    const now = Date.now();
    const [shops, vend, hol, fOn, cOn] = await Promise.all([val('vshops'), val('vendors'), val('publicConfig/cutiUmum'), on('flashSale'), on('setCombo')]);
    const dekat = Object.entries(shops || {}).map(([v, sh]) => {
      if (!UID.test(v) || v === uid || !sh || sh.open !== true || !sh.name || sh.suspended === true || sh.lat == null || sh.lng == null || !/makan|minum/i.test(String(sh.cat || ''))) return null;
      const vd = (vend || {})[v]; if (!vd || vd.approved !== true || vd.suspended === true || !openNow(sh, now, hol).ok) return null;
      const km = hav(lat, lng, +sh.lat, +sh.lng); return km <= MAX_KM ? { v, sh, km } : null;
    }).filter(Boolean).sort((a, b) => a.km - b.km).slice(0, RODA_KEDAI);
    const menus = await Promise.all(dekat.map((x) => val('vmenu/' + x.v))), kat = {}, semua = [];
    dekat.forEach((x, i) => {
      const menu = menus[i] || {}, mine = [];
      for (const [id, m] of Object.entries(menu)) {
        if (!IID.test(id) || !m || m.on === false || m.st === 0 || !m.n || !(+m.p > 0)) continue;
        let it; try { it = mk.priceCart(menu, { x: { id, q: 1 } }, { flash: fOn, combo: cOn, now }).items.i0; } catch (_) { continue; }
        const teks = String(m.n) + ' ' + String(m.c || '');
        mine.push({ v: x.v, id, n: clean(m.n, 60), shop: clean(x.sh.name, 40), img: imgOf(m), cp: it.cp, km: Math.round(x.km * 10) / 10, k: RODA.filter(([k, re]) => re.test(teks) || (k === 'pedas' && m.tg && m.tg.p === true)).map((r) => r[0]) });
      }
      for (let j = mine.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [mine[j], mine[r]] = [mine[r], mine[j]]; }   // rawak & adil: setiap kedai ada peluang sama
      const kira = {};
      for (const y of mine) { const baru = y.k.filter((k) => (kira[k] || 0) < RODA_SE_KEDAI); if (!baru.length && (kira._ || 0) >= RODA_SE_KEDAI) continue; baru.forEach((k) => { kira[k] = (kira[k] || 0) + 1; }); kira._ = (kira._ || 0) + 1; semua.push(y); }
    });
    for (const [k] of RODA) { const n = semua.filter((x) => x.k.includes(k)).length; if (n) kat[k] = n; }
    return { ok: true, enabled: true, items: semua, kat, kedai: dekat.length };
  }

  const api = {};
  api.bajet = async (req) => {
    const d = req.data || {}, op = String(d.op || 'cari');
    if (op === 'roda') return roda(req.auth ? req.auth.uid : null, d);
    if (op !== 'cari') throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    return cari(req.auth ? req.auth.uid : null, d);
  };
  return api;
};
