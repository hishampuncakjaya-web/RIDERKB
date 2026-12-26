/* MYRIDERKU — 🛍️ Pasar MYRIDERKU (jual-beli orang awam).
   Prinsip:
   - Sesiapa yang log masuk (akaun sebenar, bukan tanpa nama) boleh mengiklankan barang; suis Admin 'pasar' lalai MATI.
   - Semua tulisan melalui PELAYAN (tiada akses klien terus ke pasar/* — Rules lalai menolak).
   - Keselamatan: senarai barang dilarang, tapisan kata kesat / nombor telefon / pautan luar (sama seperti Komuniti),
     had iklan aktif (akaun baharu lebih rendah), had kadar, butang Lapor (3 laporan → disembunyikan untuk semakan Pasukan Pengesahan),
     lokasi dibundarkan (~1 km) untuk privasi, nama penjual disingkatkan. Gambar → Cloudinary (tiada Base64 dalam RTDB).
   - Wang barang TIDAK melalui MYRIDERKU (bukan escrow). MYRIDERKU menjana hasil melalui penghantaran Rider
     (pembeli/penjual tempah melalui aliran tempahan sedia ada) — aliran pembayaran sedia ada tidak diubah.
   Simpanan: pasar/items/{id}, pasar/byUser/{uid}/{id}, pasar/threads/{tid} (tid = id_pembeli), pasar/msgs/{tid}/{mid},
             pasar/inbox/{uid}/{tid}, pasar/reports/{id}/{uid}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const UIDRE = /^[A-Za-z0-9_-]{1,128}$/, IDRE = /^[A-Za-z0-9_-]{6,40}$/;
const CATS = ['Elektronik & Telefon', 'Kenderaan & Alat Ganti', 'Perabot & Rumah', 'Fesyen & Pakaian', 'Bayi & Kanak-kanak', 'Hobi & Sukan', 'Buku & Alat Tulis', 'Makanan Buatan Sendiri', 'Pertanian & Kampung', 'Perkakas & Hardware', 'Lain-lain'];
const CONDS = ['baru', 'terpakai'];
/* Iklan klasifikasi (tiada barang fizikal): harga = gaji / sewa / yuran dengan jenis tempoh; tiada "keadaan". */
const KLAS = ['Jawatan Kosong', 'Rumah & Bilik Sewa', 'Hartanah Dijual', 'Kelas & Tuisyen'];
CATS.splice(CATS.length - 1, 0, ...KLAS);
const PT = { bulan: '/bulan', hari: '/hari', jam: '/jam', sekali: '' };
/* Anti-penipuan kerja: majikan sebenar tidak meminta bayaran daripada pencari kerja. */
const JOBSCAM = ['yuran', 'deposit', 'bayar dahulu', 'bayar pendaftaran', 'modal', 'tugasan online', 'task online', 'like dan follow', 'like & follow', 'telegram', 'komisen harian', 'gaji harian tanpa', 'kerja mudah gaji', 'top up', 'topup', 'beli produk dahulu', 'macau', 'kemboja', 'cambodia', 'myanmar', 'luar negara tanpa'];
const BANNED = ['dadah', 'ganja', 'syabu', 'pil kuda', 'senjata', 'pistol', 'senapang', 'peluru', 'bom', 'mercun', 'arak', 'alkohol', 'beer', 'wiski', 'rokok', 'vape', 'cecair vape', 'tembakau', 'ubat tidur', 'antibiotik', 'ubat kuat',
  'kripto', 'bitcoin', 'pelaburan', 'pinjaman', 'ah long', 'akaun bank', 'kad atm', 'ic palsu', 'lesen palsu', 'dokumen', 'pasport', 'akaun facebook', 'akaun shopee', 'akaun game', 'judi', 'loteri', 'nombor ekor',
  'haiwan liar', 'sisik tenggiling', 'gading', 'penyu', 'telur penyu', 'burung liar', 'replika', 'tiruan', 'barang curi', 'susu ibu'];
