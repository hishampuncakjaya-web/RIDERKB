/* MYRIDERKU Wrapped — ringkasan tahunan peribadi daripada pesanan SEBENAR (status 'selesai' sahaja).
   Callable wrapped {role:'customer'|'rider'|'vendor', year?}. Suis Admin: wrapped (lalai MATI).
   - Pelanggan : bilangan pesanan selesai (kedai + penghantaran), peniaga tempatan disokong, 3 kedai kegemaran,
                 menu paling kerap, rider paling kerap (nama pendek), bulan & waktu paling aktif, pesanan pertama.
   - Rider     : penghantaran selesai, jarak (km dalam pesanan), pelanggan berbeza, purata bintang, bulan terbaik.
   - Vendor    : pesanan selesai, pelanggan berbeza, pelanggan berulang, menu terlaris, purata bintang, bulan terbaik.
   Tiada wang, kadar komisen atau caj platform dipaparkan; tiada data peribadi orang lain kecuali nama pendek rider/kedai.
   Data kurang (< 1 pesanan selesai) → enough:false; tiada angka rekaan. Cache 6 jam di wrapped/{year}/{role}/{uid}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const MYT = 8 * 3600e3, BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];

function yearRange(y) { return [Date.UTC(y, 0, 1) - MYT, Date.UTC(y + 1, 0, 1) - MYT]; }
const tOf = (o) => Number((o.t || {}).selesai || o.completedAt || o.updatedAt || o.createdAt || 0);
const shortName = (s) => { const w = String(s || '').trim().split(/\s+/).filter(Boolean); return w.length ? (w[0].charAt(0).toUpperCase() + w[0].slice(1).toLowerCase()).slice(0, 20) + (w[1] ? ' ' + w[1].charAt(0).toUpperCase() + '.' : '') : ''; };
const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
function timeStats(ts) {
  const mon = {}, hr = {};
  ts.forEach((t) => { const d = new Date(t + MYT); mon[d.getUTCMonth()] = (mon[d.getUTCMonth()] || 0) + 1; hr[d.getUTCHours()] = (hr[d.getUTCHours()] || 0) + 1; });
  const bm = top(mon, 1)[0], bh = top(hr, 1)[0];
  const h = bh ? +bh[0] : null;
  const slot = h == null ? null : h < 5 ? { k: 'supper', n: 'Geng Supper 🌙' } : h < 11 ? { k: 'pagi', n: 'Geng Sarapan ☀️' } : h < 15 ? { k: 'tengahari', n: 'Geng Makan Tengah Hari 🍛' } : h < 19 ? { k: 'petang', n: 'Geng Minum Petang ☕' } : h < 22 ? { k: 'malam', n: 'Geng Makan Malam 🌆' } : { k: 'supper', n: 'Geng Supper 🌙' };
  return { bestMonth: bm ? { m: BULAN[+bm[0]], n: bm[1] } : null, persona: slot, months: Array.from({ length: 12 }, (_, i) => mon[i] || 0) };
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat;
  const api = {};
  const nowFn = deps.now || (() => Date.now());

  async function customer(uid, y) {
    const [a, b] = yearRange(y);
    const [od, vend] = await Promise.all([
      db.ref('orders').orderByChild('customerUid').equalTo(uid).once('value').then((x) => x.val() || {}),
      db.ref('vendors').once('value').then((x) => Object.keys(x.val() || {})),
    ]);
    const vlists = await Promise.all(vend.filter((v) => /^[A-Za-z0-9_-]{1,128}$/.test(v)).map((v) => db.ref('vorders/' + v).orderByChild('createdAt').startAt(a - 3 * 86400e3).endAt(b).once('value').then((x) => [v, x.val() || {}])));
    const ts = [], shops = {}, items = {}, riders = {}, vSet = new Set(), mkIds = new Set();
    let nShop = 0, nSend = 0, first = null;
    for (const [v, list] of vlists) {
      for (const [id, o] of Object.entries(list)) {
        if (!o || o.customerUid !== uid || o.status !== 'selesai' || v === uid) continue;
        const t = tOf(o); if (t < a || t >= b) continue;
        nShop++; ts.push(t); vSet.add(v); shops[v] = (shops[v] || 0) + 1; mkIds.add(id);
        Object.values(o.items || {}).forEach((it) => { if (it && it.n && +it.q > 0) { const k = String(it.n).slice(0, 60); items[k] = (items[k] || 0) + (+it.q); } });
        if (!first || t < first.t) first = { t, what: 'kedai', v };
      }
    }
    for (const [id, o] of Object.entries(od)) {
      if (!o || o.status !== 'selesai' || o.riderUid === uid) continue;
      const t = tOf(o); if (t < a || t >= b) continue;
      if (o.riderUid) { const n = shortName(o.riderName); if (n) { riders[o.riderUid] = riders[o.riderUid] || { n, c: 0 }; riders[o.riderUid].c++; } }
      if (o.marketplace || mkIds.has(id)) continue;   // penghantaran pesanan kedai: sudah dikira sebagai pesanan kedai
      nSend++; ts.push(t);
      if (!first || t < first.t) first = { t, what: 'hantar' };
    }
    const total = nShop + nSend;
    if (!total) return { enough: false, year: y, role: 'customer' };
    const names = await Promise.all(top(shops, 3).map(([v, c]) => db.ref('vshops/' + v + '/name').once('value').then((x) => ({ n: String(x.val() || 'Kedai').slice(0, 40), c }))));
    if (first && first.v) first.shop = String((await db.ref('vshops/' + first.v + '/name').once('value')).val() || '').slice(0, 40);
    const r = top(Object.fromEntries(Object.entries(riders).map(([k, x]) => [k, x.c])), 1)[0];
    const ti = top(items, 1)[0];
    return { enough: true, year: y, role: 'customer', total, shopOrders: nShop, sendOrders: nSend, vendors: vSet.size,
      topShops: names, topItem: ti ? { n: ti[0], q: ti[1] } : null, topRider: r ? { n: riders[r[0]].n, c: r[1] } : null,
      first: first ? { date: new Date(first.t + MYT).toISOString().slice(0, 10), shop: first.shop || null, what: first.what } : null, ...timeStats(ts) };
  }

  async function rider(uid, y) {
    const [a, b] = yearRange(y);
    const od = (await db.ref('orders').orderByChild('riderUid').equalTo(uid).once('value')).val() || {};
    const ts = [], cust = new Set(); let n = 0, kmSum = 0, rs = 0, rc = 0;
    for (const o of Object.values(od)) {
      if (!o || o.status !== 'selesai' || o.customerUid === uid) continue;
      const t = tOf(o); if (t < a || t >= b) continue;
      n++; ts.push(t); if (o.customerUid) cust.add(o.customerUid);
      const k = Number(o.km); if (isFinite(k) && k > 0 && k < 300) kmSum += k;
      const s = o.rating ? Math.round(Number(o.rating.stars)) : 0; if (s >= 1 && s <= 5) { rs += s; rc++; }
    }
    if (!n) return { enough: false, year: y, role: 'rider' };
    return { enough: true, year: y, role: 'rider', total: n, km: Math.round(kmSum), customers: cust.size, rating: rc ? { avg: Math.round(rs / rc * 10) / 10, count: rc } : null, ...timeStats(ts) };
  }

  async function vendor(uid, y) {
    const [a, b] = yearRange(y);
    const list = (await db.ref('vorders/' + uid).orderByChild('createdAt').startAt(a - 3 * 86400e3).endAt(b).once('value')).val() || {};
    const ts = [], per = {}, items = {}; let n = 0, rs = 0, rc = 0;
    for (const o of Object.values(list)) {
      if (!o || o.status !== 'selesai' || o.customerUid === uid) continue;
      const t = tOf(o); if (t < a || t >= b) continue;
      n++; ts.push(t); if (o.customerUid) per[o.customerUid] = (per[o.customerUid] || 0) + 1;
      Object.values(o.items || {}).forEach((it) => { if (it && it.n && +it.q > 0) { const k = String(it.n).slice(0, 60); items[k] = (items[k] || 0) + (+it.q); } });
      const s = o.rating ? Math.round(Number(o.rating.stars)) : 0; if (s >= 1 && s <= 5) { rs += s; rc++; }
    }
    if (!n) return { enough: false, year: y, role: 'vendor' };
    const ti = top(items, 3);
    return { enough: true, year: y, role: 'vendor', total: n, customers: Object.keys(per).length, repeat: Object.values(per).filter((c) => c >= 2).length,
      topItems: ti.map(([k, q]) => ({ n: k, q })), rating: rc ? { avg: Math.round(rs / rc * 10) / 10, count: rc } : null, ...timeStats(ts) };
  }

  api.wrapped = async (req) => {
    const uid = requireAuth(req);
    const d = req.data || {};
    const role = ['customer', 'rider', 'vendor'].includes(d.role) ? d.role : 'customer';
    if (!(await feat.isOn('wrapped')) && !isAdmin(req)) return { enabled: false };
    const nowY = new Date(nowFn() + MYT).getUTCFullYear();
    const y = Number.isInteger(+d.year) && +d.year >= 2024 && +d.year <= nowY ? +d.year : nowY;
    if (role === 'rider' && !(await db.ref('riders/' + uid).once('value')).exists()) throw new HttpsError('permission-denied', 'Akaun Rider sahaja.');
    if (role === 'vendor' && !(await db.ref('vendors/' + uid).once('value')).exists()) throw new HttpsError('permission-denied', 'Akaun Vendor sahaja.');
    const ck = 'wrapped/' + y + '/' + role + '/' + uid;
    const c = (await db.ref(ck).once('value')).val();
    if (c && c.at && nowFn() - c.at < 6 * 3600e3 && !d.fresh) return Object.assign({ enabled: true }, c.r);
    const r = role === 'rider' ? await rider(uid, y) : role === 'vendor' ? await vendor(uid, y) : await customer(uid, y);
    const nm = (await db.ref((role === 'customer' ? 'customers/' : role === 'rider' ? 'riders/' : 'vshops/') + uid + '/name').once('value')).val();
    r.name = role === 'vendor' ? String(nm || '').slice(0, 40) : shortName(nm);
    await db.ref(ck).set({ at: nowFn(), r: JSON.parse(JSON.stringify(r)) });
    return Object.assign({ enabled: true }, r);
  };
  return { api, customer, rider, vendor };
};
