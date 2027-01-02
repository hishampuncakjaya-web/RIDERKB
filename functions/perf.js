/* MYRIDERKU PRO V2 — Mata Prestasi, Peringkat dan Carta Ranking (data Firebase sebenar sahaja).
   TIADA ganjaran wang/komisen. Tiada perubahan wallet/ledger/Formula. Semua dikira di PELAYAN.

   FORMULA "perf-v1" (telus & boleh diaudit; pemberat boleh dilaras Admin di settings/perf):
     Rider  : sumber = orders/{id} status 'selesai' dengan riderUid = rider.
     Vendor : sumber = vorders/{vendorUid}/{id} status 'selesai'.
     Mata   = wSelesai × (pesanan selesai yang dikira) + wBintang × Σ(bintang − 3) bagi setiap penilaian pelanggan.
              (5★ = +2×wBintang, 4★ = +1×, 3★ = 0, 2★ = −1×, 1★ = −2×)
     Kadar terima   (Rider)  = tawaran diterima ÷ tawaran eksklusif diterima dari dispatch/{id}.candidates
     Kadar terima   (Vendor) = pesanan diterima ÷ (diterima + ditolak)
     Kadar selesai           = selesai ÷ (selesai + batal/ditolak selepas diterima)
   ANTI-MANIPULASI:
     - Pesanan di mana pelanggan = rider/vendor sendiri TIDAK dikira.
     - Setiap pesanan dikira sekali (ikut ID); maksimum 3 pesanan dikira per pelanggan per hari bagi setiap rider/vendor.
     - Akaun digantung / belum diluluskan tidak disenaraikan dalam ranking.
     - Muncul dalam ranking hanya jika ≥ minRank (lalai 3) pesanan selesai dalam tempoh itu.
   Tempoh (waktu Malaysia, UTC+8): minggu bermula Isnin 00:00; bulan bermula hari 1, 00:00. Peringkat berdasarkan mata sepanjang masa.
   Cache: perf/cache (Rules: tiada akses klien) dikira semula jika lebih lama daripada 10 minit. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const VERSION = 'perf-v1';
const MYT = 8 * 3600 * 1000;
const CACHE_MS = 10 * 60 * 1000;
const DEFAULTS = { wSelesai: 10, wBintang: 2, perCustomerPerDay: 3, minRank: 3,
  tiers: [{ k: 'gangsa', n: 'Gangsa', min: 0 }, { k: 'perak', n: 'Perak', min: 300 }, { k: 'emas', n: 'Emas', min: 1000 }, { k: 'platinum', n: 'Platinum', min: 3000 }] };

function periodStart(kind, now) {
  const d = new Date(now + MYT);                       // jam dinding Malaysia dalam medan UTC
  d.setUTCHours(0, 0, 0, 0);
  if (kind === 'week') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  else if (kind === 'month') d.setUTCDate(1);
  else return 0;
  return d.getTime() - MYT;
}
const dayKey = (t) => new Date(Number(t) + MYT).toISOString().slice(0, 10);
const short = (name) => { const p = String(name || '').replace(/[<>]/g, '').trim().split(/\s+/).filter(Boolean); if (!p.length) return 'Pengguna'; return (p[0].slice(0, 14) + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : '')); };
const r1 = (x) => Math.round(x * 10) / 10;
function tierOf(points, tiers) {
  const t = [...tiers].sort((a, b) => a.min - b.min); let cur = t[0], next = null;
  for (let i = 0; i < t.length; i++) if (points >= t[i].min) { cur = t[i]; next = t[i + 1] || null; }
  return { k: cur.k, n: cur.n, min: cur.min, next: next ? { k: next.k, n: next.n, min: next.min, need: next.min - points } : null };
}

/** Fungsi tulen: kira statistik dari snapshot pangkalan data. Diuji secara langsung. */
function compute(data, cfg, now) {
  cfg = Object.assign({}, DEFAULTS, cfg || {});
  const starts = { week: periodStart('week', now), month: periodStart('month', now), all: 0 };
  const blank = () => ({ week: { done: 0, stars: 0, rc: 0, rs: 0 }, month: { done: 0, stars: 0, rc: 0, rs: 0 }, all: { done: 0, stars: 0, rc: 0, rs: 0 }, offered: 0, accepted: 0, rejected: 0, cancelled: 0, excluded: 0 });
  const R = {}, V = {}, C = {};                         // C: bilangan pesanan selesai setiap pelanggan (untuk lencana komuniti)
  const cap = {};                                       // `${who}|${cust}|${day}` → bilangan dikira
  const credit = (map, who, cust, t, stars) => {
    const s = map[who] || (map[who] = blank());
    const k = who + '|' + (cust || '-') + '|' + dayKey(t);
    cap[k] = (cap[k] || 0) + 1;
    if (cap[k] > cfg.perCustomerPerDay) { s.excluded++; return; }
    for (const p of ['week', 'month', 'all']) {
      if (Number(t) < starts[p]) continue;
      const b = s[p]; b.done++;
      if (stars >= 1 && stars <= 5) { b.rc++; b.rs += stars; b.stars += stars - 3; }
    }
  };
  // Rider: pesanan penghantaran
  const orders = data.orders || {};
  const ordIds = Object.keys(orders).sort((a, b) => Number((orders[a].t || {}).selesai || orders[a].completedAt || 0) - Number((orders[b].t || {}).selesai || orders[b].completedAt || 0));
  for (const id of ordIds) {
    const o = orders[id]; if (!o) continue;
    if (o.status === 'selesai' && o.customerUid && o.customerUid !== o.riderUid) C[o.customerUid] = (C[o.customerUid] || 0) + 1;
    if (!o.riderUid) continue;
    const s = R[o.riderUid] || (R[o.riderUid] = blank());
    if (o.customerUid && o.customerUid === o.riderUid) { s.excluded++; continue; }
    if (cfg.adil && ((o.marketplace && o.marketplace.vendorUid) || o.vendorUid) && ((o.marketplace && o.marketplace.vendorUid) || o.vendorUid) === o.riderUid) { s.excluded++; continue; }   // ⚖️ Rider hantar pesanan kedai miliknya sendiri: tidak dikira (suis adilSendiri)
    if (o.status === 'selesai') {
      const t = Number((o.t || {}).selesai || o.completedAt || o.updatedAt || o.createdAt || 0);
      credit(R, o.riderUid, o.customerUid, t, o.rating ? Math.round(Number(o.rating.stars)) : 0);
    } else if (o.status === 'batal' && (o.t || {}).diterima) s.cancelled++;
  }
  // Rider: kadar terima daripada tawaran eksklusif
  for (const [id, d] of Object.entries(data.dispatch || {})) {
    for (const uid of Object.keys((d && d.candidates) || {})) {
      const s = R[uid] || (R[uid] = blank()); s.offered++;
      if (orders[id] && orders[id].riderUid === uid) s.accepted++;
    }
  }
  // Vendor: pesanan kedai
  for (const [vuid, list] of Object.entries(data.vorders || {})) {
    const ids = Object.keys(list || {}).sort((a, b) => Number(((list[a] || {}).t || {}).selesai || 0) - Number(((list[b] || {}).t || {}).selesai || 0));
    for (const id of ids) {
      const o = list[id]; if (!o) continue;
      const s = V[vuid] || (V[vuid] = blank());
      if (o.customerUid && o.customerUid === vuid) { s.excluded++; continue; }
      const t = o.t || {};
      if (t.diterima) s.accepted++;
      if (o.status === 'ditolak') s.rejected++;
      if (o.status === 'batal' && t.diterima) s.cancelled++;
      if (o.status === 'selesai' && o.customerUid) C[o.customerUid] = (C[o.customerUid] || 0) + 1;
      if (o.status === 'selesai') credit(V, vuid, o.customerUid, Number(t.selesai || o.updatedAt || o.createdAt || 0), o.rating ? Math.round(Number(o.rating.stars)) : 0);
    }
  }
  const finish = (map, role) => {
    const out = {};
    for (const [uid, s] of Object.entries(map)) {
      const pts = (b) => cfg.wSelesai * b.done + cfg.wBintang * b.stars;
      const accRate = role === 'rider' ? (s.offered ? s.accepted / s.offered : null) : ((s.accepted + s.rejected) ? s.accepted / (s.accepted + s.rejected) : null);
      const doneAll = s.all.done, compRate = (doneAll + s.cancelled) ? doneAll / (doneAll + s.cancelled) : null;
      out[uid] = {
        week: { done: s.week.done, points: pts(s.week), rating: s.week.rc ? r1(s.week.rs / s.week.rc) : null, rc: s.week.rc },
        month: { done: s.month.done, points: pts(s.month), rating: s.month.rc ? r1(s.month.rs / s.month.rc) : null, rc: s.month.rc },
        all: { done: doneAll, points: pts(s.all), rating: s.all.rc ? r1(s.all.rs / s.all.rc) : null, rc: s.all.rc },
        acceptRate: accRate == null ? null : Math.round(accRate * 100), completeRate: compRate == null ? null : Math.round(compRate * 100),
        excluded: s.excluded, tier: tierOf(Math.max(0, pts(s.all)), cfg.tiers)
      };
    }
    return out;
  };
  return { v: VERSION, at: now, cfg: { wSelesai: cfg.wSelesai, wBintang: cfg.wBintang, perCustomerPerDay: cfg.perCustomerPerDay, minRank: cfg.minRank, tiers: cfg.tiers }, starts, rider: finish(R, 'rider'), vendor: finish(V, 'vendor'), customer: C };
}

