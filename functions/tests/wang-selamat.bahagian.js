/* Bahagian kedua wang-selamat.test.js (M1–M4). Dijalankan oleh fail itu sahaja. */
'use strict';
module.exports = async ({ call, adm, val, err, ok, asas, jual, hantar, tunai, siapRider, PAID, L, db }) => {
  const led = async (id) => Object.values((await val('ledger')) || {}).filter((e) => e.orderId === id), w = (r) => val('riders/' + r + '/wallet'), kun = (r) => val('riders/' + r + '/walletReserved');
  const BP = { ...PAID, paymentId: 'pay_ABCDEF123', payment: { status: 'verified_billplz', amountDue: 5 } };
  /* ===== M1: dibayar → batal/ditolak → Perlu Dipulangkan ===== */
  await asas({ orders: { ordManual: hantar(PAID), ordBill: hantar(BP), ordTunai: tunai(), ordBelum: hantar({ pay: 'online', payHold: true, paymentStatus: 'unpaid', payment: { status: 'manual_pending', amountDue: 5 } }),
      ordTolong: hantar({ ...PAID, tb: { prepaid: true, had: 20 } }), ordLama: hantar({ ...PAID, status: 'batal', t: { batal: L } }) },
    payments: { pay_ABCDEF123: { status: 'paid', amountSen: 625, baseSen: 500, feeSen: 125, orderId: 'ordBill', uid: 'CUST1', purpose: 'order' } },
    vorders: { VENDOR1: { kTolak: jual({ status: 'baru', ...PAID }), kBatal: jual({ status: 'baru', ...PAID, kredit: 6 }), kKredit: jual({ status: 'baru', ...PAID, payment: { status: 'verified_kredit', amountDue: 0 } }), kBaucar: jual({ status: 'baru', ...PAID, payment: { status: 'verified_ebaucar', amountDue: 11 } }) } } });
  for (const id of ['ordManual', 'ordBill', 'ordTunai', 'ordBelum', 'ordTolong']) await call('customerCancelOrder', 'CUST1', { orderId: id });
  await call('customerCancelOrder', 'CUST1', { orderId: 'ordManual' });                                        // tekan dua kali
  for (const id of ['kTolak', 'kKredit', 'kBaucar']) await call('updateVendorOrderStatus', 'VENDOR1', { orderId: id, action: 'reject', reason: 'habis' });
  await call('cancelMarketplaceOrder', 'CUST1', { vendorUid: 'VENDOR1', orderId: 'kBatal' });
  const q = (await val('refundQueue')) || {};
  ok('M1: tepat 4 bayaran masuk senarai pulangan (Transfer, FPX, kedai tolak, pelanggan batal)', Object.keys(q).sort().join() === 'man_kBatal,man_kTolak,man_ordManual,pay_ABCDEF123', Object.keys(q));
  ok('M1: jumlah = wang sebenar diterima (FPX RM6.25, Transfer RM5)', q.pay_ABCDEF123.amountSen === 625 && q.man_ordManual.amountSen === 500);
  ok('M1: tunai, belum bayar, kredit, E-baucar & Tolong Belikan TIDAK dipulangkan dua kali', !q.man_ordTunai && !q.man_ordBelum && !q.man_kKredit && !q.man_kBaucar && !q.man_ordTolong);
  ok('M1: sebab betul & hutang direkod sekali', q.man_kTolak.reason === 'rejected_after_paid' && (await led('ordManual')).filter((e) => e.kind === 'refund_due').length === 1 && (await val('orders/ordManual/lateRefund/state')) === 'needed');
  const rows = (await adm('adminPaymentRefunds', {})).rows;
  ok('M1: Admin nampak sebab yang mudah dibaca', rows.length === 4 && rows.every((r) => / /.test(r.reasonText) && r.amount > 0), rows);
  ok('M1: pulangkan lebih daripada diterima DITOLAK', /antara/.test(await err(adm('adminPaymentRefund', { payId: 'man_ordManual', amount: 6, reference: 'REF1234' }))));
  await Promise.all([1, 2].map(() => adm('adminPaymentRefund', { payId: 'man_ordManual', amount: 5, reference: 'REF1234' }).catch(() => {})));
  await adm('adminPaymentRefund', { payId: 'pay_ABCDEF123', amount: 6.25, reference: 'REF5678' });
  ok('M1: Transfer & FPX boleh direkod pulang, sekali sahaja', (await led('ordManual')).filter((e) => e.kind === 'payment_refund').length === 1 && (await val('refundQueue/man_ordManual/state')) === 'done' && (await val('orders/ordManual/lateRefund/state')) === 'done' && (await val('payments/pay_ABCDEF123/status')) === 'refunded');
  ok('M1: bukan Admin DITOLAK', !!(await err(call('adminPaymentRefund', 'CUST1', { payId: 'man_kTolak', amount: 1, reference: 'REF1234' }))));
  await require('../index.js').penjagaScan.run({}); await db.ref('orders/ordTerlepas').set(hantar({ ...PAID, status: 'batal', t: { batal: Date.now() + 5 } })); await require('../index.js').penjagaScan.run({}); await require('../index.js').penjagaScan.run({});
  ok('M1: sapuan harian menangkap yang terlepas; kes lama tidak disentuh', !!(await val('refundQueue/man_ordTerlepas')) && !(await val('refundQueue/man_ordLama')) && (await led('ordTerlepas')).length === 1);

  /* ===== M2: online belum dibayar bukan tunai ===== */
  await asas({ orders: { ujian_u1: hantar({ ...siapRider, pay: 'online', paymentStatus: 'unpaid' }), ujian_u2: hantar({ ...siapRider, status: 'diterima', pay: 'online', payHold: true, paymentStatus: 'unpaid' }), ujian_u3: hantar({ ...siapRider, ...PAID }), ujian_u4: tunai({ ...siapRider, walletReservedBy: 'RIDER1', walletReservedAmount: 5 }) } });
  await db.ref('riders/RIDER1/walletReserved').set(5);
  await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'ujian_u1', action: 'complete' });
  ok('M2: online belum dibayar → wallet Rider tidak disentuh, tiada pendapatan direkod', (await w('RIDER1')) === 100 && !(await led('ujian_u1')).length && (await val('orders/ujian_u1/settleHold/reason')) === 'unpaid-online');
  ok('M2: Penjaga memberitahu Admin', (await adm('penjaga', { op: 'senarai' })).items.some((x) => x.cat === 'settle' && x.id === 'ujian_u1'));
  ok('M2: barang tidak boleh diambil sebelum bayaran sah', /disahkan/.test(await err(call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'ujian_u2', action: 'pickup' }))));
  await db.ref('orders/ujian_u1').update({ paymentStatus: 'paid' }); await adm('adminSettleOrder', { orderId: 'ujian_u1' }); await adm('adminSettleOrder', { orderId: 'ujian_u1' });
  ok('M2: selepas bayaran sah, upah masuk sekali (RM3.95)', (await w('RIDER1')) === 103.95 && !(await val('orders/ujian_u1/settleHold')));
  await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'ujian_u3', action: 'complete' });
  await call('riderUpdateOrderStatus', 'RIDER1', { orderId: 'ujian_u4', action: 'complete', cashConfirmed: true });
  ok('M2: formula asal kekal (online +3.95, tunai −1.05)', (await w('RIDER1')) === 106.85 && (await kun('RIDER1')) === 0, await w('RIDER1'));

  /* ===== M4: tindakan Admin ===== */
  const st = (id, ke, x) => adm('penjaga', { op: 'status', orderId: id, ke, ...x }), tg = (id, r) => adm('penjaga', { op: 'tugas', orderId: id, riderUid: r });
  await asas({ orders: { ujian_a1: tunai(), ujian_a2: hantar({ pay: 'online', payHold: true, paymentStatus: 'unpaid', payment: { status: 'manual_pending', amountDue: 5 } }), ujian_a3: hantar(PAID), ujian_a4: tunai(), ujian_a5: tunai(), ujian_a6: tunai({ status: 'batal' }), ujian_a7: tunai({ customerUid: 'RIDER2' }), ujian_a8: tunai({ ...siapRider, vendorPaidAt: 1 }), ujian_a9: hantar({ pay: 'online', payHold: true, paymentStatus: 'unpaid', payment: { status: 'proof_submitted', amountDue: 5, proof: { at: 1 } } }) } });
  await tg('ujian_a1', 'RIDER1');
  ok('M4: tugas tunai mengunci baki seperti Rider terima sendiri', (await kun('RIDER1')) === 5 && (await val('orders/ujian_a1/status')) === 'diterima' && (await val('orders/ujian_a1/walletReservedBy')) === 'RIDER1');
  await tg('ujian_a1', 'RIDER2');
  ok('M4: tukar Rider memindahkan kunci', (await kun('RIDER1')) === 0 && (await kun('RIDER2')) === 5);
  ok('M4: belum bayar / baki kurang / belum lulus / akaun sendiri DITOLAK', /belum disahkan/.test(await err(tg('ujian_a2', 'RIDER1'))) && /tidak mencukupi/.test(await err(tg('ujian_a4', 'RIDER3'))) && /belum diluluskan/.test(await err(tg('ujian_a4', 'RIDER4'))) && /akaun sendiri/.test(await err(tg('ujian_a7', 'RIDER2'))) && !(await kun('RIDER3')) && (await val('orders/ujian_a4/status')) === 'baru');
  await st('ujian_a1', 'selesai');
  ok('M4: Admin tanda selesai → komisen sama seperti Rider sendiri, kunci dilepaskan', (await w('RIDER2')) === 98.95 && (await kun('RIDER2')) === 0 && (await val('orders/ujian_a1/cashCollected')) === 5);
  ok('M4: pesanan selesai tidak boleh ditukar atau dipadam', /ditutup/.test(await err(st('ujian_a1', 'baru'))) && /rekod wang/.test(await err(adm('penjaga', { op: 'padam', orderId: 'ujian_a1' }))));
  await tg('ujian_a3', 'RIDER1'); const r3 = await st('ujian_a3', 'batal', { sebab: 'uji batal' });
  ok('M4: batal pesanan berbayar → terus ke senarai pulangan', r3.pulang === 5 && !!(await val('refundQueue/man_ujian_a3')) && (await val('orders/ujian_a3/cancelledBy')) === 'admin');
  await tg('ujian_a4', 'RIDER1'); await st('ujian_a4', 'baru');
  ok('M4: tawar semula melepaskan Rider & kunci', (await val('orders/ujian_a4/status')) === 'baru' && !(await val('orders/ujian_a4/riderUid')) && (await kun('RIDER1')) === 0);
  await tg('ujian_a5', 'RIDER1'); ok('M4: batal tanpa sebab DITOLAK', /sebab/.test(await err(st('ujian_a5', 'batal')))); await st('ujian_a5', 'batal', { sebab: 'uji batal' });
  ok('M4: batal tunai melepaskan kunci, tiada pulangan', (await kun('RIDER1')) === 0 && !(await val('refundQueue/man_ujian_a5')));
  ok('M4: kedai sudah dibayar / resit menunggu tidak boleh dibatal terus', /Kedai sudah/.test(await err(st('ujian_a8', 'batal', { sebab: 'uji batal' }))) && /resit/.test(await err(st('ujian_a9', 'batal', { sebab: 'uji batal' }))));
  await adm('penjaga', { op: 'padam', orderId: 'ujian_a6' }); ok('M4: padam pesanan batal tanpa wang dibenarkan; aktif DITOLAK', !(await val('orders/ujian_a6')) && /masih berjalan/.test(await err(adm('penjaga', { op: 'padam', orderId: 'ujian_a4' }))));
  ok('M4: bukan Admin DITOLAK; setiap tindakan diaudit', !!(await err(call('penjaga', 'RIDER1', { op: 'tugas', orderId: 'ujian_a4', riderUid: 'RIDER1' }))) && Object.values(await val('adminAudit')).filter((x) => /tugas_rider|status_pesanan|padam_pesanan/.test(x.action)).length >= 9);

  /* ===== M3: satu jualan, satu laluan bayaran ===== */
  const B = require('../../mrk-baki-kedai.js');
  await asas({ settings: { finance: { formulaStart: 1 } }, vorders: { VENDOR1: { ujian_s1: jual({ status: 'siap', ...PAID }), ujian_s2: jual({ status: 'siap', ...PAID, createdAt: 0 }), ujian_s3: jual({ status: 'selesai', pay: 'cash', t: { selesai: L } }) } } });
  for (const id of ['ujian_s1', 'ujian_s2']) await call('updateVendorOrderStatus', 'VENDOR1', { orderId: id, action: 'complete' });
  let V = await val('vorders/VENDOR1'); const h = (last) => B.kira(Object.values(V), last || 0);
  ok('M3: hanya jualan tanpa laluan wallet dikira "belum dibayar"', h().n === 1 && h().net === 10 && h().tunggu === 10, h());
  await adm('adminApplyLedger', { orderId: 'ujian_s1' }); V = await val('vorders/VENDOR1');
  ok('M3: selepas masuk wallet → tidak ditawarkan bayaran kali kedua', (await val('vendors/VENDOR1/wallet')) === 10 && h().n === 1 && h().tunggu === 0, h());
};
