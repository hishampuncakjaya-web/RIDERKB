/* Ujian 🔁 Langganan Kedai — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const DAY = 864e5, D0 = Math.floor((now + MYT) / DAY) * DAY - MYT;   // 00:00 MYT hari ini
const DOW = new Date(D0 + DAY + MYT).getUTCDay(), Y = new Date(D0 + DAY + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const tpl = (pay) => ({ vendorUid: 'V1', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: pay || 'cash', total: 1, items: { i0: { id: 'm1', q: 2 } }, notes: '[AMBIL SENDIRI] ' } });
const L = (uid, d, tok) => call('langganan', uid, d, tok);
const jana = () => fn.langgananJana.run({});
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'customers/C1': cust, 'customers/C2': cust, 'vendors/V1': { approved: true, wallet: 100 },
    'vshops/V1': { name: 'Kedai Sarapan', open: true, pre: true, lat: 6.12, lng: 102.23 }, 'vshops/V2': { name: 'Tanpa Pra', open: true }, 'vmenu/V1': { m1: { n: 'Nasi Lemak', p: 4, on: true } },
    'vorders/V1/old0000001': { status: 'selesai', customerUid: 'C1', createdAt: now - DAY, total: 9 }, 'custOrders/C1/old0000001': { k: 'm', v: 'V1', at: now - DAY, pay: 'cash' } });

  await T('Suis MATI: ditolak; on=false; cron tidak buat apa-apa', async () => {
    await fails(L('C1', { op: 'senarai' }), 'failed-precondition', /belum dibuka/);
    expect((await L(null, { op: 'on' })).on === false, 'on');
  });
  await flag('langgananKedai', true); await flag('jadualPesanan', true);
  let sid;
  await T('Cipta: Tunai sahaja; kedai mesti terima pra-pesanan; tetamu ditolak; hari/masa disemak', async () => {
    await fails(L('C1', { op: 'cipta', tpl: tpl('online'), hari: [DOW], masa: '07:30' }), 'invalid-argument', /Tunai/);
    await fails(L('C1', { op: 'cipta', tpl: Object.assign(tpl(), { vendorUid: 'V2' }), hari: [DOW], masa: '07:30' }), 'failed-precondition', /pra-pesanan/);
    await fails(L('C1', { op: 'cipta', tpl: tpl(), hari: [], masa: '07:30' }), 'invalid-argument', /hari/);
    await fails(L('C1', { op: 'cipta', tpl: tpl(), hari: [DOW], masa: '05:00' }), 'invalid-argument', /7:00/);
    await fails(L('C1', { op: 'cipta', tpl: tpl(), hari: [DOW], masa: '07:30' }, { firebase: { sign_in_provider: 'anonymous' } }), 'failed-precondition', /log masuk/);
    const r = await L('C1', { op: 'cipta', tpl: tpl(), hari: [DOW], masa: '07:30' }); sid = r.sub.sid;
    expect(r.ok && r.sub.aktif && /Nasi Lemak/.test(r.sub.item), JSON.stringify(r.sub));
    const st = await val('langgan/C1/' + sid); expect(st.tpl.order.total === undefined && /LANGGANAN/.test(st.tpl.order.notes), 'templat tanpa jumlah klien');
  });
  await T('Cron: cipta pra-pesanan esok melalui aliran biasa (harga pelayan, sched, nota LANGGANAN); idempoten', async () => {
    await unlock(); await jana();
    const id = 'LG' + Y + sid, o = await val('vorders/V1/' + id);
    expect(o && o.status === 'baru' && o.customerUid === 'C1' && o.pay === 'cash' && o.sched && o.sched.at === D0 + DAY + 7.5 * 3600e3, JSON.stringify(o || {}).slice(0, 300));
    expect(o.total === 8 + 2 * Math.max(1, 0.4) && /LANGGANAN/.test(o.notes), 'harga/nota: ' + o.total + ' ' + o.notes);
    expect((await val('langgan/C1/' + sid + '/akhir')).ok === true, 'akhir');
    await unlock(); await jana();
    expect(Object.keys((await val('vorders/V1')) || {}).filter((k) => k.startsWith('LG')).length === 1, 'tiada pendua');
  });
  await T('Langkau tarikh → tiada pesanan; batal langkau OK; jeda → tiada pesanan', async () => {
    await db.ref('vorders/V1/LG' + Y + sid).remove();
    await L('C1', { op: 'langkau', sid, ymd: Y }); await unlock(); await jana();
    expect(!(await val('vorders/V1/LG' + Y + sid)), 'dilangkau');
    await L('C1', { op: 'langkau', sid, ymd: Y, batal: true }); await L('C1', { op: 'jeda', sid }); await unlock(); await jana();
    expect(!(await val('vorders/V1/LG' + Y + sid)), 'dijeda');
    const s = (await L('C1', { op: 'senarai' })).list[0]; expect(!s.aktif && s.langkau.length === 0, JSON.stringify(s));
  });
  await T('3 kegagalan berturut-turut (cth. item dihentikan) → dijeda automatik dengan nota', async () => {
    await L('C1', { op: 'sambung', sid }); await db.ref('vmenu/V1/m1/on').set(false);
    for (let i = 0; i < 3; i++) { await unlock(); await jana(); }
    const s = await val('langgan/C1/' + sid); expect(s.aktif === false && s.gagal === 3 && /Dijeda automatik/.test(s.nota), JSON.stringify(s).slice(0, 300));
    await db.ref('vmenu/V1/m1/on').set(true);
  });
  await T('Orang lain tidak boleh ubah; had 3 aktif; henti memadam', async () => {
    await fails(L('C2', { op: 'jeda', sid }), 'not-found');
    for (let i = 0; i < 3; i++) await L('C1', { op: 'cipta', tpl: tpl(), hari: [1], masa: '08:00' });
    await fails(L('C1', { op: 'cipta', tpl: tpl(), hari: [1], masa: '08:00' }), 'resource-exhausted');
    await L('C1', { op: 'henti', sid }); expect(!(await val('langgan/C1/' + sid)) && !(await val('langganIdx/' + sid)), 'henti');
  });

  await flag('langgananKedai', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH LANGGANAN KEDAI: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