function board(stats, role, period, people, minRank) {
  const rows = [];
  for (const [uid, s] of Object.entries(stats[role] || {})) {
    const p = people[uid]; if (!p || p.approved !== true || p.suspended === true) continue;
    const b = s[period]; if (!b || b.done < minRank) continue;
    rows.push({ uid, n: role === 'vendor' ? String(p.shop || p.name || 'Kedai').replace(/[<>]/g, '').slice(0, 30) : short(p.name), points: b.points, done: b.done, rating: b.rating, tier: s.tier.n });
  }
  rows.sort((a, b) => b.points - a.points || b.done - a.done || (b.rating || 0) - (a.rating || 0) || (a.uid < b.uid ? -1 : 1));
  return rows.map((r, i) => Object.assign({ rank: i + 1 }, r));
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  const featOf = () => (deps && typeof deps.feat === 'function' ? deps.feat() : deps && deps.feat) || null;
  async function cfg() { const f = featOf(); const adil = !!(f && await f.isOn('adilSendiri').catch(() => false)); return Object.assign({}, DEFAULTS, (await db.ref('settings/perf').once('value')).val() || {}, { adil }); }
  async function stats(force) {
    const [c, conf] = await Promise.all([db.ref('perf/cache').once('value').then((x) => x.val()), cfg()]);
    if (!force && c && Date.now() - Number(c.at || 0) < CACHE_MS && c.v === VERSION && !!c.adil === conf.adil) return c;
    const [o, d, v] = await Promise.all([db.ref('orders').once('value'), db.ref('dispatch').once('value'), db.ref('vorders').once('value')]);
    const s = compute({ orders: o.val(), dispatch: d.val(), vorders: v.val() }, conf, Date.now());
    s.adil = conf.adil; await db.ref('perf/cache').set(JSON.parse(JSON.stringify(s)));
    return s;
  }
  async function people(role) {
    if (role === 'rider') return (await db.ref('riders').once('value')).val() || {};
    const [vs, sh] = await Promise.all([db.ref('vendors').once('value'), db.ref('vshops').once('value')]);
    const out = {}, shops = sh.val() || {};
    for (const [uid, x] of Object.entries(vs.val() || {})) out[uid] = Object.assign({}, x, { shop: (shops[uid] || {}).name || x.shop || x.name });
    return out;
  }
  const api = {};

  /** Prestasi saya (Rider atau Vendor). */
  api.perfMe = async (req) => {
    const uid = requireAuth(req);
    const want = String((req.data || {}).role || '');
    const [r, v] = await Promise.all([db.ref('riders/' + uid).once('value'), db.ref('vendors/' + uid).once('value')]);
    const role = want === 'vendor' || (!r.exists() && v.exists()) ? 'vendor' : 'rider';
    if (role === 'rider' && !r.exists()) throw new HttpsError('failed-precondition', 'Akaun Rider tidak ditemui.');
    if (role === 'vendor' && !v.exists()) throw new HttpsError('failed-precondition', 'Akaun Vendor tidak ditemui.');
    const s = await stats(false), ppl = await people(role);
    const mine = (s[role] || {})[uid] || null;
    const rankOf = (p) => { const b = board(s, role, p, ppl, s.cfg.minRank); const i = b.findIndex((x) => x.uid === uid); return i < 0 ? null : { rank: i + 1, of: b.length }; };
    const tiers = s.cfg.tiers;
    return { ok: true, role, v: s.v, at: s.at, formula: { wSelesai: s.cfg.wSelesai, wBintang: s.cfg.wBintang, perCustomerPerDay: s.cfg.perCustomerPerDay, minRank: s.cfg.minRank, tiers },
      me: mine || { week: { done: 0, points: 0, rating: null, rc: 0 }, month: { done: 0, points: 0, rating: null, rc: 0 }, all: { done: 0, points: 0, rating: null, rc: 0 }, acceptRate: null, completeRate: null, excluded: 0, tier: tierOf(0, tiers) },
      rank: { week: rankOf('week'), month: rankOf('month') } };
  };

  /** Carta ranking (mingguan/bulanan). Nama dipendekkan; UID tidak didedahkan. */
  api.perfBoard = async (req) => {
    const uid = requireAuth(req);
    const role = (req.data || {}).role === 'vendor' ? 'vendor' : 'rider';
    const period = (req.data || {}).period === 'month' ? 'month' : 'week';
    const s = await stats(false);
    const rows = board(s, role, period, await people(role), s.cfg.minRank);
    const atas = rows.slice(0, 50), sm = role === 'rider' && deps && deps.samaran ? await deps.samaran().peta(atas.map((x) => x.uid)) : {};   // 🎭 nama samaran pilihan Rider
    return { ok: true, role, period, at: s.at, since: s.starts[period], minRank: s.cfg.minRank,
      rows: atas.map((x) => ({ rank: x.rank, n: sm[x.uid] || x.n, points: x.points, done: x.done, rating: x.rating, tier: x.tier, me: x.uid === uid })) };
  };

  /** Admin: kira semula serta-merta dan laras pemberat (tanpa wang). */
  api.adminPerfConfig = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, up = {};
    const num = (k, lo, hi) => { if (d[k] == null) return; const n = Number(d[k]); if (!Number.isFinite(n) || n < lo || n > hi) throw new HttpsError('invalid-argument', k + ' tidak sah.'); up[k] = Math.round(n); };
    num('wSelesai', 0, 100); num('wBintang', 0, 100); num('perCustomerPerDay', 1, 50); num('minRank', 0, 100);
    if (Object.keys(up).length) { up.updatedAt = Date.now(); await db.ref('settings/perf').update(up); await db.ref('adminLogs').push({ type: 'perf_config', by: req.auth.uid, up, at: Date.now() }); }
    const s = await stats(true);
    return { ok: true, at: s.at, cfg: s.cfg, riders: Object.keys(s.rider).length, vendors: Object.keys(s.vendor).length };
  };
  api.stats = stats;   // dalaman (lencana komuniti); BUKAN callable
  return api;
};
module.exports.compute = compute;
module.exports.periodStart = periodStart;
module.exports.tierOf = tierOf;
module.exports.board = board;
