'use strict';
/* Arahan Pengasas: nama orang & kedai dalam Admin dipaparkan HURUF BESAR; nama tidak bertanda '#'. */
const fs = require('fs'), path = require('path'), assert = require('assert'), R = path.join(__dirname, '../..');
const s = fs.readFileSync(path.join(R, 'admin-pro.html'), 'utf8'), RF = new Function(s.match(/function RF\(v,k\)\{.*\}/)[0] + ';return RF')();
assert.strictEqual(RF('Ali bin Abu', 'rider'), 'ALI BIN ABU'); assert.strictEqual(RF('Kedai99', 'vendor'), 'KEDAI99'); assert.strictEqual(RF('AB12CD', 'wait'), '#AB12CD'); assert.strictEqual(RF('rider', 'wd'), 'RIDER');
let salah = []; for (const f of fs.readdirSync(R).filter(f => /^admin.*\.(html|js)$/.test(f))) { const t = fs.readFileSync(path.join(R, f), 'utf8'); for (const m of t.matchAll(/(?<![A-Za-z.])esc\([a-z]\.(name|custName|riderName|shop)(\|\|'[^']*')?\)/g)) salah.push(f + ' ' + m[0]); }
assert.deepStrictEqual(salah, []); console.log('LULUS nama huruf besar');
