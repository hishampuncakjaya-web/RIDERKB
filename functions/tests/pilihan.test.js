/* Ujian 🎨 Saiz & Warna Produk — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const now = Date.now();
const r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now - 30 * 864e5 };
const ord = (id, items, extra, total) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items, total, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const PL = [{ n: 'Saiz', o: ['S', 'M', 'L'] }, { n: 'Warna', o: ['Merah', 'Hitam'] }];
const duit = (o) => JSON.stringify([o.sub, o.markup, o.total, Object.values(o.items).map((i) => [i.p, i.cp, i.q])]);
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, wallet: 0, shop: 'Kedai Baju' }, 'vshops/V1': { name: 'Kedai Baju', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { b1: { n: 'Baju Kurung', p: 45, st: 10, on: true, pl: PL }, k1: { n: 'Keropok', p: 5, on: true } }, 'customers/C1': cust, 'settings/finance': { formulaStart: now - 864e5, autoApplyWallet: true } });
  const B3 = { i0: { id: 'b1', q: 3 }, i1: { id: 'k1', q: 1 } }, PIL = { pilih: { b1: [['M', 'Merah'], ['L', 'Hitam'], ['M', 'Merah']] } };
  let asas;
  await T('Suis MATI: pilihan diabaikan, pesanan seperti biasa', async () => { await mk('C1', ord('plOff00001', B3, PIL)); asas = await val('vorders/V1/plOff00001'); expect(asas && !asas.items.i0.pl, JSON.stringify(asas && asas.items)); });
  await flag('pilihanProduk', true);
  await T('Suis HIDUP: pilihan disimpan & dikira; harga, markup dan jumlah SAMA tepat', async () => {
    await mk('C1', ord('plOn000001', B3, PIL)); const o = await val('vorders/V1/plOn000001');
    expect(o.items.i0.pl === '2× M / Merah, 1× L / Hitam', o.items.i0.pl); expect(!o.items.i1.pl, 'item biasa'); expect(duit(o) === duit(asas), duit(o) + ' ≠ ' + duit(asas));
    expect(JSON.stringify(o.payment.amountDue) === JSON.stringify(asas.payment.amountDue), 'amountDue');
  });
  await T('Pilihan rekaan, tidak lengkap atau tidak cukup unit ditolak; tiada pesanan dicipta', async () => {
    await fails(mk('C1', ord('plBad00001', B3, { pilih: { b1: [['XXL', 'Merah'], ['M', 'Merah'], ['M', 'Merah']] } })), 'failed-precondition', /Saiz/);
    await fails(mk('C1', ord('plBad00002', B3, { pilih: { b1: [['M'], ['M', 'Merah'], ['M', 'Merah']] } })), 'failed-precondition', /Warna/);
    await fails(mk('C1', ord('plBad00003', B3, { pilih: { b1: [['M', 'Merah']] } })), 'invalid-argument', /setiap/);
    await fails(mk('C1', ord('plBad00004', B3, { pilih: { b1: 'M' } })));
    for (const i of [1, 2, 3, 4]) expect(!(await val('vorders/V1/plBad0000' + i)), 'dicipta ' + i);
  });
  await T('App versi lama / pesanan berulang (tiada pilihan dihantar) tetap diterima dengan tanda untuk kedai', async () => {
    await mk('C1', ord('plOld00001', B3)); const o = await val('vorders/V1/plOld00001'); expect(/belum dipilih/.test(o.items.i0.pl), o.items.i0.pl); expect(duit(o) === duit(asas), 'duit');
  });
  await T('Cubaan mengubah harga melalui pilihan tidak memberi kesan', async () => {
    await mk('C1', ord('plTip00001', { i0: { id: 'b1', q: 3, p: 0.1, pl: 'percuma' }, i1: { id: 'k1', q: 1 } }, PIL)); const o = await val('vorders/V1/plTip00001'); expect(duit(o) === duit(asas), 'duit'); expect(o.items.i0.pl.startsWith('2× M'), 'pl');
    await fails(mk('C1', ord('plTip00002', B3, PIL, 1)), 'failed-precondition', /Harga/);
  });
  for (const r of results) console.log(r.join(' | '));
  const f = results.filter((r) => r[0] === 'FAIL').length; console.log('JUMLAH SAIZ & WARNA: ' + (results.length - f) + '/' + results.length + ' PASS'); process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
