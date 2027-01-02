/* Menu Prestasi ≠ menu AI: node functions/tests/admin-prestasi.static.js [gambar] (data olok-olok, pelayar sebenar) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), R = path.join(__dirname, '../..');
(async () => { const b = await chromium.launch(); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
  const buka = async (h, kosong) => { const p = await b.newPage({ viewport: { width: 360, height: 900 } }); p.on('pageerror', (e) => ok('ralat: ' + e.message, false));
    await p.route((u) => /^http/.test(u.href), (r) => r.abort());
    await p.route(/firebase-config\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: `window.RKB_CFG={firebase:{},admins:['a@contoh.my'],adminEmails:['a@contoh.my'],adminEmail:'a@contoh.my'};window.firebase={initializeApp(){},app(){return{auth(){return{onAuthStateChanged(f){setTimeout(()=>f({emailVerified:true,email:'a@contoh.my'}),20)}}}}}};` }));
    await p.route(/v81-callables\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: `window.C=[];var J=(n,d)=>function(){C.push([n].concat([].slice.call(arguments)));return Promise.resolve({data:d})};window.MYRIDERKU_V81={adminAiConfig:J('ai',{config:{roles:{},provider:'gemini'},state:{active:true,reason:'ok'},keyConfigured:true,effective:{}}),adminAiUsage:J('guna',{usage:{},log:[]}),adminPerfConfig:J('cfg',{cfg:{wSelesai:10,wBintang:2,perCustomerPerDay:3,minRank:3},at:1,riders:1,vendors:1}),perfBoard:J('board',{at:Date.now(),minRank:3,rows:${kosong ? '[]' : "[{rank:1,n:'Ujian <b>A',points:52,done:5,rating:4.8,tier:'Perak'}]"}})};` }));
    await p.goto('file://' + R + '/admin-ai.html' + h); await p.waitForTimeout(700); return p; };
  const n = (p) => p.evaluate(() => [...document.querySelectorAll('[data-l]')].filter((x) => x.offsetParent).map((x) => x.dataset.l).join());
  const [a, p, k] = await Promise.all([buka(''), buka('#prestasi'), buka('#prestasi', 1)]);
  ok('Menu AI: AI sahaja', await n(a) === 'ai,ai,ai'); ok('Menu Prestasi: prestasi sahaja', await n(p) === 'prestasi,prestasi');
  ok('Senarai sebenar, HURUF BESAR dan selamat', /UJIAN <B>A/.test(await p.innerText('#pList')) && /5 pesanan selesai/.test(await p.innerText('#pList')));
  ok('Tiada panggilan AI di Prestasi', !(await p.evaluate(() => C.some((x) => x[0] === 'ai'))));
  await p.click('[data-pr=vendor]'); await p.click('[data-pt=month]'); ok('Butang Vendor + Bulan', await p.evaluate(() => { const x = C[C.length - 1]; return x[1] === 'vendor' && x[2] === 'month'; }));
  ok('Kosong diterangkan', /Belum ada Rider/.test(await k.innerText('#pList'))); ok('Tiada limpahan', await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  ok('Menu Admin betul', /'Prestasi Rider & Vendor','admin-ai\.html#prestasi'/.test(fs.readFileSync(R + '/admin-pro.html', 'utf8')));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); await b.close(); process.exit(bad ? 1 : 0); })();
