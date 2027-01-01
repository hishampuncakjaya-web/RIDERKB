/* Ujian: 🗑️ Tong Sampah 30 hari (tong.js) melalui callable sebenar — Firebase Emulator sahaja. */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT; process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true', AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();
const fn = require('../index.js'), db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [], T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')]); } };
const sama = (a, b) => require('assert').deepStrictEqual(a, b), val = async (p) => (await db.ref(p).once('value')).val();
const call = (n, uid, data, token) => fn[n].run({ auth: { uid, token: token || { firebase: { sign_in_provider: 'password' } } }, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, re) => { try { await p; } catch (e) { if (!re.test(e.message)) throw new Error('mesej: ' + e.message); return; } throw new Error('tidak ditolak'); };
const S = (u, op, d, tk) => call('tongSampah', u, Object.assign({ op }, d), tk), flag = async (on) => { await call('adminFeatureFlags', 'A1', { set: { tongSampah: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN); await new Promise((r) => setTimeout(r, 900)); };
const M = { n: 'NASI', p: 5, on: true, st: 3, imageUrls: ['https://x.test/a.jpg'] }, R = { name: 'RIDER', wallet: 12.5, approved: true };
(async () => {
  await db.ref().set(null); await db.ref('vmenu/VEND01').set({ m1: { ...M, fs: { id: 'x' } }, m2: M }); await db.ref('riders/RID001').set(R); await db.ref('shops/k1').set({ name: 'KEDAI' });
  await T('Suis MATI: tiada apa dipadam', async () => { await fails(S('VEND01', 'padam', { jenis: 'menu', id: 'm1' }), /belum dibuka/); sama(await val('vmenu/VEND01/m2'), M); });
  await flag(true); let id;
  await T('Vendor padam menu → masuk tong', async () => { id = (await S('VEND01', 'padam', { jenis: 'menu', id: 'm1' })).id; sama(await val('vmenu/VEND01/m1'), null); const r = (await S('VEND01', 'senarai')).rows; sama([r.length, r[0].nama, r[0].hari], [1, 'NASI', 30]); });
  await T('Vendor lain tidak nampak & tidak boleh pulih', async () => { sama((await S('VEND02', 'senarai')).rows, []); await fails(S('VEND02', 'pulih', { id }), /tiada/); });
  await T('Vendor tidak boleh padam Rider / kedai', async () => { await fails(S('VEND01', 'padam', { jenis: 'rider', id: 'RID001' }), /Admin/); await fails(S('VEND01', 'padam', { jenis: '__proto__', id: 'x' }), /Jenis/); await fails(S('VEND01', 'padam', { jenis: 'menu', id: '../x' }), /ID/); });
  await T('Pulih: kembali seperti asal, tanpa Flash Sale lama', async () => { await S('VEND01', 'pulih', { id }); sama(await val('vmenu/VEND01/m1'), M); sama((await S('VEND01', 'senarai')).rows, []); });
  await T('Pulih tidak menimpa data yang wujud', async () => { const k = (await S('VEND01', 'padam', { jenis: 'menu', id: 'm1' })).id; await db.ref('vmenu/VEND01/m1').set({ n: 'BAHARU' }); await fails(S('VEND01', 'pulih', { id: k }), /sudah wujud/); sama(await val('vmenu/VEND01/m1'), { n: 'BAHARU' }); });
  await T('Admin: profil Rider (dengan baki wallet) & kedai pulih tepat', async () => { const a = (await S('A1', 'padam', { jenis: 'rider', id: 'RID001' }, ADMIN)).id, b = (await S('A1', 'padam', { jenis: 'kedai', id: 'k1' }, ADMIN)).id; sama(await val('riders/RID001'), null); await S('A1', 'pulih', { id: a }, ADMIN); await S('A1', 'pulih', { id: b }, ADMIN); sama(await val('riders/RID001'), R); sama(await val('shops/k1'), { name: 'KEDAI' }); });
  await T('Selepas 30 hari: tidak boleh pulih dan dibuang; yang lain kekal', async () => { const k = (await S('VEND01', 'padam', { jenis: 'menu', id: 'm2' })).id; await db.ref('tong/VEND01/' + k + '/luput').set(1); await fails(S('VEND01', 'pulih', { id: k }), /tiada/); await require('../tong')(db, {}).sapu(); sama(Object.keys(await val('tong/VEND01')).length, 1); });
  await T('Suis ditutup semula: item dalam tong masih boleh dipulihkan', async () => { await flag(false); await db.ref('vmenu/VEND01/m1').remove(); const r = (await S('VEND01', 'senarai')).rows; await S('VEND01', 'pulih', { id: r[0].id }); sama((await val('vmenu/VEND01/m1')).n, 'NASI'); });
  for (const r of results) console.log(r.join('  ')); const p = results.filter((r) => r[0] === 'PASS').length; console.log('JUMLAH: ' + p + '/' + results.length + ' PASS'); process.exit(p === results.length ? 0 : 1);
})();
