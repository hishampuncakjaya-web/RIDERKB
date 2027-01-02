/* MYRIDERKU RIDER OS — suis & pilihan paparan (FASA 1, keputusan Pengasas #3).
   - Suis Kunci Ciri `riderOS` (lalai MATI). Admin boleh hadkan kepada KUMPULAN PERINTIS (settings/riderOS/pilot/{uid}=true);
     jika senarai perintis kosong, semua Rider boleh memilih bila suis HIDUP.
   - Setiap Rider memilih Rider OS atau Rider Classic (riderPrefs/{uid}/ui). Lalai Classic untuk semua Rider.
   - Paparan sahaja: pesanan, status, wallet dan dispatch TIDAK berubah. Jika suis dimatikan, semua kembali ke Classic.
   Akses melalui backend sahaja (Rules: riderPrefs & settings tertutup kepada klien). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const UID = /^[A-Za-z0-9_-]{6,128}$/;

module.exports = function (db, requireAuth, isAdmin, feat) {
  const val = async (p) => (await db.ref(p).once('value')).val();
  async function availableFor(uid) {
    if (!(await feat.isOn('riderOS'))) return { available: false, pilotOnly: false };
    const pilot = (await val('settings/riderOS/pilot')) || {};
    const pilotOnly = Object.keys(pilot).length > 0;
    return { available: !pilotOnly || pilot[uid] === true, pilotOnly };
  }
  const api = {};
  api.riderOsStatus = async (req) => {
    const uid = requireAuth(req);
    const r = await val('riders/' + uid);
    if (!r) throw new HttpsError('permission-denied', 'Akaun Rider sahaja.');
    const a = await availableFor(uid), pref = (await val('riderPrefs/' + uid)) || {};
    return { ok: true, available: a.available, pilotOnly: a.pilotOnly, ui: a.available && pref.ui === 'os' ? 'os' : 'classic' };
  };
  api.riderSetUi = async (req) => {
    const uid = requireAuth(req), ui = String((req.data || {}).ui || '');
    if (!['os', 'classic'].includes(ui)) throw new HttpsError('invalid-argument', 'Pilihan paparan tidak sah.');
    if (!(await val('riders/' + uid))) throw new HttpsError('permission-denied', 'Akaun Rider sahaja.');
    if (ui === 'os' && !(await availableFor(uid)).available) throw new HttpsError('failed-precondition', 'Rider OS belum dibuka untuk akaun anda.');
    await db.ref('riderPrefs/' + uid).set({ ui, at: Date.now() });
    return { ok: true, ui };
  };
  /** Admin: op 'get' → senarai Rider diluluskan + status perintis; op 'pilot' {uid, on} → tambah/buang perintis. */
  api.adminRiderOs = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {};
    if (d.op === 'pilot') {
      const uid = String(d.uid || ''); if (!UID.test(uid)) throw new HttpsError('invalid-argument', 'Rider tidak sah.');
      const r = await val('riders/' + uid); if (!r || r.approved !== true) throw new HttpsError('failed-precondition', 'Rider belum diluluskan.');
      await db.ref('settings/riderOS/pilot/' + uid).set(d.on === true ? true : null);
      await db.ref('adminLogs').push({ type: 'rider_os_pilot', uid, on: d.on === true, by: req.auth.uid, at: Date.now() });
    }
    const [riders, pilot, prefs] = await Promise.all([val('riders'), val('settings/riderOS/pilot'), val('riderPrefs')]);
    const list = Object.entries(riders || {}).filter(([, r]) => r && r.approved === true)
      .map(([uid, r]) => ({ uid, n: String(r.name || '').slice(0, 60), plate: String(r.plate || '').slice(0, 16), pilot: !!(pilot || {})[uid], ui: ((prefs || {})[uid] || {}).ui || 'classic' }))
      .sort((a, b) => (b.pilot - a.pilot) || a.n.localeCompare(b.n));
    return { ok: true, on: await feat.isOn('riderOS'), pilotCount: Object.keys(pilot || {}).length, riders: list };
  };
  return api;
};
