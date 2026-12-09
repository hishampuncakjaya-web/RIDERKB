# MYRIDERKU — Laporan Audit Menyeluruh (Customer App)

Tarikh audit: 9 Disember 2026
Repository: `hishampuncakjaya-web/RIDERKB`
Baseline: `main` @ `5f89629` ("Add Royal Yellow theme to Customer App")
Branch kerja: `claude/myriderku-customer-app-30q7uj`
Kaedah: semakan statik kod sumber, konfigurasi dan dokumen dalam repository. **Tiada akses ke Firebase Console, Rules produksi, log Cloud Functions atau data LIVE.** Semua kenyataan tentang "LIVE" di bawah ialah inferens daripada repository dan mesti disahkan oleh Pengasas di Firebase Console.

---

## 1. Ringkasan eksekutif

| # | Penemuan | Tahap |
|---|---|---|
| K1 | `database.rules.json` (fail yang dirujuk `firebase.json` untuk deploy) ialah `.read: true, .write: true` — pangkalan data terbuka sepenuhnya. Jika ini Rules yang aktif, sesiapa sahaja boleh membaca semua data Customer/Rider/Vendor dan menulis wallet, status pesanan dan harga. | **KRITIKAL** |
| K2 | Kod backend dalam repo (`index.js` di root) **tidak sepadan** dengan frontend. Frontend memanggil `createMarketplaceOrder`, `cancelMarketplaceOrder`, `customerCancelOrder`, `riderLocation`, `riderSaveProof` — tiada dalam `index.js` dan tiada dalam `v81-callables.js`. README V90/V91 menyatakan fungsi ini wujud dalam `functions/index.js`, tetapi folder `functions/` **tiada** dalam repo. Sumber backend yang sedang deployed tidak dapat dipastikan. | **KRITIKAL** |
| K3 | Formula kewangan dalam kod ≠ formula yang dinyatakan Pengasas. Kod: Rider 80% / Dana Operasi 20% (`riderPay = price × 0.80`), dan caj hujan + caj kereta **dimasukkan** ke dalam `price` lalu dipotong 20%. Arahan Pengasas: Rider 79%, MYRIDERKU 19%/21%, Pembimbing 2%, Tip & Caj Hujan 100% Rider dan **berasingan** daripada komisen. | **KRITIKAL (kewangan)** |
| K4 | `firebase-rules.json`: `orders/$id` `.read: "auth != null"` — mana-mana pengguna anonymous boleh membaca mana-mana pesanan (nama, alamat, koordinat) jika tahu ID. | TINGGI |
| K5 | Program Pembimbing (rujukan): **tiada langsung** dalam backend, Rules atau data model. Hanya tile statik "Referral Rewards" dalam `rewards.html`. | TINGGI (skop) |
| K6 | Pembayaran dalam talian: tiada integrasi FPX / Maybank QRPayBiz / E-Wallet. Pilihan "online" sedia ada = transfer manual / QR statik. V83 hanya spesifikasi + stub fail-closed. | TINGGI (skop) |
| K7 | Identiti Customer: kod sedia ada = Anonymous Auth + (pilihan) WhatsApp OTP. Reka bentuk baharu = E-mel + Kata Laluan + Google/Apple. `createCustomerOrder` dalam repo masih **mewajibkan** `phoneVerified === true` (V82), manakala README V91.1 kata syarat ini telah dibuang. | TINGGI (keputusan) |
| K8 | `vapidKey` kosong → push notification (FCM) tidak aktif. `appCheckKey` kosong → App Check tidak aktif. | SEDERHANA |
| K9 | `customer-track.html` menulis `orders/{id}/rating` terus dari klien (bukan callable). | SEDERHANA |
| K10 | Repo bercampur: arkib ZIP 3.8 MB ×2, >60 fail README/RELEASE, 20+ fail CSS bertindan (v37…v87), fail kosong `testfile`. Sukar diaudit dan risiko deploy fail salah. | SEDERHANA |
| K11 | `firebase-config.js` mengandungi Firebase Web API key — ini **bukan rahsia** (reka bentuk Firebase), tetapi keselamatan bergantung sepenuhnya pada Rules (rujuk K1). Tiada secret pelayan ditemui dalam fail browser. Secret WhatsApp menggunakan `defineSecret` (betul). | INFO |

