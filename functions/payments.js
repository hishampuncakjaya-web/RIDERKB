/* MYRIDERKU V93 — Pembayaran Billplz (FPX/perbankan dalam talian, kad, e-wallet & DuitNow QR melalui halaman bil Billplz),
   topup wallet, pengeluaran (Payment Order) dan rekonsiliasi.

   FAIL-CLOSED: tanpa BILLPLZ_API_KEY + BILLPLZ_XSIGN_KEY + collection ID, semua fungsi menolak dengan 'failed-precondition'.
   Status 'paid' HANYA ditetapkan oleh: (1) callback dengan X-Signature sah DAN (2) semakan semula GET /v3/bills/{id}
   menunjukkan paid=true dengan amaun sama. Klik/redirect pelanggan TIDAK sekali-kali menandakan bayaran berjaya.

   PERLU DISAHKAN semasa ujian sandbox Billplz sebenar (dokumentasi penyedia boleh berubah):
     - format callback v3 & rentetan X-Signature (kunci+nilai, disusun, dicantum '|', HMAC-SHA256)
     - parameter & checksum API Payment Order v5 (pengeluaran) — dilumpuhkan secara lalai (settings/payments.payoutApiEnabled). */
'use strict';
const { tx } = require('./lib/tx');
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const L = require('./lib/ledger');
const fin = require('./lib/finance');
const OF = require('./lib/onlinefee');

const PURPOSES = ['order', 'marketplace', 'topup'];
const r2 = (n) => Math.round((+n || 0) * 100) / 100;

/** Rentetan sumber X-Signature Billplz: setiap pasangan (kecuali x_signature) → key+value, disusun menaik, dicantum '|'. */
function xSignatureSource(fields) {
  return Object.keys(fields).filter((k) => k !== 'x_signature').map((k) => k + String(fields[k] == null ? '' : fields[k]))
    .sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0).join('|');
}
function verifyXSignature(fields, key) {
  if (!key || !fields || !fields.x_signature) return false;
  const exp = crypto.createHmac('sha256', key).update(xSignatureSource(fields)).digest('hex');
  const got = String(fields.x_signature);
  return exp.length === got.length && crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(got));
}

