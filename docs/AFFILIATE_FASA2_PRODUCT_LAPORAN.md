# MYRIDERKU Affiliate — Fasa 2: Product Affiliate

Status: **dibina dan diuji dalam emulator sahaja**. Ia belum LIVE. Ia hanya LIVE selepas backend digabungkan ke `main` (dengan kelulusan Pengasas) dan Tuan menjalankan skrip deploy di Cloud Shell.

## Ringkasan
- Vendor memilih produk yang ingin dipromosikan dan menetapkan komisen sendiri. Pilihannya 0 (tidak menyertai), 5, 10, 15, 20, 25 atau 30 peratus daripada **harga Vendor**.
- Affiliate membuka tab **Produk** di halaman MYRIDERKU Affiliate. Setiap produk menunjukkan "Komisen anda RMx seunit" dalam RM, bukan peratus. Butang **Kongsi** menghasilkan pautan produk yang membawa kod Affiliate.
- Pembeli yang membuka pautan itu dibawa terus ke produk, dan produk itu ditonjolkan. Kod Affiliate diingati selama 7 hari, **untuk kedai itu sahaja**.
- **Harga pembeli tidak berubah.**

## Aliran wang (tiada kerugian kepada sesiapa)

| Peringkat | Apa berlaku |
|---|---|
| Pesanan dibuat | Pelayan menyemak kod dan menyimpan kadar semasa (snapshot) dalam `od.paff` dan `paffOrders/{orderId}`. Kadar yang ditukar kemudian tidak menjejaskan pesanan lama. |
| Pesanan selesai | Ganjaran `product_aff` direkod sebagai **pending**. Tiada wang bergerak. |
| Admin **lulus** | Wallet Vendor ditolak (`vendor_aff_fee`) dan wallet Affiliate ditambah, dengan jumlah yang sama. |
| Admin **tolak** | Tiada caj kepada Vendor. |
| Pesanan direfund | Ganjaran yang belum dibayar dibalikkan secara automatik. Ganjaran yang sudah dibayar dibenderakan untuk semakan Admin (aliran Fasa 1). |

- MYRIDERKU tidak membayar komisen produk. Markup, caj dan formula 79/19/2 **tidak diubah**.
- Vendor membayar hanya bila jualan benar-benar berlaku dan diluluskan Admin, kerana ia jualan tambahan yang dibawa oleh Affiliate.

## Kawalan penipuan
- Kod milik Vendor sendiri diabaikan.
- Kod palsu atau tidak aktif diabaikan, termasuk kod Affiliate yang ditahan kerana penipuan.
- Pembelian oleh Affiliate sendiri ditanda **"beli sendiri"** di Admin Kewangan untuk keputusan Admin.
- Kelulusan berganda ditolak (idempotent).
- Rekod `paffOrders` hanya boleh dibaca dan ditulis oleh pelayan.

## Fail diubah
- Backend:
  - `functions/marketplace.js`: semak kod dan snapshot.
  - `functions/settle.js`: rekod pending.
  - `functions/pembimbing.js`: `recordProductAff`, caj Vendor semasa lulus, `affiliateProducts`.
  - `functions/index.js`: callable `affiliateProducts`, menjadikan jumlah callable 90.
- Frontend:
  - `vendor.html`: pilihan komisen, label "🤝 Affiliate x%", nota pada pesanan.
  - `pembimbing.html`: tab Produk.
  - `customer-shop.html`: pautan produk dan kod.
  - `admin-kewangan.html` dan `admin-pro.html`: label.
  - `wallet-history.js`.
  - `v81-callables.js` (v=114) dan `sw.js` (cache v96-96).

## Ujian (emulator sahaja, bukan bukti LIVE)

| Suite | Keputusan |
|---|---|
| v93-journey | 70/70, termasuk ujian PRODUCT AFFILIATE baharu |
| promo-ui | 11/11, termasuk 3 ujian pelayar baharu: Vendor tetapkan 10%, Affiliate kongsi, pembeli buka pautan |
| marketplace-pricing | 12/12 |
| promo | 7/7 |
| features | 11/11 |
| adminpro | 9/9 |
| kyc | 9/9 |
| ui-e2e | 44/44 |
| adminpro-ui | 25/25 |
| sound-ui | 14/14 |
| alert-ui | 8/8 |
| customer-auth-ui | 12/12 |
| vendor-form-ui | 7/7 |
| kyc-ui | 6/6 |
| smoke | LULUS |

## Belum dibuat (perlu keputusan Pengasas)
- Sumber 2% Rider Affiliate (dokumen V1.1 berbeza dengan sistem semasa).
- Video Affiliate (cadangan: pautan TikTok/YouTube bertanda, kos sifar).
