# MYRIDERKU — Full Infrastructure Discovery & LIVE System Audit

Tarikh: 2026-12-12 · Mod: **BACA SAHAJA**.

Tiada deploy, merge, reset, delete, atau perubahan pada database, Rules, Functions, Vercel atau pembayaran. Tiada kredensial didedahkan.

Laporan ini tidak mereka-reka status LIVE. Setiap penemuan ditanda dengan tahap bukti:

| Tanda | Maksud |
|---|---|
| **[LIVE]** | Disahkan terus daripada sistem LIVE melalui panggilan awam baca sahaja |
| **[KOD]** | Disahkan daripada source code / konfigurasi / sejarah git |
| **[DOK]** | Hanya daripada README / nota; belum disahkan |
| **[TIDAK DISAHKAN]** | Tiada akses; perlu tindakan Pengasas (lihat §0) |

---

## 0. Liputan audit — apa yang dapat dan tidak dapat diperiksa

| Platform | Status | Sebab / akses yang diperlukan |
|---|---|---|
| GitHub (4 repo, semua branch, sejarah penuh) | ✅ Diperiksa | — |
| Firebase Auth (konfigurasi awam) | ✅ Sebahagian [LIVE] | Endpoint awam `getProjectConfig` (kunci API awam). Ini memberi senarai domain dibenarkan. |
| Firebase Hosting, RTDB, Cloud Functions, Storage, App Check | ❌ | Rangkaian sesi ini menyekat hos `*.web.app`, `*.firebasedatabase.app` dan `*.cloudfunctions.net`. Permintaan membuka akses ditolak Pengasas. Tiada kredensial Google Cloud dalam sesi. |
| Google Cloud (Cloud Run, Functions Gen1/2, Scheduler, Build, Artifact Registry, billing) | ❌ | Perlu `gcloud` yang log masuk sebagai pemilik projek, iaitu Cloud Shell Pengasas |
| Vercel (`myriderku-api`) | ❌ | Hos `myriderku-api.vercel.app` disekat; tiada token Vercel. Perlu papan pemuka Vercel Pengasas. |
| Netlify | ❌ | Hos disekat; tiada akses akaun |
| Payment gateway (Billplz, QRPayBiz, FPX) | ✅ melalui kod sahaja | Tiada akses papan pemuka penyedia |

**Untuk melengkapkan bahagian ❌ tanpa mengubah apa-apa,** jalankan skrip baca sahaja di Cloud Shell:

```bash
bash docs/infra/audit-readonly-cloudshell.sh 2>&1 | tee ~/myriderku-audit-$(date +%F).txt
```

Skrip ini hanya menggunakan arahan `list` / `get` / `describe`. Untuk Secret Manager dan Vercel, hanya NAMA dicetak, bukan nilai. Ia juga menyimpan salinan Rules aktif, menguji akses tanpa log masuk (S1), menyemak fungsi yang wujud, dan membandingkan sha256 fail LIVE dengan GitHub.

Untuk Vercel, semak di papan pemuka: **Project → Deployments** (tarikh production terakhir), **Settings → Environment Variables** (nama sahaja), **Settings → Cron Jobs** dan **Analytics/Logs** (trafik 30 hari).

---

## 1. Semua platform & akaun

