/* MYRIDERKU — Bayar Dahulu: Transfer / DuitNow QR dengan pengesahan Pasukan Pengesahan (selaras aliran LIVE "Keluaran 1").
   Aliran:
     1. Customer pilih "Transfer / QR" → pesanan dicipta dengan payHold:true (Rider TIDAK ditawarkan, Vendor TIDAK boleh terima).
        Tempoh bayar 15 minit (payment.payBy).
     2. Customer bayar ke akaun/QR rasmi MYRIDERKU, muat naik resit + no. rujukan bank → status "proof_submitted".
        Pesanan dengan resit TIDAK tamat secara automatik.
     3. Pasukan Pengesahan menyemak penyata bank, kemudian:
          Sahkan (rujukan bank + jumlah mesti sama tepat) → payHold dibuang, paymentStatus 'paid', entri ledger 'payment_in',
          pesanan Tempah ditawarkan kepada Rider; pesanan Kedai boleh diterima Vendor.
          Tolak (sebab wajib) → Customer diberi 10 minit untuk hantar resit yang betul.
     4. Tiada resit dalam tempoh → pesanan dibatalkan ("expired_unpaid"). Tiada wang bergerak; tiada polisi refund automatik.
   KESELAMATAN:
     - Status "dibayar" HANYA ditetapkan oleh Pasukan MYRIDERKU (atau callback Billplz yang disahkan pelayan) — tidak pernah oleh klik Customer.
     - Gambar resit TIDAK disimpan dalam RTDB. Ia dimuat naik oleh pelayan ke Cloudinary sebagai aset "authenticated" (peribadi);
       RTDB hanya menyimpan public_id. Admin melihat melalui pautan muat turun bertandatangan yang tamat dalam 10 minit.
     - Cloudinary belum ditetapkan → muat naik resit ditolak dengan mesej jelas (fail-closed). Admin masih boleh mengesahkan
       berdasarkan penyata bank.
   Nod RTDB (pelayan sahaja): payQueue/{orderId}, paymentProofs/{orderId}, paymentRefs/{ref}/{orderId}, paymentAudit/{push},
   payRL/{uid}/{hari}. Tetapan: settings/pay & publicConfig/payment {bank, acc, name, qr}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const fin = require('./lib/finance');
const L = require('./lib/ledger');

const BILL_MS = 60 * 60000, PAY_MS = 15 * 60000, REJECT_MS = 10 * 60000, OVERDUE_MS = 10 * 60000, URL_TTL_S = 600;
const DAILY_PROOFS = 12, MAX_DATAURL = 1400000;
const OPEN = ['manual_pending', 'proof_submitted', 'proof_rejected'];
const NOT_SET = 'BELUM_DITETAPKAN';
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const ID_RE = /^[A-Za-z0-9_-]{6,100}$/, UID_RE = /^[A-Za-z0-9_-]{6,128}$/;
const text = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const RJ = require('./lib/rujukan'), normRef = RJ.norm, PAJAK = 90e3;   // lebih lama daripada had masa fungsi (60 s)
const mytDay = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

/** Jumlah yang mesti dibayar Customer (dikira di pelayan). */
function amountDue(kind, o) {
  if (kind === 'kedai') return r2((+o.total || 0) + (+o.small || 0) + (o.delivery ? (+o.fee || 0) : 0));
  const fare = o.fare != null ? +o.fare : Math.max(0, (+o.price || 0) - (+o.rainFee || 0));
  const tb = o.tb && o.tb.prepaid ? r2((+o.tb.had || 0) - (+o.tb.kredit || 0)) : 0;   // 🛍️ Tolong Belikan bayar dahulu: had belanja (tolak kredit)
  return r2(fin.toRm(fin.splitDelivery({ fare, rainFee: o.rainFee || 0, tip: o.tip || 0 }).sen.customerTotal) + tb);
}
/** Medan yang ditambah pada pesanan Transfer/QR baharu. */
function holdFields(kind, o, now) {
  return { payHold: true, paymentStatus: 'unpaid', payment: { method: 'manual', status: 'manual_pending', amountDue: amountDue(kind, o), payBy: now + PAY_MS, createdAt: now } };
}

