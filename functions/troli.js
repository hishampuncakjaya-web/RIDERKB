/* MYRIDERKU — 🛒 Troli Tertinggal.
   - Halaman Kedai menyimpan troli pelanggan berakaun (bukan tetamu) di carts/{uid} (pelayan sahaja; ID item & kuantiti sahaja).
   - Kerja berjadual (cartRemind) menghantar SATU push "Troli anda masih menunggu" bagi troli berusia 30 minit – 24 jam
     yang belum dipesan; maksimum sekali sehari setiap pelanggan. Troli dipadam sebaik pesanan dibuat.
   - Tiada harga disimpan: harga sentiasa dikira semula semasa checkout. Suis: troliTertinggal (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const UIDRE = /^[A-Za-z0-9_-]{1,128}$/, ITEM = /^[A-Za-z0-9_-]{1,40}$/;
const MIN_AGE = 30 * 60e3, MAX_AGE = 24 * 3600e3, GAP = 24 * 3600e3;

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('troliTertinggal'));
  const real = (req) => { const t = req.auth && req.auth.token || {}; return !(t.firebase && t.firebase.sign_in_provider === 'anonymous'); };

  async function clear(uid, v) {
    const c = await val('carts/' + uid);
    if (c && (!v || c.v === v)) await db.ref('carts/' + uid).remove();
  }

  const ops = {};
  ops.save = async (uid, d, req) => {
    if (!real(req) || !(await on())) return { ok: true, saved: false };
    const v = String(d.v || ''); if (!UIDRE.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const items = {}; let n = 0;
    for (const [k, q] of Object.entries(d.items || {})) {
      const qq = Math.round(+q);
      if (ITEM.test(k) && qq >= 1 && qq <= 50 && n < 40) { items[k] = qq; n++; }
    }
    if (!n) { await clear(uid, v); return { ok: true, saved: false }; }
    const shop = await val('vshops/' + v + '/name');
    if (!shop) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
    const prev = await val('carts/' + uid);
    await db.ref('carts/' + uid).set({ v, n: String(shop).slice(0, 60), items, at: Date.now(), pushed: prev && prev.v === v ? !!prev.pushed : false });
    return { ok: true, saved: true };
  };
  ops.get = async (uid) => ({ ok: true, cart: await val('carts/' + uid) });
  ops.clear = async (uid, d) => { await clear(uid, d.v && UIDRE.test(String(d.v)) ? String(d.v) : null); return { ok: true }; };

  /** Kerja berjadual: peringatan sekali sahaja. */
  async function remind(now) {
    now = now || Date.now();
    if (!(await on())) return { sent: 0, off: true };
    const all = (await val('carts')) || {};
    let sent = 0, stale = 0;
    for (const [uid, c] of Object.entries(all)) {
      if (!c || !c.at) continue;
      const age = now - c.at;
      if (age > 3 * MAX_AGE) { await db.ref('carts/' + uid).remove(); stale++; continue; }
      if (c.pushed || age < MIN_AGE || age > MAX_AGE) continue;
      const shop = await val('vshops/' + c.v);
      if (!shop || shop.open === false || shop.suspended === true) continue;
      const gate = await tx(db.ref('cartPush/' + uid), (last) => (last && now - Number(last) < GAP) ? undefined : now);
      if (!gate.committed) { await db.ref('carts/' + uid + '/pushed').set(true); continue; }
      const qty = Object.values(c.items || {}).reduce((a, q) => a + (+q || 0), 0);
      if (push && push.toUser) await push.toUser(uid, ['customer'], { who: shop.img || null, title: '🛒 Troli anda masih menunggu', body: qty + ' item dari ' + String(c.n || 'kedai').slice(0, 40) + ' belum dipesan. Sambung sekarang sebelum stok habis.', url: 'customer-shop.html?kedai=' + encodeURIComponent(c.v) + '&troli=1', tag: 'troli-' + uid }).catch(() => null);
      await db.ref('carts/' + uid + '/pushed').set(true);
      sent++;
      if (sent >= 500) break;
    }
    return { sent, stale };
  }

  const api = {};
  api.troli = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d, req);
  };
  return { api, on, clear, remind };
};
