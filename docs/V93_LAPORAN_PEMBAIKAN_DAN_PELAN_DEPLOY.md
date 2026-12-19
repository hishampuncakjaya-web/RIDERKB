# MYRIDERKU V93: laporan pembaikan dan pelan deploy terkawal

Cawangan: `claude/myriderku-customer-app-30q7uj`. Tiada merge ke `main`, tiada deploy dan tiada perubahan pada sistem LIVE (`https://riderkb-fe7e1.web.app/`, projek `riderkb-fe7e1`). Semua ujian dijalankan pada Firebase Emulator projek `demo-myriderku`.

## 1. Fungsi yang dibaiki dan dibina

| Kawasan | Fail | Ringkasan |
|---|---|---|
| 5 callable yang dipanggil LIVE tetapi tiada dalam sebarang sumber GitHub | `functions/marketplace.js`, `functions/customer.js` | `createMarketplaceOrder` (harga dikira server daripada `vmenu`), `cancelMarketplaceOrder`, `customerCancelOrder`, `riderSaveProof`, `riderPublishLocation` |
| Jambatan frontend | `v81-callables.js` (V93) | 14 → 37 pemetaan. Halaman memanggil `?v=93`. Atribusi `?ref=` automatik. |
| Formula kewangan Pengasas | `functions/lib/finance.js`, `functions/settle.js` | Rider 79 / MYRIDERKU 19 / Pembimbing 2 (atau 79/21/0). Marketplace: Pembimbing Vendor 10% dan Pembimbing Customer 5% diambil daripada bahagian MYRIDERKU. Tip 100% kepada Rider. Caj hujan diasingkan daripada upah. Kiraan dibuat dalam sen; baki pembundaran pergi kepada MYRIDERKU. |
| Ledger | `functions/lib/ledger.js` | Entri idempoten (`<id>__<jenis>`). Penanda `walletApplied` dalam transaksi nod wallet menghalang potongan berganda. Status: recorded → pending → approved → applied / rejected / void. |
| Auto-dispatch | `functions/dispatch.js` | Hingga 5 rider terdekat dalam radius 15 km. Syarat: lokasi segar (≤3 min), diluluskan, online, wallet COD cukup, kenderaan sepadan. Tawaran eksklusif 60 s, kemudian terbuka. Rider boleh tolak tawaran. |
| Marketplace → penghantaran | `functions/index.js` (`updateVendorOrderStatus`) | Apabila vendor terima pesanan, server mencipta `orders/{id}` dan memanggil rider. Klien tidak lagi menulis `orders/` terus (`customer-shop.html`). |
| Program Pembimbing | `functions/pembimbing.js`, `pembimbing.html` | Kod unik `MRxxxxxx`. Pautan WhatsApp, Facebook dan Telegram; TikTok guna salin pautan. Klik direkod melalui `refClick` (IP di-hash, satu kiraan sehari). Tuntutan sekali, dalam 7 hari. Anti-penipuan: rujukan sendiri, kitaran, peranti sama dan velocity. Semua ganjaran menunggu kelulusan Admin. |
| Pembayaran Billplz | `functions/payments.js`, `bayaran.html` | Fail-closed tanpa kredensial. Webhook disahkan dengan X-Signature, kemudian disemak semula dengan GET bil sebelum ditanda `paid`. Tanda bayar idempoten. Halaman `bayaran.html` hanya memaparkan status daripada backend. |
| Pengeluaran | `functions/payments.js`, `pengeluaran.html` | Amaun ditahan serta-merta melalui ledger dengan guard baki. Caj ditanggung pemohon. Admin lulus (Payment Order hanya jika `payoutApiEnabled`) atau tolak (baki dipulangkan), kemudian tandakan dibayar. |
| Panel Admin | `admin-kewangan.html` (pautan "💰 Kewangan" dalam `admin.html`) | Status formula, aktivasi bertaip "AKTIF", `autoApplyWallet`, ringkasan ledger, rekonsiliasi Billplz, ganjaran Pembimbing, bendera fraud dan pengeluaran. |
| Rider | `rider.html` | Butang "Tolak tawaran". "Langkau" dalam popup kerja turut menolak tawaran supaya beralih kepada rider seterusnya. Mesej jelas jika order sedang ditawarkan kepada rider lain. Pautan 🏦 pengeluaran dan 🤝 Pembimbing. |
| Pepijat transaksi cache-basi | `functions/lib/tx.js` | Admin SDK menjalankan fungsi transaksi pada cache tempatan. Jika fungsi pulangkan `undefined` kerana cache masih `null`, transaksi terhenti tanpa menyemak pelayan. Pembaikan: baca semula sekali dan cuba lagi. **Masalah yang sama berkemungkinan wujud dalam kod LIVE V89–V91.** |
| Rules | `rules-candidates/database.rules.V93_CANDIDATE.json` | V92 ditambah nod baharu: ledger, pembimbing, referrals, refCodes, refClicks, refClickGuard, fraudFlags, dispatch, riderOffers, mkIndex, billIndex, withdrawals (owner query), promoKit. Juga `walletApplied` dikunci, dan `.indexOn` ditambah. |

