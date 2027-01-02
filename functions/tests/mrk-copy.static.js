/* Ujian statik: enjin ayat kongsi mrk-copy.js (Hook → Masalah → Penyelesaian → CTA, ikut situasi, tidak berulang). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../mrk-copy.js'), 'utf8');
let pass = 0, fail = 0; const T = (n, ok, info) => { if (ok) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (info ? ' — ' + info : '')); } };
function env(nowMs, ram) {
  const store = {}, RealDate = Date;
  const FakeDate = class extends RealDate { constructor(...a) { super(...(a.length ? a : [nowMs])); } static now() { return nowMs; } };
  const w = { MRK_RAM: !!ram, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  w.window = w; vm.runInNewContext(src, Object.assign(w, { document: { readyState: 'loading', addEventListener() {} }, Date: FakeDate, Math, JSON, Object }));
  return w.MRKCopy;
}
const MYT = 8 * 3600e3, at = (y, m, d, h) => Date.UTC(y, m - 1, d, h) - MYT;   // waktu MYT
const BAD = /komisen|caj platform|bahagian syarikat|\d+\s?%|\{|\}|undefined|null/i;

const C = env(at(2027, 1, 13, 12));   // Rabu 13 Jan, 12 tengah hari
for (const k of C.kinds) {
  const seen = new Set(); let okAll = true, info = '', prevHook = null, repeatNext = 0;
  for (let i = 0; i < 30; i++) {
    const m = C.make(k, { nama: 'Nasi Kerabu Kak Yah', item: 'Nasi Kerabu', harga: 'RM8.00', url: 'https://contoh.test/x', kod: 'ABC123', kod2: 'GX1', s: '88', g: 'Ketuk Rider', teks: 'Kedai Ali kini dibuka', untuk: 'Mak', dari: 'Ali', nilai: 'RM10.00', di: 'di Kedai Ali', asal: 'RM10.00', harga2: 'RM8.00', sasaran: 5, baki: 2, n: '100' });
    const p = m.parts;
    if (!p.hook || !p.masalah || !p.agitate || !p.relatable || !p.penyelesaian || !p.cta) { okAll = false; info = 'bahagian kosong ' + JSON.stringify(p); }
    if (BAD.test(m.text.replace('https://contoh.test/x', ''))) { okAll = false; info = 'kandungan terlarang: ' + m.text; }
    if (prevHook === p.hook) repeatNext++; prevHook = p.hook; seen.add(p.hook + '|' + p.masalah + '|' + p.penyelesaian);
  }
  T('[' + k + '] 6 bahagian lengkap, tiada maklumat dalaman/angka rekaan', okAll, info);
  T('[' + k + '] berubah & tidak berulang berturut-turut (' + seen.size + ' kombinasi / 30)', (k === 'berita' || repeatNext === 0) && seen.size >= 5, 'ulang=' + repeatNext);
}
const s1 = C.sit(); T('Situasi tengah hari dikesan', s1.masa === 'tghari', JSON.stringify(s1));
const hooks = new Set(); for (let i = 0; i < 6; i++) hooks.add(C.make('app', {}).parts.hook);
T('Hook tengah hari diutamakan (bukan ayat sarapan/malam)', ![...hooks].some((h) => /Pagi sibuk|Malam-malam/.test(h)), [...hooks].join(' / '));
const C2 = env(at(2027, 2, 20, 17), true);   // Ramadan, 5 petang
const hb = new Set(); for (let i = 0; i < 8; i++) hb.add(C2.make('kedai', { nama: 'Kedai Ali' }).parts.hook);
T('Ramadan + petang: ayat berbuka muncul', [...hb].some((h) => /berbuka/i.test(h)), [...hb].join(' / '));
const C3 = env(at(2027, 1, 15, 14));   // Jumaat
T('Jumaat dikesan', C3.sit().jumaat === true);
const hr = C.hero(); T('Hero laman utama: tajuk, sub & ayat utama ada', hr.hl && hr.em && hr.lead && !BAD.test(hr.hl + hr.em + hr.lead), JSON.stringify(hr));
T('Kod jemputan affiliate dimasukkan sebelum pautan', /kod jemputan: ABC123\) https:\/\/contoh\.test\/x$/.test(C.make('app', { kod: 'ABC123', url: 'https://contoh.test/x' }).text));
console.log(`\nJUMLAH ENJIN AYAT KONGSI: ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
