/* sw.js mesti kekal ringan: pemasangan hanya halaman app itu sendiri; tiada halaman app lain. Peta tidak bergantung pada CDN luar. */
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..'); let bad = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
(async () => {
  for (const [d, h] of [['c', 'customer'], ['r', 'rider'], ['v', 'vendor'], ['a', 'admin'], ['', 'customer']]) {
    const L = {}, add = [], loc = 'https://x/' + (d ? d + '/' : '') + 'sw.js';
    const self = { location: loc, addEventListener: (t, f) => { L[t] = f; }, skipWaiting() {}, registration: { scope: 'https://x/' + (d ? d + '/' : '') } };
    vm.runInNewContext(fs.readFileSync(R + '/sw.js', 'utf8'), { self, URL, location: { origin: 'https://x' }, clients: { matchAll: async () => [] }, caches: { open: async () => ({ add: async (u) => add.push(u) }) }, console });
    let p; L.install({ waitUntil: (x) => { p = x; } }); await p; ok((d || 'akar') + ': ' + add.length + ' fail, halaman ' + h, add.length <= 4 && add.some((u) => u.endsWith('/' + h + '.html')));
  }
  const luar = fs.readdirSync(R).filter((f) => /\.(html|js)$/.test(f) && /cdnjs[^"']*\/leaflet\/1/.test(fs.readFileSync(R + '/' + f, 'utf8'))); ok('tiada Leaflet dari CDN luar ' + luar, !luar.length);
  process.exit(bad ? 1 : 0);
})();
