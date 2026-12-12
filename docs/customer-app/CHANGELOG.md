# Changelog — MYRIDERKU Customer App

## [Fasa 3B — pengerasan & UAT automatik] 2026-12-12 — branch `claude/myriderku-customer-app-30q7uj`
Laporan: `docs/customer-app/08_LAPORAN_UAT_FASA3B.md` · bukti: `evidence/fasa3b/`, `screenshots/fasa3b/`
- Firebase 10.12.2 & Leaflet 1.9.4 kini hos sendiri (`customer-app/vendor/`, SHA-256 disahkan); CSP diketatkan (unpkg, gstatic, recaptcha, run.app, img https: dibuang). Menggantikan SRI unpkg Fasa 3.
- SW `myr-customer-v4`: banner versi baharu (tanpa muat semula paksa), pembersihan cache lama, `cache:'reload'`.
- Pengawal luar talian & klik berganda pada Hantar pesanan; ujian DUP-1..5.
- Pembaikan: butang penilaian kekal berputar; `myr.lang="__proto__"` diterima sebagai bahasa.
- A11y: live region status khusus, label peta, `aria-pressed` bintang, kontras hijau.
- Semua teks UI melalui i18n (273 kunci × 4 bahasa).
- Suite baharu: `sw-update.js` 9/9, `perf.js` 12/12, `vendor-check.js`, `i18n-fallback.js` 20/20. E2E 55/55, offline 5/5.

## [Fasa 3 — pengerasan] 2026-12-12 — branch `claude/myriderku-customer-app-30q7uj`
Laporan: `docs/customer-app/06_LAPORAN_FASA3_PENGERASAN.md` · UAT: `07_SENARAI_SEMAK_UAT.md`
- CSP, referrer policy, Leaflet `unpkg` + SRI (customer-app sahaja).
- Ujian XSS (+ujian mutasi), CSP/SRI, axe-core WCAG 2.1 AA (14 skrin); kontras kedai tutup dibaiki.
- Service Worker `customer-app/sw.js` (skop sendiri) + banner luar talian 4 bahasa; ujian `offline.js` 5/5.
- Audit XSS statik halaman LIVE: tiada XSS ditemui (laporan sahaja; fail LIVE tidak diubah).
- E2E 41/41.

## [Fasa 2B — audit & calon] 2026-12-12 — branch `claude/myriderku-customer-app-30q7uj`
Laporan: `docs/customer-app/05_LAPORAN_FASA2B_AUDIT_KESELAMATAN_BACKEND.md`

### Ditambah (calon / ujian, TIDAK di-deploy)
- Ujian regresi 15 fungsi backend sedia ada (`functions-candidates/tests/backend-regression.test.js`).
- Calon backend V92 berasaskan `staging-v89-1:functions/index.js` + pembaikan transaksi null-first + callable Customer (`functions-index.V92_CANDIDATE.js`, `backend-V92.patch`) — 64/64.
- Calon pembayaran sandbox (`payments-candidates/`) — 17/17; FPX/QRPayBiz/E-Wallet fail-closed.
- `rules-candidates/semak-rules-produksi.sh` (baca sahaja, untuk Pengasas).

### Diubah
- Rules V92 calon: nod `payments/`; ujian Rules 52 → 74 (74/74).

### Tidak diubah
- `index.js`, `database.rules.json`, `firebase.json`, semua halaman LIVE, formula kewangan, kredensial.

## [Fasa 2 — calon] 2026-12-11 — branch `claude/myriderku-customer-app-30q7uj`

### Ditambah (calon, TIDAK di-deploy)
- `rules-candidates/database.rules.V92_CANDIDATE.json` + 52 ujian emulator (52/52 PASS).
- `functions-candidates/customer-callables.CANDIDATE.js` (`listCustomerOrders`, `customerCancelOrder`) + 12 ujian (12/12 PASS).
- `docs/customer-app/04_LAPORAN_FASA2_RULES_CALLABLE.md`.

### Diubah
- `customer-app/app.js`: *Pesanan Saya* memanggil `listCustomerOrders` (jatuh balik ke senarai peranti); pembetulan skrin kosong tidak memanggil pelayan.
- `customer-app/tests/*`: handler tiruan + ujian sejarah merentas peranti (E2E 37/37 PASS).

### Tidak diubah
- Rules produksi, backend `index.js`, fail LIVE, formula kewangan, kredensial.

## [Fasa 1] 2026-12-09 — branch `claude/myriderku-customer-app-30q7uj`

### Ditambah (fail baharu sahaja)
- `docs/customer-app/01_LAPORAN_AUDIT_CUSTOMER.md` — audit menyeluruh repo, backend, Rules, auth, aliran & integrasi.
- `docs/customer-app/02_PELAN_FASA_DAN_KEPUTUSAN.md` — pelan fasa 0–8 dan senarai keputusan Pengasas D1–D15.
- `docs/customer-app/03_LAPORAN_QA_FASA1.md` — keputusan ujian.
- `customer-app/index.html`, `app.js`, `app.css`, `i18n.js`, `manifest.webmanifest` — Customer App baharu (Merah Diraja / Putih / Emas, 4 bahasa).
- `customer-app/tests/mock-firebase.js`, `customer-app/tests/e2e.js` — ujian UI automatik (Firebase tiruan; tidak menyentuh produksi).

### Tidak diubah (sengaja)
- Semua fail LIVE: `customer.html`, `customer-track.html`, `customer-shop.html`, `common.js`, `v81-callables.js`, `index.js`, `firebase-config.js`, `sw.js`, semua fail Rules, `rider.html`, `vendor.html`, `admin.html`.
- Formula kewangan, Firebase Rules produksi, kredensial, konfigurasi hosting.

### Integrasi dengan sistem sedia ada
| Tindakan | Mekanisme | Sama seperti LIVE? |
|---|---|---|
| Hantar tempahan | callable `createCustomerOrder` | Ya (payload `{orderId, order, contact}`) |
| Profil | callable `getCustomerSession`, `saveCustomerProfile` | Ya |
| Jejak masa nyata | `orders/{id}` `.on('value')` termasuk `riderLoc` | Ya |
| Batal | callable `customerCancelOrder` | Ya (nama sama dengan `customer-track.html`) |
| Sahkan terima | callable `customerConfirmReceipt` | Ya |
| Penilaian | tulis `orders/{id}/rating` `{stars,t,c}` | Ya (sama seperti `customer-track.html`; dicadang pindah ke callable — K9) |
| Marketplace | baca `vshops`; pesanan melalui `customer-shop.html` sedia ada | Ya |

## Rollback
Customer App baharu berada dalam folder berasingan dan tidak dirujuk oleh mana-mana halaman LIVE.
- Rollback penuh: `git revert <commit>` atau padam folder `customer-app/` dan `docs/customer-app/`.
- Tiada data Firebase, Rules atau fungsi backend diubah, maka tiada rollback pangkalan data diperlukan.
- Backup baseline: commit `5f89629` pada `main` kekal tidak berubah.
