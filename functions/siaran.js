/* MYRIDERKU — 📣 Siaran Kedai ke Pengikut. Suis: siaranKedai (lalai MATI). Kos sifar.
   - Vendor (diluluskan) hantar mesej pendek (≤120 aksara) kepada pengikut kedai (social/followers/{v}) sebagai notifikasi telefon.
   - Had: 1 siaran percuma setiap minggu; Vendor Pro aktif (vendorPro/{uid}.until) 3 seminggu → nilai tambah langganan Pro sedia ada.
   - Tapisan kandungan sama seperti Komuniti (tiada kata kesat, nombor telefon atau pautan luar).
   - Pelanggan menerima paling banyak 1 siaran sehari daripada kedai yang sama (had push per pengguna sedia ada turut terpakai).
   - Rekod: siaran/{v}/{id} (pelayan sahaja). Tiada sentuhan wang, komisen, wallet atau settlement. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const UID = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_FOL = 2000;
const wk = (t) => { const d = new Date(t + 8 * 3600e3); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10); };   // Isnin minggu semasa (MYT)

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const { feat, push, screen } = deps;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('siaranKedai'));
  const hadOf = async (uid) => { const p = await val('vendorPro/' + uid); return (p && +p.until > Date.now()) ? 3 : 1; };

  const ops = {};
  ops.lihat = async (uid) => {
    const [had, used, fc, list] = await Promise.all([hadOf(uid), val('siaranW/' + uid + '/' + wk(Date.now())), val('social/followerCount/' + uid), val('siaran/' + uid)]);
    const items = Object.entries(list || {}).map(([id, x]) => ({ id, text: x.text, at: x.at, n: x.n || 0 })).sort((a, b) => b.at - a.at).slice(0, 10);
    return { ok: true, enabled: await on(), had, baki: Math.max(0, had - (+used || 0)), pengikut: +fc || 0, pro: had > 1, items };
  };
  ops.hantar = async (uid, d) => {
    if (!(await on())) throw new HttpsError('failed-precondition', 'Siaran Kedai belum diaktifkan oleh Pasukan MYRIDERKU.');
    const [vend, shop] = await Promise.all([val('vendors/' + uid), val('vshops/' + uid)]);
    if (!vend || vend.approved !== true || vend.suspended === true || !shop) throw new HttpsError('permission-denied', 'Akaun kedai belum diluluskan.');
    const text = String(d.text || '').replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 120);
    if (text.length < 10) throw new HttpsError('invalid-argument', 'Tulis sekurang-kurangnya 10 aksara.');
    if (screen) screen(text, 'Siaran');
    const fol = Object.keys((await val('social/followers/' + uid)) || {}).filter((f) => UID.test(f) && f !== uid).slice(0, MAX_FOL);
    if (!fol.length) throw new HttpsError('failed-precondition', 'Kedai anda belum ada pengikut. Kongsi pautan kedai dan minta pelanggan tekan "Ikuti".');
    const had = await hadOf(uid), wref = db.ref('siaranW/' + uid + '/' + wk(Date.now()));
    let ok = false;
    await tx(wref, (c) => { ok = false; if ((+c || 0) >= had) return; ok = true; return (+c || 0) + 1; });
    if (!ok) throw new HttpsError('resource-exhausted', had > 1 ? 'Had ' + had + ' siaran minggu ini telah digunakan. Cuba lagi minggu depan.' : 'Siaran percuma minggu ini telah digunakan. Langgan Vendor Pro untuk 3 siaran seminggu.');
    const now = Date.now(), ref = db.ref('siaran/' + uid).push(), nm = String(shop.name || 'Kedai').replace(/[<>]/g, '').slice(0, 30);
    await ref.set({ text, at: now, n: fol.length });
    let sent = 0;
    if (push) {
      for (let i = 0; i < fol.length; i += 100) {
        const r = await Promise.all(fol.slice(i, i + 100).map((f) => push.toUser(f, ['customer'], { title: '📣 ' + nm, body: text, url: 'customer-shop.html?kedai=' + uid, tag: 'siaran_' + uid }).catch(() => ({ sent: 0 }))));
        sent += r.filter((x) => x && x.sent > 0).length;
      }
    }
    await ref.child('sent').set(sent);
    return { ok: true, id: ref.key, pengikut: fol.length, sent };
  };
  /** Awam: siaran terkini kedai (7 hari) untuk halaman kedai. */
  ops.kedai = async (_uid, d) => {
    const v = String(d.v || ''); if (!UID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    if (!(await on())) return { ok: true, enabled: false, items: [] };
    const list = (await db.ref('siaran/' + v).limitToLast(5).once('value')).val() || {}, t0 = Date.now() - 7 * 864e5;
    return { ok: true, enabled: true, items: Object.values(list).filter((x) => +x.at > t0).map((x) => ({ text: x.text, at: x.at })).sort((a, b) => b.at - a.at).slice(0, 3) };
  };

  const api = {};
  api.siaranKedai = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'kedai') return ops.kedai(null, d);
    const uid = requireAuth(req);
    if (!ops[op]) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    return ops[op](uid, d);
  };
  return { api, on };
};
