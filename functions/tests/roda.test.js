/* Ujian 💰 Bajet Saya + 🍱 Set Combo + ❤️ Rider Kegemaran — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const MK = require('../marketplace');
const fin = require('../lib/finance');
const isOn = async (k) => (await val('settings/features/' + k + '/on')) === true;
const KG = require('../kegemaran')(db, (r) => r.auth.uid, { feat: { isOn } });
const D = require('../dispatch')(db, (r) => r.auth.uid, isOn, KG);
const MENU = { nasi: { n: 'Nasi Lemak', p: 5 }, teh: { n: 'Teh O', p: 2 }, kuih: { n: 'Kuih', p: 1 }, mahal: { n: 'Nasi Kandar Besar', p: 30 },
  set: { n: 'Set Pagi', p: 7, cb: { nasi: 1, teh: 1, kuih: 1 } } };
const P = { lat: 6.1, lng: 102.2 };

(async () => {
  const now = Date.now();
  await db.ref().set({
    vshops: { V1: { name: 'Kedai Pagi', open: true, lat: 6.1, lng: 102.2 }, V2: { name: 'Kedai Tutup', open: false, lat: 6.1, lng: 102.2 }, V3: { name: 'Kedai Jauh', open: true, lat: 6.5, lng: 102.2 } },
    vendors: { V1: { approved: true }, V2: { approved: true }, V3: { approved: true } },
    vmenu: { V1: MENU, V2: { x: { n: 'Mee', p: 3 } }, V3: { y: { n: 'Roti', p: 1 } } },
    riders: { R1: { approved: true, online: true, lat: 6.1005, lng: 102.2, t: now, wallet: 50, name: 'Rider Satu' }, R2: { approved: true, online: true, lat: 6.1001, lng: 102.2, t: now, wallet: 50, name: 'Rider Dua' } }
  });


  const R = (d, u) => call('bajet', u === undefined ? 'C1' : u, Object.assign({ op: 'roda', lat: 6.1, lng: 102.2 }, d || {}));
  const M = {}; for (let i = 0; i < 12; i++) M['n' + i] = { n: 'Nasi ' + i, p: 5 };
  await db.ref().update({ 'vshops/V1/cat': 'Makanan & Minuman', 'vshops/V2/cat': 'Makanan & Minuman', 'vshops/V3/cat': 'Makanan & Minuman',
    'vshops/V4': { name: 'Runcit', open: true, lat: 6.1, lng: 102.2, cat: 'Runcit & Mini Mart' }, 'vendors/V4': { approved: true }, 'vmenu/V4': { a: { n: 'Beras nasi', p: 9 } },
    'vshops/V5': { name: '<b>Warung</b>', open: true, lat: 6.11, lng: 102.2, cat: 'Makanan & Minuman' }, 'vendors/V5': { approved: true }, 'vmenu/V5': Object.assign({ t: { n: 'Tomyam Campur', p: 8 }, h: { n: 'Air Sirap', p: 2, on: false }, s: { n: 'Kek Coklat', p: 4, st: 0 }, c: { n: 'Ayam Crispy', p: 6, tg: { p: true } } }, M),
    'vshops/V6': { name: 'Belum Lulus', open: true, lat: 6.1, lng: 102.2, cat: 'Makanan & Minuman' }, 'vendors/V6': { approved: false }, 'vmenu/V6': { a: { n: 'Mee', p: 3 } } });
  await T('Suis MATI: tiada data', async () => { const r = await R(); expect(r.enabled === false && !r.items, JSON.stringify(r)); });
  await flag('rodaMakan', true);
  await T('Lokasi wajib & mesti nombor', async () => { await fails(R({ lat: null }), 'failed-precondition', /lokasi/); await fails(R({ lat: '6' }), 'failed-precondition'); await fails(R({ lat: 999 }), 'failed-precondition'); });
  await T('Hanya kedai MAKANAN, buka, diluluskan, dekat; item habis/disembunyikan tiada; tanpa log masuk boleh lihat', async () => {
    const r = await R({}, null), v = new Set(r.items.map((x) => x.v)); expect([...v].sort().join() === 'V1,V5' && r.kedai === 2, [...v].join());
    expect(!r.items.some((x) => /Sirap|Kek/.test(x.n)) && !r.kat.manis === !r.items.some((x) => x.k.includes('manis')), JSON.stringify(r.kat)); expect(r.items.every((x) => !/[<>]/.test(x.shop)), 'html');
  });
  await T('Kategori betul: Tomyam = pedas + berkuah; tag pedas vendor dihormati; kiraan kategori sepadan', async () => {
    let t, c; for (let i = 0; i < 15 && !(t && c); i++) { const r = await R(); t = t || r.items.find((x) => x.id === 't'); c = c || r.items.find((x) => x.id === 'c'); for (const k of Object.keys(r.kat)) expect(r.items.filter((x) => x.k.includes(k)).length === r.kat[k], k); }
    expect(t && t.k.join() === 'pedas,kuah' && c && c.k.join() === 'pedas', JSON.stringify([t, c]));
  });
  await T('Adil: kedai dengan banyak menu tidak membanjiri roda (≤4 setiap kategori)', async () => { const r = await R(); expect(r.items.filter((x) => x.v === 'V5' && x.k.includes('nasi')).length <= 4, JSON.stringify(r.kat)); });
  await T('Harga = harga rasmi pelayan; harga asal kedai tidak didedahkan; tiada tulisan ke pangkalan data', async () => {
    const a = JSON.stringify(await val('/')), r = await R(), x = r.items.find((y) => y.v === 'V1'); expect(x.cp === MK.priceCart(MENU, { x: { id: x.id, q: 1 } }, {}).items.i0.cp && !('p' in x) && !('markup' in x), JSON.stringify(x)); expect(a === JSON.stringify(await val('/')), 'tertulis');
  });
  await T('Pemilik kedai tidak ditunjukkan kedai sendiri', async () => { const r = await R({}, 'V1'); expect(!r.items.some((x) => x.v === 'V1'), 'kedai sendiri'); });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH RODA MAKAN: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
