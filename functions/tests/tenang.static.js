/* 💚 Hijau Zamrud (.github/deploy/tenang.mjs): jalankan `node tests/tenang.static.js`. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'); let G = 0; const ok = (n, c) => { if (!c) G++; console.log(c ? 'ok' : 'GAGAL', n); };
import('file://' + path.join(R, '.github/deploy/tenang.mjs')).then(({ warna, tukar, VERSI }) => {
  const baca = (f) => fs.readFileSync(path.join(R, f), 'utf8'), c = warna(baca('customer.html'), 'customer.html');
  ok('merah jenama jadi hijau zamrud', warna('#D3122A') === '#0B6D46' && !/#D3122A/i.test(c));
  ok('ralat & SOS kekal merah', warna('.err{color:#D3122A}') === '.err{color:#D3122A}' && warna('#B42318') === '#B42318');
  ok('warna lain tidak disentuh', ['#E9B949', '#10B981', '#14213D', '#FFFFFF', '#F97316'].every((x) => warna(x) === x));
  ok('pin hantar berbeza daripada pin ambil', /mkIcon\(which==='pick'\?'#10b981':'#C9683A'\)/.test(c) && /\.rc-ic\.d\{[^}]*#C9683A/.test(c));
  ok('kad kongsi kekal identiti rasmi', /#D3122A/i.test(warna(baca('mrk-kad.js'), 'mrk-kad.js')));
  ok('cache telefon dikemas', c.includes('theme.css?v=mg-mg2-' + VERSI));
  const L = (a) => a.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  ok('tulisan putih jelas atas butang (≥4.5)', 1.05 / (L(tukar(211, 18, 42)) + .05) >= 4.5);
  let rosak = 0; for (const f of fs.readdirSync(R).filter((x) => x.endsWith('.js'))) { try { new (require('vm').Script)(warna(baca(f), f)); } catch (e) { rosak++; console.log(f, e.message); } } ok('semua skrip masih sah', !rosak);
  ok('gaya zamrud disuntik sekali, paling akhir', c.split('mrk-zamrud.css').length === 2 && c.indexOf('mrk-zamrud.css') > c.indexOf('mrk-fon.css') && !warna(baca('admin.html'), 'admin.html').includes('mrk-zamrud.css'));
const B = baca('.github/deploy/build-hosting.mjs'), r = warna(baca('rider.html'), 'rider.html'), o = warna(baca('rider-os.css'), 'rider-os.css'), oj = warna(baca('rider-os.js'), 'rider-os.js');
  ok('hanya app yang diluluskan (Pelanggan, Rider, Vendor)', /const ZAMRUD = \['c', 'r', 'v'\]/.test(B));
  ok('Rider: tema disuntik, SOS kekal merah', r.includes('mrk-zamrud.css') && warna(baca('mrk-rider-nav.js'), 'mrk-rider-nav.js').includes('background:#D92D20'));
  ok('Rider OS: tiada merah lama, tulisan emas jelas', !/#(D3122A|4A0B13)|211,18,42/i.test(o + oj) && /#rosTabs button\.on\{color:#E7C069\}/.test(o));
  ok('Rider OS: titik Ambil dan Hantar berbeza', /#40D97A"><\/i><div><b>AMBIL/.test(oj) && /#E58A5F"><\/i><div><b>HANTAR/.test(oj));
  const v = warna(baca('vendor.html'), 'vendor.html'), v2 = warna(baca('vendor-2026.css'), 'vendor-2026.css');
  ok('Vendor: tema disuntik, merah lama tiada', v.includes('mrk-zamrud.css') && !/#(D3122A|4A0B13)/i.test(v + v2));
  const km = baca('komuniti.html'), af = baca('pembimbing.html');
  ok('Komuniti: tema disuntik, contoh neutral semua agama', warna(km, 'komuniti.html').includes('mrk-zamrud.css') && !/surau|masjid/i.test(km));
  ok('Affiliate: tiada janji pendapatan pada kad ajakan, laci dan butang wujud', warna(af, 'pembimbing.html').includes('mrk-zamrud.css') && !/sumber pendapatan|Kenapa bukan anda|terima berkali-kali|Jana pendapatan/.test(af) && af.includes('id="vGo"') && af.includes('class="vd"'));
  process.exit(G ? 1 : 0);
});
