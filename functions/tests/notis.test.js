/* Ujian tulen notis.js: tiada pangkalan data, tiada penghantaran. node --test functions/tests/notis.test.js */
'use strict';
const test = require('node:test'), assert = require('node:assert'), N = require('../notis');
const BAD = /komisen|markup|caj platform|undefined|null|\d+\s?%|RM\s?\d/i;
test('setiap jenis: kisah + CTA, pendek, tiada angka/dakwaan', () => {
  for (const [k, [r, c]] of Object.entries(N.R)) { r.forEach((x) => { assert(x.length <= 125, k + ' panjang ' + x.length); assert(!BAD.test(x), k); }); c.forEach((x) => assert(/👉$/.test(x), k)); }
});
test('fakta asal kekal utuh, di tengah antara kisah dan CTA', () => {
  const m = { title: '🛒 Troli anda masih menunggu', body: '3 item dari Kedai Ali belum dipesan.', url: 'x', tag: 'troli-U1' }, r = N.lengkap(m), L = r.body.split('\n');
  assert.equal(L.length, 3); assert.equal(L[1], m.body); assert.equal(r.url, 'x'); assert.equal(r.title, m.title); assert.equal(m.body, '3 item dari Kedai Ali belum dipesan.');
});
test('isi panjang tidak dipotong dan tidak ditambah', () => { const m = { title: 'x', body: 'a'.repeat(300), tag: 'troli-U1' }; assert.strictEqual(N.lengkap(m), m); });
test('mesej yang mesti ringkas tidak disentuh', () => {
  for (const m of [{ tag: 'offer-1', title: '🔔 Job' }, { tag: 'ord-1', title: '📍 Rider telah tiba' }, { tag: 'heb-1', title: '📣 X' }, { tag: 'siaran_1', title: 'X' }, { tag: 'titik-1', title: 'Kod' }, { tag: 'cbp-1', title: '💸 Hadiah' }, { tag: 'sup-1', title: 'X' }, { tag: 'kom-1', title: 'X' }, { tag: 'tanya-1', title: 'X' }, { tag: 'ingat-lahir', title: 'X' }, { tag: 'kyc', title: 'Permohonan Kereta ditolak' }, { tag: 'eb-1', title: '⚠️ Resit E-baucar ditolak' }, { tag: 'borong', title: '🏭 Sebut harga baharu' }, { title: 'X' }]) assert.strictEqual(N.lengkap(m), m, m.tag);
});
test('jenis betul ikut tag dan tajuk sedia ada', () => {
  const J = [['lg-1', '🔁 Pesanan langganan esok dibuat', 'lg_ok'], ['lg-1', '⏸️ Langganan dijeda', 'lg_gagal'], ['bb-1', '👥 Beli Beramai capai sasaran', 'bb_v'], ['bb-1', '🎉 Sasaran tercapai!', 'bb_ok'], ['cb-1', '🎉 Tahniah! Anda menang Cabutan Bertuah', 'menang'], ['eb-1', '🎁 E-baucar anda aktif!', 'eb_ok'], ['kyc', '✅ Akaun Rider diluluskan', 'lulus'], ['akademi', '🎓 Tahniah! Anda lulus Akademi Rider', 'lulus'], ['akademi', '🎓 Akademi Rider: perlu cuba semula', null], ['raja-pintas', '⚠️ Anda dipintas!', 'pintas'], ['ingat-lesen', 'Lesen', 'ingat'], ['affvideo', 'Video anda diluluskan 🎬', 'video'], ['affvideo', 'Video anda tidak diluluskan', null]];
  for (const [tag, title, k] of J) assert.equal(N.jenis({ tag, title }), k, title);
});
