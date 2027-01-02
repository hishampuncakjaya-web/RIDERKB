/* MYRIDERKU V93 — Penyelesaian kewangan selepas pesanan selesai. Idempotent (ID ledger tetap).
   Kawalan Pengasas: settings/finance = { autoApplyWallet: false (lalai), formulaStart: <ms> }
     autoApplyWallet=false → entri direkod sahaja ('recorded'); wallet TIDAK berubah sehingga Admin mengenakannya
                            (adminApplyLedger) atau mengaktifkan autoApplyWallet. Ini mengelak perubahan wang LIVE secara senyap.
   Delivery COD   : Rider kutip tunai (tambang + caj hujan + tip). Rider berhutang bahagian MYRIDERKU + Pembimbing
                    → entri rider_commission_due (negatif) ke riders/{uid}.wallet.
   Delivery online: wang dipegang MYRIDERKU (selepas Billplz disahkan) → rider_earning (positif) ke riders/{uid}.wallet.
   Marketplace    : vendor_sale (harga penuh vendor); jika online → kredit vendors/{uid}.wallet; jika COD → Rider bayar kedai (rekod sahaja).
                    Ganjaran Pembimbing Vendor 10% & Customer 5% daripada bahagian MYRIDERKU → 'pending' (kelulusan Pasukan Pengesahan). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const fin = require('./lib/finance');
const L = require('./lib/ledger');

module.exports = (db, isAdmin, pb, deps) => {
  const api = {};
  const cfg = async () => (await db.ref('settings/finance').once('value')).val() || {};
  const paidOnline = (o) => o.pay === 'online' && o.paymentStatus === 'paid';

  api.settleDelivery = async (orderId) => {
    const o = (await db.ref('orders/' + orderId).once('value')).val();
    if (!o || o.status !== 'selesai' || !o.riderUid) return { settled: false, reason: 'not-complete' };
    if (o.settlement && o.settlement.version) return { settled: false, reason: 'already', settlement: o.settlement };
    /* Pesanan online: bayaran mesti SAH dahulu. Pesanan kedai membayar pada vorders, bukan pada pesanan penghantaran. Online belum dibayar BUKAN tunai. */
    const mk = o.marketplace && o.marketplace.vendorUid ? o.marketplace : null;
    const online = o.pay === 'online' && (paidOnline(o) || (!!mk && (await db.ref('vorders/' + mk.vendorUid + '/' + (mk.oid || orderId) + '/paymentStatus').once('value')).val() === 'paid'));
    const c = await cfg();
    // Pesanan sebelum tarikh kuat kuasa formula kekal dengan nilai tersimpan (tiada penyelesaian semula).
    const belum = fin.kuatkuasa(o, c); if (belum) return { settled: false, reason: belum };   // pesanan lama sebelum Formula B
    if (o.pay === 'online' && !online) { await db.ref('orders/' + orderId + '/settleHold').set({ reason: 'unpaid-online', at: Date.now() }); return { settled: false, reason: 'unpaid-online' }; }   // Penjaga Tersekat memaklumkan Admin
    const fare = o.fare != null ? Number(o.fare) : Math.max(0, Number(o.price || 0) - Number(o.rainFee || 0));
    // 2% tambang (Keputusan Pengasas, Dis 2026 — "ganti bila kosong"): Affiliate PELANGGAN didahulukan; jika pelanggan tiada
    // Affiliate layak, 2% itu diberi kepada Affiliate yang menjemput RIDER. Rider kekal 79%, MYRIDERKU minimum 19% — sama seperti formula asal.
    let mentorUid = await pb.eligibleMentorOf(o.customerUid), mentorKind = 'mentor_fare_2pct', menteeUid = o.customerUid;
    if (!mentorUid) {
      const rm = await pb.eligibleMentorOf(o.riderUid);
      if (rm && rm !== o.riderUid) { mentorUid = rm; mentorKind = 'mentor_rider_fare_2pct'; menteeUid = o.riderUid; }
    }
    const sp = fin.splitDelivery({ fare, rainFee: o.rainFee || 0, tip: o.tip || 0, eligibleMentor: !!mentorUid });
    const s = sp.sen, rid = o.riderUid, base = { orderId, formula: sp.version };
    const auto = c.autoApplyWallet === true;
    // Keputusan Pengasas (Dis 2026): wallet Rider berubah AUTOMATIK sebaik order selesai (pendapatan online / caj platform order tunai),
    // seperti app penghantaran utama. Suis kecemasan Admin: settings/finance/riderAutoApply = false.
    const riderAuto = auto || c.riderAutoApply !== false;
    /* 🛡️ PERKESO (suis perkesoRider, lalai MATI): daripada bahagian Rider tanpa tip. Formula di atas tidak berubah. */
    const pks = deps && deps.perkeso ? await deps.perkeso.tempah(orderId, o, s.rider - s.tip) : 0;
    const posts = [];
    posts.push(L.postEntry(db, L.entryId(orderId, 'platform_fare'), { ...base, kind: 'platform_fare', account: 'platform', amountSen: s.platform, status: 'recorded' }));
    if (online) {
      posts.push(L.postEntry(db, L.entryId(orderId, 'rider_earning'), { ...base, kind: 'rider_earning', account: 'rider:' + rid, amountSen: s.rider - s.tip, status: 'recorded', applyTo: { path: 'riders/' + rid, field: 'wallet' } }));
      if (s.tip > 0) posts.push(L.postEntry(db, L.entryId(orderId, 'rider_tip'), { ...base, kind: 'rider_tip', account: 'rider:' + rid, amountSen: s.tip, status: 'recorded', applyTo: { path: 'riders/' + rid, field: 'wallet' } }));   // Tip 100% Rider, baris berasingan
    } else {
      posts.push(L.postEntry(db, L.entryId(orderId, 'rider_cash_collected'), { ...base, kind: 'rider_cash_collected', account: 'rider:' + rid, amountSen: s.customerTotal, status: 'recorded', note: 'Tunai dikutip Rider (tiada kesan wallet)' }));
      if (s.platform + s.mentor > 0) posts.push(L.postEntry(db, L.entryId(orderId, 'rider_commission_due'), { ...base, kind: 'rider_commission_due', account: 'rider:' + rid, amountSen: -(s.platform + s.mentor), status: 'recorded', applyTo: { path: 'riders/' + rid, field: 'wallet' } }));
    }
    if (pks > 0) posts.push(L.postEntry(db, L.entryId(orderId, 'rider_perkeso'), { ...base, kind: 'rider_perkeso', account: 'rider:' + rid, amountSen: -pks, status: 'recorded', applyTo: { path: 'riders/' + rid, field: 'wallet' }, note: 'Caruman PERKESO Rider (wang amanah)' }));
    await Promise.all(posts);
    if (mentorUid && s.mentor > 0) await pb.recordReward({ mentorUid, menteeUid, orderId, kind: mentorKind, amountSen: s.mentor, formula: sp.version, note: mentorKind === 'mentor_rider_fare_2pct' ? (mentorUid === o.customerUid ? 'Affiliate Rider (Affiliate juga pelanggan pesanan ini)' : 'Affiliate Rider (pelanggan tiada Affiliate)') : undefined });
    const settlement = { version: sp.version, at: Date.now(), mentorUid: mentorUid || null, mentorKind: mentorUid ? mentorKind : null, ...sp.rm, mode: online ? 'online' : 'cash', autoApplied: riderAuto };
    await db.ref('orders/' + orderId).update({ settlement, settleHold: null });
    if (riderAuto) {
      for (const k of [...(online ? ['rider_earning', 'rider_tip'] : ['rider_commission_due']), 'rider_perkeso']) {
        const id = L.entryId(orderId, k);
        if ((await db.ref('ledger/' + id).once('value')).exists()) await L.applyEntry(db, id, 'auto');
      }
    }
    return { settled: true, settlement };
  };

  /* ===== Escrow wallet (keputusan Pengasas, Dis 2026). Tidak bergantung pada formulaStart: markup & harga kedai bukan formula upah.
     Semua entri ID tetap + applyEntry sekali sahaja → selamat diulang (internet putus / tekan berulang). ===== */
  const apply = async (id) => { try { return await L.applyEntry(db, id, 'escrow'); } catch (e) { console.error('escrow apply', id, e.message); return null; } };

  /** Barang kedai diambil: wallet Rider −harga asal kedai, wallet Vendor +harga asal kedai (tiada tunai bertukar tangan). */
  api.escrowVendorPay = async (orderId) => {
    const o = (await db.ref('orders/' + orderId).once('value')).val();
    if (!o || !o.vendorPaidAt || o.escrow !== 1 || o.pay !== 'cash' || !o.riderUid || !(o.marketplace && o.marketplace.vendorUid)) return { paid: false };
    const sen = Math.round(Number(o.vendorSub || 0) * 100); if (!(sen > 0)) return { paid: false };
    const vUid = o.marketplace.vendorUid, base = { orderId, formula: 'escrow-v1' };
    const a = L.entryId(orderId, 'rider_vendor_pay'), b = L.entryId(orderId, 'vendor_cod_sale');
    await L.postEntry(db, a, { ...base, kind: 'rider_vendor_pay', account: 'rider:' + o.riderUid, amountSen: -sen, status: 'recorded', applyTo: { path: 'riders/' + o.riderUid, field: 'wallet' }, note: 'Bayaran harga kedai dari wallet (escrow)' });
    await L.postEntry(db, b, { ...base, kind: 'vendor_cod_sale', account: 'vendor:' + vUid, amountSen: sen, vendorUid: vUid, status: 'recorded', applyTo: { path: 'vendors/' + vUid, field: 'wallet' }, note: 'Jualan tunai dijamin MYRIDERKU (escrow Rider)' });
    await apply(a); await apply(b);
    return { paid: true, sen };
  };

  /** Order kedai tunai selesai: Rider pegang tunai markup → bahagian MYRIDERKU ditolak dari wallet Rider. */
  api.escrowRiderMarkup = async (orderId) => {
    const o = (await db.ref('orders/' + orderId).once('value')).val();
    if (!o || o.status !== 'selesai' || o.escrow !== 1 || o.pay !== 'cash' || !o.riderUid || !(o.marketplace && o.marketplace.vendorUid)) return { done: false };
    const sen = Math.round(Number(o.mkShare || 0) * 100); if (!(sen > 0)) return { done: false };
    const id = L.entryId(orderId, 'rider_markup_due');
    await L.postEntry(db, id, { orderId, formula: 'escrow-v1', kind: 'rider_markup_due', account: 'rider:' + o.riderUid, amountSen: -sen, status: 'recorded', applyTo: { path: 'riders/' + o.riderUid, field: 'wallet' }, note: 'Bahagian MYRIDERKU daripada harga produk (dikutip tunai oleh Rider)' });
    await apply(id);
    return { done: true, sen };
  };

  /** Ambil Sendiri + Tunai selesai: Vendor pegang tunai penuh → bahagian MYRIDERKU (dikunci semasa terima) ditolak dari wallet Vendor. */
  api.escrowVendorMarkup = async (vendorUid, orderId, rm) => {
    const sen = Math.round(Number(rm || 0) * 100); if (!(sen > 0)) return { done: false };
    const id = L.entryId(orderId, 'vendor_markup_due');
    await L.postEntry(db, id, { orderId, formula: 'escrow-v1', kind: 'vendor_markup_due', account: 'vendor:' + vendorUid, vendorUid, amountSen: -sen, status: 'recorded', applyTo: { path: 'vendors/' + vendorUid, field: 'wallet' }, note: 'Bahagian MYRIDERKU daripada harga produk (Ambil Sendiri, tunai dikutip kedai)' });
    await apply(id);
    return { done: true, sen };
  };

  api.settleMarketplace = async (vendorUid, orderId) => {
    const ref = db.ref('vorders/' + vendorUid + '/' + orderId);
    const o = (await ref.once('value')).val();
    if (!o || o.status !== 'selesai') return { settled: false, reason: 'not-complete' };
    try { await pb.recordProductAff(vendorUid, orderId); } catch (e) { console.error('recordProductAff', orderId, e); }   // Product Affiliate: tidak bergantung pada formulaStart
    if (o.settlement && o.settlement.version) return { settled: false, reason: 'already' };
    const c = await cfg();
    const belum = fin.kuatkuasa(o, c); if (belum) return { settled: false, reason: belum };   // pesanan lama sebelum Formula B
    const [vMentor, cMentor] = await Promise.all([pb.eligibleMentorOf(vendorUid), pb.eligibleMentorOf(o.customerUid)]);
    const sp = fin.splitMarketplace({ sub: o.sub || 0, markup: o.markup || 0, small: o.small || 0, vendorMentor: !!vMentor, customerMentor: !!cMentor });
    const s = sp.sen, base = { orderId, formula: sp.version, vendorUid };
    const online = paidOnline(o);
    const posSen = (o.pos && o.delivery !== true) ? Math.round(Number(o.pos.rm || 0) * 100) : 0;   // 📦 Pos Vendor: di luar formula komisen
    await Promise.all([
      L.postEntry(db, L.entryId(orderId, 'vendor_sale'), { ...base, kind: 'vendor_sale', account: 'vendor:' + vendorUid, amountSen: s.vendor, status: 'recorded',
        ...(online ? { applyTo: { path: 'vendors/' + vendorUid, field: 'wallet' } } : { note: o.escrow === 1 ? (o.delivery === true ? 'COD escrow: dibayar dari wallet Rider semasa serahan (vendor_cod_sale)' : 'Ambil Sendiri tunai: dikutip terus oleh kedai; bahagian MYRIDERKU ditolak (vendor_markup_due)') : 'COD: dibayar terus kepada kedai (tiada kesan wallet)' }) }),
      L.postEntry(db, L.entryId(orderId, 'platform_markup'), { ...base, kind: 'platform_markup', account: 'platform', amountSen: s.platform, status: 'recorded' }),
      ...(posSen > 0 ? [L.postEntry(db, L.entryId(orderId, 'vendor_postage'), { ...base, kind: 'vendor_postage', account: 'vendor:' + vendorUid, amountSen: posSen, status: 'recorded', note: '📦 Caj pos dibayar pelanggan — 100% kepada Vendor (Vendor bayar kurier sendiri)', ...(online ? { applyTo: { path: 'vendors/' + vendorUid, field: 'wallet' } } : {}) })] : []),
    ]);
    if (vMentor && s.vendorMentor > 0) await pb.recordReward({ mentorUid: vMentor, menteeUid: vendorUid, orderId, kind: 'mentor_mk_vendor_10pct', amountSen: s.vendorMentor, formula: sp.version });
    if (cMentor && s.customerMentor > 0) await pb.recordReward({ mentorUid: cMentor, menteeUid: o.customerUid, orderId, kind: 'mentor_mk_customer_5pct', amountSen: s.customerMentor, formula: sp.version });
    const settlement = { version: sp.version, at: Date.now(), ...sp.rm, ...(posSen > 0 ? { pos: posSen / 100 } : {}), vendorMentorUid: vMentor || null, customerMentorUid: cMentor || null, mode: online ? 'online' : 'cash', ...(online ? { wallet: false } : {}) };   // wallet: jualan sudah masuk wallet kedai?
    await ref.child('settlement').set(settlement);
    if (online && c.autoApplyWallet === true) { await L.applyEntry(db, L.entryId(orderId, 'vendor_sale'), 'auto'); await ref.child('settlement/wallet').set(true); }
    if (online && c.autoApplyWallet === true && posSen > 0) await L.applyEntry(db, L.entryId(orderId, 'vendor_postage'), 'auto');
    return { settled: true, settlement };
  };

  /** Admin: kenakan entri 'recorded' yang mempunyai kesan wallet (untuk satu pesanan atau senarai ID). */
  api.adminApplyLedger = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {};
    let ids = Array.isArray(d.entryIds) ? d.entryIds.map(String).slice(0, 200) : [];
    if (d.orderId) {
      const snap = await db.ref('ledger').orderByChild('orderId').equalTo(String(d.orderId)).once('value');
      ids = ids.concat(Object.keys(snap.val() || {}));
    }
    const out = {};
    for (const id of [...new Set(ids)]) {
      const e = (await db.ref('ledger/' + id).once('value')).val();
      if (!e || !e.applyTo || String(e.account).startsWith('mentor:')) { out[id] = 'skip'; continue; } // ganjaran guna adminReviewReward
      try { const r = await L.applyEntry(db, id, req.auth.uid); out[id] = r.applied ? 'applied' : (r.reason || 'duplicate'); if (e.kind === 'vendor_sale' && e.vendorUid && (r.applied || r.duplicate || r.reason === 'already-applied')) await db.ref('vorders/' + e.vendorUid + '/' + e.orderId + '/settlement/wallet').set(true); } catch (err) { out[id] = 'error: ' + err.message; }
    }
    return { ok: true, results: out };
  };

  /** Admin: ringkasan / rekonsiliasi ledger mengikut akaun dalam julat masa. */
  api.adminLedgerSummary = async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, from = Number(d.from) || 0, to = Number(d.to) || Date.now();
    const snap = await db.ref('ledger').orderByChild('at').startAt(from).endAt(to).limitToLast(5000).once('value');
    const byKind = {}, byStatus = {}; let rekod = 0;
    for (const e of Object.values(snap.val() || {})) {
      byStatus[e.status] = (byStatus[e.status] || 0) + 1;
      /* Jualan kedai tunai: 'vendor_sale' hanyalah rekod (tiada kesan wallet). Dengan escrow Rider, wang sebenar ialah 'vendor_cod_sale' → jangan kira dua kali. */
      let kind = e.kind;
      if (kind === 'vendor_sale' && !e.applyTo) { if (/^COD escrow/.test(e.note || '')) { rekod++; continue; } kind = 'vendor_sale_tunai'; }
      byKind[kind] = (byKind[kind] || 0) + e.amountSen;
    }
    return { from, to, totalsSen: byKind, countByStatus: byStatus, rekodSahaja: rekod };
  };

  return api;
};
