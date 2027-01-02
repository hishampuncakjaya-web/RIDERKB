/* MYRIDERKU — Maklumat Bank pengguna (Customer / Rider / Vendor / Pembimbing).
   Keperluan Pengasas (13 Dis 2026): semua pengguna mesti ada maklumat bank untuk menuntut pendapatan, pengeluaran wallet dan sebagainya.
   - Disimpan di bankAccounts/{uid}. Rules: TIADA bacaan/tulisan klien. Hanya callable di bawah yang boleh membaca atau menulis.
   - Pemilik hanya nampak nombor akaun separa (****1234). Admin nampak penuh untuk tujuan pemindahan.
   - Setiap simpanan atau perubahan meletakkan status 'pending'. Admin mesti sahkan sebelum pengeluaran dibenarkan (anti-penipuan).
   - Jejak audit: bankAudit/{uid}/{id}. Had perubahan: 5 sehari (bankRL/{uid}/{hari}).
   Modul ini tiada kesan kewangan: ia tidak mengubah wallet, formula atau ledger. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

/* Kod BIC/SWIFT bank Malaysia, iaitu format bank_code yang digunakan oleh Payment Order Billplz. */
const BANKS = {
  MBBEMYKL: 'Maybank', BIMBMYKL: 'Bank Islam', BKRMMYKL: 'Bank Rakyat', CIBBMYKL: 'CIMB Bank', PBBEMYKL: 'Public Bank',
  RHBBMYKL: 'RHB Bank', HLBBMYKL: 'Hong Leong Bank', ARBKMYKL: 'AmBank', BSNAMYK1: 'BSN', BMMBMYKL: 'Bank Muamalat',
  PHBMMYKL: 'Affin Bank', MFBBMYKL: 'Alliance Bank', AGOBMYKL: 'Agrobank', AFBQMYKL: 'MBSB Bank', OCBCMYKL: 'OCBC Bank',
  UOVBMY2L: 'UOB Malaysia', HBMBMYKL: 'HSBC Bank Malaysia', SCBLMYKX: 'Standard Chartered', RJHIMYKL: 'Al Rajhi Bank',
  KFHOMYKL: 'Kuwait Finance House', CITIMYKL: 'Citibank', BKCHMYKL: 'Bank of China',
};
const ROLES = { customer: 'customers/', rider: 'riders/', vendor: 'vendors/' };
const DAY_LIMIT = 5;
const mask = (no) => { const s = String(no || ''); return s ? '****' + s.slice(-4) : ''; };
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
const dayKey = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);   // hari waktu Malaysia

