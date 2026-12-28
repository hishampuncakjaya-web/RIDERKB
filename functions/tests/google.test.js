/* Status Google (google.js): Google & pangkalan data TIRUAN — membuktikan logik sahaja, bukan sambungan LIVE. node functions/tests/google.test.js */
const crypto = require('crypto'); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), sa = { client_email: 'sistem@demo.test', project_id: 'demo', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
let now = Date.UTC(2026, 11, 28), store = null, calls = [], mode = 'ok', submitted = 3; const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
const db = { ref: () => ({ once: async () => ({ val: () => store }), set: async (v) => { store = JSON.parse(JSON.stringify(v)); } }) };
const http = async (u, o) => { calls.push([o.method || 'GET', u]);
  if (u.includes('oauth2')) { const [h, p, s] = new URLSearchParams(o.body).get('assertion').split('.'); const sah = crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), publicKey, Buffer.from(s, 'base64url')), c = JSON.parse(Buffer.from(p, 'base64url')); return sah && /auth\/webmasters$/.test(c.scope) ? J({ access_token: 'T' }) : J({}, 400); }
  if (u === 'https://myriderku.com/sitemap.xml') return new Response('<loc>https://myriderku.com/</loc><loc>https://myriderku.com/runner.html</loc><loc>https://myriderku.com/a.html</loc><loc>https://jahat.test/x</loc>');
  if (mode === 'api') return J({ error: { status: 'PERMISSION_DENIED', details: [{ reason: 'SERVICE_DISABLED' }] } }, 403);
  if (mode === 'akses') return J({ error: { message: 'User does not have sufficient permission for site' } }, 403);
  if (mode === 'rosak') return J({}, 500);
  if (o.method === 'PUT') return new Response('', { status: 200 });
  if (u.endsWith('/sitemaps')) return J({ sitemap: [{ path: 'https://myriderku.com/sitemap.xml', lastSubmitted: new Date(now - 864e5).toISOString(), errors: '0', contents: [{ submitted: String(submitted) }] }] });
  if (u.includes('searchAnalytics')) { const d = JSON.parse(o.body).dimensions; return J({ rows: [{ keys: d.length ? [d[0] === 'query' ? 'runner kota bharu' : 'mys'] : undefined, impressions: 11, clicks: 2, position: 1.04 }] }); }
  if (u.includes(':inspect')) { const x = JSON.parse(o.body).inspectionUrl; return J({ inspectionResult: { indexStatusResult: x.endsWith('.com/') ? { verdict: 'PASS', lastCrawlTime: '2026-12-28T06:26:47Z' } : x.includes('runner') ? { verdict: 'NEUTRAL', lastCrawlTime: '2026-12-28T06:26:47Z' } : { verdict: 'NEUTRAL' } } }); }
  return J({}, 404); };
const mk = (S) => require('../google')(db, (r) => r.a === 1, { now: () => now, fetch: http, sa: () => S }).adminGoogle, g = mk(sa), run = (op, d) => g({ a: 1, data: { op, ...d } });
(async () => {
  let e = null; try { await g({ data: { op: 'status' } }); } catch (x) { e = x; } ok('Bukan Admin ditolak, tiada panggilan ke Google', e && e.code === 'permission-denied' && !calls.length);
  ok('Tiada kunci: jelas, tidak ranap', (await mk(null)({ a: 1, data: { op: 'status' } })).need === 'kunci');
  mode = 'api'; let r = await run('status'); ok('API belum dihidupkan dikenal pasti', r.need === 'api' && r.email === sa.client_email && !JSON.stringify(r).includes('PRIVATE'));
  mode = 'akses'; ok('Kebenaran belum diberi dikenal pasti', (await run('status')).need === 'akses' && store === null);
  mode = 'rosak'; e = null; try { await run('status'); } catch (x) { e = x; } ok('Google gagal: mesej mesra', e && e.code === 'unavailable');
  mode = 'ok'; r = await run('status'); ok('Status tiga halaman betul, domain asing diabaikan', r.pages.map((p) => p.s).join() === 'ada,dilawat,tunggu');
  ok('Prestasi, perkataan dan negara', r.total.n === 11 && r.total.c === 2 && r.kata[0].k === 'runner kota bharu' && r.negara[0].k === 'mys');
  ok('Sitemap sepadan: tidak dihantar semula', !r.peta.auto && !calls.some((c) => c[0] === 'PUT'));
  const n = calls.length; ok('Cache: tiada panggilan berulang', (await run('status', { refresh: true })).cached && calls.length === n);
  now += 7 * 3600e3; submitted = 2; r = await run('status'); ok('Halaman baharu: sitemap dihantar semula sendiri', r.peta.auto && calls.filter((c) => c[0] === 'PUT').length === 1);
  ok('Butang hantar peta laman', (await run('peta')).ok && calls.filter((c) => c[0] === 'PUT').length === 2);
  process.exit(bad ? 1 : 0);
})();
