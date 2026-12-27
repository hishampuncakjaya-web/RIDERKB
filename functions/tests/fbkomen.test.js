const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..', '..'), g = {}; new Function('window', fs.readFileSync(R + '/mrk-fbkomen.js', 'utf8'))(g);
test('balasan komen Facebook: enam langkah, tiada harga, pautan wujud, ayat bertukar', () => {
  for (const [k, x] of Object.entries(g.MRKFbKomen.JENIS)) {
    const set = new Set(); for (let i = 0; i < 60; i++) set.add(g.MRKFbKomen.buat(k, 'Ali')); A.ok(set.size >= 4, k);
    for (const t of set) {
      A.equal(t.split('\n').length, 4, k); A.ok(t.startsWith('Hai Ali! ')); A.ok(t.length < 520, k + t.length); A.doesNotMatch(t, /RM\s?\d|komisen|markup|alhamdulillah|dijamin/i);
      A.match(t, /ramai|kita semua|sesiapa pun/i, k + t); A.match(t, /👉 https:\/\/\S+$/);
      const m = t.match(/myriderku\.com\/([\w-]+\.html)/); if (m) A.ok(fs.existsSync(R + '/' + m[1]), m[1]); }
  }
});
test('balasan Messenger: enam langkah, tiada harga, aduan kekal dalam perbualan', () => {
  const { MESSENGER: S, buat } = g.MRKFbKomen; A.equal(Object.keys(S).length, 16);
  for (const k of Object.keys(S)) for (let i = 0; i < 40; i++) for (const n of ['', 'Ali']) {
    const t = buat(k, n, 'm'); A.equal(t.split('\n\n').length, 4, k); A.doesNotMatch(t, /RM\s?\d|komisen|markup|undefined|Hai Ali! Hai/i, t); A.match(t, /ramai|kita semua|sesiapa pun/i, t); A.match(t, /(👉 https:\/\/\S+|👇)$/, t); A.doesNotMatch(t, /di komen ini/);
    const m = t.match(/myriderku\.com\/([\w-]+\.html)/); if (m) A.ok(fs.existsSync(R + '/' + m[1]));
  }
});
test('Instagram: komen tanpa pautan mati, DM, kapsyen ≤ 2200 aksara', () => {
  const { JENIS, MESSENGER, KAPSYEN, buat } = g.MRKFbKomen, muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  for (let i = 0; i < 30; i++) {
    for (const k of Object.keys(JENIS)) { const t = buat(k, 'Ali', 'i'); A.doesNotMatch(t, /https?:|wa\.me|undefined/, t); A.match(t, /(pautan di profil kami\)|DM kepada kami, kami bantu semak 📩)$/, t); muka(t); }
    for (const k of Object.keys(MESSENGER)) A.doesNotMatch(buat(k, '', 'd'), /undefined/);
    for (const k of Object.keys(KAPSYEN)) { const t = buat(k, 'Ali', 'k'); A.equal(t.split('\n\n').length, 5, t); A.ok(!/https?:|Hai Ali|undefined|komisen|RM\s?\d/.test(t) && t.length < 2200, t); A.match(t, /ramai|kita semua/i); A.match(t, /#MYRIDERKU/); muka(t); }
  }
});
