/* MYRIDERKU — 👥 Pesan Bersama (troli berkumpulan, satu penghantaran).
   - Ketua buka kumpulan di sebuah kedai (45 minit) dan kongsi pautan. Rakan (akaun sebenar) memilih item masing-masing.
   - Ketua tekan "Tutup & masukkan ke troli": semua item digabung ke troli ketua → checkout BIASA (satu pesanan, satu Rider).
   - Caj penghantaran dikongsi (paparan anggaran seorang); bayaran antara ahli kumpulan diuruskan sesama mereka.
   - Harga dikira semula oleh pelayan semasa checkout seperti biasa. Aliran bayaran, komisen, wallet & dispatch TIDAK berubah.
   Simpanan: grup/{gid}, grupHost/{uid} (pelayan sahaja). Suis: pesanBersama (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const UIDRE = /^[A-Za-z0-9_-]{1,128}$/, GID = /^g[a-z0-9]{6,20}$/, ITEM = /^[A-Za-z0-9_-]{1,40}$/;
const LIFE = 45 * 60e3, MAX_MEM = 10;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const vPrice = (b) => { const base = r2(Math.max(0, +b || 0)); return r2(base + Math.max(1, r2(base * 0.10))); };

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('pesanBersama'));
  const real = (req) => { const t = req.auth && req.auth.token || {}; if (t.firebase && t.firebase.sign_in_provider === 'anonymous') throw new HttpsError('permission-denied', 'Sila log masuk dengan akaun sebenar untuk Pesan Bersama.'); };
  const short = (n) => { const p = String(n || 'Rakan').trim().split(/\s+/); return (p[0] || 'Rakan').slice(0, 14) + (p[1] ? ' ' + p[1][0] + '.' : ''); };
  const nameOf = async (uid) => { const [c, r, v] = await Promise.all([val('customers/' + uid + '/name'), val('riders/' + uid + '/name'), val('vendors/' + uid + '/name')]); return short(c || r || v); };
  const need = async () => { if (!(await on())) throw new HttpsError('failed-precondition', 'Pesan Bersama belum diaktifkan oleh Pasukan MYRIDERKU.'); };
  async function load(gid) {
    if (!GID.test(String(gid || ''))) throw new HttpsError('invalid-argument', 'Pautan kumpulan tidak sah.');
    const g = await val('grup/' + gid); if (!g) throw new HttpsError('not-found', 'Kumpulan tidak ditemui.');
    return g;
  }
  async function view(gid, g, uid) {
    const menu = (await val('vmenu/' + g.v)) || {};
    const mem = Object.entries(g.m || {}).map(([u, x]) => {
      const lines = Object.entries(x.items || {}).filter(([k]) => menu[k] && menu[k].on !== false).map(([k, q]) => {
        const m = menu[k], base = (m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p; return { id: k, n: String(m.n || '').slice(0, 60), q: +q, cp: vPrice(base) };
      });
      return { uid: u === uid ? u : null, me: u === uid, host: u === g.host, n: x.n, items: lines, total: r2(lines.reduce((a, l) => a + l.cp * l.q, 0)) };
    });
    mem.sort((a, b) => b.host - a.host);
    return { ok: true, gid, v: g.v, shop: g.shop, host: g.host === uid, hostName: g.hn, end: g.end, st: g.st, now: Date.now(), members: mem, total: r2(mem.reduce((a, x) => a + x.total, 0)) };
  }

  const ops = {};
  ops.create = async (uid, d, req) => {
    await need(); real(req);
    const v = String(d.v || ''); if (!UIDRE.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    const shop = await val('vshops/' + v);
    if (!shop || shop.open === false || shop.suspended === true) throw new HttpsError('failed-precondition', 'Kedai tidak menerima pesanan sekarang.');
    const old = await val('grupHost/' + uid);
    if (old) { const g = await val('grup/' + old); if (g && g.st === 'buka' && g.end > Date.now() && g.v === v) return Object.assign(await view(old, g, uid), { reused: true }); }
    const now = Date.now(), gid = 'g' + now.toString(36) + Math.random().toString(36).slice(2, 6);
    const hn = await nameOf(uid);
    const g = { host: uid, hn, v, shop: String(shop.name || '').slice(0, 60), at: now, end: now + LIFE, st: 'buka', m: { [uid]: { n: hn, items: {}, at: now } } };
    await db.ref().update({ ['grup/' + gid]: g, ['grupHost/' + uid]: gid });
    return view(gid, g, uid);
  };
  ops.get = async (uid, d) => { await need(); const g = await load(d.gid); return view(String(d.gid), g, uid); };
  ops.set = async (uid, d, req) => {
    await need(); real(req);
    const gid = String(d.gid || ''), g = await load(gid);
    if (g.st !== 'buka' || g.end < Date.now()) throw new HttpsError('failed-precondition', 'Kumpulan ini sudah ditutup.');
    const menu = (await val('vmenu/' + g.v)) || {}, items = {}; let n = 0;
    for (const [k, q] of Object.entries(d.items || {})) { const qq = Math.round(+q); if (ITEM.test(k) && menu[k] && menu[k].on !== false && menu[k].st !== 0 && qq >= 1 && qq <= 20 && n < 20) { items[k] = qq; n++; } }
    const isNew = !(g.m && g.m[uid]);
    if (isNew && Object.keys(g.m || {}).length >= MAX_MEM) throw new HttpsError('resource-exhausted', 'Kumpulan sudah penuh (' + MAX_MEM + ' orang).');
    if (!n && uid !== g.host) await db.ref('grup/' + gid + '/m/' + uid).remove();
    else await db.ref('grup/' + gid + '/m/' + uid).set({ n: isNew ? await nameOf(uid) : g.m[uid].n, items, at: Date.now() });
    if (isNew && n && push && push.toUser) push.toUser(g.host, ['customer'], { title: '👥 Rakan menyertai Pesan Bersama', body: (await nameOf(uid)) + ' menambah ' + n + ' item di ' + g.shop + '.', url: 'customer-shop.html?grup=' + gid, tag: 'grup-' + gid }).catch(() => {});
    return view(gid, await val('grup/' + gid), uid);
  };
  ops.close = async (uid, d) => {
    await need();
    const gid = String(d.gid || ''), g = await load(gid);
    if (g.host !== uid) throw new HttpsError('permission-denied', 'Hanya ketua kumpulan boleh menutup.');
    const merged = {};
    Object.values(g.m || {}).forEach((x) => Object.entries(x.items || {}).forEach(([k, q]) => { merged[k] = Math.min(50, (merged[k] || 0) + (+q || 0)); }));
    if (!Object.keys(merged).length) throw new HttpsError('failed-precondition', 'Belum ada item dalam kumpulan.');
    await db.ref('grup/' + gid + '/st').set('tutup');
    await db.ref('grupHost/' + uid).remove();
    const members = Object.keys(g.m || {}).filter((u) => u !== uid && Object.keys((g.m[u] || {}).items || {}).length);
    if (push && push.toUser) members.forEach((u) => push.toUser(u, ['customer'], { title: '👥 Pesan Bersama ditutup', body: g.hn + ' sedang membuat pesanan di ' + g.shop + '. Selesaikan bahagian anda dengan ' + g.hn + '.', url: 'customer-shop.html?grup=' + gid, tag: 'grup-' + gid }).catch(() => {}));
    return { ok: true, v: g.v, items: merged, people: Object.keys(g.m || {}).filter((u) => Object.keys((g.m[u] || {}).items || {}).length).length };
  };

  const api = {};
  api.grup = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), uid = requireAuth(req);
    if (op === 'a_peserta') {   // 👥 Admin: kumpulan, ahli & profil peserta Pesan Bersama — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
      const all = (await db.ref('grup').orderByChild('at').limitToLast(300).once('value')).val() || {}, now = Date.now(), gid = String(d.gid || ''), want = String(d.uid || '');
      const stOf = (g) => (g.st === 'tutup' ? 'tutup' : g.end > now ? 'buka' : 'tamat');
      const who = async (u) => { const [c, r, v] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = v || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      const menuC = {}, menuOf = (v) => (menuC[v] = menuC[v] || val('vmenu/' + v).then((m) => m || {}));
      const lines = async (g, x) => { const menu = await menuOf(g.v); return Object.entries((x && x.items) || {}).map(([k, q]) => { const m = menu[k] || {}, base = (m.pp != null && +m.pp < +m.p) ? +m.pp : +m.p; return { n: T(m.n, 60) || k, q: +q || 0, rm: m.p != null ? r2(vPrice(base) * (+q || 0)) : null }; }); };
      if (gid) {
        if (!GID.test(gid)) throw new HttpsError('invalid-argument', 'Kumpulan tidak sah.'); const g = all[gid] || (await val('grup/' + gid)); if (!g) throw new HttpsError('not-found', 'Kumpulan tidak ditemui.');
        const list = await Promise.all(Object.entries(g.m || {}).filter(([u]) => UIDRE.test(u)).map(async ([u, x]) => { const L = await lines(g, x); return Object.assign({ uid: u, ketua: u === g.host, at: +x.at || 0, items: L, unit: L.reduce((a, l) => a + l.q, 0), rm: r2(L.reduce((a, l) => a + (l.rm || 0), 0)) }, await who(u)); }));
        list.sort((a, b) => b.ketua - a.ketua || a.at - b.at);
        return { ok: true, gid, shop: T(g.shop, 60), st: stOf(g), at: g.at, end: g.end, list };
      }
      if (want) {
        if (!UIDRE.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const ikut = [];
        for (const [k, g] of Object.entries(all)) if (g && g.m && g.m[want]) { const L = await lines(g, g.m[want]); ikut.push({ gid: k, shop: T(g.shop, 60), st: stOf(g), ketua: g.host === want, ahli: Object.keys(g.m).length, at: +g.at || 0, items: L, rm: r2(L.reduce((a, l) => a + (l.rm || 0), 0)) }); }
        ikut.sort((a, b) => b.at - a.at);
        return { ok: true, uid: want, who: await who(want), stat: { n: ikut.length, ketua: ikut.filter((x) => x.ketua).length, tutup: ikut.filter((x) => x.st === 'tutup').length, kedai: new Set(ikut.map((x) => x.shop)).size }, ikut: ikut.slice(0, 40) };
      }
      const list = Object.entries(all).filter(([, g]) => g).map(([k, g]) => ({ gid: k, shop: T(g.shop, 60), ketua: T(g.hn, 30), st: stOf(g), ahli: Object.keys(g.m || {}).length, aktif: Object.values(g.m || {}).filter((x) => Object.keys((x && x.items) || {}).length).length, at: +g.at || 0, end: +g.end || 0 })).sort((a, b) => b.at - a.at);
      return { ok: true, on: await on(), list };
    }
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d, req);
  };
  return { api, on };
};
