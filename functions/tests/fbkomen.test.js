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
test('TikTok: komen ≤ 150 aksara, mesej, kapsyen & skrip', () => {
  const { JENIS, MESSENGER, KAPSYEN, TIKTOK, buat } = g.MRKFbKomen; A.deepEqual(Object.keys(TIKTOK), Object.keys(JENIS));
  const muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  for (const [k, a] of Object.entries(TIKTOK)) for (const t of a) { A.ok(t.length <= 150, k + ' ' + t.length); A.match(t, /ramai|kita semua|sesiapa pun|siapa pun/i, t); A.match(t, /myriderku\.com|DM|ulasan/); A.doesNotMatch(t, /https?:|RM\s?\d|komisen/); muka(t); }
  for (let i = 0; i < 20; i++) {
    for (const k of Object.keys(JENIS)) A.ok(buat(k, 'Nama Yang Sangat Panjang Sekali', 't').length <= 150);
    for (const k of Object.keys(MESSENGER)) A.doesNotMatch(buat(k, '', 'e'), /undefined|https?:/);
    for (const k of Object.keys(KAPSYEN)) { A.match(buat(k, '', 'c'), /#MYRIDERKU/); const t = buat(k, '', 's'); A.equal(t.split('\n\n').length, 5); A.doesNotMatch(t, /undefined|https?:/); muka(t); const w = t.replace(/\[.*\]/g, '').split(/\s+/).length; A.ok(w <= 85, k + ' ' + w); }
  }
});
test('YouTube: komen, tajuk ≤ 100 aksara & penerangan, komen disemat, skrip Shorts', () => {
  const { JENIS, KAPSYEN, buat } = g.MRKFbKomen, muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  for (let i = 0; i < 30; i++) {
    for (const k of Object.keys(JENIS)) { const t = buat(k, 'Ali', 'y'); A.equal(t.split('\n').length, 4); A.match(t, /👉 https:/); muka(t); }
    for (const k of Object.keys(KAPSYEN)) {
      const t = buat(k, 'Ali', 'v'), tj = t.split('\n')[1]; A.ok(tj.length <= 100 && /[?a-z] \| MYRIDERKU$/i.test(tj), tj); A.ok(t.length < 5000); A.match(t, /ramai|kita semua/i); muka(t);
      const p = buat(k, '', 'p'); A.match(p, /👇$/); A.match(p, /ramai|kita semua/i); muka(p); A.equal(buat(k, '', 'x').split('\n\n').length, 5);
      A.doesNotMatch(t + p, /undefined|Hai Ali|komisen|RM\s?\d|[<>]/);
    }
  }
});
test('Telegram: balas kumpulan, peribadi, siaran & urus kumpulan', () => {
  const { JENIS, MESSENGER, KAPSYEN, buat } = g.MRKFbKomen, sah = t => { A.match(t, /ramai|kita semua|sesiapa pun/i, t); A.doesNotMatch(t, /undefined|komen ini|komisen|RM\s?\d/, t); (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u)); A.ok(t.length < 4096); };
  for (let i = 0; i < 30; i++) {
    Object.keys(JENIS).filter(k => k !== 'puji').concat('puji').forEach(k => { const t = buat(k, 'Ali', 'g'); if (k !== 'puji') sah(t); A.equal(t.split('\n').length, 4); });
    Object.keys(MESSENGER).forEach(k => A.doesNotMatch(buat(k, '', 'h'), /undefined/));
    Object.keys(KAPSYEN).forEach(k => { const t = buat(k, 'Ali', 'n'); sah(t); A.doesNotMatch(t, /Hai Ali|#/); A.match(t, /👉 https:/); });
    ['ahli', 'aturan', 'semat'].forEach(k => sah(buat(k, '', 'w')));
  }
});
test('Threads: balasan & pos ≤ 500 aksara, utas 5 bahagian', () => {
  const { JENIS, MESSENGER, KAPSYEN, buat } = g.MRKFbKomen, muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  for (let i = 0; i < 40; i++) {
    Object.keys(JENIS).forEach(k => { const t = buat(k, 'Nama Yang Sangat Panjang Sekali Betul Betul', 'r'); A.ok(t.length <= 500, k + t.length); A.equal(t.split('\n').length, 4); muka(t); });
    Object.keys(MESSENGER).forEach(k => A.doesNotMatch(buat(k, '', 'l'), /undefined/));
    Object.keys(KAPSYEN).forEach(k => {
      const t = buat(k, 'Ali', 'b'), u = buat(k, 'Ali', 'u').split(/\n\n(?=\[\d\/5\])/); A.ok(t.length <= 500, k + t.length); A.match(t, /ramai|kita semua/i); A.match(t, /👉 https:\/\/\S+$/); muka(t);
      A.equal(u.length, 5); u.forEach(x => A.ok(x.length <= 500)); A.match(u[4], /👇$/); A.doesNotMatch(t + u.join(), /undefined|Hai Ali|komisen|RM\s?\d/);
    });
  }
});
test('X: semua pos & balasan ≤ 280 (kiraan X), bebenang 5 bahagian', () => {
  const { JENIS, MESSENGER, KAPSYEN, POSX, buat } = g.MRKFbKomen, muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  const kira = t => { let n = 0; for (const c of t.replace(/(https:\/\/)?myriderku\.com(\/[\w.-]*\w)?/g, 'x'.repeat(23))) { const p = c.codePointAt(0); n += p <= 0x10FF || (p >= 0x2000 && p <= 0x200D) || (p >= 0x2010 && p <= 0x201F) || (p >= 0x2032 && p <= 0x2037) ? 1 : 2; } return n; };
  A.deepEqual(Object.keys(POSX), Object.keys(KAPSYEN));
  for (let i = 0; i < 40; i++) {
    Object.keys(JENIS).forEach(k => { const t = buat(k, 'Nama Yang Sangat Panjang Sekali Betul Betul Panjang Lagi Tambah Lagi', 'a'); A.ok(kira(t) <= 280, k + kira(t)); muka(t); });
    Object.keys(MESSENGER).forEach(k => A.doesNotMatch(buat(k, '', 'f'), /undefined/));
    Object.keys(KAPSYEN).forEach(k => {
      const t = buat(k, 'Ali', 'j'), u = buat(k, '', 'o').split(/\n\n(?=\[\d\/5\])/); A.ok(kira(t) <= 280, k + kira(t) + t); A.match(t, /ramai|kita semua/i, t); A.match(t, /👉 https:\/\/\S+$/, t); muka(t);
      A.equal(u.length, 5); u.forEach(x => A.ok(kira(x) <= 280)); A.doesNotMatch(t + u.join(), /undefined|Hai Ali|komisen|RM\s?\d/);
    });
  }
});
test('LinkedIn: komen, mesej, pos profesional & nota jemputan ≤ 200 aksara', () => {
  const { JENIS, MESSENGER, LINKEDIN, NOTA, buat } = g.MRKFbKomen, muka = t => (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u));
  for (const x of Object.values(NOTA)) for (const t of x.a) { A.ok(t.length <= 200, t.length + t); A.match(t, /ramai/i); A.match(t, /berhubung/); }
  for (let i = 0; i < 30; i++) {
    Object.keys(JENIS).forEach(k => A.equal(buat(k, 'Ali', 'C').split('\n').length, 4)); Object.keys(MESSENGER).forEach(k => A.doesNotMatch(buat(k, '', 'Q'), /undefined/));
    Object.keys(NOTA).forEach(k => A.ok(buat(k, 'Nama Yang Sangat Panjang Sekali Betul Betul', 'N').length <= 200));
    Object.keys(LINKEDIN).forEach(k => { const t = buat(k, 'Ali', 'L'); A.ok(t.length < 3000); A.match(t, /ramai|kita semua/i); A.match(t, /👉 /); A.doesNotMatch(t, /undefined|Hai Ali|komisen|RM\s?\d|\d+ ?%/); muka(t); });
  }
});
test('Google: ulasan, pos & profil tanpa harga, telefon atau ganjaran', () => {
  const { KAPSYEN, ULASAN, PROFIL, buat } = g.MRKFbKomen, haram = /undefined|komisen|RM\s?\d|wa\.me|\d{7,}|ganjaran|baucar|diskaun|palsu/i;
  for (let i = 0; i < 40; i++) {
    Object.keys(ULASAN).forEach(k => { const t = buat(k, 'Ali', 'G'); A.equal(t.split('\n').length, 4); A.doesNotMatch(t, haram, t); A.match(t, /ramai|kita semua|sesiapa pun/i); A.ok(t.length < 4000); });
    Object.keys(KAPSYEN).forEach(k => { const t = buat(k, 'Ali', 'P'), b = t.split('— — —')[0]; A.ok(b.length <= 1500); A.doesNotMatch(b, /https?:|Hai Ali|undefined|RM\s?\d|\d{7,}/); A.match(b, /👇\s*$/); A.match(t, /Pautan butang: https:\/\/\S+$/); });
  }
  const d = PROFIL.perihal.a[0]; A.ok(d.length <= 750, String(d.length)); A.doesNotMatch(d, /https?:|www|@/); Object.values(PROFIL).forEach(x => x.a.forEach(t => { A.doesNotMatch(t, haram); A.match(t, /ramai|kita semua/i); }));
});
test('Google: pautan minta ulasan sama dengan konfigurasi app', () => {
  const u = fs.readFileSync(R + '/firebase-config.js', 'utf8').match(/https:\/\/g\.page\/r\/[\w-]+\/review/)[0];
  for (const k of ['minta', 'mitra']) for (const t of g.MRKFbKomen.PROFIL[k].a) A.ok(t.endsWith('👉 ' + u), t);
});
test('Status WhatsApp: 11 topik, 4 perenggan, siri 3 status', () => {
  const { STATUS, buat } = g.MRKFbKomen; A.equal(Object.keys(STATUS).length, 11);
  for (const k of Object.keys(STATUS)) for (let i = 0; i < 20; i++) {
    const t = buat(k, 'Ali', 'S'), r = buat(k, 'Ali', 'R'); A.equal(t.split('\n\n').length, 4, t); A.ok(t.length <= 350, k + t.length); A.match(t, /ramai|kita semua/i, t); A.match(t, /👉 https:\/\/\S+$/, t);
    const m = t.match(/myriderku\.com\/([\w-]+\.html)/); A.ok(fs.existsSync(R + '/' + m[1])); A.equal((r.match(/\[Status \d\]/g) || []).length, 3); A.doesNotMatch(t + r, /undefined|Hai Ali|komisen|RM\s?\d/);
  }
});
test('WhatsApp Channel: siaran bertajuk tebal, undian, sambutan & ajakan', () => {
  const { KAPSYEN, UNDIAN, SALURAN, buat } = g.MRKFbKomen, sah = t => { A.match(t, /ramai|kita semua/i, t); A.doesNotMatch(t, /undefined|\{CH\}|komisen|RM\s?\d/, t); (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u)); };
  for (let i = 0; i < 40; i++) {
    Object.keys(KAPSYEN).forEach(k => { const t = buat(k, 'Ali', 'A'); sah(t); A.match(t.split('\n')[0], /^\*[^*\s][^*]*[^*\s]\*( [^*]+)?$/, t); A.match(t, /👉 https:/); });
    Object.keys(UNDIAN).forEach(k => { const t = buat(k, '', 'B'); sah(t); A.match(t.split('\n')[0], /^\*[^*]+\* \S+$/, t); A.ok(UNDIAN[k].o.length >= 2 && UNDIAN[k].o.length <= 12); });
    Object.keys(SALURAN).forEach(k => sah(buat(k, '', 'E')));
  }
  A.ok(SALURAN.perihal.a[0].length <= 512);
});
test('WhatsApp Group: balasan, kongsi dengan izin & urus group', () => {
  const { JENIS, GROUP, URUS, buat } = g.MRKFbKomen, sah = t => { A.match(t, /ramai|kita semua|sesiapa pun/i, t); A.doesNotMatch(t, /undefined|\{GR\}|komen ini|komisen|RM\s?\d/, t); (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u)); };
  for (let i = 0; i < 30; i++) {
    Object.keys(JENIS).filter(k => k !== 'puji').forEach(k => { const t = buat(k, 'Ali', 'F'); sah(t); A.equal(t.split('\n').length, 4); });
    Object.keys(GROUP).forEach(k => { const t = buat(k, 'Ali', 'I'); sah(t); A.match(t, /👉 https:\/\/\S+$/); if (k !== 'rumah') A.match(t, /izin/i); });
    Object.keys(URUS).forEach(k => sah(buat(k, '', 'H')));
  }
});
test('SMS: satu SMS (≤ 160, tanpa emoji), tiada pautan / nombor; penyemak betul', () => {
  const { SMS, semakSms, buat } = g.MRKFbKomen;
  const jd = fs.readFileSync(R + '/kedai-dicari.html', 'utf8').match(/'jdSms',(\[.*?\])\)/)[1]; const semua = eval(jd); A.equal(semua.length, 2);
  Object.keys(SMS).forEach(k => { SMS[k].a.forEach(t => semua.push('MYRIDERKU: ' + t)); for (let i = 0; i < 10; i++) semua.push(buat(k, 'Siti 0123456789', 'M'), buat(k, 'Nama Yang Sangat Panjang Sekali', 'M')); });
  semua.forEach(t => { const x = semakSms(t); A.deepEqual([x.bil, x.emoji, x.sekat.length], [1, false, 0], t + ' ' + t.length); A.match(t, /ramai|kita semua|sesiapa pun/i, t); A.match(t, /MYRIDERKU/); A.doesNotMatch(t, /komisen|RM\d|undefined/); });
  A.deepEqual(semakSms('Jom myriderku.com').sekat, ['pautan']); A.deepEqual(semakSms('Call 011-3990 0099').sekat, ['nombor telefon']); ['0123456789','+60123456789','09-7441234','012 345 6789'].forEach(n => A.equal(semakSms('Call ' + n).sekat.length, 1, n)); A.equal(semakSms('Hai 🤍 ' + 'a'.repeat(70)).bil, 2); A.equal(semakSms('a'.repeat(161)).bil, 2);
});
test('E-mel: tajuk, tandatangan, surat berita ada cara berhenti', () => {
  const { MESSENGER, KAPSYEN, EMEL, buat } = g.MRKFbKomen;
  const sah = t => { const j = t.match(/^Tajuk: (.+)\n\n/); A.ok(j && j[1].length <= 60, t); A.match(t, /Pasukan MYRIDERKU/); A.match(t, /ramai|kita semua|sesiapa pun/i, t); A.doesNotMatch(t, /undefined|komen|mesej ini|komisen|RM\s?\d/i, t); (t.match(/myriderku\.com\/([\w-]+\.html)/g) || []).forEach(u => A.ok(fs.existsSync(R + '/' + u.split('/')[1]), u)); };
  for (let i = 0; i < 40; i++) {
    Object.keys(MESSENGER).forEach(k => sah(buat(k, 'Ali', 'J'))); Object.keys(EMEL).forEach(k => sah(buat(k, '', 'O')));
    Object.keys(KAPSYEN).forEach(k => { const t = buat(k, 'Ali', 'K'); sah(t); A.match(t, /BERHENTI/); A.doesNotMatch(t, /Ali/); });
  }
});
