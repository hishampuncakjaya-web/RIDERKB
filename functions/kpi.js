/* MYRIDERKU — 📊 Command Intelligence (Admin sahaja, kos sifar, data agregat sebenar; tiada AI berbayar).
   adminKpi {days: 7|30|90, refresh?} memulangkan:
     • Pelanggan aktif / baharu / kembali, pesanan selesai, KADAR PESANAN ULANGAN (≥2 pesanan dalam tempoh) + banding tempoh sebelum
     • RETENTION D7 & D30: pelanggan yang membuat pesanan kedua dalam 7 / 30 hari selepas pesanan pertama (kohort matang sahaja)
       + jadual kohort mingguan (8 minggu)
     • KESEIMBANGAN pelanggan : rider : kedai ikut kawasan (kawasan.js) + status (Tiada rider / Rider kurang / Kedai kurang / Seimbang …)
     • Cerapan automatik berasaskan peraturan mudah.
   Sumber: orders (status 'selesai'; pesanan marketplace dikira melalui vorders untuk elak kiraan berganda) + vorders 180 hari.
   "Baharu" = pesanan pertama dalam data 180 hari. Tiada wang, data peribadi atau kadar komisen dipulangkan.
   Cache 10 minit di kpi/cache/{days}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const DAY = 86400e3, HORIZON = 180 * DAY, UID = /^[A-Za-z0-9_-]{1,128}$/;
const pct = (a, b) => (b ? Math.round(a / b * 1000) / 10 : null);

module.exports = (db, isAdmin, deps) => {
  deps = deps || {};
  const kawasan = deps.kawasan;
  const nowFn = deps.now || (() => Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();

  async function compute(days, now) {
    const W = days * DAY, from = now - W, prevFrom = now - 2 * W;
    const [A, shops, arch, riders, ordAll] = await Promise.all([
      kawasan.areas(), val('vshops').then((x) => x || {}), val('settings/vendorArchive').then((x) => x || {}), val('riders').then((x) => x || {}),
      db.ref('orders').orderByChild('createdAt').startAt(now - HORIZON - 30 * DAY).once('value').then((x) => x.val() || {}),
    ]);
    const areaOf = (s) => kawasan.areaOf(s, A) || 'lain';
    const ev = {};                 // uid → [t...]
    const winArea = {};            // area → {cust:Set, riders:Set, del, shopOrders}
    const AR = (a) => (winArea[a] = winArea[a] || { cust: new Set(), riders: new Set(), del: 0, orders: 0 });
    const add = (uid, t) => { if (!uid || !UID.test(uid) || !(t > 0)) return; (ev[uid] = ev[uid] || []).push(t); };
    const tOf = (o) => Number(o.t && o.t.selesai) || Number(o.createdAt) || 0;

    // Pesanan Tempah/Hantar (bukan marketplace) + semua penghantaran untuk kiraan rider ikut kawasan
    for (const o of Object.values(ordAll)) {
      if (!o || typeof o !== 'object' || o.status !== 'selesai') continue;
      const t = tOf(o); if (t < now - HORIZON) continue;
      const a = areaOf({ lat: o.pick && o.pick.lat, lng: o.pick && o.pick.lng, addr: o.pick && o.pick.addr });
      if (!o.marketplace) {
        add(o.customerUid, t);
        if (t >= from) { const r = AR(a); r.orders++; if (o.customerUid) r.cust.add(o.customerUid); }
      }
      if (t >= from) { const r = AR(a); r.del++; if (o.riderUid) r.riders.add(o.riderUid); }
    }
    // Pesanan kedai (vorders) — termasuk Ambil Sendiri
    const vids = Object.keys(shops).filter((v) => /^[A-Za-z0-9_-]{6,128}$/.test(v));
    const lists = await Promise.all(vids.map((v) => db.ref('vorders/' + v).orderByChild('createdAt').startAt(now - HORIZON).once('value').then((x) => [v, x.val() || {}])));
    for (const [v, list] of lists) {
      const a = areaOf(shops[v]);
      for (const o of Object.values(list)) {
        if (!o || o.status !== 'selesai') continue;
        const t = tOf(o); add(o.customerUid, t);
        if (t >= from) { const r = AR(a); r.orders++; if (o.customerUid) r.cust.add(o.customerUid); }
      }
    }

    // Pelanggan
    let active = 0, repeat = 0, fresh = 0, orders = 0, pActive = 0, pRepeat = 0, pOrders = 0;
    const firsts = [];
    for (const ts of Object.values(ev)) {
      ts.sort((x, y) => x - y);
      const inW = ts.filter((t) => t >= from).length, inP = ts.filter((t) => t >= prevFrom && t < from).length;
      if (inW) { active++; orders += inW; if (inW >= 2) repeat++; if (ts[0] >= from) fresh++; }
      if (inP) { pActive++; pOrders += inP; if (inP >= 2) pRepeat++; }
      firsts.push(ts);
    }
    const ret = (X) => { let n = 0, k = 0; for (const ts of firsts) { const f = ts[0]; if (f > now - X * DAY) continue; n++; if (ts.some((t) => t > f && t <= f + X * DAY)) k++; } return { rate: pct(k, n), cohort: n, retained: k }; };
    const weekStart = (t) => { const d = new Date(t + 8 * 3600e3); const dow = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY - 8 * 3600e3; };
    const cur = weekStart(now), cohorts = [];
    for (let i = 8; i >= 1; i--) {
      const ws = cur - i * 7 * DAY, we = ws + 7 * DAY;
      const grp = firsts.filter((ts) => ts[0] >= ws && ts[0] < we);
      const r = (X) => { const m = grp.filter((ts) => ts[0] + X * DAY <= now); return m.length ? pct(m.filter((ts) => ts.some((t) => t > ts[0] && t <= ts[0] + X * DAY)).length, m.length) : null; };   // kohort matang sahaja
      cohorts.push({ week: new Date(ws + 8 * 3600e3).toISOString().slice(0, 10), size: grp.length, r7: r(7), r30: r(30) });
    }

    // Bekalan & keseimbangan kawasan
    const shopArea = {};
    for (const [v, s] of Object.entries(shops)) { if (!s || !s.name || s.suspended === true || arch[v]) continue; const a = areaOf(s); const x = (shopArea[a] = shopArea[a] || { total: 0, open: 0 }); x.total++; if (s.open) x.open++; }
    let rAppr = 0, rOnline = 0; for (const r of Object.values(riders)) { if (!r || r.approved !== true || r.suspended === true) continue; rAppr++; if (r.online === true) rOnline++; }
    const keys = [...new Set(Object.keys(A).concat(Object.keys(winArea), Object.keys(shopArea)))];
    const areas = keys.map((k) => {
      const w = winArea[k] || { cust: new Set(), riders: new Set(), del: 0, orders: 0 }, s = shopArea[k] || { total: 0, open: 0 };
      const cust = w.cust.size, rid = w.riders.size, perRiderDay = rid ? Math.round(w.del / rid / days * 10) / 10 : null, custPerShop = s.total ? Math.round(cust / s.total * 10) / 10 : null;
      let st = 'Seimbang', lv = 'ok';
      if (!s.total && !cust && !w.del) { st = 'Belum aktif'; lv = 'mut'; }
      else if (w.del > 0 && !rid) { st = 'Tiada rider'; lv = 'bad'; }
      else if (perRiderDay != null && perRiderDay > 8) { st = 'Rider kurang'; lv = 'bad'; }
      else if (cust > 0 && !s.total) { st = 'Tiada kedai'; lv = 'bad'; }
      else if (custPerShop != null && custPerShop > 30) { st = 'Kedai kurang'; lv = 'warn'; }
      else if (s.total > 0 && !cust) { st = 'Permintaan rendah'; lv = 'warn'; }
      return { k, n: k === 'lain' ? 'Lain-lain / tiada padanan' : (A[k] ? A[k].n : k), customers: cust, riders: rid, shops: s.total, open: s.open, orders: w.orders, deliveries: w.del, perRiderDay, custPerShop, status: st, level: lv };
    }).filter((x) => x.level !== 'mut' || x.k !== 'lain').sort((p, q) => (q.orders - p.orders) || (q.shops - p.shops) || p.n.localeCompare(q.n));

    const r7 = ret(7), r30 = ret(30);
    const kpi = {
      active, fresh, returning: active - fresh, orders, repeat, repeatRate: pct(repeat, active), perCustomer: active ? Math.round(orders / active * 100) / 100 : null,
      prev: { active: pActive, orders: pOrders, repeatRate: pct(pRepeat, pActive) },
      r7, r30, supply: { ridersApproved: rAppr, ridersOnline: rOnline, shops: Object.values(shopArea).reduce((a, x) => a + x.total, 0), shopsOpen: Object.values(shopArea).reduce((a, x) => a + x.open, 0) },
    };
    // Cerapan (peraturan mudah, bukan ramalan)
    const ins = [];
    if (!active) ins.push({ lv: 'warn', t: 'Tiada pesanan selesai dalam ' + days + ' hari — fokus aktivasi kedai & promosi kawasan.' });
    if (kpi.repeatRate != null && kpi.prev.repeatRate != null && active >= 10 && kpi.repeatRate < kpi.prev.repeatRate - 5) ins.push({ lv: 'bad', t: 'Kadar pesanan ulangan turun ' + Math.round(kpi.prev.repeatRate - kpi.repeatRate) + ' mata berbanding tempoh sebelum. Semak penilaian & masa hantar.' });
    if (kpi.repeatRate != null && kpi.prev.repeatRate != null && active >= 10 && kpi.repeatRate > kpi.prev.repeatRate + 5) ins.push({ lv: 'ok', t: 'Kadar pesanan ulangan naik ' + Math.round(kpi.repeatRate - kpi.prev.repeatRate) + ' mata — kekalkan apa yang berfungsi.' });
    if (r30.rate != null && r30.cohort >= 20 && r30.rate < 20) ins.push({ lv: 'warn', t: 'Retention D30 hanya ' + r30.rate + '%. Cuba Pesanan Berulang, Troli Tertinggal atau baucar kedai untuk pelanggan baharu.' });
    for (const a of areas) {
      if (ins.length >= 7) break;
      if (a.status === 'Tiada rider' || a.status === 'Rider kurang') ins.push({ lv: 'bad', t: a.n + ': ' + a.status.toLowerCase() + (a.perRiderDay ? ' (' + a.perRiderDay + ' hantaran/rider/hari)' : '') + ' — rekrut rider di kawasan ini.' });
      else if (a.status === 'Tiada kedai' || a.status === 'Kedai kurang') ins.push({ lv: 'warn', t: a.n + ': ' + a.customers + ' pelanggan aktif tetapi ' + a.shops + ' kedai — jalankan Jemput Peniaga di sini.' });
      else if (a.status === 'Permintaan rendah' && a.shops >= 3) ins.push({ lv: 'warn', t: a.n + ': ' + a.shops + ' kedai tanpa pesanan — kongsi Menu Harian Taman di group kawasan.' });
    }
    if (rAppr && !rOnline) ins.push({ lv: 'warn', t: 'Tiada rider online sekarang (' + rAppr + ' rider diluluskan).' });
    return { ok: true, days, at: now, kpi, cohorts, areas, insights: ins.slice(0, 8) };
  }

  const api = {};
  api.adminKpi = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}; const days = [7, 30, 90].includes(Number(d.days)) ? Number(d.days) : 30, now = nowFn();
    if (!d.refresh) { const c = await val('kpi/cache/' + days); if (c && c.at > now - 10 * 60e3 && c.data) return Object.assign(JSON.parse(c.data), { cached: true }); }
    const out = await compute(days, now);
    await db.ref('kpi/cache/' + days).set({ at: now, data: JSON.stringify(out) });
    return out;
  };
  return { api, compute };
};
