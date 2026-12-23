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
        if (o && o.customerUid === uid && o.status === 'selesai' && !o.refunded) { pts += Math.floor(+o.total || 0); n++; }
      } else {
        const o = await val('orders/' + id);
        if (o && o.customerUid === uid && o.status === 'selesai' && !o.refunded && !o.marketplace) { pts += Math.floor(+o.price || 0); n++; }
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
