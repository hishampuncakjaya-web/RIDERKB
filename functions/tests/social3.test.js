/* Ujian KOMUNITI FASA A (stori 24 jam, ulasan pesanan bergambar, cabaran mingguan, undian) — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/index.js SEBENAR.
   Jalankan: firebase emulators:exec --only database --project demo-myriderku "node functions/tests/social3.test.js" */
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

const notifs = async (u) => Object.values((await val('social/notif/' + u)) || {});

(async () => {
  await db.ref().set(null);
  await flag('gambarKomuniti', true);
  const now = Date.now(), orders = {};
  for (let i = 0; i < 5; i++) orders['ordWk' + String(i).padStart(4, '0')] = { status: 'selesai', riderUid: 'R1', customerUid: 'C1', t: { selesai: now - i * 60e3 }, createdAt: now - 3600e3 };
  orders.ordWkR2a01 = { status: 'selesai', riderUid: 'R2', customerUid: 'C2', t: { selesai: now - 1000 }, createdAt: now - 3600e3 };
  orders.ordShop0001 = { status: 'selesai', riderUid: 'R2', customerUid: 'C1', t: { selesai: now - 2 * 3600e3 }, createdAt: now - 3 * 3600e3, ref: 'MRK-SHOP1' };
  orders.ordOld00001 = { status: 'selesai', riderUid: 'R1', customerUid: 'C1', t: { selesai: now - 20 * 864e5 }, createdAt: now - 20 * 864e5 };
  orders.ordBaru0001 = { status: 'baru', customerUid: 'C1', createdAt: now };
  orders.ordLain0001 = { status: 'selesai', riderUid: 'R1', customerUid: 'C2', t: { selesai: now - 3600e3 }, createdAt: now - 7200e3 };
  await db.ref().update({
    'riders/R1': { approved: true, name: 'Ahmad Hakim Ali', wallet: 40 }, 'riders/R2': { approved: true, name: 'Zul Rider' },
    'vendors/V1': { approved: true, shop: 'Nasi Kerabu Kak Yah' }, 'vshops/V1': { name: 'Nasi Kerabu Kak Yah', rating: { avg: 4.9, count: 12 } },
    'customers/C1': { name: 'Aiman Zakwan', phone: '+60111' }, 'customers/C2': { name: 'Batrisya' }, 'customers/C3': { name: 'Cempaka' },
    'mkIndex/ordShop0001': { vendorUid: 'V1', customerUid: 'C1', at: now - 3 * 3600e3 },
    'referrals/C1/R1': { at: now - 60e3, role: 'rider', status: 'active' }, 'referrals/C1/C2': { at: now - 120e3, role: 'customer', status: 'registered' }, 'referrals/C3/R2': { at: now - 30 * 864e5, role: 'rider' },
    orders
  });
  const snapFin = JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders'), await val('vshops/V1/rating')]);

  await T('Stori: siar teks/gambar; luput 24 jam; dikumpul ikut pengguna (milik sendiri dahulu); tontonan dikira sekali untuk pemilik sahaja', async () => {
    const s1 = (await S('R1', 'storyPost', { text: 'Jalan Kota Bharu sesak pagi ni, elak Jalan Hamzah', bg: 2 })).id;
    await rl(); const s2 = (await S('V1', 'storyPost', { img: IMG, text: 'Menu hari ini' })).id;
    let g = (await S('R1', 'stories', {})).groups;
    expect(g[0].uid === 'R1' && g[0].mine && g[0].items[0].id === s1 && g[0].items[0].views === 0, 'milik sendiri dahulu: ' + JSON.stringify(g[0]));
    expect(g.some((x) => x.uid === 'V1' && x.items[0].img), 'stori gambar');
    expect(CLD.isCld((await S('C1', 'storyMedia', { id: s2 })).img) && (await val('social/storyMedia/' + s2)) === null, 'gambar stori = URL Cloudinary');
    await S('C1', 'storyView', { id: s1 }); await S('C1', 'storyView', { id: s1 }); await S('C2', 'storyView', { id: s1 }); await S('R1', 'storyView', { id: s1 });
    g = (await S('R1', 'stories', {})).groups;
    expect(g[0].items[0].views === 2, 'tontonan unik (bukan pemilik): ' + g[0].items[0].views);
    expect((await S('C1', 'stories', {})).groups.find((x) => x.uid === 'R1').items[0].views === undefined, 'orang lain tidak nampak kiraan');
    await db.ref('social/stories/' + s1 + '/exp').set(now - 1000);
    expect(!(await S('C1', 'stories', {})).groups.some((x) => x.uid === 'R1'), 'stori luput tidak dipaparkan');
    await fails(S('C1', 'storyMedia', { id: s1 }), 'not-found');
  });
  await T('Stori: tapisan, kandungan berulang, had harian, lapor 3 → sembunyi, padam pemilik sahaja, buang luput automatik', async () => {
    await rl(); await fails(S('C1', 'storyPost', { text: 'Hubungi 0123456789 sekarang' }), 'invalid-argument', /nombor telefon/).catch(e=>{throw new Error('L1 '+e.message)});
    await rl(); const a = (await S('C1', 'storyPost', { text: 'Selamat pagi Kelantan' })).id;
    await rl(); await fails(S('C1', 'storyPost', { text: 'selamat pagi kelantan!' }), 'already-exists').catch(e=>{throw new Error('L2 '+e.message)});
    await fails(S('C1', 'storyReport', { id: a }), 'invalid-argument').catch(e=>{throw new Error('L3 '+e.message)});
    await S('C2', 'storyReport', { id: a }); await S('C3', 'storyReport', { id: a }); expect((await S('C2', 'storyReport', { id: a })).already, 'sekali seorang');
    expect((await S('R1', 'storyReport', { id: a })).hidden, '3 laporan → sembunyi');
    expect(!(await S('C2', 'stories', {})).groups.some((x) => x.uid === 'C1'), 'hilang');
    expect((await A('overview')).reports.some((r) => r.story === a), 'Admin nampak laporan stori');
    await A('hide', { story: true, id: a, hidden: false });
    expect((await S('C2', 'stories', {})).groups.some((x) => x.uid === 'C1'), 'Admin papar semula');
    await fails(S('C2', 'storyDel', { id: a }), 'permission-denied').catch(e=>{throw new Error('L4 '+e.message)});
    await S('C1', 'storyDel', { id: a }); expect(!(await val('social/stories/' + a)), 'dipadam');
    await rl(); const last0 = async () => { const r = (await val('social/rl')) || {}; for (const d of Object.keys(r)) if (r[d].C3 && r[d].C3.story) await db.ref('social/rl/' + d + '/C3/story/last').set(0); };
    for (let i = 0; i < 5; i++) { await S('C3', 'storyPost', { text: 'Stori ke-' + i }); await last0(); }
    await fails(S('C3', 'storyPost', { text: 'Stori ke-6' }), 'resource-exhausted', /Had harian/);
    const oldKey = '-AAAAAAAAAAAAAold';
    await db.ref('social/stories/' + oldKey).set({ uid: 'C2', n: 'B', text: 'lama', at: now - 3 * 864e5, exp: now - 2 * 864e5 });
    await db.ref('social/storyByUser/C2/' + oldKey).set(1);
    await rl(); await S('C2', 'storyPost', { text: 'Pencetus pembersihan' }); await new Promise((r) => setTimeout(r, 800));
    expect(!(await val('social/stories/' + oldKey)) && !(await val('social/storyByUser/C2/' + oldKey)), 'stori luput dibuang');
  });
  await T('Ulasan pesanan: senarai pesanan selesai 14 hari (bukan milik orang lain / belum selesai / lama); kedai dikenal pasti melalui mkIndex', async () => {
    const r = await S('C1', 'reviewable', {});
    const ids = r.orders.map((o) => o.id);
    expect(ids.includes('ordShop0001') && ids.includes('ordWk0000'), 'pesanan layak: ' + ids.join(','));
    expect(!ids.includes('ordOld00001') && !ids.includes('ordBaru0001') && !ids.includes('ordLain0001'), 'tidak layak disenaraikan');
    const sh = r.orders.find((o) => o.id === 'ordShop0001'); expect(sh.kind === 'kedai' && sh.n === 'Nasi Kerabu Kak Yah', JSON.stringify(sh));
  });
  let RV;
  await T('Ulasan pesanan: siaran Pengalaman bergambar + bintang; kedai dimaklumkan; sekali sahaja; rating pesanan TIDAK diubah', async () => {
    await fails(S('C2', 'review', { orderId: 'ordShop0001', stars: 5, text: 'Bukan pesanan saya' }), 'permission-denied');
    await fails(S('C1', 'review', { orderId: 'ordBaru0001', stars: 5, text: 'Belum siap lagi' }), 'failed-precondition');
    await fails(S('C1', 'review', { orderId: 'ordOld00001', stars: 5, text: 'Sudah lama sangat' }), 'failed-precondition', /14 hari/);
    await fails(S('C1', 'review', { orderId: 'ordShop0001', stars: 9, text: 'Sedap sangat' }), 'invalid-argument');
    await fails(S('C1', 'review', { orderId: 'ordShop0001', stars: 5, text: 'Sedap', img: 'data:text/html;base64,AAAA' }), 'invalid-argument');
    expect(!(await val('social/reviewed/ordShop0001')), 'gagal → boleh cuba lagi');
    await rl(); RV = (await S('C1', 'review', { orderId: 'ordShop0001', stars: 5, text: 'Nasi kerabu panas, rider cepat sampai!', img: IMG })).id;
    const p = (await S('C3', 'one', { id: RV })).post;
    expect(p.kind === 'ulasan' && p.img && p.rev.stars === 5 && p.rev.shop === 'V1' && p.rev.sn === 'Nasi Kerabu Kak Yah' && p.r === 'customer', JSON.stringify(p));
    expect((await notifs('V1')).some((n) => n.t === 'ulasan' && n.pid === RV), 'kedai dimaklumkan');
    await rl(); await fails(S('C1', 'review', { orderId: 'ordShop0001', stars: 4, text: 'Ulas sekali lagi' }), 'already-exists');
    expect(!(await S('C1', 'reviewable', {})).orders.some((o) => o.id === 'ordShop0001'), 'tidak lagi disenaraikan');
    await rl(); const sv = (await S('C1', 'review', { orderId: 'ordWk0000', stars: 4, text: 'Rider sopan dan berhati-hati' })).id;
    expect((await val('social/posts/' + sv)).rev.kind === 'servis', 'ulasan servis rider');
  });
  let PL;
  await T('Undian: 2–4 pilihan berbeza; satu undi seorang; kiraan dipapar; tutup selepas tempoh', async () => {
    await rl(); await fails(S('R1', 'post', { text: 'Pilih satu', poll: ['Ya'] }), 'invalid-argument', /2 hingga 4/);
    await rl(); await fails(S('R1', 'post', { text: 'Pilih satu', poll: ['Ya', 'ya'] }), 'invalid-argument', /berbeza/);
    await rl(); PL = (await S('R1', 'post', { text: 'Waktu paling sibuk penghantaran?', poll: ['Pagi', 'Tengah hari', 'Malam'] })).id;
    const v1 = await S('C1', 'pollVote', { id: PL, opt: 1 });
    expect(v1.my === 1 && v1.c.join() === '0,1,0', JSON.stringify(v1));
    await fails(S('C1', 'pollVote', { id: PL, opt: 2 }), 'already-exists');
    await S('C2', 'pollVote', { id: PL, opt: 1 }); await S('V1', 'pollVote', { id: PL, opt: 2 });
    await fails(S('C3', 'pollVote', { id: PL, opt: 7 }), 'invalid-argument');
    const p = (await S('C1', 'one', { id: PL })).post;
    expect(p.poll.c.join() === '0,2,1' && p.poll.my === 1 && p.poll.o[2] === 'Malam', JSON.stringify(p.poll));
    expect((await S('C3', 'one', { id: PL })).post.poll.my === null, 'belum undi');
    await db.ref('social/posts/' + PL + '/poll/end').set(now - 1);
    await fails(S('C3', 'pollVote', { id: PL, opt: 0 }), 'failed-precondition', /ditutup/);
  });
  await T('Cabaran mingguan: papan dari data sebenar minggu ini; suka sendiri tidak dikira; kedudukan saya', async () => {
    await S('C1', 'like', { id: PL }); await S('C2', 'like', { id: PL }); await S('R1', 'like', { id: PL });   // R1 suka siaran sendiri
    const c = await S('R1', 'challenges', {});
    const b = Object.fromEntries(c.boards.map((x) => [x.k, x]));
    expect(b.rider.top[0].uid === 'R1' && b.rider.top[0].v === 4 && b.rider.top[0].n === 'Ahmad H.', 'rider: ' + JSON.stringify(b.rider.top));
    expect(b.rider.me.rank === 1, 'kedudukan saya');
    expect(b.komuniti.top[0].uid === 'R1' && b.komuniti.top[0].v === 2, 'suka diterima (tanpa suka sendiri): ' + JSON.stringify(b.komuniti.top));
    expect(b.pembimbing.top[0].uid === 'C1' && b.pembimbing.top[0].v === 2 && !b.pembimbing.top.some((x) => x.uid === 'C3'), 'rujukan minggu ini sahaja: ' + JSON.stringify(b.pembimbing.top));
    expect(c.ws <= now && c.we > now, 'minggu semasa');
    expect(!JSON.stringify(c).includes('+60111'), 'tiada telefon');
  });
  await T('Juara mingguan (jadual): lencana sahaja kepada juara, sekali seminggu; Admin manual hanya Ahad malam', async () => {
    await db.ref('social/challengeCache').remove();
    await fn.socialWeeklyAward.run({});
    const rec = (await val('social/badges/R1')) || {};
    const k = Object.keys(rec).find((x) => x.startsWith('jrid'));
    expect(k && /Juara Mingguan: Rider Paling Rajin/.test(rec[k].n) && /4 penghantaran/.test(rec[k].d), 'lencana juara: ' + JSON.stringify(rec));
    expect(Object.keys((await val('social/badges/C1')) || {}).some((x) => x.startsWith('jpem')), 'juara pembimbing');
    expect((await notifs('R1')).some((n) => n.t === 'lencana' && /Juara/.test(n.text)), 'notifikasi juara');
    const before = JSON.stringify(await val('social/badges'));
    await fn.socialWeeklyAward.run({});
    expect(JSON.stringify(await val('social/badges')) === before, 'tiada berganda');
    const t = new Date(Date.now() + 8 * 3600e3);
    if (!(t.getUTCDay() === 0 && t.getUTCHours() >= 20)) await fails(A('awardWeek', {}), 'failed-precondition', /Ahad/);
    const aw = Object.values((await val('social/challengeAwarded')) || {})[0];
    expect(aw && aw.winners.some((w) => w.k === 'rider' && w.uid === 'R1') && aw.winners.every((w) => w.v > 0), 'rekod juara: ' + JSON.stringify(aw));
  });
  await T('Suis Kunci Ciri: stori/ulasan/cabaran/undian boleh dihentikan; tempahan & kewangan tidak terjejas', async () => {
    await flag('stori', false); await fails(S('C1', 'stories', {}), 'failed-precondition'); await flag('stori', true);
    await flag('undian', false); await rl(); await fails(S('C1', 'post', { text: 'Undi?', poll: ['A', 'B'] }), 'failed-precondition'); await flag('undian', true);
    await flag('cabaran', false); await fails(S('C1', 'challenges', {}), 'failed-precondition'); await flag('cabaran', true);
    await flag('ulasanPesanan', false); await fails(S('C1', 'reviewable', {}), 'failed-precondition'); await flag('ulasanPesanan', true);
    expect(JSON.stringify([await val('riders/R1/wallet'), await val('ledger'), await val('orders'), await val('vshops/V1/rating')]) === snapFin, 'kewangan/pesanan/rating berubah!');
    expect((await val('payments')) === null, 'tiada bayaran');
  });

  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH KOMUNITI FASA A: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
