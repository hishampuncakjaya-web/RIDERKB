/* Ujian 📈 Laporan Mingguan Vendor + 🚀 Pusat Pelancaran Bandar + ⏰ Waktu Berniaga & Cuti — Emulator (demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const now = Date.now(), r2 = (n) => Math.round(n * 100) / 100;
const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: now };
const ord = (id, items, extra) => Object.assign({ vendorUid: 'V1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: items || { i0: { id: 'm1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } }, extra || {});
const mk = async (uid, o) => { await unlock(); return call('createMarketplaceOrder', uid, o); };

const L = (uid, d, tok) => call('laporanVendor', uid, d, tok);
const B = (d) => call('bandar', 'A1', d || { op: 'segar' }, ADMIN);
const DAY = 864e5, MY = 8 * 3600e3;
const wkStart = (t) => { const d = new Date(t + MY); const dow = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY - MY; };
const A0 = wkStart(Date.now()) - 7 * DAY;   // minggu lepas
const vo = (cu, t, st, sub, items) => ({ status: st, customerUid: cu, createdAt: t, sub, items });
(async () => {
  await db.ref().set(null);
  const H = (d, h) => A0 + d * DAY + h * 3600e3;   // hari d minggu lepas, jam h MYT
  await db.ref().update({
    'vendors/VendorA1': { approved: true }, 'vendors/VendorB1': { approved: true }, 'vendors/VendorC1': { approved: true },
    'vshops/VendorA1': { name: 'Nasi Kerabu Mek', open: true, lat: 6.1254, lng: 102.2386 }, 'vshops/VendorB1': { name: 'Kek Hana', open: false, addr: 'Jalan 1, Wakaf Bharu' }, 'vshops/VendorC1': { name: 'Senyap', open: true },
    'vmenu/VendorA1': { a1: { n: 'Nasi Kerabu', p: 10, img: ['https://res.cloudinary.com/x/a.jpg'] }, a2: { n: 'Air', p: 3 } },
    'vorders/VendorA1/o1': vo('C1', H(1, 12), 'selesai', 20, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 2 } }),
    'vorders/VendorA1/o2': vo('C2', H(2, 12), 'selesai', 13, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 1 }, i1: { id: 'a2', n: 'Air', q: 1 } }),
    'vorders/VendorA1/o3': vo('C3', H(3, 18), 'batal', 10, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 1 } }),
    'vorders/VendorA1/o4': vo('C1', A0 - 3 * DAY, 'selesai', 10, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 1 } }),   // minggu sebelum
    'vorders/VendorA1/o5': Object.assign(vo('C9', H(4, 12), 'selesai', 999, { i0: { id: 'a1', n: 'Nasi Kerabu', q: 9 } }), { payHold: true }),
    // pesanan penghantaran (root orders) untuk Pusat Pelancaran
    'orders/d1': { status: 'selesai', createdAt: Date.now() - DAY, riderUid: 'R1', customerUid: 'C1', drop: { lat: 6.126, lng: 102.239 } },
    'orders/d2': { status: 'selesai', createdAt: Date.now() - DAY, riderUid: 'R2', customerUid: 'C2', drop: { lat: 6.126, lng: 102.239 } },
    'orders/d3': { status: 'selesai', createdAt: Date.now() - 2 * DAY, riderUid: 'R1', customerUid: 'C5', drop: { lat: 3.139, lng: 101.687 } },   // KL: luar kawasan
    'orders/d4': { status: 'selesai', createdAt: Date.now() - 60 * DAY, riderUid: 'R3', customerUid: 'C6', drop: { lat: 6.126, lng: 102.239 } },   // terlalu lama
    'orders/d5': { status: 'batal', createdAt: Date.now() - DAY, riderUid: 'R4', drop: { lat: 6.126, lng: 102.239 } },
    'grow/cand/k1': { name: 'Roti Canai Pak Li', status: 'dicari', geo: { lat: 6.12, lng: 102.24 }, src: { supporters: 4 } },
    'grow/cand/k2': { name: 'Aktif', status: 'aktif', geo: { lat: 6.12, lng: 102.24 } } });

  await T('Laporan: suis MATI → kosong & kerja tidak hantar', async () => {
    expect((await L('VendorA1', { op: 'saya' })).enabled === false, 'enabled');
    expect((await L('A1', { op: 'jana' }, ADMIN)).off === true, 'off');
  });
  await flag('laporanMingguan', true);
  await T('Laporan: angka sebenar minggu lepas (selesai sahaja, payHold dikecualikan), banding minggu sebelum, terlaris, waktu tersibuk', async () => {
    const r = await L('A1', { op: 'jana' }, ADMIN); expect(r.sent === 1, JSON.stringify(r));   // VendorB1/C1 tiada pesanan → tiada laporan
    const x = (await L('VendorA1', { op: 'saya' })).list[0];
    expect(x.n === 2 && x.jualan === 33 && x.batal === 1 && x.pelanggan === 2 && x.prevJualan === 10 && x.trend === 230, JSON.stringify(x));
    expect(x.top[0].n === 'Nasi Kerabu' && x.top[0].q === 3 && x.peak === 12, JSON.stringify(x.top));
    expect(/1 menu anda belum ada gambar/.test(x.tip), x.tip);
  });
  await T('Laporan: notifikasi Vendor sekali sahaja seminggu (jana semula tidak berulang)', async () => {
    expect((await L('A1', { op: 'jana' }, ADMIN)).sent === 0, 'berulang');
    const n = Object.values((await val('social/notif/VendorA1')) || {}); expect(n.length === 1 && /Laporan Mingguan Nasi Kerabu Mek: 2 pesanan · RM33\.00 \(\+230%\)/.test(n[0].text), JSON.stringify(n));
  });
  await T('Laporan: vendor lain tidak nampak laporan kedai lain; bukan Admin tidak boleh jana', async () => {
    expect((await L('VendorB1', { op: 'saya' })).list.length === 0, 'bocor');
    await fails(L('VendorA1', { op: 'jana' }), 'permission-denied');
  });
  await T('Pusat Pelancaran: Admin sahaja', async () => { await fails(call('bandar', 'VendorA1', { op: 'papan' }), 'permission-denied'); });
  await T('Pusat Pelancaran: kiraan sebenar setiap kawasan (kedai, buka, pesanan 30 hari, rider unik, Kedai Dicari), luar kawasan dikumpul', async () => {
    const r = await B(); const kb = r.rows.find((x) => x.k === 'kota-bharu'), wb = r.rows.find((x) => x.k === 'wakaf-bharu');
    expect(kb && kb.kedai === 1 && kb.buka === 1 && kb.pesanan === 2 && kb.rider === 2 && kb.pelanggan === 2 && kb.minta === 1 && kb.sokong === 4, JSON.stringify(kb));
    expect(kb.st === 'hampir' && /Daftar 9 kedai lagi/.test(kb.next.join()) && /Rekrut 1 rider/.test(kb.next.join()), JSON.stringify(kb));
    expect(wb && wb.kedai === 1 && wb.buka === 0 && /Tiada kedai buka/.test(wb.next.join()), JSON.stringify(wb));
    expect(r.luar.pesanan === 1 && r.luar.pusat && Math.abs(r.luar.pusat.lat - 3.139) < 0.01, JSON.stringify(r.luar));
    expect(!/R1|R2|C1|C2/.test(JSON.stringify(r)), 'uid bocor');
  });
  await T('Rules: klien tidak boleh membaca laporan/*, bandar/* (lalai tolak)', async () => {
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    for (const k of ['laporan', 'bandar']) expect(!rules[k], 'rules membuka ' + k);
  });
  // ---------- ⏰ Waktu Berniaga & Cuti ----------
  const Wn = (uid, d) => call('waktuNiaga', uid, d);
  const cust = { phone: '60123456789', profileComplete: true, name: 'Pelanggan Ujian', address: 'Jalan 1', status: 'active', createdAt: Date.now() };
  await db.ref().update({ 'customers/C1': cust, 'customers/C2': cust, 'vendors/VendorA1/wallet': 100 });
  const ord = (id) => ({ vendorUid: 'VendorA1', orderId: id, delivery: false, order: { name: 'Pelanggan', phone: '0123456789', pay: 'cash', items: { i0: { id: 'a1', q: 1 } }, notes: '[AMBIL SENDIRI] ' } });
  const mk = async (id, cu) => { await db.ref('ratelimit').remove(); return call('createMarketplaceOrder', cu || 'C1', ord(id)); };
  const nowMy = new Date(Date.now() + MY), dow = nowMy.getUTCDay(), hh = nowMy.getUTCHours();
  const p2 = (n) => String(n).padStart(2, '0'), ymdT = (t) => new Date(t + MY).toISOString().slice(0, 10);
  await T('Waktu: suis MATI → tetapan ditolak', async () => { await fails(Wn('VendorA1', { op: 'jam', auto: true, d: ['', '', '', '', '', '', ''] }), 'failed-precondition'); });
  await flag('waktuNiaga', true);
  await T('Waktu: input tidak sah ditolak (format, semua hari kosong, cuti > 60 hari, bukan vendor)', async () => {
    await fails(Wn('VendorA1', { op: 'jam', auto: true, d: ['25:00-26:00', '', '', '', '', '', ''] }), 'invalid-argument');
    await fails(Wn('VendorA1', { op: 'jam', auto: true, d: ['', '', '', '', '', '', ''] }), 'invalid-argument');
    await fails(Wn('VendorA1', { op: 'cuti', dari: ymdT(Date.now()), hingga: ymdT(Date.now() + 70 * DAY) }), 'invalid-argument');
    await fails(Wn('C1', { op: 'jam', auto: true, d: ['08:00-09:00', '', '', '', '', '', ''] }), 'permission-denied');
  });
  await T('Waktu: di luar waktu berniaga → pelayan tolak pesanan; dalam waktu → diterima', async () => {
    const dd = ['', '', '', '', '', '', '']; dd[dow] = p2((hh + 2) % 24) + ':00-' + p2((hh + 3) % 24) + ':00';   // buka 2 jam lagi
    const r = await Wn('VendorA1', { op: 'jam', auto: true, d: dd }); expect(r.st.ok === false, JSON.stringify(r.st));
    await fails(mk('wtOrd0001'), 'failed-precondition', /luar waktu berniaga/);
    dd[dow] = '00:00-23:59'; await Wn('VendorA1', { op: 'jam', auto: true, d: dd });
    if (hh * 60 + nowMy.getUTCMinutes() < 1439) { const o = await mk('wtOrd0002'); expect(o && (o.ok || o.orderId), JSON.stringify(o)); }
  });
  await T('Cuti: pesanan ditolak dengan tarikh buka semula; batal cuti → diterima semula', async () => {
    await Wn('VendorA1', { op: 'jam', auto: false, d: ['', '', '', '', '', '', ''].map(() => '08:00-22:00') });
    await Wn('VendorA1', { op: 'cuti', dari: ymdT(Date.now()), hingga: ymdT(Date.now() + 2 * DAY), nota: 'Cuti Raya' });
    await fails(mk('wtOrd0003'), 'failed-precondition', /bercuti hingga/);
    expect((await val('vshops/VendorA1/cuti/nota')) === 'Cuti Raya', 'nota');
    await Wn('VendorA1', { op: 'cutiBatal' }); const o = await mk('wtOrd0004', 'C2'); expect(o && (o.ok || o.orderId), JSON.stringify(o));
  });
  await T('Cuti Umum: Admin sahaja isi; kedai pilih negeri → tutup pada cuti nasional/negerinya sahaja', async () => {
    const t0 = ymdT(Date.now()); await db.ref().update({ 'customers/C3': cust, 'customers/C4': cust, 'customers/C5': cust });
    await fails(Wn('VendorA1', { op: 'umumSet', tarikh: t0, n: 'Cuti X', ng: ['*'] }), 'permission-denied');
    await fails(call('waktuNiaga', 'A1', { op: 'umumSet', tarikh: t0, n: 'Cuti X', ng: [] }, ADMIN), 'invalid-argument');
    await call('waktuNiaga', 'A1', { op: 'umumSet', tarikh: t0, n: 'Hari Keputeraan Sultan Kelantan', ng: ['Kelantan', 'Negeri Palsu'] }, ADMIN);
    expect(JSON.stringify(await val('publicConfig/cutiUmum/' + t0 + '/ng')) === '["Kelantan"]', 'negeri ditapis');
    await fails(Wn('VendorA1', { op: 'jam', auto: false, d: ['', '', '', '', '', '', ''].map(() => '08:00-22:00'), cu: true }), 'invalid-argument', /negeri/);
    await Wn('VendorA1', { op: 'jam', auto: false, d: ['', '', '', '', '', '', ''].map(() => '08:00-22:00'), cu: true, negeri: 'Johor' });
    const o1 = await mk('wtOrd0005', 'C3'); expect(o1 && (o1.ok || o1.orderId), 'Johor tidak terkesan');
    await Wn('VendorA1', { op: 'jam', auto: false, d: ['', '', '', '', '', '', ''].map(() => '08:00-22:00'), cu: true, negeri: 'Kelantan' });
    await fails(mk('wtOrd0006', 'C4'), 'failed-precondition', /sempena Hari Keputeraan/);
    const inf = await Wn('VendorA1', { op: 'info' }); expect(inf.st.why === 'cuti' && inf.akan[0].kena === true && inf.negeriL.length === 16, JSON.stringify(inf.akan));
    await Wn('VendorA1', { op: 'jam', auto: false, d: ['', '', '', '', '', '', ''].map(() => '08:00-22:00'), cu: false, negeri: 'Kelantan' });
    const o2 = await mk('wtOrd0007', 'C5'); expect(o2 && (o2.ok || o2.orderId), 'pilihan dimatikan → diterima');
    await call('waktuNiaga', 'A1', { op: 'umumPadam', tarikh: t0 }, ADMIN); expect(!(await val('publicConfig/cutiUmum/' + t0)), 'padam');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log('\nJUMLAH LAPORAN + BANDAR + WAKTU: ' + pass + '/' + results.length + ' PASS (emulator sahaja — bukan bukti LIVE)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
