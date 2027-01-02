# Audit Kewangan & Status Pesanan MYRIDERKU (28 Dis 2026)

**Skop:** baca kod dan uji pada emulator sahaja. Tiada perubahan pada kod LIVE, Firebase Database atau Security Rules. Kod `index.js`, `settle.js`, `payments.js`, `k1pay.js` dan `marketplace.js` dalam repo ini sama dengan repo backend.

**Had audit:**
- Screenshot Order History tidak diterima, dan perkataan COMPLETED / REJECTED / CANCELLED tidak ditemui sebagai label status pesanan dalam kod Admin. Nombor dalam screenshot itu belum disemak.
- Data LIVE tidak dapat dibaca. Laporan ini membuktikan apa yang **boleh** berlaku, bukan berapa kali ia **sudah** berlaku.
- Dua tetapan LIVE belum diketahui: sama ada formula Pengasas sudah AKTIF, dan sama ada wallet Vendor automatik (`autoApplyWallet`) HIDUP.

## 1. Penemuan mengikut 10 perkara

| # | Perkara | Keputusan |
|---|---|---|
| 1 | Pengiraan jumlah, kedai, hantaran, markup | **Betul.** Contoh COD: barang 10 + markup 1 + hantar 5 = 16. Kedai 10.00, Rider 3.95, MYRIDERKU 2.05 |
| 2 | Formula B | **Betul** jika formula sudah diaktifkan. Jika belum, Rider dikira 80% dan tiada rekod ledger bagi komisen |
| 3 | Pembundaran RM5 | **Betul.** 3.95 / 0.95 / 0.10, atau 3.95 / 1.05. 120,000 pecahan diuji (RM0.01–RM300), tiada yang lari 1 sen |
| 4 | Beza status | **Sebahagian.** Lihat bahagian 2 |
| 5 | Ditolak/dibatal bukan jualan | **Betul** dalam ledger, Admin, Vendor dan Rider |
| 6 | Kaedah lawan status bayaran | **Sebahagian.** Dalam data berasingan (`pay` dan `paymentStatus`), tetapi senarai pesanan dan CSV Admin tidak memaparkannya (M7) |
| 7 | Online belum bayar tiada pendapatan | **Betul** dalam aliran biasa. **Gagal** jika Admin menugaskan Rider secara manual (M2) |
| 8 | Tunai ditolak bukan wang diterima | **Betul.** Tiada rekod dibuat |
| 9 | Rekod berganda | Ledger **selamat**: penyelesaian diulang 5 kali serentak, satu rekod sahaja. **Bayaran Vendor boleh berganda** (M3) |
| 10 | Sumber laporan sama | **Tidak.** Lihat M5 dan M6 |

## 2. Maksud status

| Status | Nama dalam sistem | Bila | Kesan wang |
|---|---|---|---|
| COMPLETED | `selesai` | Rider/kedai menamatkan pesanan | Komisen dan bayaran direkod |
| REJECTED | `ditolak` | Kedai menolak sebelum menerima | Tiada, kecuali jika pelanggan sudah membayar (M1) |
| CANCELLED | `batal` | Pelanggan, kedai, Admin atau sistem membatalkan | Tiada, kecuali jika pelanggan sudah membayar (M1) |

Pembatalan pelanggan pada pesanan kedai tidak menyimpan `cancelledBy`. KPI "batal hari ini" tidak mengira pesanan kedai yang dibatal atau ditolak.

## 3. Kesalahan yang ditemui

Lajur "Bukti": **Emulator** = berlaku apabila fungsi sebenar dijalankan. **Kod** = disahkan melalui bacaan kod sahaja.

