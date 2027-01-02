/* MYRIDERKU — 💰 PADANKAN BAYARAN (Transfer / DuitNow QR) — suis padanBayar, lalai MATI.
   Tahap 1: Admin taip jumlah dari notifikasi bank (cth. QRPayBiz) → senarai pesanan menunggu bayaran dengan jumlah itu
            ditonjolkan → Admin tekan "Sahkan diterima" (callable sedia ada adminVerifyManualPayment, tidak diubah).
   Tahap 2: Telefon Admin (MacroDroid, percuma) menghantar teks notifikasi bank ke callable duitMasuk dengan kunci rahsia.
            Pelayan membaca jumlah, mencari pesanan menunggu dengan jumlah TEPAT, dan:
              • tepat 1 padanan → payQueue/{id}/duit ditanda "duit masuk dikesan" + push Admin (Admin masih tekan Sahkan);
              • 0 / >1 padanan → push Admin untuk semak manual.
   KESELAMATAN WANG: modul ini TIDAK PERNAH menukar status bayaran, pesanan, ledger atau wallet. Pengesahan akhir
   kekal pada Admin melalui aliran sedia ada. Kunci disimpan sebagai hash SHA-256 (settings/padanBayar/keyHash).
   Nod: duitMasuk/{push} (log, Admin sahaja), payQueue/{id}/duit, settings/padanBayar. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const OPEN = ['manual_pending', 'proof_submitted', 'proof_rejected'];
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

/** Baca jumlah RM daripada teks notifikasi bank. null jika tiada. */
function bacaJumlah(t) {
  const s = String(t || '').replace(/\u00a0/g, ' ');
  const m = s.match(/(?:RM|MYR)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i) || s.match(/\b([0-9]{1,6}\.[0-9]{2})\b/);
  if (!m) return null;
  const n = r2(String(m[1]).replace(/,/g, ''));
  return n > 0 && n < 100000 ? n : null;
}

