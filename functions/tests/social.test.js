/* Ujian KOMUNITI MYRIDERKU — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/social.test.js" */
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
const CLD = require('./cld-stub'); CLD.install(); CLD.configure();   // gambar komuniti → Cloudinary (stub), bukan Base64 RTDB
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-sebenar-ujian').toString('base64');

(async () => {
  await db.ref().set(null);
  await flag('gambarKomuniti', true);
  const now = Date.now(), orders = {};
  for (let i = 0; i < 12; i++) orders['ordSoc' + String(i).padStart(3, '0')] = { status: 'selesai', riderUid: 'R1', customerUid: i < 6 ? 'C1' : 'C2', t: { selesai: now - (i + 1) * 864e5 * 0.9 }, createdAt: now - 864e5 * 12 };
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Ahmad Hakim Ali', wallet: 40 }, 'riders/R9': { approved: false, name: 'Belum Lulus' },
    'vendors/V1': { approved: true, shop: 'Nasi Kerabu Kak Yah' }, 'vshops/V1': { name: 'Nasi Kerabu Kak Yah', rating: { avg: 4.9, count: 12 } },
    'customers/C1': { name: 'Aiman Zakwan', phone: '+60111' }, 'customers/C2': { name: 'Batrisya' }, 'customers/C3': { name: 'Cempaka' },
    'customers/CB': { name: 'Disekat', status: 'blocked' },
    'pembimbing/C1': { code: 'MRAAAA22', role: 'customer' }, 'pembimbing/R1': { code: 'MRBBBB33', role: 'rider', mentorUid: 'C1' },
    'referrals/C1/R1': { at: now - 3 * 864e5, role: 'rider', status: 'active' }, 'referrals/C1/C2': { at: now - 864e5, role: 'customer', status: 'registered' },
    orders
  });
  const snapFin = JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders')]);

  await T('status: identiti disahkan pelayan; suis lalai (Fasa 1 AKTIF, Kawasan & Kegiatan MATI)', async () => {
    const s = await S('R1', 'status', { as: 'vendor' });
    expect(s.me.role === 'rider' && s.me.n === 'Ahmad H.', 'peranan palsu diabaikan: ' + JSON.stringify(s.me));
    expect(s.flags.komuniti && s.flags.ikutiKedai && s.flags.pasukan && s.flags.lencana && !s.flags.komunitiKawasan && !s.flags.kegiatanSosial, JSON.stringify(s.flags));
    expect(s.areas.includes('Kelantan') && !s.areas.includes('Kota Bharu'), 'kawasan lalai');
  });
  await T('Siar: akaun belum lulus/disekat/tiada profil ditolak; perlu log masuk', async () => {
    await fails(S('R9', 'post', { text: 'Hai semua' }), 'failed-precondition', /Lengkapkan profil|diluluskan/);
    await fails(S('CB', 'post', { text: 'Hai semua' }), 'failed-precondition');
    await fails(S('X0', 'post', { text: 'Hai semua' }), 'failed-precondition');
    await fails(S(null, 'feed', {}), 'unauthenticated');
  });
  await T('Tapisan automatik: kata kesat, nombor telefon, pautan luar ditolak; pautan MYRIDERKU dibenarkan', async () => {
    await fails(S('C1', 'post', { text: 'Kedai ni b0doh betul' }), 'invalid-argument', /tidak dibenarkan/);
    await fails(S('C1', 'post', { text: 'WhatsApp saya 012-345 6789' }), 'invalid-argument', /nombor telefon/);
    await fails(S('C1', 'post', { text: 'Tengok https://contoh-spam.com/x' }), 'invalid-argument', /Pautan luar/);
    for (const l of ['https://myriderku.com.jahat.net/a', 'https://myriderku.com:x@jahat.net', 'https://myriderku.com@jahat.net', 'https://jahat.net/myriderku.com', 'https://riderkb-fe7e1.web.app.jahat.net']) await fails(S('C1', 'post', { text: 'Tengok ' + l }), 'invalid-argument', /Pautan luar/);
    for (const l of ['https://youtu.be.jahat.net/dQw4w9WgXcQ', 'https://jahat.net/https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/redirect?q=https://jahat.net', 'https://www.tiktok.com/@a/video/123']) await fails(S('C1', 'post', { text: 'x ' + l }), 'invalid-argument');
    await fails(S('C1', 'post', { text: 'Call 0123456789 https://youtu.be/dQw4w9WgXcQ' }), 'invalid-argument', /nombor/);
    await rl(); const v = await S('C1', 'post', { text: 'Sedap #Nasi https://vt.tiktok.com/ZSabc1234/ dan https://www.tiktok.com/@kedai.kita/video/7301234567890123456?_r=1&_t=8abc https://youtube.com/shorts/dQw4w9WgXcQ?si=abc' }); expect(v.ok !== false, 'video dibenarkan');
    await rl(); const r = await S('C1', 'post', { text: 'Jom order di https://riderkb-fe7e1.web.app/customer-shop.html atau https://www.myriderku.com/customer-shop.html atau https://myriderku.com.' });
    expect(r.ok && r.id, 'pautan MYRIDERKU ok');
  });
  let P1, P2;
  await T('Siar + suapan: teks & gambar sebenar; gambar dimuat berasingan; nama dipendekkan; tiada telefon', async () => {
    await rl(); P1 = (await S('R1', 'post', { text: 'Tips: elak jalan Kuala Krai waktu hujan lebat, banjir kilat.', kind: 'tips' })).id;
    await rl(); P2 = (await S('C1', 'post', { text: 'Nasi kerabu Kak Yah memang sedap!', kind: 'ulasan', img: IMG })).id;
    const f = await S('C2', 'feed', { tab: 'semua' });
    expect(f.posts[0].id === P2 && f.posts[0].img === true && f.posts[0].n === 'Aiman Z.' && f.posts[0].r === 'customer', JSON.stringify(f.posts[0]));
    expect(f.posts.find((p) => p.id === P1).kind === 'tips', 'jenis tips');
    expect(!JSON.stringify(f).includes('+60111'), 'tiada telefon');
    expect(CLD.isCld((await S('C2', 'media', { id: P2 })).img) && (await val('social/media/' + P2)) === null, 'gambar = URL Cloudinary, tiada Base64 RTDB');
    await rl(); await fails(S('C1', 'post', { text: 'gambar palsu', img: 'data:text/html;base64,AAAA' }), 'invalid-argument', /Gambar/);
    await rl(); const pr = await S('C1', 'post', { text: 'Cuba promo', kind: 'promo' });
    expect((await val('social/posts/' + pr.id)).kind === 'umum', 'promo hanya untuk Vendor');
  });
  await T('Had kadar: siaran terlalu pantas ditolak', async () => {
    await rl(); await S('C3', 'post', { text: 'Siaran pertama' });
    await fails(S('C3', 'post', { text: 'Siaran kedua serta-merta' }), 'resource-exhausted');
  });
  await T('Suka & komen → notifikasi kepada pemilik (sekali); kiraan dikemas kini', async () => {
    const a = await S('C2', 'like', { id: P1 }); expect(a.liked && a.likes === 1, JSON.stringify(a));
    const b = await S('C2', 'like', { id: P1 }); expect(!b.liked && b.likes === 0, 'tarik balik');
    await S('C2', 'like', { id: P1 });
    await rl(); await S('C2', 'comment', { id: P1, text: 'Terima kasih info bang!' });
    await fails(S('C2', 'comment', { id: P1, text: 'sial' }), 'invalid-argument');
    const c = await S('R1', 'comments', { id: P1 }); expect(c.comments.length === 1 && c.comments[0].n === 'Batrisya', JSON.stringify(c));
    const n = await S('R1', 'notifs'); const t = n.items.map((x) => x.t);
    expect(t.filter((x) => x === 'suka').length === 1 && t.includes('komen'), 'notif: ' + t.join());
    expect((await S('R1', 'status')).unread === 2, 'belum dibaca 2');
    await S('R1', 'notifsRead'); expect((await S('R1', 'status')).unread === 0, 'dibaca');
  });
  await T('Lapor: 3 pelapor berbeza → siaran disembunyi automatik; pelapor sama tidak dikira dua kali', async () => {
    await S('C2', 'report', { id: P2, reason: 'spam' }); expect((await S('C2', 'report', { id: P2, reason: 'spam' })).already, 'ulang');
    await S('C3', 'report', { id: P2, reason: 'spam' });
    expect(!(await val('social/posts/' + P2 + '/hidden')), 'belum disembunyi');
    const r = await S('R1', 'report', { id: P2, reason: 'tidak-sesuai' }); expect(r.hidden, 'disembunyi');
    expect(!(await S('C2', 'feed', {})).posts.some((p) => p.id === P2), 'tiada dalam suapan');
  });
  await T('Admin: senarai laporan; papar semula (tolak laporan); gantung akaun komuniti', async () => {
    await fails(call('adminSocial', 'C1', { op: 'overview' }), 'permission-denied');
    const o = await A('overview'); expect(o.reports.filter((x) => x.pid === P2).length === 3, 'laporan ' + o.reports.length);
    await A('hide', { id: P2, hidden: false });
    expect((await S('C2', 'feed', {})).posts.some((p) => p.id === P2), 'dipapar semula');
    expect((await A('overview')).reports.filter((x) => x.pid === P2).length === 0, 'laporan diselesaikan');
    await A('ban', { uid: 'C3', reason: 'spam berulang' });
    await rl(); await fails(S('C3', 'post', { text: 'Saya digantung?' }), 'permission-denied', /digantung/);
    await A('ban', { uid: 'C3', on: false });
    const logs = Object.values((await val('adminLogs')) || {}).map((x) => x.type);
    expect(logs.includes('social_hide') && logs.includes('social_ban'), 'dilog');
  });
  await T('Ikuti Kedai: pengikut menerima notifikasi siaran kedai; tab Ikuti memaparkan siaran kedai', async () => {
    const f = await S('C2', 'follow', { shop: 'V1' }); expect(f.following && f.followers === 1, JSON.stringify(f));
    expect((await S('C2', 'followState', { shop: 'V1' })).following, 'state');
    expect((await S('V1', 'notifs')).items.some((x) => x.t === 'ikut'), 'kedai dimaklumkan');
    await rl(); const p = await S('V1', 'post', { text: 'Menu baharu: Nasi Kerabu Ayam Percik hari ini!', kind: 'promo', img: IMG });
    expect(p.notified === 1 && (await val('social/posts/' + p.id)).kind === 'promo', 'promo vendor');
    expect((await S('C2', 'notifs')).items.some((x) => x.t === 'kedai' && x.pid === p.id), 'notif pengikut');
    const ik = await S('C2', 'feed', { tab: 'ikuti' }); expect(ik.posts.some((x) => x.id === p.id), 'tab ikuti');
    expect((await S('C2', 'following')).shops[0].n === 'Nasi Kerabu Kak Yah', 'senarai diikuti');
    await fails(S('C2', 'follow', { shop: 'R1' }), 'not-found');
  });
  await T('Profil + Lencana dari data sebenar (Rider 10 penghantaran, Pembimbing, Kedai 5 Bintang)', async () => {
    await S('R1', 'profileSave', { bio: 'Rider sepenuh masa Kota Bharu' });
    const r = await S('C2', 'profile', { uid: 'R1' });
    expect(r.profile.n === 'Ahmad H.' && r.profile.bio === 'Rider sepenuh masa Kota Bharu' && r.stats.done.rider === 12, JSON.stringify(r.stats));
    const k = r.badges.map((b) => b.k); expect(k.includes('r10') && k.includes('s1'), 'lencana rider: ' + k);
    const c = await S('C1', 'profile', {}); const kc = c.badges.map((b) => b.k);
    expect(kc.includes('m1') && kc.includes('c1') && c.me === true, 'lencana pembimbing/pelanggan: ' + kc);
    const v = await S('C1', 'profile', { uid: 'V1' }); expect(v.badges.some((b) => b.k === 'v5s') && v.stats.followers === 1, 'kedai 5 bintang');
    await fails(S('R1', 'profileSave', { bio: 'hubungi 0123456789' }), 'invalid-argument');
    await flag('lencana', false); expect((await S('C2', 'profile', { uid: 'R1' })).badges === null, 'lencana dimatikan'); await flag('lencana', true);
  });
  await T('Pasukan Pembimbing: ahli & pencapaian; mentor dilihat ahli; chat pasukan terhad kepada ahli; ucap tahniah sekali sehari', async () => {
    const t = await S('C1', 'team'); expect(t.members.length === 2 && t.active === 1 && t.code === 'MRAAAA22', JSON.stringify(t));
    const m = t.members.find((x) => x.uid === 'R1'); expect(m.n === 'Ahmad H.' && m.done === 12 && m.role === 'rider', JSON.stringify(m));
    expect((await S('R1', 'team')).mentor.uid === 'C1', 'mentor R1 = C1');
    await S('C1', 'teamSend', { text: 'Selamat datang ke pasukan!' });
    await S('R1', 'teamSend', { room: 'C1', text: 'Terima kasih bos!' });
    const ch = await S('C2', 'teamChat', { room: 'C1' }); expect(ch.msgs.length === 2 && ch.msgs[0].lead === true, JSON.stringify(ch));
    await fails(S('C3', 'teamChat', { room: 'C1' }), 'permission-denied');
    await fails(S('C3', 'teamSend', { room: 'C1', text: 'menyelit' }), 'permission-denied');
    await S('C1', 'congrats', { member: 'R1' }); await fails(S('C1', 'congrats', { member: 'R1' }), 'resource-exhausted');
    await fails(S('C3', 'congrats', { member: 'R1' }), 'permission-denied');
    expect((await S('R1', 'notifs')).items.some((x) => x.t === 'tahniah'), 'tahniah diterima');
  });
  await T('Komuniti Kawasan: MATI → ditolak; AKTIF → ahli kawasan, pengumuman Admin + notifikasi, tab Kawasan', async () => {
    await fails(S('C2', 'feed', { tab: 'kawasan', area: 'Kelantan' }), 'failed-precondition', /Kawasan/);
    await flag('komunitiKawasan', true);
    await S('C2', 'profileSave', { bio: '', area: 'Kelantan' });
    await fails(S('C2', 'profileSave', { area: 'Kawasan Rekaan' }), 'invalid-argument');
    const a = await A('announce', { text: 'Gotong-royong Rider Kota Bharu Sabtu ini. Jom!', area: 'Kelantan' }); expect(a.notified === 1, 'notified ' + a.notified);
    const f = await S('C2', 'feed', { tab: 'kawasan' }); expect(f.posts[0].kind === 'pengumuman' && f.posts[0].n === 'MYRIDERKU', JSON.stringify(f.posts[0]));
    expect((await S('C2', 'notifs')).items.some((x) => x.t === 'umum'), 'notif kawasan');
    await rl(); await S('R1', 'post', { text: 'Rider Pasir Mas, ada port makan best?', area: 'Terengganu' });
    expect(!(await S('C2', 'feed', { tab: 'kawasan' })).posts.some((p) => p.area === 'Terengganu'), 'kawasan lain tidak bercampur');
    const ar = await A('areas', { areas: ['Kota Bharu', 'Pasir Mas', 'Tumpat'] }); expect(ar.areas.length === 3, 'kawasan dikemas kini');
  });
  await T('Kegiatan Sosial: MATI → ditolak; AKTIF → cipta (kutipan wang ditolak), sertai, penganjur dimaklumkan, siaran suapan', async () => {
    const at = Date.now() + 3 * 864e5;
    await fails(S('R1', 'events'), 'failed-precondition');
    await flag('kegiatanSosial', true);
    await rl(); await fails(S('R1', 'eventCreate', { title: 'Kutipan derma banjir', desc: 'Sila transfer RM10', place: 'Dewan', area: 'Kota Bharu', at }), 'invalid-argument', /wang/);
    await rl(); await fails(S('R1', 'eventCreate', { title: 'Gotong-royong', place: 'Dewan', area: 'Kota Bharu', at: Date.now() + 60e3 }), 'invalid-argument', /Tarikh/);
    await rl(); const e = await S('R1', 'eventCreate', { title: 'Gotong-royong bersihkan surau', desc: 'Bawa penyapu dan semangat!', place: 'Surau Kg. Sireh', area: 'Kota Bharu', at });
    const j = await S('C2', 'eventJoin', { id: e.id }); expect(j.going && j.count === 2, JSON.stringify(j));
    const l = await S('C2', 'events', {}); expect(l.events[0].id === e.id && l.events[0].me === true, JSON.stringify(l.events[0]));
    expect((await S('R1', 'notifs')).items.some((x) => x.t === 'sertai'), 'penganjur dimaklumkan');
    expect((await S('C2', 'feed', {})).posts.some((p) => p.kind === 'kegiatan' && p.ev === e.id), 'siaran kegiatan dalam suapan');
    expect(!JSON.stringify(await val('social/events/' + e.id)).match(/amount|rm|wallet/i), 'tiada medan wang');
    expect((await S('C2', 'profile', {})).badges.some((b) => b.k === 'svol'), 'lencana sukarelawan');
  });
  await T('Padam siaran: pemilik sahaja (atau Admin)', async () => {
    await fails(S('C2', 'del', { id: P1 }), 'permission-denied');
    await S('R1', 'del', { id: P1 }); expect(!(await S('C2', 'feed', {})).posts.some((p) => p.id === P1), 'dipadam');
  });
  await T('Suis Komuniti HENTI → suapan disekat; tempahan/kewangan tidak terjejas', async () => {
    await flag('komuniti', false);
    await fails(S('C2', 'feed', {}), 'failed-precondition', /Komuniti/);
    await flag('komuniti', true);
    expect(JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders')]) === snapFin, 'wallet/ledger/pesanan tidak berubah');
    expect((await val('payments')) === null, 'tiada bayaran');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH KOMUNITI: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
