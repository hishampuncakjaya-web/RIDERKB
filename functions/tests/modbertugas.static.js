/* 🗺️ Mod Bertugas: susunan hentian, padanan laluan, arahan belok, dan jaminan "tiada logik pesanan baharu". */
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), R = path.join(__dirname, '../..');
const rd = (f) => fs.readFileSync(path.join(R, f), 'utf8'), src = rd('mrk-tugas.js');
const hav = (a, b) => { const r = (x) => x * Math.PI / 180, h = Math.sin(r(b[0] - a[0]) / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const g = { RKB: { hav }, addEventListener() {}, setInterval() {} }; vm.runInNewContext(src, { window: g, document: {}, localStorage: { getItem: () => null }, Math, isFinite, Date });
const T = g.MRKTugas._; let n = 0; const ok = (t, f) => { f(); n++; console.log('PASS', t); };
const o = (k, st, a, h) => ({ k, status: st, pick: { lat: a[0], lng: a[1] }, drop: { lat: h[0], lng: h[1] } });
const id = (L) => L.map((s) => s.id).join();
ok('ambil sentiasa sebelum hantar walaupun tempat hantar lebih dekat', () => A.equal(id(T.hentian([o('X', 'diterima', [6.2, 102.2], [6.101, 102.2])], [6.1, 102.2])), 'Xa,Xh'));
ok('dua pesanan: hentian paling dekat dahulu, tiada yang tertinggal', () => A.equal(id(T.hentian([o('X', 'diterima', [6.12, 102.2], [6.14, 102.2]), o('Y', 'diambil', [6, 102], [6.11, 102.2])], [6.1, 102.2])), 'Yh,Xa,Xh'));
ok('"Dahulukan" dihormati tetapi tidak boleh hantar sebelum ambil', () => { const L = [o('X', 'diterima', [6.12, 102.2], [6.14, 102.2]), o('Y', 'diambil', [6, 102], [6.11, 102.2])]; T.S.pref = 'Xa'; A.equal(id(T.hentian(L, [6.1, 102.2])).slice(0, 2), 'Xa'); T.S.pref = 'Xh'; A.equal(id(T.hentian(L, [6.1, 102.2])), 'Yh,Xa,Xh'); T.S.pref = ''; });
ok('tiada GPS atau koordinat rosak tidak menjatuhkan paparan', () => { A.equal(id(T.hentian([o('X', 'diterima', [6.12, 102.2], [6.14, 102.2])], null)), 'Xa,Xh'); A.equal(T.hentian([o('X', 'diterima', [NaN, 1], [NaN, 1])], null).length, 0); });
const leg = { duration: 100, steps: [{ name: 'A', maneuver: { type: 'depart' }, geometry: { coordinates: [[102.2, 6.1], [102.21, 6.1]] } }, { name: 'B', maneuver: { type: 'turn', modifier: 'left' }, geometry: { coordinates: [[102.21, 6.1], [102.21, 6.11]] } }, { name: '', maneuver: { type: 'arrive' }, geometry: { coordinates: [[102.21, 6.11], [102.21, 6.11]] } }] };
ok('jarak ke simpang dan jarak dari laluan betul', () => { const r = T.siapkan(leg); A.ok(Math.abs(r.st[1].at - 1105) < 15, String(r.st[1].at)); A.ok(Math.abs(r.len - 2217) < 25, String(r.len)); const q = T.padan(r, [6.1, 102.205]); A.ok(q.off < 2 && Math.abs(q.at - 553) < 10); A.ok(T.padan(r, [6.102, 102.205]).off > 200); });
ok('arahan belok dalam BM', () => { A.equal(T.belok({ type: 'turn', modifier: 'left' }).t, 'Belok kiri'); A.equal(T.belok({ type: 'fork', modifier: 'slight right' }).t, 'Serong kanan'); A.equal(T.belok({ type: 'roundabout', exit: 2 }).t, 'Bulatan, keluar 2'); A.equal(T.belok({ type: 'turn', modifier: 'uturn' }).t, 'Pusingan U'); });
ok('tiada tulisan database atau panggilan pesanan sendiri; semua melalui kad sedia ada', () => { A.ok(!/\.ref\(|riderStatus|riderArrival|acceptOrder/.test(src)); A.ok(/b\.klik\(e\)/.test(src) && /b\.sos\(/.test(src)); });
ok('suis Admin MATI secara lalai', () => { A.ok(/k: 'modBertugas'[^\n]*def: false/.test(rd('functions/features.js'))); A.ok(/f\.modBertugas/.test(src)); A.ok(rd('admin-ciri.html').includes('modBertugas')); });
ok('anggaran siap kedai hanya kepada Rider yang membawa pesanan', () => A.ok(/siapPada: assigned \?/.test(rd('functions/index.js'))));
console.log(n + '/' + n + ' PASS');
