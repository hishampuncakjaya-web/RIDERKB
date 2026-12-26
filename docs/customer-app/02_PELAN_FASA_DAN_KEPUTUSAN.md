# MYRIDERKU Customer App — Pelan Pembangunan Berfasa & Keputusan Pengasas

## A. Keputusan Pengasas yang diperlukan

Senarai rasmi D1–D15 Pengasas **tidak terdapat dalam repository**. Senarai di bawah ialah keputusan yang dikenal pasti semasa audit. Mohon Pengasas padankan dengan senarai D1–D15 rasmi dan luluskan secara bertulis.

| ID | Keputusan | Kenapa diperlukan | Bahagian yang dihentikan sehingga lulus |
|---|---|---|---|
| D1 | Kaedah log masuk Customer rasmi: E-mel+Kata Laluan (reka bentuk) / WhatsApp OTP (kod sedia ada) / kedua-duanya? Google & Apple? | Reka bentuk ≠ backend. `createCustomerOrder` (repo) mewajibkan `phoneVerified`. | Aktif sebahagian: UI e-mel/kata laluan dibina menggunakan Firebase Auth; tempahan akan ditolak backend jika syarat telefon masih dikuatkuasakan. |
| D2 | Sumber backend yang **sedang deployed** (folder `functions/` V91.x) perlu dimasukkan ke repo. | `index.js` repo lapuk; 5 callable hilang. | Semua perubahan backend. |
| D3 | Sasaran hosting LIVE: GitHub Pages / Netlify / Firebase Hosting? URL Customer App baharu? | Tiga konfigurasi hosting dalam repo. | Deployment. |
| D4 | Formula 79/19/2 (atau 79/21) menggantikan 80/20 sedia ada? Tarikh kuat kuasa? Pesanan lama kekal nilai tersimpan? | Kod sekarang 80/20 (K3). | Perubahan backend kewangan (tiada perubahan dibuat). |
| D5 | Caj hujan & caj kereta (+RM10): 100% Rider dan diasingkan daripada `price` komisen? Caj kereta: ikut komisen atau 100% Rider? | Kod sekarang memotong 20% daripada caj hujan. | Backend kewangan. |
| D6 | Tip: had minimum/maksimum, bila boleh diberi (sebelum/selepas), kaedah bayaran tip. | Tiada aliran tip. | UI tip (dipaparkan "belum aktif"). |
| D7 | Polisi Program Pembimbing: syarat kelayakan Pembimbing, asas 2% (tambang sahaja? marketplace?), tempoh, had, bila dikreditkan, cara pengeluaran. | Tiada data model/backend. | Ganjaran & kelayakan (UI hanya paparan, tiada nilai direka). |
| D8 | Polisi refund & pembatalan terhadap ganjaran Pembimbing dan wallet Rider. | Tiada polisi dalam repo. | Refund, clawback ganjaran. |
| D9 | Penyedia pembayaran: FPX (penyedia?), Maybank QRPayBiz (merchant ID/API), E-Wallet (TnG/Boost/GrabPay via penyedia?). | Tiada integrasi. | Semua bayaran dalam talian (dipaparkan "belum aktif"). |
| D10 | Syarat kelayakan COD ("layak selepas 3 kali bayar online" dalam reka bentuk) — luluskan? | Reka bentuk memaparkan syarat; backend tiada. | Penguatkuasaan COD (kini COD/tunai dibenarkan seperti sistem sedia ada). |
| D11 | Push notification: luluskan VAPID key + fungsi penghantar FCM. | `vapidKey` kosong. | Push latar belakang (notifikasi dalam-app + bunyi berfungsi). |
| D12 | Rules produksi baharu (berasaskan V85_3 + nod Customer/Referral) — kelulusan untuk ujian emulator & deploy. | K1, K4. | Deploy Rules. |
| D13 | Alamat tersimpan & kegemaran: simpan di peranti (Fasa 1) atau di Firebase `customers/{uid}/addresses` (perlu Rules baharu)? | Tiada nod/Rules. | Sinkronisasi merentas peranti. |
| D14 | Bahasa: terjemahan 中文 & தமிழ் disahkan oleh penutur asli sebelum LIVE? | Terjemahan disediakan oleh pembangun. | Label "LIVE" bagi bahasa ZH/TA. |
| D15 | Kelulusan bertulis deployment Customer App baharu & rancangan migrasi daripada `customer.html`. | Arahan Pengasas §12. | Deployment. |

## B. Pelan fasa

| Fasa | Skop | Bergantung | Status |
|---|---|---|---|
| **0** | Audit menyeluruh, laporan, senarai keputusan | — | **SIAP** |
| **1** | Customer App baharu (`customer-app/`): sistem reka bentuk Merah Diraja/Putih/Emas, 4 bahasa, semua 32 skrin + navigasi, aliran tempahan sebenar → `createCustomerOrder`, radar, tracking LIVE `orders/{id}.riderLoc`, rating, marketplace (baca `vshops`/`vmenu`), bunyi + mute, notifikasi dalam-app. Ciri yang belum diluluskan dipaparkan jelas sebagai "belum aktif" — tiada data rekaan. | D1 (sebahagian) | **SIAP (perlu UAT pada Firebase sebenar)** |
| 2 | Backend: pulihkan `functions/` deployed (D2), callable baharu `listCustomerOrders`, `customerCancelOrder`, `customerRateOrder`, semakan jarak pelayan, transaksi per-pesanan (bukan root). | D2 | Menunggu |
| 3 | Enjin kewangan & ledger: 79/19/2, tip, caj hujan berasingan, ledger tidak boleh ubah. | D4, D5, D6 | Menunggu |
| 4 | Program Pembimbing: `referralCodes`, `referrals/{uid}` (satu Pembimbing kekal, ditetapkan di pelayan sekali sahaja), `rewardLedger`, kelayakan, refund. | D7, D8 | Menunggu |
| 5 | Pembayaran dalam talian (FPX/QRPayBiz/E-Wallet) + webhook disahkan pelayan; COD eligibility. | D9, D10 | Menunggu |
| 6 | Rules produksi + ujian emulator role silang + App Check + FCM. | D11, D12 | Menunggu |
| 7 | UAT integrasi Customer → Backend → Rider → Vendor → Admin pada staging; ujian peranti Android. | 2–6 | Menunggu |
| 8 | Deployment (dengan backup & rollback) | D15 | Menunggu kelulusan bertulis |

## C. Reka bentuk data cadangan (untuk kelulusan D7, belum dilaksanakan)

```
referralCodes/{CODE}          : { uid }                       (tulis: pelayan sahaja)
users/{uid}/referral          : { code, mentorUid, linkedAt }  (mentorUid ditetapkan SEKALI oleh pelayan)
mentees/{mentorUid}/{uid}     : { role, joinedAt, eligible }   (baca: mentor; tulis: pelayan)
rewardLedger/{mentorUid}/{id} : { orderId, base, pct:2, amount, status: pending|credited|reversed, at }
```
Ganjaran hanya dikreditkan oleh pelayan selepas pesanan `selesai` + tempoh bantahan, dan dibalikkan (`reversed`) jika refund — tertakluk D7/D8.
