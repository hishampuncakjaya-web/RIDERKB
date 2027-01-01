/* Ujian: 💬 Status balasan Peti Masuk WhatsApp + 💸 amaran wang tersangkut (penjaga.js) melalui index.js & webhook sebenar — Firebase Emulator sahaja. */
'use strict';
const fs = require('fs');
const PROJECT = 'demo-myriderku', crypto = require('crypto');
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT; process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'token-uji', WA_PHONE_NUMBER_ID: '123', WA_VERIFY_TOKEN: 'x', WA_APP_SECRET: 'rahsia-ujian', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();
let nm = 0; const keluar = []; const f0 = global.fetch;
global.fetch = async (u, o) => { if (/graph\.facebook\.com/.test(String(u))) { const b = JSON.parse((o && o.body) || '{}'); keluar.push((b.text && b.text.body) || JSON.stringify(b)); return { ok: true, status: 200, json: async () => ({ messages: [{ id: 'wamid.A' + (++nm) }] }), text: async () => '{}' }; } return f0(u, o); };
const fn = require('../index.js'), guard = require('../lib/custguard');
const db = require('firebase-admin/database').getDatabase();
const ADMIN = { email: /const ADMIN_EMAIL = "([^"]+)"/.exec(require('fs').readFileSync(__dirname + '/../index.js', 'utf8'))[1], email_verified: true };
const results = [], T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const EMAIL = { firebase: { sign_in_provider: 'password' } }, ANON = { firebase: { sign_in_provider: 'anonymous' } };
const call = (n, uid, data, token) => fn[n].run({ auth: { uid, token: token || EMAIL }, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, re) => { try { await p; } catch (e) { if (!re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('tidak ditolak'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = async (k, on) => { await call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN); await new Promise((r) => setTimeout(r, 900)); };
let n = 0;
const wa = async (from, text, palsu) => {
  const raw = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account', entry: [{ changes: [{ value: { contacts: [{ profile: { name: 'UJI' } }], messages: [{ id: 'm' + (++n), from, type: 'text', text: { body: text } }] } }] }] }));
  let st = 200; const res = { status: (s) => { st = s; return res; }, send: () => res, json: () => res, end: () => res, set: () => res, sendStatus: (s) => { st = s; return res; } };
  keluar.length = 0;
  await fn.waHook({ method: 'POST', rawBody: raw, query: {}, headers: { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', palsu ? 'lain' : 'rahsia-ujian').update(raw).digest('hex') } }, res);
  return { st, t: keluar.join('\n') };
};

const status = async (id, st) => { const raw = Buffer.from(JSON.stringify({ entry: [{ changes: [{ value: { statuses: [{ id, status: st, errors: st === 'failed' ? [{ title: 'gagal uji' }] : undefined }] } }] }] })); const res = { status: () => res, send: () => res };
  await fn.waHook({ method: 'POST', rawBody: raw, query: {}, headers: { 'x-hub-signature-256': 'sha256=' + crypto.createHmac('sha256', 'rahsia-ujian').update(raw).digest('hex') } }, res); };
const P1 = '60110000001', peti = (op, d) => call('waPeti', 'A1', Object.assign({ op }, d), ADMIN), baris = async () => (await peti('senarai')).rows[0];
const H = 3600e3, now = Date.now();
(async () => {
  await db.ref().set(null); await flag('waBot', true); let id, mid;
  await T('Aduan masuk: perlu dibalas', async () => { await wa(P1, 'saya nak buat aduan kepada admin'); const q = await baris(); id = q.id; expect(q.ho === true && !q.bl, JSON.stringify(q)); });
  await T('Balas dari Admin: direkod & tanda dihantar', async () => { const r = await peti('balas', { id, teks: 'Baik' }); expect(r.ok, r.why); mid = 'wamid.A' + nm; const q = await baris(), b = Object.values(q.bl)[0]; expect(!q.ho && b.teks === 'Baik' && b.st === 'sent', JSON.stringify(q)); });
  await T('Status Meta: sampai → dibaca, tidak berundur', async () => { await status(mid, 'delivered'); expect(Object.values((await baris()).bl)[0].st === 'delivered', 'sampai'); await status(mid, 'read'); await status(mid, 'delivered'); expect(Object.values((await baris()).bl)[0].st === 'read', 'baca'); });
  await T('Status mesej bot / tidak dikenali diabaikan', async () => { await status('wamid.LAIN', 'read'); expect(Object.keys((await baris()).bl).length === 1, 'berubah'); });
  await T('Pelanggan mesej lagi: at2 lebih baharu daripada balasan, perlu dibalas semula', async () => { await new Promise((r) => setTimeout(r, 30)); await wa(P1, 'admin, saya ada aduan lagi'); const q = await baris(), b = Object.values(q.bl)[0]; expect(q.ho === true && q.at2 > b.t, JSON.stringify(q)); });
  await T('"Saya sudah balas": ditanda tanpa menghantar mesej', async () => { keluar.length = 0; await peti('sudah', { id }); const q = await baris(); expect(!q.ho && Object.values(q.bl).some((x) => x.luar) && !keluar.length, JSON.stringify(q)); });
  await T('Balasan gagal: kembali perlu dibalas', async () => { await peti('balas', { id, teks: 'Lagi' }); await status('wamid.A' + nm, 'failed'); const q = await baris(); expect(q.ho === true && /gagal uji/.test(q.err), JSON.stringify(q)); });
  await T('Mesej panjang tidak dipotong; mesej terbaru kekal', async () => { await wa(P1, 'aduan kepada admin ' + 'a '.repeat(600) + 'HUJUNG1'); expect(/HUJUNG1/.test((await baris()).n), 'terpotong'); for (let i = 0; i < 3; i++) await wa(P1, 'aduan kepada admin ' + 'b '.repeat(600) + 'AKHIR' + i); const q = await baris(); expect(/AKHIR2/.test(q.n) && q.n.length <= 3001, q.n.length); });
  await T('Bukan Admin ditolak', () => fails(call('waPeti', 'U1', { op: 'sudah', id }), /Admin/));

  /* 💸 wang tersangkut */
  const o = (x) => Object.assign({ status: 'selesai', riderUid: 'RID001', pay: 'cash', price: 5, ref: 'R', createdAt: now - 3 * H, t: { selesai: now - 2 * H } }, x), led = (x) => Object.assign({ at: now - 2 * H, kind: 'k', account: 'platform', amountSen: 100, status: 'recorded' }, x), to = { path: 'riders/RID001', field: 'wallet' };
  await db.ref().update({ 'settings/finance': { formulaStart: now - 50 * H }, 'riders/RID001': { name: 'R', wallet: 7 }, 'vendors/VEN001': { name: 'V', wallet: 3 },
    'payments/payBaik': { uid: 'RID001', role: 'rider', purpose: 'topup', status: 'paid', amountSen: 2000, paidAt: now - 2 * H }, 'ledger/payBaik__topup': led({ status: 'applied', applyTo: to }), 'ledger/payBaik__payment_in': led({}),
    'payments/payHilang': { uid: 'RID001', role: 'rider', purpose: 'topup', status: 'paid', amountSen: 3000, paidAt: now - 2 * H },
    'payments/paySeparuh': { uid: 'RID001', role: 'rider', purpose: 'topup', status: 'paid', amountSen: 3000, paidAt: now - 2 * H }, 'ledger/paySeparuh__topup': led({ status: 'applying', applyTo: to }),
    'payments/payPesan': { uid: 'C1', purpose: 'order', orderId: 'ordX', status: 'paid', amountSen: 500, paidAt: now - 2 * H },
    'payments/payBaru': { uid: 'RID001', role: 'rider', purpose: 'topup', status: 'paid', amountSen: 3000, paidAt: now - 60e3 },
    'payments/payTunggu': { uid: 'RID001', role: 'rider', purpose: 'topup', status: 'pending', amountSen: 3000, createdAt: now - 9 * H },
    'orders/ordSiap01': o({ settlement: { version: 1, at: now - 2 * H, autoApplied: true } }), 'ledger/ordSiap01__rider_commission_due': led({ status: 'applied', applyTo: to }),
    'orders/ordTiada1': o({}), 'orders/ordSangkut': o({ settlement: { version: 1, at: now - 2 * H, autoApplied: true } }), 'ledger/ordSangkut__rider_commission_due': led({ applyTo: to }),
    'orders/ordLama01': o({ createdAt: now - 60 * H }), 'orders/ordBatal1': o({ status: 'batal' }), 'orders/ordTahan1': o({ settleHold: { at: now - H } }),
    'vorders/VEN001/vorTiada1': { status: 'selesai', createdAt: now - 3 * H, pay: 'cash' }, 'vorders/VEN001/vorSiap01': { status: 'selesai', createdAt: now - 3 * H, settlement: { version: 1 } } });
  const sebelum = JSON.stringify([await val('riders'), await val('vendors'), await val('ledger'), await val('payments'), await val('orders'), await val('vorders')]);
  const S = (await call('penjaga', 'A1', { op: 'senarai' }, ADMIN)).items, k = (c) => S.filter((x) => x.cat === c).map((x) => x.id).sort().join();
  await T('Topup / bayaran tersangkut dikesan, yang baik dan yang baru tidak', async () => expect(k('bayar') === 'payHilang,payPesan,paySeparuh', k('bayar')));
  await T('Pesanan belum diagihkan dikesan; siap, lama, batal dan ditahan tidak', async () => expect(k('agih') === 'VEN001_vorTiada1,ordSangkut,ordTiada1', k('agih')));
  await T('Semua ditanda kritikal (Admin diberitahu)', async () => expect(S.filter((x) => ['bayar', 'agih'].includes(x.cat)).every((x) => x.sev === 'crit' && x.label && x.text), 'sev'));
  await T('Imbasan tidak mengubah wallet, ledger, bayaran atau pesanan', async () => expect(JSON.stringify([await val('riders'), await val('vendors'), await val('ledger'), await val('payments'), await val('orders'), await val('vorders')]) === sebelum, 'berubah'));

  /* 📘 M5: ringkasan ledger tidak mengira jualan tunai dua kali */
  await db.ref('ledger').set({ a: led({ kind: 'vendor_sale', amountSen: 1000, note: 'COD escrow: dibayar dari wallet Rider semasa serahan (vendor_cod_sale)' }), b: led({ kind: 'vendor_cod_sale', amountSen: 1000, status: 'applied', applyTo: to }),
    c: led({ kind: 'vendor_sale', amountSen: 700, status: 'applied', applyTo: to }), d: led({ kind: 'vendor_sale', amountSen: 300, note: 'Ambil Sendiri tunai: dikutip terus oleh kedai' }), e: led({ kind: 'platform_fare', amountSen: 105 }) });
  await T('Ringkasan ledger: jualan COD sekali sahaja, online & Ambil Sendiri berasingan', async () => { const r = await call('adminLedgerSummary', 'A1', { from: now - 9 * H }, ADMIN), t = r.totalsSen; expect(t.vendor_cod_sale === 1000 && t.vendor_sale === 700 && t.vendor_sale_tunai === 300 && t.platform_fare === 105 && r.rekodSahaja === 1 && r.countByStatus.recorded === 3, JSON.stringify(r)); });
  /* 💳 M6/M7: fungsi paparan SEBENAR daripada admin.html */
  const src = fs.readFileSync(__dirname + '/../../admin.html', 'utf8'), W = new Function('RKB', src.slice(src.indexOf('function wangO(o){'), src.indexOf('function render(){\n  if(!started)')) + 'return wangO')({ riderPay: () => 4, platCut: () => 1 });
  const sama = (n, x, e) => T('Paparan: ' + n, async () => { const w = W(x); for (const q in e) expect(w[q] === e[q], q + '=' + w[q]); });
  await sama('tunai selesai guna rekod sebenar', { pay: 'cash', status: 'selesai', settlement: { version: 1, rider: 3.95, platform: 0.95, mentor: 0.1, mode: 'cash' } }, { kaedah: 'Tunai', status: 'Tunai diserah kepada Rider', rider: 3.95, kami: 0.95, aff: 0.1, sumber: 'Rekod' });
  await sama('belum dikira = anggaran', { pay: 'cash', status: 'baru' }, { rider: 4, kami: 1, sumber: 'Anggaran', status: 'Bayar semasa terima', batal: '' });
  await sama('online belum bayar', { pay: 'online', status: 'baru' }, { kaedah: 'Online', status: 'Belum dibayar' });
  await sama('online resit menunggu', { pay: 'online', status: 'baru', payment: { proof: {} } }, { status: 'Resit menunggu semakan' });
  await sama('online sudah bayar', { pay: 'online', status: 'diambil', paymentStatus: 'paid' }, { status: 'Sudah dibayar' });
  await sama('pesanan kedai online', { pay: 'online', status: 'baru', marketplace: { vendorUid: 'v' } }, { status: 'Lihat pesanan kedai' });
  await sama('dibatalkan kedai', { pay: 'cash', status: 'batal', cancelledBy: 'vendor', reason: 'Dibatalkan kedai: habis stok' }, { status: 'Tiada bayaran', batal: 'Kedai · habis stok' });
  await sama('batal tanpa rekod', { pay: 'cash', status: 'batal' }, { batal: 'Tidak direkod' });
  for (const r of results) console.log(r.join('  ')); const p = results.filter((r) => r[0] === 'PASS').length; console.log('JUMLAH: ' + p + '/' + results.length + ' PASS'); process.exit(p === results.length ? 0 : 1);
})();
