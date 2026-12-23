/* Ujian 👥 Kad Cop Setia + Siaran Kedai + kunci Bank — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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

const K = (uid, d) => call('kadCop', uid, d);
const S = (uid, d) => call('siaranKedai', uid, d);
const done = async (uid, id) => { for (const a of ['accept', 'check', 'ready', 'complete']) { const x = { orderId: id, action: a }; if (a === 'accept') x.prepMinutes = 15; if (a === 'check') x.item = 'i0'; await call('updateVendorOrderStatus', uid, x); } };
(async () => {
  await db.ref().set(null);
  const up = { 'vendors/V1': { approved: true, wallet: 100, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true }, m2: { n: 'Air', p: 2, on: true } }, 'vendors/V2': { approved: false } };
  for (const c of ['C1', 'C2', 'C3']) up['customers/' + c] = cust;
  await db.ref().update(up);
  await T('Suis MATI: Vendor tidak boleh tetapkan Kad Cop / hantar Siaran', async () => {
    await fails(K('V1', { op: 'vset', n: 5, pct: 20, min: 0 }), 'failed-precondition', /belum diaktifkan/);
    await fails(S('V1', { op: 'hantar', text: 'Promosi hebat hari ini!' }), 'failed-precondition', /belum diaktifkan/);
  });
  await flag('kadCop', true); await flag('siaranKedai', true);
  await T('Kad Cop: had disemak; Vendor belum lulus ditolak', async () => {
    await fails(K('V1', { op: 'vset', n: 3, pct: 20, min: 0 }), 'invalid-argument', /5 hingga 12/);
    await fails(K('V1', { op: 'vset', n: 5, pct: 80, min: 0 }), 'invalid-argument', /10% hingga 50%/);
    await fails(K('V2', { op: 'vset', n: 5, pct: 20, min: 0 }), 'permission-denied');
    const r = await K('V1', { op: 'vset', n: 5, pct: 20, min: 10 }); expect(r.cfg.n === 5 && r.cfg.pct === 20, JSON.stringify(r));
  });
  let reward;
  await T('Pesanan selesai → +1 cop; pesanan kedua hari sama TIDAK dikira (had 1 sehari); belanja < min tidak dikira', async () => {
    await mk('C1', ord('cpOrd0001')); await done('V1', 'cpOrd0001');
    expect((await val('copK/C1/V1/n')) === 1, 'cop1 ' + JSON.stringify(await val('copK/C1/V1')) + ' st=' + (await val('vorders/V1/cpOrd0001/status')));
    await mk('C1', ord('cpOrd0002')); await done('V1', 'cpOrd0002');
    expect((await val('copK/C1/V1/n')) === 1, 'had sehari');
    await mk('C2', ord('cpOrd0003', { i0: { id: 'm2', q: 1 } })); await done('V1', 'cpOrd0003');
    expect(!(await val('copK/C2/V1')), 'belanja kecil dikira');
  });
  await T('Cop ke-5 → baucar PERIBADI 20%: pelanggan lain tidak boleh guna, tidak tersenarai awam, diskaun ditanggung Vendor (markup kekal)', async () => {
    await db.ref('copK/C1/V1').update({ n: 4, day: '2000-01-01' });
    await mk('C1', ord('cpOrd0004')); await done('V1', 'cpOrd0004');
    const k = await val('copK/C1/V1'); reward = Object.keys(k.g || {})[0];
    expect(k.n === 0 && /^COP[A-Z0-9]{7}$/.test(reward), JSON.stringify(k));
    const pub = await call('voucher', null, { op: 'list', v: 'V1' }); expect(!JSON.stringify(pub).includes(reward), 'tersenarai awam');
    await fails(mk('C2', ord('cpOrd0005', null, { voucher: reward })), 'failed-precondition', /peribadi/);
    const lihat = await K('C1', { op: 'kedai', v: 'V1' }); expect(lihat.ganjaran.length === 1 && lihat.ganjaran[0].code === reward, JSON.stringify(lihat));
    const base = await mk('C1', ord('cpOrd0006')); const vb = await val('vorders/V1/cpOrd0006');
    await mk('C1', ord('cpOrd0007', null, { voucher: reward })); const v = await val('vorders/V1/cpOrd0007'); const it = Object.values(v.items)[0];
    expect(it.p === 16 && it.vp === 20 && r2(it.cp - it.p) === r2(Object.values(vb.items)[0].cp - 20), JSON.stringify({ it, b: Object.values(vb.items)[0] }));
    await fails(mk('C1', ord('cpOrd0008', null, { voucher: reward })), 'failed-precondition');
  });
  await T('Siaran: tiada pengikut ditolak; tapisan kandungan; 1 percuma seminggu; Vendor Pro 3', async () => {
    await fails(S('V1', { op: 'hantar', text: 'Promosi hebat hari ini!' }), 'failed-precondition', /pengikut/);
    await db.ref().update({ 'social/followers/V1/C1': now, 'social/followers/V1/C2': now, 'social/followerCount/V1': 2 });
    await fails(S('V1', { op: 'hantar', text: 'Hubungi 0123456789 sekarang' }), 'invalid-argument');
    await fails(S('V1', { op: 'hantar', text: 'pendek' }), 'invalid-argument', /10 aksara/);
    const r = await S('V1', { op: 'hantar', text: 'Kek batik baru siap! Datang cepat 🔥' }); expect(r.pengikut === 2, JSON.stringify(r));
    await fails(S('V1', { op: 'hantar', text: 'Satu lagi promosi minggu ini' }), 'resource-exhausted', /Vendor Pro/);
    const l = await S('V1', { op: 'lihat' }); expect(l.baki === 0 && l.items.length === 1 && l.pengikut === 2, JSON.stringify(l));
    const pub = await S(null, { op: 'kedai', v: 'V1' }); expect(pub.items.length === 1 && /Kek batik/.test(pub.items[0].text), JSON.stringify(pub));
    await db.ref('vendorPro/V1').set({ until: now + 864e5 });
    const l2 = await S('V1', { op: 'lihat' }); expect(l2.had === 3 && l2.baki === 2, JSON.stringify(l2));
  });
  await T('Bank: semasa menunggu semakan, maklumat TIDAK boleh ditukar (dikunci sehingga keputusan)', async () => {
    await call('bankSave', 'C3', { bankCode: 'MBBEMYKL', accountNo: '5123456789', accountName: 'Pelanggan Ujian', confirm: true });
    await fails(call('bankSave', 'C3', { bankCode: 'MBBEMYKL', accountNo: '5123456780', accountName: 'Pelanggan Ujian', confirm: true }), 'failed-precondition', /sedang disemak/);
    expect((await val('bankAccounts/C3/accountNo')) === '5123456789', 'berubah');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH KAD COP + SIARAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
