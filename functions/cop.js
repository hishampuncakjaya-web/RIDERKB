/* MYRIDERKU — 🎫 Kad Cop Setia Digital (dibiayai Vendor). Suis: kadCop (lalai MATI). Kos sifar.
   - Vendor tetapkan: N cop (5–12), diskaun ganjaran (10–50%) & belanja minimum. Disimpan di copCfg/{v}.
   - 1 cop bagi setiap pesanan marketplace SELESAI (bukan batal/ditolak), belanja ≥ minimum, maksimum 1 cop sehari setiap kedai
     (elak pecah pesanan), bukan akaun Vendor sendiri. Idempoten setiap pesanan (copK/{c}/{v}/o/{orderId}).
   - Cop ke-N → baucar PERIBADI sekali guna (vvouch/{v}/{KOD} own=pelanggan, cop=true, 60 hari) melalui Baucar Kedai sedia ada:
     diskaun hanya pada harga Vendor; markup MYRIDERKU & tambang kekal; dipulangkan bila pesanan batal.
   - Tiada perubahan formula komisen, wallet, settlement atau aliran bayaran. Semua nod pelayan sahaja. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const UID = /^[A-Za-z0-9_-]{1,128}$/, OID = /^[A-Za-z0-9_-]{4,64}$/;
const DEAD = ['batal', 'ditolak'];
const GDAYS = 60;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const ymd = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat, push } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('kadCop'));
  const cfgOf = async (v) => { const c = await val('copCfg/' + v); return c && c.on ? { n: +c.n, pct: +c.pct, min: r2(c.min) } : null; };

  function kod() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = 'COP'; for (let i = 0; i < 7; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }

  /** Dipanggil selepas pesanan selesai (Rider 'complete' / Vendor 'complete'). Tidak pernah membaling ralat. */
  async function onDone(v, orderId) {
    try {
      if (!UID.test(String(v)) || !OID.test(String(orderId)) || !(await on())) return null;
      const [cfg, o] = await Promise.all([cfgOf(v), val('vorders/' + v + '/' + orderId)]);
      if (!cfg || !o || !o.customerUid || o.customerUid === v || DEAD.includes(o.status)) return null;
      if (!(o.status === 'selesai' || o.riderStatus === 'selesai')) return null;
      const spend = r2(o.total);
      if (spend < cfg.min) return null;
      const today = ymd(Date.now()), ref = db.ref('copK/' + o.customerUid + '/' + v);
      let got = null;
      const r = await tx(ref, (k) => {
        got = null; k = k || { n: 0, o: {} }; k.o = k.o || {};
        if (k.o[orderId]) return;                    // sudah dikira
        if (k.day === today) return;                  // had 1 cop sehari setiap kedai
        k.o[orderId] = Date.now(); k.day = today; k.n = (+k.n || 0) + 1; k.tot = (+k.tot || 0) + 1;
        if (k.n >= cfg.n) { k.n = 0; got = true; }
        return k;
      });
      if (!r.committed) return null;
      const sh = (await val('vshops/' + v)) || {}, nm = String(sh.name || 'kedai').slice(0, 30);
      if (got) {
        let c = kod(); for (let i = 0; i < 3 && (await val('vvouch/' + v + '/' + c)); i++) c = kod();
        const end = Date.now() + GDAYS * 864e5;
        await db.ref('vvouch/' + v + '/' + c).set({ pct: cfg.pct, min: cfg.min, qty: 1, end, on: true, at: Date.now(), own: o.customerUid, cop: true });
        await ref.child('g/' + c).set(end);
        if (push) push.toUser(o.customerUid, ['customer'], { title: '🎉 Kad Cop penuh di ' + nm + '!', body: 'Anda dapat baucar ' + cfg.pct + '% untuk pesanan seterusnya. Kod: ' + c + ' (sah ' + GDAYS + ' hari).', url: 'customer-shop.html?kedai=' + v, tag: 'cop_' + v }).catch(() => {});
        return { cop: 0, reward: c };
      }
      const n = r.snapshot.val().n;
      if (push) push.toUser(o.customerUid, ['customer'], { title: '🎫 +1 cop di ' + nm, body: n + '/' + cfg.n + ' cop. ' + (cfg.n - n) + ' lagi untuk diskaun ' + cfg.pct + '%.', url: 'customer-shop.html?kedai=' + v, tag: 'cop_' + v }).catch(() => {});
      return { cop: n };
    } catch (e) { console.error('cop onDone', v, orderId, e.message); return null; }
  }

  const ops = {};
  /** Vendor: lihat/simpan tetapan kad cop. */
  ops.vlihat = async (uid) => {
    const c = (await val('copCfg/' + uid)) || {};
    return { ok: true, enabled: await on(), cfg: { on: !!c.on, n: +c.n || 8, pct: +c.pct || 20, min: r2(c.min) || 0 } };
  };
  ops.vset = async (uid, d) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Kad Cop Setia belum diaktifkan oleh Pasukan MYRIDERKU.');
    const [vend, shop] = await Promise.all([val('vendors/' + uid), val('vshops/' + uid)]);
    if (!vend || vend.approved !== true || vend.suspended === true || !shop) throw new HttpsError('permission-denied', 'Akaun kedai belum diluluskan.');
    const n = Math.round(+d.n), pct = Math.round(+d.pct), min = r2(d.min);
    if (!(n >= 5 && n <= 12)) throw new HttpsError('invalid-argument', 'Bilangan cop mesti 5 hingga 12.');
    if (!(pct >= 10 && pct <= 50)) throw new HttpsError('invalid-argument', 'Diskaun ganjaran mesti 10% hingga 50%.');
    if (!(min >= 0 && min <= 200)) throw new HttpsError('invalid-argument', 'Belanja minimum mesti RM0 hingga RM200.');
    const x = { on: d.on !== false, n, pct, min, at: Date.now() };
    await db.ref('copCfg/' + uid).set(x);
    return { ok: true, cfg: x };
  };
  /** Awam/pelanggan: tawaran kad cop kedai + kemajuan saya. */
  ops.kedai = async (uid, d) => {
    const v = String(d.v || ''); if (!UID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    if (!(await on())) return { ok: true, enabled: false };
    const cfg = await cfgOf(v); if (!cfg) return { ok: true, enabled: true, cfg: null };
    const out = { ok: true, enabled: true, cfg };
    if (uid) {
      const k = (await val('copK/' + uid + '/' + v)) || {}, now = Date.now(), g = [];
      for (const [c, end] of Object.entries(k.g || {})) {
        if (+end <= now) continue;
        const use = await val('vcUse/' + v + '/' + c + '/by/' + uid);
        let used = false; if (use) { const st = await val('vorders/' + v + '/' + use + '/status'); used = st !== null && !DEAD.includes(st); }
        if (!used) g.push({ code: c, end: +end, pct: cfg.pct, min: cfg.min });
      }
      Object.assign(out, { n: +k.n || 0, ganjaran: g });
    }
    return out;
  };
  /** Pelanggan: semua kad cop saya. */
  ops.saya = async (uid) => {
    const all = (await val('copK/' + uid)) || {}, out = [];
    for (const v of Object.keys(all).slice(0, 50)) {
      const cfg = await cfgOf(v); if (!cfg) continue;
      const sh = (await val('vshops/' + v)) || {};
      out.push({ v, name: String(sh.name || 'Kedai').slice(0, 40), n: +all[v].n || 0, target: cfg.n, pct: cfg.pct, ganjaran: Object.entries(all[v].g || {}).filter(([, e]) => +e > Date.now()).length });
    }
    return { ok: true, enabled: await on(), items: out };
  };

  const api = {};
  api.kadCop = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'kedai') return ops.kedai(req.auth && req.auth.uid, d);
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d);
  };
  return { api, onDone, on };
};
