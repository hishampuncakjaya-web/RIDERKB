/* MYRIDERKU — 🎁 Ganjaran & VIP (Fasa 1). Suis: ganjaranVip (lalai MATI).
   - Mata = RM dibelanjakan pada pesanan SELESAI dalam 365 hari (pesanan Rider: tambang; pesanan kedai: jumlah). Batal/ditolak/refund tidak dikira.
     Dikira terus daripada rekod pesanan sebenar (custOrders → orders / vorders) — tiada mata palsu, tiada mata manual.
   - Tahap: Gangsa · Perak · Emas · Platinum (ambang boleh dilaras Admin: settings/vip).
   - Faedah Fasa 1 (TIADA perubahan harga, komisen, wallet, settlement atau aliran bayaran):
       • Baucar VIP Kedai: Vendor boleh hadkan baucar sedia ada kepada tahap tertentu (diskaun dibiayai Vendor; markup MYRIDERKU kekal).
       • Lencana tahap dipapar kepada kedai pada pesanan (kedai boleh utamakan pelanggan setia).
       • Sokongan keutamaan: mesej sokongan pelanggan Emas/Platinum ditanda untuk Admin.
   - Diskaun dibiayai MYRIDERKU = Fasa 2 (perlu kelulusan Pengasas: mengecilkan asas bahagian Pembimbing marketplace).
   Cache: vip/{uid} {pts,n,tier,at} (pelayan sahaja), dikira semula paling kerap setiap 10 minit. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const DEF = { perak: 200, emas: 600, platinum: 1500 };
const TIERS = [['gangsa', 'Gangsa', '🥉'], ['perak', 'Perak', '🥈'], ['emas', 'Emas', '🥇'], ['platinum', 'Platinum', '💎']];
const RANK = { gangsa: 0, perak: 1, emas: 2, platinum: 3 };
const YEAR = 365 * 864e5, TTL = 10 * 60e3, MAXN = 400;
const PERKS = {
  gangsa: ['Kumpul mata setiap pesanan selesai'],
  perak: ['Baucar VIP kedai untuk ahli Perak ke atas', 'Lencana 🥈 dilihat kedai'],
  emas: ['Baucar VIP Emas', 'Lencana 🥇 dilihat kedai', 'Sokongan keutamaan'],
  platinum: ['Semua baucar VIP', 'Lencana 💎 dilihat kedai', 'Sokongan keutamaan'],
};

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat } = deps || {};
  const on = () => feat.isOn('ganjaranVip');
  const val = async (p) => (await db.ref(p).once('value')).val();
  const cfg = async () => Object.assign({}, DEF, (await val('settings/vip')) || {});
  const tierFor = (pts, c) => (pts >= c.platinum ? 'platinum' : pts >= c.emas ? 'emas' : pts >= c.perak ? 'perak' : 'gangsa');

  async function compute(uid) {
    const idx = (await val('custOrders/' + uid)) || {}, since = Date.now() - YEAR;
    const ids = Object.entries(idx).filter(([, x]) => x && +x.at >= since).sort((a, b) => b[1].at - a[1].at).slice(0, MAXN);
    let pts = 0, n = 0;
    await Promise.all(ids.map(async ([id, x]) => {
      if (x.k === 'm') {
        const v = x.v || (await val('mkIndex/' + id + '/vendorUid')); if (!v) return;
        const o = await val('vorders/' + v + '/' + id);
        if (o && o.customerUid === uid && o.status === 'selesai' && !o.refunded && (await val('orders/' + id + '/riderUid')) !== uid) { pts += Math.floor(+o.total || 0); n++; }
      } else {
        const o = await val('orders/' + id);
        if (o && o.customerUid === uid && o.status === 'selesai' && !o.refunded && !o.marketplace && o.riderUid !== uid) { pts += Math.floor(+o.price || 0); n++; }
      }
    }));
    return { pts, n };
  }
  /** Tahap pelanggan (dengan cache). Tidak pernah membaling ralat — pulang 'gangsa' bila gagal. */
  async function status(uid, fresh) {
    try {
      const c = await cfg(), cur = await val('vip/' + uid);
      if (!fresh && cur && Date.now() - cur.at < TTL) return Object.assign({}, cur, { tier: tierFor(cur.pts, c) });
      const r = await compute(uid), out = { pts: r.pts, n: r.n, tier: tierFor(r.pts, c), at: Date.now() };
      await db.ref('vip/' + uid).set(out);
      return out;
    } catch (e) { return { pts: 0, n: 0, tier: 'gangsa', at: 0 }; }
  }
  const tierOf = async (uid) => ((await on()) ? (await status(uid)).tier : null);
  const meets = (tier, min) => RANK[tier || 'gangsa'] >= RANK[min || 'gangsa'];

  const api = {};
  api.vip = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'info') { const c = await cfg(); return { ok: true, on: await on(), tiers: TIERS.map(([k, n, e]) => ({ k, n, e, min: k === 'gangsa' ? 0 : c[k], perks: PERKS[k] })) }; }
    const uid = requireAuth(req);
    if (op === 'saya') {
      if (!(await on())) return { ok: true, on: false };
      const c = await cfg(), st = await status(uid, d.fresh === true), i = RANK[st.tier];
      const next = TIERS[i + 1] ? { k: TIERS[i + 1][0], n: TIERS[i + 1][1], e: TIERS[i + 1][2], min: c[TIERS[i + 1][0]], baki: Math.max(0, c[TIERS[i + 1][0]] - st.pts) } : null;
      return { ok: true, on: true, pts: st.pts, n: st.n, tier: st.tier, tierN: TIERS[i][1], e: TIERS[i][2], perks: PERKS[st.tier], next,
        tiers: TIERS.map(([k, n, e]) => ({ k, n, e, min: k === 'gangsa' ? 0 : c[k] })) };
    }
    if (op === 'a_ahli') {   // 👑 Admin: senarai & profil ahli VIP — BACA SAHAJA (dikira daripada pesanan sebenar; tiada tulisan, cache tidak diubah)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n), c = await cfg(), want = String(d.uid || '');
      const who = async (u) => { const [a, r, v] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = a || {}, R = r || {}, V0 = v || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      const tn = (k) => { const t = TIERS[RANK[k]]; return { tier: k, tierN: t[1], e: t[2] }; };
      if (!want) {   // senarai daripada cache vip/{uid} (dikemas kini setiap kali pelanggan membuka halaman VIP / membuat pesanan)
        const all = (await val('vip')) || {}, list = Object.entries(all).filter(([u, x]) => /^[A-Za-z0-9_-]{1,128}$/.test(u) && x && +x.pts > 0)
          .map(([u, x]) => Object.assign({ uid: u, pts: +x.pts || 0, n: +x.n || 0, at: +x.at || 0 }, tn(tierFor(+x.pts || 0, c))))
          .filter((x) => d.semua === true || x.tier !== 'gangsa').sort((a, b) => b.pts - a.pts).slice(0, 200);
        await Promise.all(list.map(async (x) => Object.assign(x, await who(x.uid))));
        const kira = {}; TIERS.forEach(([k]) => { kira[k] = 0; }); Object.values(all).forEach((x) => { if (x) kira[tierFor(+x.pts || 0, c)]++; });
        return { ok: true, on: await on(), ambang: { perak: c.perak, emas: c.emas, platinum: c.platinum }, kira, list };
      }
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const idx = (await val('custOrders/' + want)) || {}, since = Date.now() - YEAR, rows = [];
      const ids = Object.entries(idx).filter(([, x]) => x && +x.at >= since).sort((a, b) => b[1].at - a[1].at).slice(0, MAXN);
      await Promise.all(ids.map(async ([id, x]) => {   // peraturan sama seperti compute(): hanya pesanan SELESAI, bukan refund
        if (x.k === 'm') { const v = x.v || (await val('mkIndex/' + id + '/vendorUid')); if (!v) return; const o = await val('vorders/' + v + '/' + id);
          if (o && o.customerUid === want) rows.push({ id, jenis: 'Kedai', kedai: T(o.shopName || o.vendorName, 60) || null, v, rm: +o.total || 0, status: T(o.status, 30), kira: o.status === 'selesai' && !o.refunded, at: +o.createdAt || +x.at || 0 }); }
        else { const o = await val('orders/' + id);
          if (o && o.customerUid === want && !o.marketplace) rows.push({ id, jenis: 'Rider', kedai: null, rm: +o.price || 0, status: T(o.status, 30), kira: o.status === 'selesai' && !o.refunded, at: +o.createdAt || +x.at || 0 }); }
      }));
      await Promise.all(rows.filter((x) => x.v && !x.kedai).map(async (x) => { x.kedai = T(await val('vshops/' + x.v + '/name'), 60) || '-'; }));
      rows.sort((a, b) => b.at - a.at);
      const K = rows.filter((x) => x.kira), pts = K.reduce((a, x) => a + Math.floor(x.rm), 0), tier = tierFor(pts, c), i = RANK[tier], cache = await val('vip/' + want);
      const next = TIERS[i + 1] ? { k: TIERS[i + 1][0], n: TIERS[i + 1][1], e: TIERS[i + 1][2], min: c[TIERS[i + 1][0]], baki: Math.max(0, c[TIERS[i + 1][0]] - pts) } : null;
      return { ok: true, uid: want, who: await who(want), pts, n: K.length, ...tn(tier), next, cache: cache ? { pts: +cache.pts || 0, at: +cache.at || 0 } : null,
        batal: rows.filter((x) => !x.kira && /batal|ditolak|refund/i.test(x.status)).length, perks: PERKS[tier], list: rows.slice(0, 30).map(({ id, jenis, kedai, rm, status, kira, at }) => ({ id, jenis, kedai, rm: Math.round(rm * 100) / 100, status, kira, at })) };
    }
    if (op === 'a_set') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const p = Math.round(+d.perak), e = Math.round(+d.emas), pl = Math.round(+d.platinum);
      if (!(p >= 50 && e > p && pl > e && pl <= 100000)) throw new HttpsError('invalid-argument', 'Ambang mesti menaik: Perak < Emas < Platinum.');
      await db.ref('settings/vip').set({ perak: p, emas: e, platinum: pl, by: req.auth.uid, at: Date.now() });
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, status, tierOf, meets, on, TIERS, RANK };
};
module.exports.RANK = RANK;
