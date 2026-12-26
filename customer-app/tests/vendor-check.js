/* Semak integriti pustaka yang dihoskan sendiri (customer-app/vendor) berbanding jadual SHA-256 dalam VENDOR.md,
   dan pastikan index.html tidak memuatkan skrip/gaya daripada CDN pihak ketiga. Jalankan: node customer-app/tests/vendor-check.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const V = path.join(__dirname, '..', 'vendor'), md = fs.readFileSync(path.join(V, 'VENDOR.md'), 'utf8');
const rows = [...md.matchAll(/^([0-9a-f]{64})  (\S+)$/gm)];
let ok = 0, bad = [];
for (const [, h, f] of rows) { const p = path.join(V, f); const got = fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : 'TIADA'; got === h ? ok++ : bad.push(f + ' ' + got.slice(0, 12)); }
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const ext = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m => m[1]);
if (ext.length) bad.push('aset luaran dalam index.html: ' + ext.join(', '));
const refs = [...html.matchAll(/(?:src|href)="(vendor\/[^"?]+)/g)].map(m => m[1].replace(/^vendor\//, ''));
refs.forEach(r => { if (!rows.some(x => x[2] === r)) bad.push('index.html merujuk fail vendor tanpa checksum: ' + r); });
console.log(`Vendor: ${ok}/${rows.length} checksum sepadan; rujukan vendor dalam index.html: ${refs.length}`);
if (bad.length) { console.log('GAGAL:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('JUMLAH: PASS');
