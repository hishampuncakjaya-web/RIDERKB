/* Ujian PRO V2 — MYRIDERKU AI + Mata Prestasi/Ranking, pada Firebase Emulator (projek demo-*, TIADA produksi).
   Kod functions/index.js SEBENAR dimuatkan; callable dipanggil melalui .run().
   Penyedia AI: pelayan HTTP TEMPATAN (127.0.0.1) yang menjawab dalam format OpenAI-compatible — fixture ujian sandbox
   sahaja, untuk membuktikan panggilan keluar, pengepala kunci, kawalan kos dan fail-closed. Kod LIVE hanya menerima https://.
   Jalankan:
     firebase emulators:exec --only database --project demo-myriderku "node functions/tests/pro-v2.test.js" */
'use strict';
const http = require('http');
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true', AI_API_KEY: 'BELUM_DITETAPKAN' });

/* ---- fixture penyedia (sandbox) ---- */
const REQS = []; let MODE = 'ok';
const srv = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => {
    let j = {}; try { j = JSON.parse(b); } catch (_) { /* */ }
    REQS.push({ auth: req.headers.authorization, body: j, path: req.url });
    if (MODE === 'fail') { res.writeHead(500); return res.end('{"error":"x"}'); }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'Jawapan ujian untuk: ' + j.messages[j.messages.length - 1].content } }], usage: { prompt_tokens: 120, completion_tokens: 30 } }));
  });
});

