/* Ujian 📦 Hantar Barang & Dokumen — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-bukti-' + 'x'.repeat(300)).toString('base64');
const near = { lat: 6.1254, lng: 102.2381 };
const unlock = () => db.ref('ratelimit').remove();
const P = (o) => Object.assign({ jenis: 'kecil', nama: 'Siti Aminah', tel: '013-456 7890', nilai: 80, sah: true }, o || {});
const tempah = (id, extra, veh, svc) => ({ orderId: id, contact: { phone: '0123456789', recv: 'Lama' }, order: Object.assign({ km: 5, vehicle: veh || 'Motor', service: svc || 'Bungkusan / Pos', pay: 'online', itemEst: 0, notes: 'Parcel Shopee', pick: { ...near, addr: 'Kedai Online A' }, drop: { lat: 6.13, lng: 102.25, addr: 'Rumah B' } }, extra || {}) });
const CO = async (id, extra, veh, svc, uid) => { await unlock(); return call('createCustomerOrder', uid || 'CUST01', tempah(id, extra, veh, svc)); };
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'customers/CUST01': { phone: '60123456789', phoneVerified: false, profileComplete: true, name: 'Penjual Online', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 24 * H },
    'customers/CUST02': { phone: '60123450000', phoneVerified: false, profileComplete: true, name: 'Lain', address: 'Jalan 2', status: 'active', createdAt: now - 90 * 24 * H },
    'riders/RIDE01': { name: 'Rider H', approved: true, wallet: 50 },
  });
  let refFare;
  await T('Suis MATI: aliran Bungkusan / Pos lama tidak berubah (parcel diabaikan, penerima teks bebas)', async () => {
    await CO('ordHB00001', { parcel: P() });
    const o = await val('orders/ordHB00001'), c = await val('orderContacts/ordHB00001');
    expect(o && !o.parcel && c.recv === 'Lama' && !c.recvPhone, JSON.stringify({ p: o && o.parcel, c }));
    refFare = [o.fare, o.price, o.riderPay, o.need];
    expect((await call('hantar', 'CUST01', { op: 'info' })).on === false, 'info.on');
  });
  await flag('hantarBarang', true);
  await T('Suis HIDUP: jenis, nama & telefon penerima, nilai ≤ RM500 dan pengesahan barang larangan WAJIB (ditolak pelayan)', async () => {
    await fails(CO('ordHB00002', {}), 'invalid-argument', /jenis barang/);
    await fails(CO('ordHB00002', { parcel: P({ nama: '' }) }), 'invalid-argument', /Nama penerima/);
    await fails(CO('ordHB00002', { parcel: P({ tel: '12345' }) }), 'invalid-argument', /telefon penerima/);
    await fails(CO('ordHB00002', { parcel: P({ nilai: 900 }) }), 'invalid-argument', /RM500/);
    await fails(CO('ordHB00002', { parcel: P({ nilai: -1 }) }), 'invalid-argument');
    await fails(CO('ordHB00002', { parcel: P({ sah: false }) }), 'failed-precondition', /larangan/);
    await fails(CO('ordHB00002', { parcel: P({ jenis: 'besar' }) }), 'invalid-argument', /Kereta/);
    expect(!(await val('orders/ordHB00002')), 'pesanan tidak patut dicipta');
  });
  await T('Pesanan sah: parcel disimpan pada pesanan; telefon penerima HANYA di orderContacts; harga, escrow & komisen SAMA seperti aliran lama', async () => {
    await CO('ordHB00003', { parcel: P() });
    const o = await val('orders/ordHB00003'), c = await val('orderContacts/ordHB00003');
    expect(o.parcel && o.parcel.jenis === 'kecil' && o.parcel.jenisN === 'Bungkusan kecil' && o.parcel.nilai === 80 && o.parcel.sah === true && !o.parcel.tel && !o.parcel.nama, JSON.stringify(o.parcel));
    expect(c.recv === 'Siti Aminah' && c.recvPhone === '60134567890', JSON.stringify(c));
    expect(JSON.stringify([o.fare, o.price, o.riderPay, o.need]) === JSON.stringify(refFare), 'harga berubah: ' + JSON.stringify([o.fare, o.price, o.riderPay, o.need]) + ' vs ' + JSON.stringify(refFare));
    expect(!JSON.stringify(o).includes('60134567890'), 'telefon penerima bocor ke nod orders');
  });
  await T('Bungkusan besar diterima dengan Kereta (tambang Kereta biasa); servis lain tidak terjejas walaupun suis HIDUP', async () => {
    await CO('ordHB00004', { parcel: P({ jenis: 'besar', nilai: 300 }) }, 'Kereta');
    const o = await val('orders/ordHB00004'); expect(o.parcel.jenis === 'besar' && o.vehicle === 'Kereta', JSON.stringify(o.parcel));
    await CO('ordHB00005', {}, 'Motor', 'Tapau Makanan');
    const t = await val('orders/ordHB00005'); expect(t && !t.parcel, 'Tapau tidak patut ada parcel');
  });
  await T('hantar.penerima: hanya pemilik pesanan; Rider nampak jenis & nilai dalam senarai (tanpa telefon penerima)', async () => {
    const r = await call('hantar', 'CUST01', { op: 'penerima', orderId: 'ordHB00003' });
    expect(r.nama === 'Siti Aminah' && r.tel === '60134567890', JSON.stringify(r));
    await fails(call('hantar', 'CUST02', { op: 'penerima', orderId: 'ordHB00003' }), 'permission-denied');
    await fails(call('hantar', 'CUST01', { op: 'penerima', orderId: 'ordHB00005' }), 'failed-precondition');
    await db.ref('orders/ordHB00003').update({ riderUid: 'RIDE01', status: 'diterima', payHold: null, k1: null });
    const L = (await call('listRiderOrders', 'RIDE01', {})).orders || {};
    const x = L.ordHB00003; expect(x && x.parcel && x.parcel.jenisN === 'Bungkusan kecil' && x.parcel.nilai === 80 && !JSON.stringify(x).includes('60134567890'), JSON.stringify(x && x.parcel));
    await db.ref('orders/ordHB00003/status').set('selesai');
    await fails(call('hantar', 'CUST01', { op: 'penerima', orderId: 'ordHB00003' }), 'failed-precondition', /tamat/);
  });
  await T('Pusat Tuntutan: Admin nampak jenis & nilai diisytihar (had tuntutan) dan pengesahan barang larangan', async () => {
    await flag('pusatTuntutan', true);
    await db.ref('orders/ordHB00004').update({ status: 'selesai', t: { selesai: now - 600000 } });
    const r = await call('tuntutan', 'CUST01', { op: 'hantar', role: 'customer', cat: 'rosak', orderId: 'ordHB00004', text: 'Kotak remuk, barang pecah semasa sampai.' });
    const v = await call('tuntutan', 'A1', { op: 'a_lihat', id: r.id }, ADMIN);
    const pc = v.c.ctx.parcel; expect(pc && pc.nilai === 300 && pc.jenisN === 'Bungkusan besar' && pc.sah === true, JSON.stringify(v.c.ctx));
    await flag('pusatTuntutan', false);
  });
  await flag('hantarBarang', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH HANTAR BARANG: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
