const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..', '..');
function muat(f, pg) {
  const cfg = [], g = { MRKLaciHP: { pasang: c => cfg.push(c) } };
  const d = { querySelector: () => null, getElementById: () => null, readyState: 'complete', createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} };
  new Function('window', 'document', 'location', 'MRKLaciHP', 'setInterval', 'clearInterval', 'MutationObserver', fs.readFileSync(path.join(R, f), 'utf8'))(g, d, { pathname: '/' + pg + '.html', hash: '' }, g.MRKLaciHP, () => 0, () => {}, function () { this.observe = () => {}; });
  return cfg.flatMap(c => c.baris);
}
test('laci tetapan: setiap laci Admin & Vendor ada kisah dengan relatable', () => {
  const admin = ['admin-ai', 'admin-borong', 'admin-ciri', 'admin-grow', 'admin-hebahan', 'admin-kewangan', 'admin-komuniti', 'admin-percaya', 'admin-wa'];
  const rows = [...muat('mrk-laci-admin.js', 'admin'), ...admin.flatMap(p => muat('mrk-laci-admin2.js', p)), ...muat('mrk-laci-vendor.js', 'vendor').filter(r => !r.pautan)];
  A.ok(rows.length > 60);
  A.deepEqual(rows.filter(r => !r.par || !/ramai|kita semua|kita sendiri|kita pun|biasa/i.test(r.par) || r.par.length >= 420).map(r => r.t), []);
});
