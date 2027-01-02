/* MYRIDERKU — Ledger kewangan (V93). Setiap pergerakan wang direkod sebagai entri dengan ID TETAP
   (cth. "<orderId>__rider_commission"), jadi panggilan berulang / serentak tidak menghasilkan entri berganda.

   ledger/{entryId} = { orderId, kind, account, amountSen, status, at, formula, note, applyTo? }
     account : 'platform' | 'rider:<uid>' | 'vendor:<uid>' | 'mentor:<uid>' | 'customer:<uid>'
     status  : 'recorded'  — direkod sahaja (tiada kesan wallet)
               'pending'   — menunggu kelulusan Admin (ganjaran Pembimbing)
               'approved'  — diluluskan, belum dikreditkan
               'applying'  — sedang dikenakan pada wallet (dituntut secara atomik)
               'applied'   — telah dikenakan pada wallet
               'rejected' / 'void'
     applyTo : laluan wallet, cth. { path:'riders/<uid>', field:'wallet' } — hanya entri yang mempunyai applyTo menyentuh wallet.

   Kesan wallet: transaksi pada nod pemilik (riders/<uid>, vendors/<uid>, pembimbing/<uid>) yang juga menyimpan penanda
   walletApplied/<entryId>; penanda dalam transaksi yang sama menjamin entri hanya dikenakan SEKALI. */
'use strict';
const crypto = require('crypto');
const { tx } = require('./tx');

const ID_RE = /^[A-Za-z0-9_-]{3,160}$/;
const entryId = (orderId, kind, suffix) => [orderId, kind, suffix].filter(Boolean).join('__').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 160);

/** Cipta entri jika belum wujud. Pulangkan { created, entry }. */
async function postEntry(db, id, entry) {
  if (!ID_RE.test(id)) throw new Error('ID ledger tidak sah: ' + id);
  if (!Number.isInteger(entry.amountSen)) throw new Error('amountSen mesti integer');
  let created = false;
  const res = await tx(db.ref('ledger/' + id), (cur) => {
    if (cur !== null) { created = false; return; }        // sudah wujud → batal transaksi (tiada tulisan)
    created = true;
    return Object.assign({ at: Date.now() }, entry);
  });
  return { created, entry: res.snapshot.val() };
}

/** Kenakan entri pada wallet tepat sekali. Status mesti 'recorded' (dengan applyTo) atau 'approved'. */
async function applyEntry(db, id, by, guard) {
  const ref = db.ref('ledger/' + id);
  const baru = crypto.randomBytes(9).toString('hex');
  let claimed = null, reason = 'not-found';
  await tx(ref, (e) => {
    claimed = null;
    if (e === null) return e;                               // cache kosong pada panggilan pertama; jangan batal
    if (!e.applyTo || !e.applyTo.path) { reason = 'no-wallet-effect'; return; }
    if (e.status === 'applied') { reason = 'already-applied'; return; }
    if (!['recorded', 'approved', 'applying'].includes(e.status)) { reason = 'status-' + e.status; return; }
    /* applyToken: rahsia entri ini (lejar tidak boleh dibaca pengguna), sama bagi semua percubaan serentak / sambungan.
       applyLama: percubaan terganggu daripada versi lama yang tiada token. */
    if (!e.applyToken) { if (e.status === 'applying') e.applyLama = true; e.applyToken = baru; }
    e.status = 'applying'; e.applyingAt = Date.now(); if (by) e.applyingBy = by;
    claimed = e; return e;
  });
  if (!claimed) return { applied: false, reason };
  const { path, field } = claimed.applyTo;
  const sahTanda = (m) => !!m && Number(m.a) === claimed.amountSen && (m.k ? m.k === claimed.applyToken : claimed.applyLama === true);
  let balanceAfter = null, duplicate = false, insufficient = false, wrote = false;
  const w = await tx(db.ref(path), (node) => {
    wrote = false;
    if (node === null) return null;                         // cache kosong pada panggilan pertama: biar pelayan beri nilai sebenar (elak pepijat null-first)
    const marks = node.walletApplied || {};
    /* ANTI-PENIPUAN: tanda walletApplied hanya dipercayai jika ia membawa token entri ini DAN sepadan dengan amaunnya.
       Tanda yang dicipta sendiri oleh pemilik akaun (cth. untuk mengelak tolakan komisen) diabaikan.
       Panggilan serentak berkongsi token yang sama, jadi panggilan kedua sentiasa mengenali tanda panggilan pertama. */
    if (sahTanda(marks[id])) { duplicate = true; balanceAfter = Number.isFinite(marks[id].b) ? marks[id].b / 100 : null; return node; }
    duplicate = false; insufficient = false;
    const cur = Math.round(Number(node[field] || 0) * 100);
    const next = cur + claimed.amountSen;
    if (guard && typeof guard.minAfterSen === 'function' && next < guard.minAfterSen(node)) { insufficient = true; return; } // baki tidak cukup → batal
    node[field] = next / 100;
    marks[id] = { a: claimed.amountSen, t: Date.now(), b: next, k: claimed.applyToken };   // b = baki selepas (sen) untuk Sejarah Transaksi
    node.walletApplied = marks;
    balanceAfter = node[field]; wrote = true;
    return node;
  });
  if (insufficient) { await tx(ref, (e) => { if (e === null) return e; if (e.status !== 'applying') return; return Object.assign(e, { status: 'void', voidReason: 'insufficient-balance', voidAt: Date.now() }); }); return { applied: false, reason: 'insufficient' }; }
  if (!w.committed) throw new Error('Wallet tidak dapat dikemas kini untuk ' + id);
  if (!wrote && !duplicate) {                               // nod wallet tidak wujud → jangan tanda 'applied'
    await ref.update({ status: claimed.status === 'applying' ? 'recorded' : claimed.status, applyError: 'wallet-node-missing' });
    throw new Error('Nod wallet tidak wujud: ' + path);
  }
  await ref.update({ status: 'applied', appliedAt: Date.now(), balanceAfter: balanceAfter == null ? null : balanceAfter, duplicateGuard: duplicate || null });
  return { applied: !duplicate, duplicate, balanceAfter };
}

/** Tukar status entri yang menunggu kelulusan (pending → approved/rejected). */
async function reviewEntry(db, id, approve, by, note) {
  let out = 'not-found';
  await tx(db.ref('ledger/' + id), (e) => {
    if (e === null) return e;
    if (e.status !== 'pending') { out = 'status-' + e.status; return; }
    e.status = approve ? 'approved' : 'rejected'; e.reviewedBy = by; e.reviewedAt = Date.now();
    if (note) e.reviewNote = String(note).slice(0, 200);
    out = e.status; return e;
  });
  return out;
}

module.exports = { entryId, postEntry, applyEntry, reviewEntry };
