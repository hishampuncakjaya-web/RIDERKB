/* MYRIDERKU — ⏱️ Jaminan Tepat Masa (suis jaminanTepat) & ⭐ Skor Kualiti Kedai (suis skorKualiti). Lalai MATI. Kos sifar.

   ⏱️ Jaminan Tepat Masa
   - Bila Vendor menanda pesanan SIAP lewat lebih 10 minit daripada janji (diterima + anggaran siap; pra-pesanan: slot),
     pelanggan terima Kredit Tepat Masa RM2 (sah 30 hari, maks 5 kredit aktif).
   - Kredit ditolak daripada MARKUP MYRIDERKU pada pesanan seterusnya (bukan harga Vendor, bukan upah Rider), DIHADKAN
     50% markup pesanan itu → MYRIDERKU sentiasa kekal untung. Formula komisen tidak berubah (input markup lebih kecil).
   - Pesanan yang menggunakan kredit dibatal/ditolak → kredit boleh diguna semula (disemak semasa guna).
   ⭐ Skor Kualiti Kedai (0–100, 30 hari, data sebenar sahaja, min 5 pesanan)
     35% kadar terima (tolak/batal oleh kedai) · 30% siap tepat masa · 25% penilaian pelanggan · 10% kepantasan terima.
     Dikira harian (kerja berjadual skorKedai) ke skorKedai/{v} (pelayan sahaja). Lencana ≥90 Cemerlang, ≥75 Dipercayai.
     Vendor lihat pecahan & tip penambahbaikan (tiada data dalaman syarikat dipaparkan). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');

const MIN = 60e3, HARI = 864e5, GRACE = 10 * MIN, KREDIT = 2, SAH = 30 * HARI, MAXK = 5, TETINGKAP = 30 * HARI;
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const UIDRE = /^[A-Za-z0-9_-]{1,128}$/, IDRE = /^[A-Za-z0-9_-]{6,128}$/;

/** Masa janji siap (ms) atau null jika tiada janji. */
function janji(o) {
  const t = o.t || {};
  if (o.sched && +o.sched.at > 0) return +o.sched.at;
  if (t.diterima && +o.prep > 0) return +t.diterima + (+o.prep) * MIN;
  return null;
}
const lewatMin = (o) => { const j = janji(o), s = o.t && +o.t.siap; return j && s && s > j + GRACE ? Math.round((s - j) / MIN) : 0; };

