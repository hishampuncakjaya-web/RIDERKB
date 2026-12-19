/* Ujian Firebase RTDB Rules (calon V92) — dijalankan pada Firebase Emulator SAHAJA.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node rules-candidates/tests/rules.test.js"
   Projek "demo-*" memastikan tiada sambungan ke projek produksi. */
const fs = require('fs'), path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const RULES = process.env.RULES || path.join(__dirname, '..', 'database.rules.V92_CANDIDATE.json');
const results = [];
const T = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && e.message || e).split('\n')[0]]); } };

(async () => {
  const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
  const env = await initializeTestEnvironment({ projectId: 'demo-myriderku', database: { host, port: +port, rules: fs.readFileSync(RULES, 'utf8') } });
  const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
  const db = (uid, tok) => uid ? env.authenticatedContext(uid, tok || {}).database() : env.unauthenticatedContext().database();
  const now = Date.now();
  const seed = async () => {
    await env.clearDatabase();
    await env.withSecurityRulesDisabled(async c => {
      await c.database().ref().set({
        orders: {
          o1: { status: 'diterima', customerUid: 'custA', riderUid: 'rider1', price: 7.4, riderPay: 5.92, pick: { lat: 6.1, lng: 102.2, addr: 'A' } },
          o2: { status: 'selesai', customerUid: 'custA', riderUid: 'rider1', price: 5 },
          o3: { status: 'baru', customerUid: 'custB', price: 5 },
          o4: { status: 'selesai', customerUid: 'custA', riderUid: 'rider1', price: 5, rating: { stars: 4, t: now } }
        },
        orderContacts: { o1: { customerUid: 'custA', phone: '60123456789' }, o3: { customerUid: 'custB', phone: '60199999999' } },
        customers: { custA: { name: 'A', phone: '60123456789', status: 'active' }, custB: { name: 'B' } },
        riders: { rider1: { approved: true, online: false, wallet: 50 }, rider2: { approved: true } },
        vendors: { ven1: { approved: true, wallet: 0 } },
        vshops: { ven1: { name: 'Kedai', open: false, approved: true } },
        vmenu: { ven1: { m1: { n: 'Nasi', p: 5, st: 3 } } },
        vorders: { ven1: { vo1: { customerUid: 'custA', total: 10, status: 'baru' }, vo2: { customerUid: 'custB', total: 9 } } },
        publicConfig: { walletMinCash: 0 },
        settings: { platformShare: 20 },
        walletLog: { rider1: { x: { amt: 1 } } },
        privatePhoneOtp: { custA: { hash: 'x' } }, payments: { pay_o3_abc: { orderId: 'o3', customerUid: 'custB', amountSen: 500, status: 'pending' } }, customerPhoneIndex: { '60123456789': 'custA' }, ratelimit: { '60123456789': now }
      });
    });
  };
  await seed();

  // --- Tiada log masuk ---
  await T('Tanpa log masuk: tidak boleh baca root', () => assertFails(db().ref().once('value')));
  await T('Tanpa log masuk: tidak boleh baca orders/o1 (K4)', () => assertFails(db().ref('orders/o1').once('value')));
  await T('Tanpa log masuk: boleh baca vshops & vmenu & publicConfig', async () => { await assertSucceeds(db().ref('vshops').once('value')); await assertSucceeds(db().ref('vmenu/ven1').once('value')); await assertSucceeds(db().ref('publicConfig').once('value')); });

  // --- Customer ---
  await T('Customer A baca pesanan sendiri', () => assertSucceeds(db('custA').ref('orders/o1').once('value')));
  await T('Customer B TIDAK boleh baca pesanan Customer A (K4)', () => assertFails(db('custB').ref('orders/o1').once('value')));
  await T('Customer TIDAK boleh senarai semua orders', () => assertFails(db('custA').ref('orders').once('value')));
  await T('Customer TIDAK boleh cipta pesanan terus (mesti melalui callable)', () => assertFails(db('custA').ref('orders/new1').set({ status: 'baru', customerUid: 'custA', price: 0.01 })));
  await T('Customer TIDAK boleh ubah harga', () => assertFails(db('custA').ref('orders/o1/price').set(0)));
  await T('Customer TIDAK boleh ubah riderPay', () => assertFails(db('custA').ref('orders/o1/riderPay').set(100)));
  await T('Customer TIDAK boleh ubah status', () => assertFails(db('custA').ref('orders/o3').update({ status: 'batal' })));
  await T('Customer TIDAK boleh baca orderContacts', () => assertFails(db('custA').ref('orderContacts/o1').once('value')));
  await T('Customer baca profil sendiri', () => assertSucceeds(db('custA').ref('customers/custA').once('value')));
  await T('Customer TIDAK boleh baca profil orang lain', () => assertFails(db('custB').ref('customers/custA').once('value')));
  await T('Customer TIDAK boleh tulis profil terus (status/blocked)', () => assertFails(db('custA').ref('customers/custA/status').set('active')));
  await T('Customer TIDAK boleh baca nod OTP / indeks telefon / ratelimit', async () => { await assertFails(db('custA').ref('privatePhoneOtp/custA').once('value')); await assertFails(db('custA').ref('customerPhoneIndex').once('value')); await assertFails(db('custA').ref('ratelimit').once('value')); });
  await T('Customer TIDAK boleh baca settings / walletLog', async () => { await assertFails(db('custA').ref('settings').once('value')); await assertFails(db('custA').ref('walletLog/rider1').once('value')); });
  await T('Customer baca vorders miliknya', () => assertSucceeds(db('custA').ref('vorders/ven1/vo1').once('value')));
  await T('Customer TIDAK boleh baca vorders orang lain', () => assertFails(db('custA').ref('vorders/ven1/vo2').once('value')));

  // --- Penilaian (rating) ---
  await T('Rating: Customer nilai pesanan sendiri yang selesai', () => assertSucceeds(db('custA').ref('orders/o2/rating').set({ stars: 5, t: now, c: 'Bagus' })));
  await seed();
  await T('Rating: tidak boleh tulis semula rating sedia ada', () => assertFails(db('custA').ref('orders/o4/rating').set({ stars: 1, t: now })));
  await T('Rating: tidak boleh nilai pesanan belum selesai', () => assertFails(db('custA').ref('orders/o1/rating').set({ stars: 5, t: now })));
  await T('Rating: tidak boleh nilai pesanan orang lain', () => assertFails(db('custB').ref('orders/o2/rating').set({ stars: 5, t: now })));
  await T('Rating: bintang 6 ditolak', () => assertFails(db('custA').ref('orders/o2/rating').set({ stars: 6, t: now })));
  await T('Rating: bintang 0 / pecahan ditolak', async () => { await assertFails(db('custA').ref('orders/o2/rating').set({ stars: 0, t: now })); await assertFails(db('custA').ref('orders/o2/rating').set({ stars: 3.5, t: now })); });
  await T('Rating: medan tambahan ditolak', () => assertFails(db('custA').ref('orders/o2/rating').set({ stars: 5, t: now, tip: 100 })));
  await T('Rating: ulasan > 140 aksara ditolak', () => assertFails(db('custA').ref('orders/o2/rating').set({ stars: 5, t: now, c: 'x'.repeat(141) })));

  // --- Rider ---
  await T('Rider ditugaskan baca pesanan & orderContacts', async () => { await assertSucceeds(db('rider1').ref('orders/o1').once('value')); await assertSucceeds(db('rider1').ref('orderContacts/o1').once('value')); });
  await T('Rider lain TIDAK boleh baca pesanan/orderContacts', async () => { await assertFails(db('rider2').ref('orders/o1').once('value')); await assertFails(db('rider2').ref('orderContacts/o1').once('value')); });
  await T('Rider ditugaskan tulis riderLoc sah', () => assertSucceeds(db('rider1').ref('orders/o1/riderLoc').set({ lat: 6.12, lng: 102.23, t: now, spd: 30 })));
  await T('riderLoc: latitud tidak sah ditolak', () => assertFails(db('rider1').ref('orders/o1/riderLoc').set({ lat: 200, lng: 102.23, t: now })));
  await T('riderLoc: masa jauh di hadapan ditolak', () => assertFails(db('rider1').ref('orders/o1/riderLoc').set({ lat: 6.1, lng: 102.2, t: now + 3600000 })));
  await T('riderLoc: medan tambahan ditolak', () => assertFails(db('rider1').ref('orders/o1/riderLoc').set({ lat: 6.1, lng: 102.2, t: now, status: 'selesai' })));
  await T('riderLoc: Rider lain ditolak', () => assertFails(db('rider2').ref('orders/o1/riderLoc').set({ lat: 6.1, lng: 102.2, t: now })));
  await T('riderLoc: ditolak selepas pesanan selesai', () => assertFails(db('rider1').ref('orders/o2/riderLoc').set({ lat: 6.1, lng: 102.2, t: now })));
  await T('riderLoc: Customer ditolak (tiada lokasi palsu)', () => assertFails(db('custA').ref('orders/o1/riderLoc').set({ lat: 6.1, lng: 102.2, t: now })));
  await T('Rider TIDAK boleh ubah status/riderPay terus', async () => { await assertFails(db('rider1').ref('orders/o1/status').set('selesai')); await assertFails(db('rider1').ref('orders/o1/riderPay').set(99)); });
  await T('Rider tetapkan online sendiri', () => assertSucceeds(db('rider1').ref('riders/rider1/online').set(true)));
  await T('Rider kemas kini lokasi profil (multi-path seperti rider.html)', () => assertSucceeds(db('rider1').ref().update({ 'riders/rider1/lat': 6.1, 'riders/rider1/lng': 102.2, 'riders/rider1/online': true })));
  await T('Rider TIDAK boleh luluskan diri / ubah wallet', async () => { await assertFails(db('rider2').ref('riders/rider2/approved').set(false)); await assertFails(db('rider1').ref('riders/rider1/wallet').set(9999)); });
  await T('Rider TIDAK boleh tulis profil Rider lain', () => assertFails(db('rider2').ref('riders/rider1/online').set(true)));

  // --- Vendor ---
  await T('Vendor buka/tutup kedai sendiri', () => assertSucceeds(db('ven1').ref('vshops/ven1/open').set(true)));
  await T('Vendor TIDAK boleh luluskan kedai sendiri', () => assertFails(db('ven1').ref('vshops/ven1/approved').set(false)));
  await T('Vendor lain TIDAK boleh ubah kedai', () => assertFails(db('ven2').ref('vshops/ven1/open').set(true)));
  await T('Vendor ubah stok menu sendiri', () => assertSucceeds(db('ven1').ref('vmenu/ven1/m1/st').set(2)));
  await T('Vendor baca vorders sendiri', () => assertSucceeds(db('ven1').ref('vorders/ven1').once('value')));
  await T('Vendor TIDAK boleh tulis vorders terus', () => assertFails(db('ven1').ref('vorders/ven1/vo1/total').set(1)));

  // --- Admin ---
  await T('Admin (e-mel disahkan) baca semua orders', () => assertSucceeds(db('adm', ADMIN).ref('orders').once('value')));
  await T('Admin e-mel BELUM disahkan ditolak', () => assertFails(db('adm', { email: 'mnhzuan@gmail.com', email_verified: false }).ref('orders').once('value')));
  await T('E-mel lain ditolak sebagai admin', () => assertFails(db('x', { email: 'orang@lain.my', email_verified: true }).ref('settings').once('value')));
  await T('Admin tulis publicConfig; bukan admin ditolak', async () => { await assertSucceeds(db('adm', ADMIN).ref('publicConfig/walletMinCash').set(0)); await assertFails(db('custA').ref('publicConfig/walletMinCash').set(5)); });

  // --- Laporan ---
  await T('Laporan: cipta dengan uid sendiri', () => assertSucceeds(db('custA').ref('reports/r1').set({ uid: 'custA', msg: 'x' })));
  await T('Laporan: uid palsu ditolak & baca ditolak', async () => { await assertFails(db('custA').ref('reports/r2').set({ uid: 'custB', msg: 'x' })); await assertFails(db('custA').ref('reports').once('value')); });

  // --- Keselamatan: eskalasi peranan & manipulasi wallet (Fasa 2 sambungan) ---
  await seed();
  const NEWU = 'baru1';
  await T('ESK: tanpa log masuk TIDAK boleh tulis root / padam data', async () => { await assertFails(db().ref().set(null)); await assertFails(db().ref('orders').set(null)); });
  await T('ESK: tanpa log masuk TIDAK boleh tulis wallet Rider', () => assertFails(db().ref('riders/rider1/wallet').set(9999)));
  await T('ESK: pengguna baharu TIDAK boleh jadikan diri admin (admins/uid)', () => assertFails(db(NEWU).ref('admins/' + NEWU).set(true)));
  await T('ESK: pengguna baharu TIDAK boleh daftar diri sebagai Rider diluluskan', () => assertFails(db(NEWU).ref('riders/' + NEWU).set({ approved: true, wallet: 500 })));
  await T('ESK: pengguna baharu TIDAK boleh daftar diri sebagai Vendor diluluskan', () => assertFails(db(NEWU).ref('vendors/' + NEWU).set({ approved: true, wallet: 500 })));
  await T('ESK: pengguna baharu TIDAK boleh luluskan kedai sendiri', () => assertFails(db(NEWU).ref('vshops/' + NEWU).set({ name: 'Palsu', approved: true })));
  await T('ESK: Customer TIDAK boleh tulis settings (platformShare/riderShare)', async () => { await assertFails(db('custA').ref('settings/platformShare').set(0)); await assertFails(db('custA').ref('settings/riderShare').set(100)); });
  await T('ESK: Rider TIDAK boleh tulis settings', () => assertFails(db('rider1').ref('settings/riderShare').set(100)));
  await T('WAL: Customer TIDAK boleh ubah wallet Rider', () => assertFails(db('custA').ref('riders/rider1/wallet').set(0)));
  await T('WAL: Rider TIDAK boleh ubah wallet Rider lain', () => assertFails(db('rider2').ref('riders/rider1/wallet').set(0)));
  await T('WAL: Rider TIDAK boleh tulis/padam walletLog sendiri', async () => { await assertFails(db('rider1').ref('walletLog/rider1/y').set({ amt: 500 })); await assertFails(db('rider1').ref('walletLog/rider1').set(null)); });
  await T('WAL: Rider TIDAK boleh baca walletLog Rider lain', () => assertFails(db('rider2').ref('walletLog/rider1').once('value')));
  await T('WAL: Vendor TIDAK boleh ubah wallet sendiri', () => assertFails(db('ven1').ref('vendors/ven1/wallet').set(9999)));
  await T('WAL: Vendor TIDAK boleh cipta/ubah vpayouts', () => assertFails(db('ven1').ref('vpayouts/ven1/p1').set({ amt: 9999, status: 'paid' })));
  await T('WAL: Customer TIDAK boleh tulis vpayouts / walletLog', async () => { await assertFails(db('custA').ref('vpayouts/ven1/p1').set({ amt: 1 })); await assertFails(db('custA').ref('walletLog/custA/x').set({ amt: 1 })); });
  await T('WAL: Rider TIDAK boleh terima pesanan COD tanpa backend (status terus)', () => assertFails(db('rider2').ref('orders/o3').update({ status: 'diterima', riderUid: 'rider2' })));
  await T('PRIV: Vendor TIDAK boleh baca orderContacts / customers', async () => { await assertFails(db('ven1').ref('orderContacts/o1').once('value')); await assertFails(db('ven1').ref('customers/custA').once('value')); });
  await T('PRIV: Rider TIDAK boleh baca profil Customer', () => assertFails(db('rider1').ref('customers/custA').once('value')));
  await T('PRIV: Customer TIDAK boleh baca profil penuh Rider (wallet)', () => assertFails(db('custA').ref('riders/rider1/wallet').once('value')));

  await T('PAY: Customer baca bayaran sendiri sahaja', async () => { await assertSucceeds(db('custB').ref('payments/pay_o3_abc').once('value')); await assertFails(db('custA').ref('payments/pay_o3_abc').once('value')); await assertFails(db('custB').ref('payments').once('value')); });
  await T('PAY: Customer TIDAK boleh tandakan bayaran "paid"', async () => { await assertFails(db('custB').ref('payments/pay_o3_abc/status').set('paid')); await assertFails(db('custB').ref('orders/o3/paymentStatus').set('paid')); });
  await T('PAY: Rider/Vendor TIDAK boleh baca atau tulis payments', async () => { await assertFails(db('rider1').ref('payments/pay_o3_abc').once('value')); await assertFails(db('ven1').ref('payments/pay_x').set({ status: 'paid' })); });

  await env.cleanup();
  const pass = results.filter(r => r[0] === 'PASS').length;
  results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${results.length} PASS (Rules: ${path.basename(RULES)})`);
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
