/* MYRIDERKU — 🛍️ Tolong Belikan (dibina di atas servis "Beli Barang / Pasar" sedia ada). Suis: tolongBelikan (lalai MATI).
   - Pelanggan: kedai (mana-mana, termasuk yang belum di MYRIDERKU), senarai belian (1–20 baris), HAD BELANJA (RM10–300),
     dan pilihan jika barang tiada (tanya / ganti setara / jangan beli).
   - Harga barang dibayar TUNAI kepada Rider ikut resit (sama seperti aliran Beli Barang sedia ada). Had belanja = itemEst,
     jadi wallet Rider dikunci sekurang-kurangnya tambang + had (escrow sedia ada). Tambang, komisen, wallet & settlement TIDAK berubah.
   - Rider: ambil gambar resit + isi jumlah (≤ had). Pelanggan dimaklumkan (notis bergambar resit) & nampak di skrin jejak.
   - Kedai yang kerap dibeli direkod (tbKedai) → calon Jemput Peniaga untuk Admin.
   Callable tolong: info (awam) · resit (Rider ditugaskan) · lihat (pemilik pesanan / Rider) · a_kedai (Admin).

   💳 BAYAR DAHULU (suis tolongBayarDahulu, lalai MATI — Keputusan Pengasas Dis 2026: tiada pihak teraniaya):
   1. Pelanggan bayar ke MYRIDERKU (Transfer/QR/FPX): upah penghantaran + HAD BELANJA (tolak kredit baki jika ada).
      Tawaran Rider hanya selepas bayaran disahkan (aliran K1 sedia ada). Tiada tunai bertukar tangan.
   2. Rider beli guna wang sendiri ≤ had, hantar resit bergambar (wajib sebelum tanda Selesai).
   3. Selepas Selesai: pelanggan "Sahkan barang diterima" ATAU automatik selepas 30 minit tanpa aduan
      → wallet Rider +jumlah resit (bayaran balik barang; upah ikut settleDelivery sedia ada, formula TIDAK berubah)
      → baki (had − resit) menjadi KREDIT pelanggan (ditolak automatik pada Tolong Belikan seterusnya; boleh minta pulang ke bank).
   4. Aduan dalam 30 minit (barang tak sama / tak cukup) → wang dibekukan; Pasukan Pengesahan putuskan jumlah kepada Rider,
      selebihnya menjadi kredit pelanggan. Semua entri ledger ID tetap (selamat diulang). */
'use strict';
const { sekali } = require('./lib/tx');
const { HttpsError } = require('firebase-functions/v2/https');

