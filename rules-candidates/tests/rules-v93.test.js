/* Ujian tambahan Rules calon V93 (nod baharu: ledger, Pembimbing, dispatch, withdrawals, dll.) — Emulator SAHAJA (projek demo-*).
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node rules-candidates/tests/rules-v93.test.js" */
const fs = require('fs'), path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const RULES = process.env.RULES || path.join(__dirname, '..', 'database.rules.V93_CANDIDATE.json');
const results = [];
const T = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && e.message || e).split('\n')[0]]); } };
(async () => {
  const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
  const env = await initializeTestEnvironment({ projectId: 'demo-myriderku', database: { host, port: +port, rules: fs.readFileSync(RULES, 'utf8') } });
  const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
  const db = (uid, tok) => uid ? env.authenticatedContext(uid, tok || {}).database() : env.unauthenticatedContext().database();
  await env.withSecurityRulesDisabled(async c => c.database().ref().set({
    riders: { rider1: { approved: true, wallet: 50, walletApplied: { e1: 1 } } },
    vendors: { ven1: { approved: true, wallet: 0 } },
    ledger: { o1__platform_fare: { amtSen: 100, status: 'recorded' } },
    pembimbing: { custA: { code: 'MRAAAAAA', wallet: 0 }, custB: { code: 'MRBBBBBB' } },
    referrals: { custA: { custB: { at: 1 } } },
    refCodes: { MRAAAAAA: 'custA' }, refClicks: { MRAAAAAA: { '20261212': 3 } }, refClickGuard: { d: { h: 1 } },
    fraudFlags: { f1: { status: 'open' } },
    dispatch: { o3: { candidates: { rider1: 1.2 } } }, riderOffers: { rider1: { o3: { km: 1.2 } } },
    mkIndex: { vo1: 'ven1' }, billIndex: { b1: 'pay1' },
    payments: { pay1: { uid: 'custA', status: 'pending', amountSen: 500 } },
    withdrawals: { w1: { uid: 'rider1', amount: 30, status: 'pending' } },
    settings: { finance: { formulaStart: 1 }, payments: { withdrawMin: 20 } },
    promoKit: { p1: { caption: 'x' } }
  }));
  const deny = (who, p) => assertFails(who.ref(p).once('value'));
  await T('Ledger: rider/customer tidak boleh baca; admin boleh', async () => { await deny(db('rider1'), 'ledger'); await deny(db('custA'), 'ledger/o1__platform_fare'); await assertSucceeds(db('adm', ADMIN).ref('ledger').once('value')); });
  await T('Ledger: tiada sesiapa (termasuk admin) boleh tulis dari klien', async () => { await assertFails(db('rider1').ref('ledger/x').set({ amtSen: 1 })); await assertFails(db('adm', ADMIN).ref('ledger/x').set({ amtSen: 1 })); });
  await T('Rider TIDAK boleh tambah walletApplied (manipulasi wallet)', () => assertFails(db('rider1').ref('riders/rider1/walletApplied/e2').set(1)));
  await T('Rider TIDAK boleh ubah wallet sendiri', () => assertFails(db('rider1').ref('riders/rider1/wallet').set(9999)));
  await T('Vendor TIDAK boleh ubah wallet / walletApplied', async () => { await assertFails(db('ven1').ref('vendors/ven1/wallet').set(1)); await assertFails(db('ven1').ref('vendors/ven1/walletApplied/x').set(1)); });
  await T('Pembimbing: baca profil sendiri sahaja', async () => { await assertSucceeds(db('custA').ref('pembimbing/custA').once('value')); await deny(db('custB'), 'pembimbing/custA'); await deny(db('custA'), 'pembimbing'); });
  await T('Pembimbing: tidak boleh tulis wallet/kod/mentor sendiri', async () => { await assertFails(db('custA').ref('pembimbing/custA/wallet').set(100)); await assertFails(db('custB').ref('pembimbing/custB/mentorUid').set('custA')); });
  await T('Referrals: mentor baca senarai sendiri sahaja', async () => { await assertSucceeds(db('custA').ref('referrals/custA').once('value')); await deny(db('custB'), 'referrals/custA'); await assertFails(db('custB').ref('referrals/custB/x').set({ at: 1 })); });
  await T('refCodes/refClickGuard/mkIndex/billIndex tertutup sepenuhnya', async () => { for (const p of ['refCodes', 'refClickGuard', 'mkIndex', 'billIndex']) { await deny(db('custA'), p); await deny(db('adm', ADMIN), p); } });
  await T('Tanpa log masuk tidak boleh tulis refClicks (klik palsu)', () => assertFails(db().ref('refClicks/MRAAAAAA/20261212').set(999)));
  await T('fraudFlags & dispatch: admin sahaja baca', async () => { await deny(db('rider1'), 'fraudFlags'); await deny(db('rider1'), 'dispatch/o3'); await assertSucceeds(db('adm', ADMIN).ref('fraudFlags').once('value')); });
  await T('riderOffers: rider baca tawaran sendiri sahaja; tidak boleh tulis', async () => { await assertSucceeds(db('rider1').ref('riderOffers/rider1').once('value')); await deny(db('rider2'), 'riderOffers/rider1'); await assertFails(db('rider2').ref('riderOffers/rider2/o3').set({ km: 0 })); });
  await T('Payments: pemilik baca rekod sendiri; orang lain dan klien tidak boleh tulis', async () => { await assertSucceeds(db('custA').ref('payments/pay1').once('value')); await deny(db('custB'), 'payments/pay1'); await assertFails(db('custA').ref('payments/pay1/status').set('paid')); });
  await T('Withdrawals: pemilik baca rekod sendiri; tidak boleh lulus sendiri', async () => { await assertSucceeds(db('rider1').ref('withdrawals/w1').once('value')); await deny(db('rider2'), 'withdrawals/w1'); await deny(db('rider1'), 'withdrawals'); await assertFails(db('rider1').ref('withdrawals/w1/status').set('paid')); await assertFails(db('rider1').ref('withdrawals/w2').set({ uid: 'rider1', amount: 1 })); });
  await T('Withdrawals: query uid sendiri dibenarkan; query uid orang lain ditolak', async () => { await assertSucceeds(db('rider1').ref('withdrawals').orderByChild('uid').equalTo('rider1').once('value')); await assertFails(db('rider2').ref('withdrawals').orderByChild('uid').equalTo('rider1').once('value')); });
  await T('settings/finance & payments: bukan admin tidak boleh baca/tulis', async () => { await deny(db('rider1'), 'settings/finance'); await assertFails(db('rider1').ref('settings/finance/formulaStart').set(0)); });
  await T('promoKit: awam boleh baca; hanya admin tulis', async () => { await assertSucceeds(db().ref('promoKit').once('value')); await assertFails(db('custA').ref('promoKit/p2').set({ caption: 'y' })); await assertSucceeds(db('adm', ADMIN).ref('promoKit/p2').set({ caption: 'y' })); });
  /* Gambar produk: medan gambar hanya ditulis oleh pelayan (selepas imej disahkan Cloudinary); butiran lain kekal milik Vendor */
  await env.withSecurityRulesDisabled(async c => c.database().ref('vmenu/ven1/item001').set({ n: 'Nasi', p: 8, st: -1, on: true, img: ['https://res.cloudinary.com/demo/image/upload/v1/myriderku/products/ven1/p_item001_a.webp'], imageUrls: ['https://res.cloudinary.com/demo/image/upload/v1/myriderku/products/ven1/p_item001_a.webp'], cloudinaryPublicIds: ['myriderku/products/ven1/p_item001_a'], imageCount: 1, productId: 'item001', updatedAt: 1 }));
  await T('vmenu: Vendor boleh kemas kini butiran produk sendiri tanpa menyentuh gambar', async () => { await assertSucceeds(db('ven1').ref('vmenu/ven1/item001').update({ n: 'Nasi Ayam', p: 9, st: 5 })); await assertSucceeds(db('ven1').ref('vmenu/ven1/item002').update({ n: 'Teh', p: 2, st: -1, on: true })); });
  await T('vmenu: Vendor TIDAK boleh tulis URL gambar sendiri (img / imageUrls / cloudinaryPublicIds / imageCount)', async () => {
    await assertFails(db('ven1').ref('vmenu/ven1/item001/img').set(['https://contoh-jahat.test/x.jpg']));
    await assertFails(db('ven1').ref('vmenu/ven1/item001/img/1').set('https://contoh-jahat.test/x.jpg'));
    await assertFails(db('ven1').ref('vmenu/ven1/item002').update({ img: ['data:image/png;base64,AAAA'] }));
    await assertFails(db('ven1').ref('vmenu/ven1/item001/imageUrls/0').set('https://contoh-jahat.test/y.jpg'));
    await assertFails(db('ven1').ref('vmenu/ven1/item001/cloudinaryPublicIds').set(['lain']));
    await assertFails(db('ven1').ref('vmenu/ven1/item001/imageCount').set(3));
  });
  await T('vmenu: Vendor lain tidak boleh ubah produk/gambar kedai ini; awam boleh baca menu', async () => { await assertFails(db('ven2').ref('vmenu/ven1/item001/n').set('X')); await assertFails(db('ven2').ref('vmenu/ven1/item001').remove()); await assertSucceeds(db().ref('vmenu/ven1').once('value')); });
  await T('vmenu: Vendor boleh padam produk sendiri (imej dibersihkan oleh pelayan)', async () => { await assertSucceeds(db('ven1').ref('vmenu/ven1/item002').remove()); await assertSucceeds(db('ven1').ref('vmenu/ven1/item001').remove()); });
  await T('Maklumat Bank: bankAccounts / bankAudit / bankRL tertutup kepada semua klien (pemilik pun mesti melalui backend)', async () => { for (const u of ['rider1', 'ven1', 'custA']) for (const p of ['bankAccounts/' + u, 'bankAudit/' + u, 'bankRL/' + u]) { await deny(db(u), p); await assertFails(db(u).ref(p).set({ accountNo: '1' })); } await deny(db('custA'), 'bankAccounts'); });
  await T('Bayar Dahulu: payQueue / paymentProofs / paymentRefs / paymentAudit / payRL tertutup kepada semua klien', async () => { for (const u of ['rider1', 'ven1', 'custA']) for (const p of ['payQueue', 'paymentProofs/o1', 'paymentRefs/MBB1', 'paymentAudit', 'payRL/' + u]) { await deny(db(u), p); await assertFails(db(u).ref(p).set({ x: 1 })); } });
  await T('imgPending / imgRL / imgUsage / imgTrash: tertutup kepada klien (termasuk Vendor)', async () => { for (const p of ['imgPending/ven1', 'imgRL/ven1', 'imgUsage/cache', 'imgTrash/ven1']) { await deny(db('ven1'), p); await assertFails(db('ven1').ref(p + '/x').set(1)); } });
  await env.cleanup();
  let pass = 0; for (const r of results) { if (r[0] === 'PASS') pass++; console.log(r.join(' | ')); }
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS (Rules: ${path.basename(RULES)})`);
  process.exit(pass === results.length ? 0 : 1);
})();
