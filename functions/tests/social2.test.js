/* Ujian KOMUNITI FASA 1 LENGKAP (balas komen, berulang, menu baharu, pengikut, lapor pasukan, rekod lencana) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/social2.test.js" */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN' });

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
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-sebenar-ujian').toString('base64');

const trig = (name, params, before, after) => fn[name].run({ params, data: { before: { val: () => before }, after: { val: () => after } } });
const notifs = async (u) => Object.values((await val('social/notif/' + u)) || {});

(async () => {
  await db.ref().set(null);
  const now = Date.now(), orders = {};
  for (let i = 0; i < 12; i++) orders['ordSoc' + String(i).padStart(3, '0')] = { status: 'selesai', riderUid: 'R1', customerUid: 'C1', t: { selesai: now - (i + 1) * 864e5 * 0.9 }, createdAt: now - 864e5 * 12 };
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Ahmad Hakim Ali', wallet: 40 }, 'riders/R2': { approved: true, name: 'Zul Rider' },
    'vendors/V1': { approved: true, shop: 'Nasi Kerabu Kak Yah' }, 'vshops/V1': { name: 'Nasi Kerabu Kak Yah', rating: { avg: 4.9, count: 12 } },
    'customers/C1': { name: 'Aiman Zakwan', phone: '+60111' }, 'customers/C2': { name: 'Batrisya' }, 'customers/C3': { name: 'Cempaka' },
    'pembimbing/C1': { code: 'MRAAAA22', role: 'customer' }, 'pembimbing/R1': { code: 'MRBBBB33', role: 'rider', mentorUid: 'C1' },
    'referrals/C1/R1': { at: now - 3 * 864e5, role: 'rider', status: 'active' }, 'referrals/C1/C2': { at: now - 864e5, role: 'customer', status: 'registered' },
    orders
  });
  const snapFin = JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders'), await val('vmenu')]);
  let P;
  await T('Balas komen: satu peringkat; penulis komen & pemilik siaran dimaklumkan; padam komen (penulis/pemilik sahaja)', async () => {
    P = (await S('R1', 'post', { text: 'Siapa tahu kedai kopi buka awal di Pasir Mas?' })).id;
    await rl(); const c1 = (await S('C1', 'comment', { id: P, text: 'Kopitiam Mesra buka 6 pagi' })).id;
    await rl(); const c2 = (await S('C2', 'comment', { id: P, text: 'Betul, saya pun selalu ke sana', re: c1 })).id;
    await rl(); const c3 = (await S('R1', 'comment', { id: P, text: 'Terima kasih kedua-dua', re: c2 })).id;
    const list = (await S('C3', 'comments', { id: P })).comments;
    const r2 = list.find((x) => x.id === c2), r3 = list.find((x) => x.id === c3);
    expect(r2.re === c1 && r2.reN === 'Aiman Z.', 'balasan dikaitkan: ' + JSON.stringify(r2));
    expect(r3.re === c1, 'balasan kepada balasan → komen asal (satu peringkat)');
    expect((await notifs('C1')).some((n) => n.t === 'balas' && n.from === 'C2'), 'penulis komen dimaklumkan');
    await fails(S('C3', 'comment', { id: P, text: 'x', re: '-NoSuchComment00' }), 'not-found');
    await fails(S('C3', 'commentDel', { id: P, cid: c1 }), 'permission-denied');
    const before = (await val('social/posts/' + P)).comments;
    expect((await S('R1', 'commentDel', { id: P, cid: c1 })).ok, 'pemilik siaran boleh padam');
    expect(!(await S('C3', 'comments', { id: P })).comments.some((x) => x.id === c1) && (await val('social/posts/' + P)).comments === before - 1, 'komen dipadam & kiraan');
  });
  await T('Kandungan berulang: siaran sama dalam 24 jam & komen sama dalam 1 jam ditolak', async () => {
    await rl(); await S('C2', 'post', { text: 'Selamat pagi semua rider Kelantan!' });
    await rl(); await fails(S('C2', 'post', { text: 'selamat  PAGI semua rider kelantan' }), 'already-exists', /berulang/);
    await rl(); await S('C3', 'comment', { id: P, text: 'Mantap!' });
    await rl(); await fails(S('C3', 'comment', { id: P, text: 'mantap' }), 'already-exists');
    await rl(); expect((await S('C2', 'post', { text: 'Selamat petang pula!' })).ok, 'teks berbeza dibenarkan');
  });
  await T('Suka siaran sendiri tidak dikira untuk lencana', async () => {
    await S('R1', 'like', { id: P });
    expect(!(await val('social/stats/R1/likes')), 'tiada kiraan suka sendiri');
    await S('C1', 'like', { id: P });
    expect((await val('social/stats/R1/likes')) === 1, 'suka orang lain dikira');
  });
  await T('Ikuti Kedai: menu baharu & harga promosi → notifikasi pengikut (sekali, had harian); menu tersembunyi diabaikan', async () => {
    await S('C1', 'follow', { shop: 'V1' }); await S('C2', 'follow', { shop: 'V1' });
    await trig('socialOnMenu', { v: 'V1', id: 'm1' }, null, { n: 'Nasi Kerabu Ayam Percik', p: 9, on: true });
    let n1 = (await notifs('C1')).filter((n) => n.t === 'menu');
    expect(n1.length === 1 && /Nasi Kerabu Ayam Percik/.test(n1[0].text) && n1[0].shop === 'V1' && n1[0].fromN === 'Nasi Kerabu Kak Yah', JSON.stringify(n1));
    await trig('socialOnMenu', { v: 'V1', id: 'm1' }, null, { n: 'Nasi Kerabu Ayam Percik', p: 9, on: true });   // cetusan berulang
    expect((await notifs('C1')).filter((n) => n.t === 'menu').length === 1, 'tiada notifikasi berganda');
    await trig('socialOnMenu', { v: 'V1', id: 'm1' }, { n: 'Nasi Kerabu Ayam Percik', p: 9 }, { n: 'Nasi Kerabu Ayam Percik', p: 9, pp: 7.5 });
    expect((await notifs('C2')).some((n) => n.t === 'promosi' && /Ayam Percik/.test(n.text)), 'promosi harga');
    await trig('socialOnMenu', { v: 'V1', id: 'm2' }, null, { n: 'Rahsia', p: 3, on: false });
    expect(!(await notifs('C1')).some((n) => /Rahsia/.test(n.text)), 'menu tidak aktif diabaikan');
    await trig('socialOnShopPromo', { v: 'V1' }, '', 'Diskaun hujung minggu untuk semua nasi');
    expect((await notifs('C1')).some((n) => n.t === 'promosi' && /hujung minggu/.test(n.text)), 'promosi kedai');
    expect((await notifs('C3')).length === 0 || !(await notifs('C3')).some((n) => n.t === 'menu'), 'bukan pengikut tiada notifikasi');
    for (let i = 3; i < 10; i++) await trig('socialOnMenu', { v: 'V1', id: 'mx' + i }, null, { n: 'Item ' + i, p: 1, on: true });
    expect((await notifs('C1')).filter((n) => ['menu', 'promosi'].includes(n.t)).length === 6, 'had 6 notifikasi kedai sehari');
    expect(JSON.stringify(await val('vmenu')) === 'null', 'pencetus tidak menulis vmenu');
  });
  await T('Pengikut kedai: vendor melihat senarai (nama dipendekkan, tiada telefon); bukan vendor ditolak', async () => {
    const f = await S('V1', 'followers', {});
    expect(f.count === 2 && f.followers.length === 2 && f.followers.some((x) => x.n === 'Aiman Z.') && f.newWeek === 2, JSON.stringify(f));
    expect(!JSON.stringify(f).includes('+60111'), 'tiada telefon');
    await fails(S('C1', 'followers', {}), 'permission-denied');
  });
  await T('Lapor mesej pasukan: ahli sahaja; bukan mesej sendiri; sekali seorang; disembunyi automatik; Pasukan Pengesahan menyemak', async () => {
    const m = (await S('C1', 'teamSend', { room: 'C1', text: 'Mesyuarat pasukan malam ini jam 9' })).id;
    await rl(); const bad = (await S('R1', 'teamSend', { room: 'C1', text: 'Mesej yang mengganggu ahli lain' })).id;
    await fails(S('C1', 'teamReport', { room: 'C1', mid: m }), 'invalid-argument', /sendiri/);
    await fails(S('C3', 'teamReport', { room: 'C1', mid: bad }), 'permission-denied');
    expect((await S('C1', 'teamReport', { room: 'C1', mid: bad, reason: 'spam' })).ok, 'lapor');
    expect((await S('C1', 'teamReport', { room: 'C1', mid: bad })).already, 'tidak dikira dua kali');
    expect((await S('C2', 'teamReport', { room: 'C1', mid: bad })).hidden, 'pasukan kecil: 2 laporan → disembunyi');
    expect(!(await S('C2', 'teamChat', { room: 'C1' })).msgs.some((x) => x.id === bad), 'hilang dari chat');
    const o = await A('overview');
    const r = o.reports.find((x) => x.team === 'C1' && x.mid === bad);
    expect(r && /mengganggu/.test(r.text) && r.authorUid === 'R1', 'Admin nampak laporan pasukan');
    await A('hide', { team: 'C1', id: bad, hidden: false });
    expect((await S('C2', 'teamChat', { room: 'C1' })).msgs.some((x) => x.id === bad), 'Admin papar semula');
    expect(!(await A('overview')).reports.some((x) => x.team === 'C1' && x.mid === bad), 'laporan ditutup');
  });
  await T('Rekod lencana: automatik dari data sebenar, bertarikh & bersebab, tiada berganda, notifikasi, tidak boleh ditulis klien', async () => {
    const p = await S('C2', 'profile', { uid: 'R1' });
    const r10 = p.badges.find((b) => b.k === 'r10');
    expect(r10 && r10.at > 0 && /12 penghantaran/.test(r10.d), 'r10 direkod: ' + JSON.stringify(p.badges));
    const rec1 = await val('social/badges/R1');
    await S('C3', 'profile', { uid: 'R1' });
    const rec2 = await val('social/badges/R1');
    expect(JSON.stringify(rec1) === JSON.stringify(rec2), 'tiada berganda / tarikh tidak berubah');
    expect((await notifs('R1')).filter((n) => n.t === 'lencana').length >= 1, 'notifikasi lencana');
    const cp = await S('C1', 'profile', {});
    expect(cp.badges.some((b) => b.k === 'c10') && cp.badges.some((b) => b.k === 'c1') && cp.badges.some((b) => b.k === 'm1'), 'pelanggan aktif & pembimbing: ' + JSON.stringify(cp.badges.map((b) => b.k)));
    expect(!cp.badges.some((b) => b.k === 'r1000'), 'tiada lencana tanpa data');
    await fails(S('C1', 'badgeRevoke', { uid: 'C1', k: 'c1' }), 'invalid-argument');   // bukan operasi pengguna
  });
  await T('Admin: semak rekod lencana (terkini & seorang pengguna); tarik balik → tidak diberi semula; pulihkan; dilog', async () => {
    const rc = await A('badges', {});
    expect(rc.recent.some((x) => x.uid === 'R1' && x.k === 'r10'), 'log terkini');
    const u = await A('badges', { uid: 'R1' });
    expect(u.badges.some((b) => b.k === 'r10') && u.user.role === 'rider', 'rekod pengguna');
    await A('badgeRevoke', { uid: 'R1', k: 'r10', reason: 'Semakan pesanan' });
    await S('C2', 'profile', { uid: 'R1' });
    expect(!(await S('C2', 'profile', { uid: 'R1' })).badges.some((b) => b.k === 'r10'), 'ditarik balik & tidak diberi semula');
    expect((await val('social/badges/R1/r10')).revoked === true, 'rekod kekal (audit)');
    await A('badgeRevoke', { uid: 'R1', k: 'r10', on: false });
    expect((await S('C2', 'profile', { uid: 'R1' })).badges.some((b) => b.k === 'r10'), 'dipulihkan');
    expect(Object.values((await val('adminLogs')) || {}).some((l) => l.type === 'social_badgeRevoke'), 'log Admin');
    await fails(call('adminSocial', 'C1', { op: 'badges' }), 'permission-denied');
  });
  await T('Tiada kesan kewangan: wallet, ledger, pesanan & vmenu tidak berubah', async () => {
    expect(JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders'), await val('vmenu')]) === snapFin, 'kewangan berubah!');
    expect((await val('payments')) === null, 'tiada bayaran');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH KOMUNITI FASA 1: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
