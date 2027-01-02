/* Ujian 🗺️ Penjaga Tersekat — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const P = (uid, data, tok) => call('penjaga', uid, data, tok);
const sentPush = { admin: [], user: [] };
const pj = require('../penjaga')(db, (req) => req.auth.uid, () => true, { feat: { isOn: async () => true }, push: { toAdmins: async (m) => { sentPush.admin.push(m); return { sent: 1 }; }, toUser: async (u, r, m) => { sentPush.user.push([u, r.join('+'), m]); return { sent: 1 }; } } });
(async () => {
  await db.ref().set(null);
  const seed = {
    'riders/RID001': { name: 'Rider Kunci', approved: true, wallet: 50, walletReserved: 30 },          // 20 aktif + 10 tersangkut
    'riders/RID002': { name: 'Rider Betul', approved: true, wallet: 40, walletReserved: 15 },          // 15 aktif (betul)
    'vendors/VEN001': { name: 'Vendor Kunci', shop: 'Kedai Kunci', wallet: 20, walletReserved: 4 },   // tiada pesanan aktif
    'orders/ordA00001': { status: 'diambil', riderUid: 'RID001', pay: 'cash', walletReservedBy: 'RID001', walletReservedAmount: 20, ref: 'RKB-A1', createdAt: now - 5 * H, t: { diterima: now - 5 * H, diambil: now - 4 * H } },
    'orders/ordB00001': { status: 'selesai', riderUid: 'RID001', pay: 'cash', walletReservedBy: 'RID001', walletReservedAmount: 10, ref: 'RKB-B1', createdAt: now - 9 * H },  // selesai tetapi kunci tidak dilepaskan
    'orders/ordC00001': { status: 'diterima', riderUid: 'RID002', pay: 'cash', walletReservedBy: 'RID002', walletReservedAmount: 15, ref: 'RKB-C1', createdAt: now - 30 * 60e3, t: { diterima: now - 20 * 60e3 } },
    'orders/ordD00001': { status: 'baru', payHold: true, customerUid: 'CUS001', ref: 'RKB-D1', createdAt: now - 2 * H, payment: { status: 'proof_submitted', amountDue: 12, proof: { at: now - H } } },
    'withdrawals/wd1': { uid: 'RID002', role: 'rider', amountSen: 5000, status: 'requested', createdAt: now - 50 * H },
    'withdrawals/wd2': { uid: 'RID002', role: 'rider', amountSen: 3000, status: 'requested', createdAt: now - 2 * H },
    'withdrawals/wd3': { uid: 'VEN001', role: 'vendor', amountSen: 9000, status: 'approved', createdAt: now - 99 * H, approvedAt: now - 80 * H },
    'bankAccounts/VEN001': { bankCode: 'MBB', accountNo: '1234567890', accountName: 'VENDOR', status: 'pending', updatedAt: now - 73 * H },
    'kycQueue/RID002': now - 10 * H,
    'refundQueue/pay1': { state: 'needed', uid: 'CUS001', amountSen: 2550, ref: 'RKB-Z9', reason: 'Dibayar selepas batal', at: now - 60 * H },
    'vorders/VEN001/ordV00001': { status: 'diterima', ref: 'KDI-V1', customerUid: 'CUS001', createdAt: now - 20 * H },
    'vorders/VEN001/ordV00002': { status: 'baru', ref: 'KDI-V2', createdAt: now - 20 * H, sched: { at: now + 5 * H } },
  };
  await db.ref().update(seed);
  const money0 = JSON.stringify(await val('riders')) + JSON.stringify(await val('vendors')) + JSON.stringify(await val('withdrawals')) + JSON.stringify(await val('orders'));
  let items;
  await T('Imbasan mengesan perkara melepasi had masa sahaja (pengeluaran 50j ya, 2j tidak; KYC 10j tidak; pra-pesanan tidak)', async () => {
    items = await pj.scan(now);
    const k = items.map((x) => x.key);
    expect(k.includes('wd_req:wd1') && !k.includes('wd_req:wd2') && k.includes('wd_app:wd3') && k.includes('bank:VEN001') && !k.includes('kyc:RID002'), k.join(','));
    expect(k.includes('refund:pay1') && k.includes('proof:ordD00001') && k.includes('order:ordA00001') && !k.includes('order:ordC00001'), k.join(','));
    expect(k.includes('vorder:VEN001_ordV00001') && !k.includes('vorder:VEN001_ordV00002'), 'vorder');
  });
  await T('Kunci wallet: Rider RM10 tersangkut (pesanan selesai tidak dilepaskan) & Vendor RM4 dikesan; Rider yang betul tidak', async () => {
    const r = items.find((x) => x.key === 'lock_r:RID001'), v = items.find((x) => x.key === 'lock_v:VEN001');
    expect(r && r.amount === 10 && r.sev === 'crit' && v && v.amount === 4 && !items.some((x) => x.key === 'lock_r:RID002'), JSON.stringify([r, v]));
  });
  await T('Susunan: kritikal dahulu', async () => { const i = items.findIndex((x) => x.sev !== 'crit'); expect(items.slice(i).every((x) => x.sev !== 'crit'), 'susunan'); });
  await T('Callable Admin sahaja; bukan Admin ditolak', async () => {
    await fails(P('RID002', { op: 'senarai' }), 'permission-denied');
    const r = await P('A1', { op: 'senarai' }, ADMIN);
    expect(r.items.length === items.length && r.crit >= 5 && r.rules.wd_req.h === 48, JSON.stringify({ n: r.n, c: r.crit }));
  });
  await T('Tunda wajib catatan, direkod audit, perkara disembunyikan dari kiraan aktif', async () => {
    await fails(P('A1', { op: 'tunda', key: 'bank:VEN001', note: 'ok' }, ADMIN), 'invalid-argument', /Catatan wajib/);
    await P('A1', { op: 'tunda', key: 'bank:VEN001', note: 'Sudah hubungi vendor, tunggu salinan penyata', hours: 24 }, ADMIN);
    const r = await P('A1', { op: 'senarai' }, ADMIN), b = r.items.find((x) => x.key === 'bank:VEN001');
    expect(b.snoozed && /penyata/.test(b.snoozed.note) && r.n === items.length - 1, JSON.stringify(b));
    expect(Object.values(await val('adminAudit')).some((x) => x.action === 'penjaga_tunda' && x.ref === 'bank:VEN001'), 'audit');
  });
  await T('Admin Pro → Perlu Tindakan: kad "Penjaga Tersekat" (merah) di atas', async () => {
    const ov = await call('adminOverview', 'A1', {}, ADMIN);
    expect(ov.actions[0].k === 'stuck' && ov.actions[0].sev === 'crit' && /kritikal/.test(ov.actions[0].label), JSON.stringify(ov.actions[0]));
  });
  await flag('penjagaTersekat', true);
  await T('Pengguna nampak status permohonan sendiri sahaja (Rider: 2 pengeluaran + KYC; satu lewat)', async () => {
    const r = await P('RID002', { op: 'saya', role: 'rider' });
    expect(r.list.length === 3 && r.list.filter((x) => x.late).length === 1 && r.list.every((x) => x.label && x.dueAt) && !JSON.stringify(r).includes('VEN001'), JSON.stringify(r.list));
    const c = await P('CUS001', { op: 'saya', role: 'customer' });
    expect(c.list.length === 1 && c.list[0].cat === 'refund' && c.list[0].late === false, JSON.stringify(c.list));
  });
  await T('Cron: push Admin SEKALI untuk perkara kritikal baharu; pengguna dimaklumkan SEKALI bila lewat', async () => {
    const a = await pj.api.scheduled();
    expect(a.adminPush === 1 && sentPush.admin.length === 1 && /kritikal/.test(sentPush.admin[0].body), JSON.stringify(a));
    const who = sentPush.user.map((x) => x[0] + '/' + x[1]).sort().join(',');
    expect(who === 'RID002/rider,VEN001/rider+vendor+customer,VEN001/vendor' && !/RM/.test(sentPush.user[0][2].body), who);
    const b = await pj.api.scheduled();
    expect(b.adminPush === 0 && b.userPush === 0 && sentPush.admin.length === 1, JSON.stringify(b));
  });
  await T('BACA SAHAJA: wallet, kunci, pengeluaran & pesanan tidak berubah langsung', async () => {
    const money1 = JSON.stringify(await val('riders')) + JSON.stringify(await val('vendors')) + JSON.stringify(await val('withdrawals')) + JSON.stringify(await val('orders'));
    expect(money0 === money1, 'berubah!');
  });
  await flag('penjagaTersekat', false);
  await T('Suis MATI: status pengguna kosong', async () => { const r = await P('RID002', { op: 'saya', role: 'rider' }); expect(r.off && !r.list.length, 'off'); });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH PENJAGA TERSEKAT: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
