# Pop up skrin penuh dan maklumat dalaman syarikat

## 1. Pop up skrin penuh (`mrk-alert.js`)
Sebelum ini Vendor hanya mendapat bunyi dan mesej kecil di bawah skrin. Jika app dibuka selepas pesanan masuk, tiada amaran langsung.
Kini semua amaran penting muncul sebagai pop up yang menutup seluruh skrin, di atas semua paparan lain.

| App | Bila pop up muncul | Butang |
|---|---|---|
| Vendor | Setiap pesanan baharu yang belum dijawab, termasuk yang sudah menunggu semasa app dibuka | Terima pesanan · Lihat butiran pesanan · Tutup (jawab kemudian) |
| Customer (jejak) | Rider terima, Rider tiba, barang diambil, pesanan dibatalkan | Lihat jejak pesanan · Tutup |
| Customer (kedai) | Kedai terima, siap, selesai, tolak, batal | OK |
| Admin | Setiap pesanan baharu; SOS Rider | OK / Buka panel Laporan |
| Rider | Sudah ada sebelum ini (`#job`), tidak diubah | — |

- "Terima pesanan" di pop up Vendor menekan butang kad yang sama. Tiada logik pesanan baharu ditambah.
- Pop up hilang sendiri jika pesanan sudah dijawab di peranti lain.
- Beberapa pesanan dibariskan satu demi satu, dengan penunjuk "+N lagi".

## 2. Maklumat dalaman syarikat tidak dipaparkan kepada pengguna
Keputusan Pengasas: pengguna hanya perlu tahu barang dan harga yang perlu dibayar, dikutip atau diterima.

| Tempat | Sebelum | Selepas |
|---|---|---|
| Vendor, kad Ambil Sendiri tunai | "Caj platform MYRIDERKU RM1.00 akan dikunci dari wallet kedai…" | "Kutip tunai RM6.50 daripada pelanggan semasa ambil barang. Wallet kedai dilaraskan secara automatik." |
| Vendor, pratonton harga produk | "100% harga anda · 0% komisen Vendor…" | "Anda terima harga penuh yang anda tetapkan." |
| Rider, sejarah wallet | "Caj platform order tunai", "Bahagian MYRIDERKU produk order" | "Pelarasan order tunai", "Pelarasan produk order" (amaun kekal dipaparkan) |
| Jemput & Promosi (semua peranan) | Kadar 2% / 10% / 5% "diambil daripada bahagian MYRIDERKU" | Tiada kadar; label "Ganjaran penghantaran / kedai / beli-belah" |

- Komen kod dalam halaman awam yang menyebut bahagian syarikat juga dibuang.
- Formula, wallet, settlement dan aliran bayaran tidak diubah. Hanya teks paparan yang berubah.
- Admin masih nampak semua angka.

## 2b. Vendor: dua situasi bayaran tunai
| Situasi | Siapa kutip duit | Pop up Vendor |
|---|---|---|
| Pelanggan ambil sendiri, bayar tunai di kedai | Vendor | "Kutip tunai di kedai", **Kutip daripada pelanggan RM…** (jumlah yang pelanggan bayar) |
| Rider ambil barang untuk dihantar | Rider | "Rider ambil & hantar", "Jangan terima tunai daripada Rider", **Masuk ke wallet kedai RM…** |

Kad pesanan Vendor sudah mengikut dua situasi ini sebelum ini; pop up kini sama.

## 3. Langkah keselamatan: cuba semula bila bacaan pesanan ditolak
- Dahulu, jika bacaan pesanan ditolak sekali (contohnya sesi log masuk belum siap dipulihkan), pendengar terhenti terus dan halaman kekal "Tak dapat membaca order. Cuba lagi."
- Siasatan lanjut menunjukkan kegagalan yang dilihat semasa ujian sebenarnya berpunca daripada perlumbaan dalam skrip ujian (sesi tetamu halaman menindih log masuk e-mel ujian), bukan daripada app. Skrip ujian telah dibaiki supaya menunggu sesi halaman dahulu. Tiada bukti masalah ini berlaku kepada pengguna sebenar.
- Langkah keselamatan tetap ditambah: `RKB.listen` dalam `common.js` mencuba semula sehingga 4 kali (0.7 s, 1.5 s, 3 s dan 5 s), dengan token log masuk disegarkan setiap kali.
- Digunakan di `customer-track.html`, `track.html`, `customer-shop.html` dan `shop.html`.

## Ujian (emulator sahaja, bukan bukti LIVE)
- `alert-ui.emulator.js` (baharu): 8 kes. Setiap kes menyemak bahawa pop up menutup seluruh skrin dan berada paling atas.
- `marketplace-pricing.test.js`: 12/12.
- Regresi UI lain lulus, dengan dua pengecualian yang tiada kaitan dengan perubahan ini:
  - Satu kes Admin Pro gagal kerana ujian dijalankan selepas tengah malam waktu Malaysia, jadi pesanan ujian "hari ini" dikira semalam. `admin-pro.html` tidak diubah.
  - Ujian halaman Customer (`alert-ui`, `trackshare-ui`) kadang-kadang gagal kerana perlumbaan log masuk dalam skrip ujian (lihat bahagian 3). Skrip ujian telah dibaiki.