| # | Platform | Akaun / pemilik | Bukti | Status |
|---|---|---|---|---|
| 1 | GitHub | `hishampuncakjaya-web` | `list_repos` | Aktif |
| 2 | Firebase / Google Cloud | Projek `riderkb-fe7e1` (nombor `412815286373`) | `firebase-config.js` [KOD]; `getProjectConfig` mengembalikan `projectId: 412815286373` [LIVE] | **Aktif — satu-satunya projek Firebase dikesan** |
| 3 | Firebase Hosting | Site `riderkb-fe7e1` | Domain `riderkb-fe7e1.web.app` dan 2 saluran pratonton dibenarkan dalam Auth [LIVE]; Pengasas mengesahkan ini URL LIVE | **LIVE** |
| 4 | Netlify | Site `ohmyriderku` | `ohmyriderku.netlify.app` dalam Auth authorizedDomains [LIVE]; `netlify.toml`, `_headers`, `_redirects` di `main` [KOD]; `DEPLOYMENT_NOTES_V86_MS.txt` "NETLIFY STAGING PACKAGE" [DOK] | Wujud; **masih boleh log masuk ke Firebase LIVE**. Trafik [TIDAK DISAHKAN]. |
| 5 | GitHub Pages | `hishampuncakjaya-web.github.io` | Dalam authorizedDomains [LIVE]; `README-ARAHAN.md` dan `UPLOAD-ORDER.txt` merujuk `…github.io/RIDERKB/` [DOK] | Wujud dalam Auth; sama ada Pages masih aktif [TIDAK DISAHKAN] (API Pages disekat proksi) |
| 6 | Vercel | `mnhzuan` / projek `myriderku-api` | Repo `myriderku-backend` ialah pakej `"name": "myriderku-api"` [KOD]; tiada `vercel.json` | Deployment [TIDAK DISAHKAN] |
| 7 | Cloudinary | (nama cloud dalam `cloudinary-config.js`) | `vendor.html` → `api.cloudinary.com/v1_1/` [KOD] | Digunakan untuk muat naik gambar/resit |
| 8 | Meta WhatsApp Cloud API | — | `index.js` / `functions/index.js` → `graph.facebook.com` (OTP) [KOD] | Kod wujud; rahsia `WA_*` [TIDAK DISAHKAN] |
| 9 | OpenStreetMap / OSRM / Nominatim / Open-Meteo | Perkhidmatan awam percuma | Frontend [KOD] | Digunakan (tanpa akaun) |

**Repositori GitHub:**

| Repo | Keterlihatan | Kandungan | Kaitan LIVE |
|---|---|---|---|
| `RIDERKB` | **public** | Frontend semua peranan, Rules, `index.js` (V81-ish), branch `staging-v89-1` (`functions/` V89.1) | **Sumber utama frontend** |
| `myriderku-backend` | private | Express + firebase-admin + **Firestore** (1 commit, 2026-12-05, "Royal Fusion OS") | Prototaip; tidak dirujuk oleh RIDERKB (lihat §9) |
| `myriderku-ai-command-centre` | private | README sahaja (1 commit, 2026-12-07) | Tiada |
| `mnh-auto` | private | Tidak diperiksa (tiada nama MYRIDERKU) | — |

**Branch RIDERKB** (sejarah penuh diambil):
- `main`: 68 commit, 2026-11-15 hingga 2026-11-27. Commit terakhir `5f89629` "Add Royal Yellow theme to Customer App". Kebanyakan commit ialah "Add files via upload" (muat naik melalui web GitHub).
- `staging-v89-1`: 49 commit, terakhir 2026-11-18 (`2db1d93`).
- `claude/myriderku-customer-app-30q7uj`: kerja Customer App baharu (tidak LIVE).
- Tiada branch `development`.
- Satu commit di `main` dibuat dengan nama pengarang placeholder "NAMA".

**Perkara yang dicari tetapi TIDAK wujud** dalam mana-mana repo atau sejarah git [KOD]:
- `functions-shim.js`
- `vercel.json`
- `.firebaserc`
- folder `api/`
- `.github/workflows`
- integrasi Billplz / FPX / QRPayBiz
- kod Program Pembimbing / referral (selain halaman "Promosi & ganjaran" statik)

## 2. Project IDs & lokasi deployment

| Komponen | ID / lokasi | Bukti |
|---|---|---|
| Projek Firebase / GCP | `riderkb-fe7e1`, nombor `412815286373` | [KOD] + [LIVE] |
| Web app ID | `1:412815286373:web:1ae9b01be1de978d72668c` | `firebase-config.js` [KOD] |
| RTDB | `riderkb-fe7e1-default-rtdb`, wilayah **asia-southeast1** | `databaseURL` [KOD] |
| Cloud Functions | **asia-southeast1**, Gen 2 (`firebase-functions/v2/https`, `onCall`), Node 20 | `staging-v89-1:functions/index.js`, `package.json` [KOD]; `v81-callables.js` → `functions('asia-southeast1')` [KOD] |
| Storage bucket | `riderkb-fe7e1.firebasestorage.app` | [KOD]; penggunaan [TIDAK DISAHKAN]. Gambar menggunakan Cloudinary. |
| Firestore | Digunakan oleh `myriderku-backend` (`admin.firestore()`) | [KOD]; sama ada wujud dalam projek [TIDAK DISAHKAN] |
| Konfigurasi Hosting | **Tiada** dalam repo. `firebase.json` hanya ada `database` dan `functions` (`source: functions`, folder yang tiada di `main`). | [KOD]. Konfigurasi hosting sebenar mesti berada di folder Cloud Shell Pengasas (skrip §18 mencarinya). |
| Cloud Run / Scheduler / Build / Artifact Registry | — | [TIDAK DISAHKAN]. Fungsi Gen 2 berjalan atas Cloud Run, jadi setiap fungsi akan muncul sebagai perkhidmatan Cloud Run. |

