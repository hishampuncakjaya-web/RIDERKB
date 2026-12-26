/* Ujian 🎁 Cabutan Bertuah Fasa 1 — Firebase Emulator (projek demo-*, TIADA produksi). Kod functions/ SEBENAR. */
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
const H = 3600e3, D = 864e5, now = Date.now();
const flag = (k, on) => call('adminFeatureFlags', 'A1', { set: { [k]: on }, confirm: on ? 'AKTIF' : 'HENTI' }, ADMIN);
const CB = (uid, d, tok) => call('cabutan', uid, d, tok);
const AD = (d) => call('cabutan', 'A1', d, ADMIN);
const IMG = 'data:image/jpeg;base64,' + Buffer.from('resit-' + 'x'.repeat(300)).toString('base64');
const BASE = (o) => Object.assign({ op: 'cipta', jenis: 'kedai', tajuk: 'Cabutan Hujung Tahun Kedai Ali', hadiah: [500, 300, 100], min: 20, maxE: 5,
  mula: now + H, tamat: now + 8 * D, soalan: 'Apakah nama platform penghantaran ini?', pilihan: ['MYRIDERKU', 'Lain', 'Tiada'], betul: 0, terma: 'Terma ujian.' }, o || {});
const vo = (cust, total, at, st) => ({ customerUid: cust, total, createdAt: at, status: st || 'selesai', name: 'Pelanggan ' + cust });

