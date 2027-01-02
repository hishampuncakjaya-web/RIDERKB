# MYRIDERKU Affiliate — Fasa 1 (Laporan)

Status: **dibina dan diuji dalam emulator sahaja.** Belum deploy, belum terbukti di LIVE.

Rujukan: Master Dokumen MYRIDERKU Affiliate V1.1 (draf Pengasas).

## Prinsip yang dipegang
- **Tiada formula wang diubah.** 79/19/2 (79/21/0 tanpa Affiliate), 10% Vendor, 5% Customer, had 15% — semuanya kekal.
- 2% penghantaran **kekal** kepada Affiliate pelanggan seperti sedia ada, supaya tiada peserta lama kehilangan pendapatan. Isu pemindahan 2% kepada "Rider Affiliate" (dokumen seksyen 7) ditangguhkan sehingga audit.
- Data, kod jemputan, ID, rekod referral dan sejarah ganjaran **tidak dipadam atau diubah**. Hanya nama paparan bertukar.

## Apa yang berubah
1. **Nama baharu:** "Program Pembimbing" → **MYRIDERKU Affiliate** di semua app (Customer, Rider, Vendor, Komuniti, Admin). Menu "Jemput & Promosi" → "Affiliate". Tagline: *Bina rangkaian. Jana pendapatan. Berkembang bersama.* Lencana Komuniti juga bertukar nama (Affiliate, Affiliate 10 Jemputan, Affiliate Aktif, Affiliate Minggu Ini).
2. **Dashboard ikut kategori** (halaman Affiliate → tab Ganjaran):
   - Bilangan rakan dijemput: pelanggan, rider, kedai.
   - Pendapatan berasingan: Pelanggan · beli-belah, Pelanggan · penghantaran, Kedai (Vendor) — dibayar, menunggu, dibalikkan.
   - Hanya jumlah RM. **Tiada kadar atau bahagian syarikat dipaparkan.**
   - Rider Affiliate dan Product Affiliate tidak dipaparkan kerana belum wujud (tiada data palsu).
3. **Pembalikan ganjaran bila refund** (dokumen seksyen 13):
   - Bila Admin merekod refund, ganjaran Affiliate bagi pesanan itu yang belum dibayar ditanda **Dibalikkan** dan tidak boleh diluluskan lagi.
   - Ganjaran yang **sudah** masuk wallet **tidak** ditolak automatik (tiada potongan senyap). Admin dapat bendera "Ganjaran sudah dibayar, kemudian pesanan direfund" untuk keputusan.
   - Logik refund sedia ada tidak diubah.

## Belum dibuat (fasa seterusnya, perlu kelulusan Pengasas)
- **Rider Affiliate 2%** — perlu keputusan sumber 2% (kini untuk Affiliate pelanggan atas penghantaran).
- **Product Affiliate** — vendor tetapkan kadar setiap produk, dibiayai vendor. Mengubah penyelesaian wang vendor, jadi perlu kelulusan khas.
- **MYRIDERKU Video** — cadangan: mula dengan pautan TikTok/YouTube/Facebook ditag pada produk (kos sifar), bukan muat naik video.

## Ujian (emulator sahaja)
| Ujian | Keputusan |
|---|---|
| v93-journey (termasuk ujian baharu pembalikan + dashboard kategori) | 69/69 |
| social / social2 / social3 | 15/15, 9/9, 8/8 |
| grow / promo / marketplace-pricing | 15/15, 7/7, 12/12 |
| adminpro / kyc / features | 9/9, 9/9, 11/11 |
| ui-e2e / promo-ui / adminpro-ui / kyc-ui | 44/44, 8/8, 25/25, 6/6 |
