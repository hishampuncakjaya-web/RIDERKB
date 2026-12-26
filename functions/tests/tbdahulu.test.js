/* Ujian 🛍️ Tolong Belikan BAYAR DAHULU — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
    'publicConfig/walletMinCash': 10, 'settings/finance': { formulaStart: now - 864e5 },
    'customers/C1': { phone: '60123456789', phoneVerified: true, profileComplete: true, name: 'Aiman Ujian', address: 'Jalan Ujian 1', status: 'active', createdAt: now - 90 * 864e5 },
    'riders/R1': { approved: true, online: true, name: 'Rider Satu', phone: '011', plate: 'DAA1', wallet: 50, walletReserved: 0, lat: 6.126, lng: 102.239, t: now },
    'custOrders/C1/ordOLD0001': { at: now - 864e5, k: 'o', pay: 'cash' }, 'orders/ordOLD0001': { status: 'selesai', customerUid: 'C1', price: 9.5 },
  });
  await flag('tolongBelikan', true);
  await T('Suis tolongBayarDahulu MATI: aliran tunai lama kekal (online ditolak)', async () => {
    await fails(ORDER('C1', { pay: 'online' }), 'failed-precondition', /tunai/i);
  });
  await flag('tolongBayarDahulu', true);
  let A, fare;
  await T('BAYAR DAHULU: tunai ditolak; online → jumlah perlu bayar = upah + had; tiada tawaran Rider sebelum disahkan', async () => {
    await fails(ORDER('C1', { pay: 'cash' }), 'failed-precondition', /bayar dahulu/);
    const x = await ORDER('C1', { pay: 'online' }); A = x.id; const o = await val('orders/' + A); fare = o.price;
    expect(o.tb.prepaid === true && o.payHold === true && o.need === 0 && !o.escrow, JSON.stringify({ tb: o.tb, h: o.payHold, need: o.need }));
    expect(Math.abs(o.payment.amountDue - (o.price + 60)) < 0.001, 'amountDue ' + o.payment.amountDue + ' vs ' + (o.price + 60));
    await fails(call('acceptOrder', 'R1', { orderId: A }), null);
  });
  await T('Pasukan sahkan bayaran tepat → Rider boleh terima; resit wajib sebelum Selesai', async () => {
    await fails(call('adminVerifyManualPayment', 'A1', { orderId: A, reference: 'TRX1234', amount: fare + 10 }, ADMIN), null);
    await call('adminVerifyManualPayment', 'A1', { orderId: A, reference: 'TRX1234', amount: fare + 60 }, ADMIN);
    await call('acceptOrder', 'R1', { orderId: A });
    await call('riderUpdateOrderStatus', 'R1', { orderId: A, action: 'pickup' });
    await fails(call('riderUpdateOrderStatus', 'R1', { orderId: A, action: 'complete' }), 'failed-precondition', /resit/);
    await TB('R1', { op: 'resit', orderId: A, jumlah: 42.5, img: IMG });
    await call('riderUpdateOrderStatus', 'R1', { orderId: A, action: 'complete' });
    const t = await val('orders/' + A + '/tb/tuntut'); expect(t && t.state === 'tunggu' && t.rm === 42.5 && t.autoAt > now, JSON.stringify(t));
  });
  let w0;
  await T('Pelanggan sahkan → wallet Rider +RM42.50 (sekali sahaja) + upah ikut formula; baki RM17.50 jadi kredit', async () => {
    w0 = await val('riders/R1/wallet');
    await fails(TB('R1', { op: 'sahkan', orderId: A }), 'permission-denied');
    const r = await TB('C1', { op: 'sahkan', orderId: A }); expect(r.tuntut.rider === 42.5 && r.tuntut.baki === 17.5, JSON.stringify(r));
    await fails(TB('C1', { op: 'sahkan', orderId: A }), 'failed-precondition');
    const w1 = await val('riders/R1/wallet'); expect(Math.abs(w1 - w0 - 42.5) < 0.001, 'wallet ' + w0 + '→' + w1);
    expect((await val('ledger/' + require('../lib/ledger').entryId(A, 'rider_earning'))) !== null, 'upah formula sedia ada');
    expect((await TB('C1', { op: 'kredit' })).rm === 17.5, 'kredit');
  });
  let B;
  await T('Kredit ditolak automatik pada Tolong Belikan seterusnya; dipulangkan jika pesanan batal', async () => {
    const x = await ORDER('C1', { pay: 'online', tb: tbForm({ had: 30 }) }); B = x.id; const o = await val('orders/' + B);
    expect(o.tb.kredit === 17.5 && Math.abs(o.payment.amountDue - (o.price + 30 - 17.5)) < 0.001, JSON.stringify({ k: o.tb.kredit, due: o.payment.amountDue }));
    expect((await TB('C1', { op: 'kredit' })).rm === 0, 'kredit digunakan');
    await call('customerCancelOrder', 'C1', { orderId: B });
    expect((await TB('C1', { op: 'kredit' })).rm === 17.5, 'kredit dipulangkan selepas batal');
  });
  let C;
  await T('Aduan dalam 30 minit → wang dibekukan (auto tidak bayar); Pasukan putuskan RM20 kepada Rider, baki jadi kredit', async () => {
    const x = await ORDER('C1', { pay: 'online', tb: tbForm({ had: 50 }) }); C = x.id; let o = await val('orders/' + C);
    await call('adminVerifyManualPayment', 'A1', { orderId: C, reference: 'TRX5678', amount: o.payment.amountDue }, ADMIN);
    await call('acceptOrder', 'R1', { orderId: C }); await call('riderUpdateOrderStatus', 'R1', { orderId: C, action: 'pickup' });
    await TB('R1', { op: 'resit', orderId: C, jumlah: 40, img: IMG }); await call('riderUpdateOrderStatus', 'R1', { orderId: C, action: 'complete' });
    await fails(TB('C1', { op: 'adu', orderId: C, sebab: 'x' }), 'invalid-argument');
    await TB('C1', { op: 'adu', orderId: C, sebab: 'Panadol tiada dalam bungkusan, hanya plaster.' });
    await db.ref('orders/' + C + '/tb/tuntut/autoAt').set(now - 1); await db.ref('tbTuntut/' + C + '/autoAt').set(now - 1);
    const w = await val('riders/R1/wallet'); await fn.tbAuto.run({});
    expect((await val('riders/R1/wallet')) === w && (await val('orders/' + C + '/tb/tuntut/state')) === 'adu', 'dibekukan');
    const k0 = (await TB('C1', { op: 'kredit' })).rm;
    await fails(TB('C1', { op: 'a_putus', orderId: C, rm: 20 }), 'permission-denied');
    const L = await TB('A1', { op: 'a_senarai' }, ADMIN); expect(L.adu.length === 1 && L.adu[0].orderId === C, JSON.stringify(L.adu));
    await fails(TB('A1', { op: 'a_putus', orderId: C, rm: 45 }, ADMIN), 'invalid-argument');
    await TB('A1', { op: 'a_putus', orderId: C, rm: 20, nota: 'Separuh barang sahaja' }, ADMIN);
    expect(Math.abs((await val('riders/R1/wallet')) - w - 20) < 0.001, 'rider +20');
    expect(Math.abs((await TB('C1', { op: 'kredit' })).rm - (k0 + 30)) < 0.001, 'kredit +30');
  });
  await T('Tiada aduan → sahkan automatik selepas 30 minit (cron); Rider nampak tuntutan', async () => {
    const x = await ORDER('C1', { pay: 'online', tb: tbForm({ had: 20 }) }); const D = x.id; const o = await val('orders/' + D);
    await call('adminVerifyManualPayment', 'A1', { orderId: D, reference: 'TRX9999', amount: o.payment.amountDue }, ADMIN);
    await call('acceptOrder', 'R1', { orderId: D }); await call('riderUpdateOrderStatus', 'R1', { orderId: D, action: 'pickup' });
    await TB('R1', { op: 'resit', orderId: D, jumlah: 15, img: IMG }); await call('riderUpdateOrderStatus', 'R1', { orderId: D, action: 'complete' });
    const w = await val('riders/R1/wallet'); await fn.tbAuto.run({});
    expect((await val('riders/R1/wallet')) === w, 'belum 30 minit');
    await db.ref('tbTuntut/' + D + '/autoAt').set(now - 1); await fn.tbAuto.run({});
    expect(Math.abs((await val('riders/R1/wallet')) - w - 15) < 0.001 && (await val('orders/' + D + '/tb/tuntut/oleh')) === 'auto', 'auto');
    const S = await TB('R1', { op: 'saya' }); expect(S.list.length === 3 && S.list.every((z) => z.state === 'dibayar'), JSON.stringify(S.list.map((z) => z.state)));
  });
  await T('ANTI-PENIPUAN: kredit tidak boleh digunakan dua kali serentak; batal selepas bayar (sebelum Rider terima) → jumlah dibayar jadi kredit', async () => {
    const k0 = (await TB('C1', { op: 'kredit' })).rm;
    const r = await Promise.allSettled([1, 2].map(() => ORDER('C1', { pay: 'online', tb: tbForm({ had: 60 }) })));
    const kredit = [];
    for (const x of r) if (x.status === 'fulfilled' && x.value.r) { const o = await val('orders/' + x.value.id); if (o) kredit.push(o.tb.kredit || 0); }
    const used = kredit.reduce((a, b) => a + b, 0);
    expect(used <= k0 + 0.001, 'kredit digunakan ' + used + ' > baki ' + k0);
    for (const x of r) if (x.status === 'fulfilled') await call('customerCancelOrder', 'C1', { orderId: x.value.id }).catch(() => {});
    expect(Math.abs((await TB('C1', { op: 'kredit' })).rm - k0) < 0.001, 'kredit dipulangkan');
    const y = await ORDER('C1', { pay: 'online', tb: tbForm({ had: 25 }) }); const o = await val('orders/' + y.id);
    await call('adminVerifyManualPayment', 'A1', { orderId: y.id, reference: 'TRX4444', amount: o.payment.amountDue }, ADMIN);
    await call('customerCancelOrder', 'C1', { orderId: y.id });
    const k1 = (await TB('C1', { op: 'kredit' })).rm;
    expect(Math.abs(k1 - (k0 - (o.tb.kredit || 0) + (o.tb.kredit || 0) + o.payment.amountDue)) < 0.001, 'batal selepas bayar: ' + k0 + ' → ' + k1 + ' due ' + o.payment.amountDue + ' ' + JSON.stringify((({ status, paymentStatus, tb }) => ({ status, paymentStatus, tt: tb.tuntut }))(await val('orders/' + y.id))) + JSON.stringify(await val('custOrders/C1/' + y.id)));
  });
  await T('Pulang kredit ke bank: permintaan → Pasukan rekod rujukan; baki jadi 0', async () => {
    const r = await TB('C1', { op: 'pulang' }); expect(r.rm > 0 && (await TB('C1', { op: 'kredit' })).rm === 0, 'pulang');
    const L = await TB('A1', { op: 'a_senarai' }, ADMIN); expect(L.pulang.length === 1, JSON.stringify(L.pulang));
    await fails(TB('A1', { op: 'a_pulang', uid: 'C1', key: L.pulang[0].key, ref: 'x' }, ADMIN), 'invalid-argument');
    await TB('A1', { op: 'a_pulang', uid: 'C1', key: L.pulang[0].key, ref: 'IBG778899' }, ADMIN);
    expect((await TB('A1', { op: 'a_senarai' }, ADMIN)).pulang.length === 0, 'selesai');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH TOLONG BAYAR DAHULU: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
