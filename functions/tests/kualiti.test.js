/* Ujian ⏱️ Jaminan Tepat Masa & ⭐ Skor Kualiti — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const K = (uid, d) => call('kualiti', uid, d);
const ord = (id, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
const MIN = 60e3, DAY = 864e5;
const vo = (st, x) => Object.assign({ status: st, customerUid: 'C1', createdAt: now - DAY, items: { i0: { id: 'm1', n: 'Kek', q: 1, p: 20, cp: 22 } }, sub: 20, markup: 2, total: 22, pay: 'online', paymentStatus: 'paid' }, x || {});
(async () => {
  await db.ref().set(null);
  const up = { 'vendors/V1': { approved: true, wallet: 100, shop: 'Kedai Kek' }, 'vshops/V1': { name: 'Kedai Kek', open: true, lat: 6.12, lng: 102.23 },
    'vmenu/V1': { m1: { n: 'Kek Batik', p: 20, on: true } }, 'vendors/V2': { approved: true, wallet: 100 }, 'vshops/V2': { name: 'Kedai Dua', open: true } };
  for (const c of ['C1', 'C2']) up['customers/' + c] = cust;
  // pesanan sudah dibayar & diterima 40 minit lalu dengan anggaran 15 minit → siap sekarang = lewat 25 minit
  up['vorders/V1/tmLate0001'] = vo('diterima', { chk: { i0: now }, t: { diterima: now - 40 * MIN }, prep: 15, createdAt: now - 45 * MIN });
  up['vorders/V1/tmOnTm0001'] = vo('diterima', { chk: { i0: now }, t: { diterima: now - 10 * MIN }, prep: 15, createdAt: now - 12 * MIN, customerUid: 'C2' });
  await db.ref().update(up);
  const ready = (id) => call('updateVendorOrderStatus', 'V1', { orderId: id, action: 'ready' });
  await T('Suis MATI: siap lewat → tiada kredit; skor ditolak', async () => {
    await ready('tmLate0001'); expect(!(await val('tmK/C1')), 'tiada kredit');
    await fails(K('V1', { op: 'saya' }), 'failed-precondition', /belum dibuka/);
    await db.ref('vorders/V1/tmLate0001/status').set('diterima');
  });
  await flag('jaminanTepat', true); await flag('skorKualiti', true);
  let k;
  await T('Siap lewat >10 minit → Kredit RM2 30 hari; siap tepat masa → tiada kredit; tiada pendua', async () => {
    await ready('tmLate0001'); await ready('tmOnTm0001');
    const c = await val('tmK/C1/tmLate0001'); expect(c && c.rm === 2 && c.lewat >= 24 && c.exp > now + 29 * DAY, JSON.stringify(c));
    expect(!(await val('tmK/C2')), 'tepat masa: tiada kredit');
    const l = await K('C1', { op: 'kredit' }); k = l.list[0].k; expect(l.list.length === 1 && k === 'tmLate0001', JSON.stringify(l));
  });
  await T('Guna kredit: markup MYRIDERKU dipotong maks 50%; harga Vendor (sub) tidak berubah; guna sekali sahaja', async () => {
    const r = await mk('C1', ord('tmUse00001', { tmk: k })); const o = await val('vorders/V1/tmUse00001');
    expect(o.sub === 20 && o.markup === 1 && o.total === 21 && o.tmk.rm === 1, JSON.stringify({ sub: o.sub, markup: o.markup, total: o.total, tmk: o.tmk }));
    expect(o.payment.amountDue === 21, 'jumlah bayaran ' + o.payment.amountDue);
    await fails(mk('C1', ord('tmUse00002', { tmk: k })), 'failed-precondition', /tidak lagi sah/);
    expect((await K('C1', { op: 'kredit' })).list.length === 0, 'kredit habis');
  });
  await T('Pesanan yang guna kredit dibatalkan → kredit boleh digunakan semula; orang lain tidak boleh guna', async () => {
    await unlock(); await call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'tmUse00001' });
    expect((await K('C1', { op: 'kredit' })).list.length === 1, 'kredit dipulangkan');
    await fails(mk('C2', ord('tmUse00003', { tmk: k })), 'failed-precondition');
    const r = await mk('C1', ord('tmUse00004', { tmk: k })); expect(r.ok && (await val('tmK/C1/' + k + '/guna')) === 'tmUse00004', 'guna semula');
  });
  await T('Skor Kualiti: <5 pesanan = baharu; data sebenar → skor, pecahan, lencana; Vendor dapat tip; senarai awam', async () => {
    const s0 = await K('V2', { op: 'saya' }); expect(s0.baharu === true, JSON.stringify(s0));
    const w = {};
    for (let i = 0; i < 8; i++) w['vorders/V2/sk' + i + 'aaaaa'] = vo('selesai', { createdAt: now - (i + 1) * 3600e3, t: { diterima: now - (i + 1) * 3600e3 + 3 * MIN, siap: now - (i + 1) * 3600e3 + 18 * MIN }, prep: 15, rating: { stars: 5 } });
    w['vorders/V2/skTolak01'] = vo('ditolak', { createdAt: now - 2 * DAY, reason: 'Ditolak kedai' });
    w['vorders/V2/skLewat01'] = vo('selesai', { createdAt: now - 3 * DAY, t: { diterima: now - 3 * DAY + 2 * MIN, siap: now - 3 * DAY + 60 * MIN }, prep: 15, rating: { stars: 3 } });
    w['vorders/V2/skLama001'] = vo('ditolak', { createdAt: now - 40 * DAY });
    await db.ref().update(w);
    const s = await K('V2', { op: 'saya' });
    // terima 9/10, tepat 8/9, nilai (8*5+3)/9=4.78, pantas ≤5m → 100*(.35*.9+.3*.8889+.25*.9556+.1)=92
    expect(s.n === 10 && s.s === 92 && s.lencana === 'cemerlang' && s.p.terima === 90 && s.p.tepat === 89 && s.p.nilai === 4.8 && s.p.pantasMin === 3, JSON.stringify(s));
    expect(s.tip.some((x) => /menolak/.test(x)) && s.tip.some((x) => /anggaran siap/.test(x)), 'tip');
    await fn.skorKedai.run({});
    const m = (await K(null, { op: 'semua' })).map; expect(m.V2 && m.V2.s === 92 && m.V2.l === 'cemerlang' && !m.V1, JSON.stringify(m));
    const kd = await K(null, { op: 'kedai', v: 'V2' }); expect(kd.s === 92 && kd.p.tepat === 89, JSON.stringify(kd));
  });
  await flag('jaminanTepat', false); await flag('skorKualiti', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH TEPAT MASA & SKOR: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
