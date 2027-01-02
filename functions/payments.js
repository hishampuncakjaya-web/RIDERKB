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
      const tbSen = o.tb && o.tb.prepaid ? fin.toSen(r2((+o.tb.had || 0) - (+o.tb.kredit || 0))) : 0;   // 🛍️ Tolong Belikan bayar dahulu
      return { sen: fin.splitDelivery({ fare, rainFee: o.rainFee || 0, tip: o.tip || 0 }).sen.customerTotal + tbSen, ref: { orderId: id }, label: 'Pesanan ' + (o.ref || id) };
    }
    if (d.purpose === 'marketplace') {
      const v = String(d.vendorUid || ''), id = String(d.orderId || '');
      const o = (await db.ref('vorders/' + v + '/' + id).once('value')).val();
      if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (o.pay !== 'online') throw new HttpsError('failed-precondition', 'Pesanan ini bukan bayaran dalam talian.');
      if (o.paymentStatus === 'paid') throw new HttpsError('already-exists', 'Pesanan ini telah dibayar.');
      if (['batal', 'ditolak'].includes(o.status)) throw new HttpsError('failed-precondition', 'Pesanan telah dibatalkan.');
      return { sen: fin.toSen(r2(o.total + (o.small || 0) + (o.fee || 0) - (+o.kredit || 0))), ref: { orderId: id, vendorUid: v }, label: 'Pesanan kedai ' + (o.ref || id) };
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
    /* Satu bil terbuka sahaja bagi setiap pesanan (elak pelanggan membayar dua bil). Jumlah sama → guna semula bil sedia ada. */
    const oid = (d.purpose === 'order' || d.purpose === 'marketplace') ? String(d.orderId || '') : '';
    if (oid) {
      const open = (await db.ref('payOpen/' + oid).once('value')).val();
      if (open && open.payId) {
        const op = (await db.ref('payments/' + open.payId).once('value')).val();
        if (op && op.status === 'pending' && op.url && op.uid === uid && Number(op.amountSen) === totalSen)
          return { ok: true, payId: open.payId, url: op.url, amount: totalSen / 100, base: baseSen / 100, fee: feeSen / 100, reused: true };
        if (op && op.status === 'pending') {
          const r = await closeBill(c, open.payId, 'superseded');
          if (r === 'paid') throw new HttpsError('already-exists', 'Pesanan ini telah dibayar.');
          if (r !== 'expired') throw new HttpsError('unavailable', 'Bil sebelum ini belum dapat ditutup. Cuba sebentar lagi.');
        }
      }
    }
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
      ...(oid ? [db.ref('payOpen/' + oid).set({ payId, billId: bill.id, purpose: d.purpose, vendorUid: d.purpose === 'marketplace' ? String(d.vendorUid || '') : null, at: Date.now() })] : []),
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
    let late = null;
    if (p.purpose === 'order' || p.purpose === 'marketplace') {
      const path = p.purpose === 'order' ? 'orders/' + p.orderId : 'vorders/' + p.vendorUid + '/' + p.orderId;
      const o = (await db.ref(path).once('value')).val();
      let out = null;
      if (o && secrets.onOrderPaid) out = ((await secrets.onOrderPaid(p.orderId, p.purpose === 'order' ? null : p.vendorUid).catch(() => null)) || {}).out || null;
      late = lateReason(o, out, payId);
      if (!late) {
        await db.ref(path).update({ paymentId: payId, paymentStatus: 'paid' });
        if (p.purpose === 'marketplace') {
          const del = await db.ref('orders/' + p.orderId).once('value');
          if (del.exists()) await db.ref('orders/' + p.orderId).update({ paymentStatus: 'paid', paymentId: payId });
        }
      } else await flagRefund(payId, p, path, o, late);
      await dropOpen(p.orderId, payId);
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
    if (late) await L.postEntry(db, L.entryId(payId, 'refund_due'), { orderId: p.orderId || payId, kind: 'refund_due', account: 'platform', amountSen: -p.amountSen, status: 'recorded', note: 'Perlu dipulangkan kepada pelanggan (' + late + ') · Billplz ' + bill.id });
    return { first: true, late };
  }

  /* ---------- Bayaran lewat / berganda (wang diterima tetapi pesanan tidak boleh diteruskan) ---------- */
  const LATE_TXT = { paid_after_cancel: 'Dibayar selepas pesanan dibatalkan', double_payment: 'Bayaran berganda (pesanan sudah dibayar)', order_missing: 'Pesanan tidak ditemui', cancelled_after_paid: 'Pesanan dibatalkan selepas dibayar', rejected_after_paid: 'Kedai menolak pesanan yang sudah dibayar' };
  /** null = bayaran sah untuk pesanan ini; selain itu sebab wang perlu dipulangkan. */
  function lateReason(o, out, payId) {
    if (!o) return 'order_missing';
    if (out === 'ok') return null;
    if (o.paymentStatus === 'paid' || /^status-verified/.test(out || '')) return o.paymentId === payId ? null : 'double_payment';
    if (['batal', 'ditolak'].includes(o.status) || out === 'cancelled' || out === 'status-expired_unpaid') return 'paid_after_cancel';
    return null;                                    // pesanan lama tanpa pegangan bayar-dahulu: kekal seperti dahulu
  }
  async function flagRefund(payId, p, path, o, reason) {
    const at = Date.now(), amount = p.amountSen / 100;
    if (!/^man_/.test(payId)) await db.ref('payments/' + payId + '/refund').set({ state: 'needed', reason, amountSen: p.amountSen, at });
    await db.ref('refundQueue/' + payId).set({ state: 'needed', reason, amountSen: p.amountSen, orderId: p.orderId || null, ref: (o && o.ref) || null, uid: p.uid, purpose: p.purpose, vendorUid: p.vendorUid || null, at });
    if (o) await db.ref(path + '/lateRefund').set({ payId, amount, state: 'needed', reason, at });
    const cust = (await db.ref('customers/' + p.uid).once('value')).val() || {};
    await db.ref('reports').push({ type: 'refund', from: 'Sistem bayaran', name: cust.name || '', phone: cust.phone || '', ref: (o && o.ref) || p.orderId || '', orderId: p.orderId || null, payId, t: at,
      msg: '💸 ' + LATE_TXT[reason] + ': RM' + amount.toFixed(2) + ' diterima' + (/^man_/.test(payId) ? ' (Transfer/QR)' : ' melalui Billplz') + '. Pulangkan kepada pelanggan dan rekod di Admin Kewangan › Bayaran Perlu Dipulangkan.' });
    console.warn('Bayaran perlu dipulangkan', payId, reason);
    if (secrets.notisRefund) await Promise.resolve().then(() => secrets.notisRefund(payId, (o && o.ref) || p.orderId || payId)).catch(() => {});   // notis Admin sahaja
  }
  /** Pesanan SUDAH dibayar tetapi dibatalkan / ditolak → masuk senarai "Perlu Dipulangkan" SEKALI sahaja. Tiada wang bergerak di sini:
      Admin memulangkan dan merekod rujukan bank. Dikecualikan (sudah pulang sendiri): kredit, E-baucar dan Tolong Belikan bayar dahulu. */
  api.semakPulang = async (orderId, vendorUid) => {
    const path = vendorUid ? 'vorders/' + vendorUid + '/' + orderId : 'orders/' + orderId;
    const o = (await db.ref(path).once('value')).val();
    if (!o || !['batal', 'ditolak'].includes(o.status) || o.paymentStatus !== 'paid' || o.pay === 'cash') return { perlu: false };
    if (!vendorUid && o.marketplace && o.marketplace.vendorUid) return api.semakPulang(o.marketplace.oid || orderId, o.marketplace.vendorUid);   // wang direkod pada pesanan kedai
    const st = String((o.payment && o.payment.status) || '');
    if (['verified_kredit', 'verified_ebaucar'].includes(st) || (o.tb && o.tb.prepaid)) return { perlu: false, reason: 'pulang-sendiri' };
    let key, p;
    if (o.paymentId) {
      key = String(o.paymentId); p = (await db.ref('payments/' + key).once('value')).val();
      if (!p || p.refund) return { perlu: false, reason: p ? 'sudah' : 'tiada-rekod' };
    } else {
      if (st !== 'verified_manual') return { perlu: false, reason: 'tiada-rekod' };
      key = 'man_' + orderId; p = { amountSen: Math.round(Number(o.payment.amountDue) * 100), orderId, uid: o.customerUid || null, purpose: vendorUid ? 'marketplace' : 'order', vendorUid: vendorUid || null };
    }
    if (!(p.amountSen > 0)) return { perlu: false, reason: 'tiada-rekod' };
    const reason = o.status === 'ditolak' ? 'rejected_after_paid' : 'cancelled_after_paid';
    let baru = false;
    await tx(db.ref('refundQueue/' + key), (cur) => { baru = false; if (cur !== null && cur.purpose) return; baru = true;   // tanpa 'purpose' = percubaan terganggu → siapkan
      return { state: 'needed', reason, amountSen: p.amountSen, orderId, at: Date.now() }; });
    if (!baru) return { perlu: false, reason: 'sudah' };
    await L.postEntry(db, L.entryId(key, 'refund_due'), { orderId, kind: 'refund_due', account: 'platform', amountSen: -p.amountSen, status: 'recorded', note: 'Perlu dipulangkan kepada pelanggan (' + reason + ')' });
    await flagRefund(key, p, path, o, reason);
    return { perlu: true, key, rm: p.amountSen / 100 };
  };
  /** Cron: tangkap pembatalan yang terlepas. Hanya kes SELEPAS sapuan pertama; kes lama tidak disentuh (perlu semakan & kelulusan Pengasas). */
  api.sapuPulang = async (now) => {
    let mula = 0;
    await tx(db.ref('penjaga/pulangMula'), (c) => { mula = Number(c) || now; return mula; });
    const [os, vs] = await Promise.all(['orders', 'vorders'].map(async (p) => (await db.ref(p).once('value')).val() || {}));
    let n = 0;
    const satu = async (id, o, v) => {
      if (!o || o.paymentStatus !== 'paid' || !['batal', 'ditolak'].includes(o.status)) return;
      const t = o.t || {}; if (Math.max(+t.batal || 0, +t.ditolak || 0, +o.cancelledAt || 0) < mula) return;
      try { if ((await api.semakPulang(id, v)).perlu) n++; } catch (e) { console.error('sapuPulang', id, e.message); }
    };
    for (const [id, o] of Object.entries(os)) await satu(id, o, null);
    for (const [v, l] of Object.entries(vs)) for (const [id, o] of Object.entries(l || {})) await satu(id, o, v);
    return { n };
  };
  async function dropOpen(orderId, payId) {
    if (!orderId) return;
    await tx(db.ref('payOpen/' + orderId), (cur) => { if (cur === null || cur.payId === payId) return null; return; });
  }

  /** Tutup bil Billplz yang belum dibayar supaya tidak boleh dibayar lagi. 'expired' | 'paid' | 'retry' | 'skip'. */
  async function closeBill(c, payId, reason) {
    const p = (await db.ref('payments/' + payId).once('value')).val();
    if (!p || p.status !== 'pending' || !p.billId) return 'skip';
    let deleted = false;
    try { await bp(c, 'DELETE', 'v3/bills/' + encodeURIComponent(p.billId)); deleted = true; } catch (_) { /* bil mungkin sudah dibayar → semak */ }
    if (!deleted) {
      const bill = await bp(c, 'GET', 'v3/bills/' + encodeURIComponent(p.billId)).catch(() => null);
      if (bill && bill.paid === true && bill.state === 'paid') { await markPaid(payId, bill); return 'paid'; }
      if (!bill || bill.state !== 'deleted') return 'retry';
    }
    let ok = false;
    await tx(db.ref('payments/' + payId), (cur) => { if (cur === null) return null; if (cur.status !== 'pending') return; cur.status = 'expired'; cur.expiredAt = Date.now(); cur.closeReason = reason; ok = true; return cur; });
    if (ok && p.orderId) await dropOpen(p.orderId, payId);
    return ok ? 'expired' : 'skip';
  }

  /** Dipanggil bila pesanan bayar-dahulu tamat/dibatalkan. Gagal secara senyap (cron akan cuba semula). */
  api.closeOrderBills = async (orderId, reason) => {
    try {
      const open = (await db.ref('payOpen/' + orderId).once('value')).val();
      if (!open || !open.payId) return 'none';
      return await closeBill(conf(), open.payId, reason || 'order_closed');
    } catch (e) { console.error('closeOrderBills', orderId, e.message); return 'error'; }
  };

  /** Cron: tutup bil bagi pesanan yang sudah batal / dibayar cara lain / terlalu lama (24 jam). */
  api.sweepOpenBills = async (now) => {
    let c; try { c = conf(); } catch (_) { return { closed: 0 }; }
    const all = (await db.ref('payOpen').limitToFirst(100).once('value')).val() || {};
    let closed = 0;
    for (const [orderId, e] of Object.entries(all)) {
      if (!e || !e.payId) { await db.ref('payOpen/' + orderId).remove(); continue; }
      const path = e.purpose === 'marketplace' && e.vendorUid ? 'vorders/' + e.vendorUid + '/' + orderId : 'orders/' + orderId;
      const o = (await db.ref(path).once('value')).val();
      const dead = !o || ['batal', 'ditolak'].includes(o.status) || (o.paymentStatus === 'paid' && o.paymentId !== e.payId) || Number(e.at) < now - 24 * 3600e3;
      if (!dead) continue;
      try { if ((await closeBill(c, e.payId, !o ? 'order_missing' : 'order_closed')) !== 'retry') closed++; } catch (err) { console.error('sweepOpenBills', orderId, err.message); }
    }
    return { closed };
  };

  /* ---------- Admin: bayaran perlu dipulangkan ---------- */
  api.adminPaymentRefunds = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const q = (await db.ref('refundQueue').orderByKey().limitToLast(100).once('value')).val() || {};
    const rows = await Promise.all(Object.entries(q).map(async ([payId, r]) => {
      const cust = (await db.ref('customers/' + r.uid).once('value')).val() || {};
      return { payId, ...r, amount: r.amountSen / 100, refunded: r.refundedSen != null ? r.refundedSen / 100 : null, reasonText: LATE_TXT[r.reason] || r.reason, name: cust.name || '', phone: cust.phone || '' };
    }));
    rows.sort((a, b) => (a.state === 'needed' ? 0 : 1) - (b.state === 'needed' ? 0 : 1) || b.at - a.at);
    return { ok: true, rows };
  };
  api.adminPaymentRefund = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, payId = String(d.payId || ''), reference = String(d.reference || '').trim().slice(0, 60);
    const man = /^man_[A-Za-z0-9_-]{1,120}$/.test(payId);   // Transfer/QR: tiada rekod payments/, rekod penuh pada refundQueue
    if (!man && !/^pay_[A-Za-z0-9]{6,40}$/.test(payId)) throw new HttpsError('invalid-argument', 'ID bayaran tidak sah.');
    if (reference.length < 4) throw new HttpsError('invalid-argument', 'Masukkan no. rujukan pindahan bank pemulangan.');
    const p = (await db.ref((man ? 'refundQueue/' : 'payments/') + payId).once('value')).val();
    if (!p || !(man || p.refund)) throw new HttpsError('not-found', 'Bayaran ini tidak memerlukan pemulangan.');
    const sen = Math.round(Number(d.amount) * 100);
    if (!(sen > 0 && sen <= p.amountSen)) throw new HttpsError('invalid-argument', 'Amaun pemulangan mesti antara RM0.01 dan RM' + (p.amountSen / 100).toFixed(2) + '.');
    let ok = false; const at = Date.now();
    if (man) await tx(db.ref('refundQueue/' + payId), (cur) => { ok = false; if (cur === null) return null; if (cur.state !== 'needed') return; ok = true; return Object.assign({}, cur, { state: 'done', refundedSen: sen, reference, by: req.auth.uid, doneAt: at }); });
    else await tx(db.ref('payments/' + payId), (cur) => {
      if (cur === null) return null; if (!cur.refund || cur.refund.state !== 'needed') return;
      cur.status = 'refunded'; cur.refund = Object.assign({}, cur.refund, { state: 'done', refundedSen: sen, reference, by: req.auth.uid, doneAt: at }); ok = true; return cur;
    });
    if (!ok) throw new HttpsError('failed-precondition', 'Pemulangan sudah direkodkan.');
    await db.ref('refundQueue/' + payId).update({ state: 'done', refundedSen: sen, reference, doneAt: at });
    const path = p.purpose === 'marketplace' ? 'vorders/' + p.vendorUid + '/' + p.orderId : 'orders/' + p.orderId;
    if (p.orderId && (await db.ref(path + '/lateRefund').once('value')).exists()) await db.ref(path + '/lateRefund').update({ state: 'done', refunded: sen / 100, doneAt: at });
    await L.postEntry(db, L.entryId(payId, 'payment_refund'), { orderId: p.orderId || payId, kind: 'payment_refund', account: 'platform', amountSen: -sen, status: 'recorded', note: 'Dipulangkan kepada pelanggan · rujukan ' + reference });
    return { ok: true, refunded: sen / 100 };
  };

  api.billplzWebhook = async (req, res) => {
    try {
      const c = conf();
      const fields = Object.assign({}, req.body || {});
      if (!verifyXSignature(fields, c.xkey)) { console.warn('Billplz: X-Signature tidak sah', fields.id); return res.status(400).send('bad signature'); }
      const payId = (await db.ref('billIndex/' + String(fields.id)).once('value')).val();
      if (!payId) return res.status(404).send('unknown bill');
      const bill = await bp(c, 'GET', 'v3/bills/' + encodeURIComponent(fields.id));    // semakan semula pelayan-ke-pelayan
      if (bill.paid === true && bill.state === 'paid') await markPaid(payId, bill);
      else await db.ref('payments/' + payId).update({ lastState: String(bill.state || ''), lastCallbackAt: Date.now(), ...(fields.paid === 'false' || fields.paid === false ? { lastFailAt: Date.now() } : {}) });
      return res.status(200).send('OK');
    } catch (e) { console.error('billplzWebhook', e); return res.status(500).send('error'); }
  };

  /** Pelanggan kembali dari halaman Billplz: TIDAK menanda bayaran; hanya paparkan status semasa dari database. */
  api.paymentStatus = async (req) => {
    const uid = requireAuth(req), payId = String((req.data || {}).payId || '');
    const p = (await db.ref('payments/' + payId).once('value')).val();
    if (!p || p.uid !== uid) throw new HttpsError('not-found', 'Bayaran tidak ditemui.');
    const rf = p.refund || null;
    return { status: p.status, amount: p.amountSen / 100, fee: (p.feeSen || 0) / 100, purpose: p.purpose, role: p.role || null, orderId: p.orderId || null, vendorUid: p.vendorUid || null,
      failed: !!p.lastFailAt && p.status === 'pending',
      refund: rf ? { state: rf.state, reason: rf.reason, amount: (rf.refundedSen != null ? rf.refundedSen : rf.amountSen) / 100 } : null };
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

  /* 💵 Keluar Harian (suis keluarHarian, lalai MATI): minimum RM10, sekali sehari setiap akaun, dan masa bayaran yang jelas.
     Kunci harian withdrawHari/{role}/{uid} = { day, id, at } (pelayan sahaja). Permohonan yang ditolak tidak dikira. */
  const MYT = 8 * 36e5, hariMYT = (t) => new Date(t + MYT).toISOString().slice(0, 10), CUTOFF = 15;
  const harian = async () => !!(secrets.keluarHarian && await secrets.keluarHarian());
  const janji = (t) => { const d = new Date(t + MYT); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + (d.getUTCHours() < CUTOFF ? 1 : 2)) - MYT - 1; };   // hujung hari ini / esok
  async function kunciSibuk(k) {
    if (!k || k.day !== hariMYT(Date.now())) return false;
    const st = (await db.ref('withdrawals/' + k.id + '/status').once('value')).val();
    return st ? st !== 'rejected' : Date.now() - k.at < 6e4;             // tiada rekod selepas 1 minit = percubaan terputus
  }
  api.withdrawInfo = async (req) => {
    const uid = requireAuth(req), role = String((req.data || {}).role || '');
    if (!Object.keys(WALLET).includes(role)) throw new HttpsError('invalid-argument', 'Jenis akaun tidak sah.');
    const ps = (await db.ref('settings/payments').once('value')).val() || {}, on = await harian(), now = Date.now();
    return { harian: on, min: on ? 10 : Number(ps.withdrawMin || 20), fee: Number(ps.withdrawFee || 0), cutoff: CUTOFF,
      sudah: on && await kunciSibuk((await db.ref('withdrawHari/' + role + '/' + uid).once('value')).val()), bayarSebelum: on ? janji(now) : null, esok: on && hariMYT(janji(now)) !== hariMYT(now) };
  };

  api.withdrawRequest = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const role = Object.keys(WALLET).includes(d.role) ? d.role : null;
    if (!role) throw new HttpsError('invalid-argument', 'Jenis akaun tidak sah.');
    const amount = Number(d.amount);
    /* Hanya akaun bank yang DISAHKAN Pasukan Pengesahan (bankAccounts/{uid}). Maklumat bank daripada klien diabaikan. */
    if (!secrets.bankOf) throw new HttpsError('failed-precondition', 'Modul Maklumat Bank tidak tersedia.');
    const { bankCode, accountNo, accountName } = await secrets.bankOf(uid);
    const ps = (await db.ref('settings/payments').once('value')).val() || {};
    const hari = await harian();
    const minW = hari ? 10 : Number(ps.withdrawMin || 20), feeRm = Number(ps.withdrawFee || 0);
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
    if (hari) {                                                          // sekali sehari: tuntut kunci secara atomik (dua tekan serentak → satu sahaja)
      const kr = db.ref('withdrawHari/' + role + '/' + uid), lama = (await kr.once('value')).val(), now = Date.now(); let ok = !(await kunciSibuk(lama));
      if (ok) await tx(kr, (c) => { ok = !c || (lama && c.id === lama.id); return ok ? { day: hariMYT(now), id, at: now } : undefined; });
      if (!ok) throw new HttpsError('failed-precondition', 'Permohonan hari ini sudah diterima 🤍 Pengeluaran boleh dibuat sekali sehari. Jumpa lagi esok, ya.');
    }
    await db.ref('withdrawals/' + id).set({ ...(hari ? { bayarSebelum: janji(Date.now()) } : {}), uid, role, amountSen: net.sen.amount, feeSen: net.sen.fee, netSen: net.sen.net, bankCode, accountNo, accountName, status: 'requested', createdAt: Date.now() });
    // Tahan amaun segera (elak pengeluaran berganda); dipulangkan jika ditolak.
    const hold = L.entryId(id, 'withdraw_hold');
    await L.postEntry(db, hold, { orderId: id, kind: 'withdraw_hold', account: role + ':' + uid, amountSen: -net.sen.amount, status: 'recorded', applyTo: { path, field: 'wallet' } });
    const minKeepSen = Math.round(minKeep * 100);
    const r = await L.applyEntry(db, hold, uid, { minAfterSen: (n) => Math.round((+n.walletReserved || 0) * 100) + minKeepSen });
    if (!r.applied) {                                                  // baki berubah serentak / tidak cukup → tiada tolakan
      await db.ref('withdrawals/' + id).update({ status: 'rejected', reason: 'Baki tidak mencukupi' });
      throw new HttpsError('failed-precondition', 'Baki tidak mencukupi.');
    }
    return { ok: true, id, amount: net.rm.amount, fee: net.rm.fee, net: net.rm.net, status: 'requested', ...(hari ? { bayarSebelum: janji(Date.now()) } : {}) };
  };

  api.adminReviewWithdrawal = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, id = String(d.id || ''), action = String(d.action || '');
    if (!['approve', 'reject', 'mark-paid'].includes(action)) throw new HttpsError('invalid-argument', 'Tindakan tidak sah.');
    const ref = db.ref('withdrawals/' + id);
    const w = (await ref.once('value')).val();
    if (!w) throw new HttpsError('not-found', 'Permohonan tidak ditemui.');
    const next = { approve: ['requested', 'approved'], reject: ['requested', 'rejected'], 'mark-paid': ['approved', 'paid'] }[action];
    if (action === 'approve') {   // hanya ke akaun yang MASIH disahkan & sama dengan permohonan
      const b = (await db.ref('bankAccounts/' + w.uid).once('value')).val();
      if (!b || b.status !== 'verified' || b.accountNo !== w.accountNo || b.bankCode !== w.bankCode) throw new HttpsError('failed-precondition', 'Akaun bank permohonan ini tidak lagi disahkan. Tekan Tolak supaya amaun dipulangkan ke wallet pengguna.');
    }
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
    if (action !== 'approve' && secrets.notisKeluar && await harian()) { try { await secrets.notisKeluar(w, action === 'mark-paid'); } catch (e) { console.error('notisKeluar', e); } }
    return { ok: true, id, status: next[1] };
  };

  return api;
};
module.exports.xSignatureSource = xSignatureSource;
module.exports.verifyXSignature = verifyXSignature;
