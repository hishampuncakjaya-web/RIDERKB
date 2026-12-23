/* Ujian 📈 Jana Pendapatan — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();
const crypto = require('crypto');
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
const D = 864e5, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const J = (uid) => call('jana', uid, { op: 'saya' });
const ymd = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');
const step = (r, role, k) => r.peranan[role].langkah.find((x) => x.k === k);

(async () => {
  await db.ref().set(null);
  const day = {}; for (let i = 0; i < 3; i++) day[ymd(now - i * D)] = 45;
  await db.ref().update({
    'riders/R1': { name: 'Rider Baru', approved: true }, 'kyc/R1': { status: 'approved' }, 'akademi/R1': { status: 'passed' },
    'riders/R2': { name: 'Rider Aktif', approved: true }, 'riderOn/R2': { last: now, d: day }, 'bankAccounts/R2': { status: 'verified' },
    'orders/o1': { riderUid: 'R2', customerUid: 'C1', status: 'selesai', createdAt: now - D, total: 30, vendorUid: 'V1' },
    'vendors/V1': { shop: 'Kedai Ujian', approved: true }, 'vshops/V1': { name: 'Kedai Ujian', addr: 'Jalan 1', lat: 6.1, lng: 102.2 },
    'vmenu/V1/a': { n: 'A', p: 5, img: 'https://x/a.jpg' }, 'vmenu/V1/b': { n: 'B', p: 5 }, 'vmenu/V1/c': { n: 'C', p: 5, on: false },
    'vorders/V1/o1': { status: 'selesai', customerUid: 'C1', total: 30, createdAt: now - D },
    'customers/C1': { name: 'Pelanggan Satu' },
    'pembimbing/C1': { status: 'active', code: 'KOD1', stats: { clicks: 4, signups: 1 } }, 'referrals/C1/X1': { status: 'active', at: now },
  });

  await T('Suis MATI: ditolak; op on = false (tanpa log masuk)', async () => {
    await fails(J('C1'), 'failed-precondition', /belum dibuka/);
    expect((await call('jana', null, { op: 'on' })).on === false, 'on false');
    await fails(J(null), 'unauthenticated');
  });
  await flag('janaPendapatan', true);

  await T('Pelanggan biasa: hanya Affiliate + laluan Mula (Rider & Vendor)', async () => {
    await db.ref('customers/C9').set({ name: 'Baru' });
    const r = await J('C9');
    expect(Object.keys(r.peranan).join() === 'affiliate' && r.mula.rider && r.mula.vendor, JSON.stringify(Object.keys(r.peranan)));
    expect(r.peranan.affiliate.siap === 0 && r.peranan.affiliate.seterusnya.k === 'aktif', 'langkah pertama aktifkan');
    expect(!JSON.stringify(r).match(/komisen|79|19%|caj platform/i), 'tiada kadar komisen/maklumat dalaman');
  });

  await T('Rider baru: lulus/kyc/akademi selesai; seterusnya Maklumat Bank', async () => {
    const r = await J('R1'), p = r.peranan.rider;
    expect(step(r, 'rider', 'lulus').done && step(r, 'rider', 'kyc').done && step(r, 'rider', 'akademi').done, 'tiga awal');
    expect(!step(r, 'rider', 'online').done && !step(r, 'rider', 'pertama').done, 'belum online/pesanan');
    expect(p.seterusnya.k === 'bank' && p.siap === 3 && p.jumlah === 7 && p.tips.length >= 3, JSON.stringify(p.seterusnya));
  });

  await T('Rider aktif: ONLINE 3 hari + pesanan selesai (dari cache Prestasi) dikira', async () => {
    const r = await J('R2');
    expect(step(r, 'rider', 'online').done && step(r, 'rider', 'konsisten').done, 'online/konsisten');
    expect(step(r, 'rider', 'pertama').done, 'pesanan pertama dari perf');
    expect(step(r, 'rider', 'bank').done && !step(r, 'rider', 'kyc').done && r.peranan.rider.seterusnya.k === 'kyc', 'seterusnya kyc');
  });

  await T('Vendor: profil, menu aktif (item MATI tidak dikira), gambar, pesanan, promosi', async () => {
    const r = await J('V1');
    expect(step(r, 'vendor', 'profil').done && step(r, 'vendor', 'pertama').done, 'profil/pertama');
    expect(!step(r, 'vendor', 'menu').done && /Sekarang: 2 item/.test(step(r, 'vendor', 'menu').d), step(r, 'vendor', 'menu').d);
    expect(!step(r, 'vendor', 'gambar').done && /1 item bergambar/.test(step(r, 'vendor', 'gambar').d), 'gambar');
    expect(!step(r, 'vendor', 'promosi').done, 'tiada promosi');
    await db.ref('vvouch/V1/JIMAT5').set({ on: true });
    expect(step(await J('V1'), 'vendor', 'promosi').done, 'baucar = promosi');
  });

  await T('Affiliate: klik, daftar, rakan aktif; Product Affiliate dibalikkan tidak dikira', async () => {
    let r = await J('C1');
    ['aktif', 'klik', 'daftar', 'rakanAktif'].forEach((k) => expect(step(r, 'affiliate', k).done, k));
    expect(!step(r, 'affiliate', 'produk').done && !step(r, 'affiliate', 'bank').done, 'produk/bank belum');
    await db.ref('pembimbing/C1/rewards/w1').set({ kind: 'product_aff', status: 'reversed', amountSen: 100 });
    expect(!step(await J('C1'), 'affiliate', 'produk').done, 'reversed tidak dikira');
    await db.ref('pembimbing/C1/rewards/w2').set({ kind: 'product_aff', status: 'pending', amountSen: 100 });
    expect(step(await J('C1'), 'affiliate', 'produk').done, 'produk dikira');
  });

  await T('Baca sahaja: tiada tulisan pada data pengguna/kewangan', async () => {
    const before = JSON.stringify(await val('riders')) + JSON.stringify(await val('vorders')) + JSON.stringify(await val('pembimbing'));
    await J('R2'); await J('V1'); await J('C1');
    const after = JSON.stringify(await val('riders')) + JSON.stringify(await val('vorders')) + JSON.stringify(await val('pembimbing'));
    expect(before === after, 'data berubah');
    expect((await call('jana', null, { op: 'on' })).on === true, 'on true');
  });

  await flag('janaPendapatan', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH JANA PENDAPATAN: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
