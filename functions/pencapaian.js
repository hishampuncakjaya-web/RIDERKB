/* 🏆 Lencana Pencapaian Kedai (suis lencanaKedai) + ⭐ Vendor Nilai Rider (suis nilaiRiderVendor). Tiada wang disentuh.
   Pencapaian dikira daripada pesanan SELESAI sebenar (vorders) — tiada nombor rekaan. Penilaian Rider: sekali setiap pesanan,
   hanya oleh Vendor pesanan itu, hanya selepas Rider mengambil barang; disimpan untuk Admin & Rider (tidak mengubah formula Prestasi/ganjaran). */
const { HttpsError } = require('firebase-functions/v2/https');
const TANDA = [10, 50, 100, 250, 500, 1000, 2500, 5000];
const SEBAB = { lambat: 'Lambat ambil', sopan: 'Kurang sopan', salah: 'Salah ambil / tertinggal barang', tidakDatang: 'Tidak datang', lain: 'Lain-lain', cepat: 'Cepat & tepat masa', mesra: 'Mesra & sopan', teliti: 'Teliti semak barang' };
const NAIK = ['cepat', 'mesra', 'teliti'], TURUN = ['lambat', 'sopan', 'salah', 'tidakDatang', 'lain'];
const siap = (o) => o && (o.status === 'selesai' || (o.riderStatus === 'selesai' && o.status !== 'batal' && o.status !== 'ditolak'));