module.exports = function (db, requireAuth, isAdmin, deps) {
  const api = {};
  const val = async (p) => (await db.ref(p).once('value')).val();
  // Ujian emulator sahaja: global.__cldFetch menggantikan Cloudinary.
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  // Emulator sahaja: CLOUDINARY_API_BASE menghala ke stub tempatan untuk ujian UI. Produksi sentiasa api.cloudinary.com.
  const BASE = () => (process.env.FUNCTIONS_EMULATOR === 'true' && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.CLOUDINARY_API_BASE || '') ? process.env.CLOUDINARY_API_BASE : 'https://api.cloudinary.com');
  const cfg = () => {
    const g = (f) => { try { const v = String((f && f()) || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(deps.cld && deps.cld.cloudName), apiKey: g(deps.cld && deps.cld.apiKey), apiSecret: g(deps.cld && deps.cld.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName));
    return c;
  };
  const sign = (params, secret) => {
    const s = Object.keys(params).filter((k) => params[k] !== '' && params[k] != null).sort().map((k) => k + '=' + params[k]).join('&');
    return crypto.createHash('sha1').update(s + secret).digest('hex');
  };
  const NO_CLD = 'Muat naik resit belum diaktifkan (Cloudinary belum ditetapkan oleh Pasukan MYRIDERKU). Sila hubungi Pasukan Sokongan MYRIDERKU melalui WhatsApp dengan resit dan nombor pesanan anda.';
  const requireAdmin = (req) => { requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };
  const audit = (action, orderId, amount, by, note) => db.ref('paymentAudit').push({ at: Date.now(), action, orderId: orderId || null, amount: amount == null ? null : r2(amount), by: by || null, note: note ? text(note, 160) : null });

  /** Cari pesanan: Tempah (orders/{id}) atau Kedai (vorders/{v}/{id} melalui mkIndex). */
  async function locate(orderId, vendorUid) {
    if (!ID_RE.test(String(orderId || ''))) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    let v = vendorUid && UID_RE.test(String(vendorUid)) ? String(vendorUid) : null;
    if (!v) { const ix = await val('mkIndex/' + orderId); if (ix && ix.vendorUid) v = ix.vendorUid; }
    if (v) {
      const o = await val('vorders/' + v + '/' + orderId);
      if (o) return { kind: 'kedai', vendorUid: v, path: 'vorders/' + v + '/' + orderId, o };
    }
    const o = await val('orders/' + orderId);
    if (o && !(o.marketplace && o.marketplace.vendorUid)) return { kind: 'tempah', vendorUid: null, path: 'orders/' + orderId, o };
    throw new HttpsError('not-found', 'Pesanan tidak ditemui.');
  }

  /** Dipanggil oleh createCustomerOrder / createMarketplaceOrder selepas pesanan Transfer/QR dicipta. */
  api.enqueue = async (orderId, kind, vendorUid, payBy) => {
    await db.ref('payQueue/' + orderId).set({ kind, vendorUid: vendorUid || null, at: Date.now(), payBy });
  };

  /** Lepaskan pegangan selepas bayaran disahkan; tawarkan kepada Rider (Tempah). */
  async function release(loc, how, ref, amount, by, payId) {
    let out = 'not-found', snap = null;
    await tx(db.ref(loc.path), (o) => {
      if (o === null) { out = 'not-found'; return null; }
      if (o.paymentStatus === 'paid') { out = 'already'; return; }
      if (!o.payHold || !o.payment) { out = 'no-hold'; return; }
      if (!OPEN.includes(o.payment.status)) { out = 'status-' + o.payment.status; return; }
      if (['batal', 'ditolak'].includes(o.status)) { out = 'cancelled'; return; }
      if (how === 'manual' && Math.abs(r2(amount) - r2(o.payment.amountDue)) > 0.001) { out = 'amount'; return; }
      const now = Date.now();
      o.payHold = null; o.paymentStatus = 'paid'; if (payId) o.paymentId = payId;   // ditulis serentak: sambungan tidak tersalah anggap bayaran berganda
      o.payment = Object.assign({}, o.payment, { status: how === 'manual' ? 'verified_manual' : 'verified_' + how, verified: true, verifiedAt: now, verifiedRef: text(ref, 60), verifiedBy: by || null });
      out = 'ok'; snap = o; return o;
    });
    if (out !== 'ok') return { out };
    return { out, order: snap };
  }

  /* ---------- Customer ---------- */

  /** Status bayaran untuk pemilik pesanan (tanpa pecahan kewangan dalaman). */
  api.customerGetPayment = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const loc = await locate(String(d.orderId || ''), d.vendorUid);
    if (loc.o.customerUid !== uid && !isAdmin(req)) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    await api.expireDue(Date.now(), String(d.orderId));
    const o = (await val(loc.path)) || loc.o;
    const p = o.payment || null;
    const pub = (await val('publicConfig/payment')) || {};
    const bpOn = !!(deps.billplzOn && await deps.billplzOn().catch(() => false));
    /* Pelanggan membayar tepat jumlah pesanan: kos gerbang ditanggung MYRIDERKU (lib/onlinefee.js). */
    let fpx = null;
    if (bpOn && p && p.amountDue > 0) { fpx = { fee: 0, total: fin.toRm(fin.toSen(p.amountDue)) }; }
    return {
      orderId: String(d.orderId), ref: o.ref || null, kind: loc.kind, pay: o.pay, status: o.status, paymentStatus: o.paymentStatus || null,
      payment: p ? { status: p.status, amountDue: p.amountDue, payBy: p.payBy, rejectReason: p.rejectReason || null, verified: !!p.verified, proofAt: (p.proof && p.proof.at) || null, billAt: p.billAt || null } : null,
      lateRefund: o.lateRefund ? { amount: o.lateRefund.amount, state: o.lateRefund.state, reason: o.lateRefund.reason, refunded: o.lateRefund.refunded || null } : null,
      payTo: { bank: pub.bank || '', acc: pub.acc || '', name: pub.name || '', qr: pub.qr || '' },
      uploadReady: cfg().ok, billplz: bpOn, fpx, serverTime: Date.now(),
    };
  };

  /** Customer menghantar resit (gambar → Cloudinary peribadi) + no. rujukan bank. */
  api.submitPaymentProof = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    const orderId = String(d.orderId || ''), img = String(d.image || ''), reference = text(d.reference, 60);
    const loc = await locate(orderId, d.vendorUid);
    const o = loc.o, p = o.payment || {};
    if (o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    if (!o.payHold || o.paymentStatus === 'paid') throw new HttpsError('failed-precondition', 'Pesanan ini tidak menunggu bayaran.');
    if (['batal', 'ditolak'].includes(o.status) || p.status === 'expired_unpaid') throw new HttpsError('failed-precondition', 'Tempoh bayaran tamat dan pesanan telah dibatalkan. Jika anda SUDAH membayar, hubungi Pasukan Sokongan MYRIDERKU dengan resit dan nombor pesanan.');
    if (p.status === 'proof_submitted') throw new HttpsError('already-exists', 'Resit sudah dihantar dan sedang disemak oleh Pasukan Pengesahan.');
    if (Date.now() > Number(p.payBy || 0)) throw new HttpsError('deadline-exceeded', 'Tempoh bayaran tamat.');
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(img);
    if (!m || img.length > MAX_DATAURL) throw new HttpsError('invalid-argument', 'Gambar resit tidak sah atau terlalu besar. Cuba tangkap layar resit sahaja.');
    const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', NO_CLD);
    let over = false;
    await db.ref('payRL/' + uid + '/' + mytDay()).transaction((n) => { over = false; if ((n || 0) >= DAILY_PROOFS) { over = true; return; } return (n || 0) + 1; });
    if (over) throw new HttpsError('resource-exhausted', 'Terlalu banyak resit dihantar hari ini. Hubungi Pasukan Sokongan MYRIDERKU melalui WhatsApp.');

    // Muat naik oleh PELAYAN sebagai aset peribadi (authenticated). Secret tidak pernah keluar dari pelayan.
    const ts = Math.floor(Date.now() / 1000), params = { folder: 'myriderku/resit', public_id: orderId + '_' + ts, timestamp: ts, type: 'authenticated', overwrite: 'false' };
    const form = new URLSearchParams(Object.assign({}, params, { file: img, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    let up;
    try {
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      up = await r.json().catch(() => ({}));
      if (!r.ok || !up.public_id) throw new Error('upload ' + r.status + ' ' + ((up.error && up.error.message) || ''));
    } catch (e) {
      console.error('resit upload', orderId, e.message);
      throw new HttpsError('unavailable', 'Resit tidak dapat dimuat naik sekarang. Cuba lagi sebentar.');
    }
    if (up.type && up.type !== 'authenticated') throw new HttpsError('internal', 'Jenis simpanan resit tidak sah.');

    const nref = normRef(reference), now = Date.now();
    let out = 'not-found';
    await tx(db.ref(loc.path), (x) => {
      if (x === null) { out = 'not-found'; return null; }
      const q = x.payment || {};
      if (!x.payHold || x.paymentStatus === 'paid' || ['batal', 'ditolak'].includes(x.status)) { out = 'closed'; return; }
      if (!['manual_pending', 'proof_rejected'].includes(q.status)) { out = 'state'; return; }
      x.payment = Object.assign({}, q, { status: 'proof_submitted', rejectReason: null, proof: { reference, at: now, n: (q.proof && q.proof.n || 0) + 1 } });
      out = 'ok'; return x;
    });
    if (out !== 'ok') throw new HttpsError('failed-precondition', 'Status bayaran telah berubah. Muat semula halaman.');
    const w = { ['paymentProofs/' + orderId]: { pid: up.public_id, format: String(up.format || m[1]).slice(0, 8), bytes: +up.bytes || 0, at: now, by: uid, reference }, ['payQueue/' + orderId + '/proofAt']: now };
    if (nref.length >= 4) w['paymentRefs/' + nref + '/' + orderId] = now;
    await db.ref().update(w);
    await audit('proof_submitted', orderId, p.amountDue, uid, reference);
    return { ok: true, orderId, status: 'proof_submitted' };
  };

  /* ---------- Admin ---------- */

  api.adminListPendingPayments = async (req) => {
    requireAdmin(req);
    const now = Date.now();
    await api.expireDue(now);
    const q = (await val('payQueue')) || {};
    const list = [];
    for (const [orderId, e] of Object.entries(q)) {
      const path = e.kind === 'kedai' ? 'vorders/' + e.vendorUid + '/' + orderId : 'orders/' + orderId;
      const o = await val(path);
      if (!o || !o.payHold || o.paymentStatus === 'paid' || ['batal', 'ditolak'].includes(o.status) || !o.payment || !OPEN.includes(o.payment.status)) {
        await db.ref('payQueue/' + orderId).remove(); continue;   // dibatalkan Customer / sudah selesai → bersihkan indeks
      }
      const p = o.payment, proof = p.proof || null;
      let dupOf = null;
      const nref = normRef(proof && proof.reference);
      if (nref.length >= 4) { const others = Object.keys((await val('paymentRefs/' + nref)) || {}).filter((k) => k !== orderId); if (others.length) dupOf = others.slice(0, 5); }
      const waitMs = proof ? now - Number(proof.at || now) : 0;
      list.push({ orderId, ref: o.ref || orderId, kind: e.kind, vendorUid: e.vendorUid || null, amount: p.amountDue, name: text(o.name, 60), status: p.status,
        rejectReason: p.rejectReason || null, payBy: p.payBy, proof: proof ? { reference: proof.reference || '', at: proof.at, dupOf } : null,
        waitMin: Math.floor(waitMs / 60000), overdue: p.status === 'proof_submitted' && waitMs > OVERDUE_MS, createdAt: o.createdAt || e.at });
    }
    list.sort((a, b) => (b.status === 'proof_submitted') - (a.status === 'proof_submitted') || a.createdAt - b.createdAt);
    const au = (await db.ref('paymentAudit').orderByKey().limitToLast(30).once('value')).val() || {};
    return { list, audit: Object.values(au).reverse(), uploadReady: cfg().ok, serverTime: now };
  };

  /** Pautan muat turun resit bertandatangan (tamat 10 minit). */
  api.adminGetPaymentProof = async (req) => {
    requireAdmin(req);
    const orderId = String((req.data || {}).orderId || '');
    if (!ID_RE.test(orderId)) throw new HttpsError('invalid-argument', 'ID pesanan tidak sah.');
    const pr = await val('paymentProofs/' + orderId);
    if (!pr || !pr.pid) throw new HttpsError('not-found', 'Resit tidak ditemui.');
    const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', 'Cloudinary belum ditetapkan.');
    const ts = Math.floor(Date.now() / 1000);
    const params = { public_id: pr.pid, format: pr.format || 'jpg', type: 'authenticated', timestamp: ts, expires_at: ts + URL_TTL_S };
    const qs = new URLSearchParams(Object.assign({}, params, { api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    return { img: BASE() + '/v1_1/' + c.cloudName + '/image/download?' + qs.toString(), at: pr.at, reference: pr.reference || '', expiresAt: (ts + URL_TTL_S) * 1000 };
  };

  api.adminVerifyManualPayment = async (req) => {
    const by = requireAdmin(req), d = req.data || {};
    const orderId = String(d.orderId || ''), reference = text(d.reference, 60), amount = Number(d.amount);
    if (normRef(reference).length < 4) throw new HttpsError('invalid-argument', 'Isi rujukan transaksi bank (sekurang-kurangnya 4 huruf/nombor).');
    if (!Number.isFinite(amount) || amount <= 0) throw new HttpsError('invalid-argument', 'Jumlah tidak sah.');
    const loc = await locate(orderId, d.vendorUid); loc.orderId = orderId;
    const pr = loc.o.payment || {}, sama = (o) => !!o && o.paymentStatus === 'paid' && (o.payment || {}).status === 'verified_manual' && normRef((o.payment || {}).verifiedRef) === normRef(reference);
    const lama = await val('k1Kerja/' + orderId);
    if (lama && Date.now() - (+lama.at || 0) < PAJAK) throw new HttpsError('aborted', 'Pengesahan pesanan ini sedang diproses. Tunggu sebentar.');
    if (lama) { await kesanManual(orderId); if (sama(loc.o)) return { ok: true, orderId, status: 'verified_manual', kind: loc.kind }; }   // percubaan terdahulu terputus: sudah disambung
    const t = await RJ.tuntut(db, reference, orderId, d.sebab, async (k) => { const x = await locate(k).catch(() => null); return !!x && sama(x.o); });
    let dulu = false;
    await tx(db.ref('k1Kerja/' + orderId), (c) => { dulu = c !== null; if (dulu) return; return { kind: loc.kind, vendorUid: loc.vendorUid || null, amount, reference, by, at: Date.now(), ...(d.sebab ? { sebab: text(d.sebab, 160) } : {}) }; });
    if (dulu) throw new HttpsError('aborted', 'Pengesahan pesanan ini sedang diproses. Tunggu sebentar.');
    const r = await release(loc, 'manual', reference, amount, by);
    if (r.out !== 'ok') {
      await db.ref('k1Kerja/' + orderId).remove(); await t.lepas();
      const msg = { amount: 'Jumlah diterima tidak sama dengan jumlah perlu dibayar (RM' + r2(pr.amountDue).toFixed(2) + '). Semak semula.', already: 'Pesanan ini sudah disahkan dibayar.', cancelled: 'Pesanan telah dibatalkan. Uruskan secara manual dengan Customer.', 'no-hold': 'Pesanan ini bukan pesanan Transfer/QR yang menunggu bayaran.' };
      throw new HttpsError('failed-precondition', msg[r.out] || ('Status bayaran tidak membenarkan pengesahan (' + r.out + ').'));
    }
    await kesanManual(orderId);
    return { ok: true, orderId, status: 'verified_manual', kind: loc.kind };
  };

  /** Kesan selepas pengesahan manual (lejar, indeks, tawaran Rider). k1Kerja/{id} kekal sehingga semua siap, jadi boleh disambung. */
  async function kesanManual(orderId) {
    const j = await val('k1Kerja/' + orderId); if (!j) return false;
    const o = await val(j.kind === 'kedai' ? 'vorders/' + j.vendorUid + '/' + orderId : 'orders/' + orderId);
    if (o && o.paymentStatus === 'paid' && (o.payment || {}).status === 'verified_manual') {
      const nref = normRef(j.reference);
      await db.ref('payQueue/' + orderId).remove();
      await L.postEntry(db, L.entryId(orderId, 'payment_in'), { orderId, kind: 'payment_in', account: 'platform', amountSen: fin.toSen(j.amount), status: 'recorded', note: 'Transfer/QR disahkan oleh Pasukan Pengesahan · ruj ' + j.reference + ' (' + j.kind + ')' });
      if (nref.length >= 4) await db.ref('paymentRefs/' + nref + '/' + orderId).set(Date.now());
      if (j.kind === 'tempah' && deps.offer && !o.riderUid && o.status === 'baru') await deps.offer(orderId, o).catch((e) => console.error('offer selepas bayaran', orderId, e));
      await audit('verified', orderId, j.amount, j.by, j.reference + (j.sebab ? ' · rujukan berkongsi: ' + j.sebab : ''));
    }
    else await db.ref('paymentRefSah/' + normRef(j.reference) + '/' + orderId).remove();   // pengesahan tidak sempat berlaku: rujukan dibebaskan
    await db.ref('k1Kerja/' + orderId).remove();
    return true;
  }
  /** Cron / Penjaga: sambung pengesahan manual yang terputus. */
  api.sambung = async (now) => {
    let n = 0;
    for (const [id, j] of Object.entries((await val('k1Kerja')) || {})) {
      if ((now || Date.now()) - (+(j || {}).at || 0) < PAJAK) continue;
      try { if (await kesanManual(id)) n++; } catch (e) { console.error('k1 sambung', id, e.message); }
    }
    return n;
  };

  api.adminRejectPaymentProof = async (req) => {
    const by = requireAdmin(req), d = req.data || {};
    const orderId = String(d.orderId || ''), reason = text(d.reason, 160);
    if (reason.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan sebab resit ditolak.');
    const loc = await locate(orderId, d.vendorUid);
    let out = 'not-found', payBy = 0;
    await tx(db.ref(loc.path), (o) => {
      if (o === null) { out = 'not-found'; return null; }
      if (!o.payHold || !o.payment || o.payment.status !== 'proof_submitted' || ['batal', 'ditolak'].includes(o.status)) { out = 'state'; return; }
      payBy = Date.now() + REJECT_MS;
      o.payment = Object.assign({}, o.payment, { status: 'proof_rejected', rejectReason: reason, payBy, rejectedAt: Date.now() });
      out = 'ok'; return o;
    });
    if (out !== 'ok') throw new HttpsError('failed-precondition', 'Hanya resit yang sedang menunggu semakan boleh ditolak.');
    await db.ref('payQueue/' + orderId).update({ payBy, proofAt: null });
    await audit('rejected', orderId, (loc.o.payment || {}).amountDue, by, reason);
    return { ok: true, orderId, status: 'proof_rejected', payBy };
  };

  /** Akaun/QR rasmi MYRIDERKU. QR dimuat naik oleh pelayan ke Cloudinary (awam); RTDB menyimpan URL sahaja. */
  api.adminSavePaymentSettings = async (req) => {
    const by = requireAdmin(req), d = req.data || {};
    const bank = text(d.bank, 60), acc = text(d.acc, 40).replace(/[^0-9 -]/g, ''), name = text(d.name, 80);
    if (!bank || acc.replace(/\D/g, '').length < 6 || name.length < 3) throw new HttpsError('invalid-argument', 'Isi nama bank, nombor akaun dan nama pemegang akaun.');
    const cur = (await val('settings/pay')) || {};
    let qr = cur.qr || '';
    if (d.removeQr === true) qr = '';
    if (d.qr) {
      const img = String(d.qr);
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 900000) throw new HttpsError('invalid-argument', 'Gambar QR tidak sah atau terlalu besar.');
      const c = cfg(); if (!c.ok) throw new HttpsError('failed-precondition', 'Simpan QR memerlukan Cloudinary ditetapkan. Maklumat bank masih boleh disimpan tanpa QR baharu.');
      const ts = Math.floor(Date.now() / 1000), params = { folder: 'myriderku/pay', public_id: 'duitnow_' + ts, timestamp: ts };
      const form = new URLSearchParams(Object.assign({}, params, { file: img, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
      const r = await fetchImpl(BASE() + '/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !/^https:\/\/res\.cloudinary\.com\//.test(String(j.secure_url || ''))) throw new HttpsError('unavailable', 'QR tidak dapat dimuat naik. Cuba lagi.');
      qr = j.secure_url;
    }
    const pay = { bank, acc, name, qr: qr || null, updatedAt: Date.now(), updatedBy: by };
    await db.ref().update({ 'settings/pay': pay, 'publicConfig/payment': { bank, acc, name, qr: qr || null } });
    await audit('settings', null, null, by, bank + ' ' + acc.slice(-4));
    return { ok: true, payment: { bank, acc, name, qr: qr || '' } };
  };

  /** Bil Billplz dicipta: lanjutkan tempoh sehingga BILL_MS supaya pesanan tidak dibatalkan semasa pelanggan membayar FPX. */
  /** Sebelum bil Billplz dicipta: elak bayar dua kali (resit sedang disemak) atau bayar pesanan yang sudah tamat. */
  api.billGuard = async (orderId, vendorUid) => {
    let loc; try { loc = await locate(orderId, vendorUid); } catch (_) { return; }   // bukan pesanan K1 → semakan biasa paymentCreate
    if (!loc.o.payHold) return;
    await api.expireDue(Date.now(), orderId);
    const o = (await val(loc.path)) || {}, p = o.payment || {};
    if (p.status === 'proof_submitted') throw new HttpsError('failed-precondition', 'Resit anda sedang disemak oleh Pasukan Pengesahan. Jangan bayar sekali lagi.');
    if (p.status === 'expired_unpaid' || ['batal', 'ditolak'].includes(o.status)) throw new HttpsError('failed-precondition', 'Tempoh bayaran tamat dan pesanan telah dibatalkan.');
  };

  api.noteBill = async (orderId, vendorUid) => {
    const loc = await locate(orderId, vendorUid), now = Date.now();
    if (!loc.o.payHold) return;
    await tx(db.ref(loc.path), (o) => {
      if (o === null) return null;
      if (!o.payHold || !o.payment || !['manual_pending', 'proof_rejected'].includes(o.payment.status)) return;
      o.payment = Object.assign({}, o.payment, { billAt: now, payBy: Math.max(Number(o.payment.payBy || 0), now + BILL_MS) });
      return o;
    });
    await db.ref('payQueue/' + orderId).update({ billAt: now, payBy: now + BILL_MS });
  };

  /* ---------- Tamat tempoh (cron setiap minit + semasa Admin/Customer membuka) ---------- */
  api.expireDue = async (now, onlyId) => {
    const q = onlyId ? { [onlyId]: await val('payQueue/' + onlyId) } : ((await val('payQueue')) || {});
    let n = 0;
    for (const [orderId, e] of Object.entries(q)) {
      if (!e || e.proofAt || !(Number(e.payBy) < now)) continue;
      const path = e.kind === 'kedai' ? 'vorders/' + e.vendorUid + '/' + orderId : 'orders/' + orderId;
      let out = 'skip', amt = null;
      await tx(db.ref(path), (o) => {
        if (o === null) { out = 'gone'; return null; }
        const p = o.payment || {};
        if (!o.payHold || !['manual_pending', 'proof_rejected'].includes(p.status) || !(Number(p.payBy) < now)) { out = 'skip'; return; }
        if (o.status !== 'baru') { out = 'skip'; return; }
        o.status = 'batal'; o.reason = 'Tiada bayaran dalam tempoh'; o.cancelledBy = 'system';
        o.t = Object.assign({}, o.t || {}, { batal: now });
        o.payment = Object.assign({}, p, { status: 'expired_unpaid', expiredAt: now });
        amt = p.amountDue; out = 'expired'; return o;
      });
      if (out === 'expired') { n++; await audit('expired_unpaid', orderId, amt, 'system'); if (deps.onExpired) await deps.onExpired(orderId).catch(() => {}); }
      if (out === 'expired' || out === 'gone') await db.ref('payQueue/' + orderId).remove();
    }
    return { expired: n };
  };

  /** Billplz (jika diaktifkan kelak) — dipanggil SELEPAS callback disahkan pelayan. */
  api.releaseExternal = async (orderId, vendorUid, provider, payId) => {
    const loc = await locate(orderId, vendorUid); loc.orderId = orderId;
    if (!loc.o.payHold) {
      /* Sambungan selepas terputus: pesanan sudah dilepaskan oleh bayaran ini tetapi belum sempat ditawarkan kepada Rider. */
      if (payId && loc.o.paymentId === payId && loc.kind === 'tempah' && loc.o.status === 'baru' && !loc.o.riderUid && deps.offer && !(await val('dispatch/' + orderId))) await deps.offer(orderId, loc.o).catch(() => {});
      return { out: 'no-hold' };
    }
    const r = await release(loc, provider || 'billplz', provider || 'billplz', null, 'system', payId);
    if (r.out === 'ok') {
      await db.ref('payQueue/' + orderId).remove();
      if (loc.kind === 'tempah' && deps.offer) await deps.offer(orderId, r.order).catch(() => {});
    }
    return r;
  };

  return api;
};
module.exports.holdFields = holdFields;
module.exports.amountDue = amountDue;
module.exports.PAY_MS = PAY_MS;