module.exports = function (db, deps) {
  deps = deps || {};
  const feat = deps.feat, isAdmin = deps.isAdmin || (() => false), nowF = deps.now || Date.now;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(feat && await feat.isOn('padanBayar'));

  /** Pesanan menunggu bayaran (dari payQueue) dengan jumlah tepat. */
  async function calon(amt) {
    const q = (await val('payQueue')) || {}, out = [], t = nowF();
    for (const [id, e] of Object.entries(q)) {
      if (!e) continue;
      const o = await val(e.kind === 'kedai' ? 'vorders/' + e.vendorUid + '/' + id : 'orders/' + id);
      if (!o || !o.payHold || o.paymentStatus === 'paid' || !o.payment || !OPEN.includes(o.payment.status) || ['batal', 'ditolak'].includes(o.status)) continue;
      if (Math.abs(r2(o.payment.amountDue) - amt) > 0.001) continue;
      if (t - Number(o.createdAt || e.at || t) > 6 * 3600e3) continue;   // hanya pesanan 6 jam terakhir
      out.push({ id, ref: o.ref || id, sudah: !!(e.duit && e.duit.at) });
    }
    return out;
  }

  /** Tahap 2 — dipanggil oleh telefon Admin (tanpa log masuk; kunci rahsia wajib). */
  async function masuk(req) {
    const d = (req && req.data) || {};
    if (!(await on())) throw new HttpsError('failed-precondition', 'Padankan Bayaran belum diaktifkan.');
    const st = (await val('settings/padanBayar')) || {};
    const k = String(d.k || '');
    if (!st.keyHash || k.length < 20 || !crypto.timingSafeEqual(Buffer.from(sha(k)), Buffer.from(String(st.keyHash)))) throw new HttpsError('permission-denied', 'Kunci tidak sah.');
    const t = nowF(), minit = Math.floor(t / 60e3);
    let lebih = false;   // had 30 notifikasi seminit
    await db.ref('settings/padanBayar/rl').transaction((x) => { if (x && x.m === minit) { if (x.n >= 30) { lebih = true; return; } return { m: minit, n: x.n + 1 }; } return { m: minit, n: 1 }; });
    if (lebih) throw new HttpsError('resource-exhausted', 'Terlalu banyak notifikasi.');
    const teks = String(d.t || '').slice(0, 400);
    const amt = d.amt != null && Number(d.amt) > 0 ? r2(d.amt) : bacaJumlah(teks);
    if (!amt) return { ok: true, amount: null, note: 'Tiada jumlah RM dalam teks.' };
    // Notifikasi sama dihantar dua kali (dalam 3 minit) → abaikan
    const h = sha(teks + '|' + amt).slice(0, 32), seen = await val('settings/padanBayar/seen/' + h);
    if (seen && t - seen < 180e3) return { ok: true, amount: amt, dup: true };
    await db.ref('settings/padanBayar/seen/' + h).set(t);
    const c = (await calon(amt)).filter((x) => !x.sudah);
    const ev = { at: t, amt, n: c.length, ids: c.slice(0, 5).map((x) => x.id), refs: c.slice(0, 5).map((x) => String(x.ref)), t: teks.slice(0, 160) };
    if (c.length === 1) await db.ref('payQueue/' + c[0].id + '/duit').set({ at: t, amt });
    await db.ref('duitMasuk').push(ev);
    if (deps.push) {
      const msg = c.length === 1 ? { title: '💚 Duit masuk RM' + amt.toFixed(2) + ' dikesan', body: 'Padan dengan pesanan #' + c[0].ref + '. Tekan untuk sahkan.' }
        : c.length ? { title: '💰 Duit masuk RM' + amt.toFixed(2), body: c.length + ' pesanan sama jumlah. Semak resit/masa dan pilih yang betul.' }
        : { title: '💰 Duit masuk RM' + amt.toFixed(2), body: 'Tiada pesanan menunggu dengan jumlah ini. Semak manual.' };
      await deps.push(Object.assign(msg, { url: 'admin-kewangan.html#k1pad', tag: 'adm-duit' })).catch(() => {});
    }
    return { ok: true, amount: amt, matched: c.length };
  }

  /** Admin: info / kunci baharu / log. */
  async function api(req) {
    if (!req || !req.auth || !isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || 'info');
    const st = (await val('settings/padanBayar')) || {};
    if (op === 'info') return { on: await on(), adaKunci: !!st.keyHash, kunciAt: st.keyAt || null };
    if (op === 'kunci') {
      const k = crypto.randomBytes(24).toString('base64url');
      await db.ref('settings/padanBayar').update({ keyHash: sha(k), keyAt: nowF(), keyBy: req.auth.uid });
      await db.ref('adminLogs').push({ at: nowF(), by: req.auth.uid, action: 'padanBayar_kunci' });
      return { kunci: k };   // dipaparkan SEKALI kepada Admin
    }
    if (op === 'log') {
      const v = (await db.ref('duitMasuk').orderByKey().limitToLast(20).once('value')).val() || {};
      return { list: Object.values(v).reverse().map((e) => ({ at: e.at, amt: e.amt, n: e.n, refs: e.refs || [] })) };
    }
    if (op === 'cari') {
      const amt = r2(d.amt); if (!(amt > 0)) throw new HttpsError('invalid-argument', 'Jumlah tidak sah.');
      return { amt, list: (await calon(amt)).map((x) => ({ id: x.id, ref: x.ref, duit: x.sudah })) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  }

  /** Tambah tanda "duit masuk dikesan" pada senarai Admin (tidak mengubah data). */
  async function perkaya(list) {
    const q = (await val('payQueue')) || {};
    (list || []).forEach((x) => { const e = q[x.orderId]; if (e && e.duit) x.duit = { at: e.duit.at, amt: e.duit.amt }; });
    (list || []).sort((a, b) => (!!b.duit) - (!!a.duit));
    return list;
  }
  async function untukPelanggan(orderId) {
    if (!/^[A-Za-z0-9_-]{6,100}$/.test(String(orderId || ''))) return null;
    const e = await val('payQueue/' + orderId + '/duit');
    return e && e.at ? e.at : null;
  }
  return { masuk, api, perkaya, untukPelanggan };
};
module.exports.bacaJumlah = bacaJumlah;