/** Skor daripada senarai pesanan 30 hari (fungsi tulen — diuji terus). */
function kira(orders, t) {
  const L = orders.filter((o) => o && +o.createdAt >= t - TETINGKAP && !o.payHold && !(o.status === 'batal' && !o.t?.diterima && !/kedai|respons/i.test(String(o.reason || ''))));
  const n = L.length;
  if (n < 5) return { n, baharu: true };
  const tolak = L.filter((o) => o.status === 'ditolak' || (o.status === 'batal' && /kedai|respons/i.test(String(o.reason || '')))).length;
  const J = L.filter((o) => janji(o) && o.t && o.t.siap), tepat = J.filter((o) => !lewatMin(o)).length;
  const R = L.filter((o) => o.rating && +o.rating.stars >= 1), avg = R.length ? R.reduce((a, o) => a + Math.min(5, +o.rating.stars), 0) / R.length : null;
  const A = L.filter((o) => o.t && o.t.diterima && +o.t.diterima > +o.createdAt && !o.sched).map((o) => (o.t.diterima - o.createdAt) / MIN).sort((a, b) => a - b);
  const med = A.length ? A[Math.floor(A.length / 2)] : null;
  const p = {
    terima: 1 - tolak / n,
    tepat: J.length ? tepat / J.length : 0.8,
    nilai: avg != null ? avg / 5 : 0.8,
    pantas: med == null ? 0.8 : med <= 5 ? 1 : med <= 15 ? 0.6 : 0.3,
  };
  const s = Math.round(100 * (0.35 * p.terima + 0.3 * p.tepat + 0.25 * p.nilai + 0.1 * p.pantas));
  return { n, s, lencana: s >= 90 ? 'cemerlang' : s >= 75 ? 'dipercayai' : null, p: { terima: Math.round(p.terima * 100), tepat: Math.round(p.tepat * 100), nilai: avg != null ? Math.round(avg * 10) / 10 : null, pantasMin: med != null ? Math.round(med) : null }, lewat: J.length - tepat, nJ: J.length, nR: R.length };
}

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, now = () => (deps.now ? deps.now() : Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const onT = () => feat.isOn('jaminanTepat'), onS = () => feat.isOn('skorKualiti');
  const pre = (m) => { throw new HttpsError('failed-precondition', m); };

  async function skorVendor(v, t) {
    const all = (await db.ref('vorders/' + v).orderByChild('createdAt').startAt(t - TETINGKAP).once('value')).val() || {};
    return kira(Object.values(all), t);
  }
  const usedFree = async (c) => { if (!c.guna) return true; const st = await val('vorders/' + c.gunaV + '/' + c.guna + '/status'); return !st || st === 'batal' || st === 'ditolak'; };

  const api = {};
  api.kualiti = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), t = now();
    if (op === 'on') return { tepat: await onT(), skor: await onS() };
    if (op === 'semua') {   // lencana untuk senarai kedai (awam)
      if (!(await onS())) return { map: {} };
      const all = (await val('skorKedai')) || {}, map = {};
      Object.entries(all).forEach(([v, x]) => { if (x && !x.baharu && x.s != null) map[v] = { s: x.s, l: x.lencana || null }; });
      return { map };
    }
    if (op === 'kedai') {
      if (!(await onS())) pre('Skor Kualiti belum dibuka.');
      const v = String(d.v || ''); if (!UIDRE.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
      const x = await val('skorKedai/' + v); return x ? { n: x.n, s: x.baharu ? null : x.s, lencana: x.lencana || null, baharu: !!x.baharu, p: x.p || null } : { baharu: true };
    }
    const uid = requireAuth(req);
    if (op === 'saya') {   // Vendor: skor langsung + tip
      if (!(await onS())) pre('Skor Kualiti belum dibuka.');
      if (!(await val('vendors/' + uid))) pre('Untuk Vendor sahaja.');
      const x = await skorVendor(uid, t), tip = [];
      if (!x.baharu) {
        if (x.p.terima < 95) tip.push('Elakkan menolak pesanan — tutup kedai atau hentikan item yang habis lebih awal.');
        if (x.p.tepat < 90) tip.push('Beri anggaran siap yang realistik semasa menerima pesanan, dan tanda Siap sebaik sahaja siap.');
        if (x.p.nilai != null && x.p.nilai < 4.5) tip.push('Semak ulasan pelanggan dan perbaiki rasa, bungkusan atau ketepatan item.');
        if (x.p.pantasMin != null && x.p.pantasMin > 5) tip.push('Terima pesanan dalam masa 5 minit — hidupkan notifikasi telefon.');
      }
      await db.ref('skorKedai/' + uid).set(Object.assign({ at: t }, x));
      return Object.assign({ tip }, x);
    }
    if (op === 'kredit') {   // Pelanggan: kredit tepat masa yang boleh digunakan
      if (!(await onT())) return { list: [] };
      const all = (await val('tmK/' + uid)) || {}, list = [];
      for (const [k, c] of Object.entries(all)) { if (c && c.exp > t && await usedFree(c)) list.push({ k, rm: c.rm, exp: c.exp, kedai: c.kedai || '', lewat: c.lewat }); }
      return { list: list.sort((a, b) => a.exp - b.exp) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };

  /** Dipanggil selepas Vendor menanda SIAP. */
  api.onReady = async (v, orderId, o) => {
    try {
      if (!o || !o.customerUid || o.customerUid === v || !(await onT())) return;   // anti-pakatan: Vendor beli dari kedai sendiri tiada kredit
      const m = lewatMin(o); if (!m) return;
      const t = now(), ref = db.ref('tmK/' + o.customerUid);
      const cur = (await ref.once('value')).val() || {};
      if (cur[orderId]) return;
      if (Object.values(cur).filter((c) => c && c.exp > t && !c.guna).length >= MAXK) return;
      const shop = (await val('vshops/' + v + '/name')) || '';
      await ref.child(orderId).set({ rm: KREDIT, at: t, exp: t + SAH, v, kedai: String(shop).slice(0, 60), ref: o.ref || '', lewat: m });
      if (push) push.toUser(o.customerUid, ['customer'], { title: '⏱️ Maaf, pesanan anda lewat ' + m + ' minit', body: 'Kredit Tepat Masa RM' + KREDIT.toFixed(2) + ' telah dimasukkan — ditolak automatik pada pesanan seterusnya (30 hari).', url: 'customer-shop.html', tag: 'tm-' + orderId }).catch(() => {});
    } catch (e) { console.error('kualiti onReady', orderId, e.message); }
  };

  /** createMarketplaceOrder: semak kredit & kira potongan (maks 50% markup). */
  api.credit = async (uid, k, markup) => {
    if (!(await onT())) return null;
    if (!IDRE.test(String(k || ''))) return null;
    const c = await val('tmK/' + uid + '/' + k), t = now();
    if (!c || !(c.exp > t) || !(await usedFree(c))) pre('Kredit Tepat Masa tidak lagi sah. Muat semula halaman.');
    const off = r2(Math.min(+c.rm || 0, Math.floor(markup * 0.5 * 100) / 100));
    return off > 0 ? { k, off } : null;
  };
  /** Tanda kredit digunakan oleh pesanan (atomik). */
  api.useCredit = async (uid, k, orderId, v) => {
    const c0 = await val('tmK/' + uid + '/' + k), free = c0 && c0.guna && c0.guna !== orderId ? await usedFree(c0) : true;
    let ok = false;
    await tx(db.ref('tmK/' + uid + '/' + k), (c) => {
      if (c === null) return null; ok = false;
      if (c.guna === orderId) { ok = true; return; }
      if (c.guna && !(c.guna === c0.guna && free)) return;
      c.guna = orderId; c.gunaV = v; c.gunaAt = now(); ok = true; return c;
    });
    if (!ok) pre('Kredit Tepat Masa sudah digunakan.');
  };

  /** Kerja berjadual harian: kira skor semua kedai diluluskan. */
  api.harian = async () => {
    if (!(await onS())) return { dikira: 0 };
    const vs = (await val('vendors')) || {}, t = now(); let n = 0;
    for (const [v, x] of Object.entries(vs)) {
      if (!x || x.approved !== true) continue;
      try { await db.ref('skorKedai/' + v).set(Object.assign({ at: t }, await skorVendor(v, t))); n++; } catch (e) { console.error('skorKedai', v, e.message); }
    }
    return { dikira: n };
  };
  return api;
};
module.exports.kira = kira;
module.exports.lewatMin = lewatMin;
