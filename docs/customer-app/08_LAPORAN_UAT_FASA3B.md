# Laporan UAT Fasa 3B — Customer App (SANDBOX)

Tarikh: 2026-12-12 · Branch: `claude/myriderku-customer-app-30q7uj`

**Status: penerimaan automatik SANDBOX sahaja.** Ini **bukan** UAT manusia pada peranti sebenar. Ujian dijalankan dalam Chromium tanpa paparan (Playwright) dengan Firebase tiruan dan emulasi CPU/rangkaian. UAT manusia (`07_SENARAI_SEMAK_UAT.md`) dan semakan staging masih wajib sebelum D15.

**Perkara yang tidak diubah:** backend LIVE, Firebase Rules LIVE, database, formula kewangan, konfigurasi pembayaran, kredensial, fail produksi, `index.js`, `database.rules.json` dan `firebase.json`. Tiada deploy, tiada merge dan tiada PR. Hanya `customer-app/` (tidak dirujuk oleh halaman LIVE) dan dokumen diubah.

## A. Ringkasan keputusan (dijalankan sebenar, 2026-12-12)

| Suite | Fail ujian | Keputusan | Bukti |
|---|---|---|---|
| E2E UI + keselamatan + axe-core | `tests/e2e.js` (AXE=axe-core 4) | **55/55 PASS** | `evidence/fasa3b/e2e.txt` |
| Luar talian (SW) | `tests/offline.js` | **5/5 PASS** | `evidence/fasa3b/offline.txt` |
| Kemas kini SW / cache lama / sambung semula | `tests/sw-update.js` (baharu) | **9/9 PASS** | `evidence/fasa3b/sw.txt` |
| Integriti vendor (checksum, tiada aset luar) | `tests/vendor-check.js` (baharu) | **PASS** (13 checksum, 6 rujukan) | `evidence/fasa3b/vendor.txt` |
| Bahasa & fallback | `tests/i18n-fallback.js` (baharu) | **20/20 PASS** | `evidence/fasa3b/i18n.txt` |
| Prestasi (emulasi Android rendah + rangkaian perlahan) | `tests/perf.js` (baharu) | **12/12 PASS** (bajet anggaran) | `evidence/fasa3b/perf.txt` |

Tangkapan skrin: `screenshots/fasa3b/` (radar, jejak, selesai, a11y jejak, dan login/bantuan/utama dalam BM/EN/中文/தமிழ்).

**Ujian mutasi.** Setiap mutasi dibuat sementara, kemudian dipulihkan. Tujuannya untuk membuktikan ujian benar-benar mengesan regresi.

| Mutasi | Dikesan oleh |
|---|---|
| Buang pembaikan `paint()` (butang penilaian kekal berputar) | XSS-IN-5 gagal |
| Buang `onCleanup(close)` picker | XSS-IN-2 gagal ("picker kekal terbuka selepas laluan bertukar"), diikuti 9 ujian lain |
| Buang `onCleanup(close)` sheet | Ujian a11y manual gagal |
| Kembalikan semakan bahasa lama `if (!I18N[lang])` | 2 ujian FALLBACK gagal (`__proto__`, `constructor`) |

## B. Item 1 — Audit CSP & SRI

**Keputusan reka bentuk.** SRI kini digantikan dengan **hos sendiri (self-hosting)**. Firebase tidak menerbitkan hash SRI, jadi pada Fasa 3 `gstatic` hanya dilindungi oleh CSP. Kini semua pustaka berada di `customer-app/vendor/`:
- Firebase compat 10.12.2: app, auth, database, functions.
- Leaflet 1.9.4.

Salinan ini sama bait demi bait dengan pakej npm rasmi. Checksum SHA-256 disenaraikan dalam `vendor/VENDOR.md` dan disahkan oleh `vendor-check.js`.

