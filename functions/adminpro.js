/* MYRIDERKU ADMIN PRO — data papan pemuka (Command Centre).
   SEMUA angka dikira di pelayan daripada data sebenar (orders, vorders, riders, vendors, customers, ledger, payments…).
   Admin sahaja (isAdmin disemak di sini — bukan bergantung pada UI). BACA SAHAJA: tiada fungsi di sini menulis data.
   Tiada nombor telefon penuh / akaun bank / rahsia dipulangkan. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const DAY = 864e5, MYT = 8 * 3600e3, ONLINE_MS = 120000, LONG_WAIT_MS = 10 * 60000;
const dayStart = (t) => Math.floor((t + MYT) / DAY) * DAY - MYT;
const dayKey = (t) => new Date(t + MYT).toISOString().slice(0, 10);
const monthStart = (t) => { const d = new Date(t + MYT); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - MYT; };
const baca = require('./lib/baca');
const FINAL = ['selesai', 'batal', 'ditolak', 'dibatalkan', 'tolak'], JALAN = ['diterima', 'diambil'];
const REVENUE = ['platform_fare', 'platform_markup'];          // bahagian MYRIDERKU (formula Pengasas, ledger)
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const s = (v, n) => String(v == null ? '' : v).slice(0, n || 80);

module.exports = (db, isAdmin, deps) => {
  deps = deps || {};
  const api = {};
  const need = (req) => { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); };
  const val = async (ref) => (await ref.once('value')).val() || {};

  api.adminOverview = async (req) => {
    need(req);
    const now = Date.now(), d0 = dayStart(now), from = Math.min(d0 - 29 * DAY, monthStart(now)), m0 = monthStart(now);
    const ingat = await baca.segar(db, now), sejak = now - baca.HARI * DAY;   // null = imbasan penuh harian belum ada → baca semua seperti dahulu
    const [orders, vordersAll, riders, vendors, customers, reports, wdReq, wdApp, refundQ, bankPend, ledger, ledgerPend, flags, kycQ] = await Promise.all([
      ingat ? baca.pesanan(db, sejak, ingat) : val(db.ref('orders')), ingat ? baca.kedai(db, sejak, ingat) : val(db.ref('vorders')), val(db.ref('riders')), val(db.ref('vendors')), val(db.ref('customers')),
      val(db.ref('reports').limitToLast(200)),
      val(db.ref('withdrawals').orderByChild('status').equalTo('requested')), val(db.ref('withdrawals').orderByChild('status').equalTo('approved')),
      val(db.ref('refundQueue').orderByChild('state').equalTo('needed')), val(db.ref('bankAccounts').orderByChild('status').equalTo('pending')),
      val(db.ref('ledger').orderByChild('at').startAt(from)), val(db.ref('ledger').orderByChild('status').equalTo('pending')),
      val(db.ref('fraudFlags').orderByChild('status').equalTo('baru')), val(db.ref('kycQueue')),
    ]);

    /* Siri 30 hari */
    const days = []; for (let i = 29; i >= 0; i--) days.push(dayKey(d0 - i * DAY));
    const idx = Object.fromEntries(days.map((k, i) => [k, i]));
    const z = () => days.map(() => 0);
    const S = { orders: z(), shop: z(), done: z(), valueSen: z(), revenueSen: z(), customers: z(), riders: z() };
    const add = (arr, t, n) => { if (!t) return; const i = idx[dayKey(+t)]; if (i != null) arr[i] += n; };

    const k = { ordersToday: 0, shopToday: 0, doneToday: 0, active: 0, jadual: 0, waiting: 0, valueTodaySen: 0, revenueTodaySen: 0, revenueMonthSen: 0, cancelledToday: 0 };
    const A = { waitLong: [], proofs: [], cash: [] };
    const recent = [];
    const ST = { baru: 'Baru', diterima: 'Diterima Rider', diambil: 'Diambil', selesai: 'Selesai', batal: 'Dibatalkan', ditolak: 'Ditolak', siap: 'Siap', sedia: 'Sedia' };

    for (const [id, o] of Object.entries(orders)) {
      if (!o || typeof o !== 'object') continue;
      const c = +o.createdAt || 0, ref = s(o.ref || id, 30), tDone = o.t && +o.t.selesai;
      add(S.orders, c, 1);
      if (o.status === 'selesai' && tDone) { add(S.done, tDone, 1); add(S.valueSen, tDone, Math.round((+o.price || 0) * 100 + (+o.tip || 0) * 100)); }
      if (c >= d0) k.ordersToday++;
      if (o.status === 'selesai' && tDone >= d0) { k.doneToday++; k.valueTodaySen += Math.round((+o.price || 0) * 100 + (+o.tip || 0) * 100); }
      if (o.status === 'batal' && o.t && +o.t.batal >= d0) k.cancelledToday++;
      if (o.status === 'jadual') k.jadual++;
      else if (JALAN.includes(o.status)) k.active++;
      else if (o.status !== 'baru' && !FINAL.includes(o.status)) (A.pelik = A.pelik || []).push({ id, ref, at: c, text: 'Status: ' + s(o.status || 'tiada', 24) });   // tiada peranan lain menjaganya → jangan senyap
      if (o.status === 'baru' && !o.payHold && !o.riderUid) {
        k.waiting++;
        if (c && now - c > LONG_WAIT_MS) A.waitLong.push({ id, ref, at: c, text: s(o.service, 40) + ' · ' + Math.round((now - c) / 60000) + ' min' });
      }
      if (o.payHold && o.payment && o.payment.status === 'proof_submitted' && o.status === 'baru') A.proofs.push({ id, ref, at: (o.payment.proof && +o.payment.proof.at) || c, text: 'RM' + r2(o.payment.amountDue).toFixed(2) });
      if (o.cashIssue && !o.cashIssue.resolvedAt && !FINAL.includes(o.status)) A.cash.push({ id, ref, at: +o.cashIssue.at || c, text: 'Tunai RM' + r2(o.cashIssue.due).toFixed(2) + ' belum diterima' });
      if (o.t && typeof o.t === 'object') for (const [st, t] of Object.entries(o.t)) if (+t > now - 2 * DAY) recent.push({ at: +t, kind: 'order', ref, status: st, label: 'Tempahan ' + (ST[st] || st), who: s(o.name, 40), href: 'admin.html?tab=order' });
      else if (c > now - 2 * DAY) recent.push({ at: c, kind: 'order', ref, status: 'baru', label: 'Tempahan Baru', who: s(o.name, 40), href: 'admin.html?tab=order' });
    }
    for (const [vUid, list] of Object.entries(vordersAll)) {
      for (const [id, o] of Object.entries(list || {})) {
        if (!o || typeof o !== 'object') continue;
        const c = +o.createdAt || 0, ref = s(o.ref || id, 30), tDone = o.t && +o.t.selesai;
        add(S.shop, c, 1);
        if (c >= d0) k.shopToday++;
        if (o.status === 'selesai' && tDone) { const v = Math.round((+o.total || 0) * 100 + (+o.small || 0) * 100); add(S.valueSen, tDone, v); if (tDone >= d0) k.valueTodaySen += v; }
        if (o.payHold && o.payment && o.payment.status === 'proof_submitted' && o.status === 'baru') A.proofs.push({ id, ref, at: c, text: 'Kedai · RM' + r2(o.payment.amountDue).toFixed(2), vendorUid: vUid });
        if (c > now - 2 * DAY) recent.push({ at: c, kind: 'shop', ref, status: o.status || 'baru', label: 'Pesanan Kedai ' + (ST[o.status] || o.status || ''), who: s(o.customerName || o.name, 40), href: 'admin.html?tab=kedai' });
      }
    }

    /* Pengguna */
    const isOn = (r) => r && r.online === true && r.t && now - r.t < ONLINE_MS;
    const pend = (x) => x && (x.approved === undefined || x.approved === null) && x.suspended !== true && x.archived !== true;   // sama dengan tapisan "Menunggu kelulusan" di admin.html (approved:false = digantung, bukan menunggu)
    let ridersApproved = 0, ridersOnline = 0; const ridersPending = [], vendorsPending = [], online = [];
    for (const [u, r] of Object.entries(riders)) {
      if (!r || typeof r !== 'object') continue;
      if (r.approved === true && r.suspended !== true) ridersApproved++;
      if (isOn(r)) { ridersOnline++; if (r.lat != null && r.lng != null) online.push({ name: s(r.name, 30), lat: +r.lat, lng: +r.lng }); }
      if (pend(r)) ridersPending.push({ id: u, ref: s(r.name || 'Rider baharu', 40), at: +r.reg || +r.createdAt || 0, text: s(r.plate || r.vehicle || '', 20) });
      add(S.riders, r.createdAt, 1);
      if (+r.createdAt > now - 2 * DAY) recent.push({ at: +r.createdAt, kind: 'user', ref: s(r.name, 40), status: 'daftar', label: 'Rider mendaftar', who: '', href: 'admin.html?tab=rider' });
    }
    let vendorsActive = 0;
    for (const [u, v] of Object.entries(vendors)) {
      if (!v || typeof v !== 'object') continue;
      if (v.approved === true && v.suspended !== true && v.archived !== true) vendorsActive++;
      if (pend(v)) vendorsPending.push({ id: u, ref: s(v.shop || v.name || 'Kedai baharu', 40), at: +v.createdAt || 0, text: s(v.category, 30) });
      if (+v.createdAt > now - 2 * DAY) recent.push({ at: +v.createdAt, kind: 'user', ref: s(v.shop || v.name, 40), status: 'daftar', label: 'Vendor mendaftar', who: '', href: 'admin.html?tab=vendor' });
    }
    let customersN = 0;
    for (const c of Object.values(customers)) { if (!c || typeof c !== 'object') continue; customersN++; add(S.customers, c.createdAt, 1); }

    /* Kewangan (ledger) */
    for (const e of Object.values(ledger)) {
      if (!e || !REVENUE.includes(e.kind)) continue;
      const a = +e.amountSen || 0, t = +e.at || 0;
      add(S.revenueSen, t, a);
      if (t >= d0) k.revenueTodaySen += a;
      if (t >= m0) k.revenueMonthSen += a;
    }

    /* Laporan / SOS */
    /* 🧭 Giliran siapa? Hanya yang benar-benar menunggu Admin dikira sebagai kerja; selebihnya "giliran Rider" dan sistem yang mengingatkan (kyc.remindDaily) */
    const calon = [], siap = [], akdSemak = [];
    await Promise.all(ridersPending.map(async (p) => {
      const [ks, as, rm] = await Promise.all([val(db.ref('kyc/' + p.id + '/status')), val(db.ref('akademi/' + p.id + '/status')), val(db.ref('kycRemind/' + p.id))]);
      if (ks === 'submitted') return;   // sudah ada dalam "Pengesahan identiti menunggu semakan"
      const it = { id: p.id, ref: p.ref, at: p.at, text: p.text };
      if (ks === 'approved' && as === 'passed') return siap.push(it);
      if (ks === 'approved' && as === 'submitted') return akdSemak.push(it);
      const st = ks === 'approved' ? (as === 'rejected' ? 'akx' : 'ak0') : ks === 'rejected' ? 'idx' : ks === 'draft' ? 'id1' : 'id0', x = rm || {}, sama = (x.lk || 'id') === (ks === 'approved' ? 'ak' : 'id');
      calon.push({ ...it, st, n: sama ? +x.n || 0 : 0, last: +x.at || 0, senyap: sama && (+x.n || 0) >= 5 && now - (+x.at || 0) > 14 * DAY });
    }));
    calon.sort((a, b) => b.at - a.at);
    const reps = Object.entries(reports).map(([id, r]) => ({ id, ref: s(r.ref, 30), at: +r.t || 0, text: s(r.msg, 120), type: s(r.type, 20) })).sort((a, b) => b.at - a.at);
    for (const r of reps.slice(0, 20)) if (r.at > now - 2 * DAY) recent.push({ at: r.at, kind: 'report', ref: r.ref, status: r.type, label: r.type === 'sos' ? 'SOS' : r.type === 'refund' ? 'Bayaran perlu dipulangkan' : 'Laporan', who: '', href: 'admin.html' });

    const wds = [...Object.entries(wdReq), ...Object.entries(wdApp)].map(([id, w]) => ({ id, ref: s(w.role, 12), at: +w.createdAt || 0, text: 'RM' + ((+w.amountSen || 0) / 100).toFixed(2) + ' · ' + (w.status === 'approved' ? 'diluluskan, belum dibayar' : 'menunggu kelulusan') }));
    const rewards = Object.entries(ledgerPend).filter(([, e]) => e && /^mentor/.test(e.kind || '')).map(([id, e]) => ({ id, ref: s(e.orderId, 30), at: +e.at || 0, text: 'RM' + ((+e.amountSen || 0) / 100).toFixed(2) }));
    const top = (arr) => arr.sort((a, b) => b.at - a.at).slice(0, 5);
    /* Pengeluaran ke akaun bank yang TIDAK LAGI disahkan/sama → mesti Ditolak supaya wang pulang ke wallet pengguna */
    const wdBad = [];
    for (const [id, w] of [...Object.entries(wdReq), ...Object.entries(wdApp)]) {
      if (!w || !w.uid) continue;
      const b = await val(db.ref('bankAccounts/' + w.uid));
      if (!b || b.status !== 'verified' || b.accountNo !== w.accountNo || b.bankCode !== w.bankCode)
        wdBad.push({ id, ref: s(w.role, 12), at: +w.createdAt || 0, text: 'RM' + ((+w.amountSen || 0) / 100).toFixed(2) + ' · bank ' + (b.status === 'rejected' ? 'DITOLAK' : b.status === 'pending' ? 'sedang disemak' : b.accountNo ? 'ditukar' : 'tiada') + ' — tekan Tolak untuk pulangkan wang' });
    }
    const actions = [
      { k: 'pelik', label: 'Pesanan dengan status luar biasa', sev: 'warn', n: (A.pelik || []).length, items: top(A.pelik || []), href: 'admin.html?tab=order&f=aktif' },
      { k: 'wdbad', label: 'Pengeluaran ke akaun bank tidak sah (pulangkan wang)', sev: 'crit', n: wdBad.length, items: wdBad.sort((a, b) => b.at - a.at).slice(0, 50), href: 'admin-kewangan.html#wdCard' },
      { k: 'sos', label: 'SOS & laporan', sev: reps.some((r) => r.type === 'sos') ? 'crit' : 'warn', n: reps.length, items: top(reps.map((r) => ({ ...r }))), href: 'admin.html' },
      { k: 'proof', label: 'Resit Transfer/QR menunggu pengesahan' + (A.proofs.some((p) => now - p.at > 10 * 60e3) ? ' (ada > 10 minit)' : ''), sev: A.proofs.some((p) => now - p.at > 10 * 60e3) ? 'crit' : 'warn', n: A.proofs.length, items: top(A.proofs), href: 'admin-kewangan.html#k1card' },
      { k: 'refund', label: 'Bayaran perlu dipulangkan', sev: 'crit', n: Object.keys(refundQ).length, items: top(Object.entries(refundQ).map(([id, r]) => ({ id, ref: s(r.ref || r.orderId, 30), at: +r.at || 0, text: 'RM' + ((+r.amountSen || 0) / 100).toFixed(2) }))), href: 'admin-kewangan.html#rfCard' },
      { k: 'wait', label: 'Pesanan menunggu Rider > 10 minit', sev: 'crit', n: A.waitLong.length, items: top(A.waitLong), href: 'admin.html?tab=order' },
      { k: 'cash', label: 'Pelanggan belum bayar tunai (dilapor Rider)', sev: 'warn', n: A.cash.length, items: top(A.cash), href: 'admin.html?tab=order' },
      { k: 'wd', label: 'Permohonan pengeluaran', sev: 'warn', n: wds.length, items: top(wds), href: 'admin-kewangan.html#wdCard' },
      { k: 'bank', label: 'Maklumat bank menunggu pengesahan', sev: 'info', n: Object.keys(bankPend).length, items: [], href: 'admin-kewangan.html#bkCard' },
      { k: 'vendor', label: 'Vendor baharu menunggu kelulusan', sev: 'info', n: vendorsPending.length, items: top(vendorsPending), href: 'admin.html?tab=vendor&f=wait' },
      { k: 'kyc', label: 'Pengesahan identiti Rider menunggu semakan', sev: 'warn', n: Object.keys(kycQ || {}).length, items: [], href: 'admin-pengesahan.html' },
      { k: 'rider', label: 'Rider baharu menunggu kelulusan', sev: 'info', n: siap.length, items: top(siap), href: 'admin.html?tab=rider&f=wait' },
      { k: 'akd', label: 'Jawapan Akademi Rider menunggu semakan', sev: 'warn', n: akdSemak.length, items: top(akdSemak), href: 'admin-akademi.html' },
      { k: 'reward', label: 'Ganjaran Affiliate menunggu kelulusan', sev: 'info', n: rewards.length, items: top(rewards), href: 'admin-kewangan.html#rwCard' },
      { k: 'fraud', label: 'Bendera anti-penipuan', sev: 'warn', n: Object.keys(flags).length, items: [], href: 'admin-kewangan.html#ffCard' },
    ];
    try {   // 💳 bayaran lain menunggu semakan Pasukan Pengesahan
      const eb = Object.keys((await val(db.ref('ebcSemak'))) || {}).length;
      if (eb) actions.push({ k: 'ebc', label: 'Resit E-baucar Hadiah menunggu pengesahan', sev: 'warn', n: eb, items: [], href: 'admin-cabutan.html#ebCard' });
      const kp = Object.keys((await val(db.ref('kpReq').orderByChild('status').equalTo('menunggu'))) || {}).length;
      if (kp) actions.push({ k: 'kp', label: 'Bayaran Iklan / Vendor Pro menunggu semakan', sev: 'warn', n: kp, items: [], href: 'admin-kedaipro.html' });
    } catch (e) { console.warn('pay summary', e.message); }
    try {   // 📸 foto profil Rider menunggu semakan
      const fp = Object.entries((await val(db.ref('fotoProfil').orderByChild('status').equalTo('menunggu'))) || {}).filter(([, f]) => f && f.role === 'rider');
      if (fp.length) actions.push({ k: 'foto', label: 'Foto profil Rider menunggu semakan', sev: 'warn', n: fp.length, items: top(fp.map(([u, f]) => ({ id: u, ref: s((riders[u] || {}).name, 40), at: +f.at || 0, text: 'Bandingkan dengan selfie pengesahan' }))), href: 'admin.html?tab=rider&foto=1' });
    } catch (e) { console.warn('foto summary', e.message); }
    let wa = null;
    try {   // 💬 Kad WhatsApp di Dashboard: aktiviti hari ini (data sebenar Peti Masuk)
      const wt = Object.values((await val(db.ref('wa/q').orderByChild('at').startAt(d0))) || {});
      wa = { today: wt.length, baru: wt.filter((q) => q.st === 'baru').length, dihantar: wt.filter((q) => q.st === 'dihantar').length, app: wt.filter((q) => q.st === 'app').length, ho: wt.filter((q) => q.ho && q.st === 'baru').length, err: wt.filter((q) => q.err && q.st === 'baru').length };
    } catch (e) { console.warn('wa kpi', e.message); }
    try {   // 💬 WhatsApp customer baharu (Peti Masuk) — terus nampak di loceng & Perlu Tindakan
      const wq = (await val(db.ref('wa/q').orderByChild('st').equalTo('baru'))) || {}, wl = Object.values(wq).sort((a, b) => (b.at || 0) - (a.at || 0));
      if (wl.length) { const ho = wl.filter((q) => q.ho).length; actions.push({ k: 'wa', label: 'WhatsApp customer baharu' + (ho ? ' (' + ho + ' minta admin/aduan)' : ''), sev: ho ? 'crit' : 'warn', n: wl.length, items: wl.slice(0, 3).map((q) => ({ text: (q.name || ('+' + q.phone)) + ' · ' + (q.pk ? 'lokasi ada' : String(q.n || '').slice(0, 40)), at: q.at })), href: 'admin-wa.html' }); }
    } catch (e) { console.warn('wa summary', e.message); }
    if (deps.claims) {   // Pusat Tuntutan: tiket terbuka (merah jika ada yang lewat SLA)
      try { const cs = await deps.claims(now); if (cs.n) actions.push({ k: 'claim', label: 'Tuntutan pengguna' + (cs.late ? ' (' + cs.late + ' lewat)' : ''), sev: cs.late ? 'crit' : 'warn', n: cs.n, items: top(cs.items), href: 'admin-tuntutan.html' }); } catch (e) { console.warn('claims summary', e.message); }
    }

    if (deps.selamat) {   // 🛟 Rider lewat sahkan selamat sampai (pilihan Rider sendiri)
      try { const L = await deps.selamat(now); if (L.length) actions.unshift({ k: 'selamat', label: '🛟 Rider belum sahkan selamat sampai', sev: 'crit', n: L.length, items: L.slice(0, 20), href: 'admin.html?tab=rider' }); } catch (e) { console.error('selamat', e.message); }
    }
    if (deps.stuck) {   // Penjaga Tersekat: perkara menunggu melebihi had masa (baca sahaja)
      try { const st = await deps.stuck(now); if (st && st.n) actions.unshift({ k: 'stuck', label: 'Penjaga Tersekat: menunggu terlalu lama' + (st.crit ? ' (' + st.crit + ' kritikal)' : ''), sev: st.crit ? 'crit' : 'warn', n: st.n, items: (st.items || []).slice(0, 5), href: 'admin-penjaga.html' }); } catch (e) { console.warn('stuck summary', e.message); }
    }
    recent.sort((a, b) => b.at - a.at);
    return {
      ok: true, at: now, days,
      kpi: { customers: customersN, riders: ridersApproved, ridersOnline, vendors: vendorsActive, wa, ...k },
      actions, calon: calon.slice(0, 60), series: S, recent: recent.slice(0, 40), online: online.slice(0, 300),
      note: 'Pendapatan = bahagian MYRIDERKU dalam ledger (platform_fare + platform_markup) bagi pesanan selepas formula Pengasas diaktifkan.',
    };
  };

  /* ---------- Transaksi (ledger) & Bayaran Online (Billplz) ---------- */
  const nameCache = async (accounts) => {
    const out = {}, paths = { rider: 'riders/', vendor: 'vendors/', mentor: 'customers/', customer: 'customers/' };
    await Promise.all([...accounts].slice(0, 400).map(async (acc) => {
      const [role, uid] = String(acc).split(':'); if (!uid || !paths[role]) return;
      const x = (await db.ref(paths[role] + uid).once('value')).val() || {};
      out[acc] = s(role === 'vendor' ? (x.shop || x.name) : x.name, 40);
    }));
    return out;
  };
  api.adminTransactions = async (req) => {
    need(req);
    const d = req.data || {}, now = Date.now();
    const to = Number(d.to) || now, from = Number(d.from) || to - 30 * DAY;
    if (!(to > from) || to - from > 370 * DAY) throw new HttpsError('invalid-argument', 'Julat tarikh tidak sah (maksimum 1 tahun).');
    if (d.src === 'billplz') {
      const pays = await val(db.ref('payments').orderByKey().limitToLast(500));
      const rows = Object.entries(pays).map(([id, p]) => ({ id, purpose: p.purpose, orderId: p.orderId || null, uid: p.uid, amountSen: +p.amountSen || 0, feeSen: +p.feeSen || 0,
        status: p.status, refund: p.refund ? p.refund.state : null, billId: s(p.billId, 40), at: +p.createdAt || 0, paidAt: +p.paidAt || null, role: p.role || null }))
        .filter((r) => r.at >= from && r.at <= to).sort((a, b) => b.at - a.at);
      const names = await nameCache(new Set(rows.map((r) => (r.purpose === 'topup' ? (r.role || 'rider') : 'customer') + ':' + r.uid)));
      for (const r of rows) { r.name = names[(r.purpose === 'topup' ? (r.role || 'rider') : 'customer') + ':' + r.uid] || ''; delete r.uid; }
      return { ok: true, rows, from, to };
    }
    const led = await val(db.ref('ledger').orderByChild('at').startAt(from).endAt(to).limitToLast(3000));
    const rows = Object.entries(led).map(([id, e]) => ({ id, orderId: s(e.orderId, 60), kind: s(e.kind, 40), account: s(e.account, 80), amountSen: +e.amountSen || 0, status: s(e.status, 20), at: +e.at || 0, note: s(e.note, 140), applied: !!e.appliedAt }));
    rows.sort((a, b) => b.at - a.at);
    const names = await nameCache(new Set(rows.map((r) => r.account).filter((a) => /^(rider|vendor|mentor|customer):/.test(a))));
    for (const r of rows) { const [role, uid] = r.account.split(':'); r.role = role; r.name = role === 'platform' ? 'MYRIDERKU' : (names[r.account] || ''); r.account = role + (uid ? ':' + uid.slice(0, 6) + '…' : ''); }
    return { ok: true, rows, from, to, truncated: rows.length >= 3000 };
  };

  /* ---------- Audit log (baca sahaja) ---------- */
  api.adminAuditLog = async (req) => {
    need(req);
    const [logs, pay] = await Promise.all([val(db.ref('adminLogs').limitToLast(150)), val(db.ref('paymentAudit').limitToLast(150))]);
    const rows = [
      ...Object.entries(logs).map(([id, l]) => ({ id, at: +l.at || 0, src: 'Sistem', action: s(l.type || l.action, 40), detail: s(l.feature ? l.feature + ': ' + l.from + ' → ' + l.to : (l.note || l.detail || l.target || ''), 160), by: s(l.by, 8) })),
      ...Object.entries(pay).map(([id, l]) => ({ id, at: +l.at || 0, src: 'Bayaran', action: s(l.action, 40), detail: s((l.orderId || '') + (l.amount != null ? ' · RM' + r2(l.amount).toFixed(2) : '') + (l.note ? ' · ' + l.note : ''), 160), by: s(l.by, 8) })),
    ].sort((a, b) => b.at - a.at).slice(0, 250);
    return { ok: true, rows };
  };

  return api;
};
