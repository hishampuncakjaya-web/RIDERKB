/* Ujian 🏆 Waktu Solat — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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


const solatM = require('../solat.js');
const MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dstr = (t) => { const x = new Date(t + 8 * 36e5); return String(x.getUTCDate()).padStart(2, '0') + '-' + MO[x.getUTCMonth()] + '-' + x.getUTCFullYear(); };
let hits = 0, gagal = false;
const fakeFetch = async (u) => { hits++; if (gagal) throw new Error('rangkaian'); expect(/zone=KTN01/.test(u) && /e-solat\.gov\.my/.test(u), 'url ' + u);
  return { ok: true, json: async () => ({ status: 'OK!', zone: 'KTN01', prayerTime: [0, 1, 2].map((i) => ({ hijri: '1448-07-16', date: dstr(now + i * 864e5), imsak: '05:54:00', fajr: '06:04:00', syuruk: '07:16:00', dhuhr: '13:13:00', asr: '16:35:00', maghrib: '19:06:00', isha: '20:21:00' })) }) }; };
(async () => {
  await T('Suis MATI: tiada data & tiada panggilan JAKIM', async () => { const r = await call('solat', null, { op: 'hari', zone: 'KTN01' }); expect((r.data||r).enabled === false, JSON.stringify(r)); });
  const feat = { isOn: async (k) => k === 'waktuSolat' };
  const M = solatM(db, { feat, fetch: fakeFetch });
  await T('Zon tidak sah ditolak (elak cache sampah)', async () => { await fails(M.api.solat({ data: { op: 'hari', zone: 'XXX99' } }), 'invalid-argument'); });
  await T('Data JAKIM dihurai; cache mingguan → panggilan kedua tidak ke JAKIM', async () => {
    await db.ref('publik/solat').remove(); hits = 0;
    const a = await M.api.solat({ data: { op: 'hari', zone: 'ktn01' } });
    expect(a.ok && a.hari.subuh === '06:04' && a.hari.maghrib === '19:06' && a.hari.hijri === '1448-07-16' && a.esok && a.sumber === 'e-Solat JAKIM', JSON.stringify(a));
    await M.api.solat({ data: { op: 'hari', zone: 'KTN01' } }); expect(hits === 1, 'hits ' + hits);
  });
  await T('JAKIM gagal → fail-closed dengan mesej, tiada data rekaan; tidak cuba semula dalam 10 minit', async () => {
    await db.ref('publik/solat').remove(); gagal = true; hits = 0;
    const r = await M.api.solat({ data: { op: 'hari', zone: 'KTN01' } }); expect(r.enabled && r.ok === false && /JAKIM/.test(r.msg) && !r.hari, JSON.stringify(r));
    const h1 = hits; expect(h1 >= 1 && h1 <= 3, 'hits ' + h1);   // JAKIM + sandaran waktusolat (1–2 bulan)
    await M.api.solat({ data: { op: 'hari', zone: 'KTN01' } }); expect(hits === h1, 'cuba semula dalam 10 minit: hits ' + hits); gagal = false;
  });
  for (const r of results) console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  const p = results.filter(r => r[0] === 'PASS').length; console.log(`JUMLAH SOLAT: ${p}/${results.length} PASS`); process.exit(p === results.length ? 0 : 1);
})();
