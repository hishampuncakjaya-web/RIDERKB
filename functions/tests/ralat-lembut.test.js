/* Mesej ralat enam langkah (mrk-lembut.js): pengelasan daripada mesej SEBENAR backend & app. */
const test = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..');
function muat(p, en) {
  const d = { addEventListener() {}, body: null }, w = { alert() {}, addEventListener() {} }, ls = { getItem: k => (k === 'mrk_lang' && en ? 'en' : null) };
  new Function('window', 'document', 'location', 'localStorage', 'sessionStorage', 'navigator', fs.readFileSync(R + '/mrk-lembut.js', 'utf8'))(w, d, { pathname: p }, ls, { getItem: () => null, setItem() {} }, { userAgent: '' });
  w.MRKLembut.w = w; return w.MRKLembut;
}
const M = muat('/customer-shop.html'), ADM = muat('/admin.html');
const fail = fs.readdirSync(R + '/functions').filter(f => f.endsWith('.js')).map(f => fs.readFileSync(R + '/functions/' + f, 'utf8')).join('\n');
const RAL = [...new Set([...fail.matchAll(/HttpsError\((['"])[a-z-]+\1, *(['"`])((?:(?!\2)[^\\\n$]){4,220})\2\)/g)].map(m => m[3]))];
test('kebanyakan mesej ralat backend dikenali dan faktanya kekal', () => {
  A.ok(RAL.length > 400, String(RAL.length));
  A.deepEqual(RAL.filter(x => M.jaya(x)), []);
  const luar = RAL.filter(x => !M.jenis(x)); console.log('mesej', RAL.length, 'tidak dikelaskan', luar.length); if (process.env.LUAR) console.log(luar.join('\n'));
  for (const x of luar) { M.w.MRKRalatAPI = x; A.ok(M.jenis(x) === 'aturan' || /[🤍🙏✅✓]|999|SOS/u.test(x) || x.length < 4 || /berjaya/.test(x), x); }
  M.w.MRKRalatAPI = '';
  for (const x of RAL) { const o = M.kisah(x); if (!o) { A.equal(M.lembut(x), x); continue; } const t = M.lembut(x), f = x.replace(/^🚦 /, '').replace(/[.\s]+$/, ''); A.ok(t.includes(f) || /^(Tidak dapat|Ralat|internal|Gagal)/i.test(x), x + ' → ' + t); }
});
test('kejayaan, status dan mesej biasa tidak disentuh', () => {
  for (const x of ['Tetapan disimpan ✅', 'Log masuk berjaya ✓', 'Akaun berjaya didaftarkan ✓', 'Log masuk berjaya. Teruskan transaksi anda.', '🔔 Baharu: 1 bayaran belum disahkan', '❌ Pesanan #A1 dibatalkan', 'Pesanan dibatalkan.', 'Tiada perubahan.', 'Tekan lokasi di peta', 'Tekan Back sekali lagi untuk keluar', 'Kedai ditutup 🔴', 'Tawaran ditolak. Order dihantar kepada rider lain.', 'Terima kasih. Laporan dihantar.', '💬 Ali: internet rumah saya gagal', 'Dibuang dari kegemaran', 'Jika e-mel ini berdaftar, pautan tetapan semula kata laluan telah dihantar. Semak peti masuk dan folder spam.', 'Mendaftar…', 'Permintaan dihantar kepada pembekal.', 'Resit diterima sistem. Pasukan Pengesahan akan menyemak penyata bank.']) A.equal(M.jenis(x), '', x);
  for (const x of ['Vendor digantung', 'Rider digantung', 'Akaun disekat', '🆘 SOS rider! Semak panel Laporan', '⚠️ Laporan baru. Semak panel Laporan']) A.equal(ADM.jenis(x), '', x);
  A.equal(M.jenis('SOS gagal dihantar. Hubungi admin terus.'), '');
});
test('jenis tepat untuk ralat utama', () => {
  const K = { net: ['Failed to fetch', 'Sambungan ke pelayan MYRIDERKU gagal. Semak internet dan cuba lagi.', 'Tiada sambungan internet. Semak talian dan cuba lagi.'], had: ['Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.', 'Had carian hari ini telah dicapai. Cuba lagi esok.'], sibuk: ['🚦 Kedai sedang sibuk menyediakan pesanan. Sila cuba lagi dalam beberapa minit.'], kata: ['E-mel atau kata laluan salah.'], emel: ['E-mel ini sudah didaftarkan. Sila log masuk.', 'Format e-mel tidak sah.'], sesi: ['Sila log masuk.', 'Log masuk dahulu.', 'Gagal: unauthenticated'], sekat: ['Akaun Customer disekat oleh Pasukan MYRIDERKU.'], lulus: ['Akaun kedai belum diluluskan.'], baki: ['Baki wallet tidak mencukupi.'], gambar: ['Gambar tidak dapat diproses.'], lokasi: ['Lokasi tidak dibenarkan.', 'Peranti tak sokong GPS', 'Kebenaran lokasi belum diberikan'], bayar: ['Sambungan pembayaran tidak tersedia.', 'Bil tidak dapat dicipta.'], stok: ['Stok berubah, sila semak semula pesanan.', 'Stok tak cukup: Nasi'], sudah: ['Order dah diambil rider lain', 'Pesanan ini telah dibayar.'], tutup: ['Ciri ini belum diaktifkan.'], izin: ['Pesanan ini bukan milik anda.', 'Ralat baca order: permission-denied'], tiada: ['Pesanan tidak ditemui.'], isi: ['Pilih bilangan bintang.', 'Tulis sesuatu dahulu.', 'Operasi tidak sah.'], aturan: [], maaf: ['internal', 'Ralat', 'Gagal: TypeError x is undefined'] };
  for (const k in K) for (const x of K[k]) A.equal(M.jenis(x), k, x);
  A.deepEqual(Object.keys(M.RALAT).filter(k => !K[k]), []); A.deepEqual(Object.keys(M.RALAT_EN).sort(), Object.keys(M.RALAT).sort());
});
test('enam langkah lengkap, fakta asal kekal, kod teknikal disorok, ayat bertukar', () => {
  for (const k in M.RALAT) { const o = M.kisah('internal', k); for (const f of ['h', 'p', 'a', 'r', 's']) A.ok(o[f] && !/undefined/.test(o[f]), k + f); A.ok(/^(ok|masuk|wa)$/.test(o.b[1])); A.ok(o.p !== 'internal.'); }
  A.ok(M.lembut('Had carian hari ini telah dicapai. Cuba lagi esok.').includes('Cuba lagi esok.'));
  A.ok(!/TypeError|undefined/.test(M.lembut('Gagal: TypeError x is undefined')));
  let l = ''; for (let i = 0; i < 20; i++) { const h = M.kisah('internal').h; A.notEqual(h, l); l = h; }
  A.ok(!/komisen|markup|\d+ ?%|RM\d/.test(JSON.stringify([M.RALAT, M.RALAT_EN])));
  A.equal(ADM.kisah('Gagal: internal').b[1], 'ok'); A.match(muat('/customer-shop.html', 1).lembut('internal'), /Sorry/);
});
test('kejayaan: dikelaskan, fakta asal kekal, ralat & pembatalan tidak tersentuh', () => {
  const K = { emel: ['Jika e-mel ini berdaftar, pautan tetapan semula kata laluan telah dihantar. Semak peti masuk dan folder spam.', 'E-mel pengesahan dihantar. Semak peti masuk/spam.'], akaun: ['Log masuk berjaya. Teruskan transaksi anda.'], siar: ['✅ Iklan diterbitkan'], nilai: ['Terima kasih! Ulasan anda disiarkan ✓'.replace('disiarkan ✓', 'direkod ✓')], pesanan: ['Order diterima ✅', 'Pra-pesanan disahkan ✅ Pelanggan dimaklumkan.'], mohon: ['Permohonan dihantar ✅', '✅ Terima kasih! Pasukan MYRIDERKU akan menyemak.'], kecil: ['Tetapan disimpan ✅', 'Disalin ✓'] };
  for (const k in K) for (const x of K[k]) { A.equal(M.jaya(x), k, x); A.ok(M.lembut(x).includes(x), x); }
  for (const x of ['Pesanan berjaya, tetapi langganan tidak disimpan: x', 'Tawaran ditolak. Order dihantar kepada rider lain.', '🆘 SOS dihantar kepada admin', 'Vendor digantung', 'Kedai ditutup 🔴', 'Sila log masuk.', 'Tekan lokasi di peta', '💬 Ali: resit diterima']) A.equal(M.jaya(x), '', x);
  A.equal(ADM.jaya('✅ Iklan diterbitkan'), 'kecil');
  for (const k in M.JAYA) { const o = M.kisahJaya('x ✅', k); for (const f of ['h', 'p', 'a', 'r', 's', 'f']) A.ok(o[f], k + f); A.equal(M.JAYA_EN[k].length, 6); }
  A.ok(!/komisen|markup|\d+ ?%|RM\d|Alhamdulillah|InsyaAllah/i.test(JSON.stringify([M.JAYA, M.JAYA_EN])));
});
test('skrin kosong: senarai sebenar dikelaskan, Admin & label pendek tidak disentuh', () => {
  const K = { produk: ['Belum ada produk. Tekan + Tambah produk.'], ganjaran: ['Belum ada ganjaran. Mula kongsi pautan anda di tab'], order_r: ['Tiada order baru', 'Tiada tugas aktif', 'Belum ada order selesai'], order_v: ['Tiada pesanan aktif', 'Belum ada permintaan.'], pesanan: ['Belum ada pesanan untuk dijejak.', 'Tiada pesanan dalam kategori ini'], kedai: ['Tiada kedai dibuka buat masa ini.', 'Tiada produk ditemui.'], ulasan: ['Belum ada ulasan.'], siaran: ['Belum ada siaran.'], slot: ['Tiada slot tersedia.'], rekod: ['Belum ada rekod bayaran.', 'Tiada notifikasi lagi.'] };
  for (const k in K) for (const x of K[k]) A.equal(M.jenisKosong(x), k, x);
  A.deepEqual(Object.keys(M.KOSONG).filter(k => !K[k]), []);
  for (const x of ['Tiada had', 'Tiada bunyi', 'Tiada pilihan', 'Tiada nota tambahan', 'Tiada perubahan.', 'Tiada internet', 'Tiada caj FPX dikenakan sekarang.', 'Tiada baki.']) A.equal(M.jenisKosong(x), '', x);
  A.equal(ADM.jenisKosong('Belum ada siaran.'), '');
  for (const k in M.KOSONG) { const o = M.KOSONG[k]; for (const f of ['h', 'p', 'a', 'r', 's', 'b']) A.ok(o[f] && o[f].length, k + f); const g = o.b[1]; A.ok(/^(kongsi|wa|#\w+)$/.test(g) || fs.existsSync(R + '/' + g), g); }
  A.ok(!/komisen|markup|\d+ ?%|RM\d/.test(JSON.stringify([M.KOSONG, M.KOSONG_EN])));
});
test('borang: setiap butang wujud dalam app, ayat lengkap, tiada janji wang', () => {
  const src = fs.readdirSync(R).filter(f => /\.(html|js)$/.test(f) && f !== 'mrk-lembut.js').map(f => fs.readFileSync(R + '/' + f, 'utf8')).join('\n');
  A.ok(M.BORANG.length >= 35);
  for (const b of M.BORANG) { A.ok(src.includes('id="' + b[0].slice(1) + '"') || src.includes("id='" + b[0].slice(1) + "'") || src.includes(".id='" + b[0].slice(1) + "'"), b[0]); A.ok(b.length === 6 || b.length === 7); for (const x of b.slice(2)) A.ok(x, b[0]); A.ok(b[2].includes('|'), b[0]); if (b[1]) A.ok(fs.existsSync(R + '/' + b[1] + '.html')); }
  A.ok(!/komisen|markup|\d+ ?%|RM\d|dijamin|pasti untung/i.test(JSON.stringify(M.BORANG)));
});
test('kad ajakan: setiap sasaran wujud dalam app & ayat lengkap', () => {
  const src = fs.readdirSync(R).filter(f => /\.(html|js)$/.test(f) && f !== 'mrk-lembut.js').map(f => fs.readFileSync(R + '/' + f, 'utf8')).join('\n');
  A.ok(M.AJAK.length >= 13);
  for (const x of M.AJAK) { A.equal(x.length, 6); A.ok(x[2].includes('|')); const h = x[0].match(/href\^?="([\w-]+\.html)/), id = x[0].match(/#(\w+)(?!.*href)/), ds = x[0].match(/\[(data-\w+)="(\w+)"/);
    if (h) A.ok(src.includes(h[1]), x[0]); else if (ds) A.ok(src.includes(ds[1] + '="' + ds[2] + '"'), x[0]); else A.ok(src.includes('id="' + id[1] + '"'), x[0]); if (x[1]) A.ok(fs.existsSync(R + '/' + x[1] + '.html')); }
  A.ok(!/komisen|markup|\d+ ?%|RM\d|dijamin|pasti dapat/i.test(JSON.stringify(M.AJAK)));
});
