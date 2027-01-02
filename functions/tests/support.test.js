/* Ujian CHAT SOKONGAN (Admin ↔ pengguna) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   firebase emulators:exec --only auth,database --project demo-myriderku "node functions/tests/support.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

const fs = require('fs');
const fn = require('../index.js');
const pushLib = require('../push');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: fs.readFileSync(__dirname + '/../index.js', 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/)[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const TOK = (n) => 'fcmToken_' + n + '_' + 'x'.repeat(140);
const SENT = [];
pushLib._setSender(async (m) => { SENT.push(m); return { responses: m.tokens.map(() => ({ success: true })) }; });
const U = (uid, op, d) => call('support', uid, Object.assign({ op }, d || {}));
const A = (op, d) => call('adminSupport', 'A1', Object.assign({ op }, d || {}), ADMIN);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Rider Satu', phone: '0123456789', wallet: 40 }, 'riders/R3': { name: 'Rider Menunggu' },
    'vendors/V1': { approved: true, name: 'Kedai Satu', wallet: 10 },
    'customers/C1': { name: 'Pelanggan Satu' },
    'settings/push/vapidKey': 'B' + 'A'.repeat(86), 'settings/features/pushTelefon': { on: true, by: 'ujian', at: Date.now() },
    'push/u/rider/R1/h1': { t: TOK('r1'), at: Date.now() },
  });

  await T('Tanpa log masuk / peranan salah / tiada akaun peranan itu → ditolak', async () => {
    await fails(call('support', null, { op: 'send', as: 'rider', text: 'hai' }), 'unauthenticated');
    await fails(U('R1', 'send', { as: 'admin', text: 'hai' }), 'invalid-argument');
    await fails(U('C1', 'send', { as: 'rider', text: 'menyamar rider' }), 'permission-denied');
    expect(!(await val('support/t')), 'bilik tercipta walaupun ditolak');
  });
  await T('Bukan Admin tidak boleh guna adminSupport (list/fetch/send)', async () => {
    await fails(call('adminSupport', 'R1', { op: 'list' }), 'permission-denied');
    await fails(call('adminSupport', 'C1', { op: 'fetch', uid: 'R1', role: 'rider' }), 'permission-denied');
    await fails(call('adminSupport', 'V1', { op: 'send', uid: 'R1', role: 'rider', text: 'palsu' }), 'permission-denied');
  });
  await T('Rider hantar mesej → direkod, Admin nampak dalam peti masuk dengan kiraan belum dibaca', async () => {
    const r = await U('R1', 'send', { as: 'rider', text: '  Wallet saya tak berubah  ' }); expect(r.ok && r.id, JSON.stringify(r));
    const l = await A('list'); const row = l.rows.find((x) => x.key === 'rider_R1');
    expect(row && row.unA === 1 && row.name === 'Rider Satu' && row.last === 'Wallet saya tak berubah' && row.lastFrom === 'user' && l.unread === 1, JSON.stringify(l));
  });
  await T('Rider yang BELUM diluluskan tetap boleh menghubungi Pasukan Sokongan MYRIDERKU', async () => {
    const r = await U('R3', 'send', { as: 'rider', text: 'Bila akaun saya diluluskan?' }); expect(r.ok, 'gagal');
  });
  await T('Had kadar: dua mesej terlalu pantas → kedua ditolak', async () => {
    await sleep(900); await U('C1', 'send', { as: 'customer', text: 'Satu' });
    await fails(U('C1', 'send', { as: 'customer', text: 'Dua' }), 'resource-exhausted', /pantas/);
  });
  await T('Admin buka perbualan → mesej dipapar, belum dibaca dikosongkan, maklumat pengguna (nama/telefon) dari profil', async () => {
    const r = await A('fetch', { uid: 'R1', role: 'rider' });
    expect(r.messages.length === 1 && r.messages[0].from === 'user' && r.who.name === 'Rider Satu' && r.who.phone === '0123456789' && r.who.exists, JSON.stringify(r));
    expect((await val('support/t/rider_R1/meta/unA')) === 0, 'unA tidak dikosongkan');
  });
  await T('Admin balas → Rider nampak lencana (peek), push dihantar ke Rider itu sahaja; buka chat → lencana dikosongkan', async () => {
    const r = await A('send', { uid: 'R1', role: 'rider', text: 'Kami sedang semak, terima kasih.' }); expect(r.ok && r.pushed === 1, JSON.stringify(r));
    expect(SENT.length === 1 && SENT[0].tokens[0] === TOK('r1') && /Pasukan Sokongan/.test(SENT[0].data.title) && /sokongan=1/.test(SENT[0].data.url || JSON.stringify(SENT[0])), JSON.stringify(SENT[0]));
    expect((await U('R1', 'peek', { as: 'rider' })).unread === 1, 'peek');
    const f = await U('R1', 'fetch', { as: 'rider' });
    expect(f.messages.length === 2 && f.messages[1].from === 'admin' && f.messages[1].text === 'Kami sedang semak, terima kasih.' && !('by' in f.messages[1]), JSON.stringify(f));
    expect((await U('R1', 'peek', { as: 'rider' })).unread === 0, 'lencana tidak dikosongkan');
  });
  await T('Pengasingan: Customer tidak nampak mesej Rider; Vendor bilik sendiri kosong', async () => {
    const c = await U('C1', 'fetch', { as: 'customer' }); expect(c.messages.every((m) => !/Wallet/.test(m.text)) && c.messages.length === 1, JSON.stringify(c));
    const v = await U('V1', 'fetch', { as: 'vendor' }); expect(v.messages.length === 0, JSON.stringify(v));
  });
  await T('Admin mulakan chat dengan Vendor yang belum pernah mesej; akaun tidak wujud → ditolak', async () => {
    await A('send', { uid: 'V1', role: 'vendor', text: 'Salam, kedai anda telah diluluskan.' });
    const v = await U('V1', 'fetch', { as: 'vendor' }); expect(v.messages.length === 1 && v.messages[0].from === 'admin', JSON.stringify(v));
    await fails(A('send', { uid: 'TIADA123', role: 'vendor', text: 'hai' }), 'not-found');
  });
  await T('Mesej kosong ditolak; mesej panjang dipotong 500 aksara', async () => {
    await fails(A('send', { uid: 'R1', role: 'rider', text: '   ' }), 'invalid-argument');
    await sleep(900); await U('R1', 'send', { as: 'rider', text: 'x'.repeat(900) });
    const f = await A('fetch', { uid: 'R1', role: 'rider' }); expect(f.messages[f.messages.length - 1].text.length === 500, 'tidak dipotong');
  });
  await T('Selesai: Admin tanda selesai → status closed + log audit; mesej baharu pengguna membuka semula', async () => {
    await A('close', { uid: 'R1', role: 'rider' });
    expect((await val('support/t/rider_R1/meta/st')) === 'closed', 'tidak closed');
    const logs = Object.values((await val('adminLogs')) || {}); expect(logs.some((x) => x.type === 'support_close' && x.key === 'rider_R1'), 'tiada log');
    await sleep(900); await U('R1', 'send', { as: 'rider', text: 'Satu lagi soalan' });
    expect((await val('support/t/rider_R1/meta/st')) === 'open', 'tidak dibuka semula');
  });
  await T('Had harian pengguna (60 mesej) dikuatkuasa', async () => {
    const ymd = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10).replace(/-/g, '');
    await db.ref('support/day/' + ymd + '/C1').set(60); await sleep(900);
    await fails(U('C1', 'send', { as: 'customer', text: 'lagi' }), 'resource-exhausted', /sehari/);
  });
  await T('Wang tidak disentuh: wallet Rider & Vendor kekal', async () => {
    expect((await val('riders/R1/wallet')) === 40 && (await val('vendors/V1/wallet')) === 10, 'wallet berubah');
  });
  await T('Rules LIVE (calon V93): klien tidak boleh baca/tulis support/* terus', async () => {
    const rules = fs.readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8');
    const base = `http://${DBHOST}`;
    const put = await fetch(`${base}/.settings/rules.json?ns=${PROJECT}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: rules }); expect(put.ok, 'rules dimuat');
    const rd = await fetch(`${base}/support/t.json?ns=${PROJECT}`); expect(rd.status === 401 || rd.status === 403, 'baca tanpa auth: ' + rd.status);
    const wr = await fetch(`${base}/support/t/rider_R1/m/x.json?ns=${PROJECT}`, { method: 'PUT', body: JSON.stringify({ from: 'admin', text: 'palsu', at: Date.now() }) }); expect(wr.status === 401 || wr.status === 403, 'tulis tanpa auth: ' + wr.status);
  });

  for (const r of results) console.log(r[0] + ' ' + r[1] + (r[2] ? '\n   → ' + r[2] : ''));
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`\nKEPUTUSAN support: ${pass}/${results.length} ${pass === results.length ? 'LULUS' : 'GAGAL'}`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