module.exports = (db, requireAuth, isAdmin, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const vendorOk = async (uid) => { const v = await val('vendors/' + uid); if (!v || v.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.'); };
  const api = {};

  /* ---------- 🏆 Lencana Pencapaian Kedai ---------- */
  const kira = async (uid) => {
    const c = await val('vstat/' + uid);
    if (c && Date.now() - (+c.at || 0) < 10 * 60e3) return +c.n || 0;
    const all = (await val('vorders/' + uid)) || {};
    const n = Object.values(all).filter(siap).length;
    await db.ref('vstat/' + uid).set({ n, at: Date.now() });
    return n;
  };
  api.pencapaian = async (req) => {
    const uid = requireAuth(req);
    if (!(await deps.feat.isOn('lencanaKedai'))) return { enabled: false };
    await vendorOk(uid);
    const n = await kira(uid), capai = TANDA.filter((t) => n >= t), next = TANDA.find((t) => n < t) || null;
    return { enabled: true, n, capai, terkini: capai.length ? capai[capai.length - 1] : null, next, baki: next ? next - n : 0 };
  };

  /* ---------- ⭐ Vendor Nilai Rider ---------- */
  api.nilaiRider = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || '');
    if (!(await deps.feat.isOn('nilaiRiderVendor'))) return { enabled: false };
    if (op === 'sebab') return { enabled: true, naik: NAIK.map((k) => [k, SEBAB[k]]), turun: TURUN.map((k) => [k, SEBAB[k]]) };
    if (op === 'nilai') {
      await vendorOk(uid);
      const id = String(d.orderId || ''); if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
      const o = await val('vorders/' + uid + '/' + id);
      if (!o) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
      if (!o.riderUid || !(o.riderStatus === 'diambil' || o.riderStatus === 'selesai')) throw new HttpsError('failed-precondition', 'Nilai Rider selepas Rider mengambil barang.');
      const v = d.v === 1 || d.v === -1 ? d.v : null; if (!v) throw new HttpsError('invalid-argument', 'Pilih 👍 atau 👎.');
      const s = String(d.sebab || ''); if (!(v === 1 ? NAIK : TURUN).includes(s)) throw new HttpsError('invalid-argument', 'Pilih sebab.');
      const nota = String(d.nota || '').replace(/\s+/g, ' ').trim().slice(0, 160);
      const key = uid + '_' + id, rec = { v, sebab: s, nota: nota || null, vendor: uid, orderId: id, at: Date.now() };
      const r = await db.ref('riderVR/' + o.riderUid + '/list/' + key).transaction((cur) => (cur ? undefined : rec));
      if (!r.committed) throw new HttpsError('already-exists', 'Anda sudah menilai Rider untuk pesanan ini.');
      await db.ref('riderVR/' + o.riderUid + '/sum').transaction((c) => { c = c || { naik: 0, turun: 0, sebab: {} }; c[v === 1 ? 'naik' : 'turun'] = (+c[v === 1 ? 'naik' : 'turun'] || 0) + 1; c.sebab = c.sebab || {}; c.sebab[s] = (+c.sebab[s] || 0) + 1; return c; });
      await db.ref('vorders/' + uid + '/' + id + '/vrNilai').set(v);
      return { enabled: true, ok: true };
    }
    if (op === 'saya') {   // Rider: ringkasan sahaja (tanpa identiti kedai / nota individu)
      const sum = (await val('riderVR/' + uid + '/sum')) || { naik: 0, turun: 0, sebab: {} };
      return { enabled: true, naik: +sum.naik || 0, turun: +sum.turun || 0, puji: NAIK.map((k) => [SEBAB[k], +(sum.sebab || {})[k] || 0]).filter((x) => x[1] > 0) };
    }
    if (op === 'admin') {
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const r = String(d.riderUid || ''); if (!/^[A-Za-z0-9_-]{6,128}$/.test(r)) throw new HttpsError('invalid-argument', 'Rider tidak sah.');
      const x = (await val('riderVR/' + r)) || {}, list = Object.values(x.list || {}).sort((a, b) => b.at - a.at).slice(0, 30).map((e) => ({ v: e.v, sebab: SEBAB[e.sebab] || e.sebab, nota: e.nota || '', vendor: e.vendor, orderId: e.orderId, at: e.at }));
      return { enabled: true, sum: x.sum || { naik: 0, turun: 0 }, list };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  /* ---------- ⏱️ Masa Sedia Kedai (suis masaSedia): median minit dari Diterima → Siap, 40 pesanan terkini sebenar ---------- */
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const prepList = (all) => Object.values(all || {}).filter((o) => o && o.t && +o.t.diterima && +o.t.siap > +o.t.diterima)
    .sort((a, b) => (+b.t.siap) - (+a.t.siap)).slice(0, 40).map((o) => (o.t.siap - o.t.diterima) / 60e3).filter((m) => m > 0.5 && m < 240);
  const globalPrep = async () => {
    const c = await val('prepGlobal'); if (c && Date.now() - (+c.at || 0) < 6 * 3600e3) return +c.med || null;
    const all = (await val('vorders')) || {}, per = [];
    Object.values(all).forEach((v) => { const L = prepList(v); if (L.length >= 5) per.push(med(L)); });
    const g = per.length >= 3 ? Math.round(med(per)) : null;
    await db.ref('prepGlobal').set({ med: g, n: per.length, at: Date.now() });
    return g;
  };
  api.masaSedia = async (req) => {
    const uid = requireAuth(req);
    if (!(await deps.feat.isOn('masaSedia'))) return { enabled: false };
    await vendorOk(uid);
    const L = prepList(await val('vorders/' + uid)), m = med(L), min = m == null ? null : Math.round(m);
    const g = await globalPrep();
    if (L.length >= 5 && min != null) await db.ref('vshops/' + uid + '/prepMin').set(Math.max(3, Math.min(90, min)));   // anggaran masa untuk pelanggan
    const tips = [];
    if (min != null && g != null && min > g + 3) tips.push('Sediakan bahan asas (nasi, sos, bungkusan) lebih awal pada waktu puncak.', 'Matikan menu yang lama disediakan bila kedai sibuk.', 'Gunakan butang "Tandakan siap" sebaik sahaja siap supaya Rider dimaklumkan segera.');
    else if (min != null) tips.push('Bagus! Kekalkan kepantasan ini — pelanggan dan Rider suka kedai yang cepat.');
    return { enabled: true, minit: min, sampel: L.length, platform: g, cukup: L.length >= 5, tips };
  };
  return api;
};