## 3. Domain & endpoint

| URL | Fungsi | Status |
|---|---|---|
| `https://riderkb-fe7e1.web.app` | Firebase Hosting — **LIVE** (semua portal) | [LIVE: dalam Auth] + pengesahan Pengasas |
| `https://riderkb-fe7e1.firebaseapp.com` | Domain Hosting kedua + pengendali Auth (`authDomain`) | [LIVE] |
| `riderkb-fe7e1--royal-yellow-4cmyp1pi.web.app` | Saluran pratonton Hosting (tema Royal Yellow, padan commit 2026-11-27) | [LIVE: dalam Auth]; tamat tempoh [TIDAK DISAHKAN] |
| `riderkb-fe7e1--royal-test-qvd5fyv2.web.app` | Saluran pratonton Hosting | [LIVE: dalam Auth] |
| `https://ohmyriderku.netlify.app` | Hosting lama/staging Netlify | [LIVE: dalam Auth] — **masih dibenarkan log masuk ke data LIVE** |
| `https://hishampuncakjaya-web.github.io/RIDERKB/` | GitHub Pages (lama) | [LIVE: dalam Auth] |
| `localhost` | Pembangunan | [LIVE: dalam Auth] |
| `https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app` | **Database utama** | [KOD] |
| `https://asia-southeast1-riderkb-fe7e1.cloudfunctions.net/<fungsi>` | API backend (callable) | [KOD] |
| `https://myriderku-api.vercel.app` | Express `myriderku-api`: `/api/calculate-fare`, `/api/create-order`, `/api/accept-order`, `/api/check-new-order` | [KOD]; deployment [TIDAK DISAHKAN] |
| `api.cloudinary.com/v1_1/<cloud>/…/upload` | Muat naik gambar | [KOD] |
| `graph.facebook.com/…/messages` | WhatsApp OTP | [KOD] |
| Callback / Webhook pembayaran | **Tiada** | [KOD]: tiada sebarang endpoint webhook dalam mana-mana repo |

## 4. Backend yang sedang LIVE

| Calon backend | Bukti | Kesimpulan |
|---|---|---|
| **Firebase Cloud Functions Gen 2, asia-southeast1** | Semua 7 halaman LIVE memuatkan `v81-callables.js` yang memanggil `app.functions('asia-southeast1').httpsCallable(...)` [KOD]. `repair.html` memeriksa endpoint `cloudfunctions.net` yang sama [KOD]. | **Backend LIVE** (tahap tinggi berdasarkan kod) |
| Express `myriderku-api` (Vercel) | **Tiada satu pun** halaman RIDERKB merujuk `vercel.app` atau `/api/...` [KOD, semua branch & sejarah]. Ia menggunakan **Firestore**, sedangkan semua portal menggunakan **RTDB**. `server.log` menunjukkan ia dijalankan secara setempat pada port 8080. | **Bukan backend LIVE** untuk portal sedia ada. Ia prototaip berasingan. |

**Versi Functions yang deployed: [TIDAK DISAHKAN] — inilah isu terbesar (S4).**

Halaman `main` memanggil **17 callable** melalui `MYRIDERKU_V81.*`. Hanya 12 daripadanya wujud dalam sumber GitHub [KOD]. Sumber GitHub mengandungi 15 eksport; 3 lagi (`releaseCodReservation`, `start/verifyWhatsAppOtp`) tidak dipanggil oleh halaman `main`.

