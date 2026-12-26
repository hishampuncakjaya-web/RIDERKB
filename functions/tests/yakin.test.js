/* Ujian 🏆 Bukti Kepercayaan — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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

(async () => {
  await T('Suis MATI: bukti tidak mendedahkan apa-apa', async () => { await unlock(); const r = await call('yakin', null, { op: 'stat' }); expect((r.data||r).enabled === false, JSON.stringify(r)); });
  await T('Angka di bawah ambang disembunyikan; atas ambang dipaparkan; marketplace tidak berganda; KYC wajib', async () => {
    await flag('buktiPercaya', true); await db.ref('publik/bukti').remove();
    const t = now - 3600e3, V = {}, S = {}, R = {}, K = {}, O = {}, M = {};
    for (let i = 0; i < 12; i++) { V['VEND' + i + 'XX'] = { approved: true }; S['VEND' + i + 'XX'] = { name: 'K' + i }; }
    V.VENDSUSP = { approved: true, suspended: true }; S.VENDSUSP = { name: 'x' };
    for (let i = 0; i < 6; i++) { R['RIDR' + i + 'XX'] = { approved: true }; K['RIDR' + i + 'XX'] = { status: i < 4 ? 'approved' : 'submitted' }; }
    for (let i = 0; i < 20; i++) O['o' + i] = { status: 'selesai', t: { selesai: t } };
    for (let i = 0; i < 15; i++) O['m' + i] = { status: 'selesai', marketplace: { vendorUid: 'VEND0XX' }, t: { selesai: t } };
    for (let i = 0; i < 15; i++) M['v' + i] = { status: 'selesai', updatedAt: t };
    await db.ref().update({ vendors: V, vshops: S, riders: R, kyc: K, orders: O, 'vorders/VEND0XX': M });
    const r = (x => x.data || x)(await call('yakin', null, { op: 'stat' }));
    expect(r.enabled && r.kedai === 12 && r.rider === null && r.pesanan === 35 && r.balasMin === null, JSON.stringify(r));
    expect(r.jaminan && typeof r.jaminan.jaminanTepat === 'boolean', 'jaminan');
    expect(!JSON.stringify(r).match(/uid|phone|komisen|markup/i), 'tiada data dalaman');
  });
  await T('Masa balas: median daripada Chat Admin sebenar (≥5 sampel)', async () => {
    await db.ref('publik/bukti').remove(); const b = now - 864e5, T0 = {};
    for (let i = 0; i < 5; i++) T0['customer_U' + i] = { m: { a: { from: 'user', at: b + i * 1e6 }, a2: { from: 'user', at: b + i * 1e6 + 6e4 }, c: { from: 'admin', at: b + i * 1e6 + (i + 1) * 6e5 } } };
    await db.ref('support/t').set(T0);
    const r = (x => x.data || x)(await call('yakin', null, { op: 'stat' }));
    expect(r.balasMin === 30, 'median ' + r.balasMin);
  });
  await T('Lencana kedai & rider: kedai digantung = tiada; rider hanya untuk pelanggan pesanan itu & KYC lulus', async () => {
    const k1 = (x => x.data || x)(await call('yakin', null, { op: 'kedai', v: 'VEND1XX' })), k2 = (x => x.data || x)(await call('yakin', null, { op: 'kedai', v: 'VENDSUSP' }));
    expect(k1.sah === true && k2.sah === false, 'kedai');
    await db.ref('orders/ordR001').set({ customerUid: 'CUSTX001', riderUid: 'RIDR1XX', status: 'diambil' });
    const r1 = (x => x.data || x)(await call('yakin', 'CUSTX001', { op: 'rider', orderId: 'ordR001' }));
    expect(r1.kyc === true, 'kyc');
    await fails(call('yakin', 'CUSTOTHR', { op: 'rider', orderId: 'ordR001' }), 'permission-denied');
    await db.ref('orders/ordR001/riderUid').set('RIDR5XX');
    expect((x => x.data || x)(await call('yakin', 'CUSTX001', { op: 'rider', orderId: 'ordR001' })).kyc === false, 'kyc belum lulus');
  });
  for (const r of results) console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : ''));
  const p = results.filter(r => r[0] === 'PASS').length; console.log(`JUMLAH BUKTI: ${p}/${results.length} PASS`); process.exit(p === results.length ? 0 : 1);
})();
