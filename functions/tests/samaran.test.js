/* 🎭 Nama samaran: tapisan, keunikan, had tukar, Admin, dan paparan Komuniti + ranking. Emulator database sahaja. */
process.env.FIREBASE_DATABASE_EMULATOR_HOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-myriderku', databaseURL: `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST}?ns=demo-myriderku` });
const db = admin.database();
let on = false, t0 = Date.now(), ok = 0, bad = 0;
const T = (n, c, x) => { c ? ok++ : bad++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' → ' + JSON.stringify(x))); };
const auth = (r) => { if (!r.auth) throw Object.assign(new Error('login'), { code: 'unauthenticated' }); return r.auth.uid; }, isAdmin = (r) => !!(r.auth && r.auth.uid === 'ADM');
const feat = { isOn: async (k) => (k === 'namaSamaran' ? on : true), require: async () => {}, api: { featureFlags: async () => ({ flags: { namaSamaran: on } }) } }, push = { toUser: async () => ({ sent: 0 }) };
const M = require('../samaran')(db, auth, isAdmin, feat, { screen: require('../social').screen, now: () => t0, ttl: 0 });
const call = (uid, data) => M.api.samaran({ auth: uid ? { uid } : null, data }), kod = async (p) => { try { await p; return 'ok'; } catch (e) { return e.code || e.message; } };
const simpan = (u, nama) => call(u, { op: 'simpan', nama });
(async () => {
  await db.ref().set(null);
  await db.ref().update({ 'customers/C1': { name: 'Contohan Bin Ujianto', phone: '0100000001' }, 'customers/C2': { name: 'Sampel Dua', phone: '0100000002' }, 'customers/C3': { name: 'Blok Tiga', status: 'blocked' },
    'riders/R1': { name: 'Penguji Bin Jalanan', approved: true }, 'vendors/V1': { name: 'Pemilik Kedai', shop: 'Warung Contoh', approved: true }, 'vshops/V1': { name: 'Warung Contoh' } });
  const social = require('../social')(db, auth, isAdmin, feat, async () => ({}), push, {}, M), S = (u, d) => social.api.social({ auth: { uid: u }, data: d });
  T('suis mati: tidak aktif', (await simpan('C1', 'Helang Biru')).on === false && !(await db.ref('samaran').once('value')).exists());
  T('suis mati: Komuniti seperti asal', (await S('C1', { op: 'status' })).me.n === 'Contohan B.');
  on = true;
  T('perlu log masuk', await kod(call(null, {})) === 'unauthenticated');
  for (const [n, w] of [['Contohan Ujianto', 'nama sebenar'], ['Abang 0123456', 'nombor'], ['Admin Satu', 'admin'], ['MYR1DERKU Rasmi', 'menyamar (nombor ganti huruf)'], ['b0doh', 'kasar'], ['x', 'pendek'], ['<b>ok</b>', 'simbol'], ['A'.repeat(21), 'panjang']]) T('tolak ' + w, await kod(simpan('C1', n)) === 'invalid-argument');
  T('tolak nama kedai', await kod(simpan('C1', 'warung  CONTOH')) === 'already-exists');
  T('kedai sahaja tidak boleh', await kod(simpan('V1', 'Tangan Emas')) === 'failed-precondition');
  T('akaun disekat tidak boleh', await kod(simpan('C3', 'Helang Biru')) === 'failed-precondition');
  T('gagal tidak mengunci had', !(await db.ref('samaran/had').once('value')).exists());
  T('simpan', (await simpan('C1', '  Helang   Biru ')).n === 'Helang Biru');
  T('nama unik (huruf/ruang berbeza)', await kod(simpan('C2', 'HELANG-biru')) === 'already-exists' && !(await db.ref('samaran/had/C2').once('value')).exists());
  T('had 7 hari', await kod(simpan('C1', 'Kaki Makan')) === 'failed-precondition');
  const dua = await Promise.all([kod(simpan('C2', 'Bintang Senja')), kod(simpan('R1', 'Bintang Senja'))]);
  T('dua orang serentak: seorang sahaja', dua.filter((x) => x === 'ok').length === 1, dua);
  await db.ref('samaran').update({ 'u/C2': null, 'u/R1': null, 'had/C2': null, 'had/R1': null, i: { [M_k('Helang Biru')]: 'C1' } });
  const serentak = await Promise.all([kod(simpan('C2', 'Kaki Makan')), kod(simpan('C2', 'Geng Lapar'))]);
  T('satu pengguna serentak: satu nama sahaja', serentak.filter((x) => x === 'ok').length === 1, serentak);
  T('Rider simpan', (await simpan('R1', 'Wira Dua Roda')).n === 'Wira Dua Roda');

  // Komuniti
  const p = await S('C1', { op: 'post', kind: 'umum', text: 'Salam kawan-kawan semua, apa khabar hari ini?' });
  const ps = Object.entries((await db.ref('social/posts').once('value')).val() || {});
  T('siaran guna samaran', ps.length === 1 && ps[0][1].n === 'Helang Biru', ps);
  const v = await S('C2', { op: 'profile', uid: 'V1' }).catch((e) => ({ profile: { n: e.message } }));
  T('kedai kekal nama kedai', v.profile.n === 'Warung Contoh', v.profile);
  // Ranking
  const perf = require('../perf')(db, auth, isAdmin, { feat, samaran: () => M }), now = Date.now();
  const O = {}; for (let i = 0; i < 5; i++) O['o' + i] = { riderUid: 'R1', customerUid: 'X' + i, status: 'selesai', createdAt: now - 5000, updatedAt: now - 1000, doneAt: now - 1000, t: { selesai: now - 1000 } };
  await db.ref('orders').set(O);
  const pb = await perf.perfBoard({ auth: { uid: 'C1' }, data: { role: 'rider', period: 'month' } });
  T('ranking Prestasi', pb.rows.length === 1 && pb.rows[0].n === 'Wira Dua Roda', pb.rows);
  const duta = require('../duta')(db, auth, { push, samaran: M }); const award = duta.award || (duta._ && duta._.award);
  if (award) await award('C1', 'signup', 's1'); else { const mt = new Date(now + 288e5), wd = (mt.getUTCDay() + 6) % 7, wk = new Date(now + 288e5 - wd * 864e5).toISOString().slice(0, 10).replace(/-/g, ''); await db.ref().update({ ['duta/w/' + wk + '/C1']: { p: 10, at: now }, 'duta/u/C1': { n: 'Contohan B.', r: 'customer', total: 10 } }); }
  const dBoard = async () => JSON.stringify(await duta.dutaBoard({ auth: { uid: 'C2' }, data: {} }));
  let D = await dBoard(); T('Liga Duta', D.includes('Helang Biru') && !D.includes('Contohan'));
  const main = require('../mainan')(db, auth, { feat, samaran: M }).mainan || require('../mainan')(db, auth, { feat, samaran: M }).api.mainan;
  const mt = new Date(now + 288e5); mt.setUTCHours(0, 0, 0, 0); mt.setUTCDate(mt.getUTCDate() - ((mt.getUTCDay() + 6) % 7));
  await db.ref('mainanW/' + mt.toISOString().slice(0, 10)).set({ C1: { t: 50, nama: 'Contohan U.', p: 'pelanggan' }, V1: { t: 40, nama: 'Warung Contoh', p: 'vendor' } });
  await db.ref('samaran/u/V1').set({ n: 'Rahsia', at: 1 });
  const L = await main({ auth: { uid: 'C2', token: { firebase: { sign_in_provider: 'password' } } }, data: { op: 'liga' } });
  T('Liga game: samaran; kedai tidak dikaitkan', L.top.map((x) => x.n).join('|') === 'Helang Biru|Warung Contoh', L.top); await db.ref('samaran/u/V1').set(null);

  // Tidak menyentuh identiti sebenar
  T('nama akaun tidak berubah', (await db.ref('customers/C1/name').once('value')).val() === 'Contohan Bin Ujianto' && (await db.ref('riders/R1/name').once('value')).val() === 'Penguji Bin Jalanan');
  // Admin
  T('bukan Admin ditolak', await kod(call('C1', { op: 'senarai' })) === 'permission-denied' && await kod(call('C1', { op: 'padam', uid: 'R1' })) === 'permission-denied');
  const A = await call('ADM', { op: 'senarai' }); T('Admin nampak nama sebenar', A.list.some((x) => x.samaran === 'Helang Biru' && x.sebenar === 'Contohan Bin Ujianto'), A.list);
  await call('ADM', { op: 'padam', uid: 'C1' });
  const f = JSON.stringify(await S('C2', { op: 'feed' })); T('padam: hilang daripada siaran lama', !f.includes('Helang Biru') && f.includes('"n":"Ahli"'), f.slice(0, 300));
  D = await dBoard(); T('padam: ranking kembali nama pendek', !D.includes('Helang Biru') && D.includes('Contohan B.'));
  T('nama dipadam tidak boleh dipakai lagi', await kod(simpan('C1', 'helang biru')) === 'invalid-argument');
  T('boleh terus pilih nama lain', (await simpan('C1', 'Jiran Ceria')).n === 'Jiran Ceria');
  await call('C1', { op: 'buang' }); T('buang: kembali nama pendek', (await M.nama('C1')) === null);
  T('nama lama tetap dilindungi', await kod(simpan('C2', 'Jiran Ceria')) === 'already-exists');
  t0 += 8 * 864e5; T('selepas 7 hari boleh tukar', (await simpan('C1', 'Kawan Semua')).n === 'Kawan Semua');
  console.log('JUMLAH NAMA SAMARAN: ' + ok + ' lulus, ' + bad + ' gagal'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.stack); process.exit(1); });
function M_k(n) { return require('../samaran').kunci(n); }
