/* MYRIDERKU — 🚘 Garaj Saya: Rider simpan beberapa kenderaan yang disahkan, guna SATU pada satu masa.
   Suis: garajSaya (lalai MATI). garajBarang (lalai MATI): terima pendaftaran pikap/van/lori.
   • Kenderaan disahkan Pasukan Pengesahan sekali sahaja; Rider tukar sendiri tanpa menunggu.
   • Tidak boleh bertukar semasa ada pesanan aktif. Lesen/permit tamat → kenderaan tidak boleh digunakan.
   • Pikap/van/lori: wajib bukti Lesen Pembawa A (APAD) kerana membawa barang orang lain untuk upah. Job jenis ini BELUM dibuka
     (menunggu kadar tambang Pengasas), jadi ia boleh didaftar & disahkan, tetapi belum boleh dipilih untuk bekerja.
   Data pelayan sahaja (tiada rules dibuka): garaj/{uid}/{id}, garajGuna/{uid}, garajQueue/{uid}/{id}, garajPlat/{PLAT}/{uid}.
   kenderaan/{uid} kekal sebagai jenis yang sedang digunakan (dispatch & acceptOrder). TIADA tambang/komisen/wallet disentuh. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const JENIS = {
  Motor: { n: 'Motosikal', i: '🛵', kg: 10, lic: ['B2', 'B1', 'B'] },
  Kereta: { n: 'Kereta', i: '🚗', kg: 40, lic: ['D', 'DA'] },
  Pikap: { n: 'Pikap 4x4', i: '🛻', kg: 250, lic: ['D', 'DA', 'E'], barang: true },
  Van: { n: 'Van', i: '🚐', kg: 500, lic: ['D', 'DA', 'E'], barang: true },
  VanBesar: { n: 'Van Besar', i: '🚐', kg: 800, lic: ['D', 'DA', 'E'], barang: true },
  LoriKecil: { n: 'Lori Kecil', i: '🚚', kg: 1000, lic: ['D', 'E'], barang: true },
  LoriSederhana: { n: 'Lori Sederhana', i: '🚚', kg: 2500, lic: ['E'], barang: true },
  LoriBesar: { n: 'Lori Besar', i: '🚛', kg: 5000, lic: ['E'], barang: true }
};
/** Kenderaan yang sedang digunakan → job yang boleh diterima. Kereta juga boleh ambil job Motor (upah kekal upah Motor). */
const TERIMA = { Motor: ['Motor'], Kereta: ['Motor', 'Kereta'] };
const boleh = (guna, perlu) => (TERIMA[guna] || TERIMA.Motor).includes(perlu || 'Motor');
const PLAT = /^[A-Z]{1,3} ?\d{1,4} ?[A-Z]{0,2}$/, UID = /^[A-Za-z0-9_-]{1,128}$/, MAX = 6, MAX_SEMAK = 2;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const kunciPlat = (p) => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const tamat = (d) => !!d && Date.parse(d) + 864e5 < Date.now();

