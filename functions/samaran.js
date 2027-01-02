/* 🎭 Nama Samaran bersama: satu nama pilihan pengguna untuk Komuniti dan ranking (suis Admin `namaSamaran`, lalai MATI).
   - Nama sebenar dalam akaun, pesanan, chat pesanan, Kongsi Jejak, Pasar, ulasan, KYC dan bank TIDAK disentuh. Kedai kekal guna nama kedai.
   - Hanya menulis nod `samaran/*` (tertutup kepada klien oleh Rules akar). Tiada wang, wallet, komisen atau bayaran.
   - u/{uid} = { n, at } nama aktif · i/{kunci} = uid pemilik (dikekalkan walaupun nama ditukar, supaya orang lain tidak boleh menyamar)
     · tolak/{kunci} = nama yang dipadam Admin · had/{uid} = masa pertukaran terakhir */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const crypto = require('crypto');
const UID = /^[A-Za-z0-9_-]{1,128}$/, SELA = 7 * 864e5, TTL = 60e3;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };
const kemas = (s) => String(s == null ? '' : s).normalize('NFKC').replace(/\s+/g, ' ').trim();
const rapat = (s) => kemas(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const kunci = (s) => crypto.createHash('sha256').update(rapat(s)).digest('hex').slice(0, 32);
const kata = (s) => kemas(s).toLowerCase().split(/[^\p{L}\p{M}/]+/u).filter((w) => w.length > 1);

/** Pulangkan nama bersih, atau lempar ralat yang mesra. `sebenar` = nama-nama akaun pengguna ini. */
function semak(nama, sebenar, screen) {
  const tolak = (m) => { throw new HttpsError('invalid-argument', m); };
  const n = kemas(nama);
  if (n.length < 2 || n.length > 20) tolak('Pilih nama antara 2 hingga 20 huruf ya 🤍');
  if (!/^[\p{L}\p{M}\p{N} .'’&-]+$/u.test(n) || !/\p{L}/u.test(n)) tolak('Guna huruf, nombor dan ruang sahaja ya 🤍');
  if ((n.match(/\p{N}/gu) || []).length > 4) tolak('Jangan letak nombor telefon atau IC, demi keselamatan anda 🤍');
  const r = rapat(n).replace(/[013457]/g, (c) => LEET[c]);
  if (/myriderku|admin|official|polis|police|kerajaan/.test(r) || /\.(com|my|net|app|org)\b/i.test(n)) tolak('Nama itu boleh mengelirukan orang. Cuba nama lain ya 🤍');
  if (screen) { try { screen(n, 'Nama'); } catch (_) { tolak('Jom pilih nama yang membuat semua orang tersenyum 🤍'); } }
  const w = kata(n);
  for (const x of sebenar || []) { const a = kata(x); if (w.filter((q) => a.includes(q)).length > 1) tolak('Ini nampak seperti nama sebenar anda. Demi privasi, pilih nama samaran ya 🤍'); }
  return n;
}

module.exports = (db, requireAuth, isAdmin, feat, opts = {}) => {
  const now = opts.now || (() => Date.now()), ttl = opts.ttl == null ? TTL : opts.ttl;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('namaSamaran');
  let tolakC = null, tolakAt = 0;
  async function senaraiTolak() { if (!tolakC || now() - tolakAt >= ttl) { tolakC = (await val('samaran/tolak')) || {}; tolakAt = now(); } return tolakC; }

  /** Nama samaran seorang pengguna, atau null (suis mati / belum pilih). Ralat tidak menjejaskan pemanggil. */
  async function nama(uid) {
    try { if (!UID.test(String(uid || '')) || !(await on())) return null; const x = await val('samaran/u/' + uid); return (x && x.n) || null; } catch (_) { return null; }
  }
  /** Banyak pengguna sekali gus: { uid: nama }. */
  async function peta(uids) {
    const out = {};
    try { if (!uids.length || !(await on())) return out; await Promise.all([...new Set(uids)].filter((u) => UID.test(String(u))).map(async (u) => { const x = await val('samaran/u/' + u); if (x && x.n) out[u] = x.n; })); } catch (_) {}
    return out;
  }
  /** Siaran, komen dan cache lama menyimpan salinan nama. Nama yang dipadam Admin ditukar kepada "Ahli" semasa dibaca. */
  async function bersih(data) {
    let T; try { T = await senaraiTolak(); } catch (_) { return data; }
    if (!Object.keys(T).length) return data;
    const jalan = (x) => {
      if (Array.isArray(x)) x.forEach(jalan);
      else if (x && typeof x === 'object') for (const k of Object.keys(x)) {
        if (typeof x[k] === 'object') jalan(x[k]);
        else if (typeof x[k] === 'string' && ['n', 'fromN', 'reN', 'scoutN', 'name', 'nama', 'oleh'].includes(k) && x[k].length <= 40 && T[kunci(x[k])]) x[k] = 'Ahli';
      }
    };
    jalan(data); return data;
  }

  const api = {};
  api.samaran = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || 'saya');
    if (op === 'senarai' || op === 'padam') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      if (op === 'senarai') {   // terbaharu dahulu; Admin nampak nama sebenar
        const U = (await db.ref('samaran/u').orderByChild('at').limitToLast(200).once('value')).val() || {};
        const list = await Promise.all(Object.entries(U).map(async ([u, x]) => { const [c, r] = await Promise.all([val('customers/' + u + '/name'), val('riders/' + u + '/name')]); return { uid: u, samaran: x.n, at: x.at, sebenar: kemas(r || c).slice(0, 60) || '-', peranan: r ? 'Rider' : 'Pelanggan' }; }));
        return { ok: true, on: await on(), list: list.sort((a, b) => b.at - a.at) };
      }
      const u = String(d.uid || ''); if (!UID.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
      const x = await val('samaran/u/' + u); if (!x) throw new HttpsError('not-found', 'Nama samaran ini sudah tiada.');
      await db.ref('samaran').update({ ['tolak/' + kunci(x.n)]: { n: x.n, uid: u, at: now() }, ['u/' + u]: null, ['had/' + u]: null });   // had dibuang: pengguna boleh terus pilih nama lain
      tolakC = null;
      await db.ref('adminLogs').push({ type: 'samaran_padam', by: uid, uid: u, n: x.n, at: now() });
      return { ok: true };
    }
    if (!(await on())) return { ok: true, on: false };
    const [c, r, v, cur] = await Promise.all([...['customers/', 'riders/', 'vendors/'].map((p) => val(p + uid)), val('samaran/u/' + uid)]);
    const boleh = !!((c && c.status !== 'blocked' && (c.name || c.phone)) || (r && r.approved === true && r.suspended !== true));
    if (op === 'saya') { const h = Number(await val('samaran/had/' + uid)) || 0; return { ok: true, on: true, boleh, n: (cur && cur.n) || null, tukarSelepas: cur && now() - h < SELA ? h + SELA : null }; }
    if (op === 'buang') { await db.ref('samaran/u/' + uid).set(null); return { ok: true, on: true, n: null }; }   // kembali kepada nama pendek biasa
    if (op !== 'simpan') throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    if (!boleh || await val('social/banned/' + uid)) throw new HttpsError('failed-precondition', 'Nama samaran untuk akaun Pelanggan atau Rider yang aktif. Kedai kekal menggunakan nama kedai.');
    const n = semak(d.nama, [c && c.name, r && r.name, v && v.name].filter(Boolean), opts.screen), k = kunci(n);
    if (cur && cur.n === n) return { ok: true, on: true, n };
    const lain = () => new HttpsError('already-exists', 'Nama ini sudah dipakai orang lain. Cuba tambah sedikit kelainan ya 🤍');
    if (await val('samaran/tolak/' + k)) throw new HttpsError('invalid-argument', 'Nama ini tidak boleh digunakan. Cuba nama lain ya 🤍');
    if (Object.values((await val('vshops')) || {}).some((s) => s && s.name && rapat(s.name) === rapat(n))) throw lain();   // jangan menyamar sebagai kedai
    const milik = await val('samaran/i/' + k); if (milik && milik !== uid) throw lain();
    // had dikunci dahulu supaya dua permintaan serentak tidak menempah dua nama
    const t = now(), h = await db.ref('samaran/had/' + uid).transaction((x) => (x && t - Number(x) < SELA ? undefined : t));
    if (!h.committed) throw new HttpsError('failed-precondition', 'Nama samaran boleh ditukar sekali setiap 7 hari, supaya kawan-kawan masih mengenali anda 🤍');
    const i = await db.ref('samaran/i/' + k).transaction((x) => (x && x !== uid ? undefined : uid));
    if (!i.committed) { await db.ref('samaran/had/' + uid).set(null); throw lain(); }
    await db.ref('samaran/u/' + uid).set({ n, at: t });
    return { ok: true, on: true, n };
  };
  return { api, nama, peta, bersih };
};
Object.assign(module.exports, { semak, kunci });
