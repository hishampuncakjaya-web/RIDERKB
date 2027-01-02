/* Transaksi RTDB yang tahan cache basi DAN permintaan serentak pada satu pelayan hangat.
   Masalah 1: Admin SDK menjalankan fungsi transaksi dahulu pada salinan CACHE tempatan. Jika cache basi dan fungsi
   memulangkan undefined (batal kerana prasyarat gagal), transaksi batal TANPA menyemak pelayan.
   Masalah 2: semasa menunggu pelayan, hasil SEMENTARA kelihatan kepada bacaan lain dalam proses yang sama.
   Sebab itu applyLocally = false: hanya nilai muktamad kelihatan.
   Masalah 3: set()/update() permintaan LAIN pada laluan sama membatalkan transaksi yang sedang berjalan (ralat "set").
   SDK hanya memulangkan "set"/"maxretry" bila transaksi itu PASTI TIDAK disimpan, jadi selamat diulang (tiada gandaan).
   Masalah 3b: DUA set()/update() semasa satu transaksi dihantar membuat SDK menggugurkan transaksi itu tanpa jawapan (tergantung
   sehingga masa tamat). Sebab itu tulisan yang BERTINDIH laluan menunggu transaksi itu selesai dahulu (pintu()).
   Masalah 4: ref.get() dalam SDK meninggalkan pendengar anak yang bocor bila bacaan lain berjalan serentak; selepas itu laluan
   tersebut gagal ("listen() called twice") atau tergantung. Sebab itu get() TIDAK digunakan; pasang() menukarnya kepada once(). */
'use strict';
const DIPASANG = Symbol.for('mrk.tx.dipasang'), HAD = 12;
const ulang = (e) => /^(set|maxretry)$|listen\(\) called twice/.test(String(e && e.message));
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
async function cuba(f) {
  for (let i = 1; ; i++) {
    try { return await f(); }
    catch (e) { if (i >= HAD || !ulang(e)) throw e; await tunggu(Math.min(400, 15 * i * i) * (0.5 + Math.random())); }
  }
}
/* Satu transaksi pada satu masa bagi setiap laluan (dalam satu pelayan): tiada perlanggaran sesama sendiri. */
const giliran = new Map();
async function beratur(kunci, f) {
  const dulu = giliran.get(kunci) || Promise.resolve(); let lepas; const kini = new Promise((r) => { lepas = r; }); giliran.set(kunci, kini);
  await dulu;
  aktif.set(kini, kunci);
  try { return await f(); } finally { aktif.delete(kini); lepas(); if (giliran.get(kunci) === kini) giliran.delete(kunci); }
}
const aktif = new Map();                                   // transaksi yang sedang berjalan: janji → laluan
const tindih = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
const menunggu = (laluan) => [...aktif].filter(([, t]) => laluan.some((l) => tindih(l, t))).map(([j]) => j);
/* Tulisan biasa: terus dijalankan, kecuali laluannya bertindih dengan transaksi yang sedang berjalan. */
function pintu(laluan, f) {
  if (!menunggu(laluan).length) return f();
  return (async () => { for (let j; (j = menunggu(laluan)).length;) await Promise.all(j); return f(); })();
}
const url = (ref) => ref.toString().replace(/\/+$/, '');
/* Jika pasang() sudah dijalankan, ulangan berlaku di dalam ref.transaction() sendiri (di bawah lapisan trigger dalaman). */
const lari = (ref, fn) => (ref[DIPASANG] ? ref.transaction(fn, undefined, false) : cuba(() => ref.transaction(fn, undefined, false)));
async function tx(ref, fn) {
  const first = await lari(ref, fn);
  if (first.committed) return first;
  // Batal: pegang pendengar supaya nilai SEBENAR pelayan ada dalam cache, kemudian cuba SEKALI lagi. Batal kali kedua adalah sah.
  let cb; const dengar = new Promise((ok, no) => { cb = ref.on('value', ok, no); });
  try { await dengar; return await lari(ref, fn); }
  finally { ref.off('value', cb); }
}
/** Seperti ref.transaction(fn), tetapi hasil sementara tidak kelihatan kepada bacaan lain (Masalah 2 di atas). */
const sekali = (ref, fn) => lari(ref, fn);
/** Pasang sekali pada pangkalan data: semua ref.transaction() diulang dengan selamat, semua get() menjadi once('value'). */
function pasang(db) {
  const R = Object.getPrototypeOf(db.ref('x')), Q = Object.getPrototypeOf(db.ref('x').orderByKey());
  if (R[DIPASANG]) return db;
  const asal = R.transaction;
  Object.defineProperty(R, DIPASANG, { value: true });
  R.transaction = function (fn, selesai, apply) { return typeof selesai === 'function' ? asal.call(this, fn, selesai, apply) : beratur(url(this), () => cuba(async () => asal.call(this, fn, undefined, apply))); };
  for (const m of ['set', 'update', 'remove', 'setWithPriority']) {
    const tulis = R[m];
    R[m] = function (...a) {
      if (!aktif.size) return tulis.apply(this, a);
      const u = url(this), kunci = m === 'update' && a[0] && typeof a[0] === 'object' ? Object.keys(a[0]).map((k) => u + '/' + k.split('/').filter(Boolean).map(encodeURIComponent).join('/')) : [u];
      return pintu(kunci, () => tulis.apply(this, a));
    };
  }
  Q.get = function () { return this.once('value'); };
  return db;
}
module.exports = { tx, sekali, pasang };
