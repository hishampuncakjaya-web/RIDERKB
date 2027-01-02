/* MYRIDERKU — 🛠️ Servis Rumah (tukang paip, elektrik, aircond, cuci rumah, dll.). Suis: servisRumah (lalai MATI).
   Prinsip (tiada backend berganda, aliran bayaran tidak berubah):
   - Penyedia = Vendor DILULUSKAN yang memohon status penyedia servis (kategori + sijil pilihan) → Admin lulus.
   - Penyedia senaraikan servis berharga tetap (sekali / sejam / seunit). Markup MYRIDERKU KEKAL max(RM1,10%) (priceCart sedia ada).
   - Tempahan melalui createMarketplaceOrder SEDIA ADA tanpa penghantaran (vorders, K1 bayar dahulu, escrow, settlement sama).
     Fasa 1: BAYAR ONLINE sahaja, tiada baucar. Slot 08:00–22:00, 2 jam hingga 30 hari ke hadapan. Alamat pelanggan ≤ 40 km.
   - Kerja siap: aliran "Siap" kedai sedia ada (gambar bukti bila Cloudinary aktif) → pelanggan sahkan.
   Nod: svcS/{uid}, smenu/{v}/{id}. Semua tulisan melalui pelayan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const CATS = ['Paip & air', 'Elektrik & wayar', 'Aircond', 'Cuci rumah', 'Baiki & tukang kayu', 'Cat & renovasi kecil', 'Kebun & rumput', 'Urut & spa', 'Kenderaan (di rumah)', 'Lain-lain'];
/* 🎪 Sewa Barang Kenduri: guna aliran sama (penyedia disahkan, bayar online dahulu, escrow sedia ada). Harga semajlis; penyedia hantar, pasang & ambil semula. */
const SEWA = ['Sewa: Khemah & kanopi', 'Sewa: Kerusi & meja', 'Sewa: Peralatan dapur & katering', 'Sewa: Pelamin & hiasan', 'Sewa: PA system & pentas', 'Sewa: Lain-lain'];
CATS.push(...SEWA);
const isSewa = (c) => SEWA.includes(c);
const UNIT = { sekali: 'sekali', sejam: 'sejam', seunit: 'seunit', semajlis: 'semajlis' };
const MAX_ITEMS = 40, MAXKM = 40, H = 36e5;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const VID = /^[A-Za-z0-9_-]{6,128}$/;
const custP = (p) => r2(p + Math.max(1, r2(p * 0.10)));
function hav(a, b, c, d) { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
function slotLabel(at) { const d = new Date(at + 8 * H); return d.toISOString().slice(0, 10).split('-').reverse().join('/') + ' ' + d.toISOString().slice(11, 16); }

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, media, push } = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('servisRumah');
  const needOn = async () => { if (!(await on())) throw new HttpsError('failed-precondition', 'Servis Rumah belum dibuka.'); };
  const realUser = (req) => { const uid = requireAuth(req); const p = req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; if (p === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar atau log masuk dengan akaun sebenar.'); return uid; };
  async function provider(uid) {
    const [b, v] = await Promise.all([val('svcS/' + uid), val('vendors/' + uid)]);
    return (b && b.status === 'lulus' && v && v.approved === true && !v.suspended && !v.archived) ? { b, v } : null;
  }
  const itemOut = (id, m) => ({ id, n: m.n, cat: m.cat, unit: m.unit, p: custP(m.p), desc: m.desc || '', img: m.img || null, mq: isSewa(m.cat) ? 300 : 10 });

  /* Dipanggil createMarketplaceOrder bila d.servis. Pulang menu sintetik (harga tetap penyedia) untuk priceCart sedia ada. */
  async function forOrder({ vendorUid, items, pay, voucher, sv }) {
    await needOn();
    if (!(await provider(vendorUid))) throw new HttpsError('failed-precondition', 'Penyedia servis ini tidak aktif.');
    if (pay !== 'online') throw new HttpsError('failed-precondition', 'Tempahan servis perlu dibayar dahulu (Bayar Online).');
    if (voucher) throw new HttpsError('failed-precondition', 'Baucar tidak boleh digunakan untuk tempahan servis.');
    const x = sv || {}, at = Math.round(+x.at), now = Date.now(), hr = new Date(at + 8 * H).getUTCHours();
    if (!(at >= now + 2 * H && at <= now + 30 * 24 * H)) throw new HttpsError('invalid-argument', 'Pilih masa sekurang-kurangnya 2 jam dari sekarang dan tidak lebih 30 hari.');
    if (hr < 8 || hr >= 22) throw new HttpsError('invalid-argument', 'Masa servis antara 8:00 pagi hingga 10:00 malam.');
    const alamat = s(x.alamat, 200), lat = +x.lat, lng = +x.lng;
    if (alamat.length < 8) throw new HttpsError('invalid-argument', 'Tulis alamat penuh tempat servis.');
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpsError('invalid-argument', 'Lokasi tempat servis tidak sah. Tekan "Guna lokasi saya".');
    const shop = (await val('vshops/' + vendorUid)) || {};
    if (shop.lat != null && hav(lat, lng, +shop.lat, +shop.lng) > MAXKM) throw new HttpsError('failed-precondition', 'Lokasi anda di luar kawasan servis penyedia ini (maks ' + MAXKM + ' km).');
    const sm = (await val('smenu/' + vendorUid)) || {}, menu = {}; let nSewa = 0, nAll = 0;
    for (const it of Object.values(items || {})) {
      const k = s(it && it.id, 40), m = sm[k], q = Math.round(+(it && it.q));
      if (!m || m.on === false) throw new HttpsError('failed-precondition', 'Servis tidak lagi tersedia. Sila semak semula.');
      const mq = isSewa(m.cat) ? 300 : 10; nAll++; if (mq > 10) nSewa++;
      if (!(q >= 1 && q <= mq)) throw new HttpsError('invalid-argument', 'Kuantiti 1 hingga ' + mq + ' bagi "' + m.n + '".');
      menu[k] = { n: m.n + ' (' + m.unit + ')', p: m.p, on: true };
    }
    if (!Object.keys(menu).length) throw new HttpsError('invalid-argument', 'Pilih sekurang-kurangnya satu servis.');
    return { menu, maxQ: nSewa ? 300 : 10, sv: Object.assign({ at, label: slotLabel(at), alamat, lat, lng, nota: s(x.nota, 200) }, nSewa === nAll ? { sewa: true } : {}) };
  }

  const api = {};
  api.servis = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await on(), cats: CATS, unit: Object.keys(UNIT) };
    if (op.startsWith('a_')) {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const by = req.auth.uid;
      if (op === 'a_senarai') {
        const st = ['menunggu', 'lulus', 'tolak', 'gantung'].includes(d.status) ? d.status : 'menunggu';
        const all = (await db.ref('svcS').orderByChild('status').equalTo(st).limitToLast(100).once('value')).val() || {}, list = [];
        for (const [u, b] of Object.entries(all)) { const v = (await val('vendors/' + u)) || {}; list.push({ uid: u, nama: b.nama, kat: b.kat || [], doc: b.doc || null, tel: b.tel || '', at: b.at, sebab: b.sebab || null, kedai: s(v.shop || v.name, 60), servis: Object.keys((await val('smenu/' + u)) || {}).length }); }
        return { ok: true, list: list.sort((a, b) => b.at - a.at) };
      }
      if (op === 'a_penyewa') {   // 👤 Admin: senarai & profil penyewa (pelanggan Sewa Kenduri) — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const want = s(d.uid, 128); if (want && !VID.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const P = (await val('svcS')) || {}, rows = [], ST = (x) => /selesai|done|delivered|completed/i.test(x) ? 'selesai' : /batal|cancel|reject|tolak/i.test(x) ? 'batal' : 'aktif';
        await Promise.all(Object.keys(P).filter((v) => VID.test(v)).map(async (v) => { const vo = (await val('vorders/' + v)) || {};
          for (const [id, o] of Object.entries(vo)) if (o && o.servis && o.servis.sewa && o.customerUid && (!want || o.customerUid === want))
            rows.push({ id, v, uid: o.customerUid, at: +o.createdAt || +o.at || 0, total: r2(+o.total || 0), st: ST(String(o.status || '')), status: s(o.status, 30), slot: s(o.servis.label, 60), alamat: s(o.servis.alamat, 200), penyedia: s(P[v].nama, 60) }); }));
        const R = (a) => r2(a.reduce((n, x) => n + x.total, 0)), who = async (u) => { const [c, r, vv] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, Rr = r || {}, V0 = vv || {};
          return { name: s(C.name || Rr.name || V0.name, 60) || null, phone: s(C.phone || Rr.phone || V0.phone, 20) || null, email: s(C.email || Rr.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
        if (!want) {
          const g = {}; rows.forEach((x) => { const a = g[x.uid] = g[x.uid] || { uid: x.uid, xs: [] }; a.xs.push(x); });
          const list = Object.values(g).map((a) => ({ uid: a.uid, n: a.xs.length, rm: R(a.xs), selesai: a.xs.filter((x) => x.st === 'selesai').length, batal: a.xs.filter((x) => x.st === 'batal').length, last: Math.max(...a.xs.map((x) => x.at)) }))
            .sort((a, b) => b.last - a.last).slice(0, 150);
          await Promise.all(list.map(async (a) => Object.assign(a, await who(a.uid))));
          return { ok: true, total: Object.keys(g).length, list };
        }
        rows.sort((a, b) => b.at - a.at);
        return { ok: true, uid: want, who: await who(want), n: rows.length, rm: R(rows), selesai: rows.filter((x) => x.st === 'selesai').length, batal: rows.filter((x) => x.st === 'batal').length,
          penyedia: [...new Set(rows.map((x) => x.penyedia))].length, sejarah: rows.slice(0, 30).map(({ id, at, total, status, slot, alamat, penyedia }) => ({ id, at, total, status, slot, alamat, penyedia })) };
      }
      const u = s(d.uid, 128), b = VID.test(u) ? await val('svcS/' + u) : null;
      if (!b) throw new HttpsError('not-found', 'Penyedia tidak ditemui.');
      if (op === 'a_profil') {   // 👤 Admin: profil penyedia servis — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const [v, sh, sm, vo] = await Promise.all([val('vendors/' + u), val('vshops/' + u), val('smenu/' + u), val('vorders/' + u)]);
        const V0 = v || {}, S0 = sh || {}, O = Object.values(vo || {}).filter((o) => o && o.servis);
        const items = Object.entries(sm || {}).filter(([, m]) => m && typeof m === 'object').map(([k, m]) => Object.assign(itemOut(k, m), { pv: r2(+m.p || 0), on: m.on !== false }));
        return { ok: true, uid: u, status: b.status, nama: b.nama || '', kat: b.kat || [], tel: b.tel || '', doc: b.doc || null, at: b.at || 0, sebab: b.sebab || null,
          pemilik: s(V0.name, 60), kedai: s(V0.shop || S0.name, 60), phone: s(V0.phone, 20), email: s(V0.email, 120), addr: s(S0.addr, 160), lat: S0.lat == null ? null : +S0.lat, lng: S0.lng == null ? null : +S0.lng,
          vendorOk: V0.approved === true && !V0.suspended && !V0.archived, items,
          tempahan: { n: O.length, selesai: O.filter((o) => /selesai|done|delivered|completed/i.test(String(o.status || ''))).length, batal: O.filter((o) => /batal|cancel/i.test(String(o.status || ''))).length } };
      }
      const sebab = s(d.sebab, 200);
      if (op === 'a_lulus') { if (b.status === 'lulus') throw new HttpsError('failed-precondition', 'Sudah diluluskan.'); await db.ref('svcS/' + u).update({ status: 'lulus', by, doneAt: now, sebab: null }); }
      else if (op === 'a_tolak' || op === 'a_gantung') { if (sebab.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan sebab.'); await db.ref('svcS/' + u).update({ status: op === 'a_tolak' ? 'tolak' : 'gantung', by, doneAt: now, sebab }); }
      else throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
      await db.ref('adminAudit').push({ at: now, by, action: 'servis_' + op.slice(2), ref: u, note: sebab || null });
      if (push) push.toUser(u, ['vendor'], { title: op === 'a_lulus' ? '🛠️ Anda kini Penyedia Servis disahkan' : 'Status penyedia servis', body: op === 'a_lulus' ? 'Tambah servis anda di halaman Servis Rumah.' : sebab, url: 'servis.html#penyedia', tag: 'servis' }).catch(() => {});
      return { ok: true };
    }
    await needOn();
    if (op === 'senarai') {
      const sewa = d.jenis === 'sewa', cat = CATS.includes(d.cat) && isSewa(d.cat) === sewa ? d.cat : '', lat = +d.lat, lng = +d.lng, geo = Number.isFinite(lat) && Number.isFinite(lng);
      const all = (await db.ref('svcS').orderByChild('status').equalTo('lulus').limitToLast(300).once('value')).val() || {}, list = [];
      await Promise.all(Object.entries(all).map(async ([u, b]) => {
        const [v, sh, sm] = await Promise.all([val('vendors/' + u), val('vshops/' + u), val('smenu/' + u)]);
        if (!v || v.approved !== true || v.suspended || v.archived) return;
        const items = Object.values(sm || {}).filter((m) => m.on !== false && isSewa(m.cat) === sewa && (!cat || m.cat === cat));
        if (!items.length) return;
        const km = geo && sh && sh.lat != null ? hav(lat, lng, +sh.lat, +sh.lng) : null;
        if (km != null && km > MAXKM) return;
        list.push({ v: u, nama: b.nama, kat: b.kat || [], img: (sh && sh.img) || null, km: km == null ? null : Math.round(km * 10) / 10, dari: Math.min(...items.map((m) => custP(m.p))), n: items.length, rating: sh && sh.rating || null });
      }));
      return { ok: true, cats: CATS.filter((c) => isSewa(c) === sewa), list: list.sort((a, b) => (a.km == null ? 999 : a.km) - (b.km == null ? 999 : b.km)).slice(0, 60) };
    }
    if (op === 'kedai') {
      const v = s(d.v, 128); if (!VID.test(v) || !(await provider(v))) throw new HttpsError('not-found', 'Penyedia tidak ditemui.');
      const [b, sh, sm] = await Promise.all([val('svcS/' + v), val('vshops/' + v), val('smenu/' + v)]);
      return { ok: true, v, nama: b.nama, kat: b.kat || [], addr: s(sh && sh.addr, 160), img: (sh && sh.img) || null, items: Object.entries(sm || {}).filter(([, m]) => m.on !== false).map(([id, m]) => itemOut(id, m)) };
    }
    const uid = realUser(req);
    if (op === 'saya') {
      const b = await val('svcS/' + uid), v = await val('vendors/' + uid);
      const sm = (await val('smenu/' + uid)) || {};
      return { ok: true, vendor: !!(v && v.approved === true), status: b ? b.status : null, sebab: b && b.sebab || null, nama: b && b.nama || '', kat: b && b.kat || [], items: Object.entries(sm).map(([id, m]) => Object.assign({ id, on: m.on !== false, pv: m.p }, itemOut(id, m))) };
    }
    if (op === 'daftar') {
      const v = await val('vendors/' + uid);
      if (!v || v.approved !== true) throw new HttpsError('failed-precondition', 'Daftar dan dapatkan kelulusan sebagai Vendor dahulu (app Vendor), kemudian mohon di sini.');
      const cur = await val('svcS/' + uid);
      if (cur && ['menunggu', 'lulus'].includes(cur.status)) throw new HttpsError('failed-precondition', cur.status === 'lulus' ? 'Anda sudah disahkan.' : 'Permohonan anda sedang disemak.');
      const nama = s(d.nama, 60), kat = (Array.isArray(d.kat) ? d.kat : []).filter((k) => CATS.includes(k)).slice(0, 5), tel = s(d.tel, 20);
      if (nama.length < 3) throw new HttpsError('invalid-argument', 'Nama perniagaan servis diperlukan.');
      if (!kat.length) throw new HttpsError('invalid-argument', 'Pilih sekurang-kurangnya satu kategori servis.');
      if (tel.replace(/\D/g, '').length < 9) throw new HttpsError('invalid-argument', 'No. telefon perniagaan diperlukan.');
      if (d.setuju !== true) throw new HttpsError('failed-precondition', 'Sila bersetuju dengan syarat penyedia servis.');
      const rec = { status: 'menunggu', nama, kat, tel, at: now };
      if (d.doc && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.doc))) rec.doc = (await media.upTo(String(d.doc), 'myriderku/servis-sijil', uid)).url;
      await db.ref('svcS/' + uid).set(rec);
      if (push) push.toAdmins({ title: '🛠️ Permohonan penyedia servis', body: nama + ' · ' + kat.join(', '), url: 'admin-servis.html', tag: 'servis' }, 'servis').catch(() => {});
      return { ok: true, status: 'menunggu' };
    }
    if (op === 'item' || op === 'itemOff') {
      if (!(await provider(uid))) throw new HttpsError('failed-precondition', 'Hanya penyedia servis yang disahkan.');
      if (op === 'itemOff') { const k = s(d.id, 40); if (!/^[a-z0-9_]{3,40}$/.test(k)) throw new HttpsError('invalid-argument', 'ID tidak sah.'); await db.ref('smenu/' + uid + '/' + k + '/on').set(d.on === true); return { ok: true }; }
      const n = s(d.n, 60), cat = CATS.includes(d.cat) ? d.cat : null, unit = UNIT[d.unit] || null, p = r2(d.p);
      if (n.length < 3) throw new HttpsError('invalid-argument', 'Nama servis diperlukan (cth: Cuci aircond 1HP).');
      if (!cat || !unit) throw new HttpsError('invalid-argument', 'Pilih kategori dan unit harga.');
      if (!(p >= 10 && p <= 3000)) throw new HttpsError('invalid-argument', 'Harga servis RM10 hingga RM3000.');
      const cur = (await val('smenu/' + uid)) || {};
      let k = s(d.id, 40);
      if (!/^[a-z0-9_]{3,40}$/.test(k) || !cur[k]) { if (Object.keys(cur).length >= MAX_ITEMS) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX_ITEMS + ' servis.'); k = 's' + now.toString(36); }
      const rec = { n, cat, unit, p, desc: s(d.desc, 300), on: true, at: now };
      if (d.img && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.img))) rec.img = (await media.upTo(String(d.img), 'myriderku/servis', uid + '_' + k)).url;
      else if (cur[k] && cur[k].img) rec.img = cur[k].img;
      await db.ref('smenu/' + uid + '/' + k).set(rec);
      return { ok: true, id: k };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forOrder, CATS, SEWA };
};
module.exports.custP = custP;
