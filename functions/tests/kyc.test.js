/* Ujian emulator: Pengesahan Identiti Rider (kyc.js).
   Kod functions/index.js SEBENAR dimuatkan; callable 'kyc' melalui .run(). Projek demo-* sahaja (tiada produksi).
   Cloudinary TIDAK dihubungi: global.__cldFetch (hanya aktif bila FUNCTIONS_EMULATOR=true) meniru API upload/destroy dan
   MENGESAHKAN tandatangan SHA-1 + type=authenticated.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/kyc.test.js" */
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true' });
const CLOUD = 'demo-cloud', KEY = '111222333', SECRET = 'rahsia-ujian-sahaja';
Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: CLOUD, CLOUDINARY_API_KEY: KEY, CLOUDINARY_API_SECRET: SECRET });
const UPLOADS = [], DESTROYED = [];
const signOk = (f) => { const { file, api_key, signature, ...signed } = f; const s = Object.keys(signed).sort().map((k) => k + '=' + signed[k]).join('&'); return api_key === KEY && signature === crypto.createHash('sha1').update(s + SECRET).digest('hex'); };
global.__cldFetch = async (url, opt = {}) => {
  const m = String(url).match(/^https:\/\/api\.cloudinary\.com\/v1_1\/([^/]+)\/image\/(upload|destroy)$/);
  if (!m || m[1] !== CLOUD || opt.method !== 'POST') return { ok: false, status: 404, json: async () => ({ error: { message: 'url ' + url } }) };
  const f = Object.fromEntries(new URLSearchParams(opt.body));
  if (!signOk(f)) return { ok: false, status: 401, json: async () => ({ error: { message: 'Invalid Signature' } }) };
  if (m[2] === 'destroy') { DESTROYED.push({ pid: f.public_id, type: f.type }); return { ok: true, status: 200, json: async () => ({ result: 'ok' }) }; }
  const pid = f.folder + '/' + f.public_id;
  UPLOADS.push({ pid, type: f.type || 'upload', file: f.file });
  return { ok: true, status: 200, json: async () => ({ public_id: pid, format: 'jpg', bytes: 1234, type: f.type || 'upload' }) };
};

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: (fs.readFileSync(path.join(__dirname, '..', 'index.js'), 'utf8').match(/ADMIN_EMAIL = "([^"]+)"/) || [])[1], email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const K = (uid, data, token) => fn.kyc.run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-ujian').toString('base64');
const IC = '900101035678';
const future = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10);
const FULL = { fullName: 'Ahmad bin Ali', ic: '900101-03-5678', licenseClass: ['B2'], licenseExpiry: future, plate: 'dab 1234', vehicle: 'Honda Wave hitam', jenis: 'Motor', emergency: { name: 'Siti Aminah', phone: '0139998888', rel: 'Isteri' } };
async function fillAll(uid, extra) {
  await K(uid, Object.assign({ op: 'save' }, FULL, extra || {}));
  for (const kind of ['ic', 'selfie', 'license', 'vehicle']) await K(uid, { op: 'upload', kind, image: IMG });
  await K(uid, { op: 'phoneCode' });
}

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'riders/R1': { name: 'Ahmad', phone: '0123456789', email: 'r1@example.test', reg: Date.now() },
    'riders/R2': { name: 'Akaun Kedua', phone: '0111111111', reg: Date.now() },
    'riders/R3': { name: 'Rider Lama', phone: '0122222222', approved: true },
    'customers/C1': { name: 'Pelanggan', phone: '60123' }
  });

  await T('Bukan Rider / tanpa log masuk ditolak; Rider baharu status "none"', async () => {
    await fails(K(null, { op: 'me' }), 'unauthenticated');
    await fails(K('C1', { op: 'me' }), 'permission-denied', /Rider/);
    const m = await K('R1', { op: 'me' });
    expect(m.status === 'none' && m.uploadReady === true && m.docs.ic === false && !m.legacy, JSON.stringify(m));
    const old = await K('R3', { op: 'me' }); expect(old.legacy === true, 'rider lama ditanda legacy');
  });

  await T('Simpan maklumat: MyKad disahkan (12 digit, tarikh sah, umur ≥18); MyKad penuh TIDAK disimpan (4 digit + hash)', async () => {
    await fails(K('R1', { op: 'save', ic: '12345' }), 'invalid-argument', /MyKad/);
    await fails(K('R1', { op: 'save', ic: '901301035678' }), 'invalid-argument', /MyKad/);
    const yy = String((new Date().getUTCFullYear() - 10) % 100).padStart(2, '0');
    await fails(K('R1', { op: 'save', ic: yy + '0101035678' }), 'failed-precondition', /18 tahun/);
    await fails(K('R1', { op: 'save', fullName: '12' }), 'invalid-argument');
    await fails(K('R1', { op: 'save', licenseExpiry: '2001-01-01' }), 'failed-precondition', /tamat/);
    await fails(K('R1', { op: 'save', plate: '!!!' }), 'invalid-argument', /plat/);
    await fails(K('R1', { op: 'save', emergency: { name: 'Diri', phone: '0123456789', rel: 'Diri' } }), 'invalid-argument', /berbeza/);
    await fails(K('R1', { op: 'save', social: { fb: 'https://evil.example/x' } }), 'invalid-argument', /media sosial/);
    const m = await K('R1', Object.assign({ op: 'save', social: { fb: 'https://www.facebook.com/ahmad.ali', tiktok: '@ahmadrider', ig: '' } }, FULL));
    expect(m.status === 'draft' && m.fullName === 'AHMAD BIN ALI' && m.icLast4 === '5678' && m.plate === 'DAB 1234', JSON.stringify(m));
    const raw = await val('kyc/R1');
    expect(!JSON.stringify(raw).includes(IC) && /^[0-9a-f]{40}$/.test(raw.icHash) && raw.icLast4 === '5678', 'MyKad penuh tidak boleh disimpan');
    expect(raw.social.fb === 'https://www.facebook.com/ahmad.ali' && raw.social.tiktok === '@ahmadrider' && !raw.social.ig, JSON.stringify(raw.social));
    expect((await val('riders/R1/plate')) === 'DAB 1234', 'plat rider dikemas kini');
  });

  await T('Muat naik dokumen: Cloudinary PERIBADI (authenticated, ditandatangani); RTDB simpan public_id sahaja; jenis tidak sah ditolak', async () => {
    await fails(K('R1', { op: 'upload', kind: 'lain', image: IMG }), 'invalid-argument');
    await fails(K('R1', { op: 'upload', kind: 'ic', image: 'bukan-gambar' }), 'invalid-argument');
    for (const kind of ['ic', 'selfie', 'license', 'vehicle']) await K('R1', { op: 'upload', kind, image: IMG });
    expect(UPLOADS.length === 4 && UPLOADS.every((u) => u.type === 'authenticated' && u.pid.startsWith('myriderku/kyc/R1/')), JSON.stringify(UPLOADS.map((u) => u.pid + ':' + u.type)));
    const raw = await val('kyc/R1');
    expect(!JSON.stringify(raw).includes('base64') && raw.docs.ic.pid.startsWith('myriderku/kyc/R1/ic_'), 'tiada Base64 dalam RTDB');
    const oldPid = raw.docs.ic.pid;
    await new Promise((r) => setTimeout(r, 1100));
    await K('R1', { op: 'upload', kind: 'ic', image: IMG });
    await new Promise((r) => setTimeout(r, 200));
    expect(DESTROYED.some((d) => d.pid === oldPid && d.type === 'authenticated'), 'gambar lama yang diganti dipadam');
  });

  await T('Hantar: belum lengkap ditolak dengan senarai jelas; lengkap → "submitted" + barisan Admin', async () => {
    const e = await fails(K('R1', { op: 'submit' }), 'failed-precondition', /Belum lengkap/);
    expect(/telefon WhatsApp/.test(e.message) && /akaun bank/.test(e.message) && /persetujuan/.test(e.message), e.message);
    const pc = await K('R1', { op: 'phoneCode' }); expect(/^\d{6}$/.test(pc.code), 'kod 6 digit');
    const again = await K('R1', { op: 'phoneCode' }); expect(again.code === pc.code, 'kod stabil');
    await fails(K('R1', { op: 'submit', consent: true }), 'failed-precondition', /^Belum lengkap: akaun bank\.$/);
    await db.ref('bankAccounts/R1').set({ bankCode: 'MBBEMYKL', accountNo: '512345678901', accountName: 'AHMAD BIN ALI', status: 'rejected' });
    await fails(K('R1', { op: 'submit', consent: true }), 'failed-precondition', /akaun bank/);
    expect((await K('R1', { op: 'me' })).todo.join() === 'Akaun bank', 'bank ditolak masih tertinggal');
    await db.ref('bankAccounts/R1/status').set('pending'); expect((await K('R1', { op: 'me' })).todo.length === 0, 'bank menunggu semakan = lengkap');
    const m = await K('R1', { op: 'submit', consent: true });
    expect(!JSON.stringify(m).includes('512345678901'), 'nombor akaun tidak dipulangkan');
    expect(m.status === 'submitted' && (await val('kycQueue/R1')) > 0, 'dalam barisan');
    await fails(K('R1', { op: 'save', vehicle: 'Tukar' }), 'failed-precondition', /disemak/);
    await fails(K('R1', { op: 'upload', kind: 'ic', image: IMG }), 'failed-precondition');
    await fails(K('R1', { op: 'submit', consent: true }), 'failed-precondition');
  });

  await T('Admin sahaja: senarai & butiran (pautan gambar bertandatangan, tamat 10 minit; tiada MyKad penuh)', async () => {
    await fails(K('R1', { op: 'adminList' }), 'permission-denied');
    await fails(K('R1', { op: 'adminGet', uid: 'R1' }), 'permission-denied');
    const l = await K('ADM', { op: 'adminList' }, ADMIN);
    expect(l.list.length === 1 && l.list[0].uid === 'R1' && l.list[0].fullName === 'AHMAD BIN ALI' && l.statusMap.R1 === 'submitted', JSON.stringify(l.list));
    const g = await K('ADM', { op: 'adminGet', uid: 'R1' }, ADMIN);
    expect(g.imgs.ic && /\/image\/download\?/.test(g.imgs.ic.url) && /type=authenticated/.test(g.imgs.ic.url) && /expires_at=/.test(g.imgs.ic.url) && /signature=/.test(g.imgs.ic.url), 'pautan bertandatangan');
    expect(g.expiresAt - Date.now() <= 600e3 + 2000, 'tamat 10 minit');
    expect(g.icLast4 === '5678' && !JSON.stringify(g).includes(IC) && !('icHash' in g), 'MyKad penuh/hash tidak dihantar');
    expect(g.phone.code && g.emergency.phone === '0139998888' && g.social.tiktok === '@ahmadrider' && g.account.phone === '0123456789', 'butiran lengkap');
  });

  await T('Admin: lulus perlukan SEMUA semakan; tolak perlukan sebab; Rider betulkan & hantar semula; lulus → riders/approved=true', async () => {
    await fails(K('ADM', { op: 'adminDecide', uid: 'R1', approve: true, checks: { name: true } }, ADMIN), 'failed-precondition', /Tandakan semua/);
    await fails(K('ADM', { op: 'adminDecide', uid: 'R1', approve: false, reason: '' }, ADMIN), 'invalid-argument', /sebab/);
    await K('ADM', { op: 'adminDecide', uid: 'R1', approve: false, reason: 'Gambar selfie kabur, sila ambil semula.' }, ADMIN);
    const m = await K('R1', { op: 'me' });
    expect(m.status === 'rejected' && /selfie kabur/.test(m.rejectReason) && !(await val('kycQueue/R1')) && (await val('riders/R1/approved')) !== true, JSON.stringify(m));
    await K('R1', { op: 'upload', kind: 'selfie', image: IMG });
    await K('R1', { op: 'submit' });
    const all = { name: true, selfie: true, license: true, plate: true, phone: true };
    await db.ref('akademi/R1/status').set('draft');   // Akademi belum lulus → identiti disahkan TETAPI akaun belum aktif
    const ap = await K('ADM', { op: 'adminDecide', uid: 'R1', approve: true, checks: all }, ADMIN);
    expect(ap.needAkademi === true && (await val('riders/R1/approved')) !== true && (await val('kyc/R1/status')) === 'approved' && !(await val('kycQueue/R1')), 'wajib Akademi: ' + JSON.stringify(ap));
    // Akademi lulus (Admin) → akaun aktif automatik
    await db.ref('akademi/R1').update({ status: 'submitted' });
    const AK = require('../akademi')(db, (r) => r.auth.uid, () => true, {});
    const ar = await AK.akademi({ auth: { uid: 'ADM' }, data: { op: 'adminDecide', uid: 'R1', pass: true } });
    expect(ar.activated === true && (await val('riders/R1/approved')) === true, 'diluluskan selepas Akademi');
    expect((await K('R1', { op: 'me' })).status === 'approved', 'status rider');
    await fails(K('R1', { op: 'save', vehicle: 'Yamaha' }), 'failed-precondition', /sudah disahkan/);
    await fails(K('ADM', { op: 'adminDecide', uid: 'R1', approve: true, checks: all }, ADMIN), 'failed-precondition');
    const au = Object.values((await val('kycAudit')) || {}).map((a) => a.action);
    expect(['submitted', 'viewed', 'rejected', 'approved'].every((a) => au.includes(a)), 'jejak audit: ' + au);
  });

  await T('MyKad sama digunakan akaun lain → ditanda pendua; Admin mesti sahkan semakan pendua sebelum lulus', async () => {
    await fillAll('R2', { fullName: 'Ahmad bin Ali', emergency: { name: 'Abu Bakar', phone: '0137776666', rel: 'Abang' } });
    await db.ref('bankAccounts/R2').set({ bankCode: 'MBBEMYKL', accountNo: '512345678902', accountName: 'AHMAD BIN ALI', status: 'pending' });
    await K('R2', { op: 'submit', consent: true });
    const g = await K('ADM', { op: 'adminGet', uid: 'R2' }, ADMIN);
    expect(g.dups.length === 1 && g.dups[0].uid === 'R1' && g.dups[0].name === 'Ahmad', JSON.stringify(g.dups));
    const l = await K('ADM', { op: 'adminList' }, ADMIN); expect(l.list.find((x) => x.uid === 'R2').dup === true, 'tanda pendua dalam senarai');
    const all = { name: true, selfie: true, license: true, plate: true, phone: true };
    await fails(K('ADM', { op: 'adminDecide', uid: 'R2', approve: true, checks: all }, ADMIN), 'failed-precondition', /MyKad ini sudah digunakan/);
    await K('ADM', { op: 'adminDecide', uid: 'R2', approve: false, reason: 'MyKad sama dengan akaun lain. Hubungi Pasukan Sokongan MYRIDERKU.' }, ADMIN);
    expect((await val('riders/R2/approved')) !== true, 'tidak diluluskan');
  });

  await T('Penyimpanan: dokumen permohonan ditolak > 30 hari dipadam dari Cloudinary; yang diluluskan kekal', async () => {
    await db.ref('kyc/R2/reviewedAt').set(Date.now() - 31 * 864e5);
    const before = DESTROYED.length;
    const r = await require('../kyc')(db, () => {}, () => false, { cld: { cloudName: () => CLOUD, apiKey: () => KEY, apiSecret: () => SECRET } }).cleanup();
    expect(r.removed === 4 && DESTROYED.length - before === 4 && !(await val('kyc/R2/docs')), JSON.stringify(r));
    expect(Object.keys((await val('kyc/R1/docs')) || {}).length === 4, 'dokumen Rider diluluskan kekal');
  });

  await T('Cloudinary belum ditetapkan → muat naik ditolak dengan mesej jelas (fail-closed)', async () => {
    const k2 = require('../kyc')(db, (req) => { if (!req.auth) throw new Error('x'); }, () => false, { cld: { cloudName: () => '', apiKey: () => '', apiSecret: () => '' } });
    await db.ref('riders/R9').set({ name: 'Baru', phone: '0100000000' });
    await fails(k2.kyc({ auth: { uid: 'R9' }, data: { op: 'upload', kind: 'ic', image: IMG } }), 'failed-precondition', /belum diaktifkan/);
  });

  await T('Bimbingan: Rider belum hantar nampak senarai langkah tinggal; Admin "Ingatkan Rider" (had 20 jam); jadual harian makin jarang, maks 5 kali, termasuk Akademi', async () => {
    await db.ref('riders/R7').set({ name: 'Rider Tujuh', phone: '0107777777', createdAt: Date.now() });
    const me = await K('R7', { op: 'me' }); expect(Array.isArray(me.todo) && me.todo.length === 10 && me.todo[0] === 'Maklumat MyKad', JSON.stringify(me.todo));
    await fails(K('R7', { op: 'adminRemind', uid: 'R7' }), 'permission-denied');
    const r1 = await K('ADM', { op: 'adminRemind', uid: 'R7' }, ADMIN); expect(r1.sent === true && r1.todo.length === 10, JSON.stringify(r1));
    const r2 = await K('ADM', { op: 'adminRemind', uid: 'R7' }, ADMIN); expect(r2.sent === false, 'had 20 jam');
    const r3 = await K('ADM', { op: 'adminRemind', uid: 'R1' }, ADMIN); expect(r3.sent === false, 'Rider diluluskan tidak diingatkan');
    await db.ref('kycRemind/R7').set({ n: 1, at: 0 });
    const k3 = require('../kyc')(db, () => {}, () => false, { cld: { cloudName: () => CLOUD, apiKey: () => KEY, apiSecret: () => SECRET } });
    const d = await k3.remindDaily(); expect(d.sent >= 1 && (await val('kycRemind/R7/n')) === 2, JSON.stringify(d));
    const W = []; await db.ref('kyc/R7').set({ status: 'draft', phone: { code: '123456', at: 1 } }); await db.ref('kycRemind/R7').set({ n: 0, at: 0 });
    const k4 = require('../kyc')(db, () => {}, () => false, { cld: { cloudName: () => CLOUD, apiKey: () => KEY, apiSecret: () => SECRET }, wa: async (x, t) => { W.push(t); throw new Error('Meta gagal'); } });
    const d4 = await k4.remindDaily(); expect(d4.sent >= 1 && W.length >= 1 && W[0].length === 9 && (await val('kycRemind/R7/n')) === 1, 'WhatsApp gagal tidak menghalang: ' + JSON.stringify([d4, W]));
    await db.ref('kycRemind/R7').set({ n: 5, at: 0 }); await k3.remindDaily(); expect((await val('kycRemind/R7/n')) === 5, 'maks 5 kali');
    const H = 864e5; await db.ref('kycRemind/R7').set({ n: 1, at: Date.now() - H }); await k3.remindDaily(); expect((await val('kycRemind/R7/n')) === 1, 'selang 2 hari belum cukup');
    await db.ref('kycRemind/R7').set({ n: 1, at: Date.now() - 2 * H }); await k3.remindDaily(); expect((await val('kycRemind/R7/n')) === 2, 'selang 2 hari cukup');
    // identiti lulus, Akademi belum: kiraan baharu dan pautan ke Akademi
    const P = []; const k5 = require('../kyc')(db, () => {}, () => false, { cld: { cloudName: () => CLOUD, apiKey: () => KEY, apiSecret: () => SECRET }, push: { toUser: async (u, r, m) => { P.push([u, m]); } } });
    await db.ref('kyc/R7/status').set('approved'); await db.ref('kycRemind/R7').set({ n: 5, at: Date.now() - 2 * H }); await k5.remindDaily();
    const p7 = P.filter((x) => x[0] === 'R7'); expect(p7.length === 1 && p7[0][1].url === 'akademi.html' && (await val('kycRemind/R7/n')) === 1 && (await val('kycRemind/R7/lk')) === 'ak', JSON.stringify(p7));
    for (const st of ['submitted', 'passed']) { await db.ref('akademi/R7').set({ status: st }); await db.ref('kycRemind/R7').set({ n: 1, at: 0, lk: 'ak' }); P.length = 0; await k5.remindDaily(); expect(!P.filter((x) => x[0] === 'R7').length, 'giliran Admin, Rider tidak diganggu: ' + st); }
    await db.ref('akademi/R7').remove(); await db.ref('riders/R7/approved').set(false); P.length = 0; await k5.remindDaily(); expect(!P.filter((x) => x[0] === 'R7').length, 'digantung tidak diingatkan');
  });

  await T('🚗 Jenis kenderaan: wajib dalam KYC; Kereta disahkan Admin → kenderaan/{uid}; job Kereta hanya pemandu Kereta (dispatch + acceptOrder)', async () => {
    // R1 diluluskan sebagai Motor (jenis dalam FULL) → kenderaan/R1 = Motor
    expect((await val('kenderaan/R1')) === 'Motor', 'lulus KYC → Motor: ' + await val('kenderaan/R1'));
    await fails(K('R1', { op: 'jenisMinta', jenis: 'Kereta', plate: 'WXY 9', model: 'Perodua Myvi putih' }), 'failed-precondition', /D\/DA/);   // lesen B2 sahaja
    await db.ref('kyc/R1/licenseClass').set(['B2', 'D']);
    await fails(K('R1', { op: 'jenisMinta', jenis: 'Kereta', plate: '!!', model: 'Myvi' }), 'invalid-argument', /plat/);
    const m = await K('R1', { op: 'jenisMinta', jenis: 'Kereta', plate: 'wxy 9', model: 'Perodua Myvi putih' });
    expect(m.jenisMinta && m.jenisMinta.plate === 'WXY 9' && (await val('kenderaan/R1')) === 'Motor', 'belum disahkan = masih Motor');
    await fails(K('R1', { op: 'adminJenis', uid: 'R1', ok: true }), 'permission-denied');
    const L = await K('ADM', { op: 'adminJenis', list: true }, ADMIN); expect(L.list.length === 1 && L.list[0].minta.j === 'Kereta', JSON.stringify(L));
    // job Kereta: rider Motor ditolak; selepas lulus diterima
    await db.ref().update({ 'riders/R1/online': true, 'riders/R1/approved': true, 'riders/RM/online': true, 'riders/RM/approved': true,
      'orders/ORDKERETA1': { status: 'baru', vehicle: 'Kereta', pay: 'online', customerUid: 'CX', createdAt: Date.now(), pick: { lat: 6.1, lng: 102.2 }, drop: { lat: 6.12, lng: 102.2 } } });
    const AO = (uid, id) => fn.acceptOrder.run({ auth: { uid, token: {} }, data: { orderId: id }, rawRequest: { headers: {} } });
    const FL = (on) => fn.adminFeatureFlags.run({ auth: { uid: 'ADM', token: ADMIN }, data: { set: { kenderaanKereta: on }, confirm: on ? 'AKTIF' : 'HENTI' }, rawRequest: { headers: {} } });
    // Suis MATI (lalai): tingkah laku asal — sekatan Kereta tidak dikuatkuasakan
    await db.ref('orders/ORDKERETA0').set({ status: 'baru', vehicle: 'Kereta', pay: 'online', customerUid: 'CX', createdAt: Date.now(), pick: { lat: 6.1, lng: 102.2 }, drop: { lat: 6.12, lng: 102.2 } });
    const off = await AO('RM', 'ORDKERETA0'); expect(off && (await val('orders/ORDKERETA0/riderUid')) === 'RM', 'suis MATI → asal: ' + JSON.stringify(off));
    await db.ref('riders/RM/walletReserved').set(0);
    await FL(true);
    await fails(AO('RM', 'ORDKERETA1'), 'failed-precondition', /memerlukan Kereta/);
    await fails(AO('R1', 'ORDKERETA1'), 'failed-precondition', /memerlukan Kereta/);
    await db.ref('riders/R1/vehicle').set('Kereta');   // rider cuba "naik taraf" sendiri melalui riders/{uid} → TIDAK berkesan
    await fails(AO('R1', 'ORDKERETA1'), 'failed-precondition', /memerlukan Kereta/);
    await K('ADM', { op: 'adminJenis', uid: 'R1', ok: true }, ADMIN);
    expect((await val('kenderaan/R1')) === 'Kereta' && !(await val('jenisQueue/R1')) && (await val('kyc/R1/plate')) === 'WXY 9', 'disahkan');
    const ok = await AO('R1', 'ORDKERETA1'); expect(ok && (await val('orders/ORDKERETA1/riderUid')) === 'R1', JSON.stringify(ok));
    // dispatch: calon job Kereta hanya pemandu Kereta disahkan
    const D = require('../dispatch'); const now = Date.now();
    await db.ref().update({ 'riders/R1/lat': 6.1, 'riders/R1/lng': 102.2, 'riders/R1/t': now, 'riders/RM/lat': 6.1, 'riders/RM/lng': 102.2, 'riders/RM/t': now, 'riders/RM/vehicle': 'Kereta' });
    const DO = D(db, () => null); await DO.offer('ORDK0', { vehicle: 'Kereta', pay: 'online', pick: { lat: 6.1, lng: 102.2 } }); expect((await val('dispatch/ORDK0/candidates')).RM != null, 'suis MATI: asal');
    const DA = D(db, () => null, async (k) => k === 'kenderaanKereta'); await DA.offer('ORDK2', { vehicle: 'Kereta', pay: 'online', pick: { lat: 6.1, lng: 102.2 } });
    const c = (await val('dispatch/ORDK2/candidates')) || {}; expect(c.R1 != null && c.RM == null, 'calon Kereta ' + JSON.stringify(c));
    await DA.offer('ORDM2', { vehicle: 'Motor', pay: 'online', pick: { lat: 6.1, lng: 102.2 } });
    const c2 = (await val('dispatch/ORDM2/candidates')) || {}; expect(c2.R1 != null && c2.RM != null, 'job Motor: semua ' + JSON.stringify(c2));
    // turun taraf ke Motor: serta-merta, tanpa semakan
    await K('R1', { op: 'jenisMinta', jenis: 'Motor' }); expect((await val('kenderaan/R1')) === 'Motor', 'turun Motor');
    const rules = JSON.parse(require('fs').readFileSync(__dirname + '/../../rules-candidates/database.rules.V93_CANDIDATE.json', 'utf8')).rules;
    expect(!rules.kenderaan && !rules.jenisQueue, 'rules tidak membuka kenderaan/*');
  });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + ' | ' + r[1] + (r[2] ? '\n      → ' + r[2] : '')));
  console.log('JUMLAH PENGESAHAN IDENTITI: ' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
