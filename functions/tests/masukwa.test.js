/* Ujian: 🔑 Masuk Sekali Tekan dari WhatsApp (masukwa.js) melalui index.js & webhook sebenar — Firebase Emulator sahaja. */
'use strict';
const PROJECT = 'demo-myriderku', crypto = require('crypto');
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';   // token khas dijana tanpa kunci
process.env.GCLOUD_PROJECT = PROJECT; process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'token-uji', WA_PHONE_NUMBER_ID: '123', WA_VERIFY_TOKEN: 'x', WA_APP_SECRET: 'rahsia-ujian', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();
const keluar = []; const f0 = global.fetch;
global.fetch = async (u, o) => { if (/graph\.facebook\.com/.test(String(u))) { const b = JSON.parse((o && o.body) || '{}'); keluar.push((b.text && b.text.body) || (b.interactive && b.interactive.body.text) || ''); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'x' }] }) }; } return f0(u, o); };
const jam0 = Date.now; { const s = new Date(jam0()); s.setUTCHours(3, 0, 0, 0); const beza = s.getTime() - jam0(); Date.now = () => jam0() + beza; }   // 11 pagi Malaysia: dalam waktu operasi
const fn = require('../index.js'), guard = require('../lib/custguard');
const db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [], T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error('jangkaan: ' + m); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = async (k, on) => { await fn.adminFeatureFlags.run({ auth: { uid: 'A1', token: ADMIN }, data: { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, rawRequest: { headers: {} } }); await new Promise((r) => setTimeout(r, 900)); };
const masuk = (op, t) => fn.masukWa.run({ auth: null, data: { op, t }, rawRequest: { headers: {} } });
let n = 0;
const wa = async (from, x) => {
  const m = typeof x === 'string' ? { type: 'text', text: { body: x } } : { type: 'location', location: { latitude: x[0], longitude: x[1], name: 'Taman Ujian Satu' } };
  const raw = Buffer.from(JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ profile: { name: 'Mak Uji' } }], messages: [Object.assign({ id: 'm' + (++n), from }, m)] } }] }] }));
  const res = { status: () => res, send: () => res, json: () => res, end: () => res }; keluar.length = 0;
  await fn.waHook({ method: 'POST', rawBody: raw, query: {}, headers: { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'rahsia-ujian').update(raw).digest('hex') } }, res);
  return keluar.join('\n');
};
const tik = (s) => (/#m=([\w-]{32})/.exec(s) || [])[1];
const tempah = async (no) => { await wa(no, [6.1201, 102.2301]); return wa(no, [6.1305, 102.2405]); };
const uidToken = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).uid;
const A = '60110000001', B = '60110000002', C = '60110000003', D = '60110000004';
(async () => {
  await db.ref().set(null);
  await flag('waBot', true); await flag('waPlus', true); await db.ref('settings/waBot/mode').set('balas');
  await T('Suis MATI: pautan seperti biasa tanpa tiket; PAUTAN dan callable tertutup', async () => { const s = await tempah(D); expect(/customer\.html\?pk=/.test(s) && !/#m=/.test(s) && !/kata laluan/.test(s), s); expect((await masuk('masuk', 'a'.repeat(32))).sebab === 'tutup', 'tutup'); });
  await flag('masukWa', true); let t1, uidA;
  await T('Lokasi AMBIL + HANTAR → pautan bertiket; DB simpan cincangan sahaja', async () => { const s = await tempah(A); t1 = tik(s); expect(t1, s); expect(/&w=[\w-]+#m=/.test(s) && /15 minit/.test(s), s); expect(!JSON.stringify(await val('wa')).includes(t1), 'tiket mentah disimpan'); });
  await T('semak: nombor bertopeng, tiket belum digunakan', async () => { const a = await masuk('semak', t1), b = await masuk('semak', t1); expect(a.ok && b.ok && a.no === '•••• 0001' && !a.customToken && !JSON.stringify(a).includes(A), JSON.stringify(a)); });
  await T('masuk: 5 permintaan serentak → tepat SATU berjaya', async () => {
    const r = await Promise.all([1, 2, 3, 4, 5].map(() => masuk('masuk', t1))), ok = r.filter((x) => x.ok); expect(ok.length === 1, JSON.stringify(r.map((x) => x.sebab || 'ok')));
    uidA = uidToken(ok[0].customToken); expect(/^wa_[0-9a-f]{26}$/.test(uidA), uidA); const p = await val('customers/' + uidA); expect(p.phone === A && p.phoneVerified === true && p.sahCara === 'wa' && p.name === 'MAK UJI' && p.profileComplete === false, JSON.stringify(p)); expect(await val('customerPhoneIndex/' + A) === uidA, 'indeks'); });
  await T('Tiket yang sudah digunakan / rekaan ditolak', async () => { expect((await masuk('masuk', t1)).sebab === 'tamat', 'guna semula'); expect((await masuk('masuk', 'b'.repeat(32))).sebab === 'tamat', 'rekaan'); expect((await masuk('masuk', '../x')).sebab === 'tamat', 'format'); });
  await T('Tiada peranan lain dicipta; akaun boleh buat pesanan tetapi had tunai kekal', async () => { expect(!(await val('riders/' + uidA)) && !(await val('vendors/' + uidA)), 'peranan');
    const req = { auth: { uid: uidA, token: { firebase: { sign_in_provider: 'custom' } } } }; await guard.beforeOrder(db, req, uidA, 'cash'); await db.ref('orders/ORDUJI01/status').set('baru'); await db.ref('custOrders/' + uidA + '/ORDUJI01').set({ k: 'o', pay: 'cash', at: 1 });
    let e = null; try { await guard.beforeOrder(db, req, uidA, 'cash'); } catch (x) { e = x; } expect(e && e.details.reason === 'NEW_ACCOUNT_CASH_LIMIT', 'had tunai hilang'); });
  await T('Taip PAUTAN → tiket baharu, akaun yang sama', async () => { const s = await wa(A, 'pautan'), t = tik(s); expect(t && t !== t1 && /pk=/.test(s), s); const r = await masuk('masuk', t); expect(r.ok && uidToken(r.customToken) === uidA, 'akaun lain'); });
  await T('Tamat selepas 15 minit', async () => { const t = tik(await wa(A, 'PAUTAN')), k = crypto.createHash('sha256').update('mrk-masuk:' + t).digest('hex'); const l = await val('wa/masuk/' + k + '/luput'); expect(Math.abs(l - Date.now() - 15 * 60e3) < 20e3, 'tempoh'); await db.ref('wa/masuk/' + k + '/luput').set(Date.now() - 1); expect((await masuk('masuk', t)).sebab === 'tamat', 'masih sah'); });
  await T('Nombor milik akaun lain: tiada tiket; tiket lama pun ditolak, akaun tidak dibuka', async () => { const t = tik(await tempah(B)); expect(t, 'tiket'); await db.ref('customers/GOOGLE01').set({ phone: B, phoneVerified: true, name: 'ASAL' }); await db.ref('customerPhoneIndex/' + B).set('GOOGLE01');
    expect((await masuk('semak', t)).sebab === 'akaun' && (await masuk('masuk', t)).sebab === 'akaun', 'dibuka'); expect(await val('customerPhoneIndex/' + B) === 'GOOGLE01', 'indeks diambil'); expect(!(await val('customers/GOOGLE01/via')), 'akaun diubah'); expect(!tik(await wa(B, 'pautan')), 'tiket baharu dikeluarkan'); });
  await T('Akaun disekat / nombor disekat ditolak', async () => { await new Promise((r) => setTimeout(r, 50)); const t = tik(await wa(A, 'pautan')); await db.ref('customers/' + uidA + '/status').set('blocked'); expect((await masuk('masuk', t)).sebab === 'sekat', 'sekat'); await db.ref('customers/' + uidA + '/status').set('active'); });
  await T('Nombor tidak digunakan 180 hari: pemilik baharu tidak melihat akaun lama', async () => { const sid = Object.keys(await val('wa/akaun'))[0]; await db.ref('wa/akaun/' + sid + '/at').set(Date.now() - 181 * 864e5); const r = await masuk('masuk', tik(await wa(A, 'pautan'))); expect(r.ok && uidToken(r.customToken) !== uidA, 'akaun lama dibuka'); expect(!(await val('customers/' + uidA + '/phoneVerified')), 'masih ditanda'); });
  await T('Had 20 tiket sejam: selepas itu pautan biasa', async () => { await tempah(C); let a = 0, b = 0; for (let i = 0; i < 22; i++) (tik(await wa(C, 'pautan')) ? a++ : b++); expect(a <= 20 && b >= 2, a + '/' + b); });
  await T('Pautan kepada Admin tidak mengandungi tiket; wa/* tertutup dalam Rules', async () => { const r = await fn.waPeti.run({ auth: { uid: 'A1', token: ADMIN }, data: { op: 'senarai' }, rawRequest: { headers: {} } }); expect(!/#m=/.test(JSON.stringify(r)), 'tiket bocor'); const q = r.rows.find((x) => x.link && x.phone === C) || r.rows.find((x) => x.link); const z = await fn.waPeti.run({ auth: { uid: 'A1', token: ADMIN }, data: { op: 'pautan', id: q.id }, rawRequest: { headers: {} } }); expect(z.link && !/#m=/.test(z.link), 'pautan');
    const R = JSON.parse(require('fs').readFileSync(__dirname + '/../../database.rules.json', 'utf8')).rules; expect(!R.wa || (R.wa['.read'] !== true && R.wa['.write'] !== true), 'rules'); });
  for (const r of results) console.log(r.join('  ')); const p = results.filter((r) => r[0] === 'PASS').length; console.log('JUMLAH: ' + p + '/' + results.length + ' PASS'); process.exit(p === results.length ? 0 : 1);
})();
