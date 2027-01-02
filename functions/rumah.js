/* MYRIDERKU — 🏠 Profil Rumah (kos sifar). Pelanggan (akaun sebenar) simpan pilihan tetap: tahap pedas, alahan dan nota tetap.
   Di checkout, ringkasan diisi automatik ke ruangan Catatan (boleh diubah/dipadam sebelum hantar) → sampai kepada kedai seperti nota biasa.
   Tiada perubahan pada harga, bayaran atau aliran pesanan. Data: rumah/{uid} = {pedas, alahan:[...], lain, nota, auto, at}.
   Suis Admin: profilRumah (lalai MATI). Alahan ialah makluman kepada kedai — bukan jaminan; alahan serius perlu disahkan terus dengan kedai. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const PEDAS = ['', 'Tidak pedas', 'Pedas sikit', 'Pedas sederhana', 'Pedas'];
const ALAHAN = { kacang: 'Kacang', laut: 'Makanan laut', udang: 'Udang', susu: 'Susu', telur: 'Telur', gluten: 'Gandum/gluten', soya: 'Soya' };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F\[\]#]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

function line(r) {
  if (!r) return '';
  const p = [];
  if (PEDAS[r.pedas]) p.push('🌶️ ' + PEDAS[r.pedas]);
  const al = (r.alahan || []).filter((k) => ALAHAN[k]).map((k) => ALAHAN[k]).concat(r.lain ? [r.lain] : []);
  if (al.length) p.push('⚠️ Alahan: ' + al.join(', '));
  if (r.nota) p.push('📝 ' + r.nota);
  return p.join(' · ').slice(0, 150);
}

module.exports = (db, requireAuth, deps) => {
  deps = deps || {};
  const feat = deps.feat;
  const real = (req) => { const p = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider; return p && p !== 'anonymous'; };
  const api = {};
  api.rumah = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    const uid = requireAuth(req);
    const on = await feat.isOn('profilRumah');
    const ref = db.ref('rumah/' + uid);
    if (op === 'get') {
      if (!on) return { enabled: false };
      const r = (await ref.once('value')).val();
      return { enabled: true, profile: r ? { pedas: r.pedas || 0, alahan: r.alahan || [], lain: r.lain || '', nota: r.nota || '', auto: r.auto !== false } : null, line: line(r), pedasList: PEDAS, alahanList: ALAHAN };
    }
    if (!on) throw new HttpsError('failed-precondition', 'Profil Rumah belum diaktifkan.');
    if (!real(req)) throw new HttpsError('permission-denied', 'Log masuk dengan akaun untuk menyimpan Profil Rumah.');
    if (op === 'set') {
      const pedas = Math.floor(+d.pedas); if (!(pedas >= 0 && pedas <= 4)) throw new HttpsError('invalid-argument', 'Tahap pedas tidak sah.');
      const alahan = [...new Set((Array.isArray(d.alahan) ? d.alahan : []).map(String).filter((k) => ALAHAN[k]))];
      const r = { pedas, alahan, lain: clean(d.lain, 40), nota: clean(d.nota, 80), auto: d.auto !== false, at: Date.now() };
      if (!r.pedas && !r.alahan.length && !r.lain && !r.nota) { await ref.remove(); return { ok: true, profile: null, line: '' }; }
      await ref.set(r);
      return { ok: true, profile: { pedas: r.pedas, alahan: r.alahan, lain: r.lain, nota: r.nota, auto: r.auto }, line: line(r) };
    }
    if (op === 'clear') { await ref.remove(); return { ok: true }; }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return { api, line };
};
module.exports.line = line;
