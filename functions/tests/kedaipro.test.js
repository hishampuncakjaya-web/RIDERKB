/* Ujian 📣 Iklan Kedai & 📊 Vendor Pro — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const IMG = 'data:image/jpeg;base64,' + Buffer.from('gambar-bukti-' + 'x'.repeat(300)).toString('base64');
const K = (uid, data, tok) => call('kedaiPro', uid, data, tok);
const RESIT = 'data:image/jpeg;base64,' + Buffer.from('resit-' + 'y'.repeat(300)).toString('base64');
(async () => {
  await db.ref().set(null);
  const vo = (cust, st, sub, items, ago) => ({ status: st, customerUid: cust, sub, total: sub + 1, createdAt: now - ago, items, delivery: true });
  await db.ref().update({
    'vendors/VEND01': { name: 'Vendor A', shop: 'Kedai A', approved: true, wallet: 50 }, 'vendors/VEND02': { name: 'Vendor B', shop: 'Kedai B', approved: true, wallet: 20 },
    'vendors/VEND03': { name: 'Vendor C', shop: 'Kedai C', approved: true }, 'vendors/VEND04': { name: 'Vendor D', shop: 'Kedai D', approved: false },
    'vshops/VEND01': { name: 'Kedai A', addr: 'Jalan Sultan, Kota Bharu', open: true }, 'vshops/VEND02': { name: 'Kedai B', addr: 'Lorong 2, Kota Bharu', open: true },
    'vshops/VEND03': { name: 'Kedai C', addr: 'Kampung Tunjong', open: true },
    'vmenu/VEND01': { m1: { n: 'Nasi Kerabu' }, m2: { n: 'Laksam' }, m3: { n: 'Kuih Akok' } },
    'faultStats/VEND03': { n: 3, at: now },
    'publicConfig/payment': { bank: 'Bank Ujian', acc: '1234567890', name: 'MYRIDERKU UJIAN' },
    'customers/CUST01': { name: 'Pelanggan' },
    'vorders/VEND01/o1': vo('CUST01', 'selesai', 10, { i0: { id: 'm1', n: 'Nasi Kerabu', q: 2 } }, 2 * H),
    'vorders/VEND01/o2': vo('CUST01', 'selesai', 8, { i0: { id: 'm1', n: 'Nasi Kerabu', q: 1 }, i1: { id: 'm2', n: 'Laksam', q: 1 } }, 26 * H),
    'vorders/VEND01/o3': vo('CUST02', 'selesai', 6, { i0: { id: 'm2', n: 'Laksam', q: 1 } }, 50 * H),
    'vorders/VEND01/o4': vo('CUST03', 'batal', 5, { i0: { id: 'm1', n: 'Nasi Kerabu', q: 1 } }, 3 * H),
    'vorders/VEND01/o5': vo('CUST04', 'selesai', 99, { i0: { id: 'm1', n: 'Nasi Kerabu', q: 9 } }, 20 * 24 * H),   // di luar 7 hari
    'vorders/VEND02/p1': vo('CUST05', 'selesai', 7, { i0: { id: 'x', n: 'Roti', q: 1 } }, 5 * H),
  });
  const ledLain = async () => { const l = Object.fromEntries(Object.entries((await val('ledger')) || {}).filter(([, e]) => e.kind !== 'kedaipro_in')); return Object.keys(l).length ? l : null; };   // hasil langganan kini direkod dalam lejar
  const W0 = JSON.stringify([await val('vendors/VEND01/wallet'), await val('vendors/VEND02/wallet'), await val('ledger')]);
  await T('Suis MATI: Vendor tidak boleh guna; pelanggan tidak nampak tajaan', async () => {
    await fails(K('VEND01', { op: 'laporan' }), 'failed-precondition', /belum diaktifkan/);
    expect((await K('CUST01', { op: 'tajaan' })).list.length === 0, 'tajaan kosong');
  });
  await flag('iklanKedai', true); await flag('vendorPro', true);
  await T('Laporan asas percuma (7 hari): jumlah daripada pesanan sebenar, tiada data Pro', async () => {
    const r = (await K('VEND01', { op: 'laporan' })).r;
    expect(r.days === 7 && r.done === 3 && r.batal === 1 && r.jualan === 24 && r.purata === 8 && r.batalPct === 25, JSON.stringify(r));
    expect(r.top[0].n === 'Nasi Kerabu' && r.top[0].q === 3 && r.top.length === 2 && !r.pro && r.hours === undefined && r.slow === undefined, JSON.stringify(r.top));
    await fails(K('CUST01', { op: 'laporan' }), 'permission-denied');
  });
  let ad1;
  await T('Mohon iklan: resit wajib, kedai mesti diluluskan, kedai kerap cuai disekat; resit ke Cloudinary; satu permohonan menunggu sahaja', async () => {
    await fails(K('VEND01', { op: 'mohon', type: 'iklan', pkg: 'd7', area: 'kota-bharu' }), 'invalid-argument', /resit/);
    await fails(K('VEND04', { op: 'mohon', type: 'iklan', pkg: 'd7', resit: RESIT }), 'failed-precondition', /diluluskan/);
    await fails(K('VEND03', { op: 'mohon', type: 'iklan', pkg: 'd7', resit: RESIT }), 'failed-precondition', /kecuaian/);
    await fails(K('VEND01', { op: 'mohon', type: 'iklan', pkg: 'd99', resit: RESIT }), 'invalid-argument');
    const r = await K('VEND01', { op: 'mohon', type: 'iklan', pkg: 'd7', area: 'kota-bharu', resit: RESIT, ref: 'TRX123' });
    ad1 = r.id; const q = await val('kpReq/' + ad1);
    expect(r.rm === 25 && q.status === 'menunggu' && /^https:\/\/res\.cloudinary\.com\//.test(q.resit) && q.areaN === 'Kota Bharu', JSON.stringify(q));
    await fails(K('VEND01', { op: 'mohon', type: 'pro', pkg: 'm1', resit: RESIT }), 'resource-exhausted');
    const s = (await K('VEND01', { op: 'saya' })).list; expect(s[0].id === ad1 && s[0].status === 'menunggu', JSON.stringify(s));
    const P = await K('VEND01', { op: 'pakej' }); expect(P.pay.acc === '1234567890' && P.harga.iklan.d7 === 25 && P.kawasan.length > 3, 'pakej');
  });
  await T('Hanya Admin boleh lulus; Lulus → iklan aktif 7 hari, hasil direkod (lejar kedaipro_in), wallet TIDAK berubah', async () => {
    await fails(K('VEND01', { op: 'a_lulus', id: ad1 }), 'permission-denied');
    const r = await K('A1', { op: 'a_lulus', id: ad1 }, ADMIN);
    const a = await val('iklan/' + ad1);
    expect(a && a.uid === 'VEND01' && Math.abs(a.end - a.start - 7 * 24 * H) < 1000 && r.end === a.end, JSON.stringify(a));
    const ym = new Date(Date.now() + 8 * H).toISOString().slice(0, 7).replace('-', '');
    const hl = Object.values((await val('ledger')) || {}).filter((e) => e.kind === 'kedaipro_in'); expect(hl.length === 1 && hl[0].amountSen === 2500 && !hl[0].applyTo, 'lejar hasil ' + JSON.stringify(hl));
    expect((await val('kpHasil/' + ym + '/' + ad1)).sen === 2500, 'hasil');
    await fails(K('A1', { op: 'a_lulus', id: ad1 }, ADMIN), 'failed-precondition', /sudah diproses/);
    expect(JSON.stringify([await val('vendors/VEND01/wallet'), await val('vendors/VEND02/wallet'), await ledLain()]) === W0, 'wallet/ledger berubah!');
  });
  await T('Pelanggan nampak kedai ditaja dalam kawasan sahaja; paparan & klik dikira', async () => {
    const L = (await K('CUST01', { op: 'tajaan', area: 'kota-bharu' })).list;
    expect(L.length === 1 && L[0].k === 'VEND01' && L[0].n === 'Kedai A', JSON.stringify(L));
    expect((await K('CUST01', { op: 'tajaan', area: 'tunjong' })).list.length === 0, 'kawasan lain tidak patut nampak');
    await K('CUST01', { op: 'klik', id: ad1 });
    const st = await val('iklanStat/' + ad1); expect(st.v === 1 && st.c === 1, JSON.stringify(st));
  });
  await T('Had slot kawasan: Lulus ditolak bila penuh; Tolak wajib sebab dan dilihat Vendor', async () => {
    await K('A1', { op: 'a_harga', harga: { iklan: { d1: 6, d7: 30, d30: 90 }, pro: { m1: 20, m3: 50 }, slot: 1 } }, ADMIN);
    const r = await K('VEND02', { op: 'mohon', type: 'iklan', pkg: 'd1', area: 'kota-bharu', resit: RESIT });
    expect(r.rm === 6, 'harga baharu digunakan: ' + r.rm);
    expect((await K('VEND02', { op: 'pakej' })).kawasan.find((x) => x.k === 'kota-bharu').penuh === true, 'kawasan penuh');
    await fails(K('A1', { op: 'a_lulus', id: r.id }, ADMIN), 'resource-exhausted', /penuh/);
    await fails(K('A1', { op: 'a_tolak', id: r.id, sebab: 'x' }, ADMIN), 'invalid-argument');
    await K('A1', { op: 'a_tolak', id: r.id, sebab: 'Slot kawasan penuh, cuba minggu depan' }, ADMIN);
    const s = (await K('VEND02', { op: 'saya' })).list[0]; expect(s.status === 'tolak' && /Slot/.test(s.sebab), JSON.stringify(s));
    await fails(K('A1', { op: 'a_harga', harga: { iklan: { d1: 0, d7: 1, d30: 1 }, pro: { m1: 1, m3: 1 } } }, ADMIN), 'invalid-argument');
  });
  await T('Kedai digantung / iklan tamat tidak dipaparkan', async () => {
    await db.ref('vendors/VEND01/suspended').set(true);
    expect((await K('CUST01', { op: 'tajaan', area: 'kota-bharu' })).list.length === 0, 'kedai digantung masih dipapar');
    await db.ref('vendors/VEND01/suspended').remove();
    await db.ref('iklan/kold00000001').set({ uid: 'VEND02', area: '', areaN: 'Semua kawasan', start: now - 9 * 24 * H, end: now - 2 * 24 * H });
    const L = (await K('CUST01', { op: 'tajaan' })).list; expect(L.length === 1 && L[0].k === 'VEND01', JSON.stringify(L));
  });
  await T('Vendor Pro: Lulus → laporan Pro (waktu puncak, menu tak laku, pelanggan berulang, banding kawasan, prestasi iklan); langganan baharu disambung', async () => {
    const r = await K('VEND01', { op: 'mohon', type: 'pro', pkg: 'm1', resit: RESIT });
    expect(r.rm === 20, 'harga pro');
    await K('A1', { op: 'a_lulus', id: r.id }, ADMIN);
    const u1 = (await val('vendorPro/VEND01')).until; expect(Math.abs(u1 - now - 30 * 24 * H) < 60000, 'until 30 hari');
    const R = await K('VEND01', { op: 'laporan', hari: 30 });
    const p = R.r;
    expect(p.pro && p.days === 30 && p.done === 4 && p.hours.length === 24 && p.peak.length >= 1 && R.proUntil === u1, JSON.stringify(p).slice(0, 300));
    expect(p.slow.length === 1 && p.slow[0] === 'Kuih Akok', 'menu tak laku: ' + JSON.stringify(p.slow));
    expect(p.pelanggan === 3 && p.berulang === 1, 'berulang ' + p.pelanggan + '/' + p.berulang);
    expect(p.kawasan && p.kawasan.n === 'Kota Bharu' && p.kawasan.kedai === 2 && p.kawasan.purata === 3, JSON.stringify(p.kawasan));   // (4+1)/2 → 3; tiada nama kedai lain
    expect(p.iklan.length === 1 && p.iklan[0].papar >= 1 && p.iklan[0].klik === 1, JSON.stringify(p.iklan));
    const r2 = await K('VEND01', { op: 'mohon', type: 'pro', pkg: 'm1', resit: RESIT });
    await K('A1', { op: 'a_lulus', id: r2.id }, ADMIN);
    expect(Math.abs((await val('vendorPro/VEND01')).until - u1 - 30 * 24 * H) < 1000, 'disambung dari tarikh tamat');
  });
  await T('Admin: senarai & hasil bulan ini betul; Vendor boleh batal permohonan menunggu sahaja', async () => {
    const S = await K('A1', { op: 'a_senarai', status: 'lulus' }, ADMIN);
    expect(S.list.length === 3 && S.hasilBulan === 65 && S.aktif.length === 1, 'senarai ' + S.list.length + ' hasil ' + S.hasilBulan);
    const r = await K('VEND02', { op: 'mohon', type: 'pro', pkg: 'm3', resit: RESIT });
    await fails(K('VEND01', { op: 'batal', id: r.id }), 'not-found');
    await K('VEND02', { op: 'batal', id: r.id });
    expect((await val('kpReq/' + r.id + '/status')) === 'batal', 'batal');
    await fails(K('VEND02', { op: 'batal', id: r.id }), 'failed-precondition');
    expect(JSON.stringify([await val('vendors/VEND01/wallet'), await val('vendors/VEND02/wallet'), await ledLain()]) === W0, 'wallet/ledger berubah!');
  });
  await flag('iklanKedai', false); await flag('vendorPro', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH IKLAN & VENDOR PRO: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
