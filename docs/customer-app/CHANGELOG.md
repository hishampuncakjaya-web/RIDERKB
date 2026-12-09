# Changelog — MYRIDERKU Customer App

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