**Pengecualian yang dibuang (berbanding Fasa 3):**
- `unpkg.com` dan `www.gstatic.com`
- `www.google.com/recaptcha` (App Check tidak dimuat sehingga D11)
- `*.run.app` dan `*.firebaseio.com`
- `img-src https:` (umum) kini terhad kepada tile OSM dan `res.cloudinary.com`
- `font-src` dan `media-src`

**CSP semasa:**
- `default-src 'none'`
- skrip: `'self'`, `*.firebasedatabase.app` (long-polling RTDB) dan `apis.google.com` (log masuk Google, jika D1 meluluskan)
- `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`
- tiada `unsafe-eval`
- tiada `unsafe-inline` untuk skrip

**Ujian CSP:**
- Dasar dibaca dan disemak satu per satu.
- 0 pelanggaran sepanjang suite E2E.
- **Kawalan positif:** imej daripada hos yang tidak dibenarkan memang disekat. Ini membuktikan CSP berkuat kuasa.

**QR bayaran:** regex dihadkan kepada `https://res.cloudinary.com/` atau `data:image/png|jpeg|webp`.

**Pengecualian yang dikekalkan (diterima, dengan sebab):**
- `style-src 'unsafe-inline'`: app menggunakan atribut `style=""` dan Leaflet menetapkan gaya sebaris. Risiko rendah kerana skrip tetap disekat. Untuk dibuang kemudian (lihat J).
- `frame-src riderkb-fe7e1.firebaseapp.com`: diperlukan oleh Firebase Auth (iframe pengendali auth).

**Had:** hos Firebase sebenar tidak dihubungi dalam ujian. Wajib semak konsol (tiada `Refused to …`) di staging. Ini telah ditambah ke UAT 8.1.

## C. Item 2 — Service Worker: versi, cache lama, sambung semula

Keputusan `sw-update.js` (9/9):
1. Senarai SHELL sama dengan aset setempat dalam `index.html`.
2. Versi semasa aktif.
3. Apabila versi baharu diterbitkan (CACHE+1 dan app.js baharu), banner "Versi baharu tersedia" dipaparkan. Halaman **tidak dimuat semula secara paksa**, jadi borang pengguna tidak hilang.
4. Cache lama (`myr-customer-v<lama>` dan `v0`) dipadam dalam ≤5 s dan tidak muncul semula.
5. Cache LIVE `myriderku-v89-online-fix` **tidak disentuh**.
6. Butang "Muat semula" memuatkan kod baharu.
7. Selepas kemas kini, mod luar talian menggunakan cache baharu. Apabila talian kembali, banner disembunyikan dan toast "dipulihkan" dipaparkan.
8. Tiada URL luar atau respons API dicache (API sentiasa ke rangkaian).
9. Tiada ralat JS.

Selain itu: `install` menggunakan `cache:'reload'` (tidak mengambil salinan HTTP lama), dan `r.update()` berjalan setiap 30 minit. Versi semasa: `myr-customer-v4`.

## D. Item 3 — Pesanan pendua apabila internet putus/kembali

| Ujian | Senario | Keputusan |
|---|---|---|
| DUP-1 | Luar talian semasa tekan Hantar | Tiada panggilan dihantar; mesej "luar talian" dipaparkan |
| DUP-2 | Klik berganda semasa pelayan lambat | 1 panggilan, 1 pesanan |
| DUP-3 | Respons hilang selepas pesanan disimpan | App kesan pesanan sedia ada; tiada pendua |
| DUP-4 | Gagal sebelum disimpan, kemudian cuba semula | `orderId` sama; 1 pesanan |
| DUP-5 | Disimpan tetapi rangkaian putus, kemudian cuba semula | Pelayan tolak (`already-exists`); app buka pesanan asal |

**Risiko terbuka (J-7).** `pendingId` ditetapkan semula apabila lokasi diubah. Jika pengguna mengubah lokasi selepas kegagalan yang tidak pasti, pesanan kedua boleh tercipta. Ini direka begitu (lokasi baharu = pesanan baharu), tetapi perlu keputusan UX.

Perlindungan muktamad terhadap pendua bergantung pada backend: V89.1/V92 calon menolak `orderId` yang sudah wujud. `index.js` root (S3) **tidak** menolaknya.

