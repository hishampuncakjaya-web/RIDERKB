/* Ujian asap pada URL (saluran pratonton atau LIVE). Argumen: <baseUrl> [--functions] [--browser] [--shots <dir>]
   Gagal keras: halaman bukan 200, aset/navigasi tempatan rosak, jambatan bukan V93, fungsi tiada (jika --functions). */
import fs from 'node:fs'; import { createRequire } from 'node:module';
import { PAGES, FUNCTIONS, get, probeFunction } from './common.mjs';
const base = process.argv[2].replace(/\/$/, ''), A = process.argv.slice(3), fail = [], info = [], rows = [];
const MARK = { 'customer.html': 'myriderku-pro.js', 'rider.html': 'myriderku-pro.js', 'vendor.html': 'myriderku-pro.js', 'admin-ai.html': 'adminAiConfig', 'admin-ciri.html': 'adminFeatureFlags', 'komuniti.html': 'Komuniti MYRIDERKU', 'admin-komuniti.html': 'adminSocial', 'admin.html': 'admin-kewangan.html', 'pembimbing.html': 'Program Pembimbing', 'admin-kewangan.html': 'Kewangan', 'pengeluaran.html': 'Pengeluaran Wallet', 'bayaran.html': 'paymentStatus', 'bank.html': 'bankSave', 'customer-track.html': 'k1-pay.js' };
const assets = new Map();
for (const p of PAGES) {
  const r = await get(base + '/' + p); const html = r.buf.toString();
  const ok = r.status === 200 && (!MARK[p] || html.includes(MARK[p]));
  rows.push(`| ${p} | ${r.status} | ${ok ? 'OK' : 'GAGAL'} |`); if (!ok) fail.push(`${p}: HTTP ${r.status}${MARK[p] && !html.includes(MARK[p]) ? ' (penanda V93 tiada)' : ''}`);
  for (const m of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"'#]+)["']/g)) {
    const u = m[1].trim(); if (/^(https?:|\/\/|mailto:|tel:|javascript:|data:|whatsapp:|intent:|\$\{|sms:)/i.test(u) || u.includes('${')) continue;
    const abs = new URL(u, base + '/' + p).href.split('#')[0]; if (abs.startsWith(base)) assets.set(abs.split('?')[0], p);
  }
}
let broken = 0;
for (const [u, from] of assets) { const r = await get(u, { method: 'GET' }); if (r.status !== 200) { broken++; fail.push(`Pautan/aset rosak ${u.replace(base, '')} (dari ${from}) → HTTP ${r.status}`); } }
const br = await get(base + '/v81-callables.js?v=99'); if (!br.buf.toString().includes('__v93')) fail.push('v81-callables.js bukan V93');
let fnRows = [];
if (A.includes('--functions')) { for (const n of FUNCTIONS) { const x = await probeFunction(n); fnRows.push(`| ${n} | ${x.status} | ${x.exists ? 'YA' : 'TIDAK'} | ${String(x.detail).replace(/\|/g, '/')} |`); if (!x.exists) fail.push('Fungsi tiada: ' + n); } }
if (A.includes('--browser')) {
  const req = createRequire(process.env.PW_DIR ? process.env.PW_DIR + '/' : import.meta.url); const { chromium } = req('playwright');
  const shots = A.includes('--shots') ? A[A.indexOf('--shots') + 1] : null; if (shots) fs.mkdirSync(shots, { recursive: true });
  const b = await chromium.launch();
  for (const p of PAGES) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const pg = await c.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('response', (r) => { if (r.url().startsWith(base) && r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url().replace(base, '')); });
    try { await pg.goto(base + '/' + p, { waitUntil: 'load', timeout: 45000 }); await pg.waitForTimeout(4000); if (shots) await pg.screenshot({ path: `${shots}/${p.replace('.html', '')}.png` }); }
    catch (e) { errs.push('muat: ' + e.message.split('\n')[0]); }
    info.push(`- ${p}: ${errs.length ? 'amaran: ' + errs.slice(0, 3).join(' ; ').slice(0, 300) : 'dimuat tanpa ralat JS'}`); await c.close();
  }
  await b.close();
}
console.log([`### Ujian asap: ${base}`, '', '| Halaman | HTTP | Keputusan |', '|---|---|---|', ...rows, '', `Aset & pautan navigasi tempatan disemak: ${assets.size}, rosak: ${broken}`, '',
  ...(fnRows.length ? ['| Fungsi | HTTP | Wujud | Jawapan (tanpa log masuk) |', '|---|---|---|---|', ...fnRows, ''] : []), ...(info.length ? ['Pelayar (Chromium):', ...info, ''] : []),
  fail.length ? '**GAGAL:**\n' + fail.map((f) => '- ' + f).join('\n') : '**LULUS**', ''].join('\n'));
process.exit(fail.length ? 1 : 0);
