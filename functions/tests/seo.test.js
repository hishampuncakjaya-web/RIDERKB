/* Ujian ENJIN PERTUMBUHAN AUTO (seo.js + pratonton bot refClick) — Firebase Emulator (projek demo-*, TIADA produksi, TIADA rangkaian: fetch Telegram distub).
   Jalankan: FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node functions/tests/seo.test.js */
'use strict';
const PROJECT = 'demo-myriderku';
const DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
process.env.FUNCTIONS_EMULATOR = 'true';
process.env.FIREBASE_CONFIG = JSON.stringify({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
Object.assign(process.env, { WA_ACCESS_TOKEN: 'x', WA_PHONE_NUMBER_ID: '0', WA_VERIFY_TOKEN: 'x', WA_OTP_PEPPER: 'p', BILLPLZ_SANDBOX: 'true',
  AI_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_API_KEY: 'BELUM_DITETAPKAN', BILLPLZ_XSIGN_KEY: 'BELUM_DITETAPKAN',
  CLOUDINARY_API_SECRET: 'BELUM_DITETAPKAN', CLOUDINARY_CLOUD_NAME: 'BELUM_DITETAPKAN', CLOUDINARY_API_KEY: 'BELUM_DITETAPKAN' });

const fn = require('../index.js');
const { getDatabase } = require('firebase-admin/database');
const db = getDatabase();
const results = [];
const T = async (name, f) => { try { await f(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, String(e && (e.stack || e.message) || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const call = (name, uid, data) => fn[name].run({ auth: { uid, token: { firebase: { sign_in_provider: 'password' } } }, data: data || {}, rawRequest: { headers: {} } });
const val = async (p) => (await db.ref(p).once('value')).val();
const hit = async (q, ip) => { let st = 0, loc = ''; await fn.refClick({ query: q, headers: { 'x-forwarded-for': ip || '9.9.9.9' }, path: '/' }, { set() { return this; }, redirect(s, l) { st = s; loc = l; } }); return [st, loc]; };
const mkRes = () => { const r = { st: 0, h: {}, body: '', loc: '' }; r.set = (k, v) => { r.h[k] = v; return r; }; r.status = (s) => { r.st = s; return r; }; r.send = (b) => { r.body = String(b); return r; }; r.redirect = (s, l) => { r.st = s; r.loc = l; return r; }; return r; };
const get = async (name, q, ua) => { const r = mkRes(); await fn[name]({ query: q || {}, headers: { host: 'api.contoh.test', 'user-agent': ua || 'Mozilla/5.0', 'x-forwarded-for': '7.7.7.7' }, path: '/' }, r); return r; };
const seoMod = require('../seo.js');
const now = Date.now();

(async () => {
  await db.ref().set(null);
  await db.ref().update({
    'vendors/VEND01': { approved: true, shop: 'Nasi Kerabu Kak Wok', createdAt: now },
    'vshops/VEND01': { name: 'Nasi Kerabu Kak Wok', open: true, cat: 'Makanan & Minuman', addr: 'Wakaf Bharu, Kelantan', coverV: 123, rating: { avg: 4.8, count: 12, sum: 58 } },
    'vmenu/VEND01': { m1: { n: 'Nasi Kerabu <Special>', p: 8, on: true }, m2: { n: 'Air Kelapa', p: 4, pp: 3, on: true, img: ['https://res.cloudinary.com/demo/image/upload/a.jpg'] }, m3: { n: 'Item Disorok', p: 5, on: false } },
    'vshops/VEND02': { name: 'Kedai Gantung', open: true, suspended: true }, 'vmenu/VEND02': { x: { n: 'X', p: 1 } },
    'vshops/VEND03': { name: 'Kedai Arkib', open: true }, 'settings/vendorArchive/VEND03': { at: now },
    'customers/PBM001': { name: 'Pembimbing', createdAt: now },
  });
  const pCode = (await call('pembimbingMe', 'PBM001')).code;

  await T('Halaman kedai /s/: SEO + pratonton (og:title, og:image, JSON-LD, canonical), harga pelanggan sebenar, item disorok tidak dipapar, HTML di-escape', async () => {
    const r = await get('shopPage', { k: 'VEND01' }); const b = r.body;
    expect(r.st === 200, 'status ' + r.st);
    expect(/<title>Nasi Kerabu Kak Wok/.test(b) && /property="og:title" content="Nasi Kerabu Kak Wok · Tempah di MYRIDERKU"/.test(b), 'og:title');
    expect(b.includes('og:image" content="https://api.contoh.test/api/req/shopCover?u=VEND01&amp;v=123"'), 'og:image');
    expect(b.includes('rel="canonical" href="https://api.contoh.test/s/VEND01"') && /application\/ld\+json/.test(b) && /"@type":"Restaurant"/.test(b) && /"ratingValue":4.8/.test(b), 'canonical/JSON-LD');
    const { vPrice } = require('../marketplace');
    expect(b.includes('RM' + vPrice(8).toFixed(2)) && b.includes('RM' + vPrice(3).toFixed(2)), 'harga pelanggan (promo diguna)');
    expect(!b.includes('Item Disorok') && b.includes('Nasi Kerabu &lt;Special&gt;') && !b.includes('<Special>'), 'disorok/escape');
    expect(!/komisen|caj platform|markup/i.test(b), 'tiada maklumat dalaman');
    expect(b.includes('src="https://res.cloudinary.com/demo/image/upload/a.jpg"'), 'gambar produk (tatasusunan img)');
    expect(b.includes('href="https://riderkb-fe7e1.web.app/customer-shop.html?kedai=VEND01"'), 'CTA terus ke kedai');
  });
  await T('Halaman kedai dengan ?ref=KOD → butang Tempah melalui /r/KOD?k= (klik dikira bila ditekan)', async () => {
    const b = (await get('shopPage', { k: 'VEND01', ref: pCode })).body;
    expect(b.includes('href="https://api.contoh.test/r/' + pCode + '?k=VEND01"') && b.includes('rel="canonical" href="https://api.contoh.test/s/VEND01"'), 'cta ref');
    const bad = (await get('shopPage', { k: 'VEND01', ref: '"><script>' })).body; expect(!bad.includes('<script>alert') && bad.includes('customer-shop.html?kedai=VEND01"'), 'ref tidak sah diabaikan');
  });
  await T('Kedai digantung / diarkib / tidak wujud → 404 noindex', async () => {
    for (const k of ['VEND02', 'VEND03', 'TIADA99', '../x']) { const r = await get('shopPage', { k }); expect(r.st === 404 && /noindex/.test(r.body), k + ' ' + r.st); }
  });
  await T('sitemap.xml auto: kedai aktif sahaja; robots.txt menunjuk sitemap', async () => {
    const r = await get('sitemap'); expect(r.st === 200 && /<urlset/.test(r.body), 'xml');
    expect(r.body.includes('<loc>https://api.contoh.test/s/VEND01</loc>') && !r.body.includes('VEND02') && !r.body.includes('VEND03'), r.body);
    const t = await get('robotsTxt'); expect(/Sitemap: https:\/\/api\.contoh\.test\/sitemap\.xml/.test(t.body) && /Disallow: \/api\//.test(t.body), t.body);
  });
  await T('Pautan /r/KOD?k=: bot WhatsApp/Facebook → kad kedai (200, og:image), klik TIDAK dikira; manusia → 302 ke kedai & klik dikira', async () => {
    const before = (await val('pembimbing/PBM001/stats/clicks')) || 0;
    const r = mkRes(); await fn.refClick({ query: { c: pCode, k: 'VEND01' }, headers: { host: 'api.contoh.test', 'user-agent': 'WhatsApp/2.23.20.0 A', 'x-forwarded-for': '5.5.5.5' }, path: '/' }, r);
    expect(r.st === 200 && /og:image/.test(r.body) && r.body.includes('/r/' + pCode + '?k=VEND01'), 'bot ' + r.st);
    const fb = mkRes(); await fn.refClick({ query: { c: pCode, k: 'VEND01' }, headers: { host: 'api.contoh.test', 'user-agent': 'facebookexternalhit/1.1', 'x-forwarded-for': '5.5.5.6' }, path: '/' }, fb);
    expect(fb.st === 200, 'fb');
    expect(((await val('pembimbing/PBM001/stats/clicks')) || 0) === before, 'bot tidak dikira');
    const h = mkRes(); await fn.refClick({ query: { c: pCode, k: 'VEND01' }, headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 14)', 'x-forwarded-for': '6.6.6.6' }, path: '/' }, h);
    expect(h.st === 302 && /customer-shop\.html\?kedai=VEND01&s=1&ref=/.test(h.loc), 'manusia ' + h.st + ' ' + h.loc);
    expect(((await val('pembimbing/PBM001/stats/clicks')) || 0) === before + 1, 'manusia dikira');
  });
  await T('Telegram auto: fail-closed tanpa token (tiada panggilan rangkaian)', async () => {
    let n = 0; const m = seoMod(db, { env: {}, fetch: async () => { n++; return { ok: true }; } });
    const r = await m.tgAutoPost(); expect(r.skipped && n === 0 && !(await val('growth/telegram')), JSON.stringify(r));
  });
  await T('Telegram auto: siar kedai baharu sekali sahaja, kemudian menu baharu sahaja; kedai digantung/diarkib tidak disiar; tiada komisen', async () => {
    const sent = []; const env = { TELEGRAM_BOT_TOKEN: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ_abc', TELEGRAM_CHAT_ID: '@myriderku_rasmi', PUBLIC_API_URL: 'https://api.contoh.test' };
    const m = seoMod(db, { env, fetch: async (u, o) => { sent.push([u, JSON.parse(o.body)]); return { ok: true }; } });
    let r = await m.tgAutoPost();
    expect(r.sent === 1 && sent.length === 1, JSON.stringify(r));
    const [u, body] = sent[0];
    expect(u === 'https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage' && body.chat_id === '@myriderku_rasmi' && body.parse_mode === 'HTML', 'api');
    expect(/Kedai baharu/.test(body.text) && /Nasi Kerabu Kak Wok/.test(body.text) && body.text.includes('https://api.contoh.test/s/VEND01') && body.text.includes('&lt;Special&gt;') && !/Item Disorok|Kedai Gantung|Kedai Arkib|komisen/i.test(body.text), body.text);
    r = await m.tgAutoPost(); expect(r.sent === 0 && sent.length === 1, 'tiada ulangan ' + JSON.stringify(r));
    await db.ref('vmenu/VEND01/m4').set({ n: 'Laksam', p: 6, on: true });
    r = await m.tgAutoPost(); expect(r.sent === 1 && /Menu baharu/.test(sent[1][1].text) && /Laksam/.test(sent[1][1].text) && !/Air Kelapa/.test(sent[1][1].text), sent[1] && sent[1][1].text);
  });
  await T('Telegram auto: gagal hantar → tidak ditanda, dicuba semula larian seterusnya; maks 10 siaran/larian', async () => {
    const up = {}; for (let i = 0; i < 12; i++) { up['vshops/BULK' + String(i).padStart(4, '0')] = { name: 'Kedai ' + i, open: true }; up['vmenu/BULK' + String(i).padStart(4, '0')] = { a: { n: 'Menu ' + i, p: 5 } }; }
    await db.ref().update(up);
    const env = { TELEGRAM_BOT_TOKEN: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ_abc', TELEGRAM_CHAT_ID: '-1001234567890' };
    let ok = 0; const bad = seoMod(db, { env, fetch: async () => ({ ok: false }) });
    let r = await bad.tgAutoPost(); expect(r.sent === 0 && r.failed === 10, JSON.stringify(r));
    const good = seoMod(db, { env, fetch: async () => { ok++; return { ok: true }; } });
    r = await good.tgAutoPost(); expect(r.sent === 10 && r.pending === 2, JSON.stringify(r));
    r = await good.tgAutoPost(); expect(r.sent === 2 && r.pending === 0, JSON.stringify(r));
    r = await good.tgAutoPost(); expect(r.sent === 0, JSON.stringify(r));
  });

  results.forEach((x) => console.log(x.join(' | ')));
  console.log('JUMLAH SEO/AUTO: ' + results.filter((x) => x[0] === 'PASS').length + '/' + results.length + (results.every((x) => x[0] === 'PASS') ? ' PASS' : ' FAIL'));
  process.exit(results.every((x) => x[0] === 'PASS') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