## E. Item 4 — XSS (termasuk DOM-based)

Setiap ujian memeriksa:
- `window.__pwned`
- `img[src=x]`, `svg[onload]`, skrip sebaris
- atribut `on*`, `iframe`, `object`, `embed`

| Ujian | Sumber input |
|---|---|
| XSS-IN-1 | Akaun: nama, telefon, alamat |
| XSS-IN-2 | Alamat tersimpan: picker, carian picker, label |
| XSS-IN-3 | Hantar barang: alamat ditaip, nota, penerima → semak → bayar → radar |
| XSS-IN-4 | Carian Marketplace (borang → hash) |
| XSS-IN-5 | Komen penilaian |
| XSS-IN-6 | Daftar: nama; kod rujukan berbahaya **ditolak** |
| XSS-DOM-1 | Setiap laluan hash dengan parameter berbahaya |
| XSS-DOM-2 | localStorage dicemari (profil, alamat, pesanan, notifikasi, kegemaran, draf, `myr.lang`) |
| KESELAMATAN XSS | Data pelayan (rider, ref, servis) dan URL berbahaya |

Keputusan: semua PASS.

**Semakan statik:** 332 interpolasi templat (115 disemak manual) serta sink bukan templat (`innerHTML`, `href`/`src`, `window.open`). Tiada data pengguna/pelayan tanpa `esc()` ditemui.

**Pepijat sebenar yang ditemui dan dibaiki:**
- Butang penilaian/pengesahan kekal berputar selepas berjaya (`paint()` kini menjejak tandatangan mod|dinilai|disahkan).
- `myr.lang="__proto__"` atau `"constructor"` diterima sebagai bahasa (html `lang="__proto__"`). Kini hanya ms/en/zh/ta diterima, dan `t()` menggunakan `hasOwnProperty`.

## F. Item 5 — Aksesibiliti radar & jejak pesanan

**axe-core WCAG 2.1 A/AA**, 0 pelanggaran serius/kritikal, pada skrin:
- Login, Daftar, Lupa kata laluan
- 14 skrin utama
- Mod pesanan: radar, semakan, jejak (peta), picker, selesai, dinilai, batal

**Pembaikan:**
- Kontras teks hijau (`--ok-t:#13703B`).
- `#app` tidak lagi `aria-live` (sebelum ini pembaca skrin membaca semula seluruh skrin).
- Kawasan `#srs` (`role=status`) kini mengumumkan perubahan status pesanan sahaja.
- Peta jejak mempunyai `role=region` dan label 4 bahasa.
- Penanda rider mempunyai `title`.
- Bintang penilaian mempunyai `aria-pressed` dan label 4 bahasa.

**Ujian manual automatik:**
- `prefers-reduced-motion` menghentikan animasi radar.
- Tab sampai ke butang Batal.
- Status diumumkan.
- Bintang melaporkan `aria-pressed`.

**Had:** belum diuji dengan TalkBack sebenar. Ini dimasukkan ke UAT 8.5.

## G. Item 6 — Prestasi (Android rendah + rangkaian perlahan)

Kaedah:
- Pendikitan CPU dan rangkaian melalui Chrome DevTools Protocol.
- Pelayan gzip.
- Bait SDK Firebase sebenar dimuat turun dan dihurai, tetapi pelaksanaannya diganti tiruan. Oleh itu angka ini ialah **had bawah** dan **bukan ukuran peranti sebenar**.

| Metrik | Profil A: CPU 4x, 1.6 Mbps, RTT 150 ms | Profil B: CPU 6x, 400 Kbps, RTT 400 ms |
|---|---|---|
| Lawatan pertama: borang login sedia | 4095 ms (bajet 5000) | 9451 ms (bajet 12000) |
| FCP lawatan pertama | 2556 ms | 7900 ms |
| Muat turun lawatan pertama | 198 KB gzip | 198 KB |
| Lawatan ulangan (SW): sedia / FCP | 1927 / 212 ms | 2105 / 500 ms |
| Login → skrin utama | 167 ms | 210 ms |
| Navigasi skrin (maksimum) | 56 ms | 55 ms |
| Buka peta | 151 ms | 152 ms |
| Heap selepas 20 kitaran / peta tertinggal | +0.08 MB / 0 | +0.08 MB / 0 |

