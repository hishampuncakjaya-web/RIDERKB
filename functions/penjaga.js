/* MYRIDERKU — 🛡️ Penjaga Tersekat (kos sifar; BACA SAHAJA terhadap wang).
   Mengimbas perkara yang menunggu terlalu lama supaya tiada wang / permohonan "tersekat tanpa sesiapa perasan":
     pengeluaran, bank, pengesahan identiti, bayaran dipulangkan, resit Transfer/QR, pesanan tergantung,
     tunai belum selesai, pesanan kedai tergantung, BAKI WALLET DIKUNCI TANPA PESANAN AKTIF (Rider/Vendor),
     ganjaran Affiliate menunggu, tuntutan lewat SLA, bayaran diterima tetapi belum masuk wallet, pesanan selesai yang wangnya belum diagihkan.
   Imbasan TIDAK menggerakkan wang atau menukar status. Pengecualian: pelepasan kunci yang sudah direkod tetapi terputus (lib/kunci.js); op 'tutup' (tutup.js) dan 'tugas'|'status'|'padam' (adminpesanan.js), hanya atas arahan Admin.
   Callable `penjaga`: Admin {op:'senarai'|'tunda'}; pengguna {op:'saya', role} (status permohonan sendiri).
   Cron `penjagaScan`: simpan ringkasan penjaga/snap, push Admin bila ada perkara kritikal baharu,
   maklumkan pengguna SEKALI bila permohonan mereka melepasi tempoh biasa. Suis: penjagaTersekat (lalai MATI). */
const { HttpsError } = require('firebase-functions/v2/https');
const kunci = require('./lib/kunci');

