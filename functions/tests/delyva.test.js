/* Ujian 🚚 Sambung Delyva (API Delyva TIRUAN) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const P = (uid, d) => call('kedaiPos', uid, d);
const POS = { zon: 'sm', nama: 'Ali Abu', tel: '0123456789', alamat: 'No 5 Jalan Mawar, Taman Indah', poskod: '43000', negeri: 'Selangor' };
const ord = (id, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 2 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const vs = (id, action, extra) => call('updateVendorOrderStatus', 'V1', Object.assign({ orderId: id, action }, extra || {}));

const D = async (uid, d) => { await unlock(); return call('kedaiDelyva', uid, d); };
/* ---- Delyva tiruan: bentuk jawapan ikut docs.api.delyva.com ---- */
const KEY = 'kunci-api-ujian-1234567890'; const X = { harga: 8.5, mode: 'ok', orders: {}, buat: 0, kod: 100, hits: [] };
const real = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  u = String(u); if (!u.startsWith('https://api.delyva.app/')) return real(u, o);
  const p = u.slice('https://api.delyva.app/v1.0'.length), h = o.headers, b = o.body ? JSON.parse(o.body) : null; X.hits.push({ p, b, idem: h['idempotency-key'] });
  const R = (s, j) => new Response(JSON.stringify(j), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (h['X-Delyvax-Access-Token'] !== KEY) return R(401, { error: { message: 'Unauthorized' } });
  if (p === '/customer') return R(200, { data: { id: 414, walletBalance: 50 } });
  const q = (code, name, amount, extra) => ({ price: { amount, currency: 'MYR' }, service: Object.assign({ code, name, serviceCompany: { name } }, extra || {}) });
  if (p === '/service/instantQuote') return R(200, { data: { services: [q('NJV-NDD', 'Ninja Van', X.harga + 1), q('JNT-NDD', 'J&T Express', X.harga), q('GRAB-INSTANT', 'GrabExpress Instant', 5), q('LALA', 'Lalamove', 4, { serviceType: 'INSTANT' })] } });
  if (p === '/order') {
    if (X.mode === 'tolak') return R(400, { error: { message: 'Insufficient credit <b>' } });
    const k = h['idempotency-key']; if (!X.orders[k]) { X.buat++; X.orders[k] = { id: 'dv-' + X.buat, statusCode: X.kod, consignmentNo: 'MYJNT00000' + X.buat }; }
    if (X.mode === 'putus') throw new Error('socket hang up');
    return R(200, { data: X.orders[k] });
  }
  const m = /^\/order\/([^/]+)(\/\w+)?$/.exec(p), od = m && Object.values(X.orders).find((z) => z.id === m[1]);
  if (!od) return R(404, { error: { message: 'not found' } });
  if (m[2] === '/label') return new Response('%PDF-1.4 ujian', { status: 200 });
  if (m[2] === '/cancel') { od.statusCode = 900; return R(200, { id: od.id, statusCode: 900 }); }
  return R(200, { data: od });
};
const ASAL = { nama: 'Kedai Kek', tel: '0123456789', alamat: 'Lot 1 Jalan Ujian', bandar: 'Kota Bharu', poskod: '15000', negeri: 'Kelantan' };
const SIAP = async (id) => { await db.ref('vorders/V1/' + id).set({ customerUid: 'C1', status: 'siap', sub: 40, total: 53, pos: Object.assign({ rm: 9 }, POS) }); return id; };
const O = (id) => val('vorders/V1/' + id);
const lama = (id) => db.ref('delyvaJob/' + id + '/segar').set(1);
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'vendors/V1': { approved: true, wallet: 12.5, shop: 'Kedai Kek' }, 'vendors/V2': { approved: true, shop: 'Lain' }, 'vshops/V1': { name: 'Kedai Kek', open: true, pos: { on: true, sm: 9 } }, 'customers/C1': cust });
  await T('Suis MATI (termasuk bila hanya delyvaPos hidup): tiada apa berlaku', async () => { expect((await D('V1', { op: 'get' })).enabled === false, 'a'); await flag('delyvaPos', true); expect((await D('V1', { op: 'get' })).enabled === false, 'b'); expect(!X.hits.length, 'hubungi Delyva'); });
  await flag('posVendor', true);
  await T('Sambung: bukan vendor, kunci salah & alamat kosong ditolak; kunci disulitkan dan tidak dipulangkan', async () => {
    await fails(D('C1', { op: 'sambung', key: KEY, asal: ASAL }), 'permission-denied'); await fails(D('V1', { op: 'sambung', key: 'x'.repeat(30), asal: ASAL }), 'failed-precondition', /tidak diterima/);
    await fails(D('V1', { op: 'sambung', key: KEY, asal: { nama: 'A' } }), 'invalid-argument'); expect(!(await val('delyva/V1')), 'tersimpan');
    await D('V1', { op: 'sambung', key: KEY, asal: ASAL }); const a = await val('delyva/V1'); expect(a.cust === 414 && !JSON.stringify(a).includes(KEY), 'tidak disulitkan');
    const g = await D('V1', { op: 'get' }); expect(g.sambung && g.asal.tel === '60123456789' && !JSON.stringify(g).includes(a.k), JSON.stringify(g));
    await db.ref('delyva/V2').set(a); await fails(D('V2', { op: 'anggar', kg: 1 }), 'failed-precondition', /sambung semula/i);
  });
  await T('Alamat boleh dikemas kini tanpa tampal kunci semula', async () => { await D('V1', { op: 'sambung', asal: Object.assign({}, ASAL, { bandar: 'Pasir Mas' }) }); const a = await val('delyva/V1'); expect(a.k && a.asal.bandar === 'Pasir Mas', 'x'); });
  await T('Anggaran & harga: termurah dahulu, servis segera tidak dipaparkan', async () => {
    const r = await D('V1', { op: 'anggar', kg: 1 }); expect(r.anggar.sm.rm === 8.5 && r.anggar.ss.rm === 8.5, JSON.stringify(r)); await fails(D('V1', { op: 'anggar', kg: 99 }), 'invalid-argument');
    await SIAP('a1'); const h = await D('V1', { op: 'harga', orderId: 'a1', kg: 2 }); expect(h.senarai.map((x) => x.kod).join() === 'JNT-NDD,NJV-NDD' && h.pos === 9, JSON.stringify(h));
    await db.ref('vorders/V1/b1').set({ customerUid: 'C1', status: 'baru', pos: POS }); await fails(D('V1', { op: 'harga', orderId: 'b1', kg: 1 }), 'failed-precondition', /Siap/);
  });
  await T('Harga berubah: tempahan ditolak sebelum kredit ditolak', async () => { await fails(D('V1', { op: 'tempah', orderId: 'a1', kg: 2, kod: 'JNT-NDD', rm: 7 }), 'failed-precondition', /berubah/); await fails(D('V1', { op: 'tempah', orderId: 'a1', kg: 2, kod: 'GRAB-INSTANT', rm: 5 }), 'failed-precondition'); expect(X.buat === 0 && !(await val('delyvaJob/a1')), 'dibuat'); });
  const go = (id) => D('V1', { op: 'tempah', orderId: id, kg: 2, kod: 'JNT-NDD', rm: 8.5 });
  await T('Kredit tidak cukup: mesej jelas, boleh cuba semula', async () => { X.mode = 'tolak'; await fails(go('a1'), 'failed-precondition', /Insufficient credit/); X.mode = 'ok'; expect(!(await val('delyvaJob/a1')), 'terkunci'); });
  await T('Talian putus: cuba semula menyambung tempahan SAMA (tidak berganda)', async () => { X.mode = 'putus'; await fails(go('a1'), 'unavailable', /tidak menempah dua kali/); expect(X.buat === 1, 'b'); const h = await D('V1', { op: 'harga', orderId: 'a1', kg: 5 }); expect(h.tunggu, 'tunggu'); X.mode = 'ok'; const r = await go('a1'); expect(r.awb === 'MYJNT000001' && X.buat === 1, JSON.stringify(r)); });
  await T('Dua tekanan serentak: satu tempahan sahaja', async () => { await SIAP('a2'); const n = X.buat; await unlock(); await Promise.allSettled([1, 2, 3].map(() => call('kedaiDelyva', 'V1', { op: 'tempah', orderId: 'a2', kg: 2, kod: 'JNT-NDD', rm: 8.5 }))); expect(X.buat === n + 1, 'buat ' + (X.buat - n)); });
  await T('No. Jejak masuk tetapi BELUM "dipos"; kos kurier tidak dapat dilihat pelanggan; wallet sama', async () => { const o = await O('a1'); expect(o.pos.awb === 'MYJNT000001' && o.pos.dv.code === 100 && !o.pos.dipos && !/8\.5/.test(JSON.stringify(o)), JSON.stringify(o.pos)); expect((await val('vendors/V1/wallet')) === 12.5 && !(await val('ledger')), 'wallet'); expect((await go('a1')).already, 'ulang'); });
  await T('Data yang dihantar ke Delyva betul; nama dan telefon penerima sahaja', async () => { const b = X.hits.find((h) => h.p === '/order').b; expect(b.customerId === 414 && b.process === true && b.destination.contact.phone === '60123456789' && b.destination.contact.postcode === '43000' && b.origin.contact.city === 'Pasir Mas' && !b.cod, JSON.stringify(b)); });
  await T('Status: orang luar ditolak; disimpan 10 minit; kurier ambil → dipos + jam 7 hari bermula', async () => {
    await fails(D('C2', { op: 'jejak', v: 'V1', orderId: 'a1' }), 'permission-denied'); const od = Object.values(X.orders).find((z) => z.id === 'dv-1'); od.statusCode = 500; const n = X.hits.length; await D('C1', { op: 'jejak', v: 'V1', orderId: 'a1' }); expect(X.hits.length === n, 'tiada had');
    await lama('a1'); await D('C1', { op: 'jejak', v: 'V1', orderId: 'a1' }); const o = await O('a1'); expect(o.pos.dipos && o.pos.dv.code === 500 && (await val('posPending/a1/v')) === 'V1', JSON.stringify(o.pos)); });
  await T('Label PDF', async () => { const r = await D('V1', { op: 'label', orderId: 'a1' }); expect(Buffer.from(r.pdf, 'base64').toString().startsWith('%PDF'), 'x'); await fails(D('V2', { op: 'label', orderId: 'a1' }), 'failed-precondition'); });
  const A = require('../delyva')(db, () => 'x', { feat: { isOn: async () => true }, pos: () => pos }), pos = require('../pos')(db, () => 'x', { feat: { isOn: async () => true }, tahan: (v, i) => A.tahan(v, i), settle: () => ({ settleMarketplace: async () => {} }), cop: () => ({ onDone: async () => {} }) });
  await T('Lebih 7 hari tetapi kurier lapor hilang: bayaran TIDAK dilepaskan; pelanggan masih boleh tekan Diterima', async () => {
    Object.values(X.orders).find((z) => z.id === 'dv-1').statusCode = 651; await db.ref().update({ 'posPending/a1/at': now - 8 * 864e5, 'delyvaJob/a1/segar': 1 }); await A.sapu(); expect((await pos.sapu()).n === 0 && (await O('a1')).status === 'siap', 'dilepaskan'); expect(!(await val('delyvaAktif/a1')), 'aktif');
    await P('C1', { op: 'terima', v: 'V1', orderId: 'a1' }); expect((await O('a1')).status === 'selesai', 'terima'); });
  await T('Lebih 7 hari dan sampai: selesai automatik seperti biasa', async () => { await SIAP('a3'); await go('a3'); const j = await val('delyvaJob/a3'); Object.values(X.orders).find((z) => z.id === j.did).statusCode = 700; await lama('a3'); await A.sapu(); await db.ref('posPending/a3/at').set(now - 8 * 864e5); expect((await pos.sapu()).n === 1, 'n'); });
  await T('Batal sebelum diambil: No. Jejak dibuang, boleh tempah semula; selepas diserah tidak boleh batal', async () => { await D('V1', { op: 'batal', orderId: 'a2' }); expect(!(await O('a2')).pos.awb && !(await val('delyvaJob/a2')), 'x'); await go('a2'); await D('V1', { op: 'serah', orderId: 'a2' }); expect((await O('a2')).pos.dipos, 'serah'); await fails(D('V1', { op: 'batal', orderId: 'a2' }), 'failed-precondition', /diserahkan/); });
  await T('Delyva gagal menempah (kod 99): pesanan bersih untuk cuba semula', async () => { await SIAP('a4'); X.kod = 99; await fails(go('a4'), 'failed-precondition', /kredit/); X.kod = 100; expect(!(await O('a4')).pos.awb, 'awb'); expect((await go('a4')).awb, 'semula'); });
  await T('Cubaan tidak pasti > 23 jam: perlu sahkan semakan portal', async () => { await SIAP('a5'); X.mode = 'putus'; await fails(go('a5'), 'unavailable'); X.mode = 'ok'; await db.ref('delyvaJob/a5/at').set(now - 30 * 36e5); await fails(go('a5'), 'failed-precondition', /portal Delyva/); expect((await D('V1', { op: 'tempah', semak: true, orderId: 'a5', kg: 2, kod: 'JNT-NDD', rm: 8.5 })).awb, 'x'); });
  await T('Cara manual lama masih berfungsi; putus sambungan membuang kunci', async () => { await SIAP('m1'); await P('V1', { op: 'hantar', orderId: 'm1', kurier: 'Pos Laju', awb: 'EE123456789MY' }); expect((await O('m1')).pos.dipos, 'manual'); await D('V1', { op: 'putus' }); expect(!(await val('delyva/V1')), 'kunci'); });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH DELYVA: ${pass}/${results.length} PASS (emulator + Delyva tiruan — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
