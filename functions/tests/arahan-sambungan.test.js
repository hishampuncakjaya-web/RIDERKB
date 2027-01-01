/* Ujian: 💬 Arahan Terus kepada Rider melalui index.js sebenar (callable + pencetus) — Firebase Emulator sahaja. */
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
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const unlock = () => db.ref('ratelimit').remove();

(async () => {
  await db.ref().set(null);
  await db.ref('riders/R1').set({ name: 'R', phone: '60110000001', approved: true, online: true, lat: 6.1, lng: 102.2, vehicle: 'motor' });
  await db.ref('orders/ORDERAA1').set({ status: 'diterima', ref: 'RKB-1', customerUid: 'C1', riderUid: 'R1', riderPhone: '60110000001', vehicle: 'motor', createdAt: Date.now(), price: 5, pay: 'cash', pick: { lat: 6.1, lng: 102.2, addr: 'A' }, drop: { lat: 6.11, lng: 102.2, addr: 'B' } });
  const kirim = (u, t) => call('chatSend', u, { orderId: 'ORDERAA1', text: t });
  await T('Suis MATI: sembang berjalan, kad Rider tidak berubah', async () => { expect((await kirim('C1', 'hai')).ok, 'hantar'); expect(!(await val('orders/ORDERAA1/arahan')), 'arahan wujud'); });
  await flag('arahanRider', true); await new Promise((r) => setTimeout(r, 900));
  await T('Suis HIDUP: chatSend → kad pesanan Rider, tanpa mengubah harga/status', async () => { await kirim('C1', 'letak di pondok'); const o = await val('orders/ORDERAA1'); expect(/letak di pondok/.test(o.arahan && o.arahan.t), JSON.stringify(o.arahan)); expect(o.price === 5 && o.status === 'diterima', 'berubah'); });
  await T('Balasan Rider tanpa WhatsApp yang disambung tidak gagal', async () => { expect((await kirim('R1', 'baik')).ok, 'rider'); });
  await T('Callable Rider memulangkan arahan kepada Rider bertugas sahaja', async () => { const nama = 'listRiderOrders'; const r = await call(nama, 'R1', { lat: 6.1, lng: 102.2 }); const L = Array.isArray(r.orders) ? r.orders : Object.values(r.orders); expect(L.some((x) => x.arahan && /pondok/.test(x.arahan.t)), nama + JSON.stringify(r).slice(0, 200)); });
  for (const r of results) console.log(r.join('  ')); const p = results.filter((r) => r[0] === 'PASS').length; console.log('JUMLAH: ' + p + '/' + results.length + ' PASS'); process.exit(p === results.length ? 0 : 1);
})();
