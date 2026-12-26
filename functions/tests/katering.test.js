/* Ujian 🍱 Tempahan Pukal & Katering Majlis — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const MYT = 8 * 3600e3, DAY = 864e5, H = 3600e3, D0 = Math.floor((now + MYT) / DAY) * DAY - MYT;
const AT = D0 + 3 * DAY + 12 * H, NEAR = D0 + DAY + 3 * H + (now + MYT - D0 - MYT > 0 ? 0 : 0);   // AT = 3 hari lagi 12:00 tengah hari
const K = require('../katering');
const minta = (uid, o) => call('katering', uid, Object.assign({ op: 'minta', v: 'V1', at: AT, pax: 40, ev: 'kenduri', items: [{ id: 'm1', q: 40 }, { id: 'm2', q: 40 }], name: 'Pelanggan', phone: '0123456789', note: 'Bungkus berasingan' }, o || {}));
const ord = (id, pkId, o) => ({ vendorUid: 'V1', orderId: id, delivery: false, sched: { at: AT }, pukal: { id: pkId },
  order: Object.assign({ name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 40 }, i1: { id: 'm2', q: 40 } }, notes: '[AMBIL SENDIRI] ' }, o || {}) });
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };
(async () => {
  await db.ref().set(null);
  await db.ref('settings/features/waktuOperasi').set({ on: false, by: 'ujian', at: Date.now() });   // 🕖 ujian ini bukan tentang waktu operasi → bebas jam
  await db.ref().update({ 'customers/C1': cust, 'customers/C2': cust, 'vendors/V1': { approved: true, wallet: 100 },
    'vshops/V1': { name: 'Nasi Kenduri Ujian', open: false, lat: 6.12, lng: 102.23, pukal: { on: true, min: 30, notice: 48 } },
    'vmenu/V1': { m1: { n: 'Nasi Minyak', p: 8, on: true, st: 10 }, m2: { n: 'Air Sirap', p: 1.5, on: true }, m3: { n: 'Ayam Masak Merah', p: 6, on: true, fs: { p: 3, qty: 5, end: now + DAY, id: 'f1' } } } });
  await T('Fungsi tulen: tetapan kedai & masa majlis', async () => {
    const c = K.cfgOf({ pukal: { on: true, min: 2, notice: 5 } }); expect(c.min === 5 && c.notice === 24 && c.on, JSON.stringify(c));
    expect(K.atOk(AT, 48, now) === null && /notis/.test(K.atOk(D0 + DAY + 12 * H, 48, now)) && /7:00/.test(K.atOk(D0 + 3 * DAY + 23 * H, 48, now)) && /30 hari/.test(K.atOk(D0 + 40 * DAY + 12 * H, 48, now)) && /tidak sah/.test(K.atOk(AT + 60e3, 48, now)), 'atOk');
  });
  await T('Suis MATI: permintaan ditolak', async () => { await fails(minta('C1'), 'failed-precondition', /belum dibuka/); });
  let id;
  await T('Tetamu (anonymous) ditolak; pax bawah minimum / notis kurang ditolak', async () => {
    await flag('tempahanPukal', true); await unlock();
    await fails(call('katering', 'C1', { op: 'minta', v: 'V1', at: AT, pax: 40, items: [{ id: 'm1', q: 1 }], name: 'P', phone: '0123456789' }, ANON), 'unauthenticated');
    await unlock(); await fails(minta('C1', { pax: 10 }), 'invalid-argument', /minimum/);
    await unlock(); await fails(minta('C1', { at: D0 + DAY + 12 * H }), 'invalid-argument', /notis/);
  });
  await T('Permintaan sah: kuantiti melebihi stok harian & had 50 dibenarkan (dimasak ikut tempahan); harga Flash tidak digunakan', async () => {
    await unlock(); const r = await minta('C1', { items: [{ id: 'm1', q: 120 }, { id: 'm3', q: 60 }] });
    id = r.id; const p = await val('pukal/' + id);
    expect(p.status === 'minta' && p.pax === 40 && p.items.i0.q === 120 && p.items.i1.cp === 7 && p.est === 1500 && (await val('pukalV/V1/' + id)) && (await val('pukalC/C1/' + id)), JSON.stringify(p));
  });
  await T('Pelanggan & vendor melihat senarai; vendor nampak nama/telefon', async () => {
    const c = await call('katering', 'C1', { op: 'saya' }), v = await call('katering', 'V1', { op: 'vendor' });
    expect(c.list.length === 1 && !c.list[0].phone && v.list[0].phone === '0123456789' && v.cfg.min === 30 && v.cfg.notice === 48, JSON.stringify(v.list[0]));
  });
  await T('Bayar sebelum kedai terima → ditolak', async () => {
    await fails(mk('C1', ord('pkOrd00001', id, { items: { i0: { id: 'm1', q: 120 }, i1: { id: 'm3', q: 60 } } })), 'failed-precondition', /belum menerima/);
  });
  await T('Orang lain tidak boleh menjawab; kedai Terima → status terima', async () => {
    await fails(call('katering', 'C2', { op: 'jawab', id, ok: true }), 'failed-precondition', /Bukan/);
    const r = await call('katering', 'V1', { op: 'jawab', id, ok: true, reply: 'Boleh, terima kasih' });
    expect(r.status === 'terima' && (await val('pukal/' + id + '/reply')) === 'Boleh, terima kasih', 'terima');
    await fails(call('katering', 'V1', { op: 'jawab', id, ok: false }), 'failed-precondition', /sudah dijawab/);
  });
  await T('Tunai / baucar / item berbeza / masa berbeza / pengguna lain → ditolak', async () => {
    const it = { items: { i0: { id: 'm1', q: 120 }, i1: { id: 'm3', q: 60 } } };
    await fails(mk('C1', ord('pkOrd00002', id, Object.assign({ pay: 'cash' }, it))), 'failed-precondition', /Tunai tidak diterima/);
    await fails(mk('C1', ord('pkOrd00003', id, { items: { i0: { id: 'm1', q: 100 }, i1: { id: 'm3', q: 60 } } })), 'failed-precondition', /tidak sama/);
    await fails(mk('C1', Object.assign(ord('pkOrd00004', id, it), { sched: { at: AT + 15 * 60e3 } })), 'failed-precondition', /tidak sepadan/);
    await fails(mk('C2', ord('pkOrd00005', id, it)), 'failed-precondition', /tidak ditemui/);
  });
  await T('Pesanan pukal: kedai tutup pun boleh, harga biasa pelayan, bayar dahulu, sched + preOk, nota TEMPAHAN PUKAL', async () => {
    const r = await mk('C1', ord('pkOrd00006', id, { items: { i0: { id: 'm1', q: 120 }, i1: { id: 'm3', q: 60 } } }));
    const o = await val('vorders/V1/pkOrd00006'), p = await val('pukal/' + id);
    expect(r.ok && o.total === 1500 && o.sub === 1320 && o.items.i1.p === 6 && o.sched.at === AT && o.sched.kind === 'pukal' && o.preOk === true && o.pukal.pax === 40 && o.payment && /TEMPAHAN PUKAL/.test(o.notes), JSON.stringify(o).slice(0, 400));
    expect(p.status === 'dipesan' && p.orderId === 'pkOrd00006' && (await val('jadualIdx/pkOrd00006')), 'reserve');
  });
  await T('Tempahan tidak boleh dibayar dua kali', async () => {
    await fails(mk('C1', ord('pkOrd00007', id, { items: { i0: { id: 'm1', q: 120 }, i1: { id: 'm3', q: 60 } } })), 'failed-precondition', /sudah dibayar/);
  });
  await T('Vendor: butang Terima belum dibuka (60 minit sebelum majlis)', async () => {
    await db.ref('vorders/V1/pkOrd00006/payment').update({ status: 'PAID' }); await db.ref('vorders/V1/pkOrd00006/payHold').remove();
    await fails(call('updateVendorOrderStatus', 'V1', { orderId: 'pkOrd00006', action: 'accept', prepMinutes: 15 }), 'failed-precondition');
  });
  await T('Pelanggan batal >24 jam sebelum majlis: dibenarkan & permintaan ditanda batal', async () => {
    await call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'pkOrd00006' });
    expect((await val('vorders/V1/pkOrd00006/status')) === 'batal' && (await val('pukal/' + id + '/status')) === 'batal', 'batal');
  });
  await T('Kunci 24 jam: pesanan pukal yang disahkan tidak boleh dibatalkan dalam tempoh 24 jam', async () => {
    const near = now + 10 * H;
    await db.ref('vorders/V1/pkLock0001').set({ customerUid: 'C1', status: 'baru', sched: { at: near, kind: 'pukal' }, pukal: { id: 'x', pax: 30 }, preOk: true, items: {}, total: 10 });
    await fails(call('cancelMarketplaceOrder', 'C1', { vendorUid: 'V1', orderId: 'pkLock0001' }), 'failed-precondition', /24 jam/);
  });
  await T('Tolak + batal permintaan; had 3 permintaan terbuka', async () => {
    await unlock(); const a = await minta('C2'); await call('katering', 'V1', { op: 'jawab', id: a.id, ok: false, reply: 'Penuh' });
    expect((await val('pukal/' + a.id + '/status')) === 'tolak', 'tolak');
    for (let i = 0; i < 3; i++) { await unlock(); await minta('C2'); }
    await unlock(); await fails(minta('C2'), 'resource-exhausted', /belum dijawab/);
    const L = (await call('katering', 'C2', { op: 'saya' })).list.filter((x) => x.status === 'minta');
    await call('katering', 'C2', { op: 'batal', id: L[0].id }); expect((await val('pukal/' + L[0].id + '/status')) === 'batal', 'batal');
  });
  let mid, bigId;
  await T('Pukal besar: kedai tetapkan 3 rider → upah pelanggan = upah biasa × 3 (setiap rider formula biasa)', async () => {
    await unlock(); const q = await minta('C1', { delivery: true, items: [{ id: 'm1', q: 150 }] }); bigId = q.id;
    await fails(call('katering', 'V1', { op: 'jawab', id: bigId, ok: true, riders: 9 }), 'invalid-argument', /1 hingga 5/);
    await call('katering', 'V1', { op: 'jawab', id: bigId, ok: true, riders: 3 });
    expect((await call('katering', 'C1', { op: 'saya' })).list.find((x) => x.id === bigId).riders === 3, 'riders');
    const fare = require('../lib/finance').deliveryFare(3, 'Motor');
    mid = 'pkBig00001';
    const r = await mk('C1', { vendorUid: 'V1', orderId: mid, delivery: true, sched: { at: AT }, pukal: { id: bigId },
      order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 150 } }, notes: '[HANTAR] [#U=' + fare.toFixed(2) + ';K=3;S=0.00] ', lat: 6.13, lng: 102.24, addr: 'Dewan Orang Ramai' } });
    const o = await val('vorders/V1/' + mid);
    expect(r.ok && o.riders === 3 && o.feeEach === fare && o.fee === Math.round(fare * 300) / 100 && o.payment.amountDue === Math.round((o.total + o.fee) * 100) / 100, JSON.stringify({ fee: o.fee, each: o.feeEach, due: o.payment.amountDue, total: o.total }));
  });
  await T('Kedai terima → 3 penghantaran berasingan dicipta (bahagian 1/3, 2/3, 3/3), tiada tunai/kunci wallet', async () => {
    await db.ref('vorders/V1/' + mid).update({ payHold: null, paymentStatus: 'paid', sched: { at: Date.now() + 30 * 60e3, kind: 'pukal' } });
    await db.ref('vshops/V1').update({ lat: 6.12, lng: 102.23 });
    await call('updateVendorOrderStatus', 'V1', { orderId: mid, action: 'accept', prepMinutes: 30 });
    const a = await val('orders/' + mid), b = await val('orders/' + mid + '_2'), c = await val('orders/' + mid + '_3');
    expect(a && b && c && !(await val('orders/' + mid + '_4')), 'bilangan');
    expect([a, b, c].every((x, i) => x.fare === a.fare && x.need === 0 && x.pay === 'online' && x.marketplace.oid === mid && x.marketplace.parts === 3 && x.marketplace.part === i + 1 && x.status === 'baru'), JSON.stringify(b.marketplace));
    expect(/Bahagian 2\/3/.test(b.notes) && /Bahagian 1\/3/.test(a.notes) && b.vendorStatus === 'diterima', b.notes);
  });
  await T('Sahkan item disalin ke semua bahagian; Rider bahagian 2 ambil & selesai — status kedai "selesai" hanya bila semua bahagian selesai', async () => {
    await call('updateVendorOrderStatus', 'V1', { orderId: mid, action: 'check', item: 'i0' });
    expect((await val('orders/' + mid + '_3/vendorCheck/done')) === 1, 'vendorCheck');
    await call('updateVendorOrderStatus', 'V1', { orderId: mid, action: 'ready' });
    await db.ref().update({ ['riders/R2']: { approved: true, online: true, wallet: 0 }, ['orders/' + mid + '_2/riderUid']: 'R2', ['orders/' + mid + '_2/status']: 'diterima' });
    await call('riderUpdateOrderStatus', 'R2', { orderId: mid + '_2', action: 'pickup' });
    await call('riderUpdateOrderStatus', 'R2', { orderId: mid + '_2', action: 'complete' });
    const v = await val('vorders/V1/' + mid);
    expect(v.rp && v.rp.p2 === 'selesai' && v.riderStatus === 'diambil' && !(await val('vorders/V1/' + mid + '_2')), JSON.stringify(v.rp) + v.riderStatus);
  });
  await T('Pesanan biasa tidak terjejas (had 50 & stok kekal)', async () => {

    await db.ref('vshops/V1/open').set(true);
    await fails(mk('C1', { vendorUid: 'V1', orderId: 'pkNorm0001', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 11 } }, notes: '[AMBIL SENDIRI] ' } }), 'failed-precondition', /Stok/);
    const r = await mk('C1', { vendorUid: 'V1', orderId: 'pkNorm0002', delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'online', items: { i0: { id: 'm1', q: 2 } }, notes: '[AMBIL SENDIRI] ' } });
    expect(r.ok && !(await val('vorders/V1/pkNorm0002/pukal')), 'biasa');
  });
  await flag('tempahanPukal', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH TEMPAHAN PUKAL: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