**Status kesediaan LIVE Customer App: TIDAK SEDIA.** K1–K3 menyekat release.

---

## 2. Inventori fail Customer yang sedang digunakan

| Fail | Saiz | Peranan |
|---|---|---|
| `customer.html` | 67 KB, 908 baris | Tempah "Hantar Barang" (4 servis: Tapau Makanan, Bungkusan/Pos, Beli Barang/Pasar, Ambil & Hantar), peta Leaflet, OSRM route, anggaran tambang, profil, WhatsApp salinan pesanan |
| `customer-track.html` | 25 KB | Jejak pesanan `orders/{id}` (live `riderLoc`), batal, pengesahan terima, rating, bukti hantar |
| `customer-shop.html` | 29 KB | Marketplace (`vshops`, `vmenu`), troli, checkout → `createMarketplaceOrder` |
| `customer-rewards.html`, `rewards.html` | 8 KB | Tile statik promosi — tiada logik |
| `common.js` | 29 KB | Init Firebase (`RKB`), helper peta, OSRM, status `ST`, push FCM, banner pasang |
| `v81-callables.js` | 2 KB | Jambatan callable (`MYRIDERKU_V81`) — 14 fungsi sahaja |
| `firebase-config.js` | 2 KB | Konfigurasi projek `riderkb-fe7e1`, `platformShare: 20` |
| `sw.js` | 4 KB | Service worker, cache `myriderku-v89-online-fix` |
| CSS | 20+ fail | Tema bertindan; tema terkini `myriderku-royal-yellow.css` |

**Versi LIVE (inferens):** halaman Customer merujuk `common.js?v=91` / `v81-callables.js?v=91` → V91.x. Hosting: dokumen merujuk GitHub Pages (`UPLOAD-ORDER.txt`) **dan** Netlify (`netlify.toml`, `_headers`, `_redirects`) **dan** Firebase Hosting (README V91). Sasaran hosting LIVE sebenar perlu disahkan (D3).

## 3. Audit backend & API (`index.js`)

Callable dalam repo (region `asia-southeast1`, v2 `onCall`):
`acceptOrder`, `releaseCodReservation`, `updateVendorOrderStatus`, `adminAdjustRiderWallet`, `riderUpdateOrderStatus`, `riderMarkArrival`, `customerConfirmReceipt`, `getCustomerSession`, `saveCustomerProfile`, `adminListCustomers`, `adminSetCustomerBlocked`, `createCustomerOrder`, `listRiderOrders`, `startWhatsAppOtp`, `verifyWhatsAppOtp` (+ webhook `onRequest`).

Kekuatan:
- Semua callable menyemak `req.auth`; Admin disahkan melalui e-mel + `email_verified`.
- `acceptOrder` / `riderUpdateOrderStatus` guna transaksi atomik pada root.
- `createCustomerOrder` mengira **harga di pelayan** (`5 + max(0,km−5) + kereta 10 + hujan 2`), had kadar 30 s/telefon.
- `listRiderOrders` tidak mendedahkan nama/telefon Customer kepada Rider yang belum ditugaskan.

Kelemahan:
- Transaksi pada **root** (`db.ref("/").transaction`) — memuat turun keseluruhan DB setiap accept; tidak berskala dan berisiko konflik tinggi.
- `listRiderOrders` membaca **semua** `orders` setiap panggilan.
- `km` dihantar klien dan diterima jika `0 < km ≤ 250` tanpa semakan terhadap koordinat (repo); README V90 kata versi deployed menyemak garis lurus ×1.3.
- `riderPay = price × 0.80` termasuk caj hujan & kereta (K3).
- Tiada callable: senarai pesanan Customer, batal pesanan Customer, rating, tip, refund, pembimbing, ganjaran, pembayaran.
- `firebase.json` menunjuk `functions/` yang tiada → `firebase deploy --only functions` dari repo ini akan gagal.

## 4. Audit Firebase Rules

