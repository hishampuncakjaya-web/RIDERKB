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
test('ayat orang lain, Admin dan doa tidak disentuh', () => {
  for (const m of [{ tag: 'heb-1', title: '📣 X' }, { tag: 'siaran_1', title: 'Menu ditolak' }, { tag: 'sup-1', title: 'X' }, { tag: 'kom-1', title: 'X' }, { tag: 'pasar-1', title: 'X' }, { tag: 'tanya-1', title: 'X' }, { tag: 'adm-1', title: 'X' }, { tag: 'ingat-lahir', title: 'X' }, { title: '🔔 Ujian notifikasi' }]) assert.strictEqual(N.lengkap(m), m, m.tag);
});
test('segera, wang dan penolakan: fakta di baris pertama', () => {
  for (const [m, k] of [[{ tag: 'offer-1', title: '🔔 Job' }, 'offer'], [{ tag: 'ord-1', k: 'tiba', title: '📍' }, 'tiba'], [{ tag: 'cbp-1', title: '💸 Hadiah' }, 'wang'], [{ tag: 'kyc', title: 'Permohonan Kereta ditolak' }, 'tolak'], [{ tag: 'pasar-adm', title: '⛔ Iklan Pasar disekat' }, 'tolak'], [{ tag: 'eb-1', title: '⚠️ Resit E-baucar ditolak' }, 'tolak'], [{ tag: 'borong', title: '🏭 Sebut harga baharu' }, 'borong'], [{ title: '📋 Tuntutan T1' }, 'urusan'], [{ title: 'MYRIDERKU: Pengesahan identiti' }, 'lambat']]) {
    m.body = 'FAKTA'; assert.equal(N.jenis(m), k, m.title); const L = N.lengkap(m).body.split('\n'); assert.equal(L[0], 'FAKTA'); assert.equal(L.length, 3);
  }
});
test('kisah WhatsApp guna BOSS, bukan anda', () => { for (const k of Object.keys(N.R)) for (let i = 0; i < 8; i++) assert(!/\banda\b/i.test(N.kisahWa(k)), k); });
test('jenis betul ikut tag dan tajuk sedia ada', () => {
  const J = [['lg-1', '🔁 Pesanan langganan esok dibuat', 'lg_ok'], ['lg-1', '⏸️ Langganan dijeda', 'lg_gagal'], ['bb-1', '👥 Beli Beramai capai sasaran', 'bb_v'], ['bb-1', '🎉 Sasaran tercapai!', 'bb_ok'], ['cb-1', '🎉 Tahniah! Anda menang Cabutan Bertuah', 'menang'], ['eb-1', '🎁 E-baucar anda aktif!', 'eb_ok'], ['kyc', '✅ Akaun Rider diluluskan', 'lulus'], ['akademi', '🎓 Tahniah! Anda lulus Akademi Rider', 'lulus'], ['akademi', '🎓 Akademi Rider: perlu cuba semula', 'tolak'], ['raja-pintas', '⚠️ Anda dipintas!', 'pintas'], ['ingat-lesen', 'Lesen', 'ingat'], ['affvideo', 'Video anda diluluskan 🎬', 'video'], ['affvideo', 'Video anda tidak diluluskan', 'tolak']];
  for (const [tag, title, k] of J) assert.equal(N.jenis({ tag, title }), k, title);
});