**Cadangan (belum dilaksanakan; tiada keputusan Pengasas diperlukan, tetapi mengubah tingkah laku):**
1. Splash minimum 1.3 s (`splashMin`) mendominasi lawatan ulangan.
2. Muat Leaflet (42 KB) hanya apabila peta dibuka.
3. Gunakan `defer` pada skrip.

**Protokol peranti sebenar (UAT 8.2–8.4):**
- Telefon Android ≤3 GB RAM (cth. Android Go), Chrome terkini.
- Chrome DevTools → Remote debugging (`chrome://inspect`).
- Lighthouse mod Mobile, sasaran Performance ≥70.
- Rekod FCP/LCP/TBT.
- Uji di kawasan isyarat 3G sebenar.
- Ulang 3 kali; ambil median.

## H. Item 7 — Bahasa & fallback

**Perubahan:**
- 40+ teks BM berkod keras dipindahkan ke `i18n.js` dalam 4 bahasa (273 kunci setiap bahasa). Ini termasuk:
  - semua mesej ralat Firebase/pelayan (`fbMsg`)
  - "Kod jemputan tidak sah"
  - ralat peta dan harga
  - No. akaun, FAQ (4 soalan)
  - notis Terma/Privasi
  - notifikasi pelayar, "Disekat"
  - nota alamat D13, nota marketplace, nota VAPID
  - label aria (navigasi, menu, tunjuk kata laluan)
- Peraturan `t()`: bahasa → BM → nama kunci. Hanya rentetan milik objek sendiri diterima.

**Ujian `i18n-fallback.js` (20/20):**
- Setiap kunci `t('…')` yang digunakan wujud dalam BM.
- Liputan en/zh/ta lengkap: tiada kunci hilang, tiada kunci lebih, tiada nilai kosong.
- Placeholder `{n}`/`{s}`/`{d}` konsisten dalam semua bahasa.
- Imbasan statik menunjukkan tiada teks BM kelihatan di luar `t()`.
- Bagi setiap bahasa:
  - `html lang` betul
  - butang login dan label aria diterjemah
  - ralat log masuk diterjemah
  - FAQ diterjemah
  - tangkapan skrin diambil
- Kunci yang dipadam semasa runtime daripada en/zh/ta jatuh balik ke **teks BM**, bukan nama kunci.
- Kunci yang tiada dalam semua bahasa memaparkan nama kunci tanpa ranap.
- `myr.lang` = `xx`, `__proto__`, `constructor`, `123` atau `null` jatuh balik ke BM.
- Tukar bahasa berkuat kuasa serta-merta dan kekal selepas muat semula.

**Kekal BM secara sengaja:**
- Mesej WhatsApp kepada Rider/sokongan dan nota `[Berat …]` kepada pelayan, untuk operasi.
- Teks polisi ganjaran Program Pembimbing. Terjemahan teks polisi boleh mengubah maksud, jadi ia perlu kelulusan Pengasas bersama D7/D14.

**D14 masih terbuka:** terjemahan 中文 dan தமிழ் disediakan oleh pembangun dan **perlu disemak penutur asli**.

## I. Fail berubah (Fasa 3B)

