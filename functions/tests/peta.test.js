/* Ujian 🗺️ Peta Permintaan Rider — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const unlock = () => db.ref('ratelimit').remove();
const now = Date.now();
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian-' + 'x'.repeat(200)).toString('base64');
const order = (id, q, cust) => ({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q } } } });
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const MYT = 8 * 3600e3;
const KB = { lat: 6.1254, lng: 102.2386, addr: 'Pasar Siti Khadijah' }, KK = { lat: 6.0990, lng: 102.2800, addr: 'Jalan HUSM' };
const H = 3600e3, DAY = 864e5;
const P = require('../peta');
(async () => {
  await db.ref().set(null);
  const up = {
    'riders/R1': { approved: true, online: true, lat: 6.126, lng: 102.239, t: now, name: 'Rider Satu', wallet: 50 },
    'riders/R2': { approved: true, online: false, lat: 6.126, lng: 102.239, t: now },
    'riders/R3': { approved: true, online: true, lat: 6.10, lng: 102.281, t: now - 30 * 60e3 },
    'riders/RX': { approved: false, online: true, lat: 6.126, lng: 102.239, t: now },
    'orders/w1': { status: 'baru', customerUid: 'CUSTSECRET1', name: 'Siti Rahsia', createdAt: now - 5 * 60e3, pick: KB, drop: { lat: 6.13, lng: 102.25, addr: 'Rumah Rahsia No 9' } },
    'orders/w2': { status: 'baru', customerUid: 'CUSTSECRET2', createdAt: now - 2 * 60e3, pick: KB, drop: KB },
    'orders/a1': { status: 'diterima', riderUid: 'R1', customerUid: 'C3', createdAt: now - 10 * 60e3, pick: KB, drop: KB },
    'orders/a2': { status: 'diambil', riderUid: 'R9', customerUid: 'C4', createdAt: now - 10 * 60e3, pick: KK, drop: KK },
  };
  for (let i = 1; i <= 14; i++) up['orders/s' + i] = { status: 'selesai', customerUid: 'C5', createdAt: now - i * DAY, t: { selesai: now - i * DAY }, pick: KB, drop: KB };   // jam yang sama, 14 hari
  up['orders/old'] = { status: 'selesai', customerUid: 'C5', createdAt: now - 40 * DAY, t: { selesai: now - 40 * DAY }, pick: KK, drop: KK };
  await db.ref().update(up);
  await T('Tahap: fungsi level() mengikut peraturan', async () => {
    const L = (w, a, r, u) => P.level({ waiting: w, active: a, riders: r, usual: u });
    expect(L(1, 0, 0, 0) === 'panas' && L(0, 0, 0, 0) === 'sunyi' && L(0, 2, 1, 1) === 'panas' && L(0, 1, 1, 0.5) === 'sibuk' && L(0, 1, 3, 0) === 'tenang' && L(3, 0, 5, 0) === 'panas', 'level');
  });
  await T('Suis MATI: Rider ditolak (Admin masih boleh semak)', async () => {
    await fails(call('petaRider', 'R1', {}), 'failed-precondition');
    const a = await call('petaRider', 'A1', {}, ADMIN); expect(a.areas.length >= 5 && a.me === null, 'admin');
  });
  await T('Bukan Rider diluluskan / tanpa log masuk ditolak', async () => {
    await flag('petaPermintaan', true);
    await fails(call('petaRider', 'RX', {}), 'permission-denied');
    await fails(call('petaRider', 'C3', {}), 'permission-denied');
    await fails(call('petaRider', null, {}), 'unauthenticated');
  });
  let d;
  await T('Kota Bharu: 2 menunggu, 1 dihantar, 1 rider online (offline/lama/belum lulus tidak dikira) → Perlukan rider', async () => {
    d = await call('petaRider', 'R1', {});
    const kb = d.areas.find((a) => a.k === 'kota-bharu');
    expect(kb.waiting === 2 && kb.active === 1 && kb.riders === 1 && kb.lv === 'panas' && d.areas[0].k === 'kota-bharu', JSON.stringify(kb));
  });
  await T('Pola sejarah: purata hantaran sejam pada jam ini (28 hari) & waktu puncak', async () => {
    const kb = d.areas.find((a) => a.k === 'kota-bharu'), kk = d.areas.find((a) => a.k === 'kubang-kerian');
    expect(kb.usual === 0.5 && kb.peakHour === new Date(now + 8 * H).getUTCHours(), JSON.stringify(kb));
    expect(kk.usual === 0 && kk.active === 1 && kk.riders === 0, JSON.stringify(kk));   // pesanan 40 hari lalu tidak dikira; R3 lokasi lama
    const c = await val('peta/pola'); expect(c && c.at > 0 && JSON.parse(c.data)['kota-bharu'].length === 24, 'cache pola');
  });
  await T('Lokasi Rider: kawasan & jarak dikira untuk Rider sendiri', async () => {
    expect(d.me && d.me.area === 'kota-bharu' && d.me.online && d.me.fresh && d.areas.every((a) => typeof a.km === 'number'), JSON.stringify(d.me));
  });
  await T('Tiada data peribadi (nama, UID pelanggan/rider lain, alamat) dalam jawapan', async () => {
    const s = JSON.stringify(d);
    expect(!/CUSTSECRET|Siti Rahsia|Rumah Rahsia|Pasar Siti|R9|Rider Satu|wallet/i.test(s), s.slice(0, 300));
  });
  await T('Tiada harga/upah dalam jawapan; nota tiada jaminan', async () => {
    const s = JSON.stringify(d); expect(!/RM|fare|price|upah\s*\d/i.test(s.replace(d.note, '')) && /tiada jaminan/i.test(d.note), d.note);
  });
  await flag('petaPermintaan', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PETA PERMINTAAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