module.exports = function (db, requireAuth, isAdmin, deps) {
  deps = deps || {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => deps.feat.isOn(k);
  const bad = (m, c) => new HttpsError(c || 'failed-precondition', m);
  const audit = (action, uid, by, note) => db.ref('kycAudit').push({ at: Date.now(), action, uid, by: by || null, note: text(note, 200) || null });
  const maklum = (uid, title, body) => { try { const p = deps.push && deps.push.toUser(uid, ['rider'], { title, body, url: 'rider.html?garaj=1', tag: 'garaj' }); if (p && p.catch) p.catch(() => {}); } catch (_) {} };

  /** Selaraskan garaj dengan kenderaan/{uid}. Kali pertama: kenderaan sedia ada yang sudah disahkan dimasukkan automatik. */
  async function muat(uid) {
    const [r, k, kd, g0, guna0] = await Promise.all([val('riders/' + uid), val('kyc/' + uid), val('kenderaan/' + uid), val('garaj/' + uid), val('garajGuna/' + uid)]);
    if (!r) throw bad('Akaun Rider tidak ditemui. Daftar sebagai Rider dahulu.', 'permission-denied');
    if (!(r.approved === true || (k && k.status === 'approved'))) throw bad('Siapkan Pengesahan Identiti dahulu. Selepas disahkan, garaj anda terus dibuka 🤍');
    const g = g0 || {}, cur = JENIS[kd] ? kd : 'Motor'; let guna = guna0;
    const sah = (id) => g[id] && g[id].st === 'sah';
    if (!sah(guna) || g[guna].j !== cur) {
      guna = Object.keys(g).find((id) => sah(id) && g[id].j === cur);
      if (!guna) {   // ID tetap supaya dua permintaan serentak tidak mencipta dua kenderaan
        guna = 'asal' + cur; const plate = text((k && k.plate) || r.plate, 12).toUpperCase();
        g[guna] = { j: cur, plate, model: text(k && k.vehicle, 60), st: 'sah', at: Date.now(), asal: true };
        await db.ref('garaj/' + uid + '/' + guna).set(g[guna]);
      }
      await db.ref('garajGuna/' + uid).set(guna);
    }
    return { r, k: k || {}, g, guna };
  }
  const aktif = async (uid) => Object.values((await db.ref('orders').orderByChild('riderUid').equalTo(uid).once('value')).val() || {}).filter((o) => o && (o.status === 'diterima' || o.status === 'diambil')).length;
  /** Sebab kenderaan tidak boleh digunakan sekarang ('' = boleh). */
  function halang(v, k) {
    const J = JENIS[v.j]; if (!J) return 'Jenis kenderaan tidak dikenali.';
    if (v.st !== 'sah') return v.st === 'semak' ? 'Sedang disemak Pasukan Pengesahan.' : 'Belum disahkan.';
    if (tamat(k.licenseExpiry)) return 'Lesen memandu sudah tamat tempoh. Perbaharui lesen dan hubungi Pasukan Sokongan.';
    if (J.barang && tamat(v.permitExp)) return 'Permit Lesen Pembawa A sudah tamat tempoh.';
    if (J.barang) return 'Job untuk ' + J.n + ' belum dibuka. Kami maklumkan sebaik sahaja sedia 🤍';
    return '';
  }
  async function papar(uid, m) {
    const x = m || await muat(uid), n = await aktif(uid), barang = await on('garajBarang');
    return { enabled: true, guna: x.guna, aktif: n, max: MAX, lesen: x.k.licenseClass || [],
      senarai: Object.keys(x.g).map((id) => { const v = x.g[id]; return { id, j: v.j, plate: v.plate || '', model: v.model || '', st: v.st, sebab: v.st === 'tolak' ? (v.sebab || '') : '', permitExp: v.permitExp || '', halang: id === x.guna && !tamat(x.k.licenseExpiry) ? '' : halang(v, x.k), at: v.at || 0 }; }).sort((a, b) => (b.id === x.guna) - (a.id === x.guna) || a.at - b.at),
      jenis: Object.keys(JENIS).filter((j) => barang || !JENIS[j].barang).map((j) => ({ j, n: JENIS[j].n, i: JENIS[j].i, kg: JENIS[j].kg, lic: JENIS[j].lic, barang: !!JENIS[j].barang })) };
  }

  async function tambah(uid, d) {
    const j = String(d.jenis || ''), J = Object.prototype.hasOwnProperty.call(JENIS, j) ? JENIS[j] : null, x = await muat(uid);
    if (!J || (J.barang && !(await on('garajBarang')))) throw bad('Pilih jenis kenderaan dalam senarai.', 'invalid-argument');
    const plate = text(d.plate, 12).toUpperCase().replace(/[^A-Z0-9 ]/g, ''), model = text(d.model, 60), all = Object.values(x.g);
    if (!PLAT.test(plate)) throw bad('No. plat tidak sah (cth DAB 1234).', 'invalid-argument');
    if (model.length < 3) throw bad('Nyatakan jenama, model dan warna (cth Perodua Myvi putih).', 'invalid-argument');
    if (all.some((v) => v.st !== 'tolak' && kunciPlat(v.plate) === kunciPlat(plate))) throw bad('Kenderaan ini sudah ada dalam garaj anda.', 'already-exists');
    if (all.filter((v) => v.st !== 'tolak').length >= MAX) throw bad('Garaj penuh (maksimum ' + MAX + '). Buang satu kenderaan lama dahulu.');
    if (all.filter((v) => v.st === 'semak').length >= MAX_SEMAK) throw bad('Tunggu kenderaan yang sedang disemak selesai dahulu 🤍');
    if (tamat(x.k.licenseExpiry)) throw bad('Lesen memandu sudah tamat tempoh. Perbaharui lesen dan hubungi Pasukan Sokongan.');
    const v = { j, plate, model, st: 'semak', at: Date.now(), docs: {} };
    const perluLesen = !(x.k.licenseClass || []).some((c) => J.lic.includes(c));
    if (perluLesen) {
      if (!J.lic.includes(d.kelas)) throw bad('Pilih kelas lesen untuk ' + J.n + ': ' + J.lic.join(' atau ') + '.', 'invalid-argument');
      if (!d.imgLesen) throw bad('Ambil gambar lesen yang menunjukkan kelas ' + d.kelas + '.', 'invalid-argument');
      v.kelas = d.kelas;
    }
    if (!d.imgKend) throw bad('Ambil gambar kenderaan dengan no. plat yang jelas.', 'invalid-argument');
    if (J.barang) {
      v.permit = text(d.permit, 40); v.permitExp = String(d.permitExp || '');
      if (v.permit.length < 4) throw bad('Isi no. permit Lesen Pembawa A (APAD).', 'invalid-argument');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.permitExp) || isNaN(Date.parse(v.permitExp)) || tamat(v.permitExp)) throw bad('Tarikh tamat permit tidak sah atau sudah tamat.', 'invalid-argument');
      if (!d.imgPermit) throw bad('Ambil gambar permit Lesen Pembawa A.', 'invalid-argument');
    }
    const id = db.ref('garaj/' + uid).push().key;
    v.docs.kend = await deps.docs.simpan(uid, 'gkend', d.imgKend);
    if (perluLesen) v.docs.lesen = await deps.docs.simpan(uid, 'glesen', d.imgLesen);
    if (J.barang) v.docs.permit = await deps.docs.simpan(uid, 'gpermit', d.imgPermit);
    await db.ref().update({ ['garaj/' + uid + '/' + id]: v, ['garajQueue/' + uid + '/' + id]: v.at, ['garajPlat/' + kunciPlat(plate) + '/' + uid]: v.at });
    await audit('garaj-mohon', uid, uid, j + ' ' + plate);
    x.g[id] = v; return papar(uid, x);
  }

  async function pilih(uid, d) {
    const x = await muat(uid), id = String(d.id || ''), v = Object.prototype.hasOwnProperty.call(x.g, id) ? x.g[id] : null; if (!v) throw bad('Kenderaan tidak ditemui dalam garaj.', 'not-found');
    if (id === x.guna) return papar(uid, x);
    const h = halang(v, x.k); if (h) throw bad(h);
    const SIBUK = 'Siapkan pesanan yang sedang berjalan dahulu, kemudian tukar kenderaan 🤍';
    if (await aktif(uid)) throw bad(SIBUK);
    const lama = x.g[x.guna], set = (i, w) => db.ref().update({ ['kenderaan/' + uid]: w.j, ['garajGuna/' + uid]: i, ['riders/' + uid + '/plate']: w.plate || '' });
    await set(id, v);
    if (await aktif(uid)) { await set(x.guna, lama); throw bad(SIBUK); }   // pesanan diterima serentak: kembali kepada kenderaan asal
    await audit('garaj-tukar', uid, uid, lama.j + ' → ' + v.j + ' ' + v.plate);
    x.guna = id; return papar(uid, x);
  }

  async function buang(uid, d) {
    const x = await muat(uid), id = String(d.id || ''), v = Object.prototype.hasOwnProperty.call(x.g, id) ? x.g[id] : null; if (!v) throw bad('Kenderaan tidak ditemui dalam garaj.', 'not-found');
    if (id === x.guna) throw bad('Kenderaan ini sedang digunakan. Tukar kepada kenderaan lain dahulu.');
    const lagi = Object.keys(x.g).some((i) => i !== id && kunciPlat(x.g[i].plate) === kunciPlat(v.plate));
    await db.ref().update({ ['garaj/' + uid + '/' + id]: null, ['garajQueue/' + uid + '/' + id]: null, ...(kunciPlat(v.plate) && !lagi ? { ['garajPlat/' + kunciPlat(v.plate) + '/' + uid]: null } : {}) });
    Object.values(v.docs || {}).forEach((q) => deps.docs.padam(q));
    await audit('garaj-buang', uid, uid, v.j + ' ' + v.plate);
    delete x.g[id]; return papar(uid, x);
  }

  /* ---------- Admin ---------- */
  async function adminSenarai() {
    const q = (await val('garajQueue')) || {}, L = [];
    for (const uid of Object.keys(q).slice(0, 100)) {
      const [r, k, g] = await Promise.all([val('riders/' + uid), val('kyc/' + uid), val('garaj/' + uid)]);
      for (const id of Object.keys(q[uid] || {})) {
        const v = g && g[id]; if (!v || v.st !== 'semak') continue;
        const lain = Object.keys((await val('garajPlat/' + kunciPlat(v.plate))) || {}).filter((u) => u !== uid).length;
        L.push({ uid, id, name: (r && r.name) || '', fullName: (k && k.fullName) || '', j: v.j, n: JENIS[v.j].n, i: JENIS[v.j].i, plate: v.plate, model: v.model, at: v.at, lic: (k && k.licenseClass) || [], licExp: (k && k.licenseExpiry) || '', kelas: v.kelas || '', perlu: JENIS[v.j].lic, permit: v.permit || '', permitExp: v.permitExp || '', lain,
          imgs: { kend: deps.docs.pautan(v.docs && v.docs.kend), lesen: deps.docs.pautan(v.docs && v.docs.lesen), permit: deps.docs.pautan(v.docs && v.docs.permit) } });
      }
    }
    return { ok: true, list: L.sort((a, b) => a.at - b.at) };
  }
  async function adminPutus(by, d) {
    const uid = String(d.uid || ''), id = String(d.id || ''); if (!UID.test(uid) || !UID.test(id)) throw bad('ID tidak sah.', 'invalid-argument');
    const v = await val('garaj/' + uid + '/' + id); if (!v || v.st !== 'semak') throw bad('Kenderaan ini tidak menunggu semakan.');
    const sebab = text(d.sebab, 200); if (d.ok !== true && sebab.length < 5) throw bad('Tulis sebab supaya Rider tahu apa yang perlu dibetulkan.', 'invalid-argument');
    const w = { ['garaj/' + uid + '/' + id + '/st']: d.ok === true ? 'sah' : 'tolak', ['garaj/' + uid + '/' + id + '/sebab']: d.ok === true ? null : sebab, ['garaj/' + uid + '/' + id + '/semakAt']: Date.now(), ['garaj/' + uid + '/' + id + '/semakBy']: by, ['garajQueue/' + uid + '/' + id]: null };
    if (d.ok === true && v.kelas) w['kyc/' + uid + '/licenseClass'] = [...new Set([...((await val('kyc/' + uid + '/licenseClass')) || []), v.kelas])];
    await db.ref().update(w); await audit(d.ok === true ? 'garaj-lulus' : 'garaj-tolak', uid, by, v.j + ' ' + v.plate + (sebab ? ' · ' + sebab : ''));
    const J = JENIS[v.j];
    if (d.ok === true) maklum(uid, J.i + ' ' + J.n + ' anda disahkan', J.barang ? 'Terima kasih! Kami maklumkan sebaik sahaja job untuk ' + J.n + ' dibuka.' : 'Nak guna hari ini? Buka Garaj Saya dan tekan Guna.');
    else maklum(uid, 'Sedikit lagi untuk ' + J.n + ' anda 🤍', sebab);
    return { ok: true };
  }

  const api = { muat, papar };
  /** acceptOrder: semak kenderaan yang sedang digunakan. Pulangkan { err } atau { j, plate } (plat disahkan, bukan plat yang ditulis klien). */
  api.terima = async (uid, perlu) => {
    const x = await muat(uid), v = x.g[x.guna];
    if (tamat(x.k.licenseExpiry)) return { err: 'lesen' };
    if (!boleh(v.j, perlu)) return { err: 'vehicle' };
    return { j: v.j, plate: v.plate || String(x.r.plate || '') };
  };
  api.garaj = async (req) => {
    requireAuth(req); const d = req.data || {}, op = String(d.op || ''), uid = req.auth.uid;
    if (op === 'adminSenarai' || op === 'adminPutus') { if (!isAdmin(req)) throw bad('Admin sahaja.', 'permission-denied'); return op === 'adminSenarai' ? adminSenarai() : adminPutus(uid, d); }
    if (!(await on('garajSaya'))) return { enabled: false };
    if (op === 'saya') return papar(uid); if (op === 'tambah') return tambah(uid, d); if (op === 'pilih') return pilih(uid, d); if (op === 'buang') return buang(uid, d);
    throw bad('Operasi tidak dikenali.', 'invalid-argument');
  };
  return api;
};
module.exports.JENIS = JENIS; module.exports.boleh = boleh;