| Callable dipanggil oleh halaman `main` | Ada dalam sumber GitHub? | Ada dalam jambatan `v81-callables.js` di `main`? |
|---|---|---|
| createCustomerOrder, acceptOrder, listRiderOrders, riderUpdateOrderStatus, riderMarkArrival, updateVendorOrderStatus, adminAdjustRiderWallet, customerConfirmReceipt, getCustomerSession, saveCustomerProfile, adminListCustomers, adminSetCustomerBlocked (12) | ✅ `index.js` / `staging-v89-1:functions/index.js` | ✅ |
| **createMarketplaceOrder** (`customer-shop.html:193`) | ❌ | ❌ |
| **cancelMarketplaceOrder** (`customer-shop.html:259`) | ❌ | ❌ |
| **customerCancelOrder** (`customer-track.html:130`) | ❌ | ❌ |
| **riderSaveProof** (`rider.html:472`) | ❌ | ❌ |
| **riderLocation → riderPublishLocation** (`rider.html:478`, `README_V91_7`) | ❌ | ❌ |

Halaman `main` memuatkan `v81-callables.js?v=91`, tetapi fail di `main` ialah **"V87 callable bridge"** dengan 14 pemetaan sahaja. Kesimpulan [KOD]:
- **Repo `main` tidak konsisten dengan dirinya sendiri.** Jika Hosting LIVE = `main`, marketplace, pembatalan, bukti foto dan lokasi Rider untuk Vendor **rosak** (ralat "Jambatan fungsi marketplace belum dimuat").
- Jika ciri-ciri itu berfungsi di LIVE, maka **Hosting LIVE dan Functions LIVE ialah versi V90/V91 yang sumbernya tiada di GitHub**.

Skrip §15–16 akan memutuskan yang mana satu benar.

## 5. Database sebenar

| Database | Pengguna | Status |
|---|---|---|
| **RTDB `riderkb-fe7e1-default-rtdb` (asia-southeast1)** | Semua portal, Functions, Rules | **Database utama** [KOD] |
| Firestore (projek tidak dinyatakan; kunci akaun perkhidmatan dalam env `FIREBASE_CONFIG`) | `myriderku-backend` sahaja (koleksi `orders`, `customerUid: "cust_demo"`) | Tidak digunakan oleh portal. Jika wujud, ia **database bertindih / tidak digunakan**. [TIDAK DISAHKAN] |
| Firebase Storage | Tiada rujukan penulisan dalam frontend | Kemungkinan tidak digunakan [KOD] |

Nod RTDB yang digunakan [KOD]:
- **Frontend `main`:** `riders`, `orders`, `vshops`, `vorders`, `vmenu`, `customers`, `vendors`, `shops`, `publicConfig`, `reports`, `hazards`, `vpayouts`, `system`, `settings`, `fcmTokens`, `proofs`, `orderContacts`, `customerPhoneIndex`, `privatePhoneOtp*`, `ratelimit`
- **Functions:** `customers`, `orders`, `orderContacts`, `riders`, `reports`, `ratelimit`, `publicConfig/walletMinCash`, `privatePhoneOtp*`, `customerPhoneIndex`, dan **akar `/`** (transaksi, S5)

## 6. Peta seni bina sebenar (berdasarkan kod)

```mermaid
flowchart LR
  subgraph Hosting["Hosting statik (semua sambung ke projek Firebase yang SAMA)"]
    FH["Firebase Hosting<br/>riderkb-fe7e1.web.app — LIVE"]
    NL["Netlify<br/>ohmyriderku.netlify.app — lama/staging"]
    GP["GitHub Pages<br/>…github.io/RIDERKB — lama"]
  end
  subgraph Portal["Portal (HTML/JS dari repo RIDERKB)"]
    C["Customer<br/>customer*.html, track"]
    R["Rider OS<br/>rider.html"]
    V["Vendor OS<br/>vendor.html, shop"]
    A["Admin OS<br/>admin.html"]
    P["Pembimbing<br/>(tiada — rewards.html statik)"]
    CA["Customer App baharu<br/>customer-app/ (branch, belum LIVE)"]
  end
  FH --> Portal
  NL -.-> Portal
  GP -.-> Portal
  Portal -- "Auth (e-mel / OTP WA)" --> AU["Firebase Auth"]
  Portal -- "baca/tulis terus (ikut Rules)" --> DB[("RTDB asia-southeast1<br/>DATABASE UTAMA")]
  Portal -- "httpsCallable (v81-callables.js)" --> CF["Cloud Functions Gen2<br/>asia-southeast1<br/>(versi deployed: TIDAK DISAHKAN)"]
  CF -- "admin SDK" --> DB
  CF -- "OTP" --> WA["WhatsApp Cloud API"]
  V -- "gambar/resit" --> CL["Cloudinary"]
  DB --- WL["Wallet & ledger<br/>nod riders (wallet), vpayouts<br/>(dikemas kini oleh Functions)"]
  VA["Vercel myriderku-api<br/>Express + Firestore"] -. "TIADA sambungan dari portal" .- Portal
  VA --> FS[("Firestore<br/>(jika wujud)")]
  PG["Payment gateway<br/>Billplz / FPX / QRPayBiz"] -. "BELUM disambung" .- CF
```

