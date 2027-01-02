/* MYRIDERKU — 👥 Beli Beramai-ramai (suis beliBeramai, lalai MATI). Kos sifar.
   - Vendor buka tawaran pada satu item: harga beramai (diskaun 5–50% daripada harga Vendor), sasaran peserta (3–100),
     tempoh (6–72 jam), had kuantiti seorang (1–5). Satu tawaran aktif setiap item.
   - Pelanggan (akaun sebenar, bukan Vendor itu) tekan "Sertai" — PERCUMA, tiada bayaran. Kongsi pautan untuk capai sasaran.
   - Sasaran tercapai → harga beramai DIBUKA untuk semua peserta sehingga 24 jam selepas tawaran tamat (peserta baharu sebelum
     tamat turut layak). Tidak tercapai → tawaran tamat, tiada sesiapa terjejas.
   - Harga: diskaun ditanggung Vendor sahaja; markup MYRIDERKU dikira atas harga ASAL (seperti Baucar Kedai) → MYRIDERKU tidak rugi.
     Tidak digabung dengan Flash Sale / Baucar. Satu pesanan seorang setiap tawaran; dipulangkan jika pesanan batal/ditolak.
   - Aliran bayaran, komisen, wallet, escrow & dispatch TIDAK berubah.
   Data: beramai/{id}, bbV/{v}/{id}, bbUse/{id}/{uid} = orderId (pelayan sahaja). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const H = 3600e3, TEBUS_MS = 24 * H, ID = /^b[a-z0-9]{6,20}$/, ITEM = /^[A-Za-z0-9_-]{1,40}$/, UIDRE = /^[A-Za-z0-9_-]{1,128}$/;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, now = () => (deps.now ? deps.now() : Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('beliBeramai');
  const bad = (m) => { throw new HttpsError('invalid-argument', m); };
  const pre = (m) => { throw new HttpsError('failed-precondition', m); };
  const tebusEnd = (b) => b.end + TEBUS_MS;
  const state = (b, t) => (b.batal ? 'batal' : b.capaiAt ? (t < tebusEnd(b) ? 'capai' : 'tamat') : t < b.end ? 'buka' : 'gagal');
  const pub = (id, b, uid, t) => {
    const n = Object.keys(b.ahli || {}).length;
    return { id, v: b.v, kedai: b.kedai, item: b.item, nama: b.nama, img: b.img || null, harga: b.base, hargaB: b.dp, jimat: r2(b.base - b.dp),
      sasaran: b.target, peserta: n, baki: Math.max(0, b.target - n), end: b.end, tebusEnd: tebusEnd(b), maxQ: b.maxQ, status: state(b, t),
      saya: uid ? { sertai: !!(b.ahli || {})[uid] } : null };
  };

  const api = {};
  api.beramai = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), t = now();
    if (op === 'on') return { on: await on() };
    if (op === 'a_peserta') {   // 👥 Admin: tawaran, peserta & profil peserta Beli Beramai — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
      const who = async (u) => { const [c, r, v] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = v || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      const ordSt = async (v, oid) => { if (!oid) return null; const o = await val('vorders/' + v + '/' + oid); return o ? { id: oid, status: T(o.status, 30), total: r2(o.total) } : { id: oid, status: 'tiada', total: 0 }; };
      const all = (await db.ref('beramai').orderByChild('at').limitToLast(200).once('value')).val() || {};
      const id = String(d.id || ''), u = String(d.uid || '');
      if (id) {
        if (!ID.test(id)) bad('Tawaran tidak sah.'); const b = all[id] || (await val('beramai/' + id)); if (!b) throw new HttpsError('not-found', 'Tawaran tidak ditemui.');
        const use = (await val('bbUse/' + id)) || {};
        const list = await Promise.all(Object.entries(b.ahli || {}).filter(([pu]) => UIDRE.test(pu)).map(async ([pu, at]) => Object.assign({ uid: pu, at: +at || 0, pesanan: await ordSt(b.v, use[pu]) }, await who(pu))));
        list.sort((a, c) => a.at - c.at);
        return { ok: true, tawaran: pub(id, b, null, t), list };
      }
      if (u) {
        if (!UIDRE.test(u)) bad('ID tidak sah.');
        const ikut = [];
        for (const [bid, b] of Object.entries(all)) if (b && (b.ahli || {})[u]) { const x = pub(bid, b, null, t); ikut.push({ id: bid, kedai: x.kedai, nama: x.nama, status: x.status, hargaB: x.hargaB, harga: x.harga, peserta: x.peserta, sasaran: x.sasaran, at: +b.ahli[u] || 0, pesanan: await ordSt(b.v, await val('bbUse/' + bid + '/' + u)) }); }
        ikut.sort((a, c) => c.at - a.at);
        const guna = ikut.filter((x) => x.pesanan && x.pesanan.status !== 'tiada');
        return { ok: true, uid: u, who: await who(u), ikut, stat: { n: ikut.length, capai: ikut.filter((x) => x.status === 'capai' || x.status === 'tamat').length, guna: guna.length, rm: r2(guna.reduce((a, x) => a + (+x.pesanan.total || 0), 0)), kedai: new Set(ikut.map((x) => x.kedai)).size } };
      }
      const list = Object.entries(all).map(([bid, b]) => pub(bid, b, null, t)).sort((a, c) => c.end - a.end);
      await Promise.all(list.map(async (x) => { x.guna = Object.keys((await val('bbUse/' + x.id)) || {}).length; delete x.saya; }));
      return { ok: true, list };
    }
    if (!(await on())) pre('Beli Beramai-ramai belum dibuka.');
    const uid = req.auth && req.auth.uid ? req.auth.uid : null;
    if (op === 'lihat') {
      const id = String(d.id || ''); if (!ID.test(id)) bad('Tawaran tidak sah.');
      const b = await val('beramai/' + id); if (!b) throw new HttpsError('not-found', 'Tawaran tidak ditemui.');
      const x = pub(id, b, uid, t); if (uid && x.saya.sertai) x.saya.guna = !!(await val('bbUse/' + id + '/' + uid)); return x;
    }
    if (op === 'kedai') {   // tawaran aktif sesebuah kedai (paparan di kedai)
      const v = String(d.v || ''); if (!UIDRE.test(v)) bad('Kedai tidak sah.');
      const ids = Object.keys((await val('bbV/' + v)) || {}).slice(-20), out = [];
      for (const id of ids) { const b = await val('beramai/' + id); if (b) { const x = pub(id, b, uid, t); if (x.status === 'buka' || x.status === 'capai') out.push(x); } }
      return { list: out };
    }
    requireAuth(req);
    const prov = (req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider) || '';
    if (op === 'sertai') {
      if (prov === 'anonymous') pre('Daftar atau log masuk untuk menyertai.');
      const id = String(d.id || ''); if (!ID.test(id)) bad('Tawaran tidak sah.');
      const b0 = await val('beramai/' + id); if (!b0) throw new HttpsError('not-found', 'Tawaran tidak ditemui.');
      if (b0.v === uid) pre('Kedai tidak boleh menyertai tawaran sendiri.');
      if (t >= b0.end || b0.batal) pre('Tawaran ini sudah tamat.');
      let capai = false;
      await tx(db.ref('beramai/' + id), (b) => {
        if (b === null) return null; capai = false;
        if (t >= b.end || b.batal) return;
        b.ahli = b.ahli || {}; if (b.ahli[uid]) return b;
        b.ahli[uid] = t;
        if (!b.capaiAt && Object.keys(b.ahli).length >= b.target) { b.capaiAt = t; capai = true; }
        return b;
      });
      const b = await val('beramai/' + id);
      if (capai && push) {
        const uids = Object.keys(b.ahli || {});
        for (const u of uids) push.toUser(u, ['customer'], { title: '🎉 Sasaran tercapai! Harga beramai dibuka', body: b.nama + ' RM' + b.dp.toFixed(2) + ' (asal RM' + b.base.toFixed(2) + ') di ' + b.kedai + '. Pesan sebelum tamat.', url: 'beramai.html?id=' + id, tag: 'bb-' + id }).catch(() => {});
        push.toUser(b.v, ['vendor'], { title: '👥 Beli Beramai capai sasaran', body: b.nama + ': ' + uids.length + ' peserta. Bersedia untuk pesanan.', url: 'vendor.html', tag: 'bb-' + id }).catch(() => {});
      }
      return pub(id, b, uid, now());
    }
    // ---- Vendor ----
    const vend = await val('vendors/' + uid);
    if (op === 'saya') {
      if (!vend) pre('Untuk Vendor sahaja.');
      const ids = Object.keys((await val('bbV/' + uid)) || {}).slice(-30), out = [];
      for (const id of ids) { const b = await val('beramai/' + id); if (b) out.push(pub(id, b, null, t)); }
      return { list: out.reverse() };
    }
    if (!vend || vend.approved !== true || vend.suspended === true) pre('Untuk Vendor yang diluluskan sahaja.');
    if (op === 'buka') {
      const item = String(d.item || ''); if (!ITEM.test(item)) bad('Item tidak sah.');
      const [m, shop, mine] = await Promise.all([val('vmenu/' + uid + '/' + item), val('vshops/' + uid), val('bbV/' + uid)]);
      if (!m || m.on === false) pre('Item tidak tersedia.');
      const base = r2(m.p), pct = Math.round(+d.pct), target = Math.round(+d.target), jam = Math.round(+d.jam), maxQ = Math.round(+d.maxQ || 1);
      if (!(base > 0)) pre('Harga item tidak sah.');
      if (!(pct >= 5 && pct <= 50)) bad('Diskaun mesti 5%–50%.');
      if (!(target >= 3 && target <= 100)) bad('Sasaran peserta mesti 3–100.');
      if (!(jam >= 6 && jam <= 72)) bad('Tempoh mesti 6–72 jam.');
      if (!(maxQ >= 1 && maxQ <= 5)) bad('Had kuantiti seorang mesti 1–5.');
      for (const id of Object.keys(mine || {})) { const b = await val('beramai/' + id); if (b && b.item === item && ['buka', 'capai'].includes(state(b, t))) pre('Item ini sudah ada tawaran aktif.'); }
      const dp = r2(base * (100 - pct) / 100); if (!(dp > 0)) bad('Harga beramai tidak sah.');
      const id = 'b' + t.toString(36) + Math.random().toString(36).slice(2, 6);
      const b = { v: uid, item, nama: String(m.n || 'Item').slice(0, 60), img: m.img || null, kedai: String((shop && shop.name) || vend.shop || '').slice(0, 60), base, dp, pct, target, maxQ, end: t + jam * H, at: t };
      await db.ref().update({ ['beramai/' + id]: b, ['bbV/' + uid + '/' + id]: t });
      return pub(id, b, null, t);
    }
    if (op === 'batal') {
      const id = String(d.id || ''); if (!ID.test(id)) bad('Tawaran tidak sah.');
      const b = await val('beramai/' + id); if (!b || b.v !== uid) throw new HttpsError('not-found', 'Tawaran tidak ditemui.');
      if (b.capaiAt) pre('Sasaran sudah tercapai — tawaran mesti dihormati sehingga tamat.');
      await db.ref('beramai/' + id + '/batal').set(t); return { ok: true };
    }
    bad('Operasi tidak sah.');
  };

  /** Untuk createMarketplaceOrder: sahkan kelayakan & pulangkan tawaran untuk priceCart (deal). */
  async function resolve(id, uid, v) {
    if (!(await on())) pre('Beli Beramai-ramai belum dibuka.');
    if (!ID.test(String(id || ''))) bad('Tawaran tidak sah.');
    const b = await val('beramai/' + id), t = now();
    if (!b || b.v !== v) pre('Tawaran Beli Beramai tidak ditemui untuk kedai ini.');
    if (!(b.ahli || {})[uid]) pre('Anda belum menyertai tawaran ini.');
    const st = state(b, t);
    if (st !== 'capai') pre(st === 'buka' ? 'Sasaran peserta belum tercapai.' : 'Tawaran Beli Beramai sudah tamat.');
    const used = await val('bbUse/' + id + '/' + uid);
    if (used && !(await freed(v, used))) pre('Anda sudah menggunakan harga beramai untuk tawaran ini.');
    return { id, item: b.item, p: b.dp, maxQ: b.maxQ };
  }
  async function freed(v, orderId) { const s = await val('vorders/' + v + '/' + orderId + '/status'); return !s || s === 'batal' || s === 'ditolak'; }
  async function reserve(deal, uid, v, orderId) {
    let ok = false; const cur0 = await val('bbUse/' + deal.id + '/' + uid), free = cur0 && cur0 !== orderId ? await freed(v, cur0) : true;
    await tx(db.ref('bbUse/' + deal.id + '/' + uid), (cur) => { ok = false; if (cur && cur !== orderId && !(cur === cur0 && free)) return; ok = true; return orderId; });
    if (!ok) pre('Anda sudah menggunakan harga beramai untuk tawaran ini.');
  }
  async function release(deal, uid, orderId) { await tx(db.ref('bbUse/' + deal.id + '/' + uid), (cur) => (cur === orderId ? null : undefined)).catch(() => {}); }
  return { api, resolve, reserve, release };
};