const fn = require('../index.js');
const perfLib = require('../perf');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const ADMIN = { email: 'mnhzuan@gmail.com', email_verified: true };
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data, token) => fn[name].run({ auth: uid ? { uid, token: token || {} } : null, data: data || {}, rawRequest: { headers: {} } });
const fails = async (p, code, re) => { try { await p; } catch (e) { if (code && e.code !== code) throw new Error(`kod ${e.code} ≠ ${code}: ${e.message}`); if (re && !re.test(e.message)) throw new Error('mesej: ' + e.message); return e; } throw new Error('sepatutnya gagal'); };
const val = async (p) => (await db.ref(p).once('value')).val();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const URL = `http://127.0.0.1:${srv.address().port}/v1/chat/completions`;
  await db.ref().set(null);
  const now = Date.now(), H = 3600e3;
  await db.ref().update({
    'vendors/V1': { approved: true, shop: 'Nasi Kerabu Kak Yah' }, 'vshops/V1': { name: 'Nasi Kerabu Kak Yah', cat: 'Makanan', open: true, rating: { avg: 4.5, count: 2 } },
    'vmenu/V1/p1': { n: 'Nasi Kerabu', p: 8 }, 'vendors/V2': { approved: true, shop: 'Mini Mart' }, 'vshops/V2': { name: 'Mini Mart' },
    'riders/R1': { approved: true, name: 'Ahmad Hakim Ali', online: true, vehicle: 'Motosikal' },
    'riders/R2': { approved: true, name: 'Siti Aminah', online: false },
    'riders/R3': { approved: true, suspended: true, name: 'Digantung Rider' },
    'customers/C1': { name: 'Aiman' }, 'customers/C2': { name: 'Batrisya' }
  });

  /* ================= MYRIDERKU AI ================= */
  await T('AI: lalai MATI — aiStatus = disabled, tiada panggilan keluar', async () => {
    const s = await call('aiStatus', 'C1', { role: 'customer' });
    expect(s.active === false && s.reason === 'disabled', JSON.stringify(s));
    await fails(call('aiAsk', 'C1', { message: 'Hai' }), 'failed-precondition', /belum diaktifkan/);
    expect(REQS.length === 0, 'tiada panggilan penyedia');
  });
  await T('AI: bukan Admin tidak boleh ubah konfigurasi', async () => {
    await fails(call('adminAiConfig', 'C1', { set: { enabled: true, confirm: 'AKTIF' } }), 'permission-denied');
  });
  await T('AI: aktifkan memerlukan pengesahan bertaip AKTIF; URL bukan https ditolak', async () => {
    await fails(call('adminAiConfig', 'A1', { set: { enabled: true } }, ADMIN), 'failed-precondition', /AKTIF/);
    await fails(call('adminAiConfig', 'A1', { set: { baseUrl: 'http://contoh.com/v1/chat/completions' } }, ADMIN), 'invalid-argument');
    const r = await call('adminAiConfig', 'A1', { set: { enabled: true, confirm: 'AKTIF', provider: 'custom', baseUrl: URL, model: 'model-ujian', dailyPerUser: 3, priceInPer1M: 1, priceOutPer1M: 2 } }, ADMIN);
    expect(r.config.enabled === true && r.keyConfigured === false, JSON.stringify(r));
    expect(!JSON.stringify(r).includes('BELUM_DITETAPKAN'), 'nilai rahsia tidak didedahkan');
  });
  await T('AI: penyedia PERCUMA Gemini & Groq tersedia (URL/model lalai rasmi, OpenAI-compatible)', async () => {
    const g = await call('adminAiConfig', 'A1', { set: { provider: 'gemini', baseUrl: '', model: '' } }, ADMIN);
    expect(g.effective.url === 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' && /^gemini-/.test(g.effective.model), JSON.stringify(g.effective));
    const q = await call('adminAiConfig', 'A1', { set: { provider: 'groq' } }, ADMIN);
    expect(q.effective.url === 'https://api.groq.com/openai/v1/chat/completions' && q.effective.model === 'llama-3.3-70b-versatile', JSON.stringify(q.effective));
    await call('adminAiConfig', 'A1', { set: { provider: 'custom', baseUrl: URL, model: 'model-ujian' } }, ADMIN);
  });
  await T('AI: kunci placeholder → FAIL-CLOSED (no-key), tiada panggilan keluar', async () => {
    const s = await call('aiStatus', 'C1', {});
    expect(s.active === false && s.reason === 'no-key', JSON.stringify(s));
    await fails(call('aiAsk', 'C1', { message: 'Hai' }), 'failed-precondition');
    expect(REQS.length === 0, 'tiada panggilan');
  });
  process.env.AI_API_KEY = 'kunci-sandbox-123';
  await T('AI: kunci tersedia → Vendor bertanya, jawapan dari penyedia; kunci dalam pengepala; konteks kedai SEBENAR', async () => {
    const s = await call('aiStatus', 'V1', { role: 'vendor' });
    expect(s.active === true && s.remaining === 3, JSON.stringify(s));
    const r = await call('aiAsk', 'V1', { role: 'vendor', message: 'Beri idea promosi hujung minggu' });
    expect(/Jawapan ujian untuk: Beri idea promosi/.test(r.answer) && r.remaining === 2, JSON.stringify(r));
    const q = REQS[REQS.length - 1];
    expect(q.auth === 'Bearer kunci-sandbox-123', 'pengepala kunci');
    expect(q.body.model === 'model-ujian' && q.body.max_tokens === 450, 'model/max_tokens');
    const sys = q.body.messages[0].content;
    expect(q.body.messages[0].role === 'system' && /VENDOR/.test(sys) && /Nasi Kerabu Kak Yah/.test(sys) && /produk: 1/.test(sys), 'konteks kedai');
    expect(/BELUM tersedia/.test(sys), 'AI dimaklumkan fungsi wallet belum tersedia');
  });
  await T('AI: log penggunaan & kos direkod; kandungan mesej TIDAK disimpan', async () => {
    const u = Object.values((await val('ai/usage')) || {})[0];
    expect(u.req === 1 && u.ok === 1 && u.tokens === 150 && u.vendor === 1, JSON.stringify(u));
    expect(Math.abs(u.cost - (120 * 1 + 30 * 2) / 1e6) < 1e-9, 'kos ' + u.cost);
    const logs = Object.values(await val('ai/log'));
    expect(logs.length === 1 && logs[0].qLen > 0 && !JSON.stringify(logs).includes('promosi'), JSON.stringify(logs));
  });
  await T('AI STUDIO PROMOSI: mod promo guna arahan penulis iklan, TANPA konteks peribadi/sejarah; kuota harian sama; log tanda mode', async () => {
    const r = await call('aiAsk', 'C1', { role: 'customer', mode: 'promo', message: 'Platform: TikTok. Bahasa: Bahasa Melayu. Subjek: MYRIDERKU. Pautan: https://x.test/?ref=MRA1', history: [{ r: 'u', t: 'rahsia lama' }] });
    const q = REQS[REQS.length - 1], sys = q.body.messages[0].content;
    expect(/STUDIO PROMOSI/.test(sys) && /komisen/.test(sys) && !/Konteks:/.test(sys) && q.body.messages.length === 2 && !JSON.stringify(q.body).includes('rahsia lama'), JSON.stringify(q.body.messages).slice(0, 300));
    expect(/Pautan: https:\/\/x\.test\/\?ref=MRA1/.test(q.body.messages[1].content) && r.remaining === 2, JSON.stringify(r));
    const logs = Object.values(await val('ai/log')); expect(logs.some((l) => l.mode === 'promo' && l.uid === 'C1'), 'log mode');
    await call('aiAsk', 'CVID1', { role: 'customer', mode: 'video', message: 'Subjek: MYRIDERKU', history: [{ r: 'u', t: 'rahsia lama' }] });
    const v = REQS[REQS.length - 1], vs = v.body.messages[0].content;
    expect(/SKRIP VIDEO/.test(vs) && /HOOK:/.test(vs) && /CTA:/.test(vs) && /komisen/.test(vs) && !/Konteks:/.test(vs) && v.body.messages.length === 2, 'mod video');
    expect(Object.values(await val('ai/log')).some((l) => l.mode === 'video' && l.uid === 'CVID1'), 'log video');
  });
  await T('AI: peranan disahkan pelayan (Customer menyamar Vendor ditolak; Admin perlu sesi Admin)', async () => {
    await fails(call('aiAsk', 'C1', { role: 'vendor', message: 'Hai' }), 'permission-denied');
    await fails(call('aiAsk', 'C1', { role: 'admin', message: 'Hai' }), 'permission-denied');
  });
  await T('AI: had kadar 3 saat & had harian per pengguna dikuatkuasa', async () => {
    await fails(call('aiAsk', 'V1', { role: 'vendor', message: 'Soalan kedua terlalu laju' }), 'resource-exhausted', /laju/);
    await sleep(3100); await call('aiAsk', 'V1', { role: 'vendor', message: 'Soalan kedua' });
    await sleep(3100); await call('aiAsk', 'V1', { role: 'vendor', message: 'Soalan ketiga' });
    await sleep(3100); await fails(call('aiAsk', 'V1', { role: 'vendor', message: 'Soalan keempat' }), 'resource-exhausted', /Had 3/);
  });
  await T('AI: penyedia gagal → ralat "tidak dapat dihubungi", kuota dikembalikan', async () => {
    MODE = 'fail';
    const before = REQS.length;
    await fails(call('aiAsk', 'R1', { role: 'rider', message: 'Tips hari hujan' }), 'unavailable');
    expect(REQS.length === before + 1, 'satu percubaan');
    const d = Object.values(await val('ai/day'))[0].R1;
    expect(d.n === 0, 'kuota dikembalikan: ' + JSON.stringify(d));
    MODE = 'ok';
  });
  await T('AI: bajet/had token bulanan dicapai → fail-closed tanpa panggilan', async () => {
    await call('adminAiConfig', 'A1', { set: { monthlyTokenCap: 100 } }, ADMIN);
    const before = REQS.length;
    const s = await call('aiStatus', 'C2', {});
    expect(s.active === false && s.reason === 'budget', JSON.stringify(s));
    await fails(call('aiAsk', 'C2', { message: 'Hai' }), 'failed-precondition', /bulanan/);
    expect(REQS.length === before, 'tiada panggilan');
    await call('adminAiConfig', 'A1', { set: { monthlyTokenCap: 3000000 } }, ADMIN);
  });
  await T('AI: Admin boleh matikan per peranan & keseluruhan; laporan penggunaan', async () => {
    await call('adminAiConfig', 'A1', { set: { roles: { rider: false } } }, ADMIN);
    const s = await call('aiStatus', 'R1', { role: 'rider' });
    expect(s.active === false && s.reason === 'role-off', JSON.stringify(s));
    const u = await call('adminAiUsage', 'A1', {}, ADMIN);
    expect(u.usage.req >= 4 && u.recent.length >= 4 && u.recent.every((x) => !('q' in x)), JSON.stringify(u).slice(0, 200));
    await call('adminAiConfig', 'A1', { set: { enabled: false } }, ADMIN);
    expect((await call('aiStatus', 'C1', {})).reason === 'disabled', 'dimatikan');
  });

  /* ================= PRESTASI & RANKING ================= */
  await T('Prestasi (fungsi tulen): formula, anti pesanan sendiri, had 3/pelanggan/hari, peringkat', async () => {
    const t = now - 2 * H;
    const orders = {};
    for (let i = 0; i < 5; i++) orders['oa' + i] = { riderUid: 'R1', customerUid: 'C1', status: 'selesai', t: { selesai: t + i } };   // 5 dari C1 sehari → 3 dikira
    orders.ob = { riderUid: 'R1', customerUid: 'C2', status: 'selesai', t: { selesai: t }, rating: { stars: 5, t: 1 } };
    orders.oc = { riderUid: 'R1', customerUid: 'R1', status: 'selesai', t: { selesai: t } };                             // pesanan sendiri
    orders.od = { riderUid: 'R1', customerUid: 'C2', status: 'batal', t: { diterima: t, batal: t + 1 } };
    const disp = { oa0: { candidates: { R1: 1, R2: 2 } }, ob: { candidates: { R1: 1 } }, ox: { candidates: { R1: 3 } } };
    const s = perfLib.compute({ orders, dispatch: disp, vorders: {} }, {}, now);
    const r = s.rider.R1;
    expect(r.week.done === 4 && r.excluded === 3, 'dikira 4, dikecualikan 3 (2 had + 1 sendiri): ' + JSON.stringify(r));
    expect(r.week.points === 10 * 4 + 2 * 2, 'mata ' + r.week.points);
    expect(r.acceptRate === 67 && r.completeRate === 80, 'kadar ' + r.acceptRate + '/' + r.completeRate);
    expect(r.tier.k === 'gangsa' && r.tier.next.k === 'perak' && r.tier.next.need === 300 - 44, JSON.stringify(r.tier));
    expect(s.rider.R2.acceptRate === 0, 'R2 tidak terima');
    expect(perfLib.tierOf(1000, perfLib.compute({}, {}, now).cfg.tiers).n === 'Emas', 'Emas pada 1000');
  });
  await T('Prestasi: tempoh minggu bermula Isnin 00:00 waktu Malaysia', async () => {
    const st = perfLib.periodStart('week', now), d = new Date(st + 8 * H);
    expect(d.getUTCDay() === 1 && d.getUTCHours() === 0 && now - st < 7 * 24 * H, new Date(st).toISOString());
    const m = new Date(perfLib.periodStart('month', now) + 8 * H);
    expect(m.getUTCDate() === 1 && m.getUTCHours() === 0, 'bulan');
  });

  // data emulator sebenar untuk callable
  const t0 = now - H, up = {};
  for (let i = 0; i < 4; i++) up['orders/ordR1x' + i] = { riderUid: 'R1', customerUid: i % 2 ? 'C1' : 'C2', status: 'selesai', t: { selesai: t0 + i * 1000 } };
  for (let i = 0; i < 3; i++) up['orders/ordR2x' + i] = { riderUid: 'R2', customerUid: 'C1', status: 'selesai', t: { selesai: t0 + i } };
  for (let i = 0; i < 5; i++) up['orders/ordR3x' + i] = { riderUid: 'R3', customerUid: 'C2', status: 'selesai', t: { selesai: t0 + i } };
  up['orders/ordR1live'] = { riderUid: 'R1', customerUid: 'C1', status: 'diambil' };
  for (let i = 0; i < 3; i++) up['vorders/V1/v1o' + i] = { customerUid: 'C' + (1 + (i % 2)), status: 'selesai', t: { diterima: t0, selesai: t0 + i }, rating: i === 0 ? { stars: 5 } : null };
  up['vorders/V1/v1x'] = { customerUid: 'C1', status: 'ditolak', t: {} };
  up['dispatch/ordR1x0'] = { candidates: { R1: 1.2, R2: 2 } };
  await db.ref().update(up);

  await db.ref('orders/ordR1x0/rating').set({ stars: 5, t: now });   // penilaian sedia ada (Rules: pemilik, selepas selesai, sekali)
  await T('perfMe (Rider): mata, kadar, peringkat & kedudukan dari data sebenar', async () => {
    await call('adminPerfConfig', 'A1', {}, ADMIN);                // kira semula serta-merta
    const r = await call('perfMe', 'R1', { role: 'rider' });
    expect(r.me.week.done === 4 && r.me.week.points === 4 * 10 + 2 * 2 && r.me.week.rating === 5, JSON.stringify(r.me.week));
    expect(r.me.acceptRate === 100 && r.rank.week.rank === 1 && r.rank.week.of === 2, JSON.stringify(r.rank));
    expect(r.formula.wSelesai === 10 && r.formula.tiers.length === 4, 'formula telus dipulangkan');
    await fails(call('perfMe', 'C1', { role: 'rider' }), 'failed-precondition');
  });
  await T('perfBoard: tanpa UID, Rider digantung tidak disenaraikan, minimum pesanan dikuatkuasa', async () => {
    const b = await call('perfBoard', 'R2', { role: 'rider', period: 'week' });
    expect(b.rows.length === 2 && b.rows[0].n === 'Ahmad H.' && b.rows[1].me === true, JSON.stringify(b.rows));
    expect(!JSON.stringify(b).includes('"uid"') && !JSON.stringify(b).includes('R3'), 'tiada UID / tiada rider digantung');
    await call('adminPerfConfig', 'A1', { minRank: 4 }, ADMIN);
    const b2 = await call('perfBoard', 'R2', { role: 'rider', period: 'month' });
    expect(b2.rows.length === 1 && b2.rows[0].n === 'Ahmad H.', 'minRank 4');
    await call('adminPerfConfig', 'A1', { minRank: 3 }, ADMIN);
  });
  await T('perfMe/perfBoard (Vendor): kadar terima, penilaian, nama kedai', async () => {
    const r = await call('perfMe', 'V1', { role: 'vendor' });
    expect(r.me.week.done === 3 && r.me.week.points === 34 && r.me.acceptRate === 75, JSON.stringify(r.me));
    const b = await call('perfBoard', 'V2', { role: 'vendor', period: 'week' });
    expect(b.rows.length === 1 && b.rows[0].n === 'Nasi Kerabu Kak Yah', JSON.stringify(b.rows));
  });
  await T('Prestasi tidak menyentuh wallet/ledger', async () => {
    expect((await val('ledger')) === null && (await val('riders/R1/wallet')) === null, 'tiada perubahan kewangan');
  });

  srv.close();
  for (const r of results) console.log(r[0], '|', r[1], r[2] ? '\n      → ' + r[2] : '');
  const pass = results.filter((r) => r[0] === 'PASS').length;
  console.log(`JUMLAH PRO V2: ${pass}/${results.length} PASS`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
