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

  await T('🍱 Harga set: markup MYRIDERKU = jumlah markup komponen (tidak berkurang); pelanggan jimat; vendor terima harga set', async () => {
    const r = MK.priceCart(MENU, { a: { id: 'set', q: 2 } }, { combo: true });
    const sep = MK.priceCart(MENU, { a: { id: 'nasi', q: 2 }, b: { id: 'teh', q: 2 }, c: { id: 'kuih', q: 2 } }, {});
    expect(r.markup === sep.markup && r.sub === 14 && r.total < sep.total && r.items.i0.cb === 'Nasi Lemak + Teh O + Kuih', JSON.stringify({ r, sep: sep.total }));
  });

  await T('🍱 Set ditolak: suis MATI, harga set > jumlah komponen, komponen habis / dimatikan, set dalam set, stok komponen tak cukup; Flash diabaikan pada set', async () => {
    const bad = (menu, q, o) => { try { MK.priceCart(menu, { a: { id: 'set', q: q || 1 } }, o || { combo: true }); return false; } catch (e) { return /set|Set/.test(e.message); } };
    expect(bad(MENU, 1, { combo: false }), 'suis mati');
    expect(bad(Object.assign({}, MENU, { set: Object.assign({}, MENU.set, { p: 9 }) })), 'mahal');
    expect(bad(Object.assign({}, MENU, { teh: { n: 'Teh O', p: 2, st: 0 } })), 'habis');
    expect(bad(Object.assign({}, MENU, { kuih: { n: 'Kuih', p: 1, on: false } })), 'dimatikan');
    expect(bad(Object.assign({}, MENU, { s2: { n: 'x', p: 1, cb: {} }, set: { n: 'S', p: 5, cb: { s2: 1, nasi: 1 } } })), 'set dalam set');
    expect(bad(Object.assign({}, MENU, { set: { n: 'S', p: 5, cb: { nasi: 1 } } })), 'satu keping sahaja');
    expect(bad(Object.assign({}, MENU, { nasi: { n: 'Nasi', p: 5, st: 3 } }), 2) === false && bad(Object.assign({}, MENU, { nasi: { n: 'Nasi', p: 5, st: 1 } }), 2), 'stok komponen');
    const fs = MK.priceCart(Object.assign({}, MENU, { set: Object.assign({}, MENU.set, { fs: { p: 1, end: now + 9e5, start: 0, qty: 9, id: 'f1' } }) }), { a: { id: 'set', q: 1 } }, { combo: true, flash: true });
    expect(fs.items.i0.p === 7 && !fs.items.i0.fs, 'flash pada set diabaikan');
  });

  await T('💰 Bajet Saya: suis MATI → tiada; lokasi wajib; bajet tidak sah ditolak', async () => {
    const r = await call('bajet', null, { op: 'cari', rm: 10, lat: 6.1, lng: 102.2 });
    expect(r.enabled === false, 'suis mati');
    await flag('bajetSaya', true);
    await fails(call('bajet', null, { op: 'cari', rm: 10 }), 'failed-precondition', /lokasi/);
    await fails(call('bajet', null, { op: 'cari', rm: 1, lat: 6.1, lng: 102.2 }), 'invalid-argument');
  });

  await T('💰 Bajet Saya: hanya kedai BUKA ≤ 10 km; jumlah = harga rasmi + upah tambang rasmi ≤ bajet; set disertakan (suis setCombo) dengan jimat sebenar', async () => {
    const lat = 6.11, lng = 102.2;
    let r = await call('bajet', 'C1', { op: 'cari', rm: 14, lat, lng });
    const fee = fin.deliveryFare(Math.max(1, Math.ceil(1.112 * 1.3 * 10) / 10), 'Motor');
    expect(r.items.length && r.items.every((x) => x.v === 'V1' && x.total <= 14 && Math.abs(x.total - x.cp - x.fee) < 0.011 && x.fee === r.items[0].fee), JSON.stringify(r.items));
    expect(Math.abs(r.items[0].fee - fee) < 0.011, 'upah rasmi ' + r.items[0].fee + ' vs ' + fee);
    expect(!r.items.some((x) => x.id === 'mahal' || x.id === 'set'), 'item melebihi / set semasa suis mati');
    await flag('setCombo', true);
    r = await call('bajet', 'C1', { op: 'cari', rm: 20, lat, lng });
    const s = r.items.find((x) => x.id === 'set');
    expect(s && s.cp === 10 && s.jimat === 1 && /Nasi Lemak/.test(s.cb), JSON.stringify(s));
    const a = await call('bajet', 'C1', { op: 'cari', rm: 4, lat, lng, ambil: true });
    expect(a.items.every((x) => x.fee === 0 && x.total <= 4) && a.items.some((x) => x.id === 'teh'), JSON.stringify(a.items));
  });

  await T('🍱 Untuk Anda tidak memaparkan set (harga khas)', async () => {
    const src = require('fs').readFileSync(__dirname + '/../untuk.js', 'utf8');
    expect(/\|\| m\.cb\) continue;/.test(src), 'untuk.js tidak menapis set');
  });

  // ---------------- Rider Kegemaran ----------------
  await T('❤️ Suis MATI ditolak; tanda hanya selepas pesanan SELESAI milik sendiri; maks 5; buang', async () => {
    await db.ref('orders/OF0001').set({ status: 'diambil', customerUid: 'C1', riderUid: 'R1', pick: P });
    await fails(call('riderKegemaran', 'C1', { op: 'tanda', orderId: 'OF0001' }), 'failed-precondition', /belum diaktifkan/);
    await flag('riderKegemaran', true);
    await fails(call('riderKegemaran', 'C1', { op: 'tanda', orderId: 'OF0001' }), 'failed-precondition', /selesai/);
    await db.ref('orders/OF0001/status').set('selesai');
    await fails(call('riderKegemaran', 'C2', { op: 'tanda', orderId: 'OF0001' }), 'permission-denied');
    const r = await call('riderKegemaran', 'C1', { op: 'tanda', orderId: 'OF0001' });
    expect(r.list.length === 1 && r.list[0].name === 'Rider Satu' && (await val('favRiderN/R1')) === 1, JSON.stringify(r));
    const again = await call('riderKegemaran', 'C1', { op: 'tanda', orderId: 'OF0001' });
    expect(again.already && (await val('favRiderN/R1')) === 1, 'tiada kiraan berganda');
    await db.ref('favRider/C9').set({ a1: 1, a2: 1, a3: 1, a4: 1, a5: 1 });
    await db.ref('orders/OF0009').set({ status: 'selesai', customerUid: 'C9', riderUid: 'R2' });
    await fails(call('riderKegemaran', 'C9', { op: 'tanda', orderId: 'OF0009' }), 'resource-exhausted');
    expect((await call('riderKegemaran', 'R1', { op: 'saya' })).n === 1, 'rider nampak bilangan');
  });

  await T('❤️ Pesanan baharu pelanggan ditawarkan eksklusif dahulu kepada Rider kegemaran (≤ 5 km); lain-lain pelanggan → biasa', async () => {
    await D.offer('OG0001', { status: 'baru', pay: 'online', vehicle: 'Motor', customerUid: 'C1', ref: 'RKB-G1', pick: P, drop: { lat: 6.12, lng: 102.2 } });
    const d = await val('dispatch/OG0001'), o = await val('riderOffers/R1/OG0001');
    expect(Object.keys(d.candidates).join() === 'R1' && o.fav === true && !(await val('riderOffers/R2/OG0001')), JSON.stringify(d));
    const ok = await call('acceptOrder', 'R1', { orderId: 'OG0001' }).catch((e) => e);
    await D.offer('OG0002', { status: 'baru', pay: 'online', vehicle: 'Motor', customerUid: 'C5', ref: 'RKB-G2', pick: P, drop: { lat: 6.12, lng: 102.2 } });
    const d2 = await val('dispatch/OG0002');
    expect(d2.candidates.R1 != null && d2.candidates.R2 != null && !d2.fav, JSON.stringify(d2));
    await call('riderKegemaran', 'C1', { op: 'buang', rider: 'R1' });
    expect(!(await val('favRider/C1/R1')) && (await val('favRiderN/R1')) === 0, 'buang');
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.favRider && !rules.favRiderN, 'rules membuka favRider');
  });

  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH BAJET + SET COMBO + KEGEMARAN: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
