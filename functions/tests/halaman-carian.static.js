/* Halaman carian (SEO): lengkap, unik, jujur. node functions/tests/halaman-carian.static.js */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const F = ['runner', 'hantar-makanan', 'kerja-rider', 'jual-online', 'delivery-malaysia'].map((x) => x + '.html'); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
const map = rd('sitemap.xml'), idx = rd('index.html'), T = new Set(), Ds = new Set();
for (const f of F) { const s = rd(f), t = s.match(/<title>(.*?)<\/title>/)[1], d = s.match(/name="description" content="(.*?)"/)[1], tx = s.replace(/<style>.*?<\/style>/gs, ' ').replace(/<script.*?<\/script>/gs, ' ').replace(/<[^>]+>/g, ' ');
  T.add(t); Ds.add(d); const g = JSON.parse(s.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'], faq = g.find((x) => x['@type'] === 'FAQPage').mainEntity;
  ok(f + ': tajuk, penerangan, satu H1, canonical', t.replace(/&amp;/g, '&').length <= 65 && d.length <= 170 && (s.match(/<h1/g) || []).length === 1 && s.includes('rel="canonical" href="https://myriderku.com/' + f));
  ok(f + ': soalan berstruktur sama dengan yang dipaparkan', faq.every((q) => tx.includes(q.name.replace(/&/g, '&amp;'))));
  ok(f + ': dalam sitemap dan dipaut dari laman utama', map.includes('/' + f) && idx.includes('href="' + f));
  ok(f + ': tiada harga, komisen atau dakwaan palsu', !/RM ?\d|komisen|commission|markup|nombor satu|terbaik di|no\.? ?1|dijamin|guaranteed/i.test(tx));
  ok(f + ': pautan dalaman wujud', [...s.matchAll(/href="([a-z-]+\.html)/g)].every((m) => fs.existsSync(path.join(R, m[1])))); }
ok('Versi Inggeris: hreflang dua hala ke halaman yang boleh diindeks', idx.includes('hreflang="en" href="https://myriderku.com/delivery-malaysia.html"') && rd('delivery-malaysia.html').includes('hreflang="ms" href="https://myriderku.com/"') && !map.includes('?lang='));
ok('Tajuk dan penerangan unik', T.size === F.length && Ds.size === F.length);
process.exit(bad ? 1 : 0);