(async () => {
  await db.ref().set(null);
  const bank = (no) => ({ bankCode: 'MBBEMYKL', accountNo: no, accountName: 'NAMA PEMILIK ' + no.slice(-2), status: 'verified', verifiedAt: now });
  const up = {
    'vendors/KEDAI01': { name: 'Runcit Ali', approved: true }, 'vshops/KEDAI01': { name: 'Runcit Ali', lat: 6.13, lng: 102.25, open: true },
    'vmenu/KEDAI01/m1': { n: 'Nasi Kerabu', p: 25, on: true },
    'vendors/KEDAI02': { name: 'Belum lulus', approved: false },
    'pembimbing/AFF1': { status: 'active', code: 'AFFKOD1', role: 'customer' }, 'refCodes/AFFKOD1': 'AFF1', 'customers/AFF1': { name: 'Duta Ain', status: 'active' },
    'publicConfig/payment': { bank: 'Maybank', acc: '5123', name: 'MYRIDERKU', qr: '' },
  };
  for (const c of ['C1', 'C2', 'C3', 'C4', 'C5']) { up['customers/' + c] = { name: 'Pelanggan ' + c, status: 'active', profileComplete: true, phone: '60123456789', createdAt: now - 90 * D }; up['bankAccounts/' + c] = bank('11223344' + c.slice(1).padStart(2, '0')); }
  delete up['bankAccounts/C5'];
  await db.ref().update(up);

  await T('Suis MATI: ditolak dengan mesej jelas; info tetap boleh dibaca (caj 10%)', async () => {
    await fails(CB('KEDAI01', BASE()), 'failed-precondition', /belum dibuka/);
    const r = await CB(null, { op: 'info' }); expect(r.cajPct === 10 && r.on === false, JSON.stringify(r));
  });
  await flag('cabutanBertuah', true);

  let id;
  await T('Cipta: Vendor lulus sahaja; deposit = hadiah ÷ 0.9 (RM900 → RM1000, caj RM100); validasi hadiah/tempoh/soalan; akaun tanpa nama ditolak', async () => {
    await fails(CB('KEDAI02', BASE()), 'permission-denied', /Vendor yang diluluskan/);
    await fails(CB('KEDAI01', BASE(), ANON), 'permission-denied', /akaun sebenar/);
    await fails(CB('KEDAI01', BASE({ hadiah: [2] })), 'invalid-argument', /RM5/);
    await fails(CB('KEDAI01', BASE({ tamat: now + 40 * D })), 'invalid-argument', /1 hingga 31 hari/);
    await fails(CB('KEDAI01', BASE({ pilihan: ['a', 'b'] })), 'invalid-argument', /3 pilihan/);
    const r = await CB('KEDAI01', BASE()); id = r.id;
    expect(r.deposit === 1000 && r.caj === 100 && r.jumlah === 900, JSON.stringify(r));
    const c = await val('cabutan/' + id); expect(c.status === 'draf' && c.v === 'KEDAI01' && c.soalan.b === 0, 'rekod');
    await fails(CB(null, { op: 'lihat', id }), 'not-found');   // draf tidak awam
  });

  await T('Resit deposit → semak; Admin: jumlah mesti tepat; tolak → draf + nota; sahkan → lulus + hash rahsia', async () => {
    await fails(CB('KEDAI01', { op: 'resit', id, ruj: 'x' }), 'invalid-argument', /rujukan/);
    const r = await CB('KEDAI01', { op: 'resit', id, ruj: 'MBB123456', img: IMG }); expect(r.status === 'semak' && r.gambar === true, JSON.stringify(r));
    expect((await val('cabutanResit/' + id)).pid, 'resit peribadi Cloudinary (pid)');
    await fails(AD({ op: 'a_sahkan', id, jumlah: 900, ruj: 'MBB123456' }), 'failed-precondition', /tepat RM1000/);
    await AD({ op: 'a_tolak', id, sebab: 'Resit kabur' }); expect((await val('cabutan/' + id)).status === 'draf', 'tolak → draf');
    await CB('KEDAI01', { op: 'resit', id, ruj: 'MBB123456' });
    await AD({ op: 'a_sahkan', id, jumlah: 1000, ruj: 'MBB123456' });
    const c = await val('cabutan/' + id), seed = await val('cabutanRahsia/' + id);
    expect(c.status === 'lulus' && c.hash === crypto.createHash('sha256').update(seed).digest('hex'), 'hash');
    const dana = await val('cabutanDana/' + id); expect(dana.deposit === 1000 && dana.caj === 100 && dana.hadiah === 900, JSON.stringify(dana));
    const pub = (await CB(null, { op: 'lihat', id })).c; expect(pub.tahap === 'akan' && !pub.soalan.b && pub.hash === c.hash, 'awam tanpa jawapan');
  });

  await T('Penyertaan: hanya pesanan SELESAI ≥ minimum dalam tempoh (had setiap orang), + 1 percuma (soalan kemahiran, sekali sahaja, bukan penganjur)', async () => {
    await db.ref('cabutan/' + id).update({ mula: now - 2 * D, tamat: now + D });
    await db.ref('vorders/KEDAI01').update({
      o1: vo('C1', 25, now - 30 * H), o2: vo('C1', 25, now - 30 * H + 1), o3: vo('C1', 25, now - 30 * H + 2), o4: vo('C1', 25, now - 30 * H + 3), o5: vo('C1', 25, now - 30 * H + 4), o6: vo('C1', 25, now - 30 * H + 5), o7: vo('C1', 25, now - 30 * H + 6),
      o8: vo('C2', 25, now - 30 * H), o9: vo('C2', 10, now - 30 * H + 1), o10: vo('C2', 25, now - 30 * H + 2, 'batal'), o11: vo('C2', 25, now - 5 * D),
      o12: Object.assign(vo('C3', 30, now - H), { refund: { at: now } }),
    });
    await fails(CB('C3', { op: 'percuma', id, jawapan: 1 }), 'invalid-argument', /belum tepat/);
    await CB('C3', { op: 'percuma', id, jawapan: 0 });
    await fails(CB('C3', { op: 'percuma', id, jawapan: 0 }), 'already-exists');
    await fails(CB('KEDAI01', { op: 'percuma', id, jawapan: 0 }), 'permission-denied', /Penganjur/);
    await CB('C4', { op: 'percuma', id, jawapan: 0 });
    const s1 = (await CB('C1', { op: 'lihat', id })).c.saya, s2 = (await CB('C2', { op: 'lihat', id })).c.saya, s3 = (await CB('C3', { op: 'lihat', id })).c.saya;
    expect(s1.tiket === 5 && s2.tiket === 1 && s3.tiket === 1 && s3.percuma === true, JSON.stringify({ s1, s2, s3 }));
  });

  await T('Cabutan: belum boleh sebelum tamat+24j; automatik selepas itu; telus (kod rahsia didedah, keputusan boleh disemak semula); seorang satu hadiah', async () => {
    await fails(CB('KEDAI01', { op: 'cabut', id }), 'failed-precondition', /24 jam/);
    await db.ref('cabutan/' + id).update({ tamat: now - 25 * H });
    const r = (await CB(null, { op: 'lihat', id })).c;
    expect(r.tahap === 'selesai' && r.keputusan && r.keputusan.seed, 'auto cabut');
    const k = r.keputusan; expect(k.orang === 4 && k.tiket === 8, 'peserta ' + k.orang + ' tiket ' + k.tiket);
    expect(crypto.createHash('sha256').update(k.seed).digest('hex') === r.hash, 'seed padan hash');
    expect(r.pemenang.length === 3 && new Set(k.pemenang.map((x) => x.h)).size === 3, 'tiga pemenang berbeza');
    expect(r.pemenang.every((x) => /\*\*\*$/.test(x.nama) && x.status === 'tuntut'), 'nama bertopeng');
    const m = await val('cabutanMenang/' + id); expect(Object.values(m).every((x) => x.uid !== 'KEDAI01'), 'penganjur tidak menang');
    /* 🎟️ tiket bernombor: nombor pemenang berada dalam julat tiket pemenang itu sendiri (dikira daripada senarai peserta awam) */
    const rng = {}; let o = 0; for (const [h, n] of k.peserta) { rng[h] = [o + 1, o + n]; o += n; }
    expect(k.pemenang.every((x) => x.no >= rng[x.h][0] && x.no <= rng[x.h][1]), 'no dalam julat ' + JSON.stringify(k.pemenang));
    expect(r.pemenang.every((x) => x.no >= 1 && x.no <= 8), 'no awam');
    const sC1 = (await CB('C1', { op: 'lihat', id })).c.saya, hC1 = crypto.createHash('sha256').update(id + ':C1').digest('hex').slice(0, 12);
    expect(sC1 && sC1.tiket === 5 && sC1.no[0] === rng[hC1][0] && sC1.no[1] === rng[hC1][1], 'julat saya ' + JSON.stringify(sC1));
  });

  await T('Tuntut: pemenang sahaja; soalan kemahiran; bank WAJIB disahkan; → arahan bayaran Admin; Admin tanda dibayar → bukti awam "Dibayar" + ruj 4 digit', async () => {
    const m = await val('cabutanMenang/' + id), wins = Object.entries(m);
    const loser = ['C1', 'C2', 'C3', 'C4'].find((u) => !wins.some(([, x]) => x.uid === u));
    await fails(CB(loser, { op: 'tuntut', id, jawapan: 0 }), 'permission-denied', /bukan pemenang/);
    const [i0, w0] = wins[0];
    await fails(CB(w0.uid, { op: 'tuntut', id, jawapan: 2 }), 'invalid-argument', /kemahiran/);
    const pending = { bankCode: 'MBBEMYKL', accountNo: '999888777', accountName: 'X', status: 'pending' }, keep = await val('bankAccounts/' + w0.uid);
    await db.ref('bankAccounts/' + w0.uid).set(pending);
    await fails(CB(w0.uid, { op: 'tuntut', id, jawapan: 0 }), 'failed-precondition', /disemak oleh Pasukan Pengesahan/);
    await db.ref('bankAccounts/' + w0.uid).set(keep);
    const r = await CB(w0.uid, { op: 'tuntut', id, jawapan: 0, qr: IMG, namaPenuh: true }); expect(r.status === 'menunggu_bayar', 'tuntut');
    await fails(CB(w0.uid, { op: 'tuntut', id, jawapan: 0 }), 'failed-precondition', /sudah dituntut/);
    const L = await AD({ op: 'a_senarai' }); const q = L.bayar.find((x) => x.id === id && x.i === +i0);
    expect(q && q.rm === w0.rm && q.bank.acc === keep.accountNo && q.qr && q.qr.pid, JSON.stringify(q));
    await fails(AD({ op: 'a_bayar', k: q.k, ruj: 'x' }), 'invalid-argument', /rujukan/);
    await AD({ op: 'a_bayar', k: q.k, ruj: 'DUITNOW778899' });
    const p = (await CB(null, { op: 'lihat', id })).c.pemenang.find((x) => x.i === +i0);
    expect(p.status === 'dibayar' && p.ruj === '8899' && p.dibayarAt && !/\*\*\*/.test(p.nama), JSON.stringify(p));
    expect((await val('cabutanDana/' + id)).dibayar === w0.rm, 'lejar dana');
  });

  await T('Tidak dituntut 30 hari → luput & dipulangkan kepada penganjur; Admin tanda pulang dibayar', async () => {
    const m = await val('cabutanMenang/' + id); const [i1] = Object.entries(m).find(([, x]) => x.status === 'tuntut');
    await db.ref('cabutanMenang/' + id + '/' + i1 + '/tamatTuntut').set(now - 1);
    const L = await AD({ op: 'a_senarai' }); const pl = L.pulang.find((x) => x.k === id + '_' + i1);
    expect(pl && pl.org === 'KEDAI01' && pl.rm === m[i1].rm, JSON.stringify(L.pulang));
    await AD({ op: 'a_pulang', k: pl.k, ruj: 'IBG5566' });
    expect((await val('cabutanDana/' + id)).dipulang === m[i1].rm && (await val('cabutanMenang/' + id + '/' + i1)).status === 'luput', 'pulang');
  });

  await T('Cabutan Affiliate: Affiliate aktif sahaja; pesanan melalui pautan cabutan (cab=KOD) direkod & dikira; tiada kesan pada komisen produk', async () => {
    await fails(CB('C1', BASE({ jenis: 'affiliate' })), 'permission-denied', /Affiliate yang aktif/);
    const r = await CB('AFF1', BASE({ jenis: 'affiliate', hadiah: [90], tajuk: 'Cabutan Duta Ain' })); const aid = r.id;
    expect(r.deposit === 100 && (await val('cabutan/' + aid)).code === 'AFFKOD1', 'rekod affiliate');
    await CB('AFF1', { op: 'resit', id: aid, ruj: 'CIMB0099' }); await AD({ op: 'a_sahkan', id: aid, jumlah: 100, ruj: 'CIMB0099' });
    await db.ref('cabutan/' + aid).update({ mula: now - 2 * D });
    await db.ref('ratelimit').remove();
    const oid = 'ordCB00001x';
    await call('createMarketplaceOrder', 'C5', { vendorUid: 'KEDAI01', orderId: oid, delivery: false, cab: 'AFFKOD1',
      order: { items: [{ id: 'm1', q: 1 }], pay: 'online', name: 'C5', phone: '0123456789', notes: '[AMBIL SENDIRI] [#U=0.00;K=0;S=0.00] ' } });
    const a = await val('cabutanAff/AFFKOD1/' + oid); expect(a && a.c === 'C5' && a.v === 'KEDAI01', 'noteAff');
    expect(!(await val('paffOrders/' + oid)), 'tiada komisen produk tercipta (produk tanpa kadar aff)');
    expect((await CB('C5', { op: 'lihat', id: aid })).c.saya.tiket === 0, 'belum selesai → 0 tiket');
    await db.ref('vorders/KEDAI01/' + oid + '/status').set('selesai');
    expect((await CB('C5', { op: 'lihat', id: aid })).c.saya.tiket === 1, 'selesai → 1 tiket');
    const sen = await CB('C1', { op: 'senarai', code: 'AFFKOD1' }); expect(sen.list.length === 1 && sen.list[0].id === aid, 'senarai ikut kod');
  });

  await T('Batal oleh Pasukan MYRIDERKU: sebelum mula → deposit penuh dipulangkan; penganjur nampak status & dana dalam "saya"', async () => {
    const r = await CB('KEDAI01', BASE({ hadiah: [45], tajuk: 'Cabutan Batal' }));
    await CB('KEDAI01', { op: 'resit', id: r.id, ruj: 'MBB777' }); await AD({ op: 'a_sahkan', id: r.id, jumlah: 50, ruj: 'MBB777' });
    await AD({ op: 'a_batal', id: r.id, sebab: 'Permintaan penganjur' });
    expect((await val('cabutanPulang/' + r.id + '_batal')).rm === 50, 'pulang penuh');
    const s = await CB('KEDAI01', { op: 'saya' }); expect(s.boleh.kedai && s.list.some((x) => x.id === r.id && x.status === 'batal'), 'saya');
  });

  await T('Malam Cabutan (cabutanAcara): MATI → masa asal; HIDUP → 9:00 malam MYT ≥ tamat+24j; Ingatkan saya; peringatan 1 jam sekali sahaja', async () => {
    const r = await CB('KEDAI01', BASE({ hadiah: [45], tajuk: 'Cabutan Malam' }));
    await CB('KEDAI01', { op: 'resit', id: r.id, ruj: 'MBB888' }); await AD({ op: 'a_sahkan', id: r.id, jumlah: 50, ruj: 'MBB888' });
    const T0 = now - 2 * D; await db.ref('cabutan/' + r.id).update({ mula: T0 - D, tamat: T0 });
    await fails(CB('C1', { op: 'ingat', id: r.id }), 'failed-precondition', /belum diaktifkan/);
    let p = (await CB('C1', { op: 'lihat', id: r.id })).c; expect(p.tahap === 'selesai', 'MATI: dicabut seperti biasa (tamat+24j sudah lepas)');
    const r2 = await CB('KEDAI01', BASE({ hadiah: [45], tajuk: 'Cabutan Malam 2' }));
    await CB('KEDAI01', { op: 'resit', id: r2.id, ruj: 'MBB889' }); await AD({ op: 'a_sahkan', id: r2.id, jumlah: 50, ruj: 'MBB889' });
    await flag('cabutanAcara', true);
    const tam = now - 23 * H; await db.ref('cabutan/' + r2.id).update({ mula: tam - D, tamat: tam });
    p = (await CB('C1', { op: 'lihat', id: r2.id })).c;
    const j = new Date(p.cabutPada + 8 * H);
    expect(p.acara === true && j.getUTCHours() === 21 && j.getUTCMinutes() === 0 && p.cabutPada >= tam + 24 * H && p.cabutPada < tam + 48 * H && p.tahap === 'tunggu', 'jam 9 malam ' + new Date(p.cabutPada).toISOString());
    expect(p.ingat === false, 'ingat awal');
    await CB('C1', { op: 'ingat', id: r2.id }); expect((await CB('C1', { op: 'lihat', id: r2.id })).c.ingat === true, 'ingat on');
    await fails(CB('KEDAI01', { op: 'cabut', id: r2.id }), 'failed-precondition', /Belum tiba/);
    /* jam disimulasi: modul sebenar dengan now() = 60 minit / 5 minit sebelum 9:00 malam → h1 lalu m5, setiap satu sekali sahaja */
    const nine = p.cabutPada; let clock = nine - 60 * 6e4; const sent = [];
    const feat = require('../features.js')(db, () => true, {});
    const M = require('../cabutan.js')(db, () => 'X', () => false, { feat, now: () => clock, push: { toUser: (u, r, m) => { sent.push([u, m.title]); return Promise.resolve(); } }, bank: {} });
    await M.ingatkan(); const n1 = sent.length; await M.ingatkan();
    expect(n1 >= 1 && sent.length === n1 && sent.some(([u, t]) => u === 'C1' && /9:00 malam/.test(t)) && await val('cabutan/' + r2.id + '/ingat/h1'), 'h1 ' + JSON.stringify(sent));
    clock = nine - 4 * 6e4; await M.ingatkan(); const n2 = sent.length; await M.ingatkan();
    expect(n2 > n1 && sent.length === n2 && /minit lagi/.test(sent[n2 - 1][1]), 'm5 ' + JSON.stringify(sent.slice(n1)));
    await flag('cabutanAcara', false);
  });

  await flag('cabutanBertuah', false);
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH CABUTAN BERTUAH: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`);
  process.exit(pass === results.length ? 0 : 1);
})();
