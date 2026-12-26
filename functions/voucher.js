/* MYRIDERKU — 🎟️ Baucar Kedai (dibiayai Vendor).
   - Vendor cipta kod (cth. JIMAT10): diskaun 5–50% daripada harga Vendor, belanja minimum, kuota, tarikh tamat.
   - Diskaun HANYA mengurangkan bahagian Vendor (harga item p). Markup MYRIDERKU dikira atas harga ASAL → MYRIDERKU tidak rugi.
     Struktur pesanan (sub/markup/total) kekal sama; formula komisen, wallet & settlement tidak berubah.
   - Item Flash Sale tidak didiskaun lagi (elak diskaun berganda).
   - Satu kegunaan setiap pelanggan setiap kod; kuota ditempah di vcUse/{v}/{KOD} (pelayan sahaja); dipulangkan bila batal/ditolak.
   Simpanan: vvouch/{v}/{KOD} (pelayan sahaja) · paparan awam melalui op 'list'. Suis: baucarKedai (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const CODE = /^[A-Z0-9]{4,12}$/, UIDRE = /^[A-Za-z0-9_-]{1,128}$/;
const DEAD = ['batal', 'ditolak'];
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const MAX_ACTIVE = 5;
const TN = { perak: 'Perak', emas: 'Emas', platinum: 'Platinum' };

function valid(v, now) {
  return !!v && v.on !== false && +v.end > now && +v.pct >= 5 && +v.pct <= 50 && +v.qty >= 1;
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('baucarKedai'));
  const used = async (v, c) => Number(await val('vcUse/' + v + '/' + c + '/n')) || 0;

  /** Untuk createMarketplaceOrder: pulangkan {code,pct,min} yang sah atau baling ralat jelas. */
  async function resolve(v, code, uid) {
    const c = String(code || '').trim().toUpperCase();
    if (!CODE.test(c)) throw new HttpsError('invalid-argument', 'Kod baucar tidak sah.');
    const x = await val('vvouch/' + v + '/' + c);
    if (!(x && x.cop) && !(await on())) throw new HttpsError('failed-precondition', 'Baucar kedai belum diaktifkan.');   // 🎫 baucar Kad Cop: sah walaupun Baucar Kedai mati
    if (x && x.own && x.own !== uid) throw new HttpsError('failed-precondition', 'Baucar "' + c + '" adalah baucar peribadi pelanggan lain.');
    if (!valid(x, Date.now())) throw new HttpsError('failed-precondition', 'Baucar "' + c + '" tidak sah atau sudah tamat.');
    const u = await val('vcUse/' + v + '/' + c);
    if (u && u.by && u.by[uid]) {
      const st = await val('vorders/' + v + '/' + u.by[uid] + '/status');
      if (st !== null && !DEAD.includes(st)) throw new HttpsError('failed-precondition', 'Anda sudah menggunakan baucar "' + c + '".');
    }
    if (x.tier && deps.vip) {   // 🎁 Baucar VIP: hanya untuk tahap tertentu (diskaun tetap dibiayai Vendor)
      const t = await deps.vip.tierOf(uid);
      if (!t) throw new HttpsError('failed-precondition', 'Baucar "' + c + '" khas ahli VIP. Ganjaran & VIP belum dibuka.');
      if (!deps.vip.meets(t, x.tier)) throw new HttpsError('failed-precondition', 'Baucar "' + c + '" khas ahli VIP ' + TN[x.tier] + ' ke atas. Kumpul mata dengan pesanan selesai untuk naik tahap.');
    }
    return { code: c, pct: +x.pct, min: r2(x.min), qty: +x.qty };
  }
  async function reserve(v, vc, orderId, uid) {
    const ref = db.ref('vcUse/' + v + '/' + vc.code);
    const attempt = () => tx(ref, (c) => {
      c = c || { n: 0, o: {}, by: {} }; c.o = c.o || {}; c.by = c.by || {};
      if (c.o[orderId]) return c;
      if (c.by[uid] && c.by[uid] !== orderId) return;           // satu kegunaan seorang (pesanan lama yang mati dibersihkan di bawah)
      if ((+c.n || 0) + 1 > vc.qty) return;
      c.o[orderId] = uid; c.by[uid] = orderId; c.n = (+c.n || 0) + 1; return c;
    });
    let r = await attempt();
    if (r.committed) return;
    const cur = (await ref.once('value')).val() || {};
    const ids = Object.keys(cur.o || {});
    const st = await Promise.all(ids.map((id) => val('vorders/' + v + '/' + id + '/status')));
    const dead = ids.filter((id, i) => st[i] === null || DEAD.includes(st[i]));
    if (dead.length) {
      await tx(ref, (c) => { if (!c) return c; c.o = c.o || {}; c.by = c.by || {}; dead.forEach((id) => { const u = c.o[id]; if (u) { c.n = Math.max(0, (+c.n || 0) - 1); delete c.o[id]; if (c.by[u] === id) delete c.by[u]; } }); return c; });
      r = await attempt();
    }
    if (!r.committed) throw new HttpsError('failed-precondition', 'Baucar "' + vc.code + '" sudah habis atau telah anda gunakan.');
  }
  async function release(v, code, orderId) {
    await tx(db.ref('vcUse/' + v + '/' + code), (c) => {
      if (!c || !c.o || !c.o[orderId]) return c;
      const u = c.o[orderId]; c.n = Math.max(0, (+c.n || 0) - 1); delete c.o[orderId]; if (c.by && c.by[u] === orderId) delete c.by[u]; return c;
    }).catch((e) => console.error('voucher release', e.message));
  }

  const ops = {};
  ops.set = async (uid, d) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Baucar kedai belum diaktifkan oleh Pasukan MYRIDERKU.');
    const [vend, shop] = await Promise.all([val('vendors/' + uid), val('vshops/' + uid)]);
    if (!vend || vend.approved === false || vend.suspended === true || !shop) throw new HttpsError('permission-denied', 'Akaun kedai belum diluluskan.');
    const c = String(d.code || '').trim().toUpperCase(), pct = Math.round(+d.pct), min = r2(d.min), qty = Math.round(+d.qty), days = Math.round(+d.days);
    if (!CODE.test(c)) throw new HttpsError('invalid-argument', 'Kod mesti 4–12 huruf/nombor (cth. JIMAT10).');
    if (!(pct >= 5 && pct <= 50)) throw new HttpsError('invalid-argument', 'Diskaun mesti 5% hingga 50%.');
    if (!(min >= 0 && min <= 1000)) throw new HttpsError('invalid-argument', 'Belanja minimum tidak sah.');
    if (!(qty >= 1 && qty <= 1000)) throw new HttpsError('invalid-argument', 'Kuota mesti 1 hingga 1000.');
    if (![1, 3, 7, 14, 30].includes(days)) throw new HttpsError('invalid-argument', 'Tempoh tidak sah.');
    const all = (await val('vvouch/' + uid)) || {}, now = Date.now();
    if (all[c]) throw new HttpsError('already-exists', 'Kod ini sudah pernah digunakan oleh kedai anda. Pilih kod lain.');
    if (Object.values(all).filter((x) => !x.own && valid(x, now)).length >= MAX_ACTIVE) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX_ACTIVE + ' baucar aktif serentak.');
    const x = { pct, min, qty, end: now + days * 864e5, on: true, at: now };
    if (d.tier) { if (!TN[d.tier]) throw new HttpsError('invalid-argument', 'Tahap VIP tidak sah.'); x.tier = d.tier; }
    await db.ref('vvouch/' + uid + '/' + c).set(x);
    return { ok: true, code: c, voucher: x };
  };
  ops.stop = async (uid, d) => {
    const c = String(d.code || '').trim().toUpperCase(); if (!CODE.test(c)) throw new HttpsError('invalid-argument', 'Kod tidak sah.');
    if (!(await val('vvouch/' + uid + '/' + c))) throw new HttpsError('not-found', 'Baucar tidak ditemui.');
    await db.ref('vvouch/' + uid + '/' + c + '/on').set(false);
    return { ok: true };
  };
  ops.mine = async (uid) => {
    const all = (await val('vvouch/' + uid)) || {}, now = Date.now(), out = [];
    for (const [c, x] of Object.entries(all)) if (!x.own) out.push({ code: c, pct: x.pct, min: x.min, qty: x.qty, end: x.end, tier: x.tier || null, used: await used(uid, c), active: valid(x, now) });
    out.sort((a, b) => b.active - a.active || b.end - a.end);
    return { ok: true, enabled: await on(), items: out.slice(0, 30) };
  };
  /** Awam: baucar aktif sebuah kedai (untuk cip "Guna" di halaman kedai). */
  ops.list = async (_uid, d) => {
    if (!(await on())) return { ok: true, enabled: false, items: [] };
    const v = String(d.v || ''); if (!UIDRE.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const all = (await val('vvouch/' + v)) || {}, now = Date.now(), out = [];
    for (const [c, x] of Object.entries(all)) { if (x.own || !valid(x, now)) continue; const left = Math.max(0, x.qty - await used(v, c)); if (left > 0) out.push({ code: c, pct: x.pct, min: x.min, end: x.end, left, tier: x.tier || null, tierN: x.tier ? TN[x.tier] : null }); }
    out.sort((a, b) => b.pct - a.pct);
    return { ok: true, enabled: true, items: out };
  };

  const api = {};
  api.voucher = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'list') return ops.list(null, d);
    if (op === 'a_pengguna') {   // 🎟️ Admin: senarai & profil pengguna baucar (Baucar Kedai + E-baucar Hadiah) — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
      const want = String(d.uid || ''); if (want && !UIDRE.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const [VU, VV, EBU, EBC, SH] = await Promise.all(['vcUse', 'vvouch', 'ebcU', 'ebc', 'vshops'].map((k) => val(k))).then((a) => a.map((x) => x || {}));
      const shopN = (v) => T(SH[v] && SH[v].name, 60) || '-';
      const kedai = [];   // Baucar Kedai: satu baris setiap kegunaan
      for (const [v, codes] of Object.entries(VU)) for (const [c, x] of Object.entries(codes || {})) for (const [u, oid] of Object.entries((x && x.by) || {})) if (!want || u === want) {
        const vc = (VV[v] || {})[c] || {}; kedai.push({ uid: u, v, kedai: shopN(v), kod: c, pct: +vc.pct || 0, oid: String(oid) }); }
      const eb = [];   // E-baucar Hadiah: pembeli & penerima
      for (const [u, ks] of Object.entries(EBU)) if (!want || u === want) for (const [k, peranan] of Object.entries(ks || {})) { const e = EBC[k]; if (!e) continue;
        const guna = Object.entries(e.guna || {}); eb.push({ uid: u, kod: k, peranan: e.penerima === u ? 'penerima' : 'pembeli', nilai: r2(e.nilai), status: e.status === 'aktif' && e.tamat && Date.now() > e.tamat ? 'tamat' : T(e.status, 20), kedai: e.kedai ? T(e.kedai, 60) : 'Semua kedai', untuk: T(e.untuk, 40), dari: T(e.dariNama, 40), at: +e.at || 0, tamat: e.tamat || null, guna: guna.length, rmGuna: r2(guna.reduce((a, [, g]) => a + (+(g && g.rm) || 0), 0)) }); }
      const who = async (u) => { const [c, r, vv] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = vv || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      if (!want) {
        const g = {}; const G = (u) => (g[u] = g[u] || { uid: u, kedai: 0, beli: 0, terima: 0, rmBeli: 0 });
        kedai.forEach((x) => G(x.uid).kedai++); eb.forEach((x) => { const a = G(x.uid); if (x.peranan === 'penerima') a.terima++; else { a.beli++; a.rmBeli = r2(a.rmBeli + x.nilai); } });
        const list = Object.values(g).sort((a, b) => (b.kedai + b.beli + b.terima) - (a.kedai + a.beli + a.terima)).slice(0, 150);
        await Promise.all(list.map(async (a) => Object.assign(a, await who(a.uid))));
        return { ok: true, total: Object.keys(g).length, list };
      }
      await Promise.all(kedai.map(async (x) => { const o = await val('vorders/' + x.v + '/' + x.oid); x.status = o ? T(o.status, 30) : 'tiada'; x.total = o ? r2(o.total) : 0; x.at = o ? +o.createdAt || 0 : 0; }));
      kedai.sort((a, b) => b.at - a.at); eb.sort((a, b) => b.at - a.at);
      const hidup = kedai.filter((x) => x.status !== 'tiada' && !DEAD.includes(x.status));
      return { ok: true, uid: want, who: await who(want), kedai: kedai.slice(0, 50), ebaucar: eb.slice(0, 50),
        stat: { kedai: hidup.length, rmKedai: r2(hidup.reduce((a, x) => a + x.total, 0)), beli: eb.filter((x) => x.peranan === 'pembeli').length, rmBeli: r2(eb.filter((x) => x.peranan === 'pembeli').reduce((a, x) => a + x.nilai, 0)),
          terima: eb.filter((x) => x.peranan === 'penerima').length, rmGuna: r2(eb.filter((x) => x.peranan === 'penerima').reduce((a, x) => a + x.rmGuna, 0)) } };
    }
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d);
  };
  return { api, on, resolve, reserve, release };
};
