/* MYRIDERKU — 🏆 Raja Jemput. Suis: rajaJemput (lalai MATI). Kos sifar. TIADA wang/wallet/ledger disentuh.
   Siapa paling banyak MEMBAWA kedai yang benar-benar aktif ke MYRIDERKU (minggu ini & sepanjang masa).
   Kredit (satu kedai = satu penjemput, tiada kiraan berganda):
     1) Kedai Dicari: grow/cand status 'aktif' + vendorUid → scoutBy / invitedBy (sama seperti "Penggerak terbaik")
     2) Affiliate: referrals/{mentor}/{vendor} role 'vendor' (tanpa bendera fraud)
   Anti-tipu — kedai HANYA dikira bila:
     • vendors/{v}.approved === true dan tidak digantung, penjemput ≠ kedai itu sendiri
     • ada sekurang-kurangnya SATU pesanan SELESAI (vorders status 'selesai') oleh pelanggan yang BUKAN penjemput dan BUKAN kedai itu
     • masa layak = masa pesanan selesai pertama tersebut → menentukan minggu kiraan
   🚩 Pembuka Kawasan: penjemput kedai layak PERTAMA dalam sesuatu poskod (raja/pembuka/{pc}, ditetapkan sekali, kekal).
   ⚠️ Dipintas: bila kedudukan minggu ini jatuh, 1 notifikasi sehari (raja/rank/{wk}, raja/pintasN/{ymd}/{uid}).
   Nama dipaparkan: nama pertama + huruf awal sahaja. Cache 10 minit (raja/cache).
   🛵 Raja Jemput RIDER (suis rajaJemputRider): siapa paling banyak membawa RIDER yang benar-benar bekerja.
     Kredit: referrals/{penjemput}/{rider} role 'rider' tanpa bendera fraud. Rider HANYA dikira bila
     riders/{r}.approved === true (KYC lulus), tidak digantung, penjemput ≠ rider, dan sudah menyelesaikan
     5 penghantaran (orders status 'selesai') untuk pelanggan yang BUKAN penjemput dan BUKAN rider itu.
     Masa layak = masa penghantaran ke-5 tersebut. Cache raja/rcache; dipintas raja/rrank/{wk}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const MYT = 8 * 3600e3, DAY = 864e5, TTL = 10 * 60e3;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const WEEK = (t) => { const d = new Date(t + MYT), day = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day) - MYT; };
const ymd = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const short = (s) => { const w = String(s || '').replace(/[<>]/g, '').trim().split(/\s+/).filter(Boolean); if (!w.length) return 'Ahli MYRIDERKU'; return (w[0].slice(0, 14) + (w[1] ? ' ' + w[1][0].toUpperCase() + '.' : '')); };

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat, push, samaran } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('rajaJemput'));
  const onR = async () => !!(feat && await feat.isOn('rajaJemputRider'));
  const NEED_R = 5;

  async function nameOf(uid) {
    const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((x) => val(x + uid + '/name')));
    return (samaran && (c || r) && await samaran.nama(uid)) || short(c || r || v);   // 🎭
  }
  /** Masa pesanan selesai pertama yang layak (bukan penjemput, bukan kedai). */
  async function qualAt(v, by) {
    const vo = (await val('vorders/' + v)) || {}; let best = 0;
    for (const o of Object.values(vo)) {
      if (!o || o.status !== 'selesai') continue;
      const cu = String(o.customerUid || ''); if (!cu || cu === by || cu === v) continue;
      const t = Number((o.t && o.t.selesai) || o.doneAt || o.updatedAt || o.createdAt || 0);
      if (t && (!best || t < best)) best = t;
    }
    return best;
  }
  const pcOf = (sh, c) => { const m = /\b(\d{5})\b/.exec(String((c && c.pc) || (sh && (sh.pc || sh.addr || sh.address)) || '')); return m ? m[1] : null; };

  async function compute(now) {
    const [cand, refs, vend, shops] = await Promise.all([val('grow/cand'), val('referrals'), val('vendors'), val('vshops')]);
    const credit = {};   // vendorUid → { by, pc, town }
    for (const c of Object.values(cand || {})) {
      if (!c || c.status !== 'aktif' || !UID.test(String(c.vendorUid || ''))) continue;
      const by = (c.scoutBy && String(c.scoutBy)) || (c.invitedBy && c.invitedBy.uid) || null;
      if (by && UID.test(by) && !credit[c.vendorUid]) credit[c.vendorUid] = { by, pc: c.pc || null, town: c.town || null };
    }
    for (const [m, list] of Object.entries(refs || {})) {
      if (!UID.test(m)) continue;
      for (const [v, x] of Object.entries(list || {})) if (x && x.role === 'vendor' && !(x.flags && x.flags.length) && UID.test(v) && !credit[v]) credit[v] = { by: m, pc: null, town: null };
    }
    const wk = WEEK(now), per = {}, pcFirst = {};
    for (const [v, cr] of Object.entries(credit)) {
      const vd = (vend || {})[v]; if (!vd || vd.approved !== true || vd.suspended === true || cr.by === v) continue;
      const at = await qualAt(v, cr.by); if (!at) continue;
      const p = per[cr.by] || (per[cr.by] = { uid: cr.by, all: 0, week: 0, last: 0 });
      p.all++; if (at >= wk) p.week++; p.last = Math.max(p.last, at);
      const sh = (shops || {})[v] || {}, pc = cr.pc || pcOf(sh);
      if (pc && (!pcFirst[pc] || at < pcFirst[pc].at)) pcFirst[pc] = { uid: cr.by, v, at, town: cr.town || null };
    }
    // 🚩 Pembuka Kawasan — ditetapkan sekali sahaja (yang pertama kekal)
    for (const [pc, f] of Object.entries(pcFirst)) await db.ref('raja/pembuka/' + pc).transaction((x) => x || { uid: f.uid, v: f.v, at: f.at, town: f.town });
    const pembuka = (await val('raja/pembuka')) || {}, flags = {};
    for (const [pc, f] of Object.entries(pembuka)) if (f && f.uid) (flags[f.uid] = flags[f.uid] || []).push(pc);
    const rows = Object.values(per).sort((a, b) => (b.week - a.week) || (b.all - a.all) || (a.last - b.last));
    const week = rows.filter((r) => r.week > 0), all = rows.slice().sort((a, b) => (b.all - a.all) || (a.last - b.last));
    const names = {}; for (const r of rows.slice(0, 60)) names[r.uid] = await nameOf(r.uid);
    // ⚠️ Dipintas — banding kedudukan minggu ini dengan kiraan terakhir
    const prev = (await val('raja/rank/' + wk)) || {}, cur = {};
    week.forEach((r, i) => { cur[r.uid] = i + 1; });
    for (const [u, pr] of Object.entries(prev)) {
      const nr = cur[u]; if (!nr || nr <= pr) continue;
      const over = week[nr - 2]; if (!over || over.uid === u) continue;
      let ok = false; await db.ref('raja/pintasN/' + ymd(now) + '/' + u).transaction((x) => { ok = !x; return x || now; });
      if (!ok) continue;
      const text = '⚠️ Anda dipintas oleh ' + (names[over.uid] || 'ahli lain') + ' dalam 🏆 Raja Jemput! Kini #' + nr + '. Bawa 1 kedai lagi untuk merampas semula.';
      await db.ref('social/notif/' + u).push({ at: now, read: false, t: 'umum', fromN: 'MYRIDERKU', text }).catch(() => {});
      if (push && push.toUser) await push.toUser(u, ['customer', 'rider', 'vendor'], { title: '⚠️ Anda dipintas!', body: text, url: 'customer.html', tag: 'raja-pintas' }).catch(() => {});
    }
    await db.ref('raja/rank/' + wk).set(Object.keys(cur).length ? cur : null);
    const pub = (r, i) => ({ rank: i + 1, uid: r.uid, n: names[r.uid] || 'Ahli MYRIDERKU', week: r.week, all: r.all, pembuka: (flags[r.uid] || []).length });
    return { wk, week: week.slice(0, 20).map(pub), all: all.slice(0, 20).map(pub), total: rows.length, pembukaN: Object.keys(pembuka).length };
  }

  /** 🛵 Masa penghantaran ke-5 yang layak (pelanggan bukan penjemput & bukan rider). */
  async function qualRider(r, by) {
    const adil = !!(feat && await feat.isOn('adilSendiri').catch(() => false));   // ⚖️ pesanan kedai milik Rider sendiri tidak dikira
    const L = (await db.ref('orders').orderByChild('riderUid').equalTo(r).once('value')).val() || {};
    const ts = Object.values(L).filter((o) => o && o.status === 'selesai' && o.riderUid === r && o.customerUid && String(o.customerUid) !== by && String(o.customerUid) !== r && !(adil && ((o.marketplace && o.marketplace.vendorUid) || o.vendorUid) === r))
      .map((o) => Number((o.t && o.t.selesai) || o.createdAt || 0)).filter(Boolean).sort((a, b) => a - b);
    return ts.length >= NEED_R ? ts[NEED_R - 1] : 0;
  }
  async function computeRider(now) {
    const [refs, riders] = await Promise.all([val('referrals'), val('riders')]);
    const wk = WEEK(now), per = {}, seen = {};
    for (const [m, list] of Object.entries(refs || {})) {
      if (!UID.test(m)) continue;
      for (const [r, x] of Object.entries(list || {})) {
        if (!x || x.role !== 'rider' || (x.flags && x.flags.length) || !UID.test(r) || r === m || seen[r]) continue;
        seen[r] = 1;
        const rd = (riders || {})[r]; if (!rd || rd.approved !== true || rd.suspended === true || rd.blocked === true) continue;
        const at = await qualRider(r, m); if (!at) continue;
        const p = per[m] || (per[m] = { uid: m, all: 0, week: 0, last: 0 });
        p.all++; if (at >= wk) p.week++; p.last = Math.max(p.last, at);
      }
    }
    const rows = Object.values(per), week = rows.filter((r) => r.week > 0).sort((a, b) => (b.week - a.week) || (b.all - a.all) || (a.last - b.last));
    const all = rows.slice().sort((a, b) => (b.all - a.all) || (a.last - b.last));
    const names = {}; for (const r of rows.slice(0, 60)) names[r.uid] = await nameOf(r.uid);
    const prev = (await val('raja/rrank/' + wk)) || {}, cur = {};
    week.forEach((r, i) => { cur[r.uid] = i + 1; });
    for (const [u, pr] of Object.entries(prev)) {
      const nr = cur[u]; if (!nr || nr <= pr) continue;
      const over = week[nr - 2]; if (!over || over.uid === u) continue;
      let ok = false; await db.ref('raja/rpintasN/' + ymd(now) + '/' + u).transaction((x) => { ok = !x; return x || now; });
      if (!ok) continue;
      const text = '⚠️ Anda dipintas oleh ' + (names[over.uid] || 'ahli lain') + ' dalam 🛵 Raja Jemput Rider! Kini #' + nr + '. Bawa 1 rider aktif lagi untuk merampas semula.';
      await db.ref('social/notif/' + u).push({ at: now, read: false, t: 'umum', fromN: 'MYRIDERKU', text }).catch(() => {});
      if (push && push.toUser) await push.toUser(u, ['customer', 'rider', 'vendor'], { title: '⚠️ Anda dipintas!', body: text, url: 'pembimbing.html', tag: 'raja-rpintas' }).catch(() => {});
    }
    await db.ref('raja/rrank/' + wk).set(Object.keys(cur).length ? cur : null);
    const pub = (r, i) => ({ rank: i + 1, uid: r.uid, n: names[r.uid] || 'Ahli MYRIDERKU', week: r.week, all: r.all, pembuka: 0 });
    return { wk, week: week.slice(0, 20).map(pub), all: all.slice(0, 20).map(pub), total: rows.length, pembukaN: 0 };
  }

  const ops = {};
  ops.boardRider = async (uid) => {
    if (!(await onR())) return { ok: true, enabled: false };
    const now = Date.now(); let c = await val('raja/rcache');
    if (!c || !c.at || now - c.at > TTL || WEEK(now) !== WEEK(c.at)) {
      let go = false; await db.ref('raja/rlock').transaction((t) => { go = !(t && now - Number(t) < 60e3); return go ? now : undefined; });
      if (go || !c) { const data = await computeRider(now); c = { at: now, data: JSON.stringify(data) }; await db.ref('raja/rcache').set(c); }
    }
    const data = JSON.parse(c.data); let me = null;
    if (uid) {
      const iw = data.week.findIndex((r) => r.uid === uid), ia = data.all.findIndex((r) => r.uid === uid);
      const w = iw >= 0 ? data.week[iw] : null, a = ia >= 0 ? data.all[ia] : null;
      const above = iw > 0 ? data.week[iw - 1] : (iw < 0 && data.week.length ? data.week[Math.min(data.week.length, 10) - 1] : null);
      me = { rank: iw >= 0 ? iw + 1 : null, week: w ? w.week : 0, all: a ? a.all : 0, pembuka: [], perlu: above ? Math.max(1, above.week - (w ? w.week : 0) + (iw > 0 ? 1 : 0)) : (data.week.length ? null : 1) };
    }
    const strip = (r) => ({ rank: r.rank, n: r.n, week: r.week, all: r.all, pembuka: 0, me: !!(uid && r.uid === uid) });
    return { ok: true, enabled: true, kind: 'rider', syarat: NEED_R, wk: data.wk, week: data.week.slice(0, 10).map(strip), all: data.all.slice(0, 10).map(strip), total: data.total, pembukaN: 0, me };
  };
  ops.board = async (uid) => {
    if (!(await on())) return { ok: true, enabled: false };
    const now = Date.now(); let c = await val('raja/cache');
    if (!c || !c.at || now - c.at > TTL || WEEK(now) !== WEEK(c.at)) {
      let go = false; await db.ref('raja/lock').transaction((t) => { go = !(t && now - Number(t) < 60e3); return go ? now : undefined; });
      if (go || !c) { const data = await compute(now); c = { at: now, data: JSON.stringify(data) }; await db.ref('raja/cache').set(c); }
    }
    const data = JSON.parse(c.data);
    let me = null;
    if (uid) {
      const iw = data.week.findIndex((r) => r.uid === uid), ia = data.all.findIndex((r) => r.uid === uid);
      const w = iw >= 0 ? data.week[iw] : null, a = ia >= 0 ? data.all[ia] : null;
      const above = iw > 0 ? data.week[iw - 1] : (iw < 0 && data.week.length ? data.week[Math.min(data.week.length, 10) - 1] : null);
      const pb = Object.entries((await val('raja/pembuka')) || {}).filter(([, f]) => f && f.uid === uid).map(([pc, f]) => (f.town ? pc + ' ' + f.town : pc));
      me = { rank: iw >= 0 ? iw + 1 : null, week: w ? w.week : 0, all: a ? a.all : 0, pembuka: pb.slice(0, 10),
        perlu: above ? Math.max(1, above.week - (w ? w.week : 0) + (iw > 0 ? 1 : 0)) : (data.week.length ? null : 1) };
    }
    const strip = (r) => ({ rank: r.rank, n: r.n, week: r.week, all: r.all, pembuka: r.pembuka, me: !!(uid && r.uid === uid) });
    return { ok: true, enabled: true, wk: data.wk, week: data.week.slice(0, 10).map(strip), all: data.all.slice(0, 10).map(strip), total: data.total, pembukaN: data.pembukaN, me };
  };

  const api = {};
  api.rajaJemput = async (req) => {
    const d = req.data || {}, op = String(d.op || 'board');
    if (op === 'board') return ops.board(req.auth && req.auth.uid);
    if (op === 'boardRider') return ops.boardRider(req.auth && req.auth.uid);
    if (op === 'refreshRider') { const uid = requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); await db.ref('raja/rcache').remove(); return ops.boardRider(uid); }
    if (op === 'refresh') { const uid = requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); await db.ref('raja/cache').remove(); return ops.board(uid); }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, compute };
};
