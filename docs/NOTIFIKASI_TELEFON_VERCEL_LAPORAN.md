# Notifikasi Telefon: Rider, Vendor, Customer, Admin (backend Vercel)

## Punca masalah
Notifikasi pesanan dicetus oleh fungsi pencetus RTDB (`pushOnOrder`, `pushOnDispatch`, `pushOnVorder`).
Backend LIVE kini di Vercel, dan Vercel hanya menjalankan callable, HTTP dan cron. Pencetus RTDB tidak pernah berjalan di sana, jadi tiada notifikasi telefon dihantar.

## Penyelesaian
- `functions/lib/inline-triggers.js` membalut setiap fungsi (callable, HTTP, cron) apabila `VERCEL=1`.
  - Nod pesanan dalam permintaan (`orderId`) dibaca sebelum fungsi berjalan.
  - Tulisan ke `orders/*`, `dispatch/*` dan `vorders/*/*` dipantau.
  - Selepas fungsi selesai, pengendali yang sama seperti pencetus dipanggil dengan nilai sebelum dan selepas.
- Push gagal atau lambat tidak pernah menggagalkan fungsi asal (had masa 8 saat, tiada ralat dibaling).
- Di Firebase Functions, modul ini tidak aktif kerana pencetus sebenar masih digunakan. Tiada notifikasi berganda.
- Formula komisen, wallet, settlement dan aliran pembayaran tidak diubah.
  - Satu perubahan kecil: `createCustomerOrder` kini menunggu tawaran Rider selesai ditulis sebelum menjawab. Di Vercel, kerja selepas jawapan boleh terhenti. Ralat tawaran masih tidak menggagalkan pesanan.

## Siapa dapat apa
| Penerima | Bila |
|---|---|
| Rider | Tawaran pesanan baharu berhampiran (calon dispatch); pesanan yang diterima dibatalkan |
| Vendor | Pesanan kedai baharu; pesanan dibatalkan |
| Customer | Rider terima, tiba, ambil, selesai, batal; kedai terima, siap, tolak, selesai |
| Admin | Pesanan baharu; pesanan kedai baharu; mesej Chat Sokongan; resit bayaran baharu; permohonan pengeluaran |

- Customer kini mendaftar telefon di `customer.html` dan `customer-shop.html` selepas log masuk. Sebelum ini hanya di halaman jejak.
- Had: 80 push sehari bagi setiap pengguna. Admin mempunyai had berasingan bagi setiap jenis notifikasi.

## Tetapan sekali sahaja (Admin)
1. Firebase Console › Project settings › Cloud Messaging › Web Push certificates › **Generate key pair**. Salin kunci itu.
2. Admin › Komuniti › bahagian Notifikasi Push › tampal kunci › Simpan.
3. Admin › Kunci Ciri › hidupkan **pushTelefon**.
4. Setiap pengguna menekan "Benarkan" apabila telefon bertanya tentang notifikasi.
5. Admin › Komuniti › Daftar peranti ini › Hantar ujian.

## Ujian (emulator sahaja, bukan bukti LIVE)
| Ujian | Keputusan |
|---|---|
| `inline-push.test.js` (baharu) | 9/9 |
| `push.test.js` | 11/11 |
| `support.test.js` | 14/14 |
| `v93-journey.test.js` (biasa dan dengan mod sebaris aktif) | 66/66 |
| `k1pay.test.js` (biasa dan dengan mod sebaris aktif) | 16/16 |
| `custguard.test.js` | 9/9 |

Notifikasi sebenar ke telefon hanya boleh disahkan di LIVE, selepas deploy dan tetapan di atas.
