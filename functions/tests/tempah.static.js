'use strict';
/* Tempah mudah (paparan sahaja): susunan, pin boleh diubah, dan formula harga tidak disentuh. */
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const c = R('customer.html'), t = R('mrk-tempah.js'); let n = 0; const uji = (k, f) => { f(); n++; console.log('✓', k); };
uji('Dimuat selepas cadangan alamat', () => assert(c.indexOf('mrk-tempah.js') > c.indexOf("+'Ac'") || c.indexOf('mrk-tempah.js') > c.indexOf('acw')));
uji('Medan asal kekal', () => ['id="pick"', 'id="drop"', 'id="recv"', 'id="pcBox"', 'id="tbBox"'].forEach(x => assert(c.includes(x), x)));
uji('Pin bebas ditekan & diseret semasa memilih', () => { assert(/let pinLocked/.test(c)); assert(t.includes('return !peta && plAsal()')); assert(c.includes('draggable:true')); });
uji('Borang tersembunyi benar-benar tersembunyi', () => assert(c.includes('.hide{display:none!important}')));
uji('Tiada harga, pesanan atau panggilan backend dalam fail paparan', () => assert(!/createOrder|httpsCallable|\.ref\(|S\.price|RM\d/.test(t)));
uji('Tiada butang ralat kosong: Seterusnya buka helaian yang tertinggal', () => assert(/#next'\)\.addEventListener[\s\S]{0,260}buka\(k\)/.test(t)));
console.log('LULUS', n + '/6');
