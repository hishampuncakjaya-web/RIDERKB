# Laporan Fasa 2B — Audit Keselamatan, Backend, Rules & Pembayaran Sandbox

Tarikh: 2026-12-12 · Branch: `claude/myriderku-customer-app-30q7uj`
Mandat: Arahan Rasmi Pengasas "Sambungan Fasa 2" (SANDBOX sahaja).
**Tiada deploy, tiada merge ke `main`, tiada perubahan Rules / database / konfigurasi LIVE, `index.js` produksi tidak disentuh.**

---

## A. Ringkasan eksekutif

| # | Penemuan | Tahap |
|---|---|---|
| S1 | `database.rules.json` di `main` (sejak 18 Nov 2026) ialah **`.read: true, .write: true`** — jika ini yang ditampal ke Firebase, sesiapa sahaja (tanpa log masuk) boleh baca, ubah dan padam keseluruhan pangkalan data termasuk Wallet Rider. | **KRITIKAL** (perlu pengesahan produksi) |
| S2 | **5 fungsi backend gagal** apabila cache pelayan kosong (pepijat transaksi RTDB "null-first"): `riderUpdateOrderStatus`, `riderMarkArrival`, `adminAdjustRiderWallet`, `customerConfirmReceipt`, `verifyWhatsAppOtp`. Disahkan dengan probe berasingan pada Emulator. | **TINGGI** |
| S3 | `index.js` di root (`main`) membenarkan Customer A **menimpa pesanan Customer B** dengan menghantar `orderId` yang sama ke `createCustomerOrder`. Sudah dibaiki dalam `staging-v89-1`, belum dalam `main`. | **TINGGI** |
| S4 | Backend yang sedang LIVE berkemungkinan besar **V91**. Sumbernya **tiada** dalam repo atau mana-mana branch (lihat B). | **TINGGI (D2)** |
| S5 | `acceptOrder`, `releaseCodReservation`, `updateVendorOrderStatus`, `adminAdjustRiderWallet`, `riderUpdateOrderStatus` menjalankan transaksi pada **akar pangkalan data (`/`)** — setiap panggilan memuat turun seluruh DB. Risiko prestasi/kegagalan apabila data bertambah. | SEDERHANA |
| S6 | Backend semasa menetapkan `riderPay = price × 80%` dan caj hujan termasuk dalam `price` — **tidak sepadan** dengan ketetapan 79/19/2 & "caj hujan 100% Rider". Tidak diubah (perlu ketetapan rasmi D4/D5). | MAKLUMAN |

---

## B. D2 — Sumber backend sebenar

- **Tiada Express.** Backend MYRIDERKU ialah **Firebase Cloud Functions v2 (Node.js 20)** jenis *callable* (`onCall`), wilayah `asia-southeast1`, projek `riderkb-fe7e1`. Tiada pelayan Node.js/Express dalam repo atau sejarah git.
- Versi sumber yang ditemui:

| Lokasi | Versi | Catatan |
|---|---|---|
| `main:index.js` (root) | ~V89 | `firebase.json` di `main` menunjuk ke folder `functions/` yang **tiada** |
| `origin/staging-v89-1:functions/index.js` | **V89.1** (paling baharu dalam repo) | = root + pembaikan tuntutan ID pesanan atomik (S3) |
| V91 (`README_V91_OPERATIONS_FIX_MS.md`) | V91 | Menyebut `customerCancelOrder`, `createMarketplaceOrder`, `cancelMarketplaceOrder`, callable bukti Rider, status `semakan_admin`, OTP tidak wajib — **tiada satu pun dalam repo** |

- Bukti LIVE ≠ repo: `customer.html` (LIVE) menyatakan *"OTP tidak diwajibkan"* dan menggunakan `semakan_admin`, tetapi `createCustomerOrder` dalam repo **mewajibkan** `phoneVerified`. Halaman LIVE juga memanggil `customerCancelOrder`, `createMarketplaceOrder` yang tiada dalam repo.
- **Tindakan Pengasas (tiada risiko):** muat naik pakej V91 (`functions/`) ke repo, **atau** muat turun sumber fungsi yang deployed: Google Cloud Console → Cloud Run functions → pilih fungsi → tab *Source* → Download ZIP.
- Calon dalam fasa ini dibina di atas **V89.1** (sumber terkini yang ada). Perlu dibandingkan semula dengan V91 sebaik sahaja diperoleh.

