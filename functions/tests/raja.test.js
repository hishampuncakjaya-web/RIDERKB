/* Ujian 🏆 Raja Jemput — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const now = Date.now(), r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };

const R = (uid, d, tok) => call('rajaJemput', uid, d || { op: 'board' }, tok);
const fresh = () => db.ref('raja/cache').remove().then(() => db.ref('raja/lock').remove());
const T0 = Date.now();
const done = (cu, t) => ({ status: 'selesai', customerUid: cu, createdAt: t, t: { selesai: t } });
(async () => {
  await db.ref().set(null);
  const up = {
    'customers/U1/name': 'Hakim Rahman', 'customers/U2/name': 'Siti Aminah', 'customers/U3/name': 'Ali',
    // U1 bawa VA (Kedai Dicari, poskod 16100) & VB (Affiliate) ; U2 bawa VC (Affiliate) ; VD: hanya pesanan sendiri penjemput (tidak layak) ; VE: belum lulus
    'grow/cand/c1': { name: 'Kedai A', status: 'aktif', vendorUid: 'VA', scoutBy: 'U1', pc: '16100', town: 'Kota Bharu' },
    'referrals/U1/VB': { role: 'vendor', status: 'active', at: T0 }, 'referrals/U2/VC': { role: 'vendor', status: 'active', at: T0 },
    'referrals/U3/VD': { role: 'vendor', at: T0 }, 'referrals/U3/VE': { role: 'vendor', at: T0 }, 'referrals/U3/VF': { role: 'vendor', at: T0, flags: ['ip'] },
    'vshops/VB/addr': 'Jalan Hospital, 16150 Kubang Kerian' };
  for (const v of ['VA', 'VB', 'VC', 'VD', 'VF']) up['vendors/' + v] = { approved: true, name: 'Kedai ' + v };
  up['vendors/VE'] = { approved: false };
  up['vorders/VA/o1'] = done('C9', T0 - 1000); up['vorders/VB/o1'] = done('C9', T0 - 500); up['vorders/VC/o1'] = done('C8', T0 - 2000);
  up['vorders/VD/o1'] = done('U3', T0); up['vorders/VE/o1'] = done('C9', T0); up['vorders/VF/o1'] = done('C9', T0);
  await db.ref().update(up);
  await T('Suis MATI: papan tidak dipaparkan', async () => { expect((await R(null)).enabled === false, 'enabled'); });
  await flag('rajaJemput', true);
  await T('Kiraan sebenar: hanya kedai lulus + pesanan selesai oleh pelanggan lain; fraud/belum lulus/pesanan sendiri ditolak', async () => {
    const r = await R('U1'); const w = r.week;
    expect(w.length === 2 && w[0].n === 'Hakim R.' && w[0].week === 2 && w[1].n === 'Siti A.' && w[1].week === 1, JSON.stringify(w));
    expect(!JSON.stringify(r).includes('U3') && !JSON.stringify(r).includes('"uid"'), 'uid/U3 bocor');
    expect(r.me.rank === 1 && r.me.week === 2 && r.me.all === 2, JSON.stringify(r.me));
  });
  await T('🚩 Pembuka Kawasan: penjemput kedai layak pertama dalam poskod (Kedai Dicari & alamat)', async () => {
    const pb = await val('raja/pembuka'); expect(pb['16100'].uid === 'U1' && pb['16150'].uid === 'U1', JSON.stringify(pb));
    const me = (await R('U1')).me; expect(me.pembuka.length === 2 && /16100 Kota Bharu/.test(me.pembuka.join()), JSON.stringify(me));
  });
  await T('⚠️ Dipintas: U1 jatuh ke #2 → notifikasi sekali sehari; U2 naik tiada notifikasi', async () => {
    const up2 = {}; for (const v of ['VG', 'VH']) { up2['vendors/' + v] = { approved: true }; up2['referrals/U2/' + v] = { role: 'vendor', at: T0 }; up2['vorders/' + v + '/o1'] = done('C7', T0); }
    await db.ref().update(up2); await fresh();
    const r = await R('U2'); expect(r.week[0].n === 'Siti A.' && r.week[0].week === 3 && r.me.rank === 1, JSON.stringify(r.week));
    const n1 = Object.values((await val('social/notif/U1')) || {}); expect(n1.length === 1 && /dipintas oleh Siti A\..*#2/.test(n1[0].text), JSON.stringify(n1));
    expect(!(await val('social/notif/U2')), 'U2 tidak patut dapat notifikasi');
    await db.ref('raja/rank').remove(); await db.ref('raja/rank/' + 0).set(null);
    await fresh(); await R('U1'); expect(Object.values((await val('social/notif/U1')) || {}).length === 1, 'notifikasi berulang hari sama');
  });
  await T('Saya belum ada kedai: kedudukan kosong + sasaran untuk masuk papan', async () => {
    const me = (await R('U9')).me; expect(me.rank === null && me.week === 0 && me.perlu >= 1, JSON.stringify(me));
  });
  await T('Muat semula cache hanya Admin', async () => {
    await fails(R('U1', { op: 'refresh' }), 'permission-denied');
    expect((await R('A1', { op: 'refresh' }, ADMIN)).enabled === true, 'admin');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH RAJA JEMPUT: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
