/* Ujian 🗺️ HOT 24 & Share Engine — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, DAY = 864e5, now = Date.now();
const HOT = require('../hot');
const shop = (n, lat, lng, addr) => ({ name: n, cat: 'Makanan & Minuman', open: true, lat, lng, addr });
const vo = (t, items, extra) => Object.assign({ createdAt: t, status: 'selesai', total: 99.5, customerUid: 'CSECRET', name: 'Pembeli Rahsia', phone: '0199999999', items }, extra || {});
(async () => {
  await db.ref().set(null);
  const up = {
    'vshops/VKB00001': shop('Nasi Kerabu Kak Ani', 6.1254, 102.2386, 'Jalan Kota Bharu'),
    'vshops/VKB00002': shop('Roti Canai Pak Mat', 6.126, 102.239, 'Kota Bharu'),
    'vshops/VKK00001': shop('Laksam Kubang Kerian', 6.0990, 102.2800, 'Jalan HUSM Kubang Kerian'),
    'vshops/VSUS0001': Object.assign(shop('Kedai Digantung', 6.1254, 102.2386, 'Kota Bharu'), { suspended: true }),
  };
  for (let i = 0; i < 6; i++) up['vorders/VKB00001/o' + i] = vo(now - (i + 1) * H, { i0: { id: 'm1', n: 'Nasi Kerabu Ayam', q: 2 }, i1: { id: 'm2', n: 'Teh Tarik', q: 1 } });
  up['vorders/VKB00001/old'] = vo(now - 2 * DAY, { i0: { id: 'm9', n: 'Menu Lama', q: 40 } });
  up['vorders/VKB00001/bt'] = vo(now - H, { i0: { id: 'm9', n: 'Menu Lama', q: 40 } }, { status: 'batal' });
  up['vorders/VKB00001/ph'] = vo(now - H, { i0: { id: 'm9', n: 'Menu Lama', q: 40 } }, { payHold: true });
  up['vorders/VKB00002/o1'] = vo(now - 3 * H, { i0: { id: 'r1', n: 'Roti Telur', q: 50 } });   // satu pesanan besar sahaja
  for (let i = 0; i < 3; i++) up['vorders/VKK00001/o' + i] = vo(now - (i + 2) * H, { i0: { id: 'k1', n: 'Laksam', q: 1 } });
  for (let i = 0; i < 9; i++) up['vorders/VSUS0001/o' + i] = vo(now - H, { i0: { id: 's1', n: 'Haram', q: 3 } });
  up['social/posts/-Npost00001'] = { uid: 'U1', n: 'Ahmad H.', text: 'Nasi kerabu paling sedap!', at: now - 2 * H, likes: 5, comments: 2 };
  up['social/posts/-Npost00002'] = { uid: 'U2', n: 'Siti A.', text: 'Siaran tersembunyi', at: now - H, likes: 50, hidden: true };
  up['social/posts/-Npost00003'] = { uid: 'U3', n: 'Ali B.', text: 'Siaran lama', at: now - 3 * DAY, likes: 90 };
  await db.ref().update(up);

  await T('Fungsi tulen: skor & label tanpa angka', async () => {
    expect(HOT.score({ o: 2, v: 3, s: 2 }) === 10, 'skor');
    expect(HOT.tag(0, { o: 6 }) === '🔥 Paling laris' && HOT.tag(3, { o: 1, v: 2, s: 1 }) === '📣 Ramai kongsi' && HOT.tag(2, { o: 1 }) === '⬆️ Sedang naik', 'tag');
  });
  await T('Suis hot24 MATI → ditolak (lalai)', async () => { await fails(call('hot', 'U1', { op: 'top' }), 'failed-precondition', /belum diaktifkan/); });
  await flag('hot24', true);
  let d;
  await T('HOT 24 Kota Bharu: kedai ikut pesanan 24 jam sebenar; batal/belum bayar/lama/digantung/kawasan lain tidak dikira', async () => {
    d = (await call('hot', 'U1', { op: 'top', lat: 6.1255, lng: 102.2387 }));
    expect(d.area === 'kota-bharu' && d.areaN === 'Kota Bharu', d.area);
    const ks = d.kedai.map((x) => x.k);
    expect(ks[0] === 'VKB00001' && d.kedai[0].tag === '🔥 Paling laris' && !ks.includes('VSUS0001') && !ks.includes('VKK00001'), JSON.stringify(d.kedai));
  });
  await T('Menu paling dipesan: perlu ≥2 pesanan berbeza (satu pesanan 50 unit tidak menguasai); menu lama/batal tiada', async () => {
    const ids = d.menu.map((x) => x.id);
    expect(ids[0] === 'm1' && ids.includes('m2') && !ids.includes('r1') && !ids.includes('m9'), JSON.stringify(d.menu));
  });
  await T('Komuniti: siaran 24 jam sahaja, yang disembunyikan tiada', async () => {
    expect(d.komuniti.length === 1 && d.komuniti[0].id === '-Npost00001', JSON.stringify(d.komuniti));
  });
  await T('Privasi & rahsia: tiada nama/telefon pembeli, tiada jumlah RM atau bilangan pesanan sebenar', async () => {
    const s = JSON.stringify(d); expect(!/CSECRET|Pembeli Rahsia|0199999999|99\.5|"o":|"q":|"sc":/.test(s), s.slice(0, 400));
  });
  await T('Share Engine: kongsi dikira sekali sehari bagi setiap pengguna × kedai; pemilik kedai tidak dikira', async () => {
    const a = (await call('hot', 'U5', { op: 'share', k: 'VKB00002', ch: 'wa' })), b = (await call('hot', 'U5', { op: 'share', k: 'VKB00002', ch: 'fb' }));
    const c = (await call('hot', 'VKB00002', { op: 'share', k: 'VKB00002', ch: 'wa' }));
    const day = Object.keys(await val('hot/s'))[0];
    expect(a.counted && !b.counted && !c.counted && (await val('hot/s/' + day + '/VKB00002')) === 1, JSON.stringify([a, b, c]));
  });
  await T('Lawatan dari pautan dikongsi: unik bagi setiap pelawat; kedai digantung ditolak', async () => {
    for (const u of ['U6', 'U7', 'U7', 'U8']) await call('hot', u, { op: 'visit', k: 'VKB00002' }, ANON);
    const day = Object.keys(await val('hot/vi'))[0];
    expect((await val('hot/vi/' + day + '/VKB00002')) === 3, 'vi');
    await fails(call('hot', 'U6', { op: 'visit', k: 'VSUS0001' }), 'not-found');
    await fails(call('hot', null, { op: 'share', k: 'VKB00002' }), 'unauthenticated');
  });
  await T('Kongsian & lawatan menaikkan kedai dalam HOT (selepas cache 5 minit tamat)', async () => {
    await db.ref('hot/snap').remove();
    const r = (await call('hot', 'U1', { op: 'top', area: 'kota-bharu' }));
    const k2 = r.kedai.find((x) => x.k === 'VKB00002');
    expect(k2 && k2.tag === '📣 Ramai kongsi', JSON.stringify(r.kedai));
  });
  await T('Kawasan tanpa aktiviti → paparan seluruh MYRIDERKU dengan nota', async () => {
    const r = (await call('hot', 'U1', { op: 'top', area: 'bachok' }));
    expect(r.fallback === true && r.wanted === 'Bachok' && r.kedai.length >= 2, JSON.stringify(r).slice(0, 200));
  });
  await T('Pautan promosi kedai (refClick) membawa tanda s=1', async () => {
    let loc = null; const res = { set() {}, redirect(c, u) { loc = u; } };
    await fn.refClick({ query: { k: 'VKB00001' }, path: '/r/X', headers: {} }, res);
    expect(/customer-shop\.html\?kedai=VKB00001&s=1/.test(loc), loc);
  });
  await flag('hot24', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH HOT 24 & SHARE ENGINE: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