module.exports = (db, requireAuth, isAdmin, secrets) => {
  const api = {};
  const conf = () => {
    const key = secrets.apiKey(), xkey = secrets.xKey(), collection = secrets.collectionId();
    if (!key || !xkey || !collection) throw new HttpsError('failed-precondition', 'Pembayaran dalam talian belum diaktifkan (akaun/kunci Billplz belum ditetapkan oleh MYRIDERKU). Sila guna Tunai/COD.');
    const base = secrets.sandbox() ? 'https://www.billplz-sandbox.com/api/' : 'https://www.billplz.com/api/';
    return { key, xkey, collection, base };
  };
  const bp = async (c, method, path, form) => {
    const res = await fetch(c.base + path, {
      method, headers: { Authorization: 'Basic ' + Buffer.from(c.key + ':').toString('base64'), ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
      body: form ? new URLSearchParams(form).toString() : undefined,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { console.error('Billplz', method, path, res.status, body); throw new HttpsError('unavailable', 'Penyedia pembayaran tidak dapat memproses permintaan. Cuba sebentar lagi.'); }
    return body;
  };

  /** Kira amaun di PELAYAN berdasarkan tujuan. */
  async function amountFor(uid, d) {
    if (d.purpose === 'order') {
      const id = String(d.orderId || ''); const o = (await db.ref('orders/' + id).once('value')).val();
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (o.pay !== 'online') throw new HttpsError('failed-precondition', 'Pesanan ini bukan bayaran dalam talian.');
      if (o.paymentStatus === 'paid') throw new HttpsError('already-exists', 'Pesanan ini telah dibayar.');
      if (['batal', 'ditolak'].includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan telah dibatalkan.');
      const fare = o.fare != null ? +o.fare : Math.max(0, +o.price - (+o.rainFee || 0));
      return { sen: fin.splitDelivery({ fare, rainFee: o.rainFee || 0, tip: o.tip || 0 }).sen.customerTotal, ref: { orderId: id }, label: 'Pesanan ' + (o.ref || id) };
    }
    if (d.purpose === 'marketplace') {
      const v = String(d.vendorUid || ''), id = String(d.orderId || '');
      const o = (await db.ref('vorders/' + v + '/' + id).once('value')).val();
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (o.pay !== 'online') throw new HttpsError('failed-precondition', 'Pesanan ini bukan bayaran dalam talian.');
      if (o.paymentStatus === 'paid') throw new HttpsError('already-exists', 'Pesanan ini telah dibayar.');
      if (['batal', 'ditolak'].includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan telah dibatalkan.');
      return { sen: fin.toSen(r2(o.total + (o.small || 0) + (o.fee || 0))), ref: { orderId: id, vendorUid: v }, label: 'Pesanan kedai ' + (o.ref || id) };
    }
    if (d.purpose === 'topup') {
      const role = d.role === 'vendor' ? 'vendor' : 'rider';
      const node = (await db.ref((role === 'vendor' ? 'vendors/' : 'riders/') + uid).once('value')).val();
      if (!node || node.approved !== true || node.suspended === true) throw new HttpsError('permission-denied', 'Akaun ' + role + ' belum diluluskan.');
      const amt = Number(d.amount);
      if (!(amt >= 10 && amt <= 1000)) throw new HttpsError('invalid-argument', 'Amaun topup mesti antara RM10 dan RM1000.');
      return { sen: fin.toSen(amt), ref: { role }, label: 'Topup wallet ' + role };
    }
    throw new HttpsError('invalid-argument', 'Tujuan pembayaran tidak sah.');
  }

  api.paymentCreate = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    if (!PURPOSES.includes(d.purpose)) throw new HttpsError('invalid-argument', 'Tujuan pembayaran tidak sah.');
    const c = conf();
    const a = await amountFor(uid, d);
    /* Caj pemprosesan FPX/Kad (ditanggung pembayar, keputusan Pengasas). Amaun asal a.sen tidak berubah. */
    const baseSen = a.sen, feeSen = OF.feeSen(baseSen, await OF.read(db)), totalSen = baseSen + feeSen;
    const prof = (await db.ref('customers/' + uid).once('value')).val() || {};
    const payId = 'pay_' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    await db.ref('payments/' + payId).set({ uid, customerUid: uid, purpose: d.purpose, ...a.ref, amountSen: totalSen, baseSen, feeSen, status: 'creating', provider: 'billplz', createdAt: Date.now() });
    const bill = await bp(c, 'POST', 'v3/bills', {
      collection_id: c.collection, name: String(prof.name || 'Pelanggan MYRIDERKU').slice(0, 60),
      mobile: String(prof.phone || ''), email: String(d.email || prof.email || 'tiada-emel@myriderku.my'),
      amount: String(totalSen), description: (a.label + (feeSen ? ' + caj FPX RM' + (feeSen / 100).toFixed(2) : '')).slice(0, 200),
      callback_url: secrets.callbackUrl(), redirect_url: secrets.returnUrl() + '?p=' + payId,
      reference_1_label: 'PayID', reference_1: payId,
    });
    if (!bill || !bill.id || Number(bill.amount) !== totalSen) throw new HttpsError('unavailable', 'Bil tidak dapat dicipta.');
    await Promise.all([
      db.ref('payments/' + payId).update({ status: 'pending', billId: bill.id, url: bill.url }),
      db.ref('billIndex/' + bill.id).set(payId),
    ]);
    return { ok: true, payId, url: bill.url, amount: totalSen / 100, base: baseSen / 100, fee: feeSen / 100 };
  };

  /** Tandakan dibayar SEKALI dan kenakan kesannya. Hanya dipanggil selepas pengesahan pelayan-ke-pelayan. */
  async function markPaid(payId, bill) {
    let first = false, p = null;
    await tx(db.ref('payments/' + payId), (cur) => {
      if (cur === null) return cur;
      if (cur.status === 'paid') { first = false; p = cur; return; }
      if (Number(bill.amount) !== Number(cur.amountSen) || String(bill.id) !== String(cur.billId)) { first = false; p = null; return; }
      cur.status = 'paid'; cur.paidAt = Date.now(); cur.providerPaidAt = bill.paid_at || null; first = true; p = cur; return cur;
    });
    if (!first || !p) return { first: false };
    /* Bayaran lama (sebelum caj FPX) tiada baseSen → seluruh amaun ialah amaun asal. */
    const feeSen = Number.isInteger(p.feeSen) && p.feeSen > 0 ? p.feeSen : 0;
    const baseSen = Number.isInteger(p.baseSen) ? p.baseSen : p.amountSen - feeSen;
    if (p.purpose === 'order') {
      await db.ref('orders/' + p.orderId).update({ paymentId: payId });
      if (secrets.onOrderPaid) await secrets.onOrderPaid(p.orderId, null);          // lepaskan pegangan bayar-dahulu + tawar Rider
      await db.ref('orders/' + p.orderId).update({ paymentStatus: 'paid' });
    }
    if (p.purpose === 'marketplace') {
      await db.ref('vorders/' + p.vendorUid + '/' + p.orderId).update({ paymentId: payId });
      if (secrets.onOrderPaid) await secrets.onOrderPaid(p.orderId, p.vendorUid);
      await db.ref('vorders/' + p.vendorUid + '/' + p.orderId).update({ paymentStatus: 'paid' });
      const del = await db.ref('orders/' + p.orderId).once('value');
      if (del.exists()) await db.ref('orders/' + p.orderId).update({ paymentStatus: 'paid', paymentId: payId });
    }
    if (p.purpose === 'topup') {
      const path = (p.role === 'vendor' ? 'vendors/' : 'riders/') + p.uid;
      const id = L.entryId(payId, 'topup');
      await L.postEntry(db, id, { orderId: payId, kind: 'wallet_topup', account: p.role + ':' + p.uid, amountSen: baseSen, status: 'recorded', applyTo: { path, field: 'wallet' }, note: 'Billplz ' + bill.id });
      await L.applyEntry(db, id, 'billplz');            // wang telah diterima & disahkan → kreditkan segera
    }
    await L.postEntry(db, L.entryId(payId, 'payment_in'), { orderId: p.orderId || payId, kind: 'payment_in', account: 'platform', amountSen: baseSen, status: 'recorded', note: 'Billplz ' + bill.id + ' (' + p.purpose + ')' });
    /* Caj FPX direkod berasingan (tiada applyTo → tiada kesan wallet; di luar komisen & penyelesaian). */
    if (feeSen > 0) await L.postEntry(db, L.entryId(payId, 'payment_fee_in'), { orderId: p.orderId || payId, kind: 'payment_fee_in', account: 'platform', amountSen: feeSen, status: 'recorded', note: 'Caj pemprosesan FPX ditanggung pembayar · Billplz ' + bill.id });
    return { first: true };
  }

  api.billplzWebhook = async (req, res) => {
    try {
      const c = conf();
      const fields = Object.assign({}, req.body || {});
      if (!verifyXSignature(fields, c.xkey)) { console.warn('Billplz: X-Signature tidak sah', fields.id); return res.status(400).send('bad signature'); }
      const payId = (await db.ref('billIndex/' + String(fields.id)).once('value')).val();
      if (!payId) return res.status(404).send('unknown bill');
      const bill = await bp(c, 'GET', 'v3/bills/' + encodeURIComponent(fields.id));    // semakan semula pelayan-ke-pelayan
      if (bill.paid === true && bill.state === 'paid') await markPaid(payId, bill);
      else await db.ref('payments/' + payId).update({ lastState: String(bill.state || ''), lastCallbackAt: Date.now() });
      return res.status(200).send('OK');
    } catch (e) { console.error('billplzWebhook', e); return res.status(500).send('error'); }
  };

  /** Pelanggan kembali dari halaman Billplz: TIDAK menanda bayaran; hanya paparkan status semasa dari database. */
  api.paymentStatus = async (req) => {
    const uid = requireAuth(req), payId = String((req.data || {}).payId || '');
    const p = (await db.ref('payments/' + payId).once('value')).val();
    if (!p || p.uid !== uid) throw new HttpsError('not-found', 'Bayaran tidak ditemui.');
    return { status: p.status, amount: p.amountSen / 100, fee: (p.feeSen || 0) / 100, purpose: p.purpose, orderId: p.orderId || null };
  };

  /** Rekonsiliasi: semak semula bil 'pending' dengan Billplz (callback yang tercicir). */
  api.adminReconcilePayments = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const c = conf();
    const snap = await db.ref('payments').orderByChild('status').equalTo('pending').limitToFirst(100).once('value');
    const out = {};
    for (const [payId, p] of Object.entries(snap.val() || {})) {
      if (!p.billId) { out[payId] = 'no-bill'; continue; }
      const bill = await bp(c, 'GET', 'v3/bills/' + encodeURIComponent(p.billId));
      if (bill.paid === true && bill.state === 'paid') out[payId] = (await markPaid(payId, bill)).first ? 'paid' : 'unchanged';
      else out[payId] = String(bill.state || 'due');
    }
    return { ok: true, results: out };
  };

  /* ---------------- Pengeluaran (Rider / Vendor / Pembimbing) ---------------- */
  const WALLET = { rider: 'riders/', vendor: 'vendors/', mentor: 'pembimbing/' };

  api.withdrawRequest = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const role = Object.keys(WALLET).includes(d.role) ? d.role : null;
    if (!role) throw new HttpsError('invalid-argument', 'Jenis akaun tidak sah.');
    const amount = Number(d.amount);
    /* Hanya akaun bank yang DISAHKAN Admin (bankAccounts/{uid}). Maklumat bank daripada klien diabaikan. */
    if (!secrets.bankOf) throw new HttpsError('failed-precondition', 'Modul Maklumat Bank tidak tersedia.');
    const { bankCode, accountNo, accountName } = await secrets.bankOf(uid);
    const ps = (await db.ref('settings/payments').once('value')).val() || {};
    const minW = Number(ps.withdrawMin || 20), feeRm = Number(ps.withdrawFee || 0);
    if (!(amount >= minW && amount <= 5000)) throw new HttpsError('invalid-argument', `Amaun pengeluaran mesti antara RM${minW} dan RM5000.`);
    const net = fin.withdrawalNet(amount, feeRm);                         // caj ditanggung pemohon
    const path = WALLET[role] + uid;
    const node = (await db.ref(path).once('value')).val();
    if (!node) throw new HttpsError('not-found', 'Akaun tidak ditemui.');
    if (role !== 'mentor' && (node.approved !== true || node.suspended === true)) throw new HttpsError('permission-denied', 'Akaun belum diluluskan atau digantung.');
    const minKeep = role === 'rider' ? Number((await db.ref('publicConfig/walletMinCash').once('value')).val()) || 0 : 0;
    const available = r2((+node.wallet || 0) - (+node.walletReserved || 0) - minKeep);
    if (amount > available) throw new HttpsError('failed-precondition', `Baki boleh dikeluarkan RM${Math.max(0, available).toFixed(2)}.`);
    const id = 'wd_' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
    await db.ref('withdrawals/' + id).set({ uid, role, amountSen: net.sen.amount, feeSen: net.sen.fee, netSen: net.sen.net, bankCode, accountNo, accountName, status: 'requested', createdAt: Date.now() });
    // Tahan amaun segera (elak pengeluaran berganda); dipulangkan jika ditolak.
    const hold = L.entryId(id, 'withdraw_hold');
    await L.postEntry(db, hold, { orderId: id, kind: 'withdraw_hold', account: role + ':' + uid, amountSen: -net.sen.amount, status: 'recorded', applyTo: { path, field: 'wallet' } });
    const minKeepSen = Math.round(minKeep * 100);
    const r = await L.applyEntry(db, hold, uid, { minAfterSen: (n) => Math.round((+n.walletReserved || 0) * 100) + minKeepSen });
    if (!r.applied) {                                                  // baki berubah serentak / tidak cukup → tiada tolakan
      await db.ref('withdrawals/' + id).update({ status: 'rejected', reason: 'Baki tidak mencukupi' });
      throw new HttpsError('failed-precondition', 'Baki tidak mencukupi.');
    }
    return { ok: true, id, amount: net.rm.amount, fee: net.rm.fee, net: net.rm.net, status: 'requested' };
  };

  api.adminReviewWithdrawal = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, id = String(d.id || ''), action = String(d.action || '');
    if (!['approve', 'reject', 'mark-paid'].includes(action)) throw new HttpsError('invalid-argument', 'Tindakan tidak sah.');
    const ref = db.ref('withdrawals/' + id);
    const w = (await ref.once('value')).val();
    if (!w) throw new HttpsError('not-found', 'Permohonan tidak ditemui.');
    const next = { approve: ['requested', 'approved'], reject: ['requested', 'rejected'], 'mark-paid': ['approved', 'paid'] }[action];
    let ok = false;
    await tx(ref, (cur) => { if (cur === null) return cur; if (cur.status !== next[0]) { ok = false; return; } cur.status = next[1]; cur[next[1] + 'At'] = Date.now(); cur.by = req.auth.uid; if (d.note) cur.note = String(d.note).slice(0, 200); if (d.reference) cur.reference = String(d.reference).slice(0, 80); ok = true; return cur; });
    if (!ok) throw new HttpsError('failed-precondition', 'Status permohonan telah berubah.');
    const path = WALLET[w.role] + w.uid;
    if (action === 'reject') {
      const back = L.entryId(id, 'withdraw_release');
      await L.postEntry(db, back, { orderId: id, kind: 'withdraw_release', account: w.role + ':' + w.uid, amountSen: w.amountSen, status: 'recorded', applyTo: { path, field: 'wallet' } });
      await L.applyEntry(db, back, req.auth.uid);
    }
    if (action === 'approve') {
      const ps = (await db.ref('settings/payments').once('value')).val() || {};
      if (ps.payoutApiEnabled === true) {
        try {
          const c = conf(); const epoch = Math.floor(Date.now() / 1000);
          const po = await bp(c, 'POST', 'v5/payment_orders', {
            payment_order_collection_id: secrets.payoutCollectionId(), bank_code: w.bankCode, bank_account_number: w.accountNo,
            name: w.accountName, description: 'Pengeluaran MYRIDERKU ' + id, total: String(w.netSen), reference_id: id, epoch: String(epoch),
            checksum: crypto.createHmac('sha512', c.xkey).update([secrets.payoutCollectionId(), w.accountNo, String(w.netSen), String(epoch)].join('')).digest('hex'),
          });
          await ref.update({ payoutId: po.id || null, payoutStatus: po.status || 'submitted' });
        } catch (e) { await ref.update({ payoutStatus: 'gagal-api', payoutError: String(e.message || e).slice(0, 200) }); }
      } else {
        await ref.update({ payoutStatus: 'manual', note: 'API Payment Order belum diaktifkan — Admin bayar secara manual dan tanda "mark-paid".' });
      }
    }
    if (action === 'mark-paid') {
      await L.postEntry(db, L.entryId(id, 'withdraw_paid'), { orderId: id, kind: 'withdraw_paid', account: w.role + ':' + w.uid, amountSen: w.netSen, status: 'recorded', note: 'Dibayar ' + (d.reference || '') + '; caj RM' + (w.feeSen / 100).toFixed(2) + ' ditanggung pemohon' });
      if (w.feeSen > 0) await L.postEntry(db, L.entryId(id, 'withdraw_fee'), { orderId: id, kind: 'withdraw_fee', account: w.role + ':' + w.uid, amountSen: w.feeSen, status: 'recorded' });
    }
    return { ok: true, id, status: next[1] };
  };

  return api;
};
module.exports.xSignatureSource = xSignatureSource;
module.exports.verifyXSignature = verifyXSignature;
