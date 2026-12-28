/* Penjaga laman utama: setiap suis dalam features.js MESTI ada kad Hook→Masalah→Penyelesaian→CTA di mrk-ciri.js
   atau disenaraikan sebagai DALAMAN. Gagal = ciri baharu dibina tanpa mengemas kini laman utama. Tiada emulator diperlukan. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const ctx = { window: {}, globalThis: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'mrk-ciri.js'), 'utf8'), ctx);
const { CIRI, DALAMAN, EN } = ctx.window.MRKCiri;
const keys = [...fs.readFileSync(path.join(__dirname, '..', 'features.js'), 'utf8').matchAll(/k: '([a-zA-Z]+)'/g)].map((m) => m[1]);
const results = []; const T = (n, f) => { try { f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, e.message]); } };
const ada = new Set(CIRI.map((c) => c[0]));
T('Setiap suis ada kad laman utama atau ditanda DALAMAN', () => { const m = keys.filter((k) => !ada.has(k) && !DALAMAN.includes(k)); if (m.length) throw new Error('Tiada kad laman utama: ' + m.join(', ')); });
T('Tiada kad untuk suis yang tidak wujud / berganda', () => { const x = CIRI.map((c) => c[0]).filter((k, i, a) => !keys.includes(k) || a.indexOf(k) !== i); if (x.length) throw new Error(x.join(', ')); });
T('Setiap kad lengkap: peranan, ikon, tajuk, hook, penyelesaian, CTA', () => { const b = CIRI.filter((c) => !/^[pvrk]$/.test(c[1]) || !c[2] || !c[3] || !(c[4] && c[4][0]) || !c[6] || !c[7]); if (b.length) throw new Error(b.map((c) => c[0]).join(', ')); });
T('Setiap kad ada versi English lengkap (tajuk, hook, penyelesaian, CTA)', () => { const b = CIRI.filter((c) => { const e = EN[c[0]]; return !e || !e[0] || !(e[1] && e[1][0]) || !e[3] || !e[4] || (!!c[5] !== !!e[2]); }); if (b.length) throw new Error(b.map((c) => c[0]).join(', ')); });
T('Setiap kad ada Masalah, Agitate dan Relatable', () => { const b = CIRI.filter((c) => { const k = ctx.window.MRKCiri.kisah(c, 1); return !c[5] || !k || k.length <= (/🤍$/.test(k) ? c[5].length + 20 : 0); }); if (b.length) throw new Error(b.map((c) => c[0]).join(', ')); });
T('Tiada maklumat dalaman / angka peratus dalam ayat awam', () => { const b = CIRI.filter((c) => /markup|komisen|commission|caj platform|platform fee|\d+\s*%/i.test(JSON.stringify(c) + JSON.stringify(EN[c[0]] || ''))); if (b.length) throw new Error(b.map((c) => c[0]).join(', ')); });
T('Laman utama memuatkan mrk-ciri.js & firebase-config.js serta memanggil MRKCiri.mount', () => { const s = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); if (!/mrk-ciri\.js/.test(s) || !/firebase-config\.js/.test(s) || !/MRKCiri\.mount\(/.test(s) || !/id="ciri" hidden/.test(s)) throw new Error('sambungan hilang'); });
results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
console.log('\nJUMLAH PENJAGA LAMAN UTAMA: ' + results.filter((r) => r[0] === 'PASS').length + '/' + results.length + ' PASS');
process.exit(results.every((r) => r[0] === 'PASS') ? 0 : 1);