| Kod | Tahap | Kesalahan | Siapa rugi | Fail dan fungsi | Bukti |
|---|---|---|---|---|---|
| **M1** | TINGGI | Pelanggan membayar, bayaran disahkan, kemudian pelanggan batal atau kedai tolak. Pesanan ditutup tetapi **tidak masuk senarai "Bayaran perlu dipulangkan"** dan tiada amaran pemulangan | Pelanggan | `customer.js` customerCancelOrder; `operasi.js` batal; `marketplace.js` cancelMarketplaceOrder; `index.js` updateVendorOrderStatus (reject dan cancel). Senarai hanya diisi oleh `payments.js` flagRefund | Emulator (batal pelanggan pada tempahan, tolak kedai); Kod (dua laluan lain) |
| **M2** | TINGGI | Admin "Tugaskan rider" pada pesanan online **belum bayar** melepasi semakan. Selepas selesai, sistem merekod "tunai dikutip RM5" dan menolak komisen RM1.05 dari wallet Rider, walaupun tiada bayaran | Rider, MYRIDERKU | `admin.html` `#list.onchange` (assign); `settle.js` settleDelivery (online belum bayar dianggap tunai) | Emulator |
| **M3** | TINGGI | Wallet Vendor sudah dikredit RM10, tetapi Admin "Kira bayaran" dan app Vendor masih memaparkan RM10 "belum dibayar". Jika Admin pindahkan wang, **Vendor dibayar dua kali** | MYRIDERKU | `admin.html` vUnpaid, butang 💸; `vendor.html` paintSales | Emulator (COD dan online dengan wallet auto HIDUP) |
| **M4** | TINGGI | Admin menukar status pesanan melalui menu pilihan. Status berubah terus dalam database tanpa penyelesaian: tiada komisen, tiada bayaran, dan wang Rider **kekal terkunci** | Rider, kedai, MYRIDERKU | `admin.html` `#list.onchange` (status); butang Padam juga tidak menyemak wang | Emulator (selesai dan batal); Kod (padam) |
| **M5** | SEDERHANA | Satu jualan COD muncul dua kali dalam ringkasan ledger (`vendor_sale` dan `vendor_cod_sale`). Wallet betul, laporan nampak berganda | Laporan | `settle.js` settleMarketplace, adminLedgerSummary | Emulator |
| **M6** | SEDERHANA | Laporan berlainan sumber: Dashboard guna ledger dan tarikh selesai; `admin.html` guna anggaran pesanan dan tarikh dibuat, serta tidak menolak 2% Pembimbing; Vendor kira dari pesanan. Markup juga tidak masuk pendapatan sehingga kedai menekan Selesai, walaupun wallet Rider sudah ditolak | Laporan | `adminpro.js` adminOverview; `admin.html` stats; `common.js` platCut; `vendor.html` calc | Emulator (markup); Kod (lain-lain) |
| **M7** | SEDERHANA | Senarai pesanan dan CSV Admin tidak memaparkan kaedah bayaran, status bayaran atau siapa yang membatalkan | Admin tersalah tafsir | `admin.html` render, `#csv` | Kod |
| **M8** | SEDERHANA | Jika server terputus sejurus selepas topup ditanda "paid", wallet tidak dikredit, webhook ulangan diabaikan dan tiada amaran. Jarang, tetapi wang pengguna tersangkut | Rider, kedai | `payments.js` markPaid, adminReconcilePayments (hanya menyemak `pending`) | Emulator (tiada amaran); Kod (punca) |
| **M9** | RENDAH | Jika penyelesaian gagal selepas pesanan selesai, ralat hanya ditulis dalam log dan tidak dicuba semula automatik | Rider, kedai, MYRIDERKU | `index.js` riderUpdateOrderStatus, updateVendorOrderStatus | Kod |

Penjaga Tersekat boleh mengesan kunci wallet M4 selepas pesanan ditutup, tetapi tidak melepaskannya.

## 4. Cadangan pembaikan

**Status 28 Dis 2026: M1, M2, M3 dan M4 sudah dibina dan lulus ujian emulator di cawangan kerja. Kini LIVE (backend 8fc4ebd, v96-547), tetapi belum diuji dengan pesanan sebenar.** M8 dan M9: amaran (baca sahaja) sudah dibina dalam Penjaga Tersekat, LIVE (v96-572). M5 dan M7 dibina (v96-573). M6 sebahagian: kad dan CSV Admin kini guna rekod settlement jika ada; app Vendor sudah guna tarikh selesai. Kedai terlupa tekan Selesai: suis `selesaiKedaiAuto` (lalai MATI, v96-574) menyelesaikan pesanan 2 jam selepas dihantar.