| Fail | Perubahan |
|---|---|
| `customer-app/vendor/**` (baharu) | Firebase 10.12.2 compat + Leaflet 1.9.4 hos sendiri, lesen, `VENDOR.md` (SHA-256) |
| `customer-app/index.html` | CSP diketatkan; skrip daripada `vendor/`; App Check dibuang; `#srs` live region; versi aset v4/v5 |
| `customer-app/sw.js` | `myr-customer-v4`; SHELL termasuk vendor; `cache:'reload'`; cabang CDN dibuang |
| `customer-app/app.js` | Pengawal luar talian/klik berganda; banner versi baharu; `paint()` (pembaikan); a11y; QR regex; i18n semua teks; pengawal bahasa `__proto__` |
| `customer-app/i18n.js` | +~45 kunci × 4 bahasa |
| `customer-app/app.css` | `--ok-t`, `.updbar`, `.sr` |
| `customer-app/tests/{e2e,offline,mock-firebase}.js` | DUP-1..5, XSS-IN-1..6, DOM-1..2, CSP kawalan positif, axe mod pesanan, a11y manual |
| `customer-app/tests/{sw-update,perf,vendor-check,i18n-fallback}.js` (baharu) | Suite baharu |
| `docs/customer-app/08_…`, `evidence/fasa3b/`, `screenshots/fasa3b/`, `CHANGELOG.md`, `07_…` | Dokumen dan bukti |

**Rollback:**
- `git revert <commit Fasa 3B>`, atau
- `git checkout 3485cce -- customer-app/`

Tiada fail LIVE terlibat. Pengguna yang sudah mempunyai SW lama akan menerima versi yang dipulihkan melalui mekanisme kemas kini yang sama. Untuk itu, naikkan `CACHE` semasa rollback.

## J. Isu belum selesai

### Keselamatan backend/Rules (daripada laporan 05; perlukan Pengasas)
| # | Isu | Tahap | Keputusan berkaitan |
|---|---|---|---|
| S1 | `database.rules.json` di `main` terbuka read/write `true` | KRITIKAL (jika ditampal) | D12 — jalankan `semak-rules-produksi.sh` |
| S2 | Pepijat transaksi null-first dalam 5 fungsi backend | TINGGI | D2 |
| S3 | `index.js` root membenarkan pesanan ditimpa dengan `orderId` sama | TINGGI | D2 |
| S4 | Sumber backend V91 yang deployed tiada dalam repo | TINGGI | D2 |
| S5 | Transaksi pada akar pangkalan data | SEDERHANA | D2 |
| S6 | `riderPay` 80% dan caj hujan dalam `price` ≠ 79/19/2 | Kewangan | D4, D5 |

### Customer App
| # | Isu | Cadangan |
|---|---|---|
| J-1 | `style-src 'unsafe-inline'` | Pindah `style=""` ke kelas CSS; nonce/hash |
| J-2 | Hos Firebase sebenar belum diuji di bawah CSP | UAT 8.1 di staging |
| J-3 | Pengepala keselamatan HTTP (HSTS, `X-Content-Type-Options`, `frame-ancestors` melalui pengepala) bergantung pada hos | D3 |
| J-4 | Splash minimum 1.3 s | Kurangkan untuk lawatan ulangan |
| J-5 | Leaflet dimuat pada setiap lawatan | Muat malas |
| J-6 | Prestasi diukur secara emulasi | UAT 8.2–8.4 pada peranti sebenar |
| J-7 | `pendingId` ditetapkan semula apabila lokasi diubah selepas kegagalan tidak pasti | Keputusan UX: amaran "semak Pesanan Saya dahulu" |
| J-8 | Terjemahan ZH/TA belum disemak penutur asli; teks polisi Pembimbing hanya dalam BM | D14, D7 |
| J-9 | TalkBack sebenar belum diuji | UAT 8.5 |
| J-10 | App Check tidak dimuat | D11 |

### Keputusan Pengasas yang masih terbuka
D1 (kaedah log masuk), D2 (sumber V91), D3 (hosting), D4–D5 (formula/caj), D6 (tip), D7–D8 (polisi Pembimbing/refund), D9 (penyedia bayaran), D10 (COD), D11 (VAPID/App Check), D12 (Rules produksi), D13 (alamat di Firebase), D14 (terjemahan), D15 (kelulusan deploy).

Bahagian yang bergantung pada keputusan ini **tidak** disentuh dalam Fasa 3B.
