/* Ujian 🧺 Hantar Berkumpulan + 🛡️ Skor Kepercayaan — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); const ST = CLD.install(); CLD.configure();

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const EMAIL = { firebase: { sign_in_provider: 'password' }, email: 'u@example.test' }, ANON = { firebase: { sign_in_provider: 'anonymous' } };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || EMAIL } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const isOn = async (k) => (await val('settings/features/' + k + '/on')) === true;
const D = require('../dispatch')(db, (r) => r.auth.uid, isOn);
const MIN = 60e3;
const P = { lat: 6.1, lng: 102.2 };
const ord = (o) => Object.assign({ status: 'baru', vehicle: 'Motor', pay: 'online', customerUid: 'CX', createdAt: Date.now(), pick: P, drop: { lat: 6.12, lng: 102.2 } }, o);
const custGuard = require('../lib/custguard');
const REQ = { auth: { uid: 'x', token: EMAIL } };

(async () => {
  const now = Date.now();
  await db.ref().set({
    riders: {
      R1: { approved: true, online: true, lat: 6.1001, lng: 102.2, t: now, wallet: 50, name: 'Rider Satu' },
      R2: { approved: true, online: true, lat: 6.1002, lng: 102.2001, t: now, wallet: 50, name: 'Rider Dua' }
    },
    orders: { OA0001: ord({ ref: 'RKB-A1', status: 'diterima', riderUid: 'R1', t: { diterima: now - 2 * MIN } }) }
  });

  await T('🧺 Suis MATI: tawaran biasa (semua Rider terdekat, tiada tanda berkumpulan)', async () => {
    await D.offer('OB0001', ord({ ref: 'RKB-B1', drop: { lat: 6.125, lng: 102.2 } }));
    const d = await val('dispatch/OB0001');
    expect(d.candidates.R1 != null && d.candidates.R2 != null && !d.kumpul, JSON.stringify(d));
  });

  await T('🧺 Suis HIDUP: job dari kedai sama, lencongan ≤ 2 km → ditawarkan eksklusif kepada Rider yang masih di kedai', async () => {
    await flag('hantarBerkumpulan', true);
    await D.offer('OB0002', ord({ ref: 'RKB-B2', drop: { lat: 6.125, lng: 102.2 } }));
    const d = await val('dispatch/OB0002'), o = await val('riderOffers/R1/OB0002');
    expect(Object.keys(d.candidates).join() === 'R1' && d.kumpul.R1 === 'RKB-A1' && o.kumpul === 'RKB-A1' && !(await val('riderOffers/R2/OB0002')), JSON.stringify({ d, o }));
  });

  await T('🧺 Tidak digabung jika lencongan > 2 km, kedai berbeza (> 300 m), atau job pertama sudah diambil', async () => {
    await D.offer('OC0001', ord({ ref: 'RKB-C1', drop: { lat: 6.0, lng: 102.35 } }));   // arah bertentangan
    expect(!(await val('dispatch/OC0001/kumpul')), 'lencongan jauh digabung');
    await D.offer('OC0002', ord({ ref: 'RKB-C2', pick: { lat: 6.11, lng: 102.2 }, drop: { lat: 6.125, lng: 102.2 } }));   // ~1.1 km dari kedai
    expect(!(await val('dispatch/OC0002/kumpul')), 'kedai lain digabung');
    await db.ref('orders/OA0001/t/diambil').set(now);
    await D.offer('OC0003', ord({ ref: 'RKB-C3', drop: { lat: 6.125, lng: 102.2 } }));
    expect(!(await val('dispatch/OC0003/kumpul')), 'sudah diambil digabung');
    await db.ref('orders/OA0001/t/diambil').remove();
  });

  await T('🧺 Rider terima job berkumpulan (upah job sendiri tidak berubah); had 2 job aktif ketika suis HIDUP', async () => {
    await db.ref('orders/OB0002').set(ord({ ref: 'RKB-B2', drop: { lat: 6.125, lng: 102.2 }, price: 7 }));
    const r = await call('acceptOrder', 'R1', { orderId: 'OB0002' });
    const o = await val('orders/OB0002');
    expect(r.ok && o.riderUid === 'R1' && o.price === 7, JSON.stringify(o));
    await db.ref('orders/OE0001').set(ord({ ref: 'RKB-E1' })); await db.ref('dispatch/OE0001').set({ open: true, at: now });
    await fails(call('acceptOrder', 'R1', { orderId: 'OE0001' }), 'failed-precondition', /2 job aktif/);
    await flag('hantarBerkumpulan', false);
    const r2 = await call('acceptOrder', 'R1', { orderId: 'OE0001' });   // suis MATI: tingkah laku asal (tiada had)
    expect(r2.ok, 'suis MATI tiada had');
  });

  // ---------------- Skor Kepercayaan ----------------
  const custOrd = async (c, id, o, at) => { await db.ref('orders/' + id).set(Object.assign(ord({ customerUid: c }), o)); await db.ref('custOrders/' + c + '/' + id).set({ k: 'o', pay: o.pay || 'online', at: at || now }); };
  await T('🛡️ Suis MATI: lapor ditolak; Tunai tidak disekat', async () => {
    await db.ref('orders/OL0001').set(ord({ ref: 'RKB-L1', status: 'diambil', riderUid: 'R2', customerUid: 'C2', pay: 'cash', t: { arrivedDrop: now - 6 * MIN }, arrivedDropAt: now - 6 * MIN }));
    await fails(call('percaya', 'R2', { op: 'lapor', orderId: 'OL0001', sebab: 'tidak_jawab' }), 'failed-precondition', /belum diaktifkan/);
    await custGuard.beforeOrder(db, REQ, 'C2', 'cash');
  });

  await T('🛡️ Lapor perlu bukti: Rider sendiri, barang sudah diambil, tanda sampai ≥ 5 minit; satu laporan sepesanan', async () => {
    await flag('skorPercaya', true);
    await fails(call('percaya', 'R1', { op: 'lapor', orderId: 'OL0001', sebab: 'tidak_jawab' }), 'permission-denied');
    await db.ref('orders/OL0002').set(ord({ ref: 'RKB-L2', status: 'diambil', riderUid: 'R2', customerUid: 'C2' }));
    await fails(call('percaya', 'R2', { op: 'lapor', orderId: 'OL0002', sebab: 'tidak_jawab' }), 'failed-precondition', /Sampai di lokasi hantar/);
    await db.ref('orders/OL0002/t').set({ arrivedDrop: now - 1 * MIN });
    await fails(call('percaya', 'R2', { op: 'lapor', orderId: 'OL0002', sebab: 'tidak_jawab' }), 'failed-precondition', /5 minit/);
    await fails(call('percaya', 'R2', { op: 'lapor', orderId: 'OL0001', sebab: 'xx' }), 'invalid-argument');
    const r = await call('percaya', 'R2', { op: 'lapor', orderId: 'OL0001', sebab: 'tidak_jawab', nota: 'Telefon 5 kali' });
    expect(r.ok && (await val('percayaQ/OL0001')), 'masuk barisan');
    await fails(call('percaya', 'R2', { op: 'lapor', orderId: 'OL0001', sebab: 'tidak_jawab' }), 'already-exists');
    await custGuard.beforeOrder(db, REQ, 'C2', 'cash');   // belum disahkan Admin → tiada kesan
  });

  await T('🛡️ Admin sahkan → Tunai disekat sementara (online masih boleh); Admin tolak → tiada kesan; Pulihkan → Tunai semula', async () => {
    await fails(call('percaya', 'R2', { op: 'adminSenarai' }), 'permission-denied');
    const L = await call('percaya', 'A1', { op: 'adminSenarai' }, ADMIN);
    expect(L.list.length === 1 && L.list[0].riderName === 'Rider Dua' && L.list[0].cust === 'C2', JSON.stringify(L));
    await call('percaya', 'A1', { op: 'adminPutus', id: 'OL0001', sah: true }, ADMIN);
    await fails(custGuard.beforeOrder(db, REQ, 'C2', 'cash'), 'failed-precondition', /Tunai tidak tersedia/);
    await custGuard.beforeOrder(db, REQ, 'C2', 'online');
    const s = await call('percaya', 'C2', { op: 'saya' });
    expect(s.tunai === false && s.tahap === 'terhad' && s.sampai > now, JSON.stringify(s));
    await fails(call('percaya', 'A1', { op: 'adminPutus', id: 'OL0001', sah: true }, ADMIN), 'failed-precondition');
    // laporan lain ditolak → tiada kesan
    await db.ref('orders/OL0003').set(ord({ ref: 'RKB-L3', status: 'diambil', riderUid: 'R2', customerUid: 'C4', t: { arrivedDrop: now - 9 * MIN } }));
    await call('percaya', 'R2', { op: 'lapor', orderId: 'OL0003', sebab: 'alamat_palsu' });
    await call('percaya', 'A1', { op: 'adminPutus', id: 'OL0003', sah: false }, ADMIN);
    await custGuard.beforeOrder(db, REQ, 'C4', 'cash');
    const p = await call('percaya', 'A1', { op: 'adminPulih', uid: 'C2' }, ADMIN);
    expect(p.tahap !== 'berisiko', JSON.stringify(p));
    await custGuard.beforeOrder(db, REQ, 'C2', 'cash');
  });

  await T('🛡️ 3 pesanan dibatalkan sistem kerana tidak bayar (30 hari) → berisiko; pesanan lama tidak dikira', async () => {
    for (const i of [1, 2]) await custOrd('C3', 'OS000' + i, { status: 'batal', cancelledBy: 'system' });
    await custOrd('C3', 'OS0009', { status: 'batal', cancelledBy: 'system' }, now - 40 * 864e5);
    await custGuard.beforeOrder(db, REQ, 'C3', 'cash');
    await custOrd('C3', 'OS0003', { status: 'batal', cancelledBy: 'system' });
    await fails(custGuard.beforeOrder(db, REQ, 'C3', 'cash'), 'failed-precondition', /Tunai tidak tersedia/);
  });

  await T('🛡️ Lencana "Pelanggan dipercayai" (≥ 3 selesai) hanya untuk Rider diluluskan; tiada label negatif didedahkan', async () => {
    for (const i of [1, 2, 3]) await custOrd('C1', 'OK000' + i, { status: 'selesai' });
    await db.ref('orders/ON0001').set(ord({ ref: 'RKB-N1', customerUid: 'C1' }));
    await db.ref('orders/ON0002').set(ord({ ref: 'RKB-N2', customerUid: 'C3' }));
    const r = await call('percaya', 'R2', { op: 'lencana', ids: ['ON0001', 'ON0002'] });
    expect(r.on && r.ok.ON0001 === 3 && !('ON0002' in r.ok), JSON.stringify(r));
    await fails(call('percaya', 'C1', { op: 'lencana', ids: ['ON0001'] }), 'permission-denied');
  });

  await T('🛡️ "Pelanggan tidak bayar" sedia ada → masuk semakan Skor Kepercayaan (perlu sah Admin)', async () => {
    await db.ref('orders/OP0001').set(ord({ ref: 'RKB-P1', status: 'diambil', riderUid: 'R2', customerUid: 'C5', pay: 'cash', need: 0, arrivedDropAt: now - 2 * MIN, t: { arrivedDrop: now - 2 * MIN } }));
    await call('riderCashIssue', 'R2', { orderId: 'OP0001', note: 'Enggan bayar' });
    const L = await val('percayaLapor/OP0001');
    expect(L && L.sebab === 'enggan_bayar' && L.st === 'baru', JSON.stringify(L));
    await custGuard.beforeOrder(db, REQ, 'C5', 'cash');
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.percayaLapor && !rules.percayaCust && !rules.percayaQ, 'rules membuka data percaya');
  });

  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH BERKUMPULAN + KEPERCAYAAN: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
