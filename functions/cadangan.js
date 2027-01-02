/* MYRIDERKU — 💡 Kotak Cadangan (suis kotakCadangan, lalai MATI). Kos sifar.
   Pelanggan / Rider / Vendor (akaun sebenar) menghantar cadangan penambahbaikan, laporan masalah atau pujian kepada Pasukan MYRIDERKU.
   Pasukan Pengesahan menyemak, menetapkan status (Baharu → Dikaji → Dirancang → Siap / Tidak dapat dilaksanakan) dan membalas — pengguna menerima notifikasi.
   Data: cadangan/{id} = {uid, role, nama, jenis, modul, teks, img?, status, balas?, at, upAt}, cadanganU/{uid}/{id} = at.
   Gambar (pilihan) → Cloudinary (tiada Base64 dalam RTDB). Had 5 cadangan sehari setiap akaun. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const JENIS = { cadangan: '💡 Cadangan', masalah: '🐞 Masalah / kekurangan', pujian: '👍 Pujian', lain: '💬 Lain-lain' };
const MODUL = ['Tempahan & penghantaran', 'Kedai & marketplace', 'Bayaran & wallet', 'Rider', 'Vendor', 'Pasar & iklan', 'Servis & sewa', 'Notifikasi', 'Paparan app', 'Lain-lain'];
const STATUS = { baru: 'Baharu', dikaji: 'Sedang dikaji', dirancang: 'Dalam perancangan', siap: 'Sudah dilaksanakan', tolak: 'Tidak dapat dilaksanakan' };
const ROLES = ['customer', 'rider', 'vendor'];
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
const IDRE = /^c[a-z0-9]{8,20}$/;

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, media = deps.media;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const pub = (id, c, admin) => Object.assign({ id, jenis: c.jenis, jenisN: JENIS[c.jenis], modul: c.modul, teks: c.teks, img: c.img || null, status: c.status, statusN: STATUS[c.status], balas: c.balas || null, at: c.at, upAt: c.upAt || c.at },
    admin ? { uid: c.uid, role: c.role, nama: c.nama || '' } : {});

  const api = {};
  api.cadangan = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'info') return { ok: true, on: await feat.isOn('kotakCadangan'), jenis: JENIS, modul: MODUL, status: STATUS };

    if (op.startsWith('a_')) {
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      if (op === 'a_senarai') {
        const st = STATUS[d.status] ? d.status : 'baru';
        const all = (await db.ref('cadangan').orderByChild('status').equalTo(st).limitToLast(200).once('value')).val() || {};
        const kira = {}; for (const k of Object.keys(STATUS)) kira[k] = 0;
        const recent = (await db.ref('cadangan').orderByChild('at').limitToLast(500).once('value')).val() || {};
        for (const c of Object.values(recent)) if (c && kira[c.status] != null) kira[c.status]++;
        const modul = {}; for (const c of Object.values(recent)) if (c && (c.jenis === 'cadangan' || c.jenis === 'masalah')) modul[c.modul] = (modul[c.modul] || 0) + 1;
        return { ok: true, list: Object.entries(all).map(([id, c]) => pub(id, c, true)).sort((a, b) => b.at - a.at), kira, modul };
      }
      if (op === 'a_status') {
        const id = s(d.id, 30), c = IDRE.test(id) ? await val('cadangan/' + id) : null;
        if (!c) throw new HttpsError('not-found', 'Cadangan tidak ditemui.');
        const st = STATUS[d.status] ? d.status : null; if (!st) throw new HttpsError('invalid-argument', 'Status tidak sah.');
        const balas = s(d.balas, 500);
        await db.ref('cadangan/' + id).update({ status: st, balas: balas || c.balas || null, upAt: now, by: req.auth.uid });
        await db.ref('adminAudit').push({ at: now, by: req.auth.uid, action: 'cadangan_status', ref: id, st });
        if (push && (st !== c.status || (balas && balas !== c.balas))) push.toUser(c.uid, [c.role], { title: '💡 Cadangan anda: ' + STATUS[st], body: (balas || 'Terima kasih atas cadangan anda.').slice(0, 140), url: 'cadangan.html?r=' + c.role, tag: 'cad-' + id }).catch(() => {});
        return { ok: true };
      }
      throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    }

    const uid = requireAuth(req), tok = (req.auth && req.auth.token) || {};
    if (!(await feat.isOn('kotakCadangan'))) throw new HttpsError('failed-precondition', 'Kotak Cadangan belum dibuka.');
    if (op === 'saya') {
      const ids = Object.keys((await db.ref('cadanganU/' + uid).orderByValue().limitToLast(30).once('value')).val() || {});
      const xs = await Promise.all(ids.map((i) => val('cadangan/' + i)));
      return { ok: true, list: xs.map((c, i) => c && pub(ids[i], c)).filter(Boolean).sort((a, b) => b.at - a.at) };
    }
    if (op === 'hantar') {
      if (!tok.email || (tok.firebase && tok.firebase.sign_in_provider === 'anonymous')) throw new HttpsError('unauthenticated', 'Log masuk dengan akaun sebenar untuk menghantar cadangan.');
      const jenis = JENIS[d.jenis] ? d.jenis : null, modul = MODUL.includes(d.modul) ? d.modul : 'Lain-lain', teks = s(d.teks, 1000);
      if (!jenis) throw new HttpsError('invalid-argument', 'Pilih jenis maklum balas.');
      if (teks.length < 10) throw new HttpsError('invalid-argument', 'Terangkan sekurang-kurangnya 10 aksara supaya Admin faham.');
      let role = ROLES.includes(d.role) ? d.role : 'customer';
      if (role === 'rider' && !(await val('riders/' + uid))) role = 'customer';
      if (role === 'vendor' && !(await val('vendors/' + uid))) role = 'customer';
      const day = new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
      const lim = await db.ref('ratelimit/cad_' + uid + '_' + day).transaction((n) => ((+n || 0) >= 5 ? undefined : (+n || 0) + 1));
      if (!lim.committed) throw new HttpsError('resource-exhausted', 'Had 5 maklum balas sehari. Terima kasih — cuba lagi esok.');
      const prof = (await val((role === 'customer' ? 'customers/' : role + 's/') + uid)) || {};
      const id = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      const rec = { uid, role, nama: s(prof.name || prof.shop, 60), jenis, modul, teks, status: 'baru', at: now };
      if (d.img && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.img))) rec.img = (await media.upTo(String(d.img), 'myriderku/cadangan', id)).url;
      await db.ref().update({ ['cadangan/' + id]: rec, ['cadanganU/' + uid + '/' + id]: now });
      if (push) push.toAdmins({ title: JENIS[jenis] + ' daripada ' + ({ customer: 'Pelanggan', rider: 'Rider', vendor: 'Vendor' })[role], body: modul + ': ' + teks.slice(0, 100), url: 'admin-cadangan.html', tag: 'cad' }, 'cad').catch(() => {});
      return { ok: true, id };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api };
};
