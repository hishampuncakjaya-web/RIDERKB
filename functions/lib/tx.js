/* Transaksi RTDB yang tahan cache basi.
   Masalah: Admin SDK menjalankan fungsi transaksi dahulu pada salinan CACHE tempatan. Jika cache basi dan fungsi
   memulangkan undefined (batal kerana prasyarat gagal), transaksi batal TANPA menyemak pelayan. Instance Cloud Functions
   digunakan semula, jadi cache boleh kekal antara panggilan (cth. Vendor tekan "siap" kemudian "selesai").
   Masalah 2: semasa menunggu pelayan, hasil SEMENTARA (termasuk null daripada panggilan pertama) kelihatan kepada bacaan lain
   dalam proses yang sama, cth. dua permintaan serentak pada satu instans. Sebab itu applyLocally = false: hanya nilai muktamad kelihatan.
   Penyelesaian: jika batal, baca nilai sebenar dari pelayan (ref.get()) dan cuba SEKALI lagi. Batal kali kedua adalah sah. */
'use strict';
async function tx(ref, fn) {
  const first = await ref.transaction(fn, undefined, false);
  if (first.committed) return first;
  await ref.get();                       // kemas kini cache daripada pelayan
  return ref.transaction(fn, undefined, false);
}
/** Seperti ref.transaction(fn), tetapi hasil sementara tidak kelihatan kepada bacaan lain (Masalah 2 di atas). */
const sekali = (ref, fn) => ref.transaction(fn, undefined, false);
module.exports = { tx, sekali };