## 2. Kawalan formula (tiada perubahan senyap)

* Sehingga Pengasas menekan "Aktifkan formula Pengasas" di `admin-kewangan.html`, **semua pesanan kekal dengan kiraan LIVE semasa** (rider 80%, tiada entri ledger). Nilai yang ditulis: `settings/finance.formulaStart`.
* Selepas aktivasi, formula hanya terpakai kepada pesanan **baharu** (`createdAt ≥ formulaStart`).
* `autoApplyWallet` lalai MATI. Dalam keadaan ini entri ledger direkod tetapi wallet tidak diubah sehingga Admin menggunakan `adminApplyLedger`. Ini membolehkan semakan selari sebelum wallet sebenar terjejas.

Contoh yang diuji: upah RM7.40, COD, tanpa Pembimbing.

| Pihak | Peratus | Jumlah |
|---|---|---|
| Rider | 79% | RM5.84 |
| MYRIDERKU | 21% | RM1.56 |

Komisen RM1.56 dipotong daripada wallet rider, jadi wallet turun daripada RM100.00 kepada RM98.44 (ujian `v93-journey`).

## 3. Ujian dan keputusan sebenar (emulator, 2026-12-12)

| Suite | Fail | Keputusan |
|---|---|---|
| Perjalanan backend penuh: Customer → Vendor → Rider → GPS → bayaran → ledger → Pembimbing → Admin, termasuk keselamatan, serentak, kegagalan bayaran, pembatalan, idempotensi | `functions/tests/v93-journey.test.js` | **40/40 PASS** |
| Regresi backend sedia ada (Fasa 2B) terhadap V93 | `functions-candidates/tests/backend-regression.test.js` | **64/64 PASS** |
| Rules V92 terhadap V93 (tiada regresi) | `rules-candidates/tests/rules.test.js` dengan `RULES=V93` | **74/74 PASS** |
| Rules nod baharu V93 | `rules-candidates/tests/rules-v93.test.js` | **17/17 PASS** |
| Pelayar sebenar (Chromium) pada emulator Auth + RTDB + Functions dengan Rules V93 | `functions/tests/ui-e2e.emulator.js` | **13/13 PASS** |

Liputan ujian pelayar: kod Pembimbing dan pautan kongsi; atribusi `?ref=` automatik; rujukan sendiri ditolak; pengeluaran rider; had baki minimum; gate Admin; lulus/manual/dibayar; aktivasi formula bertaip; ringkasan ledger; bukan admin disekat; tiada ralat JS.

Had ujian:
* Billplz diuji dengan stub tempatan, bukan sandbox sebenar, kerana tiada kredensial.
* Halaman utama `customer.html`, `vendor.html` dan `rider.html` tidak dipandu penuh dalam pelayar (bergantung pada OTP WhatsApp, PWA gate dan GPS peranti). Logik backend yang mereka panggil diuji melalui suite backend.

## 4. Isu belum selesai

