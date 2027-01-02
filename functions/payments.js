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
const RJ = require('./lib/rujukan');

const MAN = /^(man|adu)_[A-Za-z0-9_-]{1,120}$/;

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
  const api = {}, keluar = require('./lib/keluar')(db);
  const PAJAK = 90e3;                                    // lebih lama daripada had masa fungsi (60 s)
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
    /* Pembayar membayar tepat amaun asal. Kos gerbang ditanggung MYRIDERKU dan direkod sebagai perbelanjaan (kosSen). */
    const totalSen = a.sen, kosSen = OF.kosSen(totalSen, await OF.read(db));
    const prof = (await db.ref('customers/' + uid).once('value')).val() || {};
    /* Satu bil terbuka sahaja bagi setiap pesanan (elak pelanggan membayar dua bil). Jumlah sama → guna semula bil sedia ada. */
    const oid = (d.purpose === 'order' || d.purpose === 'marketplace') ? String(d.orderId || '') : '';
    /* Kunci setiap pesanan: dua tekanan / dua telefon serentak tidak boleh mencipta dua bil. */
    const kunciBil = oid ? db.ref('payKunci/' + oid) : null, tk = crypto.randomBytes(6).toString('hex');
    if (kunciBil) { let dapat = false; await tx(kunciBil, (k) => { dapat = !(k && Date.now() - (+k.at || 0) < PAJAK); return dapat ? { k: tk, at: Date.now() } : undefined; });
      if (!dapat) throw new HttpsError('aborted', 'Halaman bayaran anda sedang disediakan. Tunggu sebentar dan cuba semula ya 🤍'); }
    try {
    if (oid) {
      const open = (await db.ref('payOpen/' + oid).once('value')).val();
      if (open && open.payId) {
        const op = (await db.ref('payments/' + open.payId).once('value')).val();
        if (op && op.status === 'pending' && op.url && op.uid === uid && Number(op.amountSen) === totalSen)
          return { ok: true, payId: open.payId, url: op.url, amount: totalSen / 100, base: totalSen / 100, fee: 0, reused: true };
        if (op && op.status === 'pending') {
          const r = await closeBill(c, open.payId, 'superseded');
          if (r === 'paid') throw new HttpsError('already-exists', 'Pesanan ini telah dibayar.');
          if (r !== 'expired') throw new HttpsError('unavailable', 'Bil sebelum ini belum dapat ditutup. Cuba sebentar lagi.');
        }
      }
    }
    const payId = 'pay_' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    await db.ref('payments/' + payId).set({ uid, customerUid: uid, purpose: d.purpose, ...a.ref, amountSen: totalSen, baseSen: totalSen, feeSen: 0, kosSen, status: 'creating', provider: 'billplz', createdAt: Date.now() });
    const bill = await bp(c, 'POST', 'v3/bills', {
      collection_id: c.collection, name: String(prof.name || 'Pelanggan MYRIDERKU').slice(0, 60),
      mobile: String(prof.phone || ''), email: String(d.email || prof.email || 'tiada-emel@myriderku.my'),
      amount: String(totalSen), description: a.label.slice(0, 200),
      callback_url: secrets.callbackUrl(), redirect_url: secrets.returnUrl() + '?p=' + payId,
      reference_1_label: 'PayID', reference_1: payId,
    });
    if (!bill || !bill.id || Number(bill.amount) !== totalSen) throw new HttpsError('unavailable', 'Bil tidak dapat dicipta.');
    await Promise.all([
      db.ref('payments/' + payId).update({ status: 'pending', billId: bill.id, url: bill.url }),
      db.ref('billIndex/' + bill.id).set(payId),
      ...(oid ? [db.ref('payOpen/' + oid).set({ payId, billId: bill.id, purpose: d.purpose, vendorUid: d.purpose === 'marketplace' ? String(d.vendorUid || '') : null, at: Date.now() })] : []),
    ]);
    return { ok: true, payId, url: bill.url, amount: totalSen / 100, base: totalSen / 100, fee: 0 };
    } finally { if (kunciBil) await tx(kunciBil, (k) => (k === null || k.k === tk ? null : undefined)).catch(() => {}); }
  };

  /* Kesan bayaran (lepas pesanan / kredit topup / lejar) boleh DISAMBUNG jika pelayan terputus:
     payments/{id}/kesan = { at, siap } dan payKerja/{id} (pelayan sahaja) kekal sehingga semua kesan selesai.
     Setiap langkah guna ID lejar tetap, jadi sambungan tidak mengkreditkan wang dua kali. */

  /** Tandakan dibayar SEKALI dan kenakan kesannya. Hanya dipanggil selepas pengesahan pelayan-ke-pelayan. */
  async function markPaid(payId, bill, paksa, now) {
    let jalan = false, p = null; const at = now || Date.now();
    await db.ref('payKerja/' + payId).set({ at });
    await tx(db.ref('payments/' + payId), (cur) => {
      jalan = false; p = null;
      if (cur === null) return cur;
      p = cur;
      if (cur.status === 'refunded') return;             // wang sudah dipulangkan: webhook lewat tidak menghidupkannya semula
      if (cur.status === 'paid') {
        if (cur.kesan ? cur.kesan.siap : !paksa) return;  // selesai, atau rekod lama (hanya disambung atas arahan Admin)
        if (cur.kesan && at - (+cur.kesan.at || 0) < PAJAK) return;      // panggilan lain sedang memproses
      } else {
        if (Number(bill.amount) !== Number(cur.amountSen) || String(bill.id) !== String(cur.billId)) return;
        cur.status = 'paid'; cur.paidAt = at; cur.providerPaidAt = bill.paid_at || null;
      }
      cur.kesan = { at }; jalan = true; return cur;
    });
    if (!jalan) {
      if (!p || p.status !== 'paid' || !p.kesan || p.kesan.siap) await db.ref('payKerja/' + payId).remove();
      return { first: false };
    }
    try {
      const late = await kesanBayaran(payId, p, bill);
      await db.ref('payments/' + payId + '/kesan').update({ siap: Date.now() });
      await db.ref('payKerja/' + payId).remove();
      return { first: true, late };
    } catch (e) { await db.ref('payments/' + payId + '/kesan/at').set(0).catch(() => {}); throw e; }   // cubaan seterusnya boleh terus menyambung
  }
  /** Sambung satu bayaran yang SUDAH disahkan Billplz tetapi kesannya terputus. paksa = arahan Admin (rekod lama). */
  async function sambungBayar(payId, paksa, now) {
    const p = (await db.ref('payments/' + payId).once('value')).val();
    if (!p || p.status !== 'paid') { await db.ref('payKerja/' + payId).remove(); return 'tiada'; }
    if (p.kesan ? p.kesan.siap : !paksa) { await db.ref('payKerja/' + payId).remove(); return 'lengkap'; }
    if (!p.kesan) {                                      // rekod lama: lengkap jika semua entri wajib sudah ada
      const [masuk, top] = (await Promise.all(['payment_in', 'topup'].map((k) => db.ref('ledger/' + L.entryId(payId, k)).once('value')))).map((x) => x.val());
      if (masuk && (p.purpose !== 'topup' || (top && top.status === 'applied'))) return 'lengkap';
    }
    return (await markPaid(payId, { id: p.billId, amount: p.amountSen }, paksa, now)).first ? 'disambung' : 'sedang-diproses';
  }
  /** Cron / Penjaga / Rekonsiliasi: sambung semua kerja wang yang terputus (nod ini biasanya kosong). */
  api.sambungSemua = async (now) => {
    now = now || Date.now(); let bayar = 0;
    for (const [id, j] of Object.entries((await db.ref('payKerja').once('value')).val() || {})) {
      if (now - (+(j || {}).at || 0) < PAJAK) continue;
      try { if ((await sambungBayar(id, false, now)) === 'disambung') bayar++; } catch (e) { console.error('sambungBayar', id, e.message); }
    }
    let pulang = 0;
    for (const [id, j] of Object.entries((await db.ref('refundKerja').once('value')).val() || {})) {
      if (now - (+(j || {}).at || 0) < PAJAK) continue;
      try { await kesanPulang(id); pulang++; } catch (e) { console.error('sambung pulangan', id, e.message); }
    }
    return { bayar, pulang, keluar: await keluar.sambungSemua(now) };
  };

  async function kesanBayaran(payId, p, bill) {
    /* Bayaran lama (sebelum caj FPX) tiada baseSen → seluruh amaun ialah amaun asal. */
    const feeSen = Number.isInteger(p.feeSen) && p.feeSen > 0 ? p.feeSen : 0;
    const baseSen = Number.isInteger(p.baseSen) ? p.baseSen : p.amountSen - feeSen;
    let late = null;
    if (p.purpose === 'order' || p.purpose === 'marketplace') {
      const path = p.purpose === 'order' ? 'orders/' + p.orderId : 'vorders/' + p.vendorUid + '/' + p.orderId;
      let o = (await db.ref(path).once('value')).val(), out = null;
      if (p.refund) late = p.refund.reason;              // sudah masuk senarai pemulangan sebelum terputus
      else {
        if (o && secrets.onOrderPaid) {
          out = ((await secrets.onOrderPaid(p.orderId, p.purpose === 'order' ? null : p.vendorUid, payId).catch((e) => { if (e.code === 'not-found') return null; throw e; })) || {}).out || null;   // gangguan sementara → disambung kemudian
          if (out !== 'ok') o = (await db.ref(path).once('value')).val();      // mungkin baru berubah (cth. bil kedua dibayar serentak)
        }
        late = lateReason(o, out, payId);
        if (!late) await tx(db.ref(path), (c) => {        // tuntut pesanan secara atomik: satu bayaran sahaja bagi satu pesanan
          late = null; if (c === null) return c;
          if (c.paymentStatus === 'paid' && c.paymentId && c.paymentId !== payId) { late = 'double_payment'; return; }
          return Object.assign(c, { paymentId: payId, paymentStatus: 'paid' });
        });
      }
      if (!late) {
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
    /* Bil LAMA yang mengenakan caj kepada pembayar: direkod berasingan (tiada kesan wallet). */
    if (feeSen > 0) await L.postEntry(db, L.entryId(payId, 'payment_fee_in'), { orderId: p.orderId || payId, kind: 'payment_fee_in', account: 'platform', amountSen: feeSen, status: 'recorded', note: 'Caj pemprosesan FPX ditanggung pembayar · Billplz ' + bill.id });
    const kos = Number.isInteger(p.kosSen) ? p.kosSen : feeSen;   // bil lama: caj yang dikutip = kos yang dibayar kepada gerbang
    if (kos > 0) await L.postEntry(db, L.entryId(payId, 'gateway_cost'), { orderId: p.orderId || payId, kind: 'gateway_cost', account: 'platform', amountSen: -kos, status: 'recorded', note: 'Kos gerbang Billplz ditanggung MYRIDERKU · ' + bill.id });
    if (late) await L.postEntry(db, L.entryId(payId, 'refund_due'), { orderId: p.orderId || payId, kind: 'refund_due', account: 'platform', amountSen: -p.amountSen, status: 'recorded', note: 'Perlu dipulangkan kepada pelanggan (' + late + ') · Billplz ' + bill.id });
    return late;
  }

  /* ---------- Bayaran lewat / berganda (wang diterima tetapi pesanan tidak boleh diteruskan) ---------- */
  const LATE_TXT = { paid_after_cancel: 'Dibayar selepas pesanan dibatalkan', double_payment: 'Bayaran berganda (pesanan sudah dibayar)', order_missing: 'Pesanan tidak ditemui', cancelled_after_paid: 'Pesanan dibatalkan selepas dibayar', rejected_after_paid: 'Kedai menolak pesanan yang sudah dibayar', aduan_selesai: 'Aduan selepas pesanan selesai diluluskan' };
  /** null = bayaran sah untuk pesanan ini; selain itu sebab wang perlu dipulangkan. */
  function lateReason(o, out, payId) {
    if (!o) return 'order_missing';
    if (out === 'ok') return null;
    if (o.paymentStatus === 'paid' || /^status-verified/.test(out || '')) return o.paymentId === payId || (!o.paymentId && o.payment && o.payment.status === 'verified_billplz') ? null : 'double_payment';   // tanpa paymentId = terputus pada versi lama
    if (['batal', 'ditolak'].includes(o.status) || out === 'cancelled' || out === 'status-expired_unpaid') return 'paid_after_cancel';
    return null;                                    // pesanan lama tanpa pegangan bayar-dahulu: kekal seperti dahulu
  }
  async function flagRefund(payId, p, path, o, reason) {
    const at = Date.now(), amount = p.amountSen / 100;
    /* Selamat diulang: rekod pemulangan yang sudah ada (termasuk yang sudah dibayar balik) tidak ditulis semula. */
    if (!/^man_/.test(payId)) await tx(db.ref('payments/' + payId + '/refund'), (c) => (c === null ? { state: 'needed', reason, amountSen: p.amountSen, at } : undefined));
    if (o) await tx(db.ref(path + '/lateRefund'), (c) => (c === null || c.payId !== payId ? { payId, amount, state: 'needed', reason, at } : undefined));
    let baru = false;
    await tx(db.ref('refundQueue/' + payId), (c) => { baru = !(c && c.purpose); return baru ? { state: 'needed', reason, amountSen: p.amountSen, orderId: p.orderId || null, ref: (o && o.ref) || null, uid: p.uid || null, purpose: p.purpose, vendorUid: p.vendorUid || null, at } : undefined; });
    if (!baru) return;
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
    const rows = await Promise.all(Object.entries(q).filter(([, r]) => r.state !== 'batal').map(async ([payId, r]) => {
      const cust = (await db.ref('customers/' + r.uid).once('value')).val() || {};
      return { payId, ...r, amount: r.amountSen / 100, baki: r.state === 'done' ? 0 : (r.amountSen - (+r.refundedSen || 0)) / 100, refunded: r.refundedSen != null ? r.refundedSen / 100 : null, reasonText: LATE_TXT[r.reason] || r.reason, name: cust.name || '', phone: cust.phone || '' };
    }));
    rows.sort((a, b) => (a.state === 'needed' ? 0 : 1) - (b.state === 'needed' ? 0 : 1) || b.at - a.at);
    return { ok: true, rows };
  };
  api.adminPaymentRefund = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, payId = String(d.payId || ''), reference = String(d.reference || '').trim().slice(0, 60);
    const man = MAN.test(payId);                          // Transfer/QR & aduan: tiada rekod payments/, rekod penuh pada refundQueue
    if (!man && !/^pay_[A-Za-z0-9]{6,40}$/.test(payId)) throw new HttpsError('invalid-argument', 'ID bayaran tidak sah.');
    const tutupBaki = d.tutup === true && Number(d.amount) === 0;      // tutup baki selepas pulangan separa: tiada pindahan baharu, hanya sebab
    const nr = RJ.norm(reference); if (!tutupBaki && nr.length < 4) throw new HttpsError('invalid-argument', 'Masukkan no. rujukan pindahan bank pemulangan.');
    const path = (man ? 'refundQueue/' : 'payments/') + payId, ambil = (x) => (man ? x : (x || {}).refund) || null;
    const p = (await db.ref(path).once('value')).val();
    if (!p || !ambil(p)) throw new HttpsError('not-found', 'Bayaran ini tidak memerlukan pemulangan.');
    const sen = Math.round(Number(d.amount) * 100), sebab = String(d.sebab || '').trim().slice(0, 160), tutup = d.tutup === true;
    if (tutup && sebab.length < 8) throw new HttpsError('invalid-argument', 'Nyatakan sebab baki tidak dipulangkan (sekurang-kurangnya 8 aksara).');
    /* Pemulangan boleh dibuat beberapa kali. Baki kekal dalam senarai sehingga penuh, atau Admin menutupnya dengan sebab.
       Setiap bahagian dikenali melalui rujukan banknya, jadi tekanan berulang tidak direkod dua kali. */
    let out = 'tiada', baki = 0; const at = Date.now();
    const kerja = db.ref('refundKerja/' + payId), ada = (await kerja.once('value')).exists(); await kerja.set({ at });
    await tx(db.ref(path), (cur) => {
      if (cur === null) { out = 'tiada'; return null; }
      const r = Object.assign({}, ambil(cur)), b = Object.assign({}, r.bahagian), sudah = +r.refundedSen || 0;
      if (tutupBaki) {
        if (r.state !== 'needed' || !(sudah > 0)) { out = r.state === 'done' && r.tutupSebab ? 'ulang' : 'siap'; return; }
        Object.assign(r, { state: 'done', doneAt: at, tutupSebab: sebab, by: req.auth.uid }); out = 'ok';
        if (man) return Object.assign({}, cur, r);
        cur.refund = r; cur.status = 'refunded'; return cur;
      }
      if (b[nr]) { out = b[nr].sen === sen ? 'ulang' : 'rujukan'; return; }
      if (r.state !== 'needed') { out = 'siap'; return; }
      baki = cur.amountSen - sudah;
      if (!(sen > 0 && sen <= baki)) { out = 'amaun'; return; }
      b[nr] = { sen, n: Object.keys(b).length + 1, ref: reference, at, by: req.auth.uid };
      const jum = sudah + sen, siap = jum >= cur.amountSen || tutup;
      Object.assign(r, { state: siap ? 'done' : 'needed', refundedSen: jum, bahagian: b, reference, by: req.auth.uid }, siap ? { doneAt: at } : {}, siap && jum < cur.amountSen ? { tutupSebab: sebab } : {});
      out = 'ok';
      if (man) return Object.assign({}, cur, r);
      cur.refund = r; if (siap) cur.status = 'refunded'; return cur;
    });
    if (out === 'amaun') throw new HttpsError('invalid-argument', 'Amaun pemulangan mesti antara RM0.01 dan RM' + (baki / 100).toFixed(2) + '.');
    if (out === 'rujukan') throw new HttpsError('failed-precondition', 'Rujukan bank ini sudah direkodkan dengan amaun lain.');
    if (out !== 'ok' && !(out === 'ulang' && ada)) throw new HttpsError('failed-precondition', 'Pemulangan sudah direkodkan.');
    return kesanPulang(payId);
  };
  /** Kesan satu pemulangan (senarai Admin, pesanan, lejar, ganjaran). Semua langkah selamat diulang. */
  async function kesanPulang(payId) {
    const man = MAN.test(payId), p = (await db.ref((man ? 'refundQueue/' : 'payments/') + payId).once('value')).val(), r = p && (man ? p : p.refund);
    if (!r) { await db.ref('refundKerja/' + payId).remove(); return { ok: false }; }
    const jum = +r.refundedSen || 0, siap = r.state === 'done', at = Date.now();
    if (!man) await db.ref('refundQueue/' + payId).update({ state: r.state, refundedSen: jum, reference: r.reference || null, ...(siap ? { doneAt: r.doneAt || at } : {}), ...(r.tutupSebab ? { tutupSebab: r.tutupSebab } : {}) });
    const path = p.purpose === 'marketplace' ? 'vorders/' + p.vendorUid + '/' + p.orderId : 'orders/' + p.orderId;
    const o = p.orderId ? (await db.ref(path).once('value')).val() : null;
    if (o && o.lateRefund && o.lateRefund.payId === payId) await db.ref(path + '/lateRefund').update({ state: r.state, refunded: jum / 100, ...(siap ? { doneAt: r.doneAt || at } : {}) });
    for (const b of Object.values(r.bahagian || {})) await L.postEntry(db, L.entryId(payId, 'payment_refund', b.n > 1 ? String(b.n) : ''), { orderId: p.orderId || payId, kind: 'payment_refund', account: 'platform', amountSen: -b.sen, status: 'recorded', note: 'Dipulangkan kepada pelanggan · rujukan ' + b.ref });
    if (siap && jum < p.amountSen) await L.postEntry(db, L.entryId(payId, 'refund_tutup'), { orderId: p.orderId || payId, kind: 'refund_tutup', account: 'platform', amountSen: p.amountSen - jum, status: 'recorded', note: 'Baki tidak dipulangkan: ' + (r.tutupSebab || 'ditutup oleh Admin') });
    /* Ganjaran Affiliate dibalikkan HANYA jika pesanan itu sendiri terbatal atau dipulangkan penuh. Bayaran berganda: pesanan asal kekal sah. */
    let affiliate; const terbatal = !!o && ['batal', 'ditolak'].includes(o.status), sah = p.reason !== 'double_payment' && r.reason !== 'double_payment';
    if (siap && p.orderId && sah && secrets.balikGanjaran && (terbatal || (jum >= p.amountSen && (!/^adu_/.test(payId) || p.penuh)))) affiliate = await secrets.balikGanjaran(p.orderId);
    await db.ref('refundKerja/' + payId).remove();
    return { ok: true, refunded: jum / 100, baki: siap ? 0 : (p.amountSen - jum) / 100, selesai: siap, ...(affiliate ? { affiliate } : {}) };
  }

  /* ---------- Admin: pulangan selepas pesanan SELESAI (aduan diluluskan) ----------
     Merekod hutang pulangan kepada pelanggan sahaja. Wang dipulangkan oleh Admin melalui bank, kemudian direkod dalam senarai yang sama.
     Kos ditanggung MYRIDERKU; wallet Rider / Kedai TIDAK ditolak secara automatik. 'pihak' direkod untuk semakan. */
  api.adminPulangAduan = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, op = String(d.op || 'semak'), id = String(d.orderId || ''), key = 'adu_' + id;
    if (!/^[A-Za-z0-9_-]{3,110}$/.test(id)) throw new HttpsError('invalid-argument', 'Nombor pesanan tidak sah.');
    let v = String(d.vendorUid || '').replace(/[^A-Za-z0-9_-]/g, ''), oid = id, o = v ? null : (await db.ref('orders/' + id).once('value')).val();
    if (o && o.marketplace && o.marketplace.vendorUid) { v = o.marketplace.vendorUid; oid = o.marketplace.oid || id; }
    if (!o && !v) v = ((await db.ref('mkIndex/' + id).once('value')).val() || {}).vendorUid || '';
    if (v) o = (await db.ref('vorders/' + v + '/' + oid).once('value')).val();
    if (!o) throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
    if (o.status !== 'selesai') throw new HttpsError('failed-precondition', 'Hanya untuk pesanan yang sudah selesai. Pesanan batal yang sudah dibayar masuk senarai pulangan secara automatik.');
    if (['verified_kredit', 'verified_ebaucar'].includes((o.payment || {}).status)) throw new HttpsError('failed-precondition', 'Pesanan ini dibayar dengan kredit / E-baucar. Pulangkan melalui kredit yang sama.');
    let had, byr = null;
    if (o.pay === 'online') {
      if (o.paymentStatus !== 'paid') throw new HttpsError('failed-precondition', 'Bayaran pesanan ini belum disahkan, jadi tiada wang untuk dipulangkan.');
      byr = o.paymentId ? (await db.ref('payments/' + o.paymentId).once('value')).val() : null;
      if (byr && byr.refund) throw new HttpsError('failed-precondition', 'Bayaran pesanan ini sudah ada dalam senarai pulangan.');
      had = byr ? +byr.amountSen : Math.round((+(o.payment || {}).amountDue || 0) * 100);
    } else had = Math.round((v ? (+o.total || 0) + (+o.small || 0) + (o.delivery ? +o.fee || 0 : 0) - (+o.kredit || 0) : (+o.price || 0) + (+o.tip || 0)) * 100);
    const ada = (await db.ref('refundQueue/' + key).once('value')).val();
    if (op === 'semak') return { ok: true, ref: o.ref || id, pay: o.pay || '', had: had / 100, ada: ada ? { state: ada.state, amount: ada.amountSen / 100 } : null };
    const at = Date.now();
    if (op === 'batal') {
      let ok = false; await tx(db.ref('refundQueue/' + key), (c) => { ok = false; if (c === null) return c; if (c.state !== 'needed' || +c.refundedSen > 0) return; ok = true; return Object.assign({}, c, { state: 'batal', doneAt: at, by: req.auth.uid }); });
      if (!ok) throw new HttpsError('failed-precondition', 'Tiada pulangan yang boleh dibatalkan.');
      const n = (+ada.n || 1), x = n > 1 ? String(n) : '';
      await L.postEntry(db, L.entryId(key, 'refund_tutup', x), { orderId: oid, kind: 'refund_tutup', account: 'platform', amountSen: ada.amountSen, status: 'recorded', note: 'Pulangan aduan dibatalkan oleh Admin' });
      await db.ref('adminAudit').push({ action: 'pulang_aduan_batal', ref: oid, by: req.auth.uid, at });
      return { ok: true };
    }
    if (op !== 'cipta') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const sen = Math.round(Number(d.amount) * 100), sebab = String(d.sebab || '').trim().slice(0, 200), pihak = ['kedai', 'rider', 'pelanggan', 'luar', 'myriderku'].includes(d.pihak) ? d.pihak : 'myriderku';
    if (!(sen > 0 && sen <= had)) throw new HttpsError('invalid-argument', 'Amaun mesti antara RM0.01 dan RM' + (had / 100).toFixed(2) + ' (jumlah yang dibayar pelanggan).');
    if (sebab.length < 8) throw new HttpsError('invalid-argument', 'Nyatakan sebab pulangan (sekurang-kurangnya 8 aksara).');
    let baru = false, rec = null;
    await tx(db.ref('refundQueue/' + key), (c) => { baru = false; if (c !== null && c.state !== 'batal' && c.purpose) return; baru = true;
      rec = { state: 'needed', reason: 'aduan_selesai', amountSen: sen, orderId: oid, ref: o.ref || null, uid: o.customerUid || null, purpose: v ? 'marketplace' : 'order', vendorUid: v || null, sebab, pihak, penuh: sen >= had, n: (c && +c.n || 0) + 1, olehAdmin: req.auth.uid, at }; return rec; });
    if (!baru && !(ada && ada.state === 'needed' && !(await db.ref('ledger/' + L.entryId(key, 'refund_due', ada.n > 1 ? String(ada.n) : '')).once('value')).exists())) throw new HttpsError('already-exists', 'Pulangan untuk pesanan ini sudah direkodkan.');
    const q = baru ? rec : ada;
    await L.postEntry(db, L.entryId(key, 'refund_due', q.n > 1 ? String(q.n) : ''), { orderId: oid, kind: 'refund_due', account: 'platform', amountSen: -q.amountSen, status: 'recorded', note: 'Pulangan aduan pesanan selesai: ' + q.sebab });
    await db.ref('adminAudit').push({ action: 'pulang_aduan', ref: oid, note: 'RM' + (q.amountSen / 100).toFixed(2) + ' · ' + pihak + ' · ' + q.sebab, by: req.auth.uid, at });
    return { ok: true, payId: key, amount: q.amountSen / 100 };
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
    if (p.status === 'paid' && p.kesan && !p.kesan.siap) await sambungBayar(payId).catch((e) => console.error('sambungBayar', payId, e.message));
    const rf = p.refund || null;
    return { status: p.status, amount: p.amountSen / 100, fee: (p.feeSen || 0) / 100, purpose: p.purpose, role: p.role || null, orderId: p.orderId || null, vendorUid: p.vendorUid || null,
      failed: !!p.lastFailAt && p.status === 'pending',
      refund: rf ? { state: rf.state, reason: rf.reason, amount: (rf.refundedSen != null ? rf.refundedSen : rf.amountSen) / 100 } : null };
  };

  /** Rekonsiliasi: semak semula bil 'pending' dengan Billplz (callback yang tercicir). */
  api.adminReconcilePayments = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    /* { payId }: Admin menyambung SATU bayaran tersangkut (Penjaga Tersekat), termasuk rekod lama. */
    const satu = String((req.data || {}).payId || '');
    if (satu) {
      if (!/^pay_[A-Za-z0-9]{6,40}$/.test(satu)) throw new HttpsError('invalid-argument', 'ID bayaran tidak sah.');
      const hasil = await sambungBayar(satu, true);
      await db.ref('adminAudit').push({ action: 'sambung_bayaran', ref: satu, note: hasil, by: req.auth.uid, at: Date.now() });
      return { ok: true, results: { [satu]: hasil } };
    }
    const sambung = await api.sambungSemua();
    conf();
    return { ok: true, results: (await api.padanBil(Date.now(), { had: 100 })).results, sambung };
  };
  /** Padankan bil 'pending' dengan Billplz. Satu bil bermasalah tidak menghalang yang lain. Dipanggil Admin dan cron harian.
      Bil topup yang tidak dibayar selepas 3 hari ditutup supaya senarai tidak tepu (bil pesanan ditutup oleh sweepOpenBills). */
  api.padanBil = async (now, x) => {
    const out = {}; let c; try { c = conf(); } catch (_) { return { results: out, mati: true }; }
    const had = (x && x.had) || 40, t0 = Date.now(), semua = Object.entries((await db.ref('payments').orderByChild('status').equalTo('pending').once('value')).val() || {});
    const senarai = semua.sort((p, q) => (+p[1].padanAt || 0) - (+q[1].padanAt || 0) || (+q[1].createdAt || 0) - (+p[1].createdAt || 0)).slice(0, had);   // yang paling lama tidak disemak dahulu
    const satu = async ([payId, p]) => {
      if (!p.billId) { out[payId] = 'no-bill'; return; }
      try {
        const bill = await bp(c, 'GET', 'v3/bills/' + encodeURIComponent(p.billId));
        if (bill.paid === true && bill.state === 'paid') { out[payId] = (await markPaid(payId, bill)).first ? 'paid' : 'unchanged'; return; }
        out[payId] = String(bill.state || 'due');
        if (p.purpose === 'topup' && now - (+p.createdAt || 0) > 3 * 864e5) { out[payId] = await closeBill(c, payId, 'unpaid_3_days'); return; }
      } catch (e) { out[payId] = 'ralat'; console.error('padanBil', payId, e.message); }
      await tx(db.ref('payments/' + payId), (k) => (k === null ? k : k.status !== 'pending' ? undefined : Object.assign(k, { padanAt: now })));
    };
    for (let i = 0; i < senarai.length && Date.now() - t0 < 25e3; i += 5) await Promise.all(senarai.slice(i, i + 5).map(satu));
    return { results: out, baki: semua.length - Object.keys(out).length };
  };

  /* ---------------- Pengeluaran (Rider / Vendor / Pembimbing) ---------------- */
  const WALLET = keluar.WALLET;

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
    return { harian: on, min: on ? 10 : Number(ps.withdrawMin || 20), fee: 0, cutoff: CUTOFF,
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
    await keluar.sambungSemua(Date.now(), uid);                           // bereskan permohonan sendiri yang pernah terputus dahulu
    const ps = (await db.ref('settings/payments').once('value')).val() || {};
    const hari = await harian();
    const minW = hari ? 10 : Number(ps.withdrawMin || 20);
    if (!(amount >= minW && amount <= 5000)) throw new HttpsError('invalid-argument', `Amaun pengeluaran mesti antara RM${minW} dan RM5000.`);
    const net = fin.withdrawalNet(amount, 0);                             // pemohon terima penuh; kos pindahan ditanggung MYRIDERKU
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
    /* 'preparing' tidak boleh diluluskan. Ia hanya menjadi 'requested' SELEPAS wang benar-benar ditahan (lib/keluar.js). */
    const w = { ...(hari ? { bayarSebelum: janji(Date.now()) } : {}), uid, role, amountSen: net.sen.amount, feeSen: 0, kosSen: OF.kosKeluar(ps), netSen: net.sen.net, bankCode, accountNo, accountName, status: 'preparing', createdAt: Date.now() };
    await db.ref().update(keluar.wd(id, w));
    if (!(await keluar.tahan(id, w, uid))) {                              // baki berubah serentak / tidak cukup → tiada tolakan
      await keluar.tukar(id, 'preparing', 'rejected', { reason: 'Baki tidak mencukupi' });
      await keluar.siap(id);
      throw new HttpsError('failed-precondition', 'Baki tidak mencukupi.');
    }
    if ((await keluar.tukar(id, 'preparing', 'requested')) !== 'requested') {     // sudah dibatalkan oleh pemulihan: wang dipulangkan
      await keluar.sambung(id, Date.now());
      throw new HttpsError('aborted', 'Permohonan terganggu. Baki anda selamat 🤍 Sila cuba sekali lagi.');
    }
    await keluar.siap(id);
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
    const rujukan = String(d.reference || '').trim().slice(0, 80);
    if (action === 'mark-paid' && rujukan.length < 4) throw new HttpsError('invalid-argument', 'Masukkan no. rujukan pindahan bank (sekurang-kurangnya 4 aksara).');
    if (w.status !== next[0]) throw new HttpsError('failed-precondition', 'Status permohonan telah berubah.');
    /* Wang mesti benar-benar sudah ditolak daripada wallet sebelum diluluskan atau dibayar. */
    if (action !== 'reject' && !(await keluar.ditahan(id, w, false, req.auth.uid))) throw new HttpsError('failed-precondition', 'JANGAN BAYAR: wang permohonan ini belum ditolak daripada wallet pengguna. ' + (action === 'approve' ? 'Tekan Tolak. Pengguna boleh memohon semula.' : 'Semak lejar dahulu.'));
    if (action === 'approve') {   // hanya ke akaun yang MASIH disahkan & sama dengan permohonan
      const b = (await db.ref('bankAccounts/' + w.uid).once('value')).val();
      if (!b || b.status !== 'verified' || b.accountNo !== w.accountNo || b.bankCode !== w.bankCode) throw new HttpsError('failed-precondition', 'Akaun bank permohonan ini tidak lagi disahkan. Tekan Tolak supaya amaun dipulangkan ke wallet pengguna.');
    }
    if (action !== 'approve') await keluar.mula(id, w.uid);               // jika terputus selepas ini, sambung() menyelesaikannya
    let ok = false;
    await tx(ref, (cur) => { if (cur === null) return cur; if (cur.status !== next[0]) { ok = false; return; } cur.status = next[1]; cur[next[1] + 'At'] = Date.now(); cur.by = req.auth.uid; if (d.note) cur.note = String(d.note).slice(0, 200); if (rujukan) cur.reference = rujukan; ok = true; return cur; });
    if (!ok) throw new HttpsError('failed-precondition', 'Status permohonan telah berubah.');
    const dipulang = action === 'reject' ? await keluar.lepas(id, w, req.auth.uid) : undefined;   // false = tidak pernah ditahan, jadi tiada apa dipulangkan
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
    if (action === 'mark-paid') await keluar.catat(id, Object.assign({}, w, { reference: rujukan }));
    if (action !== 'approve') await keluar.siap(id);
    if (action !== 'approve' && secrets.notisKeluar && await harian()) { try { await secrets.notisKeluar(w, action === 'mark-paid'); } catch (e) { console.error('notisKeluar', e); } }
    return { ok: true, id, status: next[1], ...(dipulang === undefined ? {} : { dipulang }) };
  };

  return api;
};
module.exports.xSignatureSource = xSignatureSource;
module.exports.verifyXSignature = verifyXSignature;
