/* Ujian integrasi backend V93 — perjalanan penuh pada Firebase Emulator (projek demo-*, TIADA sambungan produksi).
   Kod functions/index.js SEBENAR dimuatkan; setiap callable dipanggil melalui .run(), webhook melalui (req,res).
   Billplz TIDAK dihubungi: global.fetch distub (meniru API v3) kerana akaun/kunci Billplz belum tersedia.
   Jalankan:
     firebase emulators:exec --only database --project demo-myriderku "node functions/tests/v93-journey.test.js" */
'use strict';
const crypto = require('crypto');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true' });

/* ---- stub Billplz ---- */
const BILLS = {}; let billSeq = 0, fetchLog = [];
global.fetch = async (url, opt = {}) => {
  fetchLog.push(url);
  const m = String(url).match(/^https:\/\/www\.billplz-sandbox\.com\/api\/(v3\/bills|v5\/payment_orders)(?:\/([^/?]+))?/);
  if (!m) throw new Error('fetch tidak dijangka: ' + url);
  const ok = (b) => ({ ok: true, status: 200, json: async () => b });
  if (m[1] === 'v3/bills' && opt.method === 'POST') {
    const f = Object.fromEntries(new URLSearchParams(opt.body)); const id = 'bill' + (++billSeq);
    BILLS[id] = { id, collection_id: f.collection_id, paid: false, state: 'due', amount: Number(f.amount), url: 'https://www.billplz-sandbox.com/bills/' + id, reference_1: f.reference_1 };
    return ok(BILLS[id]);
  }
  if (m[1] === 'v3/bills' && m[2] && opt.method === 'DELETE') {   // Billplz: hanya bil 'due' boleh dipadam
    const b = BILLS[m[2]]; if (!b || b.paid) return { ok: false, status: 422, json: async () => ({ error: { message: 'cannot delete' } }) };
    b.state = 'deleted'; return ok({});
  }
  if (m[1] === 'v3/bills' && m[2]) return BILLS[m[2]] ? ok(BILLS[m[2]]) : { ok: false, status: 404, json: async () => ({}) };
  return ok({ id: 'po1', status: 'processing' });
};

const fn = require('../index.js');
const fin = require('../lib/finance');
const pay = require('../payments');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };

const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal (' + code + ')'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const set = (p, v) => db.ref(p).set(v);
const near = { lat: 6.1254, lng: 102.2381 };
const now = Date.now();

async function webhook(fields, key) {
  const f = Object.assign({}, fields); if (key) f.x_signature = crypto.createHmac('sha256', key).update(pay.xSignatureSource(f)).digest('hex');
  let status = 0, body = ''; const res = { status(s) { status = s; return this; }, send(b) { body = b; return this; } };
  await fn.billplzWebhook({ body: f, headers: {} }, res); return { status, body };
}

