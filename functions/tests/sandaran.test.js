/* 💾 Skrip sandaran: buat → semak → pulih ke database ujian, EMULATOR sahaja. */
'use strict';
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const H = 'http://' + (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000'), F = path.join(__dirname, '../../docs/deploy/sandaran.sh'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'snd-'));
let bad = 0; const ok = (n, x, m) => { console.log((x ? 'PASS ' : 'FAIL ') + n + (x ? '' : ' → ' + m)); if (!x) bad++; };
const jalan = (a, e) => { const r = spawnSync('bash', [F, ...a], { env: { ...process.env, MRK_DB: H, MRK_NS: 'asal', MRK_DIR: DIR, MRK_TOKEN: 'owner', MRK_KATA: 'kata-laluan-uji', ...e }, encoding: 'utf8' }); return { k: r.status, t: r.stdout + r.stderr }; };
const own = (m, ns, v) => fetch(H + '/.json?ns=' + ns, { method: m, headers: { Authorization: 'Bearer owner' }, body: v === undefined ? undefined : JSON.stringify(v) });
const enc = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.enc')).sort();
(async () => {
  const data = { orders: Object.fromEntries(Array.from({ length: 300 }, (_, i) => ['o' + i, { ref: 'R' + i, name: 'RAHSIA-PELANGGAN é 🤍', price: i / 10, l: [1, null, 3] }])), vorders: { V1: { a: { s: 1 }, b: { s: 2 } } }, riders: { R1: { '.priority': 5, wallet: -1.05 } }, ledger: { x: { amountSen: -105 } } };
  await own('PUT', 'asal', data); await own('PUT', 'ujian', null);
  let r = jalan(['buat']); ok('sandaran dibuat & disahkan', r.k === 0 && /SIAP & DISAHKAN/.test(r.t) && /Pesanan +: 300/.test(r.t) && /Pesanan kedai +: 2/.test(r.t), r.t);
  const f = path.join(DIR, enc()[0]), isi = fs.readFileSync(f);
  ok('fail disulitkan & peribadi (600)', !isi.includes('RAHSIA') && (fs.statSync(f).mode & 0o77) === 0);
  r = jalan(['semak', f]); ok('semak dengan kata laluan betul', r.k === 0, r.t);
  r = jalan(['semak', f], { MRK_KATA: 'salah-salah-salah' }); ok('kata laluan salah ditolak', r.k !== 0 && /Tidak dapat dibuka/.test(r.t), r.t);
  r = jalan(['pulih', f, 'https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app']); ok('pulih ke LIVE DITOLAK', r.k !== 0 && /DITOLAK/.test(r.t), r.t);
  r = jalan(['pulih', f, H], { MRK_NS: 'asal' }); ok('database ujian yang berisi tidak ditimpa', r.k !== 0 && /tidak kosong/.test(r.t), r.t);
  r = jalan(['pulih', f, H], { MRK_NS: 'ujian' }); const q = (n) => own('GET', n).then((x) => x.json());
  ok('dipulihkan 100% sama', r.k === 0 && JSON.stringify(await q('asal')) === JSON.stringify(await q('ujian')), r.t);
  const rosak = path.join(DIR, 'rosak.enc'); fs.writeFileSync(rosak, isi.subarray(0, isi.length >> 1)); r = jalan(['semak', rosak]); ok('fail rosak dikesan', r.k !== 0, r.t); fs.unlinkSync(rosak);
  /* Emulator menerima apa-apa token, jadi penolakan akses diuji dengan pelayan tiruan yang menjawab 401. */
  const tiruan = spawn(process.execPath, ['-e', "require('http').createServer((q,r)=>{r.statusCode=401;r.end('{\"error\":\"Permission denied\"}')}).listen(9377,'127.0.0.1',()=>console.log('sedia'))"]);
  await new Promise((k) => tiruan.stdout.once('data', k));
  r = jalan(['buat'], { MRK_DB: 'http://127.0.0.1:9377' }); tiruan.kill(); ok('akses ditolak: mesej jelas, tiada fail palsu', r.k !== 0 && /menjawab 401/.test(r.t) && enc().length === 1, r.t);
  await own('PUT', 'kosong', null); r = jalan(['buat'], { MRK_NS: 'kosong' }); ok('database kosong tidak disimpan sebagai sandaran', r.k !== 0 && enc().length === 1, r.t);
  for (let i = 0; i < 15; i++) fs.writeFileSync(path.join(DIR, `myriderku-2020010${i % 10}-00000${i}.json.gz.enc`), 'x'), fs.utimesSync(path.join(DIR, `myriderku-2020010${i % 10}-00000${i}.json.gz.enc`), 1e9 + i, 1e9 + i);
  r = jalan(['buat']); ok('hanya 14 terbaharu disimpan', r.k === 0 && enc().length === 14, enc().length + r.t);
  fs.rmSync(DIR, { recursive: true }); await own('PUT', 'asal', null); await own('PUT', 'ujian', null);
  console.log(bad ? 'GAGAL ' + bad : 'SANDARAN: semua lulus (emulator, bukan bukti LIVE)'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
