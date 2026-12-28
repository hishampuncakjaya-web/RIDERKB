/* Ujian pelayar Studio Promosi + butang AI terapung (statik, backend distub; tiada produksi). Jalankan: node functions/tests/studio-ui.static.js */
const { spawn } = require('child_process'); const path = require('path'); const SRV = spawn('python3', ['-m', 'http.server', '8232'], { cwd: path.join(__dirname, '../..'), stdio: 'ignore' }); process.on('exit', () => SRV.kill());
const { chromium } = require('playwright');
(async () => { await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8232/index.html', { waitUntil: 'domcontentloaded' }).catch(()=>{});
  await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="g"></div></body></html>');
  await p.evaluate(() => { window.CALLS = []; window.MYRIDERKU_V81 = {
    aiStatus: (role) => { CALLS.push(['aiStatus', role]); return Promise.resolve({ data: { active: true, remaining: 5 } }); },
    aiAsk: (role, m, h, mode) => { CALLS.push(['aiAsk', role, m, mode]); return Promise.resolve({ data: { answer: 'Kapsyen AI 🚀 ' + (m.match(/https?:\S+/) || [''])[0].replace(/\.$/, '') + ' #MYRIDERKU', remaining: 4 } }); },
    pembimbingDashboard: () => Promise.resolve({ data: { code: 'MRV1', url: 'https://riderkb.test/r/MRV1' } }) }; });
  await p.addScriptTag({ url: '/myriderku-pro.js' });
  const res = [];
  const ok = (c, m) => { res.push((c ? 'PASS ' : 'FAIL ') + m); };
  await p.evaluate(() => MRPro.fab('customer', { bottom: 210 }));
  await p.waitForSelector('.mrp-fab', { timeout: 6000 }).then(() => ok(true, 'FAB muncul bila AI aktif')).catch(() => ok(false, 'FAB muncul'));
  const bx = await p.locator('.mrp-fab').boundingBox(); ok(bx && bx.x >= 300 && 390 - bx.x >= 34 && bx.y > 400 && bx.y + bx.height <= 800, 'FAB di kanan bawah (mengintip di tepi, sekurang-kurangnya 34px kelihatan) ' + JSON.stringify(bx));
  await p.locator('.mrp-fab').click(); await p.waitForSelector('.mrp-chips [data-st]', { timeout: 5000 }).then(() => ok(true, 'Klik FAB buka MYRIDERKU AI + cip Studio')).catch(() => ok(false, 'AI sheet'));
  await p.locator('.mrp-chips [data-st]').click();
  await p.waitForSelector('#stGo'); ok(true, 'Studio Promosi dibuka dari AI');
  await p.locator('#stPl [data-p="Facebook"]').click(); await p.locator('#stGo').click();
  await p.waitForFunction(() => document.querySelector('#stO').value.length > 5); if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT }); await p.evaluate(() => document.querySelector('.mrp-bd').scrollTop = 520); await p.screenshot({ path: process.env.SHOT.replace('.png', '2.png') }); await p.evaluate(() => document.querySelector('.mrp-bd').scrollTop = 0); }
  const v = await p.inputValue('#stO'); const call = await p.evaluate(() => CALLS.find(c => c[0] === 'aiAsk'));
  ok(call && call[3] === 'promo' && /Platform: Facebook/.test(call[2]) && /https:\/\/riderkb\.test\/r\/MRV1/.test(call[2]), 'aiAsk mode promo dengan pautan rujukan pengguna');
  ok(/MRV1/.test(v), 'Kapsyen dipaparkan & boleh diubah');
  await p.locator('#stPo').click(); await p.waitForSelector('#stImg img', { timeout: 8000 }).then(() => ok(true, 'Poster ber-QR dijana')).catch(() => ok(false, 'poster'));
  ok(await p.evaluate(() => typeof window.qrcode === 'function'), 'qrcode.js dimuat automatik (halaman tanpa qrcode.js)');
  // Video Promosi 9:16: Hook→Masalah→Penyelesaian→CTA, muzik asli, gaya rawak
  await p.locator('#stVd').click(); await p.waitForSelector('#stImg video', { timeout: 40000 }).then(() => ok(true, 'Video promosi dijana')).catch(async () => ok(false, 'video: ' + await p.textContent('#stM2')));
  const vi = await p.evaluate(async () => { const v = document.querySelector('#stImg video'); if (!v) return null; await new Promise(r => { if (v.readyState >= 1) r(); else v.onloadedmetadata = r; setTimeout(r, 4000); }); return { w: v.videoWidth, h: v.videoHeight, m: document.querySelector('#stM2').textContent, s: document.querySelector('#stVs').value }; });
  ok(vi && vi.w === 720 && vi.h === 1280 && /KB/.test(vi.m), 'Video 720x1280 (9:16) ' + JSON.stringify(vi && vi.m));
  ok(vi && /HOOK: .+\nMASALAH: .+\nPENYELESAIAN: .+\nCTA: .+/.test(vi.s) && /muzik (ceria|santai|bertenaga|tradisional)/.test(vi.m), 'Skrip 4 babak + muzik asli ' + JSON.stringify(vi && vi.s));
  ok(await p.evaluate(() => CALLS.some(c => c[0] === 'aiAsk' && c[3] === 'video')), 'AI dipanggil dalam mod video');
  const n0 = await p.evaluate(() => CALLS.length); await p.evaluate(() => { document.querySelector('#stVs').value = 'HOOK: Ujian hook\nMASALAH: Ujian masalah\nPENYELESAIAN: Ujian penyelesaian\nCTA: Ujian CTA'; });
  await p.locator('#stMu [data-mu="tiada"]').click(); await p.locator('#stVr').click(); await p.waitForFunction(() => /tanpa muzik/.test(document.querySelector('#stM2').textContent), null, { timeout: 40000 });
  ok(await p.evaluate((n) => !CALLS.slice(n).some(c => c[0] === 'aiAsk') && /Ujian hook/.test(document.querySelector('#stVs').value), n0), '🎲 Gaya lain guna skrip sedia ada tanpa kuota AI; pilihan Tiada muzik');
  // vendor refShop
  await p.evaluate(() => { document.querySelectorAll('.mrp-ov').forEach(e => e.remove()); CALLS.length = 0; MRPro.studio({ role: 'vendor', url: 'https://x.test/customer-shop.html?kedai=V1', refShop: true }); });
  await p.locator('#stGo').click(); await p.waitForFunction(() => CALLS.some(c => c[0] === 'aiAsk'));
  const c2 = await p.evaluate(() => CALLS.find(c => c[0] === 'aiAsk')); ok((/kedai=V1&ref=MRV1/.test(c2[2]) || /\/r\/MRV1\?k=V1/.test(c2[2])) && c2[1] === 'vendor', 'Vendor: pautan kedai + kod rujukan');
  // AI gagal → templat
  await p.evaluate(() => { document.querySelectorAll('.mrp-ov').forEach(e => e.remove()); MYRIDERKU_V81.aiAsk = () => Promise.reject(new Error('MYRIDERKU AI belum diaktifkan.')); MRPro.studio({ role: 'rider' }); });
  await p.locator('#stGo').click(); await p.waitForFunction(() => document.querySelector('#stO').value.length > 5);
  ok(/riderkb\.test\/r\/MRV1/.test(await p.inputValue('#stO')) && /belum diaktifkan/.test(await p.textContent('#stM')), 'AI tidak aktif → templat asas + mesej jelas');
  // FAB hidden when inactive
  const p2 = await b.newPage(); await p2.goto('http://127.0.0.1:8232/index.html', { waitUntil: 'domcontentloaded' }).catch(()=>{}); await p2.setContent('<html><body></body></html>');
  await p2.evaluate(() => { window.MYRIDERKU_V81 = { aiStatus: () => Promise.resolve({ data: { active: false } }) }; }); await p2.addScriptTag({ url: '/myriderku-pro.js' });
  await p2.evaluate(() => { sessionStorage.clear(); MRPro.fab('rider'); }); await p2.waitForTimeout(3000);
  ok(await p2.locator('.mrp-fab').count() === 0, 'FAB TIDAK muncul bila AI dimatikan (tiada butang hiasan)');
  ok(errs.length === 0, 'Tiada ralat JS ' + errs.join(';'));
  console.log(res.join('\n')); console.log('JUMLAH STUDIO UI: ' + res.filter(x => x.startsWith('PASS')).length + '/' + res.length); await b.close(); SRV.kill(); process.exit(res.every(x => x.startsWith('PASS')) ? 0 : 1);
})();