1. **S5:** transaksi peringkat akar (`db.ref("/")`) dalam `acceptOrder`, `releaseCodReservation`, `adminAdjustRiderWallet` dan `riderUpdateOrderStatus` dikekalkan seperti LIVE. Ia selamat tetapi berat apabila data membesar; ia perlu dipecah kepada transaksi nod.
2. Pembayaran dalam talian di `customer.html` dan `customer-shop.html` masih menggunakan QR/transfer manual LIVE. `paymentCreate` sedia, tetapi **butang Billplz tidak diaktifkan** sehingga kredensial wujud dan Pengasas meluluskannya.
3. Format checksum Billplz Payment Order v5 perlu disahkan dengan dokumentasi semasa Billplz sebelum `payoutApiEnabled` dihidupkan.
4. Pusat promo (poster, video, caption, hook, hashtag): nod `promoKit` dan Rules sudah sedia, tetapi **kandungan mesti dibekalkan Pengasas**. Tiada kandungan direka bagi pihak Pengasas.
5. Reka bentuk semula UI penuh setaraf GrabFood/foodpanda belum dibuat. Halaman baharu sudah menggunakan Royal Red #D70000, Gold #D4AF37 dan Navy #0B1B3D.
6. Penyatuan hos: Netlify dan GitHub Pages masih dibenarkan dalam Auth `authorizedDomains`. Jangan buang sehingga terbukti tidak digunakan (rujuk audit infra).

## 5. Keputusan Pengasas yang masih terbuka

* **D5:** caj kereta (+RM10) dianggap sebahagian upah dan dibahagi 79/19/2. Sahkan.
* **D7:** takrif Pembimbing "layak". Pelaksanaan semasa: akaun mentor aktif dan tiada `hold` fraud. Sahkan atau tetapkan syarat lain, contohnya minimum pesanan.
* **D9:** penyedia pembayaran (Billplz) dan pengaktifan Payment Order.
* **D11:** App Check (kunci reCAPTCHA) dan VAPID untuk push.
* **D12:** kelulusan Rules V93 ke produksi.
* **D15:** kelulusan deploy.
* Nilai `withdrawMin` (lalai RM20) dan `withdrawFee` (lalai RM0) dalam `settings/payments`.

## 6. Akses yang diperlukan (tidak tersedia dalam sesi ini)

| Akses | Untuk apa |
|---|---|
| Google Cloud Shell / `firebase login` sebagai pemilik `riderkb-fe7e1` | deploy Functions dan Rules, dan memastikan versi Functions LIVE |
| Billplz: API key, X-Signature key, Collection ID dan Payout Collection ID (sandbox dahulu) | `firebase functions:secrets:set BILLPLZ_API_KEY` dan `BILLPLZ_XSIGN_KEY` |
| Kebenaran rangkaian sesi ke `*.web.app` dan `*.cloudfunctions.net` (ditolak dalam sesi ini) | pengesahan URL LIVE dari sini |

## 7. Pelan deploy terkawal (untuk dijalankan Pengasas di Cloud Shell)

> **Jangan jalankan `firebase deploy` tanpa `--only`.** `firebase.json` dalam repo menunjuk `database.rules.json` dan akan menimpa Rules LIVE. `--only functions` tanpa nama fungsi pula boleh menawarkan pemadaman fungsi LIVE yang tiada dalam sumber.

