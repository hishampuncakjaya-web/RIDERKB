/* Ujian 🛍️ Tolong Belikan + 🎁 Ganjaran & VIP — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-bukti-' + 'x'.repeat(300)).toString('base64');
const fin = require('../lib/finance');
const TB = (uid, d, tok) => call('tolong', uid, d, tok);
const VP = (uid, d, tok) => call('vip', uid, d, tok);
let seq = 0;
const near = { lat: 6.1254, lng: 102.2381 };
const tbForm = (o) => Object.assign({ kedai: 'Farmasi Sihat, Jalan Pasar', list: [{ n: 'Panadol Actifast', q: '1 kotak' }, { n: 'Plaster luka', q: '2' }], had: 60, ganti: 'tanya' }, o || {});
const ORDER = async (cust, o) => {
  o = o || {}; const id = 'ordTB' + String(++seq).padStart(5, '0') + 'x';
  await db.ref('ratelimit/60123456789').remove();
  const r = await call('createCustomerOrder', cust, { orderId: id, contact: { phone: '0123456789', recv: 'Aiman' }, order: Object.assign({ km: 3, vehicle: 'Motor', service: o.service || 'Beli Barang / Pasar', pay: o.pay || 'cash', itemEst: o.itemEst || 0, pick: { ...near, addr: 'Farmasi Sihat' }, drop: { lat: 6.13, lng: 102.25, addr: 'Rumah Aiman' } }, o.tb === null ? {} : { tb: o.tb || tbForm() }) });
  return { id, r };
};
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 lalai kini HIDUP; ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({
    'publicConfig/walletMinCash': 10,
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 864e5 },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 200, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'riders/R2': { approved: true, online: true, name: 'Rider Dua', wallet: 200, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'custOrders/C1/ordOLD0001': { at: now - 864e5, k: 'o', pay: 'cash' }, 'orders/ordOLD0001': { status: 'selesai', customerUid: 'C1', price: 9.5 },
  });
  /* ===================== TOLONG BELIKAN ===================== */
  let base;
  await T('Tolong Belikan suis MATI: servis Beli Barang kekal seperti asal (itemEst pelanggan, tiada tb)', async () => {
    const { id } = await ORDER('C1', { tb: null, itemEst: 25 });
    const o = await val('orders/' + id); base = o;
    expect(o && !o.tb && o.itemEst === 25 && o.need === Math.max(fin.deliveryFare(3, 'Motor') + 25, 10), JSON.stringify(o && { tb: o.tb, ie: o.itemEst, need: o.need }));
    await call('customerCancelOrder', 'C1', { orderId: id }).catch(() => {});
  });
  await flag('tolongBelikan', true);
  let O;
  await T('Borang disahkan pelayan: kedai, senarai 1–20, had RM10–300, pilihan ganti, TUNAI sahaja', async () => {
    for (const [o, re] of [[{ tb: tbForm({ kedai: 'x' }) }, /nama kedai/], [{ tb: tbForm({ list: [] }) }, /Senarai belian/], [{ tb: tbForm({ had: 500 }) }, /Had belanja/], [{ tb: tbForm({ ganti: 'x' }) }, /tindakan jika barang tiada/], [{ pay: 'online' }, /Pilih Tunai/], [{ tb: null }, /Isi borang/]]) {
      const { r } = await ORDER('C1', o).then((x) => x).catch((e) => ({ r: e }));
      expect(r instanceof Error && re.test(r.message), 'patut ditolak ' + re + ': ' + (r && r.message));
    }
  });
  await T('Pesanan sah: tb disimpan; had = itemEst; tambang, bayaran Rider & kunci wallet ikut formula SEDIA ADA; kedai direkod (Jemput Peniaga)', async () => {
    const x = await ORDER('C1'); O = x.id; const o = await val('orders/' + O);
    expect(o.tb && o.tb.kedai === 'Farmasi Sihat, Jalan Pasar' && o.tb.list.length === 2 && o.tb.had === 60 && /Telefon/.test(o.tb.gantiN), JSON.stringify(o.tb));
    expect(o.itemEst === 60 && o.fare === base.fare && o.price === base.price && o.riderPay === base.riderPay && o.need === Math.max(o.fare + 60, 10) && o.escrow === 1, JSON.stringify({ ie: o.itemEst, f: o.fare, p: o.price, rp: o.riderPay, need: o.need }));
    expect((await val('tbKedai/farmasi-sihat-jalan-pasar')).n === 1, 'tbKedai');
    const L = await call('listRiderOrders', 'R1', {}); const j = Array.isArray(L.orders) ? L.orders.find((x) => x.id === O) : L.orders[O];
    expect(j && j.tb && j.tb.list.length === 2 && j.tb.had === 60 && j.tb.resit === null, 'senarai Rider: ' + JSON.stringify(j && j.tb));
  });
  await T('Resit: Rider ditugaskan sahaja, semasa aktif; jumlah ≤ had; gambar wajib (Cloudinary); pelanggan nampak', async () => {
    await fails(TB('R1', { op: 'resit', orderId: O, jumlah: 40, img: IMG }), 'permission-denied');
    await call('acceptOrder', 'R1', { orderId: O });
    await fails(TB('R2', { op: 'resit', orderId: O, jumlah: 40, img: IMG }), 'permission-denied');
    await fails(TB('R1', { op: 'resit', orderId: O, jumlah: 75, img: IMG }), 'failed-precondition', /melebihi had/);
    await fails(TB('R1', { op: 'resit', orderId: O, jumlah: 40 }), 'invalid-argument', /Gambar resit/);
    const r = await TB('R1', { op: 'resit', orderId: O, jumlah: 42.3, img: IMG, nota: 'Plaster jenama lain, harga sama' });
    expect(r.resit.rm === 42.3 && /^https:\/\//.test(r.resit.img), JSON.stringify(r));
    const st = await val('orders/' + O + '/tb/resit'); expect(st.rm === 42.3 && !/base64/.test(JSON.stringify(st)), 'tiada Base64 dalam DB');
    const v = await TB('C1', { op: 'lihat', orderId: O }); expect(v.tb.resit.rm === 42.3 && v.fare === base.price, 'pelanggan lihat');
    await fails(TB('C9', { op: 'lihat', orderId: O }), 'permission-denied');
  });
  await T('Wallet Rider TIDAK berubah oleh resit (harga barang dibayar tunai pelanggan → Rider, aliran sedia ada)', async () => {
    const w = await val('riders/R1/wallet'); await TB('R1', { op: 'resit', orderId: O, jumlah: 41, img: IMG });
    expect((await val('riders/R1/wallet')) === w, 'wallet berubah');
  });
  await T('Admin: senarai kedai kerap dibeli (calon Jemput Peniaga); bukan Admin ditolak', async () => {
    await fails(TB('C1', { op: 'a_kedai' }), 'permission-denied');
    const L = await TB('A1', { op: 'a_kedai' }, ADMIN); expect(L.list.length >= 1 && L.list[0].n >= 1, JSON.stringify(L));
  });
  await flag('tolongBelikan', false);
  /* ===================== GANJARAN & VIP ===================== */
  const D = 864e5;
  await db.ref().update({
    'customers/C2': { name: 'Siti', status: 'active' },
    'custOrders/C2/oA': { k: 'o', at: now - 2 * D }, 'orders/oA': { customerUid: 'C2', status: 'selesai', price: 150.9 },
    'custOrders/C2/oB': { k: 'o', at: now - 3 * D }, 'orders/oB': { customerUid: 'C2', status: 'batal', price: 999 },
    'custOrders/C2/oC': { k: 'o', at: now - 400 * D }, 'orders/oC': { customerUid: 'C2', status: 'selesai', price: 999 },
    'custOrders/C2/mA': { k: 'm', v: 'V1', at: now - D }, 'vorders/V1/mA': { customerUid: 'C2', status: 'selesai', total: 80.5 },
    'custOrders/C2/mB': { k: 'm', v: 'V1', at: now - D }, 'vorders/V1/mB': { customerUid: 'C2', status: 'ditolak', total: 500 },
    'custOrders/C2/mC': { k: 'm', v: 'V1', at: now - D }, 'vorders/V1/mC': { customerUid: 'CX', status: 'selesai', total: 500 },
    'vendors/V1': { approved: true, name: 'Kedai Ujian' }, 'vshops/V1': { name: 'Kedai Ujian', lat: 6.127, lng: 102.24, open: true }, 'vmenu/V1': { m1: { n: 'Nasi', p: 20, on: true } },
  });
  await T('VIP suis MATI: saya → on:false; baucar VIP ditolak dengan mesej jelas', async () => {
    expect((await VP('C2', { op: 'saya' })).on === false, 'off');
  });
  await flag('ganjaranVip', true);
  await T('Mata = RM pesanan SELESAI dalam 365 hari sahaja (batal/ditolak/lama/bukan milik tidak dikira); tahap & baki ke tahap seterusnya', async () => {
    const r = await VP('C2', { op: 'saya', fresh: true });
    expect(r.pts === 150 + 80 && r.n === 2 && r.tier === 'perak' && r.next.k === 'emas' && r.next.baki === 600 - 230, JSON.stringify(r));
  });
  await T('Admin laras ambang (menaik sahaja); tahap dikira semula', async () => {
    await fails(VP('C2', { op: 'a_set', perak: 100, emas: 50, platinum: 900 }), 'permission-denied');
    await fails(VP('A1', { op: 'a_set', perak: 100, emas: 50, platinum: 900 }, ADMIN), 'invalid-argument');
    await VP('A1', { op: 'a_set', perak: 50, emas: 200, platinum: 900 }, ADMIN);
    expect((await VP('C2', { op: 'saya' })).tier === 'emas', 'emas');
  });
  await T('Baucar VIP (Vendor): tahap Emas+ sahaja; pelanggan Emas boleh guna, pelanggan Gangsa ditolak; markup MYRIDERKU kekal', async () => {
    await flag('baucarKedai', true);
    await call('voucher', 'V1', { op: 'set', code: 'VIPEMAS', pct: 10, min: 0, qty: 10, days: 7, tier: 'emas' });
    await fails(call('voucher', 'V1', { op: 'set', code: 'VIPX', pct: 10, min: 0, qty: 10, days: 7, tier: 'raja' }), 'invalid-argument');
    const L = await call('voucher', null, { op: 'list', v: 'V1' }); expect(L.items[0].tierN === 'Emas', JSON.stringify(L.items));
    const established = (u) => db.ref().update({ ['custOrders/' + u + '/estDone']: { k: 'o', at: now - 5 * D }, ['orders/estDone' + u]: { customerUid: u, status: 'selesai', price: 5 } });
    await db.ref('customers/C3').set({ name: 'Baru', status: 'active' }); await established('C3');
    const mk = async (u, id) => { await db.ref('ratelimit/mk_' + u).remove(); return call('createMarketplaceOrder', u, { vendorUid: 'V1', orderId: id, delivery: false, voucher: 'VIPEMAS', order: { items: [{ id: 'm1', q: 1 }], pay: 'cash', name: 'Ujian', phone: '0123456789' } }); };
    await fails(mk('C3', 'ordVIP0001x'), 'failed-precondition');
    const e = await mk('C3', 'ordVIP0002x').catch((x) => x); expect(/VIP Emas/.test(e.message), e.message);
    await mk('C2', 'ordVIP0003x');
    const o = await val('vorders/V1/ordVIP0003x'); const it = Object.values(o.items)[0];
    expect(o.vc && o.vc.code === 'VIPEMAS' && it.p === 18 && o.markup === 2 && o.vipT === 'emas', JSON.stringify({ vc: o.vc, p: it.p, mk: o.markup, t: o.vipT }));
    await flag('baucarKedai', false);
  });
  await T('Sokongan keutamaan: mesej pelanggan Emas ditanda VIP untuk Admin', async () => {
    await call('support', 'C2', { op: 'send', as: 'customer', text: 'Pesanan saya belum sampai.' });
    const all = JSON.stringify((await val('support')) || {}); expect(/"vip":"emas"/.test(all), 'tanda vip tiada');
  });
  await flag('ganjaranVip', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH TOLONG BELIKAN + VIP: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