## C. Rules — siasatan Rules produksi

Sesi ini tidak mempunyai akses ke projek produksi (dan tidak sepatutnya). Rules sebenar **belum dapat disahkan**.
Sebaliknya, **setiap versi Rules dalam repo** diuji dengan 74 ujian silang peranan & keselamatan pada Emulator:

| Fail Rules | Lulus | Risiko utama yang dikesan |
|---|---|---|
| **`rules-candidates/database.rules.V92_CANDIDATE.json`** | **74/74** | — |
| `database.rules.V85_3_CANDIDATE.json` | 69/74 | Sekat fungsi sah (rating, riderLoc, profil sendiri) |
| `V85_1_FULL_RULES_CANDIDATE.json` | 67/74 | |
| `V82_3_FULL_RULES_CANDIDATE.json` (zip) | 66/74 | |
| `firebase-rules.json` | 65/74 | Customer B boleh baca pesanan Customer A; Rider lain baca `orderContacts` |
| `database.rules.v60.staging.json` | 58/74 | |
| `staging-v89-1:database.rules.json` | 55/74 | `orders/$id` boleh dibaca **tanpa log masuk**; Rider boleh terima pesanan secara terus |
| `database.rules.previous.json` / `v20` / `v22` | 50–52/74 | |
| **`main:database.rules.json`** | **14/74** | **Pangkalan data terbuka sepenuhnya**: tulis root, ubah Wallet, jadikan diri Admin/Rider diluluskan, ubah `settings/riderShare` |

**Untuk mengesahkan Rules produksi** (baca sahaja, dijalankan oleh Pengasas di Cloud Shell):
```
bash rules-candidates/semak-rules-produksi.sh
```
Skrip memuat turun Rules aktif (GET sahaja) dan menguji akses tanpa log masuk secara *shallow* (nama kunci sahaja). Fail Rules yang dimuat turun kemudian boleh diuji dengan ujian 74 tadi (`RULES=fail.json`).

Tambahan pada V92 fasa ini: nod `payments/` (Customer baca bayaran sendiri; tulis hanya backend).

## D. Ujian regresi backend (15 fungsi sedia ada)

`functions-candidates/tests/backend-regression.test.js` memuatkan sumber backend **apa adanya** dan memanggil setiap callable pada Emulator (database + auth). WhatsApp Cloud API diganti stub (tiada mesej dihantar).

| Backend | Lulus | Kegagalan |
|---|---|---|
| `main:index.js` | 50/60 | S2 (9 ujian) + S3 (tindih pesanan) |
| `staging-v89-1:functions/index.js` | 51/60 | S2 (9 ujian) |
| **`functions-candidates/functions-index.V92_CANDIDATE.js`** | **64/64** | — (termasuk 4 ujian callable Customer baharu) |

Bukti S2 (probe berasingan): transaksi dengan pola `if (!o) return;` → `committed=false`, dipanggil sekali sahaja dengan `null`. Pola `if (o === null) return o;` → `committed=true`, dipanggil `null` kemudian data sebenar.
Kesan jika backend LIVE sama dengan repo: Rider gagal tandakan "Tiba"/"Diambil"/"Selesai" melalui callable, Admin gagal laras Wallet, Customer gagal sahkan terima, OTP WhatsApp gagal disahkan. **Sahkan melalui log Cloud Functions produksi** (cari mesej "Pesanan tidak ditemui", "Pelarasan gagal", "Ketibaan tidak dapat direkodkan").

Ujian merangkumi: kebenaran (tanpa log masuk / peranan salah / Admin e-mel belum disahkan), peralihan status, tempahan & pelepasan Wallet COD, log Wallet, had kadar, pengiraan harga pelayan (klien tidak boleh tetapkan harga/riderPay/status), penapisan data peribadi dalam suapan Rider, OTP (digest sahaja disimpan, had 60 s, had 5 cubaan, tidak boleh guna semula).

## E. Calon backend V92 (patch, tidak di-deploy)