(async () => {
  await db.ref().set(null);
  /* ---------- data asas ---------- */
  await db.ref().update({
    'publicConfig/walletMinCash': 10,
    'settings/finance': { formulaStart: now - 1000, autoApplyWallet: true },
    'settings/payments': { withdrawMin: 20, withdrawFee: 1 },
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1, Kota Bharu', status: 'active', createdAt: now },
    'customers/C2': { phone: '60123450000', phoneVerified: true, profileComplete: true, name: 'Lain Ujian', address: 'Jalan Ujian 2, Kota Bharu', status: 'active', createdAt: now },
    'customers/M1': { phone: '60120000001', phoneVerified: true, profileComplete: true, name: 'Pembimbing Satu', address: 'Jalan Ujian 3, KB', status: 'active', createdAt: now },
    'customers/M2': { phone: '60120000002', phoneVerified: true, profileComplete: true, name: 'Pembimbing Dua', address: 'Jalan Ujian 4, KB', status: 'active', createdAt: now },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 100, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'riders/R2': { approved: true, online: true, name: 'Rider Dua', phone: '012', plate: 'DAA2', wallet: 100, walletReserved: 0, lat: 6.14, lng: 102.25, t: now },
    'riders/R3': { approved: false, online: true, name: 'Rider Belum Lulus', wallet: 100, lat: 6.1255, lng: 102.2382, t: now },
    'riders/R4': { approved: true, online: true, name: 'Rider Jauh', wallet: 100, walletReserved: 0, lat: 5.40, lng: 103.10, t: now },
    'vendors/V1': { approved: true, name: 'Kedai Ujian', createdAt: now, wallet: 0 },
    'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan Kedai', lat: 6.127, lng: 102.240, open: true },
    'vmenu/V1': { m1: { n: 'Nasi Kerabu', p: 8, on: true }, m2: { n: 'Set Keluarga', p: 25, pp: 22, on: true, st: 5 }, m3: { n: 'Habis', p: 5, st: 0 } },
  });

  /* ---------- 1. Formula ---------- */
  await T('FORMULA tambang: 79/19/2 tepat dalam sen, jumlah seimbang', async () => {
    const s = fin.splitDelivery({ fare: 7.40, rainFee: 2, tip: 3, eligibleMentor: true }).sen;
    expect(s.riderFare === 584 && s.mentor === 14 && s.platform === 142 && s.rider === 584 + 200 + 300, JSON.stringify(s));
    expect(s.rider + s.platform + s.mentor === s.customerTotal, 'tidak seimbang');
  });
  await T('FORMULA tanpa Pembimbing: Rider 79% · MYRIDERKU 21% · Pembimbing 0', async () => {
    const s = fin.splitDelivery({ fare: 10, eligibleMentor: false }).sen;
    expect(s.riderFare === 790 && s.platform === 210 && s.mentor === 0, JSON.stringify(s));
  });
  await T('FORMULA marketplace: Vendor harga penuh; Pembimbing Vendor 10% + Customer 5% daripada bahagian MYRIDERKU (maks 15%)', async () => {
    const s = fin.splitMarketplace({ sub: 30, markup: 3.2, vendorMentor: true, customerMentor: true }).sen;
    expect(s.vendor === 3000 && s.vendorMentor === 32 && s.customerMentor === 16 && s.platform === 272, JSON.stringify(s));
    const n = fin.splitMarketplace({ sub: 30, markup: 3.2 }).sen; expect(n.platform === 320 && n.vendorMentor === 0, 'tanpa Pembimbing');
  });
  await T('FORMULA pengeluaran: caj ditanggung pemohon', async () => { const w = fin.withdrawalNet(50, 1); expect(w.sen.net === 4900 && w.sen.fee === 100, JSON.stringify(w)); });

  /* ---------- 2. Program Pembimbing ---------- */
  let codeM1, codeM2;
  await T('PEMBIMBING: kod & pautan unik dijana; pautan WhatsApp/Telegram/Facebook tersedia', async () => {
    const a = await call('pembimbingMe', 'M1'); const b = await call('pembimbingMe', 'M2'); const again = await call('pembimbingMe', 'M1');
    codeM1 = a.code; codeM2 = b.code;
    expect(/^MR[A-Z0-9]{6}$/.test(a.code) && a.code !== b.code && again.code === a.code, 'kod: ' + a.code + ' ' + b.code);
    expect(!/kota bharu/i.test(decodeURIComponent(a.share.whatsapp)), 'teks kongsi global'); expect(a.share.whatsapp.startsWith('https://wa.me/?text=') && a.share.telegram.includes('t.me') && a.share.facebook.includes('facebook.com') && a.url.includes('?ref=' + a.code), 'pautan');
    expect(await val('refCodes/' + a.code) === 'M1', 'indeks kod');
  });
  await T('PEMBIMBING: atribusi semasa pendaftaran (C1 → M1, V1 → M2) & kekal', async () => {
    const r = await call('pembimbingClaim', 'C1', { code: codeM1.toLowerCase(), deviceId: 'devC1abcdef' });
    expect(r.ok && !r.held, JSON.stringify(r));
    await call('pembimbingClaim', 'V1', { code: codeM2 });
    await fails(call('pembimbingClaim', 'C1', { code: codeM2 }), 'already-exists');
    expect((await val('pembimbing/C1')).mentorUid === 'M1' && (await val('pembimbing/V1')).mentorUid === 'M2', 'mentorUid');
  });
  await T('PEMBIMBING fraud: kod sendiri ditolak & ditanda; kitaran ditolak; kod palsu ditolak', async () => {
    await fails(call('pembimbingClaim', 'M1', { code: codeM1 }), 'failed-precondition', /sendiri/);
    await fails(call('pembimbingClaim', 'M1', { code: (await call('pembimbingMe', 'C1')).code }), 'failed-precondition');
    await fails(call('pembimbingClaim', 'M2', { code: 'MRTIADA99' }), 'not-found');
    await fails(call('pembimbingClaim', 'M2', { code: '<x>' }), 'invalid-argument');
    const flags = Object.values((await val('fraudFlags')) || {}).map((f) => f.type);
    expect(flags.includes('self-referral') && flags.includes('cycle'), 'flags: ' + flags);
  });
  await T('ADMIN: bendera anti-penipuan disertakan identiti pengguna (nama, peranan, telefon); bukan Admin ditolak', async () => {
    await fails(call('adminListRewards', 'M1', {}), 'permission-denied');
    const r = await call('adminListRewards', 'ADM', {}, ADMIN);
    const f = r.fraudFlags.find((x) => x.type === 'self-referral'); const p = r.people && r.people[f.uid];
    expect(p && p.name === 'Pembimbing Satu' && p.roles.includes('customer') && p.phone === '60120000001' && p.code === codeM1, JSON.stringify(p));
  });
  await T('PEMBIMBING fraud: peranti sama dengan Pembimbing → ganjaran ditahan (hold) untuk semakan Pasukan Pengesahan', async () => {
    await set('customers/C3', { phone: '60123333333', phoneVerified: true, profileComplete: true, name: 'C Tiga', address: 'Alamat 3 Kota Bharu', createdAt: now });
    await call('pembimbingDevice', 'M2', { deviceId: 'devSAMA12345' });
    const r = await call('pembimbingClaim', 'C3', { code: codeM2, deviceId: 'devSAMA12345' });
    expect(r.held === true && (await val('pembimbing/C3')).hold, 'tidak ditahan');
  });
  await T('BANYAK AKAUN: telefon sama → bendera multi-account sekali, ganjaran ditahan, model telefon direkod, IP hanya di-hash; Admin nampak akaun berkaitan', async () => {
    await set('customers/C4', { phone: '60124444444', phoneVerified: true, profileComplete: true, name: 'C Empat', address: 'Alamat 4', createdAt: now });
    const dev = (uid, ip) => fn.pembimbingDevice.run({ auth: { uid, token: {} }, data: { deviceId: 'devMULTI0001', ua: 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36' }, rawRequest: { headers: { 'x-forwarded-for': ip + ', 10.0.0.1' } } });
    const a = await dev('M1', '9.9.9.9');
    const b = await dev('C4', '9.9.9.9');
    await dev('C4', '9.9.9.9');   // ulang: tiada bendera kedua
    const fl = Object.values((await val('fraudFlags')) || {}).filter((f) => f.type === 'multi-account' && f.uid === 'C4');
    expect(a.multi === false && b.multi === true && fl.length === 1 && fl[0].others.includes('M1'), JSON.stringify({ a, b, fl }));
    expect((await val('pembimbing/C4/hold')) && (await val('devInfo/devMULTI0001/ua')) === 'Linux; Android 14; SM-A155F', 'hold/ua');
    const raw = JSON.stringify([await val('ipUsers'), await val('acctIp'), await val('devInfo')]);
    expect(!raw.includes('9.9.9.9') && Object.keys((await val('acctIp/C4')) || {}).length === 1, 'IP mentah disimpan / tiada hash');
    const r = await call('adminListRewards', 'ADM', {}, ADMIN);
    const n = r.people.C4 && r.people.C4.net;
    expect(n && n.sameDeviceCount >= 1 && n.sameDevice.some((x) => x.uid === 'M1' && x.name === 'Pembimbing Satu') && n.sameIpCount >= 1 && n.devices[0].ua === 'Linux; Android 14; SM-A155F' && r.people.M1, JSON.stringify(n));
    await fails(fn.pembimbingDevice.run({ auth: { uid: 'C4', token: {} }, data: { deviceId: 'x' }, rawRequest: { headers: {} } }), 'invalid-argument');
  });
  await T('PEMBIMBING: tempoh atribusi 7 hari dikuatkuasa', async () => {
    await set('customers/OLD1', { phone: '60129999999', phoneVerified: true, name: 'Lama', createdAt: now - 9 * 86400000 });
    await fails(call('pembimbingClaim', 'OLD1', { code: codeM1 }), 'failed-precondition', /7 hari/);
  });
  await T('PEMBIMBING: klik pautan dikira sekali sehari bagi setiap IP (IP di-hash) & redirect 302', async () => {
    const hit = async (ip) => { let st = 0, loc = ''; await fn.refClick({ query: { c: codeM1 }, headers: { 'x-forwarded-for': ip }, path: '/' }, { set() { return this; }, redirect(s, l) { st = s; loc = l; } }); return [st, loc]; };
    const [s1, l1] = await hit('1.1.1.1'); await hit('1.1.1.1'); await hit('2.2.2.2');
    expect(s1 === 302 && l1.includes('?ref=' + codeM1), 'redirect');
    expect((await val('pembimbing/M1/stats/clicks')) === 2, 'klik: ' + await val('pembimbing/M1/stats/clicks'));
    expect(!JSON.stringify(await val('refClickGuard')).includes('1.1.1.1'), 'IP mentah disimpan');
  });

  /* ---------- 3. Tempahan penghantaran → auto-dispatch ---------- */
  const O1 = 'ordUJIAN0001';
  const orderData = (id, extra) => ({ orderId: id, contact: { phone: '0123456789', recv: 'Penerima' }, order: Object.assign({ km: 7.4, vehicle: 'Motor', service: 'Bungkusan / Pos', pay: 'cash', itemEst: 0, pick: { ...near, addr: 'Pickup A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Drop B' } }, extra || {}) });
  await T('TEMPAHAN: Customer buat pesanan; harga & riderPay dikira pelayan (79%)', async () => {
    const r = await call('createCustomerOrder', 'C1', orderData(O1));
    const o = await val('orders/' + O1);
    expect(r.price === 7.4 && o.fare === 7.4 && o.riderPay === 5.84 && o.formula === fin.FORMULA_VERSION, JSON.stringify({ r, rp: o.riderPay }));
  });
  await T('AUTO-DISPATCH: Rider terdekat dipilih (R1 dahulu), Rider belum lulus/jauh dikecualikan', async () => {
    await new Promise((r) => setTimeout(r, 300));
    const d = await val('dispatch/' + O1);
    const c = Object.entries(d.candidates).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    expect(c[0] === 'R1' && c.includes('R2') && !c.includes('R3') && !c.includes('R4'), JSON.stringify(d));
    expect((await val('riderOffers/R1/' + O1)), 'tawaran R1');
  });
  await T('AUTO-DISPATCH: Rider bukan calon tidak nampak / tidak boleh terima dalam tempoh eksklusif', async () => {
    const l = await call('listRiderOrders', 'R4'); expect(!l.orders[O1], 'R4 nampak pesanan');
    await fails(call('acceptOrder', 'R4', { orderId: O1 }), 'failed-precondition', /Rider terdekat/);
    const l1 = await call('listRiderOrders', 'R1'); expect(l1.orders[O1] && l1.orders[O1].offered === true, 'R1 tidak nampak tawaran');
    expect(l1.orders[O1].name === '', 'PRIVASI: nama pelanggan dipaparkan sebelum Rider terima');
  });
  await T('AUTO-DISPATCH: Rider menolak → dikeluarkan daripada calon', async () => {
    await call('riderDeclineOrder', 'R1', { orderId: O1 });
    expect((await val('dispatch/' + O1)).declined.R1 === true && !(await val('riderOffers/R1/' + O1)), 'decline');
    const l = await call('listRiderOrders', 'R1'); expect(!l.orders[O1], 'R1 masih nampak selepas tolak (dalam tempoh eksklusif)');
  });
  await T('SERENTAK: dua Rider terima pesanan sama → tepat seorang berjaya', async () => {
    await db.ref('dispatch/' + O1 + '/open').set(true);
    const rs = await Promise.allSettled([call('acceptOrder', 'R2', { orderId: O1 }), call('acceptOrder', 'R4', { orderId: O1 })]);
    expect(rs.filter((x) => x.status === 'fulfilled').length === 1, rs.map((x) => x.status).join());
    { const win = rs[0].status === 'fulfilled' ? 'R2' : 'R4', nm = await val('orders/' + O1 + '/name'), lw = await call('listRiderOrders', win);
      expect(nm && lw.orders[O1] && lw.orders[O1].name === nm, 'Rider yang terima nampak nama pelanggan: ' + JSON.stringify(lw.orders[O1] && lw.orders[O1].name)); }
    const o = await val('orders/' + O1); expect(['R2', 'R4'].includes(o.riderUid) && o.status === 'diterima', 'status');
    if (o.riderUid === 'R4') { await db.ref('orders/' + O1).update({ riderUid: 'R2', walletReservedBy: 'R2' }); await db.ref('riders/R4/walletReserved').set(0); await db.ref('riders/R2/walletReserved').set(o.walletReservedAmount || 0); }
  });

  /* ---------- 4. Operasi Rider: GPS, bukti, status ---------- */
  const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian').toString('base64');
  await T('RIDER: tiba, bukti ambil, ambil, GPS, bukti hantar', async () => {
    await call('riderMarkArrival', 'R2', { orderId: O1, kind: 'pickup' });
    await call('riderSaveProof', 'R2', { orderId: O1, kind: 'pickup', image: IMG });
    await call('riderUpdateOrderStatus', 'R2', { orderId: O1, action: 'pickup' });
    const g = await call('riderPublishLocation', 'R2', { orderId: O1, loc: { lat: 6.128, lng: 102.244 } });
    await call('riderSaveProof', 'R2', { orderId: O1, kind: 'drop', image: IMG });
    const o = await val('orders/' + O1);
    expect(o.status === 'diambil' && o.pickPhoto && o.dropPhoto && (await val('proofsP/' + O1)) === IMG && (await val('proofs/' + O1)) === IMG && g.vendor === false, 'operasi');
  });
  await T('KESELAMATAN: Rider lain tidak boleh simpan bukti / kemas kini status / terbit lokasi', async () => {
    await fails(call('riderSaveProof', 'R1', { orderId: O1, kind: 'drop', image: IMG }), 'permission-denied');
    await fails(call('riderUpdateOrderStatus', 'R1', { orderId: O1, action: 'complete' }), 'failed-precondition');
    await fails(call('riderPublishLocation', 'R1', { orderId: O1, loc: near }), 'permission-denied');
    await fails(call('riderSaveProof', 'R2', { orderId: O1, kind: 'drop', image: 'data:text/html;base64,PHNjcmlwdD4=' }), 'invalid-argument');
  });
  await T('TUNAI: listRiderOrders beri jumlah wajib dikutip (cashDue) kepada Rider yang ditugaskan', async () => {
    const r = await call('listRiderOrders', 'R2', {});
    expect(r.orders[O1] && r.orders[O1].cashDue === 7.4 && r.orders[O1].cashIssue === null && r.orders[O1].cashCollectedAt === null, JSON.stringify(r.orders[O1] && { d: r.orders[O1].cashDue, i: r.orders[O1].cashIssue }));
  });
  await T('TUNAI: "Pelanggan tidak bayar" → pesanan ditanda bermasalah + laporan Admin; Rider lain ditolak; tiada perubahan wang', async () => {
    const w0 = await val('riders/R2/wallet');
    await fails(call('riderCashIssue', 'R1', { orderId: O1, note: 'x' }), 'failed-precondition', /bukan milik/);
    await call('riderCashIssue', 'R2', { orderId: O1, note: 'Pelanggan tiada di rumah', lat: 6.1281, lng: 102.2441 });
    const again = await call('riderCashIssue', 'R2', { orderId: O1 });
    const o = await val('orders/' + O1), reps = Object.values((await val('reports')) || {}).filter((x) => x.type === 'nopay' && x.orderId === O1);
    expect(o.status === 'diambil' && o.cashIssue && o.cashIssue.due === 7.4 && !o.cashIssue.resolvedAt && again.already === true, JSON.stringify(o.cashIssue));
    expect(reps.length === 1 && /RM7\.40/.test(reps[0].msg) && reps[0].from === 'rider' && reps[0].uid === 'R2', JSON.stringify(reps));
    expect((await val('riders/R2/wallet')) === w0, 'wallet berubah');
  });
  await T('TUNAI: Selesai DITOLAK tanpa pengesahan tunai diterima (pesanan kekal diambil)', async () => {
    await fails(call('riderUpdateOrderStatus', 'R2', { orderId: O1, action: 'complete' }), 'failed-precondition', /tunai/);
    await fails(call('riderUpdateOrderStatus', 'R2', { orderId: O1, action: 'complete', cashConfirmed: 'true' }), 'failed-precondition', /tunai/);
    expect((await val('orders/' + O1 + '/status')) === 'diambil', 'status berubah');
  });
  await T('KEWANGAN: selesai → ledger 79/19/2, komisen ditolak daripada wallet Rider COD tepat sekali', async () => {
    await call('riderUpdateOrderStatus', 'R2', { orderId: O1, action: 'complete', cashConfirmed: true });
    const oc = await val('orders/' + O1);
    expect(oc.cashCollected === 7.4 && oc.cashCollectedAt > 0 && oc.cashIssue.resolvedAt > 0 && oc.cashIssue.resolution === 'collected', 'rekod kutipan ' + JSON.stringify({ c: oc.cashCollected, i: oc.cashIssue }));
    expect((await val('riders/R2/walletApplied/' + O1 + '__rider_commission_due')).b === Math.round((await val('riders/R2/wallet')) * 100), 'baki selepas (b) disimpan');
    const L = (await val('ledger')) || {};
    const k = (x) => L[O1 + '__' + x];
    expect(k('platform_fare').amountSen === 142 && k('rider_cash_collected').amountSen === 740 && k('rider_commission_due').amountSen === -156, JSON.stringify(Object.keys(L)));
    expect(k('mentor_fare_2pct').amountSen === 14 && k('mentor_fare_2pct').status === 'pending' && k('mentor_fare_2pct').account === 'mentor:M1', 'ganjaran');
    const r2 = await val('riders/R2');
    expect(r2.wallet === 98.44 && r2.walletReserved === 0, 'wallet ' + r2.wallet + ' reserved ' + r2.walletReserved);
    const o = await val('orders/' + O1); expect(o.settlement.version === fin.FORMULA_VERSION && o.settlement.mentor === 0.14, 'settlement');
  });
  await T('IDEMPOTEN: penyelesaian & pengenaan berulang/serentak tidak menolak wallet dua kali', async () => {
    await Promise.all([call('adminSettleOrder', 'ADM', { orderId: O1 }, ADMIN), call('adminSettleOrder', 'ADM', { orderId: O1 }, ADMIN), call('adminApplyLedger', 'ADM', { orderId: O1 }, ADMIN)]);
    expect((await val('riders/R2/wallet')) === 98.44, 'wallet berubah: ' + await val('riders/R2/wallet'));
    expect(Object.keys(await val('ledger')).filter((k) => k.startsWith(O1)).length === 4, 'entri berganda');
  });
  await T('PEMBIMBING: dashboard menunjukkan klik, pendaftaran, rujukan aktif & ganjaran menunggu', async () => {
    const d = await call('pembimbingDashboard', 'M1');
    expect(d.stats.clicks === 2 && d.stats.signups === 1 && d.stats.active === 1 && d.earnings.pending === 0.14, JSON.stringify(d.stats) + JSON.stringify(d.earnings));
  });
  await T('ADMIN: lulus ganjaran → wallet Pembimbing dikreditkan sekali; lulus semula ditolak', async () => {
    const id = O1 + '__mentor_fare_2pct';
    const r = await call('adminReviewReward', 'ADM', { entryId: id, approve: true }, ADMIN);
    expect(r.status === 'applied' && (await val('pembimbing/M1/wallet')) === 0.14, JSON.stringify(r));
    await fails(call('adminReviewReward', 'ADM', { entryId: id, approve: true }, ADMIN), 'failed-precondition');
    expect((await val('pembimbing/M1/wallet')) === 0.14, 'dikreditkan dua kali');
  });
  await T('KESELAMATAN: bukan Admin tidak boleh lulus ganjaran / kenakan ledger / lihat ringkasan', async () => {
    await fails(call('adminReviewReward', 'M1', { entryId: 'x', approve: true }), 'permission-denied');
    await fails(call('adminApplyLedger', 'R2', { orderId: O1 }), 'permission-denied');
    await fails(call('adminLedgerSummary', 'C1', {}), 'permission-denied');
    await fails(call('adminReviewReward', 'X', { entryId: 'x', approve: true }, { email: 'mnhzuan@gmail.com', email_verified: false }), 'permission-denied');
  });

  /* ---------- 5. Pembatalan ---------- */
  await T('PEMBATALAN: Customer lain ditolak; pemilik boleh batal sebelum Rider terima; selepas diterima ditolak', async () => {
    const O2 = 'ordUJIAN0002';
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData(O2));
    await fails(call('customerCancelOrder', 'C2', { orderId: O2 }), 'permission-denied');
    const r = await call('customerCancelOrder', 'C1', { orderId: O2 });
    expect(r.status === 'batal' && (await val('orders/' + O2 + '/status')) === 'batal', 'batal');
    await fails(call('customerCancelOrder', 'C1', { orderId: O1 }), 'failed-precondition');
  });

  /* ---------- 6. Marketplace ---------- */
  const MK = 'mkUJIAN0001';
  const mkOrder = (extra) => ({ vendorUid: 'V1', orderId: MK, delivery: true, order: Object.assign({ name: 'Aiman Ujian', phone: '0123456789', pay: 'cash', total: 33.2, addr: 'Rumah Aiman', lat: 6.13, lng: 102.25, notes: '[HANTAR] [#U=5.00;K=3;S=0.00] tiada pedas', items: { i0: { id: 'm1', q: 1, n: 'X', p: 0.01 }, i1: { id: 'm2', q: 1 } } }, extra || {}) });
  await T('MARKETPLACE: harga dikira semula di pelayan; harga dimanipulasi / item habis ditolak', async () => {
    await fails(call('createMarketplaceOrder', 'C1', mkOrder({ total: 1 })), 'failed-precondition', /Harga/);
    await fails(call('createMarketplaceOrder', 'C1', mkOrder({ items: { i0: { id: 'm3', q: 1 } } })), 'failed-precondition');
    await fails(call('createMarketplaceOrder', 'C1', mkOrder({ items: { i0: { id: 'm2', q: 9 } } })), 'failed-precondition', /Stok/);
    await db.ref('ratelimit').remove();
    const r = await call('createMarketplaceOrder', 'C1', mkOrder());
    const o = await val('vorders/V1/' + MK);
    // m1: 8 + markup RM1 ; m2: harga promo 22 + 10% (2.20) → sub 30, markup 3.20, total 33.20? (8+1)+(22+2.2)=33.2
    expect(o.sub === 30 && o.markup === 3.2 && o.total === 33.2 && o.items.i0.p === 8 && o.serverPriced && o.fee === 5, JSON.stringify({ sub: o.sub, mk: o.markup, t: o.total, fee: o.fee, r }));
  });
  await T('MARKETPLACE: cuba semula ID sama oleh pemilik selamat (tiada pendua); pengguna lain ditolak', async () => {
    await db.ref('ratelimit').remove();
    const r = await call('createMarketplaceOrder', 'C1', mkOrder({ total: 33.2 }));
    expect(r.duplicate === true, JSON.stringify(r));
    await db.ref('ratelimit').remove();
    await fails(call('createMarketplaceOrder', 'C2', mkOrder({ total: 33.2 })), 'already-exists');
    await fails(call('cancelMarketplaceOrder', 'C2', { vendorUid: 'V1', orderId: MK }), 'failed-precondition', /bukan milik/);
  });
  await T('VENDOR: terima → pesanan penghantaran dicipta di pelayan + auto-dispatch; status kedai tidak menimpa status Rider', async () => {
    await fails(call('updateVendorOrderStatus', 'V2', { orderId: MK, action: 'accept' }), 'failed-precondition', /bukan milik/);
    await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'accept', prepMinutes: 15 });
    const d = await val('orders/' + MK);
    expect(d && d.status === 'baru' && d.marketplace.vendorUid === 'V1' && d.fare === 5 && d.need === 38.2 && d.vendorStatus === 'diterima', JSON.stringify(d && { s: d.status, f: d.fare, n: d.need }));
    expect(d.escrow === 1 && d.vendorSub === 30 && d.mkShare === 3.2 && d.itemEst === 33.2, 'escrow: kunci = jumlah pelanggan RM38.20; kedai RM30; MYRIDERKU RM3.20 ' + JSON.stringify({ e: d.escrow, v: d.vendorSub, m: d.mkShare }));
    expect((await val('dispatch/' + MK)).candidates, 'tiada dispatch');
    await fails(call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: MK }), 'failed-precondition', /memproses/);
  });
  await T('MARKETPLACE: Rider terima, GPS dikongsi kepada Vendor, hantar selesai; kedai siap & selesai → ganjaran 10%/5%', async () => {
    await db.ref('dispatch/' + MK + '/open').set(true);
    const rw0 = await val('riders/R1/wallet'), rh0 = Number(await val('riders/R1/walletReserved') || 0);
    await call('acceptOrder', 'R1', { orderId: MK });
    expect(Math.round((Number(await val('riders/R1/walletReserved')) - rh0) * 100) === 3820 && (await val('riders/R1/wallet')) === rw0, 'ESCROW: RM38.20 dikunci, wallet belum ditolak');
    // Aliran Pengasas: Rider TIDAK boleh ambil barang sebelum kedai sahkan setiap item & tanda Siap.
    await fails(call('riderUpdateOrderStatus', 'R1', { orderId: MK, action: 'pickup' }), 'failed-precondition', /belum mengesahkan/);
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'ready' }), 'failed-precondition', /satu persatu/);
    const c1 = await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'check', item: 'i0' });
    expect(c1.check.done === 1 && c1.check.total === 2, 'kemajuan semakan ' + JSON.stringify(c1));
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'ready' }), 'failed-precondition', /satu persatu/);
    await fails(call('updateVendorOrderStatus', 'V2', { orderId: MK, action: 'check', item: 'i1' }), 'failed-precondition', /bukan milik/);
    await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'check', item: 'i1' });
    const vc = await val('orders/' + MK + '/vendorCheck');
    expect(vc.done === 2 && vc.total === 2, 'vendorCheck dicerminkan kepada Rider ' + JSON.stringify(vc));
    const lr = await call('listRiderOrders', 'R1', {});
    expect(lr.orders[MK] && lr.orders[MK].marketplace === true && lr.orders[MK].vendorStatus === 'diterima' && lr.orders[MK].vendorCheck.done === 2, 'Rider nampak status kedai');
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'complete' }), 'failed-precondition');
    try { await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'ready' }); } catch (e) { throw new Error('ready: ' + e.message + ' ' + JSON.stringify(await val('vorders/V1/' + MK + '/status'))); }
    expect((await val('orders/' + MK + '/status')) === 'diterima', 'status Rider ditimpa oleh kedai');
    const g = await call('riderPublishLocation', 'R1', { orderId: MK, loc: { lat: 6.127, lng: 102.241 } });
    const vo = await val('vorders/V1/' + MK);
    expect(g.vendor && vo.riderLoc && vo.riderName === 'Rider Satu' && vo.riderStatus === 'diterima', 'GPS Vendor');
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'complete' }), 'failed-precondition', /Ambil barang/);
    const vw0 = Number(await val('vendors/V1/wallet') || 0);
    await call('riderUpdateOrderStatus', 'R1', { orderId: MK, action: 'pickup' });
    {
      const Lp = await val('ledger'), od = await val('orders/' + MK);
      expect(Math.round((rw0 - (await val('riders/R1/wallet'))) * 100) === 3000 && Math.round(((await val('vendors/V1/wallet')) - vw0) * 100) === 3000, 'ESCROW serahan: Rider −RM30, Vendor +RM30');
      expect(Lp[MK + '__rider_vendor_pay'].status === 'applied' && Lp[MK + '__vendor_cod_sale'].status === 'applied' && od.vendorPaidAt > 0 && od.walletReservedAmount === 8.2, 'ledger serahan ' + JSON.stringify({ a: od.walletReservedAmount }));
      expect(Math.round((Number(await val('riders/R1/walletReserved')) - rh0) * 100) === 820, 'kunci berbaki RM8.20');
    }
    await call('riderUpdateOrderStatus', 'R1', { orderId: MK, action: 'pickup' }).catch(() => {});   // tekan berulang
    expect(Math.round(((await val('vendors/V1/wallet')) - vw0) * 100) === 3000, 'Vendor dibayar dua kali');
    // Selepas Rider ambil barang: kedai TIDAK boleh batal.
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'cancel', reason: 'cuba' }), 'failed-precondition', /tidak boleh dibatalkan/);
    expect((await val('orders/' + MK + '/status')) === 'diambil' && (await val('vorders/V1/' + MK + '/status')) === 'siap', 'batal selepas ambil tidak mengubah apa-apa');
    try { await call('updateVendorOrderStatus', 'V1', { orderId: MK, action: 'complete' }); } catch (e) { throw new Error('complete: ' + e.message + ' ' + JSON.stringify(await val('vorders/V1/' + MK + '/status'))); }
    await call('riderUpdateOrderStatus', 'R1', { orderId: MK, action: 'complete', cashConfirmed: true });
    const L = await val('ledger');
    expect(L[MK + '__vendor_sale'].amountSen === 3000 && L[MK + '__platform_markup'].amountSen === 272, 'marketplace ledger ' + JSON.stringify(L[MK + '__platform_markup']));
    expect(L[MK + '__mentor_mk_vendor_10pct'].amountSen === 32 && L[MK + '__mentor_mk_vendor_10pct'].account === 'mentor:M2', 'Pembimbing Vendor');
    expect(L[MK + '__mentor_mk_customer_5pct'].amountSen === 16 && L[MK + '__mentor_mk_customer_5pct'].account === 'mentor:M1', 'Pembimbing Customer');
    expect(L[MK + '__mentor_fare_2pct'].amountSen === 10 && L[MK + '__rider_commission_due'].amountSen === -105, 'upah penghantaran: ' + JSON.stringify(L[MK + '__rider_commission_due']));
    expect((await val('vorders/V1/' + MK)).riderStatus === 'selesai', 'riderStatus Vendor');
    // ESCROW akhir: Rider kutip RM38.20 tunai; wallet −RM30 (kedai) −RM3.20 (markup) −RM1.05 (upah) = −RM34.25 → bersih RM3.95 (79% upah)
    expect(L[MK + '__rider_markup_due'].amountSen === -320 && L[MK + '__rider_markup_due'].status === 'applied', 'markup ditolak dari Rider');
    expect(Math.round((rw0 - (await val('riders/R1/wallet'))) * 100) === 3425 && Number(await val('riders/R1/walletReserved') || 0) === rh0, 'wallet Rider akhir ' + (await val('riders/R1/wallet')));
    expect(Math.round(((await val('vendors/V1/wallet')) - vw0) * 100) === 3000 && !L[MK + '__vendor_sale'].applyTo, 'Vendor tidak dikreditkan dua kali (vendor_sale COD rekod sahaja)');
  });
  await T('ESCROW Ambil Sendiri + Tunai: wallet kedai tidak cukup → tidak boleh terima; cukup → RM kunci; selesai → markup ditolak; batal → kunci dilepas', async () => {
    const self = (id) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Aiman Ujian', phone: '0123456789', pay: 'cash', total: 33.2, items: { i0: { id: 'm1', q: 1 }, i1: { id: 'm2', q: 1 } } } });
    const base = Object.assign({}, mkOrder().order.items);
    const S1 = 'mkSELF00001', S2 = 'mkSELF00002';
    const o1 = self(S1); o1.order.items = base; const o2 = self(S2); o2.order.items = base;
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C1', o1);
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C1', o2);
    const keepW = await val('vendors/V1/wallet');
    await db.ref('vendors/V1').update({ wallet: 2, walletReserved: 0 });
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'accept' }), 'failed-precondition', /Baki wallet kedai/);
    expect((await val('vorders/V1/' + S1 + '/status')) === 'baru' && Number(await val('vendors/V1/walletReserved') || 0) === 0, 'tiada perubahan');
    await db.ref('vendors/V1/wallet').set(10);
    await call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'accept' });
    await call('updateVendorOrderStatus', 'V1', { orderId: S2, action: 'accept' });
    expect(Number(await val('vendors/V1/walletReserved')) === 6.4 && (await val('vorders/V1/' + S1 + '/vLock')) === 3.2 && (await val('vendors/V1/wallet')) === 10, 'kunci 2 × RM3.20');
    await call('updateVendorOrderStatus', 'V1', { orderId: S2, action: 'cancel', reason: 'habis' });
    expect(Number(await val('vendors/V1/walletReserved')) === 3.2 && (await val('vendors/V1/wallet')) === 10, 'batal → kunci dilepaskan tanpa potongan');
    for (const it of ['i0', 'i1']) await call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'check', item: it });
    await call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'ready' });
    await call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'complete' });
    await call('updateVendorOrderStatus', 'V1', { orderId: S1, action: 'complete' }).catch(() => {});   // tekan berulang
    const e = await val('ledger/' + S1 + '__vendor_markup_due');
    expect(e && e.amountSen === -320 && e.status === 'applied' && (await val('vendors/V1/wallet')) === 6.8 && Number(await val('vendors/V1/walletReserved') || 0) === 0, 'selesai → wallet kedai 10 − 3.20 = 6.80 ' + JSON.stringify({ w: await val('vendors/V1/wallet'), e }));
    await db.ref('vendors/V1').update({ wallet: keepW, walletReserved: 0 });
  });

  await T('MARKETPLACE: kedai batal selepas Rider terima (belum ambil) → penghantaran dibatal & tempahan COD Rider dilepaskan; bayaran online selepas terima → perlu Admin', async () => {
    const MK2 = 'mkUJIAN0002';
    await db.ref('ratelimit').remove();
    await call('createMarketplaceOrder', 'C1', Object.assign(mkOrder(), { orderId: MK2 }));
    await call('updateVendorOrderStatus', 'V1', { orderId: MK2, action: 'accept', prepMinutes: 10 });
    await db.ref('dispatch/' + MK2 + '/open').set(true);
    const held0 = Number(await val('riders/R1/walletReserved') || 0);
    await call('acceptOrder', 'R1', { orderId: MK2 });
    const held1 = Number(await val('riders/R1/walletReserved') || 0);
    expect(held1 > held0, 'COD ditempah ' + held0 + '→' + held1);
    await call('updateVendorOrderStatus', 'V1', { orderId: MK2, action: 'check', item: 'i0' });
    // Bayaran dalam talian selepas diterima: kedai tidak boleh batal sendiri (tiada polisi refund automatik).
    await db.ref('vorders/V1/' + MK2 + '/paymentStatus').set('paid');
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: MK2, action: 'cancel' }), 'failed-precondition', /Pasukan MYRIDERKU/);
    await db.ref('vorders/V1/' + MK2 + '/paymentStatus').remove();
    const r = await call('updateVendorOrderStatus', 'V1', { orderId: MK2, action: 'cancel', reason: 'bahan habis' });
    const d = await val('orders/' + MK2), v = await val('vorders/V1/' + MK2);
    expect(r.deliveryCancelled === true && d.status === 'batal' && d.cancelledBy === 'vendor' && d.walletReservationReleased === true && v.status === 'batal', JSON.stringify({ d: d.status, v: v.status }));
    expect(Math.abs(Number(await val('riders/R1/walletReserved') || 0) - held0) < 0.001, 'tempahan COD dilepaskan');
    await fails(call('riderUpdateOrderStatus', 'R1', { orderId: MK2, action: 'pickup' }), 'failed-precondition');
  });

  /* ---------- 7. Pembayaran ---------- */
  const O3 = 'ordUJIAN0003';
  await T('BAYARAN fail-closed: tanpa kunci Billplz, pembayaran dalam talian ditolak dengan mesej jelas', async () => {
    await db.ref('ratelimit').remove();
    await call('createCustomerOrder', 'C1', orderData(O3, { pay: 'online' }));
    await fails(call('paymentCreate', 'C1', { purpose: 'order', orderId: O3 }), 'failed-precondition', /belum diaktifkan/);
    expect(fetchLog.length === 0, 'Billplz dihubungi tanpa kunci');
    expect((await call('customerGetPayment', 'C1', { orderId: O3 })).billplz === false, 'butang Billplz dipapar tanpa kunci');
  });
  process.env.BILLPLZ_API_KEY = 'kunci-ujian'; process.env.BILLPLZ_XSIGN_KEY = 'xsign-ujian'; process.env.BILLPLZ_COLLECTION_ID = 'col_ujian';
  /* Admin mengaktifkan suis Bayaran Online (Kunci Ciri) — hanya mungkin selepas kunci sebenar wujud. */
  await fn.adminFeatureFlags.run({ auth: { uid: 'A1', token: { email: 'mnhzuan@gmail.com', email_verified: true } }, data: { set: { bayaranOnline: true }, confirm: 'AKTIF' }, rawRequest: { headers: {} } });
  let payId, billId;
  await T('BAYARAN: bil dicipta dengan amaun kiraan pelayan; orang lain tidak boleh cipta bil untuk pesanan ini', async () => {
    await fails(call('paymentCreate', 'C2', { purpose: 'order', orderId: O3 }), 'permission-denied');
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O3 });
    payId = r.payId; billId = (await val('payments/' + payId)).billId;
    expect(r.amount === 7.4 && BILLS[billId].amount === 740 && r.url.includes(billId), JSON.stringify(r));
    expect((await val('orders/' + O3 + '/paymentStatus')) !== 'paid' && (await val('orders/' + O3 + '/payHold')) === true, 'ditanda dibayar terlalu awal');
  });
  await T('BILLPLZ+K1: butang FPX dipapar bila aktif; tempoh dilanjutkan 60 minit semasa bil dibuka; resit dalam semakan → tiada bil kedua', async () => {
    const g = await call('customerGetPayment', 'C1', { orderId: O3 });
    expect(g.billplz === true && g.payment.payBy > Date.now() + 50 * 60000, JSON.stringify(g.payment));
    expect((await val('payQueue/' + O3 + '/billAt')) > 0, 'billAt payQueue');
    await db.ref('ratelimit').remove();
    const O5 = 'ordUJIANBP01'; await call('createCustomerOrder', 'C1', orderData(O5, { pay: 'online' }));
    await db.ref('orders/' + O5 + '/payment/status').set('proof_submitted');
    const n = Object.keys((await val('payments')) || {}).length;
    await fails(call('paymentCreate', 'C1', { purpose: 'order', orderId: O5 }), 'failed-precondition', /sedang disemak/);
    expect(Object.keys((await val('payments')) || {}).length === n, 'bil kedua dicipta');
    await db.ref('orders/' + O5).update({ status: 'batal' }); await db.ref('payQueue/' + O5).remove();
  });
  await T('WEBHOOK: tandatangan palsu ditolak (400); status kekal belum dibayar', async () => {
    const w = await webhook({ id: billId, paid: 'true', state: 'paid', amount: '740' }, 'kunci-salah');
    expect(w.status === 400 && (await val('payments/' + payId + '/status')) === 'pending', JSON.stringify(w));
  });
  await T('WEBHOOK: tandatangan sah tetapi Billplz kata belum dibayar → TIDAK ditanda dibayar', async () => {
    const w = await webhook({ id: billId, paid: 'true', state: 'paid', amount: '740' }, 'xsign-ujian');
    expect(w.status === 200 && (await val('payments/' + payId + '/status')) === 'pending', 'ditanda dibayar tanpa pengesahan pelayan');
  });
  await T('WEBHOOK: dibayar & disahkan → pesanan dibayar; ulang/serentak idempotent', async () => {
    BILLS[billId].paid = true; BILLS[billId].state = 'paid';
    const f = { id: billId, paid: 'true', state: 'paid', amount: '740' };
    await Promise.all([webhook(f, 'xsign-ujian'), webhook(f, 'xsign-ujian'), webhook(f, 'xsign-ujian')]);
    expect((await val('payments/' + payId + '/status')) === 'paid' && (await val('orders/' + O3 + '/paymentStatus')) === 'paid' && !(await val('orders/' + O3 + '/payHold')) && (await val('payQueue/' + O3)) === null, 'tidak dibayar / pegangan tidak dilepaskan');
    expect(Object.keys(await val('ledger')).filter((k) => k.startsWith(payId)).length === 1, 'payment_in berganda');
    const st = await call('paymentStatus', 'C1', { payId }); expect(st.status === 'paid', 'paymentStatus');
    await fails(call('paymentStatus', 'C2', { payId }), 'not-found');
  });
  await T('CAJ FPX: ditanggung pembayar, dipapar sebelum bayar, baris ledger berasingan; amaun asal (komisen) tidak berubah', async () => {
    await db.ref('ratelimit').remove();
    await db.ref('settings/payments').update({ onlineFeeRm: 1, onlineFeePct: 1.5 });
    const O6 = 'ordUJIANFPX1'; await call('createCustomerOrder', 'C1', orderData(O6, { pay: 'online' }));
    const g = await call('customerGetPayment', 'C1', { orderId: O6 });
    const baseSen = fin.toSen(g.payment.amountDue), feeSen = Math.round(100 + baseSen * 1.5 / 100);
    expect(g.fpx && g.fpx.fee === feeSen / 100 && g.fpx.total === (baseSen + feeSen) / 100, 'paparan caj: ' + JSON.stringify(g.fpx));
    expect(g.payment.amountDue === baseSen / 100, 'amaun Transfer/QR manual mesti tanpa caj');
    const price0 = await val('orders/' + O6 + '/price');
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O6 });
    const pr = await val('payments/' + r.payId), b = pr.billId;
    expect(r.base === baseSen / 100 && r.fee === feeSen / 100 && r.amount === (baseSen + feeSen) / 100 && BILLS[b].amount === baseSen + feeSen, JSON.stringify(r));
    expect(pr.baseSen === baseSen && pr.feeSen === feeSen && pr.amountSen === baseSen + feeSen, JSON.stringify(pr));
    BILLS[b].paid = true; BILLS[b].state = 'paid';
    const w = await webhook({ id: b, paid: 'true', state: 'paid', amount: String(baseSen + feeSen) }, 'xsign-ujian');
    expect(w.status === 200 && (await val('orders/' + O6 + '/paymentStatus')) === 'paid', 'tidak dibayar');
    const led = await val('ledger');
    const pin = led[require('../lib/ledger').entryId(r.payId, 'payment_in')];
    const pfee = led[require('../lib/ledger').entryId(r.payId, 'payment_fee_in')];
    expect(pin && pin.amountSen === baseSen && pin.kind === 'payment_in', 'payment_in mesti amaun asal: ' + JSON.stringify(pin));
    expect(pfee && pfee.amountSen === feeSen && pfee.account === 'platform' && !pfee.applyTo, 'caj FPX direkod berasingan tanpa kesan wallet: ' + JSON.stringify(pfee));
    const o = await val('orders/' + O6);
    expect(o.price === price0 && o.paymentId === r.payId && !('fpxFee' in o) && !('feeSen' in o), 'pesanan tidak diubah oleh caj');
    const st = await call('paymentStatus', 'C1', { payId: r.payId }); expect(st.fee === feeSen / 100 && st.amount === (baseSen + feeSen) / 100, JSON.stringify(st));
    await db.ref('settings/payments').update({ onlineFeeRm: 0, onlineFeePct: 0 });
    const O7 = 'ordUJIANFPX2'; await db.ref('ratelimit').remove(); await call('createCustomerOrder', 'C1', orderData(O7, { pay: 'online' }));
    const g2 = await call('customerGetPayment', 'C1', { orderId: O7 });
    expect(g2.fpx && g2.fpx.fee === 0 && g2.fpx.total === g2.payment.amountDue, 'kadar 0 → tiada caj: ' + JSON.stringify(g2.fpx));
    await db.ref('settings/payments').update({ onlineFeeRm: 99, onlineFeePct: 50 });
    const g3 = await call('customerGetPayment', 'C1', { orderId: O7 }), b3 = fin.toSen(g3.payment.amountDue);
    expect(g3.fpx.fee === Math.round(1000 + b3 * 5 / 100) / 100, 'kadar di luar had dipotong ke RM10 + 5%: ' + JSON.stringify(g3.fpx));
    await db.ref('settings/payments').update({ onlineFeeRm: 0, onlineFeePct: 0 });
    await db.ref('orders/' + O7).update({ status: 'batal' }); await db.ref('payQueue/' + O7).remove();
  });
  await T('CAJ FPX + TOPUP: wallet dikreditkan amaun asal sahaja (caj tidak masuk wallet)', async () => {
    const before = Number(await val('riders/R1/wallet')) || 0, id = 'pay_ujianfpxtopup', bid = 'billFPXT';
    BILLS[bid] = { id: bid, paid: true, state: 'paid', amount: 5175, url: 'x', reference_1: id };
    await db.ref('payments/' + id).set({ uid: 'R1', customerUid: 'R1', purpose: 'topup', role: 'rider', amountSen: 5175, baseSen: 5000, feeSen: 175, status: 'pending', provider: 'billplz', billId: bid, createdAt: Date.now() });
    await db.ref('billIndex/' + bid).set(id);
    const w = await webhook({ id: bid, paid: 'true', state: 'paid', amount: '5175' }, 'xsign-ujian');
    const after = Number(await val('riders/R1/wallet')) || 0;
    expect(w.status === 200 && Math.round((after - before) * 100) === 5000, 'wallet +' + (after - before));
    const led = await val('ledger'), E = require('../lib/ledger').entryId;
    expect(led[E(id, 'topup')].amountSen === 5000 && led[E(id, 'payment_in')].amountSen === 5000 && led[E(id, 'payment_fee_in')].amountSen === 175, 'ledger topup');
    await db.ref('riders/R1/wallet').set(before);
  });
  await T('TOPUP: dikunci oleh Kunci Ciri (AKAN DATANG, keputusan Pengasas) walaupun Bayaran Online aktif — wallet tidak berubah, tiada bil', async () => {
    const before = await val('riders/R1/wallet'), nPay = Object.keys((await val('payments')) || {}).length;
    await fails(call('paymentCreate', 'R1', { purpose: 'topup', role: 'rider', amount: 50 }), 'failed-precondition', /AKAN DATANG/);
    expect((await val('riders/R1/wallet')) === before && Object.keys((await val('payments')) || {}).length === nPay, 'tiada perubahan');
  });
  await T('REKONSILIASI: callback tercicir dipulihkan melalui semakan semula Billplz', async () => {
    await db.ref('ratelimit').remove();
    const O4 = 'ordUJIAN0004'; await call('createCustomerOrder', 'C1', orderData(O4, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O4 });
    const b = (await val('payments/' + r.payId)).billId; BILLS[b].paid = true; BILLS[b].state = 'paid';
    const rec = await call('adminReconcilePayments', 'ADM', {}, ADMIN);
    expect(rec.results[r.payId] === 'paid' && (await val('orders/' + O4 + '/paymentStatus')) === 'paid', JSON.stringify(rec));
  });

  /* ---------- 7b. Bayar lewat / berganda (keputusan Pengasas Dis 2026) ---------- */
  const expireNow = async (id) => { const past = Date.now() - 1000; await db.ref('orders/' + id + '/payment/payBy').set(past); await db.ref('payQueue/' + id + '/payBy').set(past); };
  const nReports = async (id) => Object.values((await val('reports')) || {}).filter((r) => r.type === 'refund' && r.orderId === id).length;
  await T('SATU BIL: tekan FPX berulang → bil SAMA dipulangkan (tiada bil kedua)', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT01'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const n0 = billSeq, a = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), b = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O });
    expect(a.payId === b.payId && a.url === b.url && b.reused === true && billSeq === n0 + 1, JSON.stringify([a, b]));
    expect((await val('payOpen/' + O)).payId === a.payId, 'payOpen');
  });
  await T('TAMAT TEMPOH: pesanan dibatalkan → bil Billplz DITUTUP (tidak boleh dibayar lewat); status EXPIRED; tiada caj', async () => {
    const O = 'ordUJIANLT01', pid = (await val('payOpen/' + O)).payId, bid = (await val('payments/' + pid)).billId;
    await expireNow(O);
    const g = await call('customerGetPayment', 'C1', { orderId: O });
    expect(g.status === 'batal' && g.payment.status === 'expired_unpaid' && !g.lateRefund, JSON.stringify(g));
    expect(BILLS[bid].state === 'deleted' && (await val('payments/' + pid + '/status')) === 'expired' && (await val('payOpen/' + O)) === null, 'bil tidak ditutup: ' + BILLS[bid].state + JSON.stringify([await val('payments/' + pid), await val('payOpen/' + O)]));
    expect((await call('paymentStatus', 'C1', { payId: pid })).status === 'expired', 'paymentStatus expired');
    expect(!Object.keys((await val('ledger')) || {}).some((k) => k.startsWith(pid)), 'tiada ledger untuk bil tamat');
  });
  let latePid;
  await T('BAYAR LEWAT: pelanggan bayar sejurus sebelum bil ditutup → wang diterima, pesanan KEKAL batal, ditanda PERLU DIPULANGKAN + amaran Admin', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT02'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), bid = (await val('payments/' + r.payId)).billId; latePid = r.payId;
    BILLS[bid].paid = true; BILLS[bid].state = 'paid';          // dibayar di bank, callback belum sampai
    await expireNow(O); await fn.k1ExpireUnpaid.run({});
    const o = await val('orders/' + O), p = await val('payments/' + r.payId);
    expect(o.status === 'batal' && o.paymentStatus !== 'paid' && !o.riderUid && o.lateRefund && o.lateRefund.state === 'needed' && o.lateRefund.reason === 'paid_after_cancel', JSON.stringify(o));
    expect(p.status === 'paid' && p.refund.state === 'needed' && (await val('refundQueue/' + r.payId)).state === 'needed', JSON.stringify(p));
    const E = require('../lib/ledger').entryId, led = await val('ledger');
    expect(led[E(r.payId, 'payment_in')] && led[E(r.payId, 'refund_due')].amountSen === -p.amountSen, 'ledger refund_due');
    expect((await nReports('ordUJIANLT02')) === 1, 'amaran Admin');
    const w = await webhook({ id: bid, paid: 'true', state: 'paid', amount: String(p.amountSen) }, 'xsign-ujian');   // callback lewat
    expect(w.status === 200 && (await nReports('ordUJIANLT02')) === 1 && (await val('orders/' + O + '/status')) === 'batal', 'callback ulang mesti idempotent');
    const st = await call('paymentStatus', 'C1', { payId: r.payId }), g = await call('customerGetPayment', 'C1', { orderId: O });
    expect(st.refund && st.refund.state === 'needed' && g.lateRefund && g.lateRefund.amount === p.amountSen / 100, JSON.stringify([st, g.lateRefund]));
  });
  await T('BAYAR SELEPAS BATAL (webhook): pesanan dibatalkan semasa bil terbuka → bayaran tidak menghidupkan semula pesanan; perlu dipulangkan', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT03'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), p0 = await val('payments/' + r.payId);
    await db.ref('orders/' + O).update({ status: 'batal' });
    BILLS[p0.billId].paid = true; BILLS[p0.billId].state = 'paid';
    await webhook({ id: p0.billId, paid: 'true', state: 'paid', amount: String(p0.amountSen) }, 'xsign-ujian');
    const o = await val('orders/' + O);
    expect(o.status === 'batal' && o.payHold === true && o.paymentStatus !== 'paid' && o.lateRefund.reason === 'paid_after_cancel', JSON.stringify(o));
  });
  await T('BAYARAN BERGANDA: pesanan sudah dibayar (resit disahkan oleh Pasukan Pengesahan) → bil kedua yang dibayar ditanda perlu dipulangkan, pesanan tidak diubah', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT04'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), p0 = await val('payments/' + r.payId);
    await db.ref('orders/' + O).update({ paymentStatus: 'paid', payHold: null, paymentId: 'manual', 'payment/status': 'verified_manual', 'payment/verified': true });
    BILLS[p0.billId].paid = true; BILLS[p0.billId].state = 'paid';
    await webhook({ id: p0.billId, paid: 'true', state: 'paid', amount: String(p0.amountSen) }, 'xsign-ujian');
    const o = await val('orders/' + O);
    expect(o.paymentId === 'manual' && o.lateRefund && o.lateRefund.reason === 'double_payment' && (await val('payments/' + r.payId + '/refund/state')) === 'needed', JSON.stringify(o));
  });
  await T('CRON: bil terbuka bagi pesanan yang dibatalkan pelanggan ditutup oleh sapuan', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT05'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), bid = (await val('payments/' + r.payId)).billId;
    await db.ref('orders/' + O).update({ status: 'batal' }); await db.ref('payQueue/' + O).remove();
    await fn.k1ExpireUnpaid.run({});
    expect(BILLS[bid].state === 'deleted' && (await val('payments/' + r.payId + '/status')) === 'expired' && (await val('payOpen/' + O)) === null, BILLS[bid].state);
  });
  await T('REFUND ADMIN: senarai perlu dipulangkan; bukan Admin ditolak; amaun/rujukan disemak; rekod sekali sahaja; pelanggan nampak "dipulangkan"', async () => {
    await fails(call('adminPaymentRefunds', 'C1', {}), 'permission-denied');
    await fails(call('adminPaymentRefund', 'C1', { payId: latePid, amount: 1, reference: 'ABCD1234' }), 'permission-denied');
    const L = await call('adminPaymentRefunds', 'ADM', {}, ADMIN), row = L.rows.find((x) => x.payId === latePid);
    expect(row && row.state === 'needed' && row.name === 'Aiman Ujian' && L.rows.filter((x) => x.state === 'needed').length >= 3, JSON.stringify(L.rows.map((x) => [x.payId, x.state, x.reason])));
    await fails(call('adminPaymentRefund', 'ADM', { payId: latePid, amount: row.amount + 1, reference: 'ABCD1234' }, ADMIN), 'invalid-argument');
    await fails(call('adminPaymentRefund', 'ADM', { payId: latePid, amount: row.amount, reference: 'ab' }, ADMIN), 'invalid-argument');
    await call('adminPaymentRefund', 'ADM', { payId: latePid, amount: row.amount, reference: 'MBB REF 998877' }, ADMIN);
    await fails(call('adminPaymentRefund', 'ADM', { payId: latePid, amount: row.amount, reference: 'MBB REF 998877' }, ADMIN), 'failed-precondition');
    const p = await val('payments/' + latePid), E = require('../lib/ledger').entryId;
    expect(p.status === 'refunded' && p.refund.state === 'done' && (await val('ledger/' + E(latePid, 'payment_refund'))).amountSen === -p.amountSen, JSON.stringify(p));
    expect((await val('orders/ordUJIANLT02/lateRefund/state')) === 'done', 'pesanan');
    const st = await call('paymentStatus', 'C1', { payId: latePid }); expect(st.status === 'refunded' && st.refund.state === 'done', JSON.stringify(st));
  });
  await T('AFFILIATE: refund → ganjaran belum dibayar "Dibalikkan" (tidak boleh diluluskan); ganjaran sudah dibayar TIDAK ditolak, ditanda untuk Admin; dashboard ikut kategori', async () => {
    const E = require('../lib/ledger').entryId, O = 'ordUJIANREV1', a = E(O, 'mentor_mk_customer_5pct'), b = E(O, 'mentor_fare_2pct');
    await db.ref().update({
      ['ledger/' + a]: { orderId: O, kind: 'mentor_mk_customer_5pct', account: 'mentor:M1', amountSen: 50, status: 'pending', menteeUid: 'C1', at: now },
      ['ledger/' + b]: { orderId: O, kind: 'mentor_fare_2pct', account: 'mentor:M1', amountSen: 20, status: 'applied', menteeUid: 'C1', at: now },
      ['pembimbing/M1/rewards/' + a]: { amountSen: 50, kind: 'mentor_mk_customer_5pct', orderId: O, status: 'pending', at: now },
      ['pembimbing/M1/rewards/' + b]: { amountSen: 20, kind: 'mentor_fare_2pct', orderId: O, status: 'applied', at: now },
      'payments/pay_UJIANREV001': { uid: 'C1', orderId: O, purpose: 'order', amountSen: 1000, status: 'paid', refund: { state: 'needed', amountSen: 1000, reason: 'ujian' } },
    });
    const w0 = await val('pembimbing/M1/wallet');
    const r = await call('adminPaymentRefund', 'ADM', { payId: 'pay_UJIANREV001', amount: 10, reference: 'RUJ REV 1234' }, ADMIN);
    expect(r.affiliate && r.affiliate.reversed === 1 && r.affiliate.review === 1, JSON.stringify(r));
    expect((await val('ledger/' + a + '/status')) === 'reversed' && (await val('pembimbing/M1/rewards/' + a + '/status')) === 'reversed', 'tidak dibalikkan');
    expect((await val('ledger/' + b + '/status')) === 'applied' && (await val('ledger/' + b + '/refundReview')) && (await val('pembimbing/M1/wallet')) === w0, 'wallet berubah / tiada tanda');
    expect(Object.values((await val('fraudFlags')) || {}).some((f) => f.type === 'reward-after-refund' && f.orderId === O && f.mentorUid === 'M1'), 'tiada bendera Admin');
    await fails(call('adminReviewReward', 'ADM', { entryId: a, approve: true }, ADMIN), 'failed-precondition');
    const d = await call('pembimbingDashboard', 'M1');
    expect(d.byCat && d.byCat.customerShop.reversed === 0.5 && d.byCat.customerDelivery.paid >= 0.2 && d.byRole && d.byRole.customer >= 1, JSON.stringify([d.byCat, d.byRole]));
  });
  await T('BAYARAN SAH TIDAK TERJEJAS: bil dibayar dalam masa → pesanan diteruskan, tiada tanda refund', async () => {
    await db.ref('ratelimit').remove();
    const O = 'ordUJIANLT06'; await call('createCustomerOrder', 'C1', orderData(O, { pay: 'online' }));
    const r = await call('paymentCreate', 'C1', { purpose: 'order', orderId: O }), p0 = await val('payments/' + r.payId);
    BILLS[p0.billId].paid = true; BILLS[p0.billId].state = 'paid';
    await webhook({ id: p0.billId, paid: 'true', state: 'paid', amount: String(p0.amountSen) }, 'xsign-ujian');
    const o = await val('orders/' + O);
    expect(o.paymentStatus === 'paid' && !o.payHold && !o.lateRefund && !(await val('payments/' + r.payId + '/refund')) && (await val('payOpen/' + O)) === null, JSON.stringify(o));
  });

  /* ---------- 8. Pengeluaran ---------- */
  await T('MAKLUMAT BANK: tiada bank → pengeluaran ditolak; simpan → menunggu Admin; disahkan → dibenarkan; bank daripada klien diabaikan', async () => {
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 50, bankCode: 'MBBEMYKL', accountNo: '1234567890', accountName: 'Rider Dua' }), 'failed-precondition', /isi Maklumat Bank/);
    await fails(call('bankSave', 'R2', { bankCode: 'MBBEMYKL', accountNo: '12ab', accountName: 'Rider Dua', confirm: true }), 'invalid-argument');
    await fails(call('bankSave', 'R2', { bankCode: 'MBBEMYKL', accountNo: '5123456789', accountName: 'Rider Dua' }), 'failed-precondition', /sahkan/);
    const s1 = await call('bankSave', 'R2', { bankCode: 'MBBEMYKL', accountNo: '5123-4567-89', accountName: 'Rider Dua', confirm: true });
    expect(s1.status === 'pending' && s1.account === '****6789' && !JSON.stringify(s1).includes('5123456789'), JSON.stringify(s1));
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 50 }), 'failed-precondition', /disemak/);
    await fails(call('adminBankList', 'R2', {}), 'permission-denied');
    const L1 = await call('adminBankList', 'ADM', { status: 'pending' }, ADMIN);
    const row = L1.rows.find((x) => x.uid === 'R2');
    expect(row && row.accountNo === '5123456789' && row.registered.rider !== undefined, JSON.stringify(L1));
    await call('adminBankReview', 'ADM', { uid: 'R2', action: 'verify', updatedAt: row.updatedAt }, ADMIN);
    expect((await call('bankGet', 'R2', {})).status === 'verified', 'verified');
    await fails(call('adminBankReview', 'ADM', { uid: 'R2', action: 'verify' }, ADMIN), 'failed-precondition', /bukan lagi/);
    for (const u of ['M1']) { await call('bankSave', u, { bankCode: 'BIMBMYKL', accountNo: '1400112233', accountName: 'Pembimbing Satu', confirm: true }); await call('adminBankReview', 'ADM', { uid: u, action: 'verify' }, ADMIN); }
  });
  await T('PENGELUARAN: melebihi baki ditolak; permohonan sah menahan amaun serta-merta (caj ditanggung pemohon)', async () => {
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 6000, bankCode: 'MBBEMYKL', accountNo: '1234567890', accountName: 'Rider Dua' }), 'invalid-argument');
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 95, bankCode: 'MBBEMYKL', accountNo: '1234567890', accountName: 'Rider Dua' }), 'failed-precondition', /Baki/);
    const r = await call('withdrawRequest', 'R2', { role: 'rider', amount: 50, bankCode: 'MBBEMYKL', accountNo: '1234567890', accountName: 'Rider Dua' });
    expect(r.net === 49 && r.fee === 1 && (await val('riders/R2/wallet')) === 48.44, JSON.stringify(r) + ' ' + await val('riders/R2/wallet'));
    const w = await val('withdrawals/' + r.id);
    expect(w.accountNo === '5123456789' && w.bankCode === 'MBBEMYKL', 'bank disahkan digunakan, bukan input klien: ' + w.accountNo);
  });
  await T('MAKLUMAT BANK diubah selepas disahkan → kembali menunggu; pengeluaran disekat sehingga Pasukan Pengesahan sahkan semula; tolak perlu sebab', async () => {
    await call('bankSave', 'R2', { bankCode: 'CIBBMYKL', accountNo: '8001234567', accountName: 'Rider Dua', confirm: true });
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 20 }), 'failed-precondition', /disemak/);
    expect((await val('bankAccounts/R2/previous/last4')) === '6789', 'rekod sebelum');
    await fails(call('adminBankReview', 'ADM', { uid: 'R2', action: 'reject' }, ADMIN), 'invalid-argument', /sebab/);
    await call('adminBankReview', 'ADM', { uid: 'R2', action: 'reject', note: 'Nama tidak sepadan' }, ADMIN);
    const g = await call('bankGet', 'R2', {});
    expect(g.status === 'rejected' && g.note === 'Nama tidak sepadan', JSON.stringify(g));
    await fails(call('withdrawRequest', 'R2', { role: 'rider', amount: 20 }), 'failed-precondition', /ditolak/);
    await call('bankSave', 'R2', { bankCode: 'MBBEMYKL', accountNo: '5123456789', accountName: 'Rider Dua', confirm: true });
    await call('adminBankReview', 'ADM', { uid: 'R2', action: 'verify' }, ADMIN);
    const audit = Object.values(await val('bankAudit/R2')).map((a) => a.action).join(',');
    expect(audit === 'add,verified,change,rejected,change,verified', audit);
  });
  await T('SERENTAK: dua pengeluaran serentak yang melebihi baki → hanya satu berjaya, baki tidak negatif', async () => {
    const req = () => call('withdrawRequest', 'R2', { role: 'rider', amount: 30, bankCode: 'MBBEMYKL', accountNo: '1234567890', accountName: 'Rider Dua' });
    const rs = await Promise.allSettled([req(), req()]);
    expect(rs.filter((x) => x.status === 'fulfilled').length === 1, rs.map((x) => x.status + (x.reason ? ':' + x.reason.message : '')).join());
    expect((await val('riders/R2/wallet')) >= 10, 'baki ' + await val('riders/R2/wallet'));
  });
  await T('ADMIN pengeluaran: tolak → dipulangkan; lulus → manual (API belum aktif) → tanda dibayar', async () => {
    const all = await val('withdrawals'); const ids = Object.keys(all).filter((k) => all[k].status === 'requested');
    const before = await val('riders/R2/wallet');
    await call('adminReviewWithdrawal', 'ADM', { id: ids[1], action: 'reject' }, ADMIN);
    expect(Math.round(((await val('riders/R2/wallet')) - before) * 100) === all[ids[1]].amountSen, 'tidak dipulangkan');
    await fails(call('adminReviewWithdrawal', 'ADM', { id: ids[1], action: 'approve' }, ADMIN), 'failed-precondition');
    await call('adminReviewWithdrawal', 'ADM', { id: ids[0], action: 'approve' }, ADMIN);
    expect((await val('withdrawals/' + ids[0])).payoutStatus === 'manual', 'payoutStatus');
    await call('adminReviewWithdrawal', 'ADM', { id: ids[0], action: 'mark-paid', reference: 'TRX123' }, ADMIN);
    expect((await val('withdrawals/' + ids[0])).status === 'paid' && (await val('ledger/' + ids[0] + '__withdraw_fee')).amountSen === 100, 'paid');
    await fails(call('adminReviewWithdrawal', 'R2', { id: ids[0], action: 'approve' }), 'permission-denied');
  });
  await T('PENGELUARAN Pembimbing: wallet ganjaran boleh dikeluarkan mengikut minimum', async () => {
    await fails(call('withdrawRequest', 'M1', { role: 'mentor', amount: 20, bankCode: 'X', accountNo: '1234567', accountName: 'Pembimbing' }), 'failed-precondition', /Baki/);
  });

  /* ---------- 9. Kawalan formula LIVE ---------- */
  await T('KAWALAN: tanpa formulaStart, pesanan kekal formula LIVE (riderPay 80%) dan TIADA ledger/potongan wallet', async () => {
    await db.ref('settings/finance').set({ autoApplyWallet: true });
    await db.ref('ratelimit').remove();
    const O5 = 'ordUJIAN0005'; await call('createCustomerOrder', 'C1', orderData(O5));
    const o = await val('orders/' + O5);
    expect(o.riderPay === 5.92 && o.formula === 'legacy-80', 'riderPay ' + o.riderPay);
    await db.ref('orders/' + O5).update({ status: 'selesai', riderUid: 'R1' });
    const s = await call('adminSettleOrder', 'ADM', { orderId: O5 }, ADMIN);
    expect(s.reason === 'formula-not-active' && !Object.keys(await val('ledger')).some((k) => k.startsWith(O5)), JSON.stringify(s));
  });
  await T('KAWALAN: suis kecemasan riderAutoApply=false → ledger direkod, wallet TIDAK berubah sehingga Admin mengenakannya', async () => {
    await db.ref('settings/finance').set({ formulaStart: now - 1000, autoApplyWallet: false, riderAutoApply: false });
    await db.ref('ratelimit').remove();
    const O6 = 'ordUJIAN0006'; const d6 = orderData(O6); d6.contact.phone = '0123450000'; await call('createCustomerOrder', 'C2', d6);
    await db.ref('dispatch/' + O6 + '/open').set(true);
    await new Promise((r) => setTimeout(r, 300)); await db.ref('dispatch/' + O6 + '/open').set(true);
    try { await call('acceptOrder', 'R1', { orderId: O6 }); } catch (e) { throw new Error(e.message + ' R1=' + JSON.stringify(await val('riders/R1')) + ' O6=' + JSON.stringify(await val('orders/' + O6 + '/status'))); }
    await call('riderUpdateOrderStatus', 'R1', { orderId: O6, action: 'pickup' });
    const w0 = await val('riders/R1/wallet');
    await call('riderUpdateOrderStatus', 'R1', { orderId: O6, action: 'complete', cashConfirmed: true });
    expect((await val('riders/R1/wallet')) === w0 && (await val('ledger/' + O6 + '__rider_commission_due')).status === 'recorded', 'wallet berubah tanpa kelulusan');
    await call('adminApplyLedger', 'ADM', { orderId: O6 }, ADMIN);
    expect(Math.round((w0 - (await val('riders/R1/wallet'))) * 100) === 156, 'potongan 21% (tiada Pembimbing): ' + (w0 - await val('riders/R1/wallet')));
  });

  await T('WALLET AUTO (lalai, keputusan Pengasas): order tunai selesai → caj platform terus ditolak dari wallet Rider, tanpa Admin', async () => {
    await db.ref('settings/finance').set({ formulaStart: now - 1000, autoApplyWallet: false });   // riderAutoApply tidak ditetapkan = HIDUP
    await db.ref('ratelimit').remove();
    const O7 = 'ordUJIAN0007'; const d7 = orderData(O7); d7.contact.phone = '0123450000'; await call('createCustomerOrder', 'C2', d7);
    await db.ref('dispatch/' + O7 + '/open').set(true);
    await new Promise((r) => setTimeout(r, 300)); await db.ref('dispatch/' + O7 + '/open').set(true);
    await call('acceptOrder', 'R1', { orderId: O7 });
    await call('riderUpdateOrderStatus', 'R1', { orderId: O7, action: 'pickup' });
    const w0 = await val('riders/R1/wallet');
    await call('riderUpdateOrderStatus', 'R1', { orderId: O7, action: 'complete', cashConfirmed: true });
    const w1 = await val('riders/R1/wallet'), e = await val('ledger/' + O7 + '__rider_commission_due'), m = await val('riders/R1/walletApplied/' + O7 + '__rider_commission_due');
    expect(Math.round((w0 - w1) * 100) === 156 && e.status === 'applied' && m.b === Math.round(w1 * 100) && (await val('orders/' + O7 + '/settlement/autoApplied')) === true, 'auto: ' + JSON.stringify({ w0, w1, e: e && e.status, m }));
  });
  await T('SEKATAN + ESCROW: kunci = jumlah dibayar pelanggan walaupun paras minimum 0; baki negatif/kurang → DITOLAK; cukup → dikunci', async () => {
    const keepW = await val('riders/R1/wallet'), keepMin = await val('publicConfig/walletMinCash');
    await db.ref('publicConfig/walletMinCash').set(0);
    await db.ref('ratelimit').remove();
    const O8 = 'ordUJIAN0008'; const d8 = orderData(O8); d8.contact.phone = '0123450000'; await call('createCustomerOrder', 'C2', d8);
    const n8 = await val('orders/' + O8 + '/need'), p8 = await val('orders/' + O8 + '/price');
    expect(n8 === p8 && n8 > 0 && (await val('orders/' + O8 + '/escrow')) === 1, 'kunci bukan jumlah pelanggan: ' + n8 + ' vs ' + p8);
    await db.ref('dispatch/' + O8 + '/open').set(true);
    await new Promise((r) => setTimeout(r, 300)); await db.ref('dispatch/' + O8 + '/open').set(true);
    await db.ref('riders/R1/wallet').set(-2.5);
    await fails(call('acceptOrder', 'R1', { orderId: O8 }), 'failed-precondition', /Wallet/);
    const o8 = await val('orders/' + O8);
    expect(o8.status === 'baru' && !o8.riderUid && ((await val('riders/R1/walletReserved')) || 0) === 0, 'pesanan/tempahan berubah');
    await db.ref('riders/R1/wallet').set(Math.round((n8 - 0.01) * 100) / 100);   // kurang 1 sen daripada jumlah pelanggan
    await fails(call('acceptOrder', 'R1', { orderId: O8 }), 'failed-precondition', /Wallet/);
    await db.ref('riders/R1/wallet').set(n8);                  // tepat sama → dibenarkan & dikunci penuh
    await call('acceptOrder', 'R1', { orderId: O8 });
    expect((await val('orders/' + O8 + '/riderUid')) === 'R1' && Number(await val('riders/R1/walletReserved')) === n8, 'kunci penuh');
    await call('releaseCodReservation', 'R1', { orderId: O8 });
    expect(Number(await val('riders/R1/walletReserved') || 0) === 0, 'kunci dilepaskan semasa batal');
    await db.ref('orders/' + O8).update({ status: 'batal' });
    await db.ref('riders/R1/wallet').set(keepW); await db.ref('publicConfig/walletMinCash').set(keepMin);
  });

  await T('CHAT: Customer ↔ Rider bagi pesanan penghantaran; mesej sampai kepada pihak lain dengan peranan betul', async () => {
    const O6 = 'ordUJIAN0006';
    await call('chatSend', 'C2', { orderId: O6, text: 'Salam, saya tunggu di pagar biru' });
    await new Promise((r) => setTimeout(r, 850));
    await call('chatSend', 'R1', { orderId: O6, text: 'Baik, 5 minit lagi sampai' });
    const c = await call('chatFetch', 'C2', { orderId: O6 });
    expect(c.me === 'customer' && c.messages.length === 2 && c.messages[0].mine && !c.messages[1].mine && c.messages[1].role === 'rider', JSON.stringify(c));
    const r = await call('chatFetch', 'R1', { orderId: O6, since: c.messages[0].at });
    expect(r.me === 'rider' && r.messages.length === 1 && r.messages[0].mine, JSON.stringify(r));
  });
  await T('CHAT: orang luar (rider/customer lain) DITOLAK; admin boleh baca; mesej kosong & spam ditolak', async () => {
    const O6 = 'ordUJIAN0006';
    await fails(call('chatFetch', 'R2', { orderId: O6 }), 'permission-denied');
    await fails(call('chatSend', 'C1', { orderId: O6, text: 'hai' }), 'permission-denied');
    await fails(call('chatSend', null, { orderId: O6, text: 'hai' }), 'unauthenticated');
    expect((await call('chatFetch', 'ADM', { orderId: O6 }, ADMIN)).me === 'admin', 'admin');
    await fails(call('chatSend', 'C2', { orderId: O6, text: '   ' }), 'invalid-argument');
    await new Promise((r) => setTimeout(r, 850));
    await call('chatSend', 'C2', { orderId: O6, text: 'satu' });
    await fails(call('chatSend', 'C2', { orderId: O6, text: 'dua' }), 'resource-exhausted');
  });
  await T('CHAT: marketplace — Customer ↔ Vendor (dan Rider yang ditugaskan)', async () => {
    const MK = 'mkUJIAN0001';
    await call('chatSend', 'C1', { orderId: MK, text: 'Tolong kurang pedas ya' });
    const v = await call('chatFetch', 'V1', { orderId: MK });
    expect(v.me === 'vendor' && v.messages.some((m) => m.text === 'Tolong kurang pedas ya' && m.role === 'customer'), JSON.stringify(v));
    await fails(call('chatFetch', 'C2', { orderId: MK }), 'permission-denied');
  });
  await T('CHAT: ditutup 24 jam selepas pesanan selesai', async () => {
    const O5 = 'ordUJIAN0005';
    await db.ref('orders/' + O5).update({ status: 'selesai', completedAt: Date.now() - 25 * 3600 * 1000 });
    await fails(call('chatSend', 'C1', { orderId: O5, text: 'hello' }), 'failed-precondition');
  });

  await T('PENILAIAN: hanya pelanggan pesanan selesai, sekali sahaja; purata & ulasan dikira pelayan', async () => {
    const MK = 'mkUJIAN0001';
    await db.ref('vorders/V1/' + MK + '/status').set('selesai'); await db.ref('vorders/V1/' + MK + '/rating').remove();
    await fails(call('rateOrder', 'C2', { vendorUid: 'V1', orderId: MK, stars: 5 }), 'permission-denied');
    await fails(call('rateOrder', 'C1', { vendorUid: 'V1', orderId: MK, stars: 9 }), 'invalid-argument');
    await call('rateOrder', 'C1', { vendorUid: 'V1', orderId: MK, stars: 4, comment: 'Sedap <b>& cepat</b>' });
    await fails(call('rateOrder', 'C1', { vendorUid: 'V1', orderId: MK, stars: 1 }), 'already-exists');
    const r = await val('vshops/V1/rating'), rv = await val('vshops/V1/reviews');
    expect(r.count === 1 && r.avg === 4 && rv[0].s === 4 && !/[<>]/.test(rv[0].c) && rv[0].n.length <= 17, JSON.stringify({ r, rv }));
    await db.ref('vshops/V1/rating').set({ sum: 50, count: 1, avg: 50 });   // nilai rosak → bina semula
    const b = await call('adminRebuildShopRatings', 'ADM', {}, ADMIN);
    expect(b.ratings.V1.avg === 4 && b.ratings.V1.count === 1, JSON.stringify(b));
    await fails(call('adminRebuildShopRatings', 'C1', {}), 'permission-denied');
  });
  await T('PRODUCT AFFILIATE: kadar Vendor disnapshot; harga pelanggan sama; komisen pending; Vendor dicaj HANYA bila Admin lulus; ditolak → tiada caj; kod sendiri/palsu diabaikan', async () => {
    const OA = 'mkAFFUJI0001', OB = 'mkAFFUJI0002', OC = 'mkAFFUJI0003', E = require('../lib/ledger').entryId;
    await db.ref('vmenu/V1/m1/aff').set(10);
    const pr = await call('affiliateProducts', 'C1', {});
    const it = pr.products.find((x) => x.v === 'V1' && x.pid === 'm1');
    expect(it && it.earn === 0.8 && it.price === 9 && it.aff === undefined && !pr.products.some((x) => x.pid === 'm2'), JSON.stringify(pr.products));
    const ord = (id, aff) => ({ vendorUid: 'V1', orderId: id, delivery: false, aff, order: { name: 'Beli Affiliate', phone: '0123456780', pay: 'cash', total: 18, notes: '', items: { i0: { id: 'm1', q: 2 } } } });
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C2', ord(OA, codeM1));
    await db.ref('vmenu/V1/m1/aff').set(30);   // tukar kadar selepas pesanan → pesanan lama tidak terjejas
    const o = await val('vorders/V1/' + OA), pa = await val('paffOrders/' + OA);
    expect(o.total === 18 && o.paff && o.paff.sen === 160 && o.paff.items.i0.pct === 10 && !o.paff.uid && pa.uid === 'M1' && pa.sen === 160, JSON.stringify([o.paff, pa]));
    const vCode = (await call('pembimbingMe', 'V1')).code;
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C2', ord(OB, vCode));
    expect(!(await val('vorders/V1/' + OB + '/paff')) && !(await val('paffOrders/' + OB)), 'kod Vendor sendiri diterima');
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C2', ord(OC, codeM1));
    const vw0 = Number(await val('vendors/V1/wallet') || 0), mw0 = Number(await val('pembimbing/M1/wallet') || 0);
    for (const id of [OA, OC]) { await db.ref('vorders/V1/' + id + '/status').set('selesai'); await call('adminSettleOrder', 'ADM', { orderId: id, vendorUid: 'V1' }, ADMIN); await call('adminSettleOrder', 'ADM', { orderId: id, vendorUid: 'V1' }, ADMIN); }
    const a = E(OA, 'product_aff'), c = E(OC, 'product_aff'), la = await val('ledger/' + a);
    expect(la && la.status === 'pending' && la.amountSen === 160 && la.account === 'mentor:M1' && la.vendorUid === 'V1' && (await val('pembimbing/M1/rewards/' + a + '/status')) === 'pending', JSON.stringify(la));
    expect(Number(await val('vendors/V1/wallet') || 0) === vw0, 'Vendor dicaj sebelum kelulusan');
    await call('adminReviewReward', 'ADM', { entryId: a, approve: true }, ADMIN);
    await fails(call('adminReviewReward', 'ADM', { entryId: a, approve: true }, ADMIN), 'failed-precondition');
    await call('adminReviewReward', 'ADM', { entryId: c, approve: false, note: 'ujian tolak' }, ADMIN);
    const vw1 = Number(await val('vendors/V1/wallet') || 0), mw1 = Number(await val('pembimbing/M1/wallet') || 0);
    expect(Math.round((vw0 - vw1) * 100) === 160 && Math.round((mw1 - mw0) * 100) === 160 && (await val('ledger/' + E(OA, 'vendor_aff_fee') + '/status')) === 'applied' && !(await val('ledger/' + E(OC, 'vendor_aff_fee'))), JSON.stringify({ vw0, vw1, mw0, mw1 }));
    const d = await call('pembimbingDashboard', 'M1');
    expect(d.byCat.product.paid === 1.6 && d.byCat.product.n === 2, JSON.stringify(d.byCat.product));
    await db.ref('vmenu/V1/m1/aff').remove();
  });
  await T('VIDEO AFFILIATE: pautan disahkan; semakan Pasukan Pengesahan; paparan kedai tanpa identiti; jualan melalui video dikira; Vendor boleh lapor', async () => {
    const pv = require('../affvideo').parseVideo, E = require('../lib/ledger').entryId;
    expect(pv('https://www.tiktok.com/@kedai.ujian/video/7301234567890123456?is_from_webapp=1').url === 'https://www.tiktok.com/@kedai.ujian/video/7301234567890123456'
      && pv('https://youtu.be/dQw4w9WgXcQ').url === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' && pv('https://www.instagram.com/reels/Cabc123XYZ/').plat === 'instagram'
      && !pv('https://evil.example/tiktok.com/@a/video/123456789') && !pv('javascript:alert(1)') && !pv('https://tiktok.com.evil.example/@a/video/12345678901'), 'parseVideo');
    await fails(call('affVideo', 'M1', { op: 'submit', url: 'https://contoh.test/video', v: 'V1' }), 'invalid-argument');
    await fails(call('affVideo', 'C2', { op: 'submit', url: 'https://youtu.be/aaaaaaaaaaa', v: 'V1' }), 'failed-precondition');   // bukan Affiliate
    const s = await call('affVideo', 'M1', { op: 'submit', url: 'https://www.tiktok.com/@m1/video/7301234567890123456', v: 'V1', pid: 'm1', cap: 'Sedap <b>gila</b>' });
    const id = s.video.id;
    expect(s.video.status === 'pending' && /^Nasi Kerabu · /.test(s.video.title) && !/[<>]/.test(s.video.cap), JSON.stringify(s.video));
    await fails(call('affVideo', 'M1', { op: 'submit', url: 'https://www.tiktok.com/@m1/video/7301234567890123456?x=1', v: 'V1' }), 'already-exists');
    expect((await call('affVideo', null, { op: 'shop', v: 'V1' })).videos.length === 0, 'video pending dipaparkan');
    await fails(call('affVideo', 'M1', { op: 'adminReview', id, approve: true }), 'permission-denied');
    await call('affVideo', 'ADM', { op: 'adminReview', id, approve: true }, ADMIN);
    const sh = (await call('affVideo', null, { op: 'shop', v: 'V1' })).videos;
    expect(sh.length === 1 && sh[0].id === id && !sh[0].uid && !sh[0].code && sh[0].plat === 'tiktok', JSON.stringify(sh));
    // jualan melalui video
    await db.ref('vmenu/V1/m1/aff').set(10);
    const OV = 'mkVIDUJI0001', OW = 'mkVIDUJI0002';
    const ord = (oid, aff, affVd) => ({ vendorUid: 'V1', orderId: oid, delivery: false, aff, affVd, order: { name: 'Beli Video', phone: '0123456781', pay: 'cash', total: 9, notes: '', items: { i0: { id: 'm1', q: 1 } } } });
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C2', ord(OV, codeM1, id));
    await db.ref('ratelimit').remove(); await call('createMarketplaceOrder', 'C2', ord(OW, codeM2, id));   // kod lain → video tidak dikira
    expect((await val('paffOrders/' + OV)).vd === id && (await val('vorders/V1/' + OV + '/paff/vd')) === id && !(await val('paffOrders/' + OW + '/vd')), 'atribusi video');
    await db.ref('vorders/V1/' + OV + '/status').set('selesai'); await call('adminSettleOrder', 'ADM', { orderId: OV, vendorUid: 'V1' }, ADMIN); await call('adminSettleOrder', 'ADM', { orderId: OV, vendorUid: 'V1' }, ADMIN);
    const st = await val('affVideos/' + id + '/stats');
    expect(st.orders === 1 && st.sales === 1 && st.sen === 80 && (await val('ledger/' + E(OV, 'product_aff') + '/status')) === 'pending', JSON.stringify(st));
    const vv = await call('affVideo', 'V1', { op: 'vendor' });
    expect(vv.videos.length === 1 && vv.videos[0].stats.sales === 1 && !vv.videos[0].code, JSON.stringify(vv));
    await fails(call('affVideo', 'V2', { op: 'report', id, reason: 'x' }), 'not-found');
    await call('affVideo', 'V1', { op: 'report', id, reason: 'Harga dalam video salah' });
    const ff = Object.values((await val('fraudFlags')) || {}).filter((f) => f.type === 'video-report' && f.videoId === id);
    expect(ff.length === 1 && ff[0].uid === 'M1', JSON.stringify(ff));
    const al = await call('affVideo', 'ADM', { op: 'adminList', status: 'approved' }, ADMIN);
    expect(al.videos.some((x) => x.id === id && x.reports === 1 && x.uid === 'M1'), JSON.stringify(al.videos));
    await call('affVideo', 'ADM', { op: 'adminReview', id, approve: false, note: 'Harga salah' }, ADMIN);   // tarik balik
    expect((await call('affVideo', null, { op: 'shop', v: 'V1' })).videos.length === 0 && !(await val('affVideoShop/V1/' + id)), 'tarik balik');
    const mine = await call('affVideo', 'M1', { op: 'mine' });
    expect(mine.videos[0].status === 'rejected' && mine.videos[0].note === 'Harga salah', JSON.stringify(mine.videos[0]));
    await call('affVideo', 'M1', { op: 'remove', id });
    expect((await call('affVideo', 'M1', { op: 'mine' })).videos.length === 0, 'buang');
    await db.ref('vmenu/V1/m1/aff').remove();
  });
  await T('RIDER AFFILIATE 2% ("ganti bila kosong"): pelanggan tiada Affiliate → 2% ke Affiliate penjemput Rider; pelanggan ada Affiliate → kekal kepada Affiliate pelanggan; Rider 79%, MYRIDERKU 19%', async () => {
    const E = require('../lib/ledger').entryId, fin0 = await val('settings/finance');
    await db.ref('settings/finance').set({ formulaStart: now - 1000, autoApplyWallet: false, riderAutoApply: false });
    await db.ref('pembimbing/R2').update({ code: 'MRRIDER2X', status: 'active', mentorUid: 'M2', attributedAt: now, role: 'rider' });
    const mk = (id, cust) => db.ref('orders/' + id).set({ status: 'selesai', riderUid: 'R2', customerUid: cust, fare: 10, price: 10, pay: 'cash', createdAt: now + 1 });
    const OA = 'ordRAFF0001', OB = 'ordRAFF0002';
    await mk(OA, 'C2'); await mk(OB, 'C1');   // C2 tiada Affiliate; C1 → M1
    await call('adminSettleOrder', 'ADM', { orderId: OA }, ADMIN); await call('adminSettleOrder', 'ADM', { orderId: OA }, ADMIN);
    await call('adminSettleOrder', 'ADM', { orderId: OB }, ADMIN);
    const ra = await val('ledger/' + E(OA, 'mentor_rider_fare_2pct')), pa = await val('ledger/' + E(OA, 'platform_fare'));
    expect(ra && ra.amountSen === 20 && ra.account === 'mentor:M2' && ra.status === 'pending' && ra.menteeUid === 'R2' && pa.amountSen === 190 && !(await val('ledger/' + E(OA, 'mentor_fare_2pct'))), JSON.stringify([ra, pa]));
    expect((await val('orders/' + OA + '/settlement/mentorKind')) === 'mentor_rider_fare_2pct', 'settlement');
    const cb = await val('ledger/' + E(OB, 'mentor_fare_2pct'));
    expect(cb && cb.account === 'mentor:M1' && cb.amountSen === 20 && !(await val('ledger/' + E(OB, 'mentor_rider_fare_2pct'))) && (await val('ledger/' + E(OB, 'platform_fare'))).amountSen === 190, JSON.stringify(cb));
    const due = await val('ledger/' + E(OA, 'rider_commission_due'));
    expect(due.amountSen === -210, 'Rider kekal 79%: tunai RM10, potongan RM2.10 = ' + due.amountSen);
    const d = await call('pembimbingDashboard', 'M2');
    expect(d.byCat.rider.n === 1 && d.byCat.rider.pending === 0.2, JSON.stringify(d.byCat.rider));
    await db.ref('payments/pay_UJIANRAFF01').set({ uid: 'C2', orderId: OA, purpose: 'order', amountSen: 1000, status: 'paid', refund: { state: 'needed', amountSen: 1000, reason: 'ujian' } });
    const rv = await call('adminPaymentRefund', 'ADM', { payId: 'pay_UJIANRAFF01', amount: 10, reference: 'RUJ RAFF 1234' }, ADMIN);
    expect((await val('ledger/' + E(OA, 'mentor_rider_fare_2pct') + '/status')) === 'reversed', JSON.stringify(rv));
    await db.ref('settings/finance').set(fin0);
  });
  await T('GAMBAR KEDAI: Vendor diluluskan muat naik gambar sebenar; bukan-vendor ditolak; HTTP hidang imej', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    await fails(call('vendorSetCover', 'C1', { image: png }), 'permission-denied');
    await fails(call('vendorSetCover', 'V1', { image: 'data:text/html;base64,PHNjcmlwdD4=' }), 'invalid-argument');
    const r = await call('vendorSetCover', 'V1', { image: png });
    expect((await val('vshops/V1/coverV')) === r.v, 'coverV');
    let st = 0, ct = '', body = null;
    await fn.shopCover({ query: { u: 'V1' } }, { set(k, v) { if (k === 'Content-Type') ct = v; return this; }, status(c) { st = c; return this; }, send(b) { body = b; return this; } });
    expect(st === 200 && ct === 'image/png' && Buffer.isBuffer(body) && body.length > 50, st + ' ' + ct);
    await fn.shopCover({ query: { u: 'TIADA' } }, { set() { return this; }, status(c) { st = c; return this; }, send() { return this; } });
    expect(st === 404, 'tiada gambar → 404');
  });

  for (const r of results) console.log((r[0] === 'PASS' ? '✅ ' : '❌ ') + r[1] + (r[2] ? '\n   → ' + r[2] : ''));
  const f = results.filter((r) => r[0] === 'FAIL').length;
  console.log(`\nJUMLAH: ${results.length - f}/${results.length} PASS`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