| Kod | Apa yang dibina | Fail |
|---|---|---|
| M1 | Pesanan berbayar yang batal/ditolak masuk "Bayaran perlu dipulangkan" sekali sahaja (Transfer/QR dan FPX). Kredit, E-baucar dan Tolong Belikan dikecualikan kerana pulang sendiri. Sapuan harian menangkap yang terlepas | `payments.js` semakPulang, sapuPulang |
| M2 | Online belum bayar tidak lagi dikira tunai. Pesanan ditandakan, Admin diberitahu, dan upah masuk selepas bayaran sah | `settle.js`, `penjaga.js` |
| M3 | Hanya jualan yang tiada laluan wallet dikira "belum dibayar". Admin dan Vendor guna kiraan yang sama | `mrk-baki-kedai.js` |
| M4 | Tugas Rider, tukar status dan padam melalui server: baki dikunci/dilepaskan, komisen dikira sekali, pemulangan dibuat dan tindakan diaudit | `adminpesanan.js`, `admin.html` |
| **M10** (ditemui semasa membina) | TINGGI. Pesanan kedai dibayar **online** dan dihantar Rider: Rider ditolak RM1.05 dan tidak dibayar upah RM3.95, kerana bayaran direkod pada pesanan kedai, bukan pesanan penghantaran. Dibaiki | `settle.js` settleDelivery |

**Had:** Firebase Rules tidak diubah, jadi akaun Admin masih mempunyai kebenaran menulis terus ke `orders`. Paparan Admin baharu tidak lagi menggunakannya. Kes lama sebelum pembaikan tidak disentuh.

Cadangan asal:

Tiada cadangan di bawah mengubah kadar 79/19/2, harga atau markup.

1. **M1:** apabila pesanan yang sudah dibayar dibatal atau ditolak, masukkan automatik ke senarai "Bayaran perlu dipulangkan" dan maklumkan Admin. Admin masih memindahkan wang sendiri. E-baucar dan kredit yang sudah pulang automatik mesti dikecualikan supaya tidak dipulangkan dua kali.
2. **M2:** sekat tugasan Rider pada pesanan belum bayar. `settle.js` tidak lagi menganggap online belum bayar sebagai tunai.
3. **M4:** ganti tulisan terus dengan fungsi server yang melepaskan kunci dan menjalankan penyelesaian. Padam disekat jika ada wang terlibat.
4. **M3:** "Kira bayaran" menolak jualan yang sudah masuk wallet. Satu jualan, satu laluan bayaran.
5. **M8 dan M9:** semakan harian mencari bayaran tanpa rekod wallet dan pesanan selesai tanpa penyelesaian, kemudian memberi amaran.
6. **M5, M6 dan M7:** semua laporan guna ledger dan tarikh selesai. Tambah lajur kaedah bayaran, status bayaran dan punca batal.

**Semakan data lama (baca sahaja):** cari pesanan dibayar tetapi batal/ditolak, Vendor yang menerima wallet dan bayaran manual, wallet terkunci tanpa pesanan aktif, dan topup tanpa kredit. Pembetulan wang dibuat satu demi satu selepas Pengasas menyemak.

## 5. Ujian

**Sudah dijalankan (emulator, bukan bukti LIVE):**
- `functions/tests/audit-status-wang.semak.js`: 7 semakan betul, 10 menunjukkan masalah (M1–M5, sebahagian M6, dan M8).
- `k1pay.test.js` 16/16 dan `audit-wang.test.js` 5/5.
- Selepas pembaikan: `wang-selamat.test.js` (M1–M4 dan M10) lulus semua. `audit-status-wang.semak.js` kini menunjukkan 3 masalah yang tinggal (M5, M6, M8).

**Perlu dijalankan selepas pembaikan:**
1. Batal/tolak selepas bayar, bagi Transfer/QR, FPX, e-baucar dan kredit: masuk senarai tepat sekali.
2. Tugasan manual pada pesanan belum bayar: ditolak.
3. Admin ubah status ke selesai/batal pada pesanan tunai, online dan kedai: kunci dilepaskan dan penyelesaian berlaku sekali.
4. Vendor yang sudah dikredit: "belum dibayar" menjadi RM0.
5. Server terputus di setiap langkah bayaran: pulih tanpa kredit berganda.
6. Jumlah Admin, Vendor dan Rider bagi hari yang sama: sepadan hingga 1 sen.
7. Pada telefon sebenar: satu pesanan tunai kecil dan satu pesanan online kecil, dari mula hingga selesai.
