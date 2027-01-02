/* Ujian 🛵 Minta Rider dari akaun Kedai ke kaunter pos, dari tempahan hingga wang selesai — Firebase Emulator (demo-*, TIADA produksi). */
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
    'settings/finance': { formulaStart: 1, autoApplyWallet: true }, 'vshops/VEND01': { name: 'KEDAI UJI', open: true, lat: 6.1254, lng: 102.2381 },
    'riders/VEND01': { name: 'Kedai juga Rider', approved: true, online: true, wallet: 50, lat: 6.1254, lng: 102.2381 },
    'riders/RIDE01': { name: 'Rider H', approved: true, online: true, wallet: 50, lat: 6.1254, lng: 102.2381 },
  });
  await flag('hantarBarang', true); await flag('cegahTuntutan', true);
  const fin = require('../lib/finance'), ID = 'ordKP00001', two = (n) => Math.round(n * 100) / 100;
  const kaunter = P({ nama: 'KAUNTER POS', tel: '0123456001', nilai: 0 });
  await T('Akaun Kedai tanpa profil Pelanggan: ditolak dengan arahan jelas, tiada pesanan tercipta', async () => {
    await fails(CO(ID, { parcel: kaunter, pay: 'cash' }, 'Motor', null, 'VEND01'), 'failed-precondition', /Simpan maklumat/);
    expect(!(await val('orders/' + ID)), 'pesanan tercipta');
  });
  await T('Akaun Kedai yang sama simpan profil dan menempah ke kaunter pos (Tunai)', async () => {
    await call('saveCustomerProfile', 'VEND01', { name: 'Peniaga Uji', address: 'Jalan Ujian 9, Kota', phone: '0123456001' });
    await unlock(); const t = tempah(ID, { parcel: kaunter, pay: 'cash' }); t.contact.phone = '0123456001'; await call('createCustomerOrder', 'VEND01', t);
    const o = await val('orders/' + ID), c = await val('orderContacts/' + ID);
    expect(o.status === 'baru' && o.customerUid === 'VEND01' && o.parcel && !o.marketplace && o.price === o.fare + o.rainFee, JSON.stringify(o));
    expect(c.recv === 'KAUNTER POS' && c.recvPhone === '60123456001', JSON.stringify(c));
    expect((await val('vshops/VEND01')).name === 'KEDAI UJI' && !(await val('vorders/VEND01')), 'data kedai terjejas');
  });
  await T('Pemilik tidak boleh menerima tempahan sendiri; Rider lain boleh, seorang sahaja', async () => {
    await fails(call('acceptOrder', 'VEND01', { orderId: ID }));
    await call('acceptOrder', 'RIDE01', { orderId: ID });
    expect((await val('orders/' + ID)).riderUid === 'RIDE01', 'riderUid');
  });
  await T('Bukti gambar wajib semasa ambil dan serah; di kaunter cukup gambar (tiada kod penerima)', async () => {
    const st = (a, x) => call('riderUpdateOrderStatus', 'RIDE01', Object.assign({ orderId: ID, action: a }, x || {}));
    await fails(st('pickup'), 'failed-precondition', /gambar/); await call('riderSaveProof', 'RIDE01', { orderId: ID, kind: 'pickup', image: IMG }); await st('pickup');
    await fails(st('complete', { cashConfirmed: true }), 'failed-precondition', /bukti hantar/); await call('riderSaveProof', 'RIDE01', { orderId: ID, kind: 'drop', image: IMG });
    await fails(st('complete'), 'failed-precondition', /tunai/); await st('complete', { cashConfirmed: true });
    expect((await val('orders/' + ID)).status === 'selesai', 'belum selesai');
  });
  await T('Wang: Rider pegang tunai, hanya caj platform ditolak sekali; kunci wallet dilepaskan; kedai tidak terlibat', async () => {
    const o = await val('orders/' + ID), r = await val('riders/RIDE01'), rm = fin.splitDelivery({ fare: o.fare, rainFee: o.rainFee }).rm;
    expect(two(r.wallet) === two(50 - (o.price - rm.rider)) && !(r.walletReserved > 0), JSON.stringify({ w: r.wallet, k: r.walletReserved, p: o.price, rm }));
    await call('riderUpdateOrderStatus', 'RIDE01', { orderId: ID, action: 'complete', cashConfirmed: true }).catch(() => {});
    expect((await val('riders/RIDE01/wallet')) === r.wallet, 'ditolak dua kali');
    expect((await val('riders/VEND01/wallet')) === 50, 'wallet kedai berubah');
  });
  await flag('hantarBarang', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH MINTA RIDER KE KAUNTER: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
