/* MYRIDERKU — 🔎 Status Google (Admin sahaja, percuma; guna Search Console API rasmi).
   adminGoogle {op:'status', refresh?} → status setiap halaman dalam sitemap (sudah / belum dalam Google), prestasi 28 hari, perkataan carian, negara.
   adminGoogle {op:'peta'}             → hantar semula sitemap (cara rasmi). Google tiada API "Request indexing" untuk halaman biasa, jadi ia tidak didakwa di sini.
   Sitemap dihantar semula sendiri jika jumlah halaman kita berbeza daripada yang Google simpan.
   Kelayakan: service account sedia ada (tiada kunci baharu). Tiada wang, data pelanggan atau rahsia dipulangkan. Cache 6 jam di googleStatus/cache. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const HOST = 'myriderku.com', SITE = 'sc-domain:' + HOST, MAP = 'https://' + HOST + '/sitemap.xml';
const TTL = 6 * 3600e3, MIN_REFRESH = 10 * 60e3, DAY = 864e5, MAX_URL = 40;
const W = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(SITE);
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');

function readSa(env) {
  try { const raw = String(env.FIREBASE_SERVICE_ACCOUNT_B64 || '').trim(); if (!raw) return null; const sa = JSON.parse(raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')); return sa.private_key && sa.client_email ? sa : null; } catch (_) { return null; }
}

module.exports = (db, isAdmin, deps) => {
  deps = deps || {};
  const nowFn = deps.now || Date.now, http = deps.fetch || fetch, saOf = deps.sa || (() => readSa(process.env));
  let tok = null;
  const get = (url, opt) => http(url, { ...(opt || {}), signal: AbortSignal.timeout(20000) });

  async function token(sa) {
    const now = nowFn(); if (tok && tok.mail === sa.client_email && tok.exp > now + 60e3) return tok.t;
    const iat = Math.floor(now / 1000), head = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 });
    const jwt = head + '.' + crypto.createSign('RSA-SHA256').update(head).sign(sa.private_key, 'base64url');
    const r = await get('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString() });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw Object.assign(new Error('token'), { need: 'kunci' });
    tok = { t: j.access_token, exp: now + 3500e3, mail: sa.client_email }; return tok.t;
  }
  async function api(sa, method, url, body) {
    const r = await get(url, { method, headers: { authorization: 'Bearer ' + await token(sa), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text(); let j = {}; try { j = text ? JSON.parse(text) : {}; } catch (_) { /* bukan JSON */ }
    if (r.ok) return j;
    const off = /SERVICE_DISABLED|accessNotConfigured|has not been used in project/i.test(text);
    throw Object.assign(new Error('google ' + r.status), { status: r.status, need: off ? 'api' : (r.status === 403 || r.status === 404 ? 'akses' : null) });
  }
  const setup = (sa, need) => ({ ok: true, need, email: sa ? sa.client_email : null, project: sa ? sa.project_id : null });
  const safe = (sa, e) => { if (e && e.need) return setup(sa, e.need); console.error('google', e && e.message); throw new HttpsError('unavailable', 'Google belum menjawab. Cuba sekali lagi sebentar nanti.'); };

  async function ourUrls() {
    const r = await get(MAP); if (!r.ok) throw new Error('sitemap ' + r.status);
    return [...new Set([...(await r.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')).filter((u) => u.startsWith('https://' + HOST + '/')))].slice(0, MAX_URL);
  }
  async function compute(sa) {
    const now = nowFn(), d = (t) => new Date(t).toISOString().slice(0, 10), q = (dimensions, rowLimit) => api(sa, 'POST', W + '/searchAnalytics/query', { startDate: d(now - 28 * DAY), endDate: d(now), dimensions, rowLimit, dataState: 'all' });
    const map = await api(sa, 'GET', W + '/sitemaps').then((x) => (x.sitemap || []).find((s) => s.path === MAP) || null);   // dahulu: kesan API/akses belum sedia dengan satu panggilan
    const [urls, tot, kata, negara] = await Promise.all([ourUrls(), q([], 1), q(['query'], 10), q(['country'], 8)]);
    const pages = new Array(urls.length); let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < urls.length) { const n = i++; try {
      const x = ((await api(sa, 'POST', 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: urls[n], siteUrl: SITE })).inspectionResult || {}).indexStatusResult || {};
      pages[n] = { u: urls[n], s: x.verdict === 'PASS' ? 'ada' : (x.lastCrawlTime ? 'dilawat' : 'tunggu'), at: Date.parse(x.lastCrawlTime) || 0 };
    } catch (e) { pages[n] = { u: urls[n], s: 'gagal', at: 0 }; } } }));
    let auto = false; const sent = map ? (map.contents || []).reduce((a, c) => a + (+c.submitted || 0), 0) : 0, last = map ? Date.parse(map.lastSubmitted) || 0 : 0;
    if (sent !== urls.length && now - last > TTL) { try { await api(sa, 'PUT', W + '/sitemaps/' + encodeURIComponent(MAP)); auto = true; } catch (_) { /* status tetap dipaparkan */ } }
    const t = (tot.rows || [])[0] || {}, row = (r) => ({ k: String(r.keys[0]).slice(0, 80), n: r.impressions || 0, c: r.clicks || 0, p: Math.round((r.position || 0) * 10) / 10 });
    return { at: now, pages, total: { n: t.impressions || 0, c: t.clicks || 0, p: Math.round((t.position || 0) * 10) / 10 }, kata: (kata.rows || []).map(row), negara: (negara.rows || []).map(row), peta: { at: auto ? now : last, n: auto ? urls.length : sent, err: map ? +map.errors || 0 : 0, auto } };
  }

  return { adminGoogle: async (req) => {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = req.data || {}, sa = saOf(), now = nowFn(), ref = db.ref('googleStatus/cache');
    if (!['status', 'peta'].includes(d.op)) throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
    if (!sa) return setup(null, 'kunci');
    if (d.op === 'peta') { try { await api(sa, 'PUT', W + '/sitemaps/' + encodeURIComponent(MAP)); return { ok: true, at: now }; } catch (e) { return safe(sa, e); } }
    const c = (await ref.once('value')).val(), age = c ? now - c.at : Infinity;
    if (age < (d.refresh === true ? MIN_REFRESH : TTL)) return { ok: true, ...c, cached: true };
    try { const r = await compute(sa); await ref.set(r); return { ok: true, ...r }; } catch (e) { return safe(sa, e); }
  } };
};