```bash
# 0. Sandaran (WAJIB)
cd ~/RIDERKB && git fetch origin && git checkout claude/myriderku-customer-app-30q7uj && git pull
mkdir -p ~/backup-v93 && firebase database:get / --project riderkb-fe7e1 > ~/backup-v93/rtdb-$(date +%F-%H%M).json
curl -s "https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app/.settings/rules.json?access_token=$(gcloud auth print-access-token)" > ~/backup-v93/rules-live.json
gcloud functions list --project riderkb-fe7e1 --regions asia-southeast1 > ~/backup-v93/functions-live.txt

# 1. Pratonton Hosting (tidak menjejaskan LIVE)
firebase hosting:channel:deploy pratonton-v93 --expires 7d --project riderkb-fe7e1

# 2. Functions: fungsi sedia ada + baharu, TANPA fungsi pembayaran (rahsia Billplz belum wujud)
cd functions && npm ci && cd ..
firebase deploy --project riderkb-fe7e1 --only functions:acceptOrder,functions:releaseCodReservation,functions:updateVendorOrderStatus,functions:adminAdjustRiderWallet,functions:riderUpdateOrderStatus,functions:riderMarkArrival,functions:customerConfirmReceipt,functions:getCustomerSession,functions:saveCustomerProfile,functions:adminListCustomers,functions:adminSetCustomerBlocked,functions:createCustomerOrder,functions:listRiderOrders,functions:startWhatsAppOtp,functions:verifyWhatsAppOtp,functions:listCustomerOrders,functions:customerCancelOrder,functions:riderDeclineOrder,functions:createMarketplaceOrder,functions:cancelMarketplaceOrder,functions:riderSaveProof,functions:riderPublishLocation,functions:pembimbingMe,functions:pembimbingClaim,functions:pembimbingDevice,functions:pembimbingDashboard,functions:refClick,functions:adminListRewards,functions:adminReviewReward,functions:adminResolveFlag,functions:adminApplyLedger,functions:adminLedgerSummary,functions:adminSettleOrder,functions:paymentStatus,functions:withdrawRequest,functions:adminReviewWithdrawal

# 3. Rules V93 (selepas kelulusan D12): semak perbezaan dahulu
diff <(python3 -m json.tool ~/backup-v93/rules-live.json) <(python3 -m json.tool rules-candidates/database.rules.V93_CANDIDATE.json) | less
cp rules-candidates/database.rules.V93_CANDIDATE.json database.rules.json && firebase deploy --only database --project riderkb-fe7e1

# 4. Hosting LIVE (selepas pratonton lulus)
firebase deploy --only hosting --project riderkb-fe7e1

# 5. Pembayaran (hanya selepas kredensial Billplz sandbox wujud)
firebase functions:secrets:set BILLPLZ_API_KEY --project riderkb-fe7e1
firebase functions:secrets:set BILLPLZ_XSIGN_KEY --project riderkb-fe7e1
printf 'BILLPLZ_COLLECTION_ID=xxxx\nBILLPLZ_PAYOUT_COLLECTION_ID=BELUM_DITETAPKAN\nBILLPLZ_SANDBOX=true\n' > functions/.env.riderkb-fe7e1
firebase deploy --project riderkb-fe7e1 --only functions:paymentCreate,functions:billplzWebhook,functions:adminReconcilePayments
```

`withdrawRequest` dan `adminReviewWithdrawal` tidak memerlukan rahsia Billplz, jadi aliran pengeluaran manual boleh digunakan sebelum Billplz wujud. Untuk mengaktifkan Payment Order API kemudian: tambah `secrets: PAY_SECRETS` pada `adminReviewWithdrawal`, deploy semula, dan tetapkan `settings/payments/payoutApiEnabled = true`.

**Firebase Hosting:** firebase.json dalam repo tiada blok `hosting`. Gunakan `firebase.json` yang digunakan untuk LIVE di Cloud Shell (rujuk audit infra, langkah "cari firebase.json"). Pastikan `public` menunjuk ke folder yang mengandungi fail repo ini.

### Rollback

* **Functions:** deploy semula sumber sebelum ini dari Cloud Shell, atau gunakan `gcloud run services update-traffic <fungsi> --to-revisions=<revisi-lama>=100 --region asia-southeast1` (Functions Gen2 = Cloud Run).
* **Rules:** `firebase deploy --only database` dengan `~/backup-v93/rules-live.json` disalin ke `database.rules.json`.
* **Hosting:** Firebase Console → Hosting → Release history → *Rollback*.
* **Formula:** padam `settings/finance/formulaStart`. Pesanan baharu kembali ke kiraan LIVE; entri ledger kekal untuk audit.

## 8. Pengesahan URL LIVE

**Belum dapat disahkan dari sesi ini.** Proksi rangkaian menyekat `riderkb-fe7e1.web.app` dan Pengasas menolak permintaan akses rangkaian. Selepas deploy, jalankan `docs/infra/audit-readonly-cloudshell.sh` di Cloud Shell. Skrip itu membandingkan sha256 fail LIVE dengan GitHub dan menguji endpoint Functions.
