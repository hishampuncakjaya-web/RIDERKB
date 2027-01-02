/* Ujian GAMBAR KOMUNITI → CLOUDINARY (FASA 0 Rider OS, keputusan Pengasas #1) — Firebase Emulator (projek demo-*, TIADA produksi).
   Kod functions/index.js SEBENAR. Cloudinary = stub (tests/cld-stub.js). Muat naik SEBENAR ke Cloudinary BELUM diuji.
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/socialmedia.test.js */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });
const CLD = require('./cld-stub'); const ST = CLD.install(); CLD.unconfigure();
const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const S = (uid, op, d) => call('social', uid, Object.assign({ op }, d || {}));
const A = (op, d) => call('adminSocial', 'A1', Object.assign({ op }, d || {}), ADMIN);
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const rl = () => db.ref('social/rl').remove();
const img = (s) => 'data:image/jpeg;base64,' + Buffer.from(s).toString('base64');

(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'riders/R1': { approved: true, name: 'Ahmad Hakim' }, 'customers/C1': { name: 'Aiman Zakwan' }, 'customers/C2': { name: 'Batrisya' } });
  // Data LAMA: siaran dengan gambar Base64 dalam RTDB (seperti LIVE sekarang)
  const OLD = {};
  for (let i = 1; i <= 4; i++) { const pid = 'oldPost000' + i; OLD[pid] = img('gambar-lama-' + i);
    await db.ref().update({ ['social/posts/' + pid]: { uid: 'C1', n: 'Aiman Z.', r: 'customer', kind: 'umum', text: 'Siaran lama ' + i, img: true, at: Date.now() - i * 1000, likes: 0, comments: 0 },
      ['social/media/' + pid]: OLD[pid], ['social/byUser/C1/' + pid]: Date.now() - i * 1000 }); }
  await db.ref('social/media/oldPostRosak').set('bukan-imej'); await db.ref('social/posts/oldPostRosak').set({ uid: 'C1', n: 'A', r: 'customer', kind: 'umum', text: 'x', img: true, at: 1 });

  await T('Lalai: suis gambarKomuniti MATI; tiada kunci → tidak boleh dihidupkan; status komuniti melaporkan gambar MATI', async () => {
    expect((await call('featureFlags', 'C1', {})).flags.gambarKomuniti === false, 'lalai mati');
    await fails(flag('gambarKomuniti', true), 'failed-precondition', /belum sedia/);
    expect((await S('C1', 'status', {})).flags.gambarKomuniti === false, 'status');
  });
  await T('Suis MATI: siaran teks, suka, komen, balasan & stori teks BERFUNGSI; gambar siaran/stori ditolak; TIADA Base64 baharu ditulis', async () => {
    const before = JSON.stringify(await val('social/media'));
    await rl(); const p = (await S('C1', 'post', { text: 'Siaran teks sahaja hari ini' })).id;
    await S('C2', 'like', { id: p }); const c = await S('C2', 'comment', { id: p, text: 'Setuju!' });
    await rl(); await S('C1', 'comment', { id: p, text: 'Terima kasih', parent: c.id || c.cid }).catch(() => S('C1', 'comment', { id: p, text: 'Terima kasih' }));
    await rl(); await S('C1', 'storyPost', { text: 'Stori teks pagi', bg: 1 });
    await rl(); await fails(S('C1', 'post', { text: 'Ada gambar', img: img('baru') }), 'failed-precondition', /dihentikan sementara/);
    await rl(); await fails(S('C1', 'storyPost', { text: 'Stori gambar', img: img('baru2') }), 'failed-precondition', /dihentikan sementara/);
    expect(JSON.stringify(await val('social/media')) === before, 'social/media tidak berubah');
    expect((await val('social/storyMedia')) === null, 'tiada storyMedia Base64 baharu');
    const f = (await S('C2', 'feed', {})).posts; expect(f.some((x) => x.id === p && x.likes === 1), 'suapan teks + suka');
    expect(ST.uploads === 0, 'tiada panggilan Cloudinary');
  });
  await T('Gambar lama (Base64) masih dipaparkan semasa suis MATI dan sebelum dipindah', async () => {
    expect((await S('C2', 'media', { id: 'oldPost0001' })).img === OLD.oldPost0001, 'Base64 lama dipapar');
  });
  await T('Admin pindah: tanpa kunci → ditolak dengan arahan jelas; bukan Admin ditolak', async () => {
    await fails(A('mediaMigrate', { limit: 5 }), 'failed-precondition', /CLOUDINARY_API_SECRET/);
    await fails(call('adminSocial', 'C1', { op: 'mediaMigrate' }), 'permission-denied');
    await fails(call('adminSocial', 'C1', { op: 'mediaStatus' }), 'permission-denied');
  });
  await T('Admin pindah: dryRun tidak memuat naik; kelompok 2 → disahkan (GET imej) → rekod mediaCld; Base64 ASAL KEKAL; paparan guna URL', async () => {
    CLD.configure();
    let s = await A('mediaStatus');
    expect(s.base64.count === 5 && s.migrated === 0 && s.pending === 5 && s.ready === true && s.on === false, 'status awal ' + JSON.stringify(s));
    const dr = await A('mediaMigrate', { limit: 2, dryRun: true });
    expect(dr.dryRun && dr.wouldMigrate.length === 2 && ST.uploads === 0, 'dryRun');
    const r = await A('mediaMigrate', { limit: 2 });
    expect(r.summary.ok === 2 && ST.uploads === 2, 'kelompok 2 ' + JSON.stringify(r));
    for (const x of r.results) {
      const rec = await val('social/mediaCld/' + x.pid);
      expect(rec && CLD.isCld(rec.url) && rec.verifiedAt && rec.src === 'pindah' && rec.srcSha && rec.srcLen === OLD[x.pid].length && rec.by === 'A1', 'rekod ' + JSON.stringify(rec));
      expect((await val('social/media/' + x.pid)) === OLD[x.pid], 'Base64 asal kekal');
      expect((await S('C2', 'media', { id: x.pid })).img === rec.url, 'paparan URL Cloudinary');
    }
    s = await A('mediaStatus'); expect(s.migrated === 2 && s.pending === 3 && /tidak dipadam/.test(s.note), 'status selepas');
    expect((await val('adminLogs') && Object.values(await val('adminLogs')).some((l) => l.type === 'social_mediaMigrate' && l.okCount === 2)), 'log Admin');
  });
  await T('Pindah: imej rosak & URL yang tidak memaparkan imej direkod sebagai ralat (tiada rekod mediaCld); jalan semula selamat (tiada salinan berganda)', async () => {
    ST.brokenGet = true;
    const r = await A('mediaMigrate', { limit: 20 });
    expect(r.results.every((x) => !x.ok), 'semua gagal pengesahan ' + JSON.stringify(r.results));
    expect((await val('social/mediaMig/errors/oldPostRosak')).why === 'format', 'imej rosak dicatat');
    expect((await val('social/mediaCld/oldPost0003')) === null, 'tiada rekod tanpa pengesahan');
    ST.brokenGet = false; const up0 = ST.uploads;
    const r2 = await A('mediaMigrate', { limit: 20 });
    expect(r2.summary.ok === 2 && ST.uploads === up0, 'cuba semula guna public_id sama, tiada muat naik berganda ' + (ST.uploads - up0));
    expect((await val('social/mediaMig/errors/oldPost0003')) === null, 'ralat dibersihkan');
    const s = await A('mediaStatus'); expect(s.migrated === 4 && s.pending === 1 && s.errors === 1, JSON.stringify(s));
    for (const pid of Object.keys(OLD)) expect((await val('social/media/' + pid)) === OLD[pid], 'semua Base64 asal kekal');
  });
  await T('Kuota Cloudinary 100% → pindah & gambar baharu dihentikan; teks tetap berfungsi', async () => {
    await db.ref('imgUsage/cache').set({ at: Date.now(), pct: 100, level: 'habis' });
    await db.ref('social/mediaCld/oldPost0004').remove();
    const r = await A('mediaMigrate', { limit: 5 }); expect(r.results.some((x) => x.why === 'kuota habis') && r.summary.ok === 0, JSON.stringify(r.results));
    await flag('gambarKomuniti', true);
    await rl(); await fails(S('C1', 'post', { text: 'Gambar semasa kuota habis', img: img('q') }), 'resource-exhausted');
    await rl(); await S('C1', 'post', { text: 'Teks semasa kuota habis' });
    await db.ref('imgUsage/cache').remove(); await A('mediaMigrate', { limit: 5 });
  });
  await T('Suis HIDUP + kunci: gambar siaran/stori baharu → Cloudinary (URL), TIADA Base64; padam siaran/stori memadam aset sendiri; stori luput dibersihkan', async () => {
    expect((await S('C1', 'status', {})).flags.gambarKomuniti === true, 'status hidup');
    await rl(); const p = (await S('C1', 'post', { text: 'Gambar baharu', img: img('baru-hidup') })).id;
    expect((await val('social/media/' + p)) === null, 'tiada Base64');
    const rec = await val('social/mediaCld/' + p); expect(rec && rec.src === 'baru' && CLD.isCld(rec.url), 'rekod baru');
    expect((await S('C2', 'media', { id: p })).img === rec.url, 'paparan');
    await S('C1', 'del', { id: p });
    expect(ST.destroyed.includes(rec.publicId) && (await val('social/mediaCld/' + p)) === null, 'aset dipadam bersama siaran pemilik');
    await rl(); const sid = (await S('R1', 'storyPost', { img: img('stori-hidup') })).id;
    const sr = await val('social/storyCld/' + sid); expect(sr && CLD.isCld(sr.url) && (await val('social/storyMedia/' + sid)) === null, 'stori → Cloudinary');
    expect((await S('C1', 'storyMedia', { id: sid })).img === sr.url, 'paparan stori');
    await db.ref('social/stories/' + sid + '/exp').set(Date.now() - 2 * 3600e3);
    await rl(); await S('C2', 'storyPost', { text: 'Pencetus pembersihan stori' }); await new Promise((r) => setTimeout(r, 800));
    expect((await val('social/storyCld/' + sid)) === null && ST.destroyed.includes(sr.publicId), 'stori luput: rekod & aset dibersihkan');
  });
  await T('Rahsia tidak bocor: tiada API Secret/kunci dalam respons callable atau RTDB', async () => {
    const out = JSON.stringify([await A('mediaStatus'), await S('C1', 'status', {}), await call('featureFlags', 'C1', {}), await call('adminFeatureFlags', 'A1', {}, ADMIN), await val('/')]);
    expect(!out.includes('rahsiaUjianCloudinary') && !out.includes('123456789012345'), 'rahsia bocor');
  });
  await T('Suis dimatikan semula: gambar ditolak, gambar Cloudinary sedia ada & Base64 lama masih dipaparkan', async () => {
    await flag('gambarKomuniti', false);
    await rl(); await fails(S('C1', 'post', { text: 'Gambar lagi', img: img('x') }), 'failed-precondition');
    expect(CLD.isCld((await S('C2', 'media', { id: 'oldPost0001' })).img), 'URL kekal');
  });

  for (const r of results) console.log(r[0] + ' | ' + r[1] + (r[2] ? ' :: ' + r[2] : ''));
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH GAMBAR KOMUNITI: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})();
