/* Ujian 🎁 E-baucar Hadiah — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const E = (uid, d, tok) => call('ebaucar', uid, d, tok);
const ord = (id, items, extra, pay) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: pay || 'online', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const r2 = (n) => Math.round(n * 100) / 100;
(async () => {
  await db.ref().set(null);
  const up = { 'vendors/V1': { approved: true, wallet: 100, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vendors/V2': { approved: true, wallet: 100 }, 'vshops/V2': { name: 'Kedai Lain', open: true, lat: 6.12, lng: 102.23 }, 'vmenu/V2': { m1: { n: 'Roti', p: 5, on: true } },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'publicConfig/payment': { bank: 'Bank Ujian', acc: '000111', name: 'MYRIDERKU' } };
  for (const c of ['C1', 'C2', 'C3']) up['customers/' + c] = cust;
  await db.ref().update(up);
  await T('Suis MATI: ditolak', async () => { await fails(E('C1', { op: 'cipta', nilai: 50, untuk: 'Ali' }), 'failed-precondition', /belum dibuka/); });
  await flag('ebaucarHadiah', true);
  let k;
  await T('Beli: nilai disemak; caj 5%; kedai tertentu; resit → semak; Pasukan sahkan jumlah tepat → aktif + ledger', async () => {
    await fails(E('C1', { op: 'cipta', nilai: 77, untuk: 'Ali' }), 'invalid-argument', /nilai/);
    const r = await E('C1', { op: 'cipta', nilai: 50, untuk: 'Siti', ucapan: 'Selamat hari jadi!', v: 'V1' }); k = r.kod;
    expect(/^EB[A-Z0-9]{10}$/.test(k) && r.bayar === 52.5 && r.caj === 2.5, JSON.stringify(r));
    await fails(E('C2', { op: 'tuntut', kod: k }), 'failed-precondition', /belum aktif/);
    await fails(E('C1', { op: 'resit', kod: k, ruj: '12' }), 'invalid-argument', /rujukan/);
    await E('C1', { op: 'resit', kod: k, ruj: 'REF12345' });
    await fails(E('C1', { op: 'a_sahkan', kod: k, jumlah: 52.5 }), 'permission-denied');
    const L1 = await call('ebaucar', 'ADM', { op: 'a_senarai' }, ADMIN);
    expect(L1.list.length === 1 && L1.list[0].kod === k, JSON.stringify(L1).slice(0, 200));
    await fails(call('ebaucar', 'ADM', { op: 'a_sahkan', kod: k, jumlah: 50 }, ADMIN), 'failed-precondition', /tepat/);
    await call('ebaucar', 'ADM', { op: 'a_sahkan', kod: k, jumlah: 52.5 }, ADMIN);
    const e = await val('ebc/' + k), led = await val('ledger/EB_' + k + '__ebaucar_in');
    expect(e.status === 'aktif' && e.tamat > now && led && led.amountSen === 5250, 'aktif/ledger');
  });
  await T('Tuntut: pembeli tidak boleh; penerima terikat; akaun lain ditolak; tetamu ditolak', async () => {
    await fails(E('C1', { op: 'tuntut', kod: k }), 'failed-precondition', /pembeli/);
    await fails(E('C3', { op: 'tuntut', kod: k }, { firebase: { sign_in_provider: 'anonymous' } }), 'failed-precondition', /log masuk/);
    const r = await E('C2', { op: 'tuntut', kod: k }); expect(r.saya === 'penerima' && r.baki === 50 && r.ucapan === 'Selamat hari jadi!', JSON.stringify(r));
    await fails(E('C3', { op: 'tuntut', kod: k }), 'failed-precondition', /akaun lain/);
    const pub = await E(null, { op: 'lihat', kod: k }); expect(pub.kod === null && pub.bayar === undefined, 'awam tiada maklumat bayaran');
  });
  await T('Tebus: pesanan online terus DIBAYAR, harga & markup biasa, baki ditolak; kedai lain/Tunai/bukan pemilik ditolak', async () => {
    await fails(mk('C3', ord('ebOrd0001', null, { ebc: k })), 'failed-precondition', /bukan milik/);
    await fails(mk('C2', ord('ebOrd0002', null, { ebc: k }, 'cash')), 'failed-precondition', /online/);
    await fails(mk('C2', Object.assign(ord('ebOrd0003', null, { ebc: k }), { vendorUid: 'V2' })), 'failed-precondition', /hanya untuk/);
    const r = await mk('C2', ord('ebOrd0004', { i0: { id: 'm1', q: 2 } }, { ebc: k }));
    const o = await val('vorders/V1/ebOrd0004');
    expect(r.ebaucar && o.paymentStatus === 'paid' && !o.payHold && o.payment.status === 'verified_ebaucar' && o.total === 44, JSON.stringify(o).slice(0, 300));
    expect(!(await val('payQueue/ebOrd0004')) && (await val('ledger/ebOrd0004__ebaucar_use')).amountSen === 4400, 'payQueue/ledger');
    expect((await E('C2', { op: 'lihat', kod: k })).baki === 6, 'baki 6');
  });
  await T('Baki tidak cukup → ditolak tanpa kesan; pesanan ditolak kedai → baki dipulangkan', async () => {
    await fails(mk('C2', ord('ebOrd0005', null, { ebc: k })), 'failed-precondition', /tidak mencukupi/);
    expect(!(await val('vorders/V1/ebOrd0005')) && !(await val('ebc/' + k + '/guna/ebOrd0005')), 'tiada kesan');
    await db.ref('vorders/V1/ebOrd0004/status').set('ditolak');
    expect((await E('C2', { op: 'lihat', kod: k })).baki === 50, 'baki dipulangkan');
  });
  await T('Tamat tempoh → tebus ditolak; saya senarai pembeli & penerima', async () => {
    const s1 = await E('C1', { op: 'saya' }), s2 = await E('C2', { op: 'saya' });
    expect(s1.list[0].saya === 'pembeli' && s1.list[0].bayar === 52.5 && s2.list[0].saya === 'penerima', 'saya');
    await db.ref('ebc/' + k + '/tamat').set(now - 1000);
    await fails(mk('C2', ord('ebOrd0006', null, { ebc: k })), 'failed-precondition', /tamat/);
  });
  await flag('ebaucarHadiah', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH E-BAUCAR: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
