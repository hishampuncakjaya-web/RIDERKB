/* Ujian regresi bagi 15 fungsi backend SEDIA ADA (Firebase Cloud Functions v2, Node 20).
   Dijalankan pada Firebase Emulator SAHAJA (projek demo-myriderku) — tiada sambungan ke produksi.
   Kod backend TIDAK diubah: fail sumber dimuatkan apa adanya dan setiap callable dipanggil melalui .run().

   Jalankan:
     firebase emulators:exec --only database,auth --project demo-myriderku \
       "BACKEND=/path/ke/index.js node functions-candidates/tests/backend-regression.test.js"
   BACKEND lalai = index.js di root repo. Untuk versi staging:
     git show origin/staging-v89-1:functions/index.js > /tmp/x/functions-index.js && BACKEND=/tmp/x/functions-index.js ...

   WhatsApp Cloud API TIDAK dihubungi: global.fetch digantikan dengan stub yang merekod OTP. */
const path = require('path');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'ujian-sahaja', WA_PHONE_NUMBER_ID: '000', WA_VERIFY_TOKEN: 'ujian', WA_OTP_PEPPER: 'pepper-ujian' });

let lastOtp = null, fetchCalls = 0, fetchFail = false;
global.fetch = async (url, opt) => {
  fetchCalls++;
  if (!/^https:\/\/graph\.facebook\.com\//.test(url)) throw new Error('fetch tidak dijangka: ' + url);
  const body = JSON.parse(opt.body); lastOtp = body.template.components[0].parameters[0].text;
  return fetchFail ? { ok: false, status: 400, json: async () => ({ error: 'x' }) } : { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.UJIAN' }] }) };
};

const BACKEND = process.env.BACKEND || path.join(__dirname, '..', '..', 'index.js');
const fn = require(BACKEND);
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();

const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && e.message || e).split('\n')[0]]); } };
const ok = (c, m) => { if (!c) throw new Error(m || 'jangkaan gagal'); };
const ADMIN_TOK = { email: 'mnhzuan@gmail.com', email_verified: true };
const run = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : undefined, data: data || {}, rawRequest: {} });
const rejects = async (p, code) => {
  try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ralat ${e.code} (dijangka ${code}): ${e.message}`); return e; }
  throw new Error('sepatutnya ditolak' + (code ? ' (' + code + ')' : ''));
};
const get = async p => (await db.ref(p).once('value')).val();
const now = Date.now();

async function seed() {
  await db.ref().set({
    publicConfig: { walletMinCash: 10 },
    riders: {
      riderA1: { approved: true, online: true, wallet: 50, name: 'Ahmad', phone: '0139998888', plate: 'DCX1024' },
      riderB1: { approved: true, online: true, wallet: 5 },
      riderOff: { approved: true, online: false, wallet: 100 },
      riderNew: { approved: false, online: true, wallet: 100 },
      riderSus: { approved: true, suspended: true, online: true, wallet: 100 }
    },
    customers: {
      custAA1: { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Siti Aminah', address: 'Jalan Sultan, Kota Bharu', status: 'active', createdAt: 1 },
      custBB1: { phone: '60198887777', phoneVerified: true, profileComplete: true, name: 'Ali Bakar', address: 'Jalan Hamzah, Kota Bharu', status: 'active', createdAt: 2 },
      custNOV: { name: 'Belum Sah', status: 'active' },
      custBLK: { phone: '60111111111', phoneVerified: true, profileComplete: true, name: 'Disekat', status: 'blocked' }
    },
    customerPhoneIndex: { '60123456789': 'custAA1', '60198887777': 'custBB1', '60111111111': 'custBLK' },
    orders: {
      ordCOD01: { status: 'baru', pay: 'cash', need: 20, price: 7, customerUid: 'custAA1', ref: 'R1', name: 'Siti Aminah', pick: { lat: 6.1, lng: 102.2, addr: 'A' }, drop: { lat: 6.2, lng: 102.3, addr: 'B' } },
      ordONL01: { status: 'baru', pay: 'online', need: 0, price: 9, customerUid: 'custAA1', ref: 'R2' },
      ordDONE1: { status: 'selesai', customerUid: 'custAA1', riderUid: 'riderA1', ref: 'R3', name: 'Siti Aminah' },
      ordOTHR1: { status: 'diterima', customerUid: 'custBB1', riderUid: 'riderB1', ref: 'R4', notes: 'rahsia' },
      vord0001: { status: 'baru', customerUid: 'custAA1', vendorUid: 'venAA1', ref: 'V1' }
    },
    orderContacts: { ordCOD01: { customerUid: 'custAA1', phone: '60123456789' } },
    vorders: { venAA1: { vord0001: { status: 'baru', customerUid: 'custAA1' } } }
  });
}

(async () => {
  await seed();

  /* ---- acceptOrder ---- */
  await T('acceptOrder: tanpa log masuk ditolak', () => rejects(run('acceptOrder', null, { orderId: 'ordONL01' }), 'unauthenticated'));
  await T('acceptOrder: ID tidak sah ditolak', () => rejects(run('acceptOrder', 'riderA1', { orderId: '../x' }), 'invalid-argument'));
  await T('acceptOrder: Rider belum diluluskan ditolak', () => rejects(run('acceptOrder', 'riderNew', { orderId: 'ordONL01' }), 'failed-precondition'));
  await T('acceptOrder: Rider digantung ditolak', () => rejects(run('acceptOrder', 'riderSus', { orderId: 'ordONL01' }), 'failed-precondition'));
  await T('acceptOrder: Rider offline ditolak', () => rejects(run('acceptOrder', 'riderOff', { orderId: 'ordONL01' }), 'failed-precondition'));
  await T('acceptOrder: baki Wallet tidak cukup untuk COD ditolak', () => rejects(run('acceptOrder', 'riderB1', { orderId: 'ordCOD01' }), 'failed-precondition'));
  await T('acceptOrder: COD berjaya & Wallet ditempah (reserve)', async () => {
    const r = await run('acceptOrder', 'riderA1', { orderId: 'ordCOD01' }); ok(r.ok && r.status === 'diterima');
    const o = await get('orders/ordCOD01'), rd = await get('riders/riderA1');
    ok(o.riderUid === 'riderA1' && o.status === 'diterima' && o.walletReservedAmount === 20, 'pesanan'); ok(rd.walletReserved === 20 && rd.wallet === 50, 'wallet tidak ditolak, hanya ditempah');
    ok(o.price === 7, 'harga tidak berubah');
  });
  await T('acceptOrder: pesanan sudah diambil tidak boleh diambil Rider lain', () => rejects(run('acceptOrder', 'riderB1', { orderId: 'ordCOD01' }), 'failed-precondition'));

  /* ---- releaseCodReservation ---- */
  await T('releaseCodReservation: pengguna lain ditolak', () => rejects(run('releaseCodReservation', 'riderB1', { orderId: 'ordCOD01' }), 'failed-precondition'));
  await T('releaseCodReservation: Rider pemilik lepaskan tempahan', async () => {
    const r = await run('releaseCodReservation', 'riderA1', { orderId: 'ordCOD01' }); ok(r.released === true);
    ok((await get('riders/riderA1/walletReserved')) === 0, 'reserved 0'); ok((await get('riders/riderA1/wallet')) === 50, 'baki kekal');
  });
  await T('releaseCodReservation: idempotent (kali kedua tiada lepasan)', async () => { const r = await run('releaseCodReservation', 'riderA1', { orderId: 'ordCOD01' }); ok(r.ok && r.released === false); ok((await get('riders/riderA1/walletReserved')) === 0); });

  /* ---- riderMarkArrival / riderUpdateOrderStatus ---- */
  await seed();
  await run('acceptOrder', 'riderA1', { orderId: 'ordCOD01' });
  await T('riderMarkArrival: jenis tidak sah ditolak', () => rejects(run('riderMarkArrival', 'riderA1', { orderId: 'ordCOD01', kind: 'x' }), 'invalid-argument'));
  await T('riderMarkArrival: Rider lain ditolak', () => rejects(run('riderMarkArrival', 'riderB1', { orderId: 'ordCOD01', kind: 'pickup' }), 'failed-precondition'));
  await T('riderMarkArrival: tiba di lokasi ambil direkod sekali sahaja', async () => {
    await run('riderMarkArrival', 'riderA1', { orderId: 'ordCOD01', kind: 'pickup' }); const a = await get('orders/ordCOD01/arrivedAt'); ok(a > 0);
    await rejects(run('riderMarkArrival', 'riderA1', { orderId: 'ordCOD01', kind: 'pickup' }), 'failed-precondition');
  });
  await T('riderUpdateOrderStatus: tindakan tidak sah ditolak', () => rejects(run('riderUpdateOrderStatus', 'riderA1', { orderId: 'ordCOD01', action: 'selesai' }), 'invalid-argument'));
  await T('riderUpdateOrderStatus: Rider lain ditolak', () => rejects(run('riderUpdateOrderStatus', 'riderB1', { orderId: 'ordCOD01', action: 'pickup' }), 'failed-precondition'));
  await T('riderUpdateOrderStatus: tidak boleh lompat terus ke selesai', () => rejects(run('riderUpdateOrderStatus', 'riderA1', { orderId: 'ordCOD01', action: 'complete' }), 'failed-precondition'));
  await T('riderUpdateOrderStatus: pickup → diambil', async () => { await run('riderUpdateOrderStatus', 'riderA1', { orderId: 'ordCOD01', action: 'pickup' }); ok((await get('orders/ordCOD01/status')) === 'diambil'); });
  await T('riderUpdateOrderStatus: complete → selesai, lepas tempahan COD, padam riderLoc', async () => {
    await db.ref('orders/ordCOD01/riderLoc').set({ lat: 6.1, lng: 102.2, t: now });
    await run('riderUpdateOrderStatus', 'riderA1', { orderId: 'ordCOD01', action: 'complete', doneGps: true, doneDist: 40 });
    const o = await get('orders/ordCOD01'); ok(o.status === 'selesai' && o.walletReservationReleased === true && !o.riderLoc && o.doneGps === true);
    ok((await get('riders/riderA1/walletReserved')) === 0, 'reserved dilepaskan');
  });

  /* ---- updateVendorOrderStatus ---- */
  await T('updateVendorOrderStatus: tindakan tidak sah ditolak', () => rejects(run('updateVendorOrderStatus', 'venAA1', { orderId: 'vord0001', action: 'bayar' }), 'invalid-argument'));
  await T('updateVendorOrderStatus: Vendor lain ditolak', () => rejects(run('updateVendorOrderStatus', 'venBB1', { orderId: 'vord0001', action: 'accept' }), 'failed-precondition'));
  await T('updateVendorOrderStatus: accept menyelaraskan orders & vorders', async () => {
    await run('updateVendorOrderStatus', 'venAA1', { orderId: 'vord0001', action: 'accept', prepMinutes: 15 });
    // V93 (perubahan disengajakan): status kedai TIDAK lagi menimpa orders/{id}.status (itu status aliran Rider);
    // ia dicerminkan sebagai orders/{id}.vendorStatus. V89–V92: orders.status & prep turut ditimpa.
    const v93 = /functions\/index\.js$/.test(process.env.BACKEND || '');
    ok((await get('vorders/venAA1/vord0001/status')) === 'diterima' && (await get('vorders/venAA1/vord0001/prep')) === 15 &&
      (v93 ? (await get('orders/vord0001/vendorStatus')) === 'diterima' : ((await get('orders/vord0001/status')) === 'diterima' && (await get('orders/vord0001/prep')) === 15)));
  });
  await T('updateVendorOrderStatus: peralihan salah ditolak (complete sebelum ready)', () => rejects(run('updateVendorOrderStatus', 'venAA1', { orderId: 'vord0001', action: 'complete' }), 'failed-precondition'));

  /* ---- adminAdjustRiderWallet ---- */
  await seed();
  await T('adminAdjustRiderWallet: bukan Admin ditolak', () => rejects(run('adminAdjustRiderWallet', 'riderA1', { riderUid: 'riderA1', amount: 100 }), 'permission-denied'));
  await T('adminAdjustRiderWallet: e-mel Admin belum disahkan ditolak', () => rejects(run('adminAdjustRiderWallet', 'adm', { riderUid: 'riderA1', amount: 100 }, { email: 'mnhzuan@gmail.com', email_verified: false }), 'permission-denied'));
  await T('adminAdjustRiderWallet: jumlah 0 / terlalu besar ditolak', async () => { await rejects(run('adminAdjustRiderWallet', 'adm', { riderUid: 'riderA1', amount: 0 }, ADMIN_TOK), 'invalid-argument'); await rejects(run('adminAdjustRiderWallet', 'adm', { riderUid: 'riderA1', amount: 20000 }, ADMIN_TOK), 'invalid-argument'); });
  await T('adminAdjustRiderWallet: tambah RM10 & dilog dalam walletLog', async () => {
    const r = await run('adminAdjustRiderWallet', 'adm', { riderUid: 'riderA1', amount: 10, note: 'ujian' }, ADMIN_TOK); ok(r.balance === 60);
    const log = Object.values(await get('walletLog/riderA1')); ok(log.length === 1 && log[0].amount === 10 && log[0].balanceAfter === 60 && log[0].by === 'adm');
  });
  await T('adminAdjustRiderWallet: baki tidak boleh kurang daripada COD yang ditempah', async () => {
    await run('acceptOrder', 'riderA1', { orderId: 'ordCOD01' }); // reserve 20, baki 60
    await rejects(run('adminAdjustRiderWallet', 'adm', { riderUid: 'riderA1', amount: -50 }, ADMIN_TOK), 'failed-precondition');
    ok((await get('riders/riderA1/wallet')) === 60);
  });

  /* ---- customerConfirmReceipt ---- */
  await T('customerConfirmReceipt: nilai tidak sah ditolak', () => rejects(run('customerConfirmReceipt', 'custAA1', { orderId: 'ordDONE1', value: 'x' }), 'invalid-argument'));
  await T('customerConfirmReceipt: pesanan belum selesai ditolak', () => rejects(run('customerConfirmReceipt', 'custAA1', { orderId: 'ordONL01', value: 'ok' }), 'failed-precondition'));
  await T('customerConfirmReceipt: Customer lain ditolak', () => rejects(run('customerConfirmReceipt', 'custBB1', { orderId: 'ordDONE1', value: 'ok' }), 'permission-denied'));
  await T('customerConfirmReceipt: Customer disekat ditolak', () => rejects(run('customerConfirmReceipt', 'custBLK', { orderId: 'ordDONE1', value: 'ok' }), 'permission-denied'));
  await T('customerConfirmReceipt: laporan "belum terima" mencipta reports/', async () => {
    await run('customerConfirmReceipt', 'custAA1', { orderId: 'ordDONE1', value: 'issue', message: 'Barang tidak sampai' });
    const c = await get('orders/ordDONE1/conf'), rp = await get('reports/receipt_ordDONE1'); ok(c.v === 'issue' && rp && rp.customerUid === 'custAA1');
  });
  await T('customerConfirmReceipt: tidak boleh dihantar dua kali', () => rejects(run('customerConfirmReceipt', 'custAA1', { orderId: 'ordDONE1', value: 'ok' }), 'already-exists'));

  /* ---- getCustomerSession / saveCustomerProfile ---- */
  await T('getCustomerSession: pulangkan sesi tanpa data sensitif', async () => { const s = await run('getCustomerSession', 'custAA1'); ok(s.verified === true && s.phone === '60123456789' && !('pin' in s)); });
  await T('getCustomerSession: Customer disekat ditolak', () => rejects(run('getCustomerSession', 'custBLK'), 'permission-denied'));
  await T('saveCustomerProfile: telefon belum disahkan ditolak', () => rejects(run('saveCustomerProfile', 'custNOV', { name: 'Nama Penuh', address: 'Jalan Panjang 123' }), 'failed-precondition'));
  await T('saveCustomerProfile: nama/alamat terlalu pendek ditolak', () => rejects(run('saveCustomerProfile', 'custAA1', { name: 'A', address: 'x' }), 'invalid-argument'));
  await T('saveCustomerProfile: berjaya & tidak boleh ubah status/phone', async () => { await run('saveCustomerProfile', 'custAA1', { name: 'Siti Aminah Binti Ali', address: 'Jalan Sultan Yahya Petra', status: 'active', phone: '60000000000' }); const p = await get('customers/custAA1'); ok(p.name === 'Siti Aminah Binti Ali' && p.phone === '60123456789'); });

  /* ---- adminListCustomers / adminSetCustomerBlocked ---- */
  await T('adminListCustomers: bukan Admin ditolak', () => rejects(run('adminListCustomers', 'custAA1'), 'permission-denied'));
  await T('adminListCustomers: Admin dapat senarai', async () => { const l = await run('adminListCustomers', 'adm', {}, ADMIN_TOK); ok(Array.isArray(l) && l.length === 4); });
  await T('adminSetCustomerBlocked: bukan Admin ditolak', () => rejects(run('adminSetCustomerBlocked', 'custAA1', { uid: 'custBB1', blocked: true }), 'permission-denied'));
  await T('adminSetCustomerBlocked: sekat & nyahsekat', async () => {
    await run('adminSetCustomerBlocked', 'adm', { uid: 'custBB1', blocked: true, reason: 'ujian' }, ADMIN_TOK); ok((await get('customers/custBB1/status')) === 'blocked');
    await run('adminSetCustomerBlocked', 'adm', { uid: 'custBB1', blocked: false }, ADMIN_TOK); ok((await get('customers/custBB1/status')) === 'active');
  });

  /* ---- createCustomerOrder ---- */
  await seed();
  const ord = (o) => Object.assign({ ref: 'RKB-T', service: 'Bungkusan / Pos', vehicle: 'Motor', km: 8, pay: 'online', rain: false, pick: { lat: 6.12, lng: 102.23, addr: 'Pasar Siti Khadijah' }, drop: { lat: 6.13, lng: 102.25, addr: 'Jalan Hamzah' } }, o);
  await T('createCustomerOrder: telefon belum disahkan ditolak', () => rejects(run('createCustomerOrder', 'custNOV', { orderId: 'newOrd001', order: ord(), contact: { phone: '0123456789' } }), 'failed-precondition'));
  await T('createCustomerOrder: telefon berbeza daripada akaun ditolak', () => rejects(run('createCustomerOrder', 'custAA1', { orderId: 'newOrd001', order: ord(), contact: { phone: '0199999999' } }), 'failed-precondition'));
  await T('createCustomerOrder: km / kenderaan / bayaran tidak sah ditolak', async () => {
    await rejects(run('createCustomerOrder', 'custAA1', { orderId: 'newOrd001', order: ord({ km: -1 }), contact: { phone: '0123456789' } }), 'invalid-argument');
    await rejects(run('createCustomerOrder', 'custAA1', { orderId: 'newOrd001', order: ord({ vehicle: 'Lori' }), contact: { phone: '0123456789' } }), 'invalid-argument');
    await rejects(run('createCustomerOrder', 'custAA1', { orderId: 'newOrd001', order: ord({ pay: 'fpx' }), contact: { phone: '0123456789' } }), 'invalid-argument');
  });
  await T('createCustomerOrder: harga dikira pelayan (klien tidak boleh tetapkan harga/riderPay/status)', async () => {
    const r = await run('createCustomerOrder', 'custAA1', { orderId: 'newOrd001', order: ord({ km: 8, vehicle: 'Kereta', rain: true, price: 0.01, riderPay: 999, status: 'selesai' }), contact: { phone: '0123456789' } });
    const o = await get('orders/newOrd001');
    ok(r.price === 20 && o.price === 20, 'harga = 5 + (8-5) + 10 + 2'); ok(o.status === 'baru' && o.customerUid === 'custAA1', 'status/pemilik');
    ok(o.riderPay === 16, 'riderPay semasa backend = 80% (rekod fakta, bukan kelulusan)'); ok(o.rainFee === 2);
    ok((await get('orderContacts/newOrd001/phone')) === '60123456789');
  });
  await T('createCustomerOrder: had kadar 30 saat', () => rejects(run('createCustomerOrder', 'custAA1', { orderId: 'newOrd002', order: ord(), contact: { phone: '0123456789' } }), 'resource-exhausted'));
  await T('createCustomerOrder: TIDAK boleh menimpa pesanan Customer lain dengan ID sama', async () => {
    const before = await get('orders/ordOTHR1');
    try { await run('createCustomerOrder', 'custAA1', { orderId: 'ordOTHR1', order: ord(), contact: { phone: '0123456789' } }); } catch (_) {}
    await db.ref('ratelimit').remove();
    try { await run('createCustomerOrder', 'custAA1', { orderId: 'ordOTHR1', order: ord(), contact: { phone: '0123456789' } }); } catch (_) {}
    const after = await get('orders/ordOTHR1'); ok(after.customerUid === before.customerUid && after.riderUid === before.riderUid, 'pesanan Customer B ditimpa oleh Customer A');
  });
  await T('createCustomerOrder: Customer disekat ditolak', () => rejects(run('createCustomerOrder', 'custBLK', { orderId: 'newOrd003', order: ord(), contact: { phone: '0111111111' } }), 'permission-denied'));

  /* ---- listRiderOrders ---- */
  await seed();
  await T('listRiderOrders: Rider belum diluluskan ditolak', () => rejects(run('listRiderOrders', 'riderNew'), 'permission-denied'));
  await T('listRiderOrders: hanya pesanan tersedia + milik sendiri; tiada data peribadi Customer', async () => {
    const r = await run('listRiderOrders', 'riderA1'); const ids = Object.keys(r.orders);
    ok(ids.includes('ordCOD01') && ids.includes('ordDONE1') && !ids.includes('ordOTHR1'), 'penapisan: ' + ids.join(','));
    const s = JSON.stringify(r.orders); ok(!/Siti Aminah|60123456789|customerUid/.test(s), 'data peribadi bocor');
  });

  /* ---- WhatsApp OTP (stub, tiada panggilan sebenar ke Meta) ---- */
  await seed();
  await T('startWhatsAppOtp: nombor tidak sah ditolak', () => rejects(run('startWhatsAppOtp', 'tmpUid01', { phone: '12345' }), 'invalid-argument'));
  await T('startWhatsAppOtp: nombor disekat ditolak', () => rejects(run('startWhatsAppOtp', 'tmpUid01', { phone: '0111111111' }), 'permission-denied'));
  await T('startWhatsAppOtp: hantar OTP; digest disimpan, OTP tidak disimpan teks biasa', async () => {
    const r = await run('startWhatsAppOtp', 'tmpUid01', { phone: '0177777777' }); ok(r.ok && lastOtp && /^\d{6}$/.test(lastOtp));
    const v = await get('privatePhoneOtp/tmpUid01'); ok(v.digest && v.digest.length === 64 && !JSON.stringify(v).includes(lastOtp), 'OTP teks biasa');
  });
  await T('startWhatsAppOtp: had 60 saat per nombor', () => rejects(run('startWhatsAppOtp', 'tmpUid02', { phone: '0177777777' }), 'resource-exhausted'));
  await T('verifyWhatsAppOtp: kod salah menambah kiraan cubaan', async () => { const wrong = lastOtp === '000000' ? '111111' : '000000'; await rejects(run('verifyWhatsAppOtp', 'tmpUid01', { phone: '0177777777', otp: wrong }), 'failed-precondition'); ok((await get('privatePhoneOtp/tmpUid01/attempts')) === 1); });
  await T('verifyWhatsAppOtp: kod betul mengesahkan telefon & indeks unik', async () => {
    let r; try { r = await run('verifyWhatsAppOtp', 'tmpUid01', { phone: '0177777777', otp: lastOtp }); } catch (e) { if (!/custom token|credential|sign/i.test(e.message)) throw e; }
    const p = await get('customers/tmpUid01'); ok(p && p.phoneVerified === true && p.phone === '60177777777', 'profil');
    ok((await get('customerPhoneIndex/60177777777')) === 'tmpUid01', 'indeks'); if (r) ok(r.verified === true && r.uid === 'tmpUid01');
  });
  await T('verifyWhatsAppOtp: kod tidak boleh diguna semula', () => rejects(run('verifyWhatsAppOtp', 'tmpUid01', { phone: '0177777777', otp: lastOtp }), 'failed-precondition'));
  await T('verifyWhatsAppOtp: dikunci selepas 5 cubaan salah', async () => {
    await db.ref('privatePhoneOtp/tmpUid03').set({ phone: '60155555555', digest: 'f'.repeat(64), expiresAt: Date.now() + 60000, attempts: 5, verified: false });
    await rejects(run('verifyWhatsAppOtp', 'tmpUid03', { phone: '0155555555', otp: '123456' }), 'failed-precondition');
  });

  /* ---- Callable Customer calon (hanya jika backend mengeksportnya) ---- */
  if (fn.listCustomerOrders && fn.customerCancelOrder) {
    await seed();
    await T('listCustomerOrders: hanya pesanan sendiri', async () => { const r = await run('listCustomerOrders', 'custAA1', { limit: 50 }); const ids = r.orders.map(o => o.id); ok(ids.includes('ordONL01') && !ids.includes('ordOTHR1'), ids.join(',')); });
    await T('customerCancelOrder: pemilik batal pesanan baru', async () => { await run('customerCancelOrder', 'custAA1', { orderId: 'ordONL01' }); ok((await get('orders/ordONL01/status')) === 'batal'); });
    await T('customerCancelOrder: Customer lain ditolak', () => rejects(run('customerCancelOrder', 'custBB1', { orderId: 'ordCOD01' })));
    await T('customerCancelOrder: pesanan sudah ada Rider ditolak', () => rejects(run('customerCancelOrder', 'custBB1', { orderId: 'ordOTHR1' })));
  } else results.push(['SKIP', 'listCustomerOrders/customerCancelOrder tiada dalam backend ini']);

  const pass = results.filter(r => r[0] === 'PASS').length, total = results.filter(r => r[0] !== 'SKIP').length;
  results.forEach(r => console.log(r.join(' | ')));
  console.log(`\nJUMLAH: ${pass}/${total} PASS (Backend: ${path.relative(process.cwd(), BACKEND) || BACKEND}) · panggilan WhatsApp stub: ${fetchCalls}`);
  process.exit(pass === total ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