const MAX_ACTIVE = 10, MAX_NEW = 3, NEW_MS = 7 * 864e5, TTL = 30 * 864e5;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, media = deps.media, screen = deps.screen || (() => {});
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('pasar'));
  const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, ' ').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
  const short = (n) => { const p = String(n || 'Pengguna').trim().split(/\s+/); return (p[0] || 'Pengguna').slice(0, 14) + (p[1] ? ' ' + p[1][0] + '.' : ''); };
  const banned = (t, klas) => { const s = ' ' + String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ') + ' '; return BANNED.find((b) => !(klas && b === 'dokumen') && s.includes(' ' + b + ' ')); };
  const pub = (id, x) => ({ id, t: x.t, d: x.d, p: x.p, pt: x.pt || null, cat: x.cat, cond: x.cond || null, area: x.area, lat: x.lat, lng: x.lng, img: x.img || [], at: x.at, st: x.st, n: x.n, uid: x.uid, since: x.since || null, views: x.views || 0, ejen: x.ejen || undefined, boost: +x.boost > Date.now() || undefined });

  async function who(uid) {
    const [c, r, v, u] = await Promise.all([val('customers/' + uid), val('riders/' + uid), val('vendors/' + uid), val('users/' + uid)]);
    const p = c || r || v || u || {};
    return { name: p.name || p.shopName || p.nama || '', blocked: (c && c.status === 'blocked') || (r && r.suspended === true) || (v && v.suspended === true), role: r ? 'rider' : v ? 'vendor' : 'customer' };
  }
  function realUser(req) {
    const uid = requireAuth(req), t = req.auth && req.auth.token || {};
    if (t.firebase && t.firebase.sign_in_provider === 'anonymous') throw new HttpsError('permission-denied', 'Sila log masuk dengan akaun sebenar (E-mel atau Google) untuk menggunakan Pasar.');
    return uid;
  }
  async function need() { if (!(await on())) throw new HttpsError('failed-precondition', 'Pasar MYRIDERKU belum dibuka.'); }

  const ops = {};
  ops.status = async () => ({ ok: true, enabled: await on(), cats: CATS, conds: CONDS, klas: KLAS, pt: Object.keys(PT), rules: BANNED.length });

  ops.list = async (_uid, d) => {
    if (!(await on())) return { ok: true, enabled: false, items: [] };
    const cat = CATS.includes(d.cat) ? d.cat : null, q = clean(d.q, 60).toLowerCase();
    const snap = await db.ref('pasar/items').orderByChild('at').limitToLast(300).once('value');
    const out = [], now = Date.now();
    snap.forEach((c) => { const x = c.val(); if (x && x.st === 'aktif' && now - (+x.at || 0) < TTL && (!cat || x.cat === cat) && (!q || (x.t + ' ' + x.d + ' ' + x.area).toLowerCase().includes(q))) out.push(pub(c.key, x)); });
    const lat = +d.lat, lng = +d.lng;
    if (Number.isFinite(lat) && Number.isFinite(lng) && d.near) {
      const km = (x) => x.lat == null ? 9999 : Math.hypot((x.lat - lat) * 111, (x.lng - lng) * 111 * Math.cos(lat * Math.PI / 180));
      out.forEach((x) => { x.km = Math.round(km(x) * 10) / 10; }); out.sort((a, b) => a.km - b.km);
    } else out.sort((a, b) => b.at - a.at);
    /* ⭐ Iklan Tonjol (dibayar & disahkan oleh Pasukan Pengesahan) dipaparkan dahulu — maksimum 6 supaya senarai biasa kekal kelihatan. */
    const bo = out.filter((x) => x.boost).slice(0, 6), ids = new Set(bo.map((x) => x.id));
    out.splice(0, out.length, ...bo, ...out.filter((x) => !ids.has(x.id)));
    return { ok: true, enabled: true, items: out.slice(0, 60), cats: CATS };
  };

  ops.get = async (uid, d) => {
    await need();
    const id = String(d.id || ''); if (!IDRE.test(id)) throw new HttpsError('invalid-argument', 'Iklan tidak sah.');
    const x = await val('pasar/items/' + id);
    if (!x || (x.st !== 'aktif' && x.st !== 'terjual' && x.uid !== uid)) throw new HttpsError('not-found', 'Iklan tidak ditemui atau sudah ditarik.');
    db.ref('pasar/items/' + id + '/views').transaction((n) => (+n || 0) + 1).catch(() => {});
    return { ok: true, item: pub(id, x), mine: x.uid === uid };
  };

  ops.create = async (uid, d) => {
    await need();
    const me = await who(uid);
    if (me.blocked) throw new HttpsError('permission-denied', 'Akaun anda disekat.');
    const cat = String(d.cat || ''), klas = KLAS.includes(cat);
    const t = clean(d.t, 70), desc = clean(d.d, 800), p = r2(d.p), cond = klas ? '' : String(d.cond || ''), area = clean(d.area, 40), pt = klas ? String(d.pt || '') : '';
    if (klas && !(pt in PT)) throw new HttpsError('invalid-argument', 'Pilih jenis harga (sebulan / sehari / sejam / sekali).');
    if (t.length < 4) throw new HttpsError('invalid-argument', 'Tajuk terlalu pendek.');
    if (!(p >= 1 && p <= (cat === 'Hartanah Dijual' ? 20000000 : 20000))) throw new HttpsError('invalid-argument', cat === 'Hartanah Dijual' ? 'Harga hartanah mesti hingga RM20 juta.' : 'Harga mesti RM1 hingga RM20,000.');
    if (!CATS.includes(cat) || (!klas && !CONDS.includes(cond))) throw new HttpsError('invalid-argument', 'Kategori atau keadaan tidak sah.');
    if (area.length < 2) throw new HttpsError('invalid-argument', 'Nyatakan kawasan (cth. Kota Bharu).');
    screen(t, 'Tajuk'); screen(desc, 'Penerangan'); screen(area, 'Kawasan');
    const bad = banned(t + ' ' + desc, klas);
    if (bad) throw new HttpsError('invalid-argument', 'Barang ini tidak dibenarkan di Pasar MYRIDERKU ("' + bad + '"). Semak Peraturan Pasar.');
    if (cat === 'Jawatan Kosong') { const low = (t + ' ' + desc).toLowerCase(), j = JOBSCAM.find((w) => low.includes(w)); if (j) throw new HttpsError('invalid-argument', 'Iklan kerja tidak boleh meminta sebarang bayaran, deposit atau tugasan online daripada pencari kerja ("' + j + '"). Majikan sebenar tidak mengenakan bayaran.'); }
    const imgs = Array.isArray(d.img) ? d.img.slice(0, 3) : [];
    if (!imgs.length && cat !== 'Jawatan Kosong') throw new HttpsError('invalid-argument', cat === 'Rumah & Bilik Sewa' ? 'Sertakan sekurang-kurangnya 1 gambar sebenar rumah/bilik.' : 'Sertakan sekurang-kurangnya 1 gambar sebenar barang.');
    const now = Date.now();
    const lock = await tx(db.ref('ratelimit/pasar_' + uid), (last) => (last && now - Number(last) < 60000) ? undefined : now);
    if (!lock.committed) throw new HttpsError('resource-exhausted', 'Tunggu sebentar sebelum mengiklankan barang lain.');
    const mine = (await val('pasar/byUser/' + uid)) || {};
    const ids = Object.keys(mine);
    const xs = await Promise.all(ids.map((i) => val('pasar/items/' + i + '/st')));
    const active = xs.filter((s) => s === 'aktif' || s === 'semak').length;
    const created = Number(await val('pasar/since/' + uid)) || now;
    const cap = now - created < NEW_MS ? MAX_NEW : MAX_ACTIVE;
    if (active >= cap) throw new HttpsError('resource-exhausted', 'Had ' + cap + ' iklan aktif' + (cap === MAX_NEW ? ' untuk akaun baharu (7 hari pertama)' : '') + '. Tandakan iklan lama sebagai Terjual atau tarik dahulu.');
    const id = 'ps' + now.toString(36) + Math.random().toString(36).slice(2, 6);
    const up = [];
    for (let i = 0; i < imgs.length; i++) up.push(await media.upTo(String(imgs[i]), 'myriderku/pasar', id + '_' + i));
    const lat = Number(d.lat), lng = Number(d.lng), hasLoc = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const ej = (cat === 'Rumah & Bilik Sewa' || cat === 'Hartanah Dijual') ? await val('pasarEjen/' + uid) : null;
    if (cat === 'Hartanah Dijual' && !(p >= 1000)) throw new HttpsError('invalid-argument', 'Harga hartanah tidak sah.');
    const item = { uid, n: short(me.name), ...(ej && ej.status === 'lulus' ? { ejen: { ren: ej.ren, agensi: ej.agensi } } : {}), t, d: desc, p, cat, cond, ...(pt ? { pt } : {}), area, img: up.map((u) => u.url), pid: up.map((u) => u.publicId), at: now, st: 'aktif', since: created,
      ...(hasLoc ? { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 } : {}) };
    await db.ref().update({ ['pasar/items/' + id]: item, ['pasar/byUser/' + uid + '/' + id]: now, ['pasar/since/' + uid]: created });
    return { ok: true, id };
  };

  ops.mine = async (uid) => {
    const ids = Object.keys((await val('pasar/byUser/' + uid)) || {});
    const xs = await Promise.all(ids.map((i) => val('pasar/items/' + i)));
    return { ok: true, enabled: await on(), items: xs.map((x, i) => x && pub(ids[i], x)).filter(Boolean).sort((a, b) => b.at - a.at) };
  };

  ops.update = async (uid, d) => {
    const id = String(d.id || ''); if (!IDRE.test(id)) throw new HttpsError('invalid-argument', 'Iklan tidak sah.');
    const x = await val('pasar/items/' + id);
    if (!x || x.uid !== uid) throw new HttpsError('permission-denied', 'Iklan ini bukan milik anda.');
    if (x.st === 'sekat') throw new HttpsError('failed-precondition', 'Iklan ini disekat oleh Pasukan MYRIDERKU.');
    const set = {};
    if (d.st != null) { if (!['aktif', 'terjual', 'tarik'].includes(d.st)) throw new HttpsError('invalid-argument', 'Status tidak sah.'); if (d.st === 'aktif' && x.st === 'semak') throw new HttpsError('failed-precondition', 'Iklan sedang disemak oleh Pasukan Pengesahan.'); set.st = d.st; if (d.st === 'aktif') set.at = Date.now(); }
    if (d.p != null) { const p = r2(d.p); if (!(p >= 1 && p <= 20000)) throw new HttpsError('invalid-argument', 'Harga mesti RM1 hingga RM20,000.'); set.p = p; }
    await db.ref('pasar/items/' + id).update(set);
    return { ok: true };
  };

  ops.report = async (uid, d) => {
    const id = String(d.id || ''), why = clean(d.why, 120);
    if (!IDRE.test(id)) throw new HttpsError('invalid-argument', 'Iklan tidak sah.');
    const x = await val('pasar/items/' + id); if (!x) throw new HttpsError('not-found', 'Iklan tidak ditemui.');
    if (x.uid === uid) throw new HttpsError('failed-precondition', 'Tidak boleh melaporkan iklan sendiri.');
    const fresh = await tx(db.ref('pasar/reports/' + id + '/' + uid), (c) => (c ? undefined : { at: Date.now(), why: why || 'tidak dinyatakan' }));
    if (!fresh.committed) return { ok: true, already: true };
    const r = await tx(db.ref('pasar/items/' + id + '/reports'), (n) => (+n || 0) + 1);
    if ((+r.snapshot.val() || 0) >= 3 && x.st === 'aktif') await db.ref('pasar/items/' + id + '/st').set('semak');
    if (push && push.toAdmins) push.toAdmins({ title: '🚩 Laporan Pasar', body: 'Iklan "' + String(x.t).slice(0, 40) + '" dilaporkan.', url: 'admin-pasar.html', tag: 'pasar-rpt' }, 'pasar').catch(() => {});
    return { ok: true };
  };

  /* ---------- Chat pembeli ↔ penjual (dalam app; tiada nombor telefon) ---------- */
  ops.msg = async (uid, d) => {
    await need();
    const id = String(d.id || ''); if (!IDRE.test(id)) throw new HttpsError('invalid-argument', 'Iklan tidak sah.');
    const x = await val('pasar/items/' + id);
    if (!x || x.st === 'sekat' || x.st === 'tarik') throw new HttpsError('failed-precondition', 'Iklan tidak lagi aktif.');
    const buyer = x.uid === uid ? String(d.buyer || '') : uid;
    if (!UIDRE.test(buyer) || buyer === x.uid) throw new HttpsError('invalid-argument', 'Perbualan tidak sah.');
    const text = clean(d.text, 400); if (text.length < 1) throw new HttpsError('invalid-argument', 'Tulis mesej.');
    screen(text, 'Mesej');
    const tid = id + '_' + buyer, now = Date.now();
    const lock = await tx(db.ref('ratelimit/pasarmsg_' + uid), (last) => (last && now - Number(last) < 1200) ? undefined : now);
    if (!lock.committed) throw new HttpsError('resource-exhausted', 'Perlahan sedikit.');
    if (x.uid !== uid) { const th = await val('pasar/threads/' + tid); if (!th) { const me = await who(uid); if (me.blocked) throw new HttpsError('permission-denied', 'Akaun anda disekat.'); } }
    const meName = short((await who(uid)).name);
    const other = uid === x.uid ? buyer : x.uid;
    await db.ref('pasar/msgs/' + tid).push({ from: uid, text, at: now });
    const sum = { item: id, t: String(x.t).slice(0, 60), img: (x.img || [])[0] || '', last: text.slice(0, 80), at: now, buyer, seller: x.uid };
    await db.ref().update({ ['pasar/threads/' + tid]: sum, ['pasar/inbox/' + uid + '/' + tid]: Object.assign({ unread: 0, with: other === x.uid ? x.n : null }, sum),
      ['pasar/inbox/' + other + '/' + tid + '/at']: now, ['pasar/inbox/' + other + '/' + tid + '/last']: text.slice(0, 80), ['pasar/inbox/' + other + '/' + tid + '/item']: id,
      ['pasar/inbox/' + other + '/' + tid + '/t']: sum.t, ['pasar/inbox/' + other + '/' + tid + '/img']: sum.img, ['pasar/inbox/' + other + '/' + tid + '/buyer']: buyer, ['pasar/inbox/' + other + '/' + tid + '/seller']: x.uid,
      ['pasar/inbox/' + other + '/' + tid + '/with']: meName });
    await db.ref('pasar/inbox/' + other + '/' + tid + '/unread').transaction((n) => (+n || 0) + 1);
    if (push && push.toUser) push.toUser(other, null, { title: '🛍️ ' + meName + ' · ' + String(x.t).slice(0, 30), body: text.slice(0, 90), url: 'pasar.html?t=' + encodeURIComponent(tid), tag: 'pasar-' + tid, img: sum.img || null, acts: [{ t: '💬 Balas', u: 'pasar.html?t=' + encodeURIComponent(tid) }] }).catch(() => {});
    return { ok: true, tid };
  };
  ops.thread = async (uid, d) => {
    const tid = String(d.tid || ''); const m = /^([A-Za-z0-9_-]{6,40})_([A-Za-z0-9_-]{1,128})$/.exec(tid);
    if (!m) throw new HttpsError('invalid-argument', 'Perbualan tidak sah.');
    const x = await val('pasar/items/' + m[1]);
    if (!x || (uid !== m[2] && uid !== x.uid)) throw new HttpsError('permission-denied', 'Perbualan ini bukan milik anda.');
    const snap = await db.ref('pasar/msgs/' + tid).orderByKey().limitToLast(100).once('value');
    const msgs = []; snap.forEach((c) => { const v = c.val(); msgs.push({ me: v.from === uid, text: v.text, at: v.at }); });
    await db.ref('pasar/inbox/' + uid + '/' + tid + '/unread').set(0);
    return { ok: true, tid, item: pub(m[1], x), seller: uid === x.uid, msgs };
  };
  ops.inbox = async (uid) => {
    const all = (await val('pasar/inbox/' + uid)) || {};
    const list = Object.entries(all).map(([tid, x]) => Object.assign({ tid }, x)).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 50);
    return { ok: true, items: list, unread: list.reduce((a, x) => a + (+x.unread || 0), 0) };
  };

  /* ---------- Admin ---------- */
  /* 🏡 Ejen Hartanah: mohon lencana "Ejen Berdaftar" (No. REN/REA/PEA disemak oleh Pasukan Pengesahan dengan daftar rasmi LPPEH secara manual). */
  ops.ejen = async (uid, d) => {
    await need();
    const nama = clean(d.nama, 60), ren = clean(d.ren, 20).toUpperCase().replace(/\s+/g, ''), agensi = clean(d.agensi, 80);
    if (nama.length < 3 || agensi.length < 3) throw new HttpsError('invalid-argument', 'Isi nama penuh dan nama agensi.');
    if (!/^(REN|REA|PEA|E)\d{3,6}$/.test(ren)) throw new HttpsError('invalid-argument', 'No. pendaftaran tidak sah (cth: REN 12345, REA 1234, PEA 123).');
    if (d.setuju !== true) throw new HttpsError('invalid-argument', 'Sila sahkan maklumat adalah benar.');
    const cur = await val('pasarEjen/' + uid);
    if (cur && cur.status === 'lulus') throw new HttpsError('failed-precondition', 'Anda sudah disahkan sebagai Ejen Berdaftar.');
    await db.ref('pasarEjen/' + uid).set({ nama, ren, agensi, status: 'menunggu', at: Date.now() });
    if (push && push.toAdmins) push.toAdmins({ title: '🏡 Permohonan Ejen Hartanah', body: nama + ' · ' + ren + ' · ' + agensi, url: 'admin-pasar.html', tag: 'ejen' }, 'ejen').catch(() => {});
    return { ok: true };
  };
  ops.ejenSaya = async (uid) => { const e = await val('pasarEjen/' + uid); return { ok: true, ejen: e ? { status: e.status, ren: e.ren, agensi: e.agensi, sebab: e.sebab || null } : null }; };
  ops.admin = async (uid, d, req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    if (d.act === 'ejen_list') { const all = (await val('pasarEjen')) || {}; return { ok: true, list: Object.entries(all).map(([u, e]) => Object.assign({ uid: u }, e)).sort((a, b) => (a.status === 'menunggu' ? -1 : 0) - (b.status === 'menunggu' ? -1 : 0) || b.at - a.at).slice(0, 200) }; }
    if (d.act === 'ejen_set') {
      const u = String(d.uid || ''); if (!UIDRE.test(u) || !(await val('pasarEjen/' + u))) throw new HttpsError('not-found', 'Permohonan tidak ditemui.');
      if (!['lulus', 'tolak'].includes(d.st)) throw new HttpsError('invalid-argument', 'Keputusan tidak sah.');
      await db.ref('pasarEjen/' + u).update({ status: d.st, sebab: d.st === 'tolak' ? clean(d.note, 160) : null, by: uid, doneAt: Date.now() });
      await db.ref('adminLogs').push({ type: 'pasar_ejen_' + d.st, id: u, by: uid, at: Date.now() });
      if (push && push.toUser) push.toUser(u, null, { title: d.st === 'lulus' ? '✅ Anda kini Ejen Berdaftar di Pasar' : 'Permohonan Ejen Hartanah ditolak', body: d.st === 'lulus' ? 'Iklan hartanah baharu anda akan memaparkan lencana Ejen Berdaftar.' : clean(d.note, 100), url: 'pasar.html', tag: 'ejen' }).catch(() => {});
      return { ok: true };
    }
    if (d.act === 'penjual') {   // 👤 Admin: profil penjual Pasar — BACA SAHAJA (tiada tulisan)
      const u = String(d.uid || ''); if (!UIDRE.test(u)) throw new HttpsError('invalid-argument', 'Penjual tidak sah.');
      const [c, r, v, ej, mine, since] = await Promise.all(['customers/', 'riders/', 'vendors/', 'pasarEjen/', 'pasar/byUser/', 'pasar/since/'].map((x) => val(x + u)));
      const ids = Object.keys(mine || {}).filter((k) => IDRE.test(k)).slice(0, 100);
      const items = (await Promise.all(ids.map(async (k) => { const x = await val('pasar/items/' + k); return x ? Object.assign(pub(k, x), { reports: +x.reports || 0, rev: x.rev || null }) : null; }))).filter(Boolean).sort((a, b) => b.at - a.at);
      const S = (x, n) => (x == null || x === '' ? null : String(x).slice(0, n || 80)), C = c || {}, R = r || {}, Vd = v || {};
      const cnt = (st) => items.filter((i) => i.st === st).length;
      return { ok: true, uid: u, name: S(C.name || R.name || Vd.name), phone: S(C.phone || R.phone || Vd.phone, 20), email: S(C.email || R.email || Vd.email, 120), shop: S(Vd.shop, 60),
        roles: [c && 'Pelanggan', r && 'Rider', v && 'Vendor'].filter(Boolean), blocked: !!(C.status === 'blocked' || R.suspended || Vd.suspended), since: since || null,
        ejen: ej ? { status: ej.status, ren: ej.ren || null, agensi: ej.agensi || null } : null,
        stat: { n: items.length, aktif: cnt('aktif'), semak: cnt('semak'), sekat: cnt('sekat'), laporan: items.reduce((a, i) => a + i.reports, 0), views: items.reduce((a, i) => a + (+i.views || 0), 0) }, items: items.slice(0, 30) };
    }
    if (d.act === 'pembeli') {   // 👥 Admin: senarai & profil pembeli Pasar (yang menghubungi penjual) — BACA SAHAJA; kandungan mesej peribadi TIDAK dipaparkan
      const S = (x, n) => (x == null || x === '' ? null : String(x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').slice(0, n || 80));
      const whoA = async (u) => { const [c, r, v] = await Promise.all(['customers/', 'riders/', 'vendors/'].map((x) => val(x + u))); const C = c || {}, R = r || {}, Vd = v || {};
        return { name: S(C.name || R.name || Vd.name, 60), phone: S(C.phone || R.phone || Vd.phone, 20), email: S(C.email || R.email || Vd.email, 120), roles: [c && 'Pelanggan', r && 'Rider', v && 'Vendor'].filter(Boolean), blocked: !!(C.status === 'blocked' || R.suspended || Vd.suspended) }; };
      const TH = (await val('pasar/threads')) || {}, rows = Object.entries(TH).filter(([, t]) => t && UIDRE.test(String(t.buyer || '')));
      const want = String(d.uid || '');
      if (!want) {
        const g = {}; rows.forEach(([, t]) => { const a = g[t.buyer] = g[t.buyer] || { uid: t.buyer, n: 0, sellers: new Set(), last: 0 }; a.n++; a.sellers.add(t.seller); a.last = Math.max(a.last, +t.at || 0); });
        const list = Object.values(g).map((a) => ({ uid: a.uid, n: a.n, penjual: a.sellers.size, last: a.last })).sort((a, b) => b.last - a.last).slice(0, 150);
        await Promise.all(list.map(async (a) => Object.assign(a, await whoA(a.uid))));
        return { ok: true, total: Object.keys(g).length, list };
      }
      if (!UIDRE.test(want)) throw new HttpsError('invalid-argument', 'Pembeli tidak sah.');
      const mine = rows.filter(([, t]) => t.buyer === want).sort((a, b) => (+b[1].at || 0) - (+a[1].at || 0)).slice(0, 40), nm = {};
      const sellerName = async (u) => { if (!(u in nm)) nm[u] = short((await whoA(u)).name || '') || '-'; return nm[u]; };
      const sembang = await Promise.all(mine.map(async ([tid, t]) => { const [it, m] = await Promise.all([val('pasar/items/' + t.item), val('pasar/msgs/' + tid)]); const ms = Object.values(m || {});
        return { item: t.item, t: S(t.t, 60), img: S(t.img, 300), harga: it ? +it.p || 0 : null, st: it ? it.st : 'dipadam', penjual: await sellerName(t.seller), seller: t.seller, mesej: ms.length, dariPembeli: ms.filter((x) => x && x.from === want).length, at: +t.at || 0 }; }));
      const RP = (await val('pasar/reports')) || {}, lapor = [];
      for (const [id, byU] of Object.entries(RP)) if (byU && byU[want]) lapor.push({ id, at: +byU[want].at || 0, why: S(byU[want].why, 80) });
      await Promise.all(lapor.map(async (l) => { l.t = S(await val('pasar/items/' + l.id + '/t'), 60) || '(iklan dipadam)'; }));
      lapor.sort((a, b) => b.at - a.at);
      return { ok: true, uid: want, who: await whoA(want), stat: { sembang: mine.length, penjual: new Set(mine.map(([, t]) => t.seller)).size, lapor: lapor.length }, sembang, lapor: lapor.slice(0, 20) };
    }
    if (d.act === 'decide') {
      const id = String(d.id || ''); if (!IDRE.test(id)) throw new HttpsError('invalid-argument', 'Iklan tidak sah.');
      if (!['sekat', 'aktif'].includes(d.st)) throw new HttpsError('invalid-argument', 'Keputusan tidak sah.');
      await db.ref('pasar/items/' + id).update({ st: d.st, rev: { by: uid, at: Date.now(), note: clean(d.note, 160) } });
      await db.ref('adminLogs').push({ type: 'pasar_' + d.st, id, by: uid, at: Date.now() });
      const x = await val('pasar/items/' + id);
      if (x && push && push.toUser) push.toUser(x.uid, null, { title: d.st === 'sekat' ? '⛔ Iklan Pasar disekat' : '✅ Iklan Pasar dipulihkan', body: String(x.t).slice(0, 50) + (d.note ? ' — ' + clean(d.note, 80) : ''), url: 'pasar.html?mine=1', tag: 'pasar-adm' }).catch(() => {});
      return { ok: true };
    }
    const snap = await db.ref('pasar/items').orderByChild('at').limitToLast(300).once('value');
    const out = []; snap.forEach((c) => { const x = c.val(); if (x && (d.filter === 'semua' || x.st === 'semak' || (+x.reports || 0) > 0)) out.push(Object.assign(pub(c.key, x), { reports: +x.reports || 0, rev: x.rev || null })); });
    out.sort((a, b) => (b.st === 'semak') - (a.st === 'semak') || b.reports - a.reports || b.at - a.at);
    return { ok: true, enabled: await on(), items: out.slice(0, 100) };
  };

  const api = {};
  api.pasar = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'status' || op === 'list') return ops[op](null, d);
    if (op === 'admin') return ops.admin(requireAuth(req), d, req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const uid = (op === 'create' || op === 'msg' || op === 'ejen') ? realUser(req) : requireAuth(req);
    return ops[op](uid, d);
  };
  return { api, CATS, BANNED };
};