- `functions-candidates/functions-index.V92_CANDIDATE.js` = V89.1 + **[P1]** pembaikan S2 (5 fungsi) + **[P2]** `listCustomerOrders`, `customerCancelOrder`.
- `functions-candidates/backend-V92.patch` — diff penuh berbanding `staging-v89-1:functions/index.js` (103 baris) untuk semakan.
- **Formula harga, riderPay, caj hujan, caj kenderaan TIDAK diubah.**

## F. Pembayaran — calon sandbox

`payments-candidates/payments.CANDIDATE.js` mengikut spesifikasi V83: amaun dari pelayan, paymentId unik, idempotent, webhook HMAC + semakan amaun/MYR/orderId, amaun tidak sepadan → `semakan` (bukan `paid`).
- Penyedia `sandbox` hanya aktif jika projek `demo-*` **dan** `PAYMENTS_SANDBOX=1`.
- **FPX, Maybank QRPayBiz, E-Wallet: fail-closed** (menunggu D9, kontrak merchant, kredensial Secret Manager).
- Tiada pengiraan komisen/tip/caj hujan dalam modul pembayaran.
- Ujian: **17/17 PASS**.

## G. Customer App

- Integrasi `listCustomerOrders` (sejarah merentas peranti) dan `customerCancelOrder` kekal; E2E **37/37 PASS** (dijalankan semula).
- **Halangan (D1):** dengan backend repo, `createCustomerOrder` mewajibkan telefon disahkan melalui WhatsApp OTP. Customer App baharu menggunakan e-mel; maka tempahan akan ditolak pelayan jika backend LIVE = repo. Jika LIVE = V91 (OTP tidak wajib), tiada halangan. Tidak diputuskan bagi pihak Pengasas.

## H. Senarai fail berubah (fasa ini)

| Fail | Status |
|---|---|
| `rules-candidates/database.rules.V92_CANDIDATE.json` | diubah (+ `payments`) |
| `rules-candidates/tests/rules.test.js` | diubah (52 → 74 ujian: eskalasi peranan, Wallet, privasi, pembayaran) |
| `rules-candidates/semak-rules-produksi.sh` | baharu (baca sahaja; dijalankan Pengasas) |
| `functions-candidates/tests/backend-regression.test.js` | baharu (60 + 4 ujian) |
| `functions-candidates/functions-index.V92_CANDIDATE.js` | baharu (calon) |
| `functions-candidates/backend-V92.patch` | baharu |
| `payments-candidates/payments.CANDIDATE.js` | baharu (calon) |
| `payments-candidates/tests/payments.test.js` | baharu |
| `payments-candidates/tests/run-all-sandbox-tests.sh` | baharu |
| `docs/customer-app/05_LAPORAN_FASA2B_AUDIT_KESELAMATAN_BACKEND.md`, `CHANGELOG.md` | baharu / diubah |

Fail LIVE (`index.js`, `database.rules.json`, `firebase.json`, `*.html`, `firebase-config.js`) **tidak diubah**.

## I. Risiko masih terbuka

1. S1 — Rules produksi belum disahkan (jalankan `semak-rules-produksi.sh`). Jika keputusan menunjukkan "TERBUKA", ini kecemasan keselamatan.
2. S2/S3 — perlu sumber V91 untuk menentukan sama ada pepijat wujud di LIVE.
3. S5 — transaksi pada akar DB; calon belum mengubahnya (perubahan seni bina → perlu kelulusan).
4. S6 — formula 80% vs 79/19/2; caj hujan dalam `price`.
5. K8 — VAPID/App Check kosong; K9 rating ditulis klien (dikawal Rules V92).
6. `customer-shop.html` memanggil `createMarketplaceOrder`/`cancelMarketplaceOrder` yang tiada dalam repo.

## J. Rollback

Semua fail baharu berada dalam `rules-candidates/`, `functions-candidates/`, `payments-candidates/`, `docs/customer-app/` dan tidak dirujuk oleh sistem LIVE.
Rollback: `git revert <commit fasa ini>` atau padam folder tersebut. Tiada data, Rules atau fungsi produksi diubah, jadi tiada rollback produksi diperlukan.

## Cara ulang semua ujian
```
bash payments-candidates/tests/run-all-sandbox-tests.sh
# Matriks Rules lain: RULES=<fail> node rules-candidates/tests/rules.test.js (di dalam emulators:exec)
```
