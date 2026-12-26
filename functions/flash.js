/* MYRIDERKU — ⚡ Flash Sale Vendor.
   Prinsip:
   - Vendor sendiri menetapkan harga Flash (diskaun daripada harga Vendor biasa) untuk tempoh & kuantiti terhad.
   - Harga dikira semula di PELAYAN (marketplace.priceCart) — harga Flash hanya sah jika ciri 'flashSale' AKTIF,
     dalam tempoh, lebih rendah daripada harga biasa, dan kuota masih ada. Markup MYRIDERKU & formula komisen TIDAK berubah.
   - Kuota dikira di flashSold/{v}/{item}/{fsId} (pelayan sahaja; tiada akses klien). Pesanan batal/ditolak dipulangkan
     secara automatik (semak semula bila kuota nampak penuh) — kod terima/tolak Vendor tidak disentuh.
   - Pengikut kedai dimaklumkan (push) — maksimum sekali setiap 6 jam bagi setiap kedai.
   Simpanan: vmenu/{v}/{item}/fs = { id, p, start, end, qty } · flashIdx/{v}_{item} (senarai awam, pelayan sahaja). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const UIDRE = /^[A-Za-z0-9_-]{1,128}$/, ITEM = /^[A-Za-z0-9_-]{1,40}$/;
const HOURS = [1, 2, 3, 6, 12, 24, 48];
const MAX_ACTIVE = 5;
const DEAD = ['batal', 'ditolak'];

/** Harga Flash yang sah untuk item ini sekarang (atau null). Dipanggil oleh priceCart. */
function activeFs(m, now) {
  const f = m && m.fs;
  if (!f || typeof f !== 'object') return null;
  const p = r2(f.p), base = r2(m.p), qty = Math.round(+f.qty), start = +f.start || 0, end = +f.end || 0;
  if (!(p > 0 && base > 0 && p < base)) return null;
  if (!(qty >= 1 && qty <= 500)) return null;
  if (!(end > now && start <= now + 60000 && end - start <= 48 * 3600e3 + 60000)) return null;
  if (!/^[A-Za-z0-9_-]{4,40}$/.test(String(f.id || ''))) return null;
  return { id: String(f.id), p, qty, end };
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('flashSale'));

  /** Tempah kuota untuk satu pesanan. Pulangkan true jika berjaya. */
  async function reserve(v, item, fs, orderId, q) {
    const ref = db.ref('flashSold/' + v + '/' + item + '/' + fs.id);
    const attempt = () => tx(ref, (c) => {
      c = c || { n: 0, o: {} }; c.o = c.o || {};
      if (c.o[orderId]) return c;                      // cuba semula pesanan sama — tiada kiraan berganda
      if ((+c.n || 0) + q > fs.qty) return;            // penuh
      c.o[orderId] = q; c.n = (+c.n || 0) + q; return c;
    });
    let r = await attempt();
    if (r.committed) return true;
    // Kuota nampak penuh: pulangkan pesanan yang sudah batal/ditolak, kemudian cuba sekali lagi.
    const cur = (await ref.once('value')).val() || {};
    const ids = Object.keys(cur.o || {});
    const st = await Promise.all(ids.map((id) => val('vorders/' + v + '/' + id + '/status')));
    const dead = ids.filter((id, i) => st[i] === null || DEAD.includes(st[i]));
    if (dead.length) {
      await tx(ref, (c) => { if (!c) return c; c.o = c.o || {}; dead.forEach((id) => { if (c.o[id]) { c.n = Math.max(0, (+c.n || 0) - (+c.o[id] || 0)); delete c.o[id]; } }); return c; });
      r = await attempt();
    }
    return r.committed;
  }
  async function release(v, item, fsId, orderId) {
    await tx(db.ref('flashSold/' + v + '/' + item + '/' + fsId), (c) => {
      if (!c || !c.o || !c.o[orderId]) return c;
      c.n = Math.max(0, (+c.n || 0) - (+c.o[orderId] || 0)); delete c.o[orderId]; return c;
    }).catch((e) => console.error('flash release', e.message));
  }
  /** Dipanggil oleh createMarketplaceOrder selepas priceCart: tempah semua item Flash; jika gagal, pulangkan & tolak. */
  async function reserveOrder(v, orderId, items) {
    const fsItems = Object.values(items || {}).filter((x) => x.fs);
    const done = [];
    for (const x of fsItems) {
      const ok = await reserve(v, x.id, { id: x.fs, qty: x.fsQty }, orderId, x.q);
      if (!ok) {
        await Promise.all(done.map((d) => release(v, d.id, d.fs, orderId)));
        await endIfSoldOut(v, x.id, x.fs, x.fsQty);   // habis → produk kembali ke harga biasa
        throw new HttpsError('failed-precondition', 'Stok Flash Sale "' + x.n + '" sudah habis. Sila semak semula troli.');
      }
      done.push(x);
    }
    await Promise.all(done.map((x) => endIfSoldOut(v, x.id, x.fs, x.fsQty)));
    return done.length;
  }
  async function releaseOrder(v, orderId, items) {
    await Promise.all(Object.values(items || {}).filter((x) => x.fs).map((x) => release(v, x.id, x.fs, orderId)));
  }
  async function endIfSoldOut(v, item, fsId, qty) {
    if ((await soldOf(v, item, fsId)) < qty) return false;
    const cur = await val('vmenu/' + v + '/' + item + '/fs/id');
    if (cur === fsId) { await db.ref('vmenu/' + v + '/' + item + '/fs').remove(); await db.ref('flashIdx/' + v + '_' + item).remove(); }
    return true;
  }
  const soldOf = async (v, item, fsId) => Number(await val('flashSold/' + v + '/' + item + '/' + fsId + '/n')) || 0;

  const ops = {};
  /** Vendor: mula Flash Sale untuk satu produk. */
  ops.set = async (uid, d) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Flash Sale belum diaktifkan oleh Pasukan MYRIDERKU.');
    const item = String(d.item || '');
    if (!ITEM.test(item)) throw new HttpsError('invalid-argument', 'Produk tidak sah.');
    const [vend, shop, menu] = await Promise.all([val('vendors/' + uid), val('vshops/' + uid), val('vmenu/' + uid)]);
    if (!vend || vend.approved === false || vend.suspended === true || !shop) throw new HttpsError('permission-denied', 'Akaun kedai belum diluluskan.');
    const m = (menu || {})[item];
    if (!m || m.on === false) throw new HttpsError('failed-precondition', 'Produk tidak tersedia.');
    const base = r2(m.p), p = r2(d.price), hours = Math.round(+d.hours), qty = Math.round(+d.qty);
    if (!(base > 0)) throw new HttpsError('failed-precondition', 'Harga biasa produk tidak sah.');
    if (!(p > 0 && p <= r2(base * 0.95))) throw new HttpsError('invalid-argument', 'Harga Flash mesti sekurang-kurangnya 5% lebih rendah daripada harga biasa (RM' + base.toFixed(2) + ').');
    if (!HOURS.includes(hours)) throw new HttpsError('invalid-argument', 'Tempoh tidak sah.');
    if (!(qty >= 1 && qty <= 500)) throw new HttpsError('invalid-argument', 'Kuantiti mesti 1 hingga 500.');
    if (m.st > 0 && qty > m.st) throw new HttpsError('invalid-argument', 'Kuantiti melebihi stok semasa (' + m.st + ').');
    const now = Date.now();
    const active = Object.entries(menu || {}).filter(([k, x]) => k !== item && activeFs(x, now)).length;
    if (active >= MAX_ACTIVE) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX_ACTIVE + ' Flash Sale aktif serentak bagi setiap kedai.');
    const fs = { id: 'f' + now.toString(36), p, start: now, end: now + hours * 3600e3, qty };
    await db.ref('vmenu/' + uid + '/' + item + '/fs').set(fs);
    await db.ref('flashIdx/' + uid + '_' + item).set({ v: uid, item, id: fs.id, p, base, n: String(m.n || '').slice(0, 60), shop: String(shop.name || '').slice(0, 60), end: fs.end, qty, at: now });
    let notified = 0;
    if (push && push.toUser) {
      const lock = await tx(db.ref('flashPush/' + uid), (last) => (last && now - Number(last) < 6 * 3600e3) ? undefined : now);
      if (lock.committed) {
        const fol = Object.keys((await val('social/followers/' + uid)) || {}).slice(0, 2000);
        const pct = Math.round((1 - p / base) * 100);
        const msg = { title: '⚡ Flash Sale di ' + String(shop.name || 'kedai').slice(0, 40), body: String(m.n || 'Produk').slice(0, 50) + ' kini RM' + p.toFixed(2) + ' (-' + pct + '%) · ' + qty + ' unit sahaja, ' + hours + ' jam.', url: 'customer-shop.html?kedai=' + encodeURIComponent(uid), tag: 'flash-' + uid };
        await Promise.all(fol.map((f) => push.toUser(f, ['customer'], msg).catch(() => null)));
        notified = fol.length;
        if (deps.selesa) { const skip = {}; fol.forEach((f) => { skip[f] = 1; }); notified += await deps.selesa.flashFav(uid, item, Object.assign({}, msg, { title: '❤️ Menu kegemaran anda: Flash Sale!' }), skip).catch(() => 0); }
      }
    }
    return { ok: true, fs, notified };
  };
  /** Vendor: hentikan Flash Sale. */
  ops.stop = async (uid, d) => {
    const item = String(d.item || '');
    if (!ITEM.test(item)) throw new HttpsError('invalid-argument', 'Produk tidak sah.');
    await db.ref('vmenu/' + uid + '/' + item + '/fs').remove();
    await db.ref('flashIdx/' + uid + '_' + item).remove();
    return { ok: true };
  };
  /** Vendor: status Flash setiap produk (terjual / baki). */
  ops.mine = async (uid) => {
    const menu = (await val('vmenu/' + uid)) || {}, now = Date.now(), out = {};
    for (const [k, m] of Object.entries(menu)) { const f = activeFs(m, now); if (f) { const s = await soldOf(uid, k, f.id); out[k] = { p: f.p, end: f.end, qty: f.qty, sold: s, left: Math.max(0, f.qty - s) }; } }
    return { ok: true, enabled: await on(), items: out };
  };
  /** Awam: Flash Sale aktif di semua kedai (atau satu kedai) dengan baki sebenar. */
  ops.list = async (_uid, d) => {
    if (!(await on())) return { ok: true, enabled: false, items: [] };
    const only = d.v && UIDRE.test(String(d.v)) ? String(d.v) : null;
    const idx = (await val('flashIdx')) || {}, now = Date.now(), out = [];
    for (const [key, x] of Object.entries(idx)) {
      if (!x || (only && x.v !== only)) continue;
      if (!(+x.end > now)) { db.ref('flashIdx/' + key).remove().catch(() => {}); continue; }
      const [m, shop, vend] = await Promise.all([val('vmenu/' + x.v + '/' + x.item), val('vshops/' + x.v + '/open'), val('vendors/' + x.v + '/suspended')]);
      const f = activeFs(m, now);
      if (!f || f.id !== x.id || m.on === false || m.st === 0 || shop === false || vend === true) continue;
      const left = Math.max(0, f.qty - await soldOf(x.v, x.item, f.id));
      const im = Array.isArray(m.img) ? m.img[0] : (m.img && typeof m.img === 'object' ? Object.values(m.img)[0] : m.img);
      out.push({ v: x.v, item: x.item, n: String(m.n || x.n || '').slice(0, 60), shop: x.shop, p: f.p, base: r2(m.p), end: f.end, qty: f.qty, left, img: /^https:\/\//.test(String(im || '')) ? String(im).slice(0, 400) : null });
      if (out.length >= 60) break;
    }
    out.sort((a, b) => (b.left > 0) - (a.left > 0) || a.end - b.end);
    return { ok: true, enabled: true, items: out.slice(0, 30), now };
  };

  const api = {};
  api.flash = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'list') return ops.list(null, d);
    if (op === 'a_peserta') {   // ⚡ Admin: jualan Flash, pembeli & profil pembeli — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n), ID = /^[A-Za-z0-9_-]{1,128}$/;
      const SOLD = (await val('flashSold')) || {}, want = String(d.uid || ''), sv = String(d.v || ''), si = String(d.item || ''), sf = String(d.fs || '');
      if ((want && !ID.test(want)) || (sv && !ID.test(sv)) || (si && !ID.test(si)) || (sf && !ID.test(sf))) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const shopC = {}, menuC = {}, shopN = async (v) => (shopC[v] = shopC[v] || val('vshops/' + v + '/name').then((x) => T(x, 60) || '-'));
      const itemN = async (v, it) => (menuC[v + '/' + it] = menuC[v + '/' + it] || val('vmenu/' + v + '/' + it + '/n').then((x) => T(x, 60) || it));
      const who = async (u) => { const [c, r, vv] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = vv || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      const rows = [];   // satu baris setiap pesanan Flash
      for (const [v, its] of Object.entries(SOLD)) { if (sv && v !== sv) continue;
        for (const [it, fss] of Object.entries(its || {})) { if (si && it !== si) continue;
          for (const [f, c] of Object.entries(fss || {})) { if (sf && f !== sf) continue; for (const [oid, q] of Object.entries((c && c.o) || {})) rows.push({ v, it, f, oid, q: +q || 0 }); } } }
      await Promise.all(rows.map(async (x) => { const o = await val('vorders/' + x.v + '/' + x.oid); x.uid = o && o.customerUid || null; x.status = o ? T(o.status, 30) : 'tiada'; x.total = o ? r2(o.total) : 0; x.at = o ? +o.createdAt || 0 : 0;
        x.hidup = !!o && !DEAD.includes(o.status); }));
      const live = (L) => L.filter((x) => x.hidup);
      if (want) {
        const L = rows.filter((x) => x.uid === want).sort((a, b) => b.at - a.at).slice(0, 50);
        await Promise.all(L.map(async (x) => { x.kedai = await shopN(x.v); x.nama = await itemN(x.v, x.it); }));
        const H = live(L);
        return { ok: true, uid: want, who: await who(want), stat: { pesanan: H.length, unit: H.reduce((a, x) => a + x.q, 0), rm: r2(H.reduce((a, x) => a + x.total, 0)), batal: L.length - H.length, kedai: new Set(H.map((x) => x.v)).size },
          list: L.map(({ v, kedai, nama, oid, q, status, total, at }) => ({ v, kedai, nama, oid, q, status, total, at })) };
      }
      if (sv && si && sf) {
        const L = rows.filter((x) => x.uid).sort((a, b) => a.at - b.at);
        const g = {}; L.forEach((x) => { const a = g[x.uid] = g[x.uid] || { uid: x.uid, pesanan: 0, unit: 0, rm: 0, batal: 0, last: 0 }; if (x.hidup) { a.pesanan++; a.unit += x.q; a.rm = r2(a.rm + x.total); } else a.batal++; a.last = Math.max(a.last, x.at); });
        const list = Object.values(g).sort((a, b) => b.unit - a.unit || b.last - a.last);
        await Promise.all(list.map(async (a) => Object.assign(a, await who(a.uid))));
        return { ok: true, kedai: await shopN(sv), nama: await itemN(sv, si), list };
      }
      const g = {}; rows.forEach((x) => { const k = x.v + '|' + x.it + '|' + x.f, a = g[k] = g[k] || { v: x.v, item: x.it, fs: x.f, pesanan: 0, unit: 0, pembeli: new Set(), last: 0 }; if (x.hidup) { a.pesanan++; a.unit += x.q; if (x.uid) a.pembeli.add(x.uid); } a.last = Math.max(a.last, x.at); });
      const list = Object.values(g).sort((a, b) => b.last - a.last).slice(0, 150);
      await Promise.all(list.map(async (a) => { a.pembeli = a.pembeli.size; a.kedai = await shopN(a.v); a.nama = await itemN(a.v, a.item); const fs = await val('vmenu/' + a.v + '/' + a.item + '/fs'); a.aktif = !!(fs && fs.id === a.fs && Date.now() < +fs.end); if (a.aktif) Object.assign(a, { p: r2(fs.p), qty: +fs.qty, end: +fs.end }); }));
      return { ok: true, list };
    }
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d);
  };
  return { api, on, reserveOrder, releaseOrder };
};
module.exports.activeFs = activeFs;
