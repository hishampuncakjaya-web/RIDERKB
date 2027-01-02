/* Ujian TEMPOH SIMPAN GAMBAR — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR. Cloudinary = stub.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/imgretention.test.js */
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
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const R = (op, d) => call('adminImgRetention', 'A1', Object.assign({ op }, d || {}), ADMIN);
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const DAY = 864e5, now = Date.now();
const img = (s) => 'data:image/jpeg;base64,' + Buffer.from(s).toString('base64');
const post = (pid, kind, ageDays, r) => ({ ['social/posts/' + pid]: { uid: 'C1', n: 'Aiman Z.', r: r || 'customer', kind, text: 'Teks ' + pid, img: true, at: now - ageDays * DAY, likes: 3, comments: 1 },
  ['social/media/' + pid]: img('g-' + pid), ['social/comments/' + pid + '/c1']: { uid: 'C2', text: 'Komen kekal', at: now } });

(async () => {
  await db.ref().set(null);
  const orders = {
    ordLama00001: { status: 'selesai', riderUid: 'R1', customerUid: 'C1', t: { selesai: now - 40 * DAY }, dropPhoto: now - 40 * DAY, pickPhoto: now - 40 * DAY },
    ordBaru00001: { status: 'selesai', riderUid: 'R1', customerUid: 'C1', t: { selesai: now - 5 * DAY }, dropPhoto: now - 5 * DAY },
    ordAktif0001: { status: 'diambil', riderUid: 'R1', customerUid: 'C1', createdAt: now - 60 * DAY, pickPhoto: now - 60 * DAY },
    ordBatal0001: { status: 'batal', customerUid: 'C1', t: { batal: now - 31 * DAY } }
  };
  await db.ref().update(Object.assign({ orders, 'riders/R1': { approved: true, name: 'Ahmad', wallet: 55, walletReserved: 5 }, 'ledger/x1': { amt: 7.9, at: now },
      'proofs/ordLama00001': img('hantar-lama'), 'proofsP/ordLama00001': img('ambil-lama'), 'proofs/ordBaru00001': img('hantar-baru'),
      'proofsP/ordAktif0001': img('ambil-aktif'), 'proofsP/ordBatal0001': img('ambil-batal'), 'proofs/ordHilang001': img('yatim'),
      'vcover/V1': { d: img('sampul'), at: now - 400 * DAY }, 'settings/pay': { qr: 'https://res.cloudinary.com/x/qr.png' } },
    post('pSiaranLama1', 'umum', 35), post('pSiaranBaru1', 'tips', 5), post('pUlasanLama1', 'ulasan', 100), post('pUlasanMuda1', 'ulasan', 40),
    post('pPengumuman1', 'pengumuman', 200, 'admin')));
  // salinan Cloudinary bagi siaran lama (seperti selepas pindah)
  await call('adminFeatureFlags', 'A1', {}, ADMIN);
  const mig = await call('adminSocial', 'A1', { op: 'mediaMigrate', limit: 20 }, ADMIN);
  expect(mig.summary.ok === 5, 'pindah sediakan ' + JSON.stringify(mig.summary));
  const keepFin = JSON.stringify([await val('orders'), await val('riders'), await val('ledger'), await val('vcover'), await val('settings/pay')]);

  await T('Lalai MATI: jadual & automatik tidak memadam apa-apa; bukan Admin ditolak', async () => {
    const g = await R('get'); expect(g.conf.on === false && g.conf.days.siaran === 30 && g.conf.days.ulasan === 90 && g.conf.days.bukti === 30, JSON.stringify(g.conf));
    await fn.imgRetention.run({}); await call('social', 'C1', { op: 'feed' });
    expect((await val('social/media/pSiaranLama1')) && (await val('proofs/ordLama00001')), 'tiada pemadaman');
    await fails(call('adminImgRetention', 'C1', { op: 'get' }), 'permission-denied');
    await fails(R('run'), 'failed-precondition', /Hidupkan/);
  });
  await T('Tetapan: had tempoh dikuatkuasa; hidupkan perlu taip AKTIF; dilog', async () => {
    await fails(R('set', { days: { siaran: 1 } }), 'invalid-argument');
    await fails(R('set', { on: true, confirm: 'ya' }), 'failed-precondition', /AKTIF/);
    const r = await R('set', { days: { siaran: 30, ulasan: 90, bukti: 30 } }); expect(r.conf.on === false, 'masih mati');
  });
  await T('Semak (dryRun): senarai tepat; TIADA pemadaman', async () => {
    const r = (await R('dry')).result;
    expect(r.siaran === 1 && r.ulasan === 1 && r.bukti === 2 && r.buktiP === 2 && r.kept === 1, 'kiraan ' + JSON.stringify(r));
    const ids = r.items.map((x) => x.id).sort().join(',');
    expect(ids === 'ordBatal0001,ordHilang001,ordLama00001,ordLama00001,pSiaranLama1,pUlasanLama1', ids);
    expect((await val('social/media/pSiaranLama1')) && (await val('proofs/ordLama00001')) && (await val('social/mediaCld/pSiaranLama1')), 'masih ada');
    expect(!(await val('imgRet/runs')), 'dry tidak direkod sebagai larian');
  });
  await T('Hidup + larian: hanya gambar melebihi tempoh dibuang; teks/suka/komen kekal; aset Cloudinary dipadam; bukti pesanan aktif & baru kekal', async () => {
    await R('set', { on: true, confirm: 'AKTIF' });
    const r = (await R('run')).result; expect(r.siaran === 1 && r.ulasan === 1 && r.bukti === 2 && r.buktiP === 2, JSON.stringify(r));
    for (const pid of ['pSiaranLama1', 'pUlasanLama1']) {
      const p = await val('social/posts/' + pid);
      expect(p.img === false && p.imgExp && p.text === 'Teks ' + pid && p.likes === 3 && p.comments === 1, 'siaran kekal tanpa gambar ' + JSON.stringify(p));
      expect((await val('social/media/' + pid)) === null && (await val('social/mediaCld/' + pid)) === null && (await val('social/comments/' + pid + '/c1')), 'gambar dibuang, komen kekal');
      expect(ST.destroyed.some((x) => x.endsWith('p_' + pid)), 'aset Cloudinary dipadam ' + pid);
    }
    for (const pid of ['pSiaranBaru1', 'pUlasanMuda1', 'pPengumuman1']) expect((await val('social/media/' + pid)) && (await val('social/posts/' + pid + '/img')) === true, 'kekal ' + pid);
    expect((await val('proofs/ordLama00001')) === null && (await val('proofsP/ordLama00001')) === null && (await val('proofsP/ordBatal0001')) === null && (await val('proofs/ordHilang001')) === null, 'bukti lama dibuang');
    expect((await val('proofs/ordBaru00001')) && (await val('proofsP/ordAktif0001')), 'bukti baru & pesanan aktif kekal');
    expect(JSON.stringify([await val('orders'), await val('riders'), await val('ledger'), await val('vcover'), await val('settings/pay')]) === keepFin, 'pesanan, wallet, ledger, sampul kedai, QR TIDAK disentuh');
    const feed = (await call('social', 'C2', { op: 'feed' })).posts; expect(feed.find((x) => x.id === 'pSiaranLama1').img === false, 'suapan tanpa gambar');
    const log = Object.values(await val('adminLogs')); expect(log.some((l) => l.type === 'img_retention' && l.to.on === true), 'log Admin');
    { const rs = (await R('get')).runs; expect(rs.some((x) => x.by === 'A1' && x.siaran === 1) && rs.every((x) => !x.items), 'larian direkod (Admin + automatik dari suapan) ' + rs.length); }
  });
  await T('Automatik melalui Komuniti: paling kerap setiap 6 jam (tiada cron tambahan)', async () => {
    await db.ref().update(post('pSiaranLama2', 'umum', 50)); await db.ref('imgRet/lastRun').set(now - 7 * 3600e3);
    await call('social', 'C1', { op: 'feed' }); await new Promise((r) => setTimeout(r, 1200));
    expect((await val('social/media/pSiaranLama2')) === null, 'larian automatik');
    await db.ref().update(post('pSiaranLama3', 'umum', 50));
    await call('social', 'C1', { op: 'feed' }); await new Promise((r) => setTimeout(r, 1200));
    expect((await val('social/media/pSiaranLama3')), 'dalam 6 jam: tidak dijalankan lagi');
    await fn.imgRetention.run({}); expect((await val('social/media/pSiaranLama3')) === null, 'jadual harian berjalan');
  });
  await T('Dimatikan semula (HENTI): tiada lagi pemadaman', async () => {
    await R('set', { on: false, confirm: 'HENTI' });
    await db.ref().update(post('pSiaranLama4', 'umum', 50)); await fn.imgRetention.run({});
    expect((await val('social/media/pSiaranLama4')), 'mati: kekal');
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' :: ' + r[2] : ''));
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH TEMPOH SIMPAN GAMBAR: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})();