module.exports = (db, requireAuth, isAdmin, opts = {}) => {
  const api = {};
  const tx = (ref, fn) => ref.transaction(fn, undefined, false);

  function view(b) {
    if (!b) return { has: false, status: 'none' };
    return { has: true, status: b.status, bankCode: b.bankCode, bankName: BANKS[b.bankCode] || b.bankCode, account: mask(b.accountNo),
      accountName: b.accountName, updatedAt: b.updatedAt || null, verifiedAt: b.verifiedAt || null, note: b.status === 'rejected' ? (b.note || '') : '' };
  }

  api.banks = () => BANKS;

  api.bankGet = async (req) => {
    const uid = requireAuth(req);
    const b = (await db.ref('bankAccounts/' + uid).once('value')).val();
    return Object.assign(view(b), { banks: BANKS });
  };

  api.bankSave = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const bankCode = String(d.bankCode || '').toUpperCase();
    if (!BANKS[bankCode]) throw new HttpsError('invalid-argument', 'Sila pilih bank daripada senarai.');
    const accountNo = String(d.accountNo || '').replace(/[\s-]/g, '');
    if (!/^\d{6,20}$/.test(accountNo)) throw new HttpsError('invalid-argument', 'Nombor akaun mesti 6 hingga 20 digit (nombor sahaja).');
    const accountName = cleanName(d.accountName);
    if (accountName.length < 3) throw new HttpsError('invalid-argument', 'Isi nama pemegang akaun seperti dalam buku bank.');
    if (d.confirm !== true) throw new HttpsError('failed-precondition', 'Sila sahkan maklumat bank adalah milik anda.');
    const ref = db.ref('bankAccounts/' + uid), now = Date.now();
    const cur = (await ref.once('value')).val();
    if (cur && cur.bankCode === bankCode && cur.accountNo === accountNo && cur.accountName.toUpperCase() === accountName.toUpperCase() && cur.status !== 'rejected') {
      return Object.assign(view(cur), { unchanged: true });
    }
    // Sudah dihantar & sedang disemak → dikunci sehingga keputusan (elak tukar-tukar semasa semakan / hantar berulang).
    if (cur && cur.status === 'pending') throw new HttpsError('failed-precondition', 'Maklumat Bank anda sedang disemak oleh Pasukan Pengesahan. Anda boleh menukarnya selepas keputusan dibuat. Jika tersilap, hubungi Pasukan Sokongan melalui Chat.');
    let allowed = false;
    await tx(db.ref('bankRL/' + uid + '/' + dayKey(now)), (n) => { n = Number(n) || 0; if (n >= DAY_LIMIT) { allowed = false; return; } allowed = true; return n + 1; });
    if (!allowed) throw new HttpsError('resource-exhausted', 'Terlalu banyak perubahan hari ini. Cuba lagi esok atau hubungi Pasukan Sokongan MYRIDERKU.');
    const rec = { bankCode, accountNo, accountName, status: 'pending', updatedAt: now, submittedBy: uid };
    if (cur && cur.status === 'verified') rec.previous = { bankCode: cur.bankCode, last4: String(cur.accountNo).slice(-4), accountName: cur.accountName, verifiedAt: cur.verifiedAt || null };
    await ref.set(rec);
    await db.ref('bankAudit/' + uid).push({ at: now, action: cur ? 'change' : 'add', bankCode, last4: accountNo.slice(-4), by: uid });
    await db.ref('adminNotifications/bank/' + uid).set({ at: now, type: cur ? 'bank_changed' : 'bank_added', last4: accountNo.slice(-4) });
    return view(rec);
  };

  /* Nama berdaftar dari setiap peranan: Admin membandingkannya dengan nama pemegang akaun. */
  async function registeredNames(uid) {
    const out = {};
    await Promise.all(Object.keys(ROLES).map(async (r) => {
      const n = (await db.ref(ROLES[r] + uid).once('value')).val();
      if (n) out[r] = String(n.name || n.n || n.shopName || n.nm || '').slice(0, 80) || '(tiada nama)';
    }));
    return out;
  }

  /* Tiada profil Customer/Rider/Vendor: tunjuk kepada Admin siapa pemilik akaun (nama MyKad dalam pengesahan, log masuk). Baca sahaja. */
  async function pemilik(uid) {
    const k = (await db.ref('kyc/' + uid).once('value')).val() || {}, u = opts.authUser ? await opts.authUser(uid).catch(() => null) : null;
    return { kyc: String(k.fullName || '').slice(0, 80), kycStatus: String(k.status || '').slice(0, 20), email: (u && u.email) || '', phone: (u && u.phone) || '', created: (u && u.created) || null };
  }

  /* Permohonan pengeluaran yang BELUM diluluskan ke akaun yang tidak lagi sah (bank ditolak / ditukar) dibatalkan
     dan amaun yang ditahan dipulangkan ke wallet (ledger withdraw_release, sekali sahaja). Yang sudah diluluskan dibiarkan
     untuk Pasukan Kewangan (mungkin wang sudah dipindahkan). */
  const L = require('./lib/ledger'), WALLET = { rider: 'riders/', vendor: 'vendors/', mentor: 'pembimbing/' };
  async function releasePending(uid, reason, by, acc) {
    const all = (await db.ref('withdrawals').orderByChild('uid').equalTo(uid).once('value')).val() || {};
    let n = 0;
    for (const [id, w] of Object.entries(all)) {
      if (!w || w.status !== 'requested' || !WALLET[w.role]) continue;
      if (acc && (w.accountNo !== acc.accountNo || w.bankCode !== acc.bankCode)) continue;   // hanya ke akaun yang ditolak
      let ok = false;
      await tx(db.ref('withdrawals/' + id), (c) => { if (!c) return c; if (c.status !== 'requested') { ok = false; return; } ok = true; c.status = 'rejected'; c.rejectedAt = Date.now(); c.by = by || 'sistem'; c.note = reason; return c; });
      if (!ok) continue;
      const back = L.entryId(id, 'withdraw_release');
      await L.postEntry(db, back, { orderId: id, kind: 'withdraw_release', account: w.role + ':' + uid, amountSen: w.amountSen, status: 'recorded', note: reason, applyTo: { path: WALLET[w.role] + uid, field: 'wallet' } });
      await L.applyEntry(db, back, by || 'sistem');
      n++;
    }
    return n;
  }
  api.releasePending = releasePending;

  api.adminBankList = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const st = ['pending', 'verified', 'rejected'].includes(req.data && req.data.status) ? req.data.status : 'pending';
    const s = await db.ref('bankAccounts').orderByChild('status').equalTo(st).limitToFirst(200).once('value');
    const v = s.val() || {};
    const rows = await Promise.all(Object.keys(v).map(async (uid) => {
      const b = v[uid], registered = await registeredNames(uid), owner = Object.keys(registered).length ? null : await pemilik(uid);
      return { uid, status: b.status, bankCode: b.bankCode, bankName: BANKS[b.bankCode] || b.bankCode, accountNo: b.accountNo, accountName: b.accountName,
        updatedAt: b.updatedAt, verifiedAt: b.verifiedAt || null, note: b.note || '', previous: b.previous || null, registered, owner };
    }));
    rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return { status: st, rows };
  };

  api.adminBankReview = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, uid = String(d.uid || ''), action = String(d.action || '');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new HttpsError('invalid-argument', 'Pengguna tidak sah.');
    if (!['verify', 'reject'].includes(action)) throw new HttpsError('invalid-argument', 'Tindakan tidak sah.');
    const note = String(d.note || '').trim().slice(0, 200);
    if (action === 'reject' && note.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan sebab penolakan supaya pengguna boleh membetulkannya.');
    const expect = String(d.updatedAt || '');
    let outcome = 'not-found', rej = null;
    await tx(db.ref('bankAccounts/' + uid), (b) => {
      if (!b) { outcome = 'not-found'; return null; }   // null: biar RTDB cuba semula dengan nilai pelayan
      if (b.status !== 'pending') { outcome = 'not-pending'; return; }
      if (expect && String(b.updatedAt) !== expect) { outcome = 'changed'; return; }
      b.status = action === 'verify' ? 'verified' : 'rejected'; b.reviewedAt = Date.now(); b.reviewedBy = req.auth.uid;
      if (action === 'verify') { b.verifiedAt = b.reviewedAt; b.note = null; } else { b.note = note; rej = { accountNo: b.accountNo, bankCode: b.bankCode }; }
      outcome = 'ok'; return b;
    });
    const msg = { 'not-found': 'Maklumat bank tidak ditemui.', 'not-pending': 'Maklumat ini bukan lagi menunggu pengesahan.', changed: 'Pengguna telah mengubah maklumat bank. Muat semula senarai.' };
    if (outcome !== 'ok') throw new HttpsError('failed-precondition', msg[outcome]);
    await db.ref('bankAudit/' + uid).push({ at: Date.now(), action: action === 'verify' ? 'verified' : 'rejected', by: req.auth.uid, note: note || null });
    await db.ref('adminNotifications/bank/' + uid).remove();
    const dipulang = action === 'reject' ? await releasePending(uid, 'Maklumat Bank ditolak: ' + note + ' — amaun dipulangkan ke wallet.', req.auth.uid, rej) : 0;
    return { ok: true, uid, status: action === 'verify' ? 'verified' : 'rejected', dipulang };
  };

  /* Untuk pengeluaran: hanya akaun bank yang DISAHKAN Pasukan Pengesahan. */
  api.verifiedBank = async (uid) => {
    const b = (await db.ref('bankAccounts/' + uid).once('value')).val();
    if (!b) throw new HttpsError('failed-precondition', 'Sila isi Maklumat Bank dahulu sebelum membuat pengeluaran.');
    if (b.status === 'pending') throw new HttpsError('failed-precondition', 'Maklumat Bank anda sedang disemak oleh Pasukan Pengesahan. Pengeluaran boleh dibuat selepas disahkan.');
    if (b.status !== 'verified') throw new HttpsError('failed-precondition', 'Maklumat Bank anda ditolak. Sila kemas kini di halaman Maklumat Bank.');
    return { bankCode: b.bankCode, accountNo: b.accountNo, accountName: b.accountName, verifiedAt: b.verifiedAt || null };
  };

  return api;
};
module.exports.BANKS = BANKS;
module.exports.mask = mask;
