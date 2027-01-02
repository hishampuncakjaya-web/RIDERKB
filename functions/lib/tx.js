/* Transaksi RTDB yang tahan cache basi.
   Masalah: Admin SDK menjalankan fungsi transaksi dahulu pada salinan CACHE tempatan. Jika cache basi dan fungsi
   memulangkan undefined (batal kerana prasyarat gagal), transaksi batal TANPA menyemak pelayan. Instance Cloud Functions
   digunakan semula, jadi cache boleh kekal antara panggilan (cth. Vendor tekan "siap" kemudian "selesai").
   Penyelesaian: jika batal, baca nilai sebenar dari pelayan (ref.get()) dan cuba SEKALI lagi. Batal kali kedua adalah sah. */
'use strict';
async function tx(ref, fn) {
  const first = await ref.transaction(fn);
  if (first.committed) return first;
  await ref.get();                       // kemas kini cache daripada pelayan
  return ref.transaction(fn);
}
module.exports = { tx };