Aliran tempahan semasa [KOD]:
1. Customer memanggil callable `createCustomerOrder`, yang menulis ke `orders/{id}`.
2. Rider mendengar `orders` dan memanggil `acceptOrder` (transaksi atomik pada akar).
3. Kemas kini status dibuat melalui `riderUpdateOrderStatus` / `riderMarkArrival`.
4. Lokasi Rider ditulis terus ke `orders/{id}/riderLoc`.
5. Pengesahan penerimaan melalui `customerConfirmReceipt`, dan wallet Rider dikemas kini oleh Functions.
6. Bayaran ialah **tunai/COD atau QR/transfer manual**, dengan bukti resit dimuat naik ke Cloudinary dan disahkan manual.

## 7. Fungsi aktif / tidak aktif

| Komponen | Status | Bukti |
|---|---|---|
| 15 eksport dalam sumber GitHub | Dijangka aktif [TIDAK DISAHKAN] | §4 |
| 5 callable V90/V91 (marketplace ×2, customerCancelOrder, riderSaveProof, riderPublishLocation) | Sumber **hilang**; status LIVE [TIDAK DISAHKAN] | §4 |
| `listCustomerOrders` (diperlukan Customer App baharu) | Hanya dalam calon V92 (branch claude) | [KOD] |
| Express `/api/*` (Vercel) | Tiada pengguna dalam kod portal | [KOD] |
| Cloud Scheduler / cron | Tiada `onSchedule` dalam sebarang sumber; tiada cron Vercel (`vercel.json` tiada) | [KOD]; GCP [TIDAK DISAHKAN] |
| Push FCM | `firebase-messaging-sw.js` + `fcmTokens` wujud; fungsi penghantar tiada dalam sumber | [KOD] |
| Program Pembimbing / referral | **Tiada backend atau nod**; halaman ganjaran statik sahaja | [KOD] |

## 8. Pembayaran

| Gateway | Status | Bukti |
|---|---|---|
| Billplz | **Belum disambungkan.** Tiada kod di mana-mana repo atau sejarah. | [KOD] |
| QRPayBiz Maybank | Belum disambungkan. Hanya QR statik / transfer manual dengan resit. | [KOD] |
| FPX / online banking | Belum disambungkan | [KOD] |
| E-wallet (TnG, dsb.) | Spesifikasi sahaja (`V83_CHECKOUT_PAYMENT_SPEC`: "merchant account, provider, API credentials… belum tersedia"); stub `createCustomerPaymentIntent.STUB.js.txt` | [DOK] |
| Callback / webhook | Tiada | [KOD] |
| Wallet topup / settlement / withdrawal | Manual oleh Admin (`adminAdjustRiderWallet`, `vpayouts`); tiada gateway | [KOD] |
| Calon sandbox (branch claude) | `payments-candidates/` fail-closed, 17/17 ujian. **Tidak deployed.** | [KOD] |

Kesimpulan: **tiada gateway pembayaran dalam talian yang aktif.** Semua bayaran ialah COD atau manual.

## 9. Percanggahan & risiko