const SVC = 'Beli Barang / Pasar';
const GANTI = { tanya: 'Telefon saya dahulu', ganti: 'Ganti jenama setara (harga hampir sama)', jangan: 'Jangan beli jika tiada' };
const HAD_MIN = 10, HAD_MAX = 300, MAX_LINES = 20;
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const keyOf = (n) => s(n, 80).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const ACTIVE = ['diterima', 'diambil'];
const TUNGGU_MS = 30 * 60e3;   // Keputusan Pengasas: 30 minit
const L = require('./lib/ledger');
const sen = (rm) => Math.round((Number(rm) || 0) * 100);

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, media, push } = deps || {};
  const on = () => feat.isOn('tolongBelikan');
  const dahulu = () => feat.isOn('tolongBayarDahulu');
  const val = async (p) => (await db.ref(p).once('value')).val();

  /** createCustomerOrder: null jika bukan servis ini / suis MATI. Baling ralat jelas jika borang tidak lengkap. */
  async function forOrder(src, service, pay, uid) {
    if (service !== SVC || !(await on())) return null;
    const t = src && src.tb;
    if (!t || typeof t !== 'object') throw new HttpsError('invalid-argument', 'Isi borang Tolong Belikan (kedai, senarai & had belanja).');
    const kedai = s(t.kedai, 80);
    if (kedai.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan nama kedai / tempat membeli.');
    const list = (Array.isArray(t.list) ? t.list : Object.values(t.list || {})).map((x) => ({ n: s(x && x.n, 60), q: s(x && x.q, 20) })).filter((x) => x.n.length >= 2);
    if (!list.length || list.length > MAX_LINES) throw new HttpsError('invalid-argument', 'Senarai belian mesti 1 hingga ' + MAX_LINES + ' barang.');
    const had = r2(t.had);
    if (!(had >= HAD_MIN && had <= HAD_MAX)) throw new HttpsError('invalid-argument', 'Had belanja mesti RM' + HAD_MIN + ' hingga RM' + HAD_MAX + '.');
    if (!GANTI[t.ganti]) throw new HttpsError('invalid-argument', 'Pilih tindakan jika barang tiada.');
    if (await dahulu()) {
      if (pay !== 'online') throw new HttpsError('failed-precondition', 'Tolong Belikan: bayar dahulu kepada MYRIDERKU (Transfer / QR / FPX). Baki yang tidak dibelanjakan menjadi kredit anda.');
      const k = uid ? r2(Math.min((await baki(uid)).rm, had)) : 0;
      return { tb: { kedai, list, had, ganti: t.ganti, gantiN: GANTI[t.ganti], prepaid: true, ...(k > 0 ? { kredit: k } : {}) }, itemEst: had };
    }
    if (pay !== 'cash') throw new HttpsError('failed-precondition', 'Tolong Belikan: harga barang dibayar tunai kepada Rider ikut resit. Pilih Tunai.');
    return { tb: { kedai, list, had, ganti: t.ganti, gantiN: GANTI[t.ganti] }, itemEst: had };
  }
  /** Selepas pesanan dicipta: rekod kedai (calon Jemput Peniaga). Tidak pernah menggagalkan pesanan. */
  async function noteShop(tb, lat, lng) {
    try {
      const k = keyOf(tb.kedai); if (!k) return;
      await db.ref('tbKedai/' + k).transaction((c) => { c = c || { n: 0, name: tb.kedai }; c.n = (+c.n || 0) + 1; c.last = Date.now(); if (lat != null) { c.lat = lat; c.lng = lng; } return c; });
    } catch (_) {}
  }

  /* ---------- 💳 Kredit baki pelanggan: tbKredit/{uid}/in/{orderId|kunci} & out/{orderId|pulang_*} ----------
     Baki = Σin − Σout yang masih sah. 'out' untuk pesanan yang batal/ditolak dianggap bebas semula (kredit dipulangkan tanpa hook). */
  async function baki(uid) {
    const k = (await val('tbKredit/' + uid)) || {}, ins = k.in || {}, outs = k.out || {};
    let rm = 0; const log = [];
    for (const [id, x] of Object.entries(ins)) { rm += +x.rm || 0; log.push({ id, rm: +x.rm, at: x.at, t: x.t || 'Baki Tolong Belikan' }); }
    /* Pesanan bayar dahulu yang SUDAH DIBAYAR tetapi kemudian batal/ditolak (sebelum Rider membeli): jumlah dibayar dikembalikan sebagai kredit.
       Dikira terus daripada pesanan (tiada hook) → tiada laluan pembatalan yang terlepas; tiada bayaran berganda (lateRefund hanya untuk bayaran SELEPAS batal). */
    let rmB = 0;
    const co = (await db.ref('custOrders/' + uid).orderByKey().limitToLast(60).once('value')).val() || {};
    for (const [id, c] of Object.entries(co)) {
      if (!c || c.k !== 'o' || ins[id + '_batal']) continue;
      const o = await val('orders/' + id);
      if (o && o.tb && o.tb.prepaid && o.paymentStatus === 'paid' && ['batal', 'ditolak'].includes(o.status) && !(o.tb.tuntut && o.tb.tuntut.state) && o.payment) {
        const rm = r2(o.payment.amountDue); if (rm > 0) { rmB += rm; log.push({ id: id + '_batal', rm, at: o.cancelledAt || o.createdAt, t: 'Pesanan dibatalkan selepas bayar ' + (o.ref || '') }); }
      }
    }
    rm += rmB;
    for (const [id, x] of Object.entries(outs)) {
      if (!/^pulang_/.test(id)) { const o = await val(x.v ? 'vorders/' + x.v + '/' + x.o : 'orders/' + id); if (!o || ['batal', 'ditolak'].includes(o.status)) continue; }
      rm -= +x.rm || 0; log.push({ id, rm: -x.rm, at: x.at, t: /^pulang_/.test(id) ? 'Pulang ke bank · ' + (x.state === 'selesai' ? 'selesai' : 'diproses') : 'Digunakan' });
    }
    return { rm: Math.max(0, r2(rm)), log: log.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 30) };
  }
  /** Dipanggil selepas pesanan dicipta (dalam blok rollback createCustomerOrder). */
  /** Kunci per pelanggan: semak baki + tolak dilakukan bersiri → dua permintaan serentak tidak boleh guna kredit yang sama dua kali. */
  async function kunci(uid, fn) {
    const ref = db.ref('tbKredit/' + uid + '/lock'), me = Date.now() + ':' + Math.random();
    const r = await ref.transaction((c) => (c && +String(c).split(':')[0] > Date.now() - 15000 ? undefined : me));
    if (!r.committed) throw new HttpsError('aborted', 'Kredit sedang diproses. Cuba semula sebentar lagi.');
    try { return await fn(); } finally { await ref.remove(); }
  }
  async function guna(uid, orderId, rm) {
    if (!(rm > 0)) return;
    await kunci(uid, async () => {
      if ((await baki(uid)).rm + 0.001 < rm) throw new HttpsError('failed-precondition', 'Kredit anda telah berubah. Cuba semula.');
      await db.ref('tbKredit/' + uid + '/out/' + orderId).set({ rm: r2(rm), at: Date.now() });
    });
  }

  /** 🪙 Beli Guna Baki (suis beliGunaBaki): tolak kredit SEDIA ADA untuk pesanan kedai yang SUDAH wujud. Kunci per vendor+pesanan.
      Pesanan batal/ditolak/tamat tempoh → kredit bebas semula (lihat baki()). Baki bayaran tidak boleh tinggal antara RM0 dan RM1. */
  async function gunaKedai(uid, vendorUid, orderId, due) {
    if (!(due > 0) || !(await feat.isOn('beliGunaBaki'))) return 0;
    let use = 0;
    await kunci(uid, async () => {
      use = r2(Math.min((await baki(uid)).rm, due));
      if (use < due && due - use < 1) use = r2(due - 1);
      if (!(use > 0)) { use = 0; return; }
      await db.ref('tbKredit/' + uid + '/out/mk_' + vendorUid + '_' + orderId).set({ rm: use, at: Date.now(), v: vendorUid, o: orderId });
    });
    return use;
  }
  const lepasKedai = (uid, vendorUid, orderId) => db.ref('tbKredit/' + uid + '/out/mk_' + vendorUid + '_' + orderId).remove();

  /** Rider tanda Selesai (pesanan bayar dahulu): mula tempoh pengesahan pelanggan 30 minit. */
  async function onSelesai(orderId) {
    const o = await val('orders/' + orderId);
    if (!o || !o.tb || !o.tb.prepaid || o.status !== 'selesai' || (o.tb.tuntut && o.tb.tuntut.state)) return;
    const at = Date.now(), rm = r2(o.tb.resit && o.tb.resit.rm);
    await db.ref('orders/' + orderId + '/tb/tuntut').set({ state: 'tunggu', rm, at, autoAt: at + TUNGGU_MS });
    await db.ref('tbTuntut/' + orderId).set({ rid: o.riderUid, cust: o.customerUid, autoAt: at + TUNGGU_MS, state: 'tunggu' });
    if (push) push.toOrder(orderId, o.customerUid, { title: '🛍️ Sahkan barang diterima', body: 'Semak barang anda (resit RM' + rm.toFixed(2) + '). Tekan "Sahkan" atau "Lapor masalah" dalam 30 minit — selepas itu disahkan automatik.', url: 'customer-track.html?id=' + orderId }).catch(() => {});
  }

  /** Lepaskan wang: Rider +rmRider (bayaran balik barang), pelanggan kredit (had − rmRider). Sekali sahaja (transaksi + ID ledger tetap). */
  async function bayar(orderId, oleh, rmRider, nota) {
    let o = null, ok = false;
    await sekali(db.ref('orders/' + orderId), (c) => {
      if (c === null) return null;
      const t = c.tb && c.tb.tuntut; ok = false;
      if (!t || !['tunggu', 'adu'].includes(t.state)) return;
      const rm = r2(rmRider == null ? t.rm : Math.max(0, Math.min(rmRider, t.rm)));
      c.tb.tuntut = Object.assign({}, t, { state: 'dibayar', rider: rm, baki: r2(c.tb.had - rm), oleh, nota: nota ? s(nota, 160) : null, doneAt: Date.now() });
      o = c; ok = true; return c;
    });
    if (!ok || !o) return { ok: false };
    const t = o.tb.tuntut, base = { orderId, formula: 'tb-prepaid-v1' };
    if (t.rider > 0) {
      const id = L.entryId(orderId, 'tb_item_rider');
      await L.postEntry(db, id, { ...base, kind: 'tb_item_rider', account: 'rider:' + o.riderUid, amountSen: sen(t.rider), status: 'recorded', applyTo: { path: 'riders/' + o.riderUid, field: 'wallet' }, note: 'Bayaran balik barang Tolong Belikan (resit)' });
      try { await L.applyEntry(db, id, 'tb'); } catch (e) { console.error('tb apply', orderId, e.message); }
    }
    if (t.baki > 0) {
      await db.ref('tbKredit/' + o.customerUid + '/in/' + orderId).set({ rm: t.baki, at: Date.now(), t: 'Baki Tolong Belikan ' + (o.ref || '') });
      await L.postEntry(db, L.entryId(orderId, 'tb_baki_kredit'), { ...base, kind: 'tb_baki_kredit', account: 'platform', amountSen: -sen(t.baki), status: 'recorded', note: 'Baki had belanja dipegang sebagai kredit pelanggan' });
    }
    await db.ref('tbTuntut/' + orderId).update({ state: 'dibayar' });
    if (push) {
      push.toOrder(orderId, o.riderUid, { title: '💰 Bayaran balik barang RM' + t.rider.toFixed(2), body: 'Dimasukkan ke wallet anda (' + (o.ref || '') + ').', url: 'rider.html' }).catch(() => {});
      if (t.baki > 0) push.toOrder(orderId, o.customerUid, { title: '💳 Kredit RM' + t.baki.toFixed(2), body: 'Baki had belanja menjadi kredit — ditolak automatik pada Tolong Belikan seterusnya.', url: 'customer-track.html?id=' + orderId }).catch(() => {});
    }
    return { ok: true, tuntut: t };
  }
  /** Proses tuntutan yang sudah lepas 30 minit tanpa aduan (dipanggil oleh cron & setiap panggilan berkaitan). */
  async function proses(now) {
    const q = (await db.ref('tbTuntut').orderByChild('state').equalTo('tunggu').once('value')).val() || {};
    let n = 0;
    for (const [id, x] of Object.entries(q)) if ((x.autoAt || 0) <= (now || Date.now())) { if ((await bayar(id, 'auto')).ok) n++; }
    return n;
  }

  const api = {};
  api.tolong = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await on(), dahulu: await dahulu(), ganti: GANTI, hadMin: HAD_MIN, hadMax: HAD_MAX, maxLines: MAX_LINES, tungguMin: TUNGGU_MS / 60e3 };
    const uid = requireAuth(req);
    await proses(now).catch((e) => console.error('tb proses', e.message));
    const mine = async (id) => {
      const o = /^[A-Za-z0-9_-]{6,128}$/.test(s(id, 128)) ? await val('orders/' + s(id, 128)) : null;
      if (!o || !o.tb || !o.tb.prepaid) throw new HttpsError('not-found', 'Pesanan Tolong Belikan (bayar dahulu) tidak ditemui.');
      return o;
    };
    if (op === 'kredit') return { ok: true, ...(await baki(uid)) };
    if (op === 'sahkan') {
      const o = await mine(d.orderId); if (o.customerUid !== uid) throw new HttpsError('permission-denied', 'Bukan pesanan anda.');
      const r = await bayar(s(d.orderId, 128), 'pelanggan'); if (!r.ok) throw new HttpsError('failed-precondition', 'Pesanan ini sudah disahkan atau sedang disemak.');
      return { ok: true, tuntut: r.tuntut };
    }
    if (op === 'adu') {
      const id = s(d.orderId, 128), o = await mine(id), t = o.tb.tuntut;
      if (o.customerUid !== uid) throw new HttpsError('permission-denied', 'Bukan pesanan anda.');
      if (!t || t.state !== 'tunggu' || now > t.autoAt) throw new HttpsError('failed-precondition', 'Tempoh aduan (30 minit selepas serahan) telah tamat atau pesanan sudah disahkan.');
      const sebab = s(d.sebab, 300); if (sebab.length < 10) throw new HttpsError('invalid-argument', 'Terangkan masalah (sekurang-kurangnya 10 aksara).');
      await db.ref('orders/' + id + '/tb/tuntut').update({ state: 'adu', sebab, aduAt: now });
      await db.ref('tbTuntut/' + id).update({ state: 'adu', adu: true });
      await db.ref('reports').push({ type: 'tb_adu', from: 'Tolong Belikan', name: o.name || '', ref: o.ref || id, orderId: id, t: now, msg: '🛍️ Aduan Tolong Belikan (resit RM' + (+t.rm).toFixed(2) + ', had RM' + (+o.tb.had).toFixed(2) + '): ' + sebab + ' — wang dibekukan; putuskan di Admin › Tolong Belikan.' });
      if (push) push.toOrder(id, o.riderUid, { title: '⚠️ Pelanggan melaporkan masalah', body: 'Bayaran balik barang dibekukan sehingga Pasukan Pengesahan menyemak (' + (o.ref || '') + ').', url: 'rider.html' }).catch(() => {});
      return { ok: true };
    }
    if (op === 'saya') {   // Rider: tuntutan bayaran balik barang
      const q = (await db.ref('tbTuntut').orderByChild('rid').equalTo(uid).limitToLast(30).once('value')).val() || {};
      const list = [];
      for (const id of Object.keys(q)) { const o = await val('orders/' + id); if (o && o.tb && o.tb.tuntut) list.push({ orderId: id, ref: o.ref, kedai: o.tb.kedai, ...o.tb.tuntut, sebab: undefined }); }
      return { ok: true, list: list.sort((a, b) => b.at - a.at) };
    }
    if (op === 'pulang') {   // pelanggan minta baki kredit dipulangkan ke bank (diproses Pasukan Pengesahan)
      const key = 'pulang_' + now, c = (await val('customers/' + uid)) || {};
      const b = await kunci(uid, async () => {
        const x = await baki(uid); if (!(x.rm >= 1)) throw new HttpsError('failed-precondition', 'Tiada kredit untuk dipulangkan (minimum RM1).');
        await db.ref('tbKredit/' + uid + '/out/' + key).set({ rm: x.rm, at: now, state: 'diminta' }); return x;
      });
      await db.ref('reports').push({ type: 'refund', from: 'Kredit Tolong Belikan', name: c.name || '', phone: c.phone || '', t: now, uid, key, msg: '💸 Pelanggan minta kredit Tolong Belikan RM' + b.rm.toFixed(2) + ' dipulangkan ke akaun bank. Proses di Admin › Tolong Belikan.' });
      return { ok: true, rm: b.rm };
    }
    if (op === 'a_senarai' || op === 'a_putus' || op === 'a_pulang') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      if (op === 'a_putus') {
        const id = s(d.orderId, 128), o = await mine(id), rm = r2(d.rm);
        if (!(o.tb.tuntut && o.tb.tuntut.state === 'adu')) throw new HttpsError('failed-precondition', 'Tiada aduan terbuka untuk pesanan ini.');
        if (!(rm >= 0 && rm <= o.tb.tuntut.rm)) throw new HttpsError('invalid-argument', 'Jumlah kepada Rider mesti RM0 hingga RM' + (+o.tb.tuntut.rm).toFixed(2) + ' (jumlah resit).');
        const r = await bayar(id, 'pasukan:' + uid, rm, d.nota); if (!r.ok) throw new HttpsError('failed-precondition', 'Sudah diputuskan.');
        return { ok: true, tuntut: r.tuntut };
      }
      if (op === 'a_pulang') {
        const u = s(d.uid, 128), key = s(d.key, 40), ref = s(d.ref, 60);
        if (!/^pulang_\d+$/.test(key) || ref.length < 4) throw new HttpsError('invalid-argument', 'Masukkan no. rujukan pindahan bank.');
        const x = await val('tbKredit/' + u + '/out/' + key); if (!x || x.state !== 'diminta') throw new HttpsError('not-found', 'Permintaan tidak ditemui atau sudah selesai.');
        await db.ref('tbKredit/' + u + '/out/' + key).update({ state: 'selesai', ref, doneAt: now, by: uid });
        await L.postEntry(db, L.entryId(u + '_' + key, 'tb_kredit_pulang'), { orderId: key, formula: 'tb-prepaid-v1', kind: 'tb_kredit_pulang', account: 'platform', amountSen: sen(x.rm), status: 'recorded', note: 'Kredit Tolong Belikan dipulangkan ke bank · ' + ref });
        return { ok: true };
      }
      const q = (await db.ref('tbTuntut').orderByChild('state').equalTo('adu').once('value')).val() || {}, adu = [];
      const semua = (await val('tbTuntut')) || {}, kira = (f, u) => Object.values(semua).filter((z) => z.adu && z[f] === u).length;   // corak aduan berulang (pelanggan / Rider)
      for (const id of Object.keys(q)) { const o = await val('orders/' + id); if (o && o.tb) adu.push({ orderId: id, ref: o.ref, name: o.name, riderName: o.riderName || '', kedai: o.tb.kedai, had: o.tb.had, list: o.tb.list, resit: o.tb.resit, dropPhoto: o.dropPhoto || null, tuntut: o.tb.tuntut, aduPelanggan: kira('cust', o.customerUid), aduRider: kira('rid', o.riderUid) }); }
      const all = (await val('tbKredit')) || {}, pulang = [];
      for (const [u, k] of Object.entries(all)) for (const [key, x] of Object.entries((k && k.out) || {})) if (/^pulang_/.test(key) && x.state === 'diminta') { const c = (await val('customers/' + u)) || {}; pulang.push({ uid: u, key, rm: x.rm, at: x.at, name: c.name || '', phone: c.phone || '' }); }
      return { ok: true, adu, pulang };
    }
    if (op === 'resit') {
      const id = s(d.orderId, 128); if (!/^[A-Za-z0-9_-]{6,128}$/.test(id)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      const o = await val('orders/' + id);
      if (!o || !o.tb) throw new HttpsError('not-found', 'Pesanan Tolong Belikan tidak ditemui.');
      if (o.riderUid !== uid) throw new HttpsError('permission-denied', 'Hanya Rider yang ditugaskan.');
      if (!ACTIVE.includes(o.status)) throw new HttpsError('failed-precondition', 'Resit hanya boleh dihantar semasa pesanan aktif.');
      const rm = r2(d.jumlah);
      if (!(rm >= 0.5)) throw new HttpsError('invalid-argument', 'Isi jumlah resit.');
      if (rm > o.tb.had) throw new HttpsError('failed-precondition', 'Jumlah melebihi had belanja pelanggan (RM' + o.tb.had.toFixed(2) + '). Hubungi pelanggan dan beli dalam had sahaja.');
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(d.img || ''))) throw new HttpsError('invalid-argument', 'Gambar resit wajib.');
      const up = await media.upTo(String(d.img), 'myriderku/resit-tb', id);   // Cloudinary (tiada Base64 dalam pangkalan data)
      const resit = { rm, img: up.url, at: now, n: s(d.nota, 120) };
      await db.ref('orders/' + id + '/tb/resit').set(resit);
      if (push) push.toOrder(id, o.customerUid, { title: '🧾 Resit Tolong Belikan · RM' + rm.toFixed(2), body: 'Rider sudah membeli barang anda di ' + o.tb.kedai + (o.tb.prepaid ? '. Sudah dibayar melalui MYRIDERKU — baki RM' + r2(o.tb.had - rm).toFixed(2) + ' akan menjadi kredit anda selepas anda sahkan barang diterima.' : '. Bayar barang RM' + rm.toFixed(2) + ' kepada Rider semasa terima.'), url: 'customer-track.html?id=' + encodeURIComponent(id), tag: 'ord-' + id, img: up.url, acts: [{ t: '🧾 Lihat resit', u: 'customer-track.html?id=' + encodeURIComponent(id) }] }).catch(() => {});
      return { ok: true, resit };
    }
    if (op === 'lihat') {
      const id = s(d.orderId, 128), o = /^[A-Za-z0-9_-]{6,128}$/.test(id) ? await val('orders/' + id) : null;
      if (!o || !o.tb) throw new HttpsError('not-found', 'Tiada maklumat Tolong Belikan.');
      if (o.customerUid !== uid && o.riderUid !== uid && !isAdmin(req)) throw new HttpsError('permission-denied', 'Tiada akses.');
      return { ok: true, tb: o.tb, fare: o.price, pay: o.pay, status: o.status, dahulu: !!o.tb.prepaid };
    }
    if (op === 'a_kedai') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const all = (await db.ref('tbKedai').orderByChild('n').limitToLast(30).once('value')).val() || {};
      return { ok: true, list: Object.entries(all).map(([k, x]) => ({ k, name: x.name, n: x.n, last: x.last })).sort((a, b) => b.n - a.n) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, forOrder, noteShop, SVC, guna, gunaKedai, lepasKedai, onSelesai, proses, baki };
};
