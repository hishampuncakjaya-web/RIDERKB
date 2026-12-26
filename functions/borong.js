/* MYRIDERKU — 🏭 Pasar Borong Tempatan (B2B: pemborong/pengilang → kedai, warung, peniaga kecil). Suis: pasarBorong (lalai MATI).
   Prinsip (keputusan Pengasas — tiada backend berganda, aliran bayaran tidak berubah):
   - Pembekal = Vendor DILULUSKAN yang memohon status pembekal (SSM wajib) → Admin lulus.
   - Produk borong dijual ikut PEK/KARTON (cth "Karton 24 botol"), dengan kuantiti minimum (MOQ) & harga ikut kuantiti (tier).
     Markup MYRIDERKU KEKAL formula sedia ada max(RM1,10%) setiap unit jualan (pek) — tiada formula baharu.
   - Pesanan melalui createMarketplaceOrder SEDIA ADA (vorders, K1 bayar dahulu, escrow, penghantaran Rider, settlement sama).
     Borong: BAYAR ONLINE sahaja (jumlah besar — tiada kutipan tunai oleh Rider), tiada baucar/Flash Sale.
   - Penghantaran guna tambang sedia ada; produk bertanda "kereta" → tambang Kereta biasa (+RM10). Lori/van menunggu kadar Pengasas.
   - Minta Sebut Harga (RFQ): pembeli siarkan keperluan → pembekal hantar sebut harga → pembeli terima →
     item PERIBADI (hanya pembeli itu boleh pesan) dicipta pada harga dipersetujui.
   Nod: borongS/{uid}, bmenu/{v}/{id}, bRfq/{id}, bRfqQ/{id}/{v}, bRfqU/{uid}/{id}. Semua tulisan melalui pelayan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const DAY = 864e5;
const CATS = ['Makanan kering & runcit', 'Minuman', 'Sayur, buah & basah', 'Bungkusan & pakai buang', 'Kebersihan & dobi', 'Kosmetik & kesihatan', 'Pakaian & tekstil', 'Perkakasan & binaan', 'Lain-lain'];
const ST = { menunggu: 'Menunggu semakan Pasukan Pengesahan', lulus: 'Pembekal disahkan', tolak: 'Ditolak', gantung: 'Digantung' };
const RFQ_DAYS = 3, MAX_ITEMS = 200, MAX_RFQ_OPEN = 5;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const IDRE = /^[A-Za-z0-9_-]{6,128}$/, VID = /^[A-Za-z0-9_-]{6,128}$/, KEY = /^[a-z0-9_]{3,40}$/;

/* Tier: [{q,p}] q menaik ketat, p tidak naik; q pertama = MOQ. */
function cleanTiers(t) {
  const L = (Array.isArray(t) ? t : Object.values(t || {})).map((x) => ({ q: Math.round(+x.q), p: r2(x.p) })).filter((x) => x.q > 0).sort((a, b) => a.q - b.q);
  if (!L.length || L.length > 5) throw new HttpsError('invalid-argument', 'Tetapkan 1 hingga 5 tingkat harga.');
  for (let i = 0; i < L.length; i++) {
    if (!(L[i].p >= 0.5 && L[i].p <= 5000) || L[i].q > 10000) throw new HttpsError('invalid-argument', 'Harga setiap pek mesti RM0.50–RM5000 dan kuantiti ≤ 10000.');
    if (i && (L[i].q <= L[i - 1].q || L[i].p > L[i - 1].p)) throw new HttpsError('invalid-argument', 'Kuantiti lebih besar mesti harga sama atau lebih rendah.');
  }
  return L;
}
const tierPrice = (tiers, q) => { let p = null; for (const t of tiers) if (q >= t.q) p = t.p; return p; };

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, kawasan, media, push } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('pasarBorong');
  const needOn = async () => { if (!(await on())) throw new HttpsError('failed-precondition', 'Pasar Borong belum dibuka.'); };
  const realUser = (req) => { const uid = requireAuth(req); const p = req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; if (p === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar atau log masuk dengan akaun sebenar dahulu.'); return uid; };
  const needAdmin = (req) => { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); };
  async function supplier(uid) {
    const [b, v] = await Promise.all([val('borongS/' + uid), val('vendors/' + uid)]);
    return (b && b.status === 'lulus' && v && v.approved === true && !v.suspended && !v.archived) ? { b, v } : null;
  }
  const itemOut = (id, m) => ({ id, n: m.n, unit: m.unit, cat: m.cat, img: m.img || null, moq: m.tiers[0].q, tiers: m.tiers, kereta: !!m.kereta, priv: !!m.priv, desc: m.desc || '' });

  /* Dipanggil createMarketplaceOrder bila d.borong. Pulang menu sintetik (harga tier) untuk priceCart sedia ada. */
  async function forOrder({ uid, vendorUid, items, pay, voucher }) {
    await needOn();
    if (!(await supplier(vendorUid))) throw new HttpsError('failed-precondition', 'Pembekal ini tidak aktif.');
    if (pay !== 'online') throw new HttpsError('failed-precondition', 'Pesanan borong perlu dibayar dahulu (Bayar Online). Tunai tidak diterima untuk borong.');
    if (voucher) throw new HttpsError('failed-precondition', 'Baucar tidak boleh digunakan untuk pesanan borong.');
    const bm = (await val('bmenu/' + vendorUid)) || {}, qty = {};
    for (const it of Object.values(items || {})) { const k = s(it && it.id, 40); qty[k] = (qty[k] || 0) + Math.round(+(it && it.q)); }
    const menu = {}; let kereta = false;
    for (const [k, q] of Object.entries(qty)) {
      const m = bm[k];
      if (!m || m.on === false || (m.priv && m.priv !== uid) || (m.exp && m.exp < Date.now())) throw new HttpsError('failed-precondition', 'Produk borong tidak lagi tersedia. Sila semak semula troli.');
      const p = tierPrice(m.tiers, q);
      if (p == null) throw new HttpsError('failed-precondition', 'Kuantiti minimum untuk ' + m.n + ' ialah ' + m.tiers[0].q + ' ' + m.unit + '.');
      menu[k] = { n: s(m.n + ' (' + m.unit + ')', 60), p, on: true };
      if (m.kereta) kereta = true;
    }
    return { menu, vehicle: kereta ? 'Kereta' : 'Motor', n: Object.keys(qty).length };
  }

  const api = {};
  api.borong = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await on(), cats: CATS, rfqDays: RFQ_DAYS };

    /* ---------- Pembeli ---------- */
    if (op === 'senarai') {
      requireAuth(req); await needOn();
      const all = (await db.ref('borongS').orderByChild('status').equalTo('lulus').once('value')).val() || {};
      const A = await kawasan.areas(), want = s(d.area, 40), cat = s(d.cat, 40), out = [];
      for (const [v, b] of Object.entries(all)) {
        const sup = await supplier(v); if (!sup) continue;
        const shop = (await val('vshops/' + v)) || {}, area = kawasan.areaOf(shop, A);
        if (want && area !== want) continue;
        const items = Object.values((await val('bmenu/' + v)) || {}).filter((m) => m && m.on !== false && !m.priv);
        if (!items.length || (cat && !items.some((m) => m.cat === cat))) continue;
        out.push({ v, n: s(b.nama || shop.name, 60), jenis: b.jenis || '', area: area && A[area] ? A[area].n : null, img: shop.img || null, produk: items.length, dari: Math.min(...items.map((m) => m.tiers[m.tiers.length - 1].p)) });
      }
      out.sort((a, b) => b.produk - a.produk);
      return { ok: true, list: out, areas: Object.entries(A).map(([k, a]) => ({ k, n: a.n })), cats: CATS };
    }
    if (op === 'kedai') {
      const uid = requireAuth(req); await needOn();
      const v = s(d.v, 128); if (!VID.test(v)) throw new HttpsError('invalid-argument', 'Pembekal tidak sah.');
      const sup = await supplier(v); if (!sup) throw new HttpsError('not-found', 'Pembekal tidak ditemui atau tidak aktif.');
      const shop = (await val('vshops/' + v)) || {}, bm = (await val('bmenu/' + v)) || {};
      const items = Object.entries(bm).filter(([, m]) => m && m.on !== false && (!m.priv || m.priv === uid) && !(m.exp && m.exp < now)).map(([k, m]) => itemOut(k, m));
      return { ok: true, v, n: s(sup.b.nama || shop.name, 60), jenis: sup.b.jenis || '', addr: s(shop.addr, 120), lat: shop.lat == null ? null : +shop.lat, lng: shop.lng == null ? null : +shop.lng, items };
    }
    if (op === 'rfq') {
      const uid = realUser(req); await needOn();
      const n = s(d.n, 80), unit = s(d.unit, 40), qty = Math.round(+d.qty), note = s(d.note, 300);
      if (n.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan barang yang dicari.');
      if (unit.length < 2) throw new HttpsError('invalid-argument', 'Nyatakan unit (cth: karton, guni, pek).');
      if (!(qty >= 1 && qty <= 10000)) throw new HttpsError('invalid-argument', 'Kuantiti tidak sah.');
      const A = await kawasan.areas(), area = A[d.area] ? String(d.area) : '';
      const mine = Object.keys((await val('bRfqU/' + uid)) || {}).slice(-20);
      let open = 0; for (const k of mine) { const r = await val('bRfq/' + k); if (r && r.status === 'buka' && r.exp > now) open++; }
      if (open >= MAX_RFQ_OPEN) throw new HttpsError('resource-exhausted', 'Had ' + MAX_RFQ_OPEN + ' permintaan sebut harga aktif. Tutup yang lama dahulu.');
      const id = 'q' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      await db.ref().update({ ['bRfq/' + id]: { uid, n, unit, qty, note, area, areaN: area ? A[area].n : 'Semua kawasan', cat: CATS.includes(d.cat) ? d.cat : 'Lain-lain', at: now, exp: now + RFQ_DAYS * DAY, status: 'buka' }, ['bRfqU/' + uid + '/' + id]: now });
      return { ok: true, id };
    }
    if (op === 'rfqSaya') {
      const uid = requireAuth(req);
      const ks = Object.keys((await val('bRfqU/' + uid)) || {}).slice(-20).reverse(), list = [];
      for (const k of ks) {
        const r = await val('bRfq/' + k); if (!r) continue;
        const Q = (await val('bRfqQ/' + k)) || {}, quotes = [];
        for (const [v, q] of Object.entries(Q)) { const b = (await val('borongS/' + v)) || {}; quotes.push({ v, nama: s(b.nama, 60), p: q.p, moq: q.moq, days: q.days, note: q.note || '', status: q.status || 'baru', itemId: q.itemId || null }); }
        list.push({ id: k, n: r.n, unit: r.unit, qty: r.qty, areaN: r.areaN, status: r.status === 'buka' && r.exp < now ? 'tamat' : r.status, at: r.at, exp: r.exp, quotes: quotes.sort((a, b) => a.p - b.p) });
      }
      return { ok: true, list };
    }
    if (op === 'terima' || op === 'tutup') {
      const uid = requireAuth(req), id = s(d.id, 40), r = /^q[a-z0-9]{6,20}$/.test(id) ? await val('bRfq/' + id) : null;
      if (!r || r.uid !== uid) throw new HttpsError('not-found', 'Permintaan tidak ditemui.');
      if (r.status !== 'buka') throw new HttpsError('failed-precondition', 'Permintaan ini sudah ditutup.');
      if (op === 'tutup') { await db.ref('bRfq/' + id).update({ status: 'tutup', doneAt: now }); return { ok: true }; }
      const v = s(d.v, 128), q = VID.test(v) ? await val('bRfqQ/' + id + '/' + v) : null;
      if (!q) throw new HttpsError('not-found', 'Sebut harga tidak ditemui.');
      if (!(await supplier(v))) throw new HttpsError('failed-precondition', 'Pembekal ini tidak lagi aktif.');
      const itemId = 'rfq_' + id;
      await db.ref().update({
        ['bmenu/' + v + '/' + itemId]: { n: r.n, unit: r.unit, cat: r.cat, tiers: [{ q: q.moq, p: q.p }], priv: uid, rfq: id, desc: 'Harga sebut harga dipersetujui' + (q.note ? ' · ' + q.note : ''), exp: now + 14 * DAY, at: now, on: true },
        ['bRfq/' + id + '/status']: 'diterima', ['bRfq/' + id + '/v']: v, ['bRfq/' + id + '/doneAt']: now, ['bRfqQ/' + id + '/' + v + '/status']: 'diterima', ['bRfqQ/' + id + '/' + v + '/itemId']: itemId,
      });
      if (push) push.toUser(v, ['vendor'], { title: '🏭 Sebut harga diterima', body: r.n + ' · ' + q.moq + ' ' + r.unit + ' @ RM' + q.p.toFixed(2), url: 'vendor.html', tag: 'borong' }).catch(() => {});
      return { ok: true, v, itemId };
    }

    /* ---------- Pembekal ---------- */
    if (op === 'daftar') {
      const uid = realUser(req); await needOn();
      const v = await val('vendors/' + uid);
      if (!v || v.approved !== true || v.suspended) throw new HttpsError('failed-precondition', 'Hanya Vendor yang diluluskan boleh memohon menjadi pembekal borong.');
      const cur = await val('borongS/' + uid);
      if (cur && ['menunggu', 'lulus'].includes(cur.status)) throw new HttpsError('failed-precondition', cur.status === 'lulus' ? 'Anda sudah pembekal disahkan.' : 'Permohonan anda sedang disemak.');
      const ssm = s(d.ssm, 20).toUpperCase().replace(/\s+/g, ''), nama = s(d.nama, 60), jenis = ['Pemborong', 'Pengilang', 'Pengedar', 'Petani/Nelayan'].includes(d.jenis) ? d.jenis : '';
      if (!/^[A-Z0-9-]{6,20}$/.test(ssm)) throw new HttpsError('invalid-argument', 'No. pendaftaran SSM tidak sah.');
      if (nama.length < 3 || !jenis) throw new HttpsError('invalid-argument', 'Nama perniagaan & jenis pembekal diperlukan.');
      const rec = { status: 'menunggu', ssm, nama, jenis, at: now };
      if (d.doc && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.doc))) rec.doc = (await media.upTo(String(d.doc), 'myriderku/borong-ssm', uid)).url;
      await db.ref('borongS/' + uid).set(rec);
      if (push) push.toAdmins({ title: '🏭 Permohonan pembekal borong', body: nama + ' (' + jenis + ')', url: 'admin-borong.html', tag: 'borong' }, 'borong').catch(() => {});
      return { ok: true };
    }
    if (op === 'saya') {
      const uid = requireAuth(req);
      const b = await val('borongS/' + uid), bm = (await val('bmenu/' + uid)) || {};
      return { ok: true, on: await on(), status: b ? b.status : null, statusN: b ? ST[b.status] : null, sebab: b && b.sebab || null, nama: b && b.nama || '', cats: CATS,
        items: Object.entries(bm).filter(([, m]) => m && !m.priv).map(([k, m]) => Object.assign(itemOut(k, m), { on: m.on !== false })) };
    }
    if (op === 'item' || op === 'itemOff') {
      const uid = requireAuth(req); await needOn();
      if (!(await supplier(uid))) throw new HttpsError('permission-denied', 'Hanya pembekal disahkan boleh mengurus produk borong.');
      if (op === 'itemOff') { const k = s(d.id, 40); if (!KEY.test(k) || !(await val('bmenu/' + uid + '/' + k))) throw new HttpsError('not-found', 'Produk tidak ditemui.'); await db.ref('bmenu/' + uid + '/' + k + '/on').set(d.on === true); return { ok: true }; }
      const n = s(d.n, 60), unit = s(d.unit, 40), cat = CATS.includes(d.cat) ? d.cat : null;
      if (n.length < 3 || unit.length < 3 || !cat) throw new HttpsError('invalid-argument', 'Nama produk, unit jualan (cth "Karton 24 botol") dan kategori diperlukan.');
      const tiers = cleanTiers(d.tiers);
      let k = s(d.id, 40);
      const bm = (await val('bmenu/' + uid)) || {};
      if (k) { if (!KEY.test(k) || !bm[k] || bm[k].priv) throw new HttpsError('not-found', 'Produk tidak ditemui.'); }
      else { if (Object.keys(bm).length >= MAX_ITEMS) throw new HttpsError('resource-exhausted', 'Had ' + MAX_ITEMS + ' produk borong.'); k = 'b' + now.toString(36) + Math.random().toString(36).slice(2, 5); }
      const rec = { n, unit, cat, tiers, kereta: d.kereta === true, desc: s(d.desc, 200), at: now, on: true };
      if (d.img && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.img))) rec.img = (await media.upTo(String(d.img), 'myriderku/borong', uid + '_' + k)).url;
      else if (bm[k] && bm[k].img) rec.img = bm[k].img;
      await db.ref('bmenu/' + uid + '/' + k).set(rec);
      return { ok: true, id: k };
    }
    if (op === 'rfqBuka') {
      const uid = requireAuth(req); await needOn();
      if (!(await supplier(uid))) throw new HttpsError('permission-denied', 'Hanya pembekal disahkan.');
      const all = (await db.ref('bRfq').orderByChild('status').equalTo('buka').limitToLast(100).once('value')).val() || {}, list = [];
      for (const [k, r] of Object.entries(all)) {
        if (r.exp < now || r.uid === uid) continue;
        const my = await val('bRfqQ/' + k + '/' + uid);
        list.push({ id: k, n: r.n, unit: r.unit, qty: r.qty, note: r.note, areaN: r.areaN, cat: r.cat, exp: r.exp, mine: my ? { p: my.p, moq: my.moq } : null });
      }
      return { ok: true, list: list.sort((a, b) => a.exp - b.exp) };
    }
    if (op === 'quote') {
      const uid = requireAuth(req); await needOn();
      if (!(await supplier(uid))) throw new HttpsError('permission-denied', 'Hanya pembekal disahkan.');
      const id = s(d.id, 40), r = /^q[a-z0-9]{6,20}$/.test(id) ? await val('bRfq/' + id) : null;
      if (!r || r.status !== 'buka' || r.exp < now) throw new HttpsError('failed-precondition', 'Permintaan ini sudah ditutup.');
      if (r.uid === uid) throw new HttpsError('failed-precondition', 'Tidak boleh sebut harga permintaan sendiri.');
      const p = r2(d.p), moq = Math.round(+d.moq || r.qty), days = Math.round(+d.days || 1);
      if (!(p >= 0.5 && p <= 5000)) throw new HttpsError('invalid-argument', 'Harga seunit (' + r.unit + ') mesti RM0.50–RM5000.');
      if (!(moq >= 1 && moq <= r.qty)) throw new HttpsError('invalid-argument', 'Kuantiti minimum mesti antara 1 dan ' + r.qty + '.');
      if (!(days >= 0 && days <= 30)) throw new HttpsError('invalid-argument', 'Tempoh sedia 0–30 hari.');
      await db.ref('bRfqQ/' + id + '/' + uid).set({ p, moq, days, note: s(d.note, 200), at: now, status: 'baru' });
      if (push) push.toUser(r.uid, ['customer', 'vendor'], { title: '🏭 Sebut harga baharu', body: r.n + ': RM' + p.toFixed(2) + ' / ' + r.unit, url: 'borong.html#rfq', tag: 'borong' }).catch(() => {});
      return { ok: true };
    }

    /* ---------- Admin ---------- */
    if (op.startsWith('a_')) {
      requireAuth(req); needAdmin(req); const by = req.auth.uid;
      if (op === 'a_senarai') {
        const st = ['menunggu', 'lulus', 'tolak', 'gantung'].includes(d.status) ? d.status : 'menunggu';
        const all = (await db.ref('borongS').orderByChild('status').equalTo(st).limitToLast(100).once('value')).val() || {}, list = [];
        for (const [u, b] of Object.entries(all)) { const v = (await val('vendors/' + u)) || {}; list.push({ uid: u, nama: b.nama, jenis: b.jenis, ssm: b.ssm, doc: b.doc || null, at: b.at, sebab: b.sebab || null, kedai: s(v.shop || v.name, 60), produk: Object.keys((await val('bmenu/' + u)) || {}).length }); }
        const rq = (await db.ref('bRfq').orderByChild('status').equalTo('buka').limitToLast(200).once('value')).val() || {};
        return { ok: true, list: list.sort((a, b) => b.at - a.at), rfqBuka: Object.values(rq).filter((r) => r.exp > Date.now()).length };
      }
      const u = s(d.uid, 128), b = VID.test(u) ? await val('borongS/' + u) : null;
      if (!b) throw new HttpsError('not-found', 'Pembekal tidak ditemui.');
      if (op === 'a_profil') {   // 👤 Admin: profil peniaga borong — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const [v, sh, bm, vo] = await Promise.all([val('vendors/' + u), val('vshops/' + u), val('bmenu/' + u), val('vorders/' + u)]);
        const V0 = v || {}, S0 = sh || {}, O = Object.values(vo || {}).filter((o) => o && o.borong);
        const items = Object.entries(bm || {}).filter(([, m]) => m && Array.isArray(m.tiers) && m.tiers.length).map(([k, m]) => Object.assign(itemOut(k, m), { on: m.on !== false, exp: m.exp || null }));
        const done = O.filter((o) => /selesai|done|delivered|completed/i.test(String(o.status || ''))).length;
        return { ok: true, uid: u, status: b.status, statusN: ST[b.status] || b.status, nama: b.nama || '', jenis: b.jenis || '', ssm: b.ssm || '', doc: b.doc || null, at: b.at || 0, sebab: b.sebab || null,
          pemilik: s(V0.name, 60), kedai: s(V0.shop || S0.name, 60), phone: s(V0.phone, 20), email: s(V0.email, 120), addr: s(S0.addr, 160), lat: S0.lat == null ? null : +S0.lat, lng: S0.lng == null ? null : +S0.lng,
          vendorOk: V0.approved === true && !V0.suspended && !V0.archived, items, pesanan: { n: O.length, selesai: done, batal: O.filter((o) => /batal|cancel/i.test(String(o.status || ''))).length } };
      }
      const sebab = s(d.sebab, 200);
      if (op === 'a_lulus') { if (b.status === 'lulus') throw new HttpsError('failed-precondition', 'Sudah diluluskan.'); await db.ref('borongS/' + u).update({ status: 'lulus', by, doneAt: now, sebab: null }); }
      else if (op === 'a_tolak' || op === 'a_gantung') { if (sebab.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan sebab.'); await db.ref('borongS/' + u).update({ status: op === 'a_tolak' ? 'tolak' : 'gantung', by, doneAt: now, sebab }); }
      else throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
      await db.ref('adminAudit').push({ at: now, by, action: 'borong_' + op.slice(2), ref: u, note: sebab || null });
      if (push) push.toUser(u, ['vendor'], { title: op === 'a_lulus' ? '🏭 Anda kini Pembekal Borong disahkan' : 'Status pembekal borong', body: op === 'a_lulus' ? 'Tambah produk borong anda di app Vendor.' : sebab, url: 'vendor.html', tag: 'borong' }).catch(() => {});
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forOrder };
};
module.exports.cleanTiers = cleanTiers; module.exports.tierPrice = tierPrice; module.exports.CATS = CATS;