| # | Percanggahan | Bukti | Tahap |
|---|---|---|---|
| P1 | **Dua backend untuk fungsi yang sama:** Cloud Functions (`createCustomerOrder`, `acceptOrder`) dan Express (`/api/create-order`, `/api/accept-order`) | §4 | Sederhana. Express menggunakan Firestore, jadi ia tidak mengganggu data LIVE, tetapi mengelirukan. |
| P2 | **Express `myriderku-api` tanpa sebarang pengesahan.** `cors()` terbuka. Sesiapa boleh mencipta pesanan atau "menerima" pesanan untuk `riderUid` sebarang. Formula fare dalam endpoint awam. | `server.js` [KOD] | **TINGGI jika deployed** dengan kunci akaun perkhidmatan sebenar |
| P3 | Dua database: RTDB dan Firestore | §5 | Sederhana |
| P4 | **Hosting bertindih:** tiga laman (Firebase, Netlify, GitHub Pages) semuanya dibenarkan dalam Auth dan menunjuk ke database LIVE yang sama. Laman lama dengan kod lama masih boleh menulis data sebenar. | §3 [LIVE] | **TINGGI** |
| P5 | 5 callable dipanggil oleh halaman tetapi sumbernya tiada di GitHub; jambatan V87 vs `?v=91` | §4 | **TINGGI (S4)** |
| P6 | `firebase.json` tiada `hosting` dan merujuk folder `functions/` yang tiada di `main`. `firebase deploy` dari repo akan **menimpa Rules dengan `database.rules.json` terbuka (S1)**. | [KOD] | **KRITIKAL jika dijalankan** |
| P7 | Repo `RIDERKB` **public**: semua kod, Rules dan nota dalaman boleh dibaca umum | `list_repos` | Sederhana (tiada rahsia ditemui; kunci Firebase web memang awam) |
| P8 | Saluran pratonton `royal-test` / `royal-yellow` masih dalam authorizedDomains | [LIVE] | Rendah |
| P9 | `myriderku-backend` mengandungi `server.log` dan fail kosong `rider-app.html` | [KOD] | Rendah |

Isu keselamatan daripada audit terdahulu (laporan 05) masih terbuka:
- **S1:** Rules `main` read/write `true` (status aktif: skrip §13–14)
- **S2:** transaksi null-first
- **S3:** pesanan boleh ditimpa melalui `index.js`
- **S4:** sumber V91 hilang
- **S5:** transaksi pada akar
- **S6:** `riderPay` 80% ≠ 79/19/2

## 10. Kos infrastruktur yang diketahui

| Item | Pelan | Bukti |
|---|---|---|
| Firebase | **Blaze (bayar ikut guna) diperlukan**, kerana Cloud Functions Gen 2 dan panggilan keluar ke WhatsApp tidak boleh berjalan pada pelan Spark | [KOD]; jumlah bil [TIDAK DISAHKAN] (skrip §1: `billing projects describe`) |
| Cloudinary, Netlify, Vercel, GitHub | Kemungkinan pelan percuma | [TIDAK DISAHKAN] |
| WhatsApp Cloud API | Caj setiap perbualan (OTP) | [TIDAK DISAHKAN] |
| OSM / OSRM / Nominatim / Open-Meteo | Percuma, dengan polisi penggunaan wajar. OSRM demo dan Nominatim **tidak sesuai untuk trafik produksi besar.** | [KOD] |

## 11. Cadangan seni bina akhir

Kekalkan seni bina sedia ada (arahan Pengasas: RTDB kekal utama):

1. **Satu hosting:** Firebase Hosting `riderkb-fe7e1.web.app` (kemudian domain sendiri).
2. **Satu backend:** Cloud Functions Gen 2, asia-southeast1. Sumber penuh **wajib** disimpan dalam repo (folder `functions/` di `main`).
3. **Satu database:** RTDB asia-southeast1, dengan Rules ketat (calon V92).
4. **Semua kewangan di backend:** fare, 79/19/2, tip, caj hujan, wallet dan ledger.
5. **Pembayaran:** penyedia yang dipilih Pengasas (D9) melalui callable "create intent" dan webhook yang disahkan dalam Cloud Functions, bukan Vercel.
6. **Vercel `myriderku-api`:** tidak diperlukan oleh seni bina semasa. Cadangan: kekalkan sebagai arkib dan matikan domain production atau buang kunci akaun perkhidmatan. **Jangan padam tanpa kelulusan.** Ini perlu keputusan Pengasas.
7. **Netlify dan GitHub Pages:** buang daripada authorizedDomains selepas disahkan tiada trafik (keputusan Pengasas).

## 12. Komponen yang perlu dibaiki