| Fail | Status |
|---|---|
| `database.rules.json` | **Terbuka penuh** (K1). Dirujuk oleh `firebase.json`. |
| `firebase-rules.json` | Calon lebih ketat; `orders/$id` boleh dibaca semua pengguna log masuk (K4). |
| `database.rules.V85_3_CANDIDATE.json` | Calon terbaik: `orders/$id` hanya Customer pemilik / Rider ditugaskan / Admin. Belum diuji emulator. Tiada nod untuk `customers`, `referrals`, `rewards`. |
| `database.rules.v20/v22/v60.staging/previous` | Versi lama. |

Implikasi kepada Customer App baharu: Customer **tidak boleh** query `orders` mengikut `customerUid` di bawah mana-mana calon Rules → sejarah pesanan perlu callable `listCustomerOrders` (belum wujud). Fasa 1 menggunakan senarai ID pesanan yang disimpan pada peranti + bacaan `orders/{id}`.

## 5. Audit Authentication

- Customer: `signInAnonymously()` + profil melalui `saveCustomerProfile` (repo memerlukan `phoneVerified`). OTP WhatsApp memerlukan secret Meta (belum disahkan).
- Rider/Vendor/Admin: E-mel + kata laluan; sesi berasingan per app (`firebase.initializeApp(cfg, role)`).
- Tiada reset kata laluan Customer (tiada akaun e-mel Customer).
- Google / Apple sign-in: tiada konfigurasi.

## 6. Audit aliran pesanan (status)

`baru → diterima (acceptOrder) → [arrivedAt] → diambil (pickup) → [arrivedDropAt] → selesai (complete)`; `batal`; `semakan_admin` (V91.1, tidak dalam repo backend).
Medan yang dibaca Customer: `status, riderName, riderPhone, riderPlate, riderLoc{lat,lng,t,spd}, arrivedAt, arrivedDropAt, t{...}, price, km, pick, drop, rating, conf`.
`riderLoc` ditulis oleh Rider (callable `riderLocation` — tiada dalam repo) → tracking LIVE bergantung kepada backend deployed yang tidak dapat disahkan.

## 7. Integrasi Rider / Vendor / Admin

| Laluan | Penulis | Pembaca | Status |
|---|---|---|---|
| `orders/{id}` | `createCustomerOrder`, `acceptOrder`, `riderUpdateOrderStatus` | Customer, Rider, Admin | Berfungsi (repo) |
| `orderContacts/{id}` | `createCustomerOrder` | Rider ditugaskan, Admin | Berfungsi |
| `vshops`, `vmenu` | Vendor | Awam | Berfungsi |
| `vorders/{vendor}/{id}` | `createMarketplaceOrder` (**tiada dalam repo**) | Vendor, Customer | **Tidak dapat disahkan** |
| `proofs/{id}` | `riderSaveProof` (**tiada dalam repo**) | Customer | **Tidak dapat disahkan** |
| `fcmTokens/customer/...` | Customer | Backend (fungsi hantar push tiada) | Separa |

## 8. Fungsi sedia ada yang TIDAK boleh dirosakkan

1. `customer.html` + `customer-track.html` + `customer-shop.html` (aliran Customer LIVE).
2. Kontrak `createCustomerOrder` (payload `{orderId, order, contact}`).
3. `orders/{id}` skema & status `baru/diterima/diambil/selesai/batal`.
4. `rider.html` dispatch (`listRiderOrders`, `acceptOrder`) dan wallet COD reservation.
5. `vendor.html` `updateVendorOrderStatus`.
6. `admin.html` senarai/blok Customer, pelarasan wallet.
7. Sesi berasingan per role dalam `common.js`.
8. Service worker cache (pelanggan sedia ada).

**Pendekatan diambil:** Customer App baharu dibina dalam folder berasingan `customer-app/`. Tiada fail LIVE di atas diubah. Rollback = padam folder `customer-app/`.

## 9. Senarai semak keselamatan pra-LIVE

- [ ] Sahkan Rules aktif di Console; gantikan `database.rules.json` terbuka (K1) selepas ujian emulator.
- [ ] Pulihkan sumber `functions/` yang sebenarnya deployed ke repo (K2).
- [ ] Tutup bacaan `orders/$id` kepada pemilik/rider/admin sahaja (K4).
- [ ] Pindahkan rating ke callable (K9).
- [ ] Aktifkan App Check (K8).
- [ ] Ujian emulator role silang: Customer A cuba baca pesanan Customer B; Customer cuba tulis `price`/`riderPay`/`status`.
