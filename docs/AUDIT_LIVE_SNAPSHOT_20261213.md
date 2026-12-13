# Audit snapshot LIVE (13 Dis 2026)

Sumber: branch `live-snapshot`, fail `myriderku-live-awam.zip`. Ia disalin daripada Firebase Hosting
versi `sites/riderkb-fe7e1/versions/8db7118edad91bc5`: 71/71 fail, tanpa `_rules-live.json`.
Versi ini dibina pada 9 Dis 2026 dan dilepaskan ke LIVE pada 12 Dis 2026, jam 19:36 waktu Malaysia.
Audit ini baca sahaja. Tiada apa-apa yang di-deploy.

## Punca ralat "Firebase Storage belum diaktifkan"
- `vendor.html` LIVE, baris 432–466, fungsi `uploadProductImage`:
  1. Fungsi ini cuba Cloudinary dahulu, tetapi hanya jika `cloudinary-config.js` sudah diisi.
     Dalam LIVE, fail itu masih placeholder (`YOUR_CLOUD_NAME` / `YOUR_UNSIGNED_PRESET`), jadi langkah ini dilangkau.
  2. Fungsi itu kemudian guna Firebase Storage, iaitu `vendorProducts/{uid}/{id}.webp` dalam bucket
     `riderkb-fe7e1.firebasestorage.app`.
  3. Bucket itu tidak wujud: semakan memberi 404, sama juga untuk `riderkb-fe7e1.appspot.com`.
     Akibatnya Storage memulangkan ralat bucket/unknown, dan kod memaparkan ayat ralat tersebut.
- Dalam versi ini, gambar dimuat naik **sebelum** produk disimpan. Bila upload gagal, keseluruhan simpanan
  dibatalkan, termasuk nama dan harga produk.

## Gambar lama (contoh: Chicken chop)
- Versi LIVE ini tidak boleh menyimpan gambar produk baharu langsung. Jadi gambar yang sudah ada
  mesti disimpan oleh versi lebih awal, sebelum 12 Dis 19:36.
- Versi LIVE yang sama masih menyimpan foto lain sebagai Base64 terus dalam RTDB:
  - `RKB.compressImg`, untuk QR Admin;
  - bukti foto rider di `proofs/` dan `proofsP/`.
- Ini menunjukkan versi lama berkemungkinan besar menyimpan gambar produk sebagai Base64 dalam
  `vmenu/.../img`. Itulah sebabnya ia "percuma" dan tidak perlukan Storage.
- **Belum disahkan.** Untuk sahkan, buka Firebase Console → Realtime Database →
  `vmenu/{uidVendor}/{idProduk}/img/0`:
  - jika bermula `data:image/...`, ia Base64;
  - jika bermula `https://...`, ia URL luar.
- Arahan Pengasas melarang Base64 dalam RTDB. Maka cara lama itu tidak boleh dipulihkan.

## Perbezaan utama LIVE berbanding V93 (branch kerja)
| Perkara | LIVE | V93 |
|---|---|---|
| Upload gambar | Storage (tiada bucket), atau Cloudinary unsigned | Cloudinary **signed** melalui Functions (`productImageSign` / `productImagesSet`) |
| Firebase Functions | Tiada | Diperlukan; tidak boleh deploy di pelan Spark |
| Aliran Marketplace | Rider boleh ambil barang sebelum kedai sahkan item | Rider hanya boleh ambil selepas kedai tanda item satu persatu dan tanda Siap; kedai tidak boleh batal selepas barang diambil |

## Pilihan pembaikan (perlu keputusan Pengasas)
- **A.** Bayar prabayar Google Cloud, kemudian deploy V93 penuh.
  Ikut arahan: signed upload, rahsia hanya di backend.
- **B.** Isi `cloudinary-config.js` LIVE dengan Cloudinary **unsigned preset** (deploy Hosting sahaja).
  Ini percanggahan dengan arahan "signed upload". Belum diluluskan. Tidak dibina.
- Mengaktifkan Firebase Storage juga memerlukan pelan Blaze (berbayar), jadi ia tidak menyelesaikan
  masalah bil.

## Penemuan 2: backend LIVE berjalan di Vercel, bukan Firebase Functions
Semakan Cloud Shell pada 13 Dis 2026:
- `gcloud functions list` memulangkan **kosong**. Tiada satu pun Cloud Function di projek ini.
- `billingEnabled: false`.

Dalam kod LIVE:
- `firebase-config.js` menetapkan `apiUrl` kepada `https://myriderku-api.vercel.app`.
- `common.js` dan `v81-callables.js` menghantar semua 33 panggilan backend sebagai
  `POST {apiUrl}/api/call?fn=<nama>`, bersama token Firebase dalam header `Authorization: Bearer`.
- Itulah sebabnya LIVE boleh berjalan walaupun projek berada di pelan Spark.

Repo `myriderku-backend` (private) **bukan** kod backend tersebut:
- ia hanya demo Express/Firestore;
- ia tiada laluan `/api/call`.

Kod sumber `myriderku-api.vercel.app` belum ditemui dalam GitHub.

Implikasi:
- V93 boleh dilancarkan **tanpa bil Google** dengan menjalankan backend V93 di Vercel, mengikut seni bina
  LIVE sedia ada dan menggunakan RTDB yang sama.
- Sebelum itu, beberapa perkara perlu dipastikan:
  1. kod sumber API Vercel semasa, supaya 17 fungsi LIVE yang tiada dalam V93 tidak hilang;
  2. akses ke projek Vercel;
  3. trigger RTDB dan tugas berjadual V93 mesti diganti, kerana Vercel tiada trigger RTDB.
- Terma pelan Vercel Hobby (percuma) adalah untuk kegunaan bukan komersial. Ini perlu diambil kira oleh Pengasas.

## Penemuan 3: kod API Vercel (branch `live-api` dalam repo private `myriderku-backend`)
Isi ZIP:
- `MYRIDERKU_V100_STATUS_SYNC_FIXED/myriderku-api`, iaitu salinan API LIVE V100 / V99.1, bertarikh 22–25 Nov;
- `MYRIDERKU_V106_FIX`, iaitu kerja V106 Fasa 1 (11 Dis), bertanda "TIADA deploy".

Seni bina API:
- `api/call.js` memuatkan `functions/index.js` yang ditulis gaya Firebase Functions.
- `lib/functions-shim.js` menyediakan pengganti untuk `onCall`, `HttpsError` dan `defineSecret`.
- Panggilan berjadual `processExpiredOffers` dicetuskan oleh penjadual luaran (cron-job.org) dengan `CRON_SECRET`.

Fungsi yang dipanggil oleh frontend LIVE, dibandingkan antara versi:
- **Tiada dalam V100, V106 mahupun V93 (11 fungsi):**
  `submitPaymentProof`, `adminGetPaymentProof`, `adminListPendingPayments`, `adminRejectPaymentProof`,
  `adminSavePaymentSettings`, `adminIndexLegacyPayments`, `adminRebuildViews`, `customerGetOrder`,
  `getCodPolicy`, `getShopMenu`, `vendorListOrders`.
  Frontend "K1" (9 Dis) memanggil fungsi-fungsi ini. Deploy Vercel 9 Dis mungkin datang daripada folder lain
  yang belum ditemui. Ini perlu disahkan.
- **Ada dalam V100 tetapi tiada dalam V93 (6 fungsi):**
  `adminAssignRider`, `adminCancelOrder`, `adminVerifyManualPayment`, `getDispatchHistory`,
  `processExpiredOffers`, `rejectOrderOffer`.