| Keutamaan | Komponen | Tindakan |
|---|---|---|
| 1 | Sumber Functions LIVE (S4/P5) | Muat turun sumber deployed daripada Cloud Shell, atau eksport melalui Console → Functions → Source. Commit ke `functions/`. |
| 2 | Rules (S1/P6) | Sahkan Rules aktif (skrip §13–14). Uji calon V92 dalam Emulator dan deploy dengan backup. Tambah `hosting` dan betulkan `firebase.json`. |
| 3 | Domain lama dalam Auth (P4) | Senarai semak trafik, kemudian keputusan |
| 4 | S2, S3, S5 | Calon V92 (sudah diuji 64/64) |
| 5 | Express tanpa auth (P2) | Lumpuhkan jika deployed |
| 6 | Jambatan `v81-callables.js` V87 vs V91 | Selaraskan dengan sumber sebenar |

## 13. Komponen yang perlu di-upgrade

- `firebase-admin` dan `firebase-functions` dalam sumber V89.1 (`^13` / `^6`): kekal semasa.
- Express prototaip menggunakan `firebase-admin ^11`, versi lama.
- Firebase JS SDK 10.12.2 pada semua portal: pertimbangkan versi terkini selepas UAT.
- Leaflet daripada `unpkg`/`cdnjs` pada portal lama perlu dihoskan sendiri. Customer App baharu sudah berbuat demikian.
- App Check belum diaktifkan (D11).
- Mungkin diperlukan pelayan OSRM/Nominatim berbayar atau sendiri untuk skala produksi.

## 14. Pelan deployment penuh (untuk kelulusan; TIDAK dilaksanakan)

0. **Prasyarat:** jalankan `audit-readonly-cloudshell.sh` dan kongsi output. Keputusan D2, D3, D12 dan D15.
1. **Backup:**
   - eksport RTDB (Console → Export JSON)
   - salinan Rules aktif (skrip §13)
   - salinan folder hosting Cloud Shell
   - senarai versi Functions (`gcloud functions list`)
2. **Repo:**
   - commit sumber Functions deployed ke `functions/`
   - tambah blok `hosting` dalam `firebase.json`
   - **pastikan `database.rules.json` ialah versi ketat sebelum sebarang `firebase deploy`**
3. **Staging:**
   - projek Firebase staging berasingan, atau sekurang-kurangnya Emulator
   - ujian Rules (74/74), Functions (64/64) dan E2E
4. **Functions:** `firebase deploy --only functions:<nama>` satu per satu. Pantau log. Rollback = deploy semula versi sebelumnya daripada backup.
5. **Rules:** `firebase deploy --only database`. Rollback = tampal salinan Rules lama.
6. **Hosting:**
   - `firebase hosting:channel:deploy` untuk pratonton dan UAT
   - kemudian `firebase hosting:clone <site>:<channel> <site>:live`, atau `deploy --only hosting`
   - Rollback = Console → Hosting → Release history → Rollback
7. **Selepas LIVE:**
   - buang domain lama daripada Auth
   - matikan Vercel (selepas kelulusan)
   - aktifkan App Check
   - pantau bil dan log

Setiap langkah memerlukan kebenaran bertulis Pengasas (D15).

---

### Lampiran A — arahan bukti yang dijalankan

- `list_repos`: 4 repo
- `git fetch --depth=5000` RIDERKB
- `git log --all --name-only`: tiada vercel / shim / workflow / `.firebaserc`
- `git grep` URL luaran pada `origin/main` dan `origin/staging-v89-1`
- Eksport `exports.*` daripada `main:index.js` (sha `15f6a182…`, 611 baris), `staging-v89-1:functions/index.js` (sha `609a1bf9…`, 643 baris), zip V81 (`8b073485…`) dan V82.1 (`b2032286…`)
- Callable dirujuk oleh halaman `main`: 17; ada dalam sumber: 12; hilang: 5
- `GET https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=<kunci awam>` → `projectId 412815286373`, authorizedDomains (7)
- Percubaan HTTP ke `web.app`, `firebaseapp.com`, RTDB, `cloudfunctions.net`, `vercel.app` dan `github.io`: **disekat oleh proksi sesi** (bukan oleh pelayan sasaran). Tiada kesimpulan dibuat daripadanya.