const F = require('./lib/finance');
const L = require('./lib/ledger');
const baca = require('./lib/baca');
const H = 3600e3, DAY = 24 * H;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const sk = (k) => String(k).replace(/[.#$/[\]:]/g, '_');
const s = (v, n) => String(v == null ? '' : v).slice(0, n || 60);
const FINAL = ['selesai', 'batal', 'dibatalkan', 'tolak', 'ditolak'];
/* Had masa (jam) sebelum dianggap tersekat + tahap. */
const RULES = {
  wd_req:  { h: 48, sev: 'warn', label: 'Pengeluaran menunggu kelulusan', href: 'admin-kewangan.html#wdCard' },
  wd_app:  { h: 72, sev: 'crit', label: 'Pengeluaran diluluskan tetapi belum dibayar', href: 'admin-kewangan.html#wdCard' },
  bank:    { h: 72, sev: 'warn', label: 'Maklumat bank belum disahkan', href: 'admin-kewangan.html#bkCard' },
  kyc:     { h: 72, sev: 'warn', label: 'Pengesahan identiti Rider belum disemak', href: 'admin-pengesahan.html' },
  refund:  { h: 48, sev: 'crit', label: 'Bayaran dipulangkan belum diproses', href: 'admin-kewangan.html#rfCard' },
  proof:   { h: 0.5, sev: 'crit', label: 'Resit Transfer/QR belum disahkan', href: 'admin-kewangan.html#k1card' },
  order:   { h: 3, sev: 'crit', label: 'Pesanan tergantung (tiada kemas kini)', href: 'admin.html?tab=order' },
  settle:  { h: 0, sev: 'crit', label: 'Pesanan online selesai tetapi bayaran belum disahkan (upah Rider belum masuk)', href: 'admin.html?tab=order' },
  bayar:   { h: 0.5, sev: 'crit', label: 'Bayaran sudah diterima tetapi wallet / rekod belum dikemas kini', href: 'admin-kewangan.html' },
  agih:    { h: 0.5, sev: 'crit', label: 'Pesanan sudah selesai tetapi wang belum diagihkan', href: 'admin.html?tab=order' },
  cash:    { h: 24, sev: 'warn', label: 'Isu tunai belum diselesaikan', href: 'admin.html?tab=order' },
  vorder:  { h: 12, sev: 'warn', label: 'Pesanan kedai tergantung', href: 'admin.html?tab=kedai' },
  lock_r:  { h: 0, sev: 'crit', label: 'Baki wallet Rider dikunci tanpa pesanan aktif', href: 'admin.html?tab=rider' },
  lock_v:  { h: 0, sev: 'crit', label: 'Baki wallet Vendor dikunci tanpa pesanan aktif', href: 'admin.html?tab=vendor' },
  reward:  { h: 168, sev: 'info', label: 'Ganjaran Affiliate menunggu kelulusan', href: 'admin-kewangan.html#rwCard' },
  claim:   { h: 0, sev: 'crit', label: 'Tuntutan pengguna lewat SLA', href: 'admin-tuntutan.html' },
};
/* Untuk paparan pengguna: tempoh biasa (jam). */
const USER_SLA = { wd_req: 48, wd_app: 72, bank: 72, kyc: 72, refund: 120 };
const USER_LBL = { wd_req: 'Permohonan pengeluaran', wd_app: 'Pengeluaran sedang dibayar', bank: 'Pengesahan maklumat bank', kyc: 'Pengesahan identiti', refund: 'Bayaran dipulangkan' };

module.exports = function (db, requireAuth, isAdmin, deps) {
  const { feat, push, claims } = deps || {};
  const tutup = require('./tutup')(db, { push, pulang: ((deps || {}).wang || {}).pulang }), pesanan = require('./adminpesanan')(db, (deps || {}).wang || {});
  const val = async (ref) => (await ref.once('value')).val() || {};
  const need = (req) => { if (!req.auth) throw new HttpsError('unauthenticated', 'Sila log masuk.'); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); };

  /** penuh=true (cron harian): baca SEMUA pesanan & ingat kes lama (penjaga/lama). Selain itu: 60 hari terakhir + semua yang belum muktamad + kes lama yang diingat.
      baiki=true: sambung pelepasan baki yang sudah direkod tetapi terputus di tengah jalan (lib/kunci.js; tepat sekali). */
  async function scan(now, baiki, penuh) {
    now = now || Date.now();
    const ingat = penuh ? null : await baca.segar(db, now), sejak = now - baca.HARI * DAY;
    if (baiki && (deps || {}).sambung) await deps.sambung(now).catch((e) => console.error('sambung', e.message));   // 💸 bayaran / pengeluaran yang terputus (payments.sambungSemua)
    let [wdReq, wdApp, bankP, kycQ, refQ, orders, vorders, riders, vendors, ledP] = await Promise.all([
      val(db.ref('withdrawals').orderByChild('status').equalTo('requested')), val(db.ref('withdrawals').orderByChild('status').equalTo('approved')),
      val(db.ref('bankAccounts').orderByChild('status').equalTo('pending')), val(db.ref('kycQueue')),
      val(db.ref('refundQueue').orderByChild('state').equalTo('needed')), ingat ? baca.pesanan(db, sejak, ingat) : val(db.ref('orders')), ingat ? baca.kedai(db, sejak, ingat) : val(db.ref('vorders')),
      val(db.ref('riders').orderByChild('walletReserved').startAt(0.01)), val(db.ref('vendors').orderByChild('walletReserved').startAt(0.01)),
      val(db.ref('ledger').orderByChild('status').equalTo('pending')),
    ]);
    if (baiki && !ingat) await db.ref('penjaga/lama').set(baca.lama(orders, vorders, now));
    const putus = baiki ? Object.keys(orders).filter((id) => orders[id] && orders[id].kunciOp) : [];
    if (putus.length) { for (const id of putus) await kunci.flush(db, id); riders = await val(db.ref('riders').orderByChild('walletReserved').startAt(0.01)); }
    /* 💸 Wang tersangkut (baca sahaja): 60 hari terakhir */
    const mula = now - 60 * DAY;
    const [dibayar, led, fin] = await Promise.all([val(db.ref('payments').orderByChild('status').equalTo('paid')), val(db.ref('ledger').orderByChild('at').startAt(mula)), val(db.ref('settings/finance'))]);
    const masaT = (o) => Math.max(+o.createdAt || 0, ...Object.values(o.t && typeof o.t === 'object' ? o.t : {}).map(Number).filter(Boolean));
    const perluAgih = (o) => o.status === 'selesai' && !o.settleHold && !(o.settlement && o.settlement.version) && !F.kuatkuasa(o, fin) && Number(o.createdAt) >= mula;
    const out = [];
    const add = (cat, id, at, x) => { const R = RULES[cat]; const age = now - (+at || 0); if (!at || age < R.h * H) return; out.push(Object.assign({ key: cat + ':' + id, cat, id, at: +at, ageH: Math.floor(age / H), sev: R.sev, label: R.label, href: R.href }, x)); };
    const rm = (sen) => 'RM' + ((+sen || 0) / 100).toFixed(2);

    for (const [id, w] of Object.entries(wdReq)) add('wd_req', id, w.createdAt, { uid: w.uid, role: w.role, text: rm(w.amountSen) });
    for (const [id, w] of Object.entries(wdApp)) add('wd_app', id, w.approvedAt || w.createdAt, { uid: w.uid, role: w.role, text: rm(w.amountSen) });
    for (const [uid, b] of Object.entries(bankP)) add('bank', uid, b.updatedAt, { uid, text: s(b.bankCode, 20) + ' ···' + String(b.accountNo || '').slice(-4) });
    for (const [uid, t] of Object.entries(kycQ)) add('kyc', uid, +t, { uid, role: 'rider', text: 'Dihantar' });
    for (const [id, r] of Object.entries(refQ)) add('refund', id, r.at, { uid: r.uid, ref: s(r.ref || r.orderId, 30), text: rm(r.amountSen) + ' · ' + s(r.reason, 60) });

    for (const [id, p] of Object.entries(dibayar)) {
      if (!p || !(+p.paidAt >= mula)) continue;
      const top = p.purpose === 'topup' ? led[L.entryId(id, 'topup')] : null, masuk = led[L.entryId(id, 'payment_in')];
      if (masuk && (p.purpose !== 'topup' || (top && top.status === 'applied'))) continue;
      add('bayar', id, p.paidAt, { uid: p.uid, role: p.role, ref: s(p.orderId || id, 30), text: rm(Number.isInteger(p.baseSen) ? p.baseSen : p.amountSen) + ' · ' + (p.purpose === 'topup' ? 'Topup belum masuk wallet' : 'Bayaran pesanan belum lengkap direkod') });
    }

    /* Kunci wallet: jumlah kunci aktif sebenar daripada pesanan yang belum muktamad. */
    const rHeld = {}, vHeld = {};
    for (const [id, o] of Object.entries(orders)) {
      if (!o || typeof o !== 'object') continue;
      const ref = s(o.ref || id, 30), last = Math.max(+o.createdAt || 0, ...Object.values(o.t && typeof o.t === 'object' ? o.t : {}).map(Number).filter(Boolean));
      if (o.walletReservedBy && !o.walletReservationReleased && !FINAL.includes(o.status)) rHeld[o.walletReservedBy] = r2((rHeld[o.walletReservedBy] || 0) + r2(o.walletReservedAmount || o.need || 0));
      if (['diterima', 'diambil'].includes(o.status)) add('order', id, last, { ref, uid: o.riderUid, role: 'rider', text: 'Status: ' + o.status });
      if (o.payHold && o.payment && o.payment.status === 'proof_submitted' && o.status === 'baru') add('proof', id, (o.payment.proof && +o.payment.proof.at) || o.createdAt, { ref, uid: o.customerUid, text: 'RM' + r2(o.payment.amountDue).toFixed(2) });
      if (o.riderUid && perluAgih(o)) add('agih', id, last, { ref, uid: o.riderUid, role: 'rider', text: 'Upah / komisen belum dikira' });
      else if (o.settlement && o.settlement.autoApplied === true && +o.settlement.at >= mula && ['rider_earning', 'rider_tip', 'rider_commission_due', 'rider_perkeso'].some((k) => { const e = led[L.entryId(id, k)]; return e && e.applyTo && ['recorded', 'applying'].includes(e.status); })) add('agih', id, o.settlement.at, { ref, uid: o.riderUid, role: 'rider', text: 'Sudah dikira, belum masuk wallet Rider' });
      if (o.settleHold && !o.settlement) add('settle', id, o.settleHold.at, { ref, uid: o.riderUid, role: 'rider', text: 'Sahkan bayaran pelanggan dahulu' });
      if (o.cashIssue && !o.cashIssue.resolvedAt && !FINAL.includes(o.status)) add('cash', id, o.cashIssue.at, { ref, text: 'Tunai RM' + r2(o.cashIssue.due).toFixed(2) });
    }
    for (const [v, list] of Object.entries(vorders)) for (const [id, o] of Object.entries(list || {})) {
      if (o && typeof o === 'object' && perluAgih(o)) add('agih', v + '_' + id, masaT(o), { ref: s(o.ref || id, 30), uid: v, role: 'vendor', text: 'Jualan kedai belum dikira' });
      if (!o || typeof o !== 'object' || FINAL.includes(o.status)) continue;
      if (+o.vLock > 0 && !o.vLockReleased) vHeld[v] = r2((vHeld[v] || 0) + r2(o.vLock));
      if (o.payHold) continue;   // belum dibayar — dikendalikan tamat masa K1
      add('vorder', v + '_' + id, Math.max(+o.createdAt || 0, (o.sched && +o.sched.at) || 0), { ref: s(o.ref || id, 30), uid: v, role: 'vendor', text: 'Status: ' + (o.status || 'baru') });
    }
    for (const [u, r] of Object.entries(riders)) { const d = r2(r2(r.walletReserved) - (rHeld[u] || 0)); if (d >= 0.01) add('lock_r', u, now, { uid: u, role: 'rider', ref: s(r.name, 40), text: 'RM' + d.toFixed(2) + ' dikunci lebih daripada pesanan aktif (RM' + r2(rHeld[u] || 0).toFixed(2) + ')', amount: d }); }
    for (const [u, x] of Object.entries(vendors)) { const d = r2(r2(x.walletReserved) - (vHeld[u] || 0)); if (d >= 0.01) add('lock_v', u, now, { uid: u, role: 'vendor', ref: s(x.shop || x.name, 40), text: 'RM' + d.toFixed(2) + ' dikunci lebih daripada pesanan aktif (RM' + r2(vHeld[u] || 0).toFixed(2) + ')', amount: d }); }
    for (const [id, e] of Object.entries(ledP)) if (e && /^mentor/.test(e.kind || '')) add('reward', id, e.at, { ref: s(e.orderId, 30), text: rm(e.amountSen) });
    if (claims) { try { const cs = await claims(now); for (const c of cs.items || []) if (/LEWAT/.test(c.text)) add('claim', c.id, c.at || now, { ref: s(c.ref, 30), text: s(c.text, 80) }); } catch (e) { console.warn('penjaga claims', e.message); } }

    const rank = { crit: 0, warn: 1, info: 2 };
    out.sort((a, b) => rank[a.sev] - rank[b.sev] || a.at - b.at);
    return out;
  }

  async function withSnooze(items, now) {
    const sz = await val(db.ref('penjaga/snooze'));
    return items.map((x) => { const z = sz[sk(x.key)]; return z && +z.until > now ? Object.assign({}, x, { snoozed: { until: +z.until, note: s(z.note, 200) } }) : x; });
  }
  const summarize = (items, now) => {
    const act = items.filter((x) => !x.snoozed), cats = {};
    for (const x of act) cats[x.cat] = (cats[x.cat] || 0) + 1;
    return { at: now, n: act.length, crit: act.filter((x) => x.sev === 'crit').length, cats, items: act.slice(0, 5).map((x) => ({ id: x.key, ref: x.ref || x.label, at: x.at, text: x.label + ' · ' + x.text })) };
  };

  const api = {};
  /** Ringkasan untuk Admin Pro (guna snap ≤15 minit daripada cron/senarai untuk jimat bacaan; tidak menulis). */
  api.summary = async (now) => {
    now = now || Date.now();
    const snap = (await db.ref('penjaga/snap').once('value')).val();
    if (snap && now - (+snap.at || 0) < 15 * 60e3) return snap;
    return summarize(await withSnooze(await scan(now), now), now);   // tiada tulisan: Admin Pro kekal baca sahaja
  };

  api.penjaga = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = Date.now();
    if (op === 'saya') return mine(req, d, now);
    need(req);
    if (op === 'senarai') {
      const items = await withSnooze(await scan(now, true), now), sm = summarize(items, now);
      await db.ref('penjaga/snap').set(sm);
      return { ok: true, at: now, n: sm.n, crit: sm.crit, rules: Object.fromEntries(Object.entries(RULES).map(([k, r]) => [k, { h: r.h, label: r.label, sev: r.sev }])), items: items.slice(0, 300) };
    }
    if (op === 'tunda') {
      const key = s(d.key, 200), note = s(d.note, 300).trim(), hrs = [24, 72].includes(+d.hours) ? +d.hours : 24;
      if (!/^[a-z_]+:[A-Za-z0-9_-]{1,160}$/.test(key) || !RULES[key.split(':')[0]]) throw new HttpsError('invalid-argument', 'Kunci tidak sah.');
      if (note.length < 5) throw new HttpsError('invalid-argument', 'Catatan wajib (sekurang-kurangnya 5 aksara) — contoh: "Sudah hubungi bank, menunggu jawapan".');
      await db.ref('penjaga/snooze/' + sk(key)).set({ until: now + hrs * H, note, by: req.auth.uid, at: now });
      await db.ref('adminAudit').push({ action: 'penjaga_tunda', ref: key, note, hours: hrs, by: req.auth.uid, at: now });
      await db.ref('penjaga/snap').remove();
      return { ok: true, until: now + hrs * H };
    }
    /* 🧹 Tutup pesanan tergantung: tutup.js (satu pesanan, arahan Admin; ditolak jika wang sudah bergerak) */
    if (op === 'gantung') return tutup.senarai(now);
    if (op === 'tutup') return tutup.tutup(d.id, d.sebab, req.auth.uid, now);
    /* 🧑‍💼 Tugas Rider / tukar status / padam dari Admin: adminpesanan.js (wang sentiasa ikut status) */
    if (pesanan.OPS.includes(op)) return pesanan.jalan(op, d, req.auth.uid);
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };

  /** Pengguna: status permohonan sendiri yang sedang diproses (tiada data orang lain, tiada angka dalaman). */
  async function mine(req, d, now) {
    const uid = requireAuth(req);
    if (!(await feat.isOn('penjagaTersekat'))) return { ok: true, off: true, list: [] };
    const role = ['rider', 'vendor', 'customer'].includes(d.role) ? d.role : 'customer';
    const [wds, bank, kyc, refs] = await Promise.all([
      val(db.ref('withdrawals').orderByChild('uid').equalTo(uid)), (await db.ref('bankAccounts/' + uid).once('value')).val(),
      role === 'rider' ? (await db.ref('kycQueue/' + uid).once('value')).val() : null, val(db.ref('refundQueue').orderByChild('uid').equalTo(uid)),
    ]);
    const list = [];
    const add = (cat, at, text) => { if (!at) return; const due = +at + USER_SLA[cat] * H; list.push({ cat, label: USER_LBL[cat], text, since: +at, dueAt: due, late: now > due }); };
    for (const w of Object.values(wds)) if (w && (w.role === role || !w.role)) { if (w.status === 'requested') add('wd_req', w.createdAt, 'RM' + ((+w.amountSen || 0) / 100).toFixed(2)); else if (w.status === 'approved') add('wd_app', w.approvedAt || w.createdAt, 'RM' + ((+w.amountSen || 0) / 100).toFixed(2)); }
    if (bank && bank.status === 'pending') add('bank', bank.updatedAt, s(bank.bankCode, 20) + ' ···' + String(bank.accountNo || '').slice(-4));
    if (kyc) add('kyc', +kyc, 'Dokumen dihantar');
    if (role === 'customer') for (const r of Object.values(refs)) if (r && r.state === 'needed') add('refund', r.at, 'RM' + ((+r.amountSen || 0) / 100).toFixed(2) + (r.ref ? ' · #' + s(r.ref, 30) : ''));
    list.sort((a, b) => a.since - b.since);
    return { ok: true, list };
  }

  /** Cron: snap + push Admin (perkara kritikal baharu sahaja) + maklum pengguna sekali bila permohonan lewat. */
  api.scheduled = async () => {
    if (!(await feat.isOn('penjagaTersekat'))) return { skipped: 'off' };
    const now = Date.now(), items = await withSnooze(await scan(now, true, true), now), sm = summarize(items, now);
    await db.ref('penjaga/snap').set(sm);
    const sent = await val(db.ref('penjaga/sent')), up = {};
    for (const [k, t] of Object.entries(sent)) if (now - (+t || 0) > 14 * DAY) up['penjaga/sent/' + k] = null;
    const fresh = items.filter((x) => !x.snoozed && x.sev === 'crit' && !sent['a_' + sk(x.key)]);
    let adminPush = 0, userPush = 0;
    if (fresh.length && push) {
      await push.toAdmins({ title: '🛡️ Penjaga Tersekat', body: fresh.length + ' perkara kritikal baharu menunggu terlalu lama (' + sm.n + ' semuanya). Semak sekarang.', url: 'admin-penjaga.html', tag: 'penjaga' }, 'penjaga');
      adminPush = 1;
      for (const x of fresh) up['penjaga/sent/a_' + sk(x.key)] = now;
    }
    /* Pengguna: hanya kategori permohonan mereka sendiri, sekali bagi setiap perkara. */
    for (const x of items) {
      if (!USER_SLA[x.cat] || !x.uid || !/^[A-Za-z0-9_-]{1,128}$/.test(x.uid) || x.ageH < USER_SLA[x.cat] || userPush >= 30) continue;
      const k = 'u_' + sk(x.key); if (sent[k] || up['penjaga/sent/' + k]) continue;
      const roles = x.cat === 'refund' ? ['customer'] : x.role ? [x.role] : ['rider', 'vendor', 'customer'];   // bank: semua peranan pengguna
      try { await push.toUser(x.uid, roles, { title: 'MYRIDERKU: ' + USER_LBL[x.cat], body: 'Permohonan anda mengambil masa lebih lama daripada biasa. Pasukan Sokongan telah dimaklumkan dan sedang mengutamakannya. Maaf atas kelewatan.' }); } catch (_) {}
      up['penjaga/sent/' + k] = now; userPush++;
    }
    if (Object.keys(up).length) await db.ref().update(up);
    return { n: sm.n, crit: sm.crit, adminPush, userPush };
  };

  return { api, scan };
};
module.exports.RULES = RULES;
