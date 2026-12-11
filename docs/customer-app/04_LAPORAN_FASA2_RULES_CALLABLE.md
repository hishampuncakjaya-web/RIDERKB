# Laporan Fasa 2 (sebahagian) — Calon Firebase Rules & Callable Customer

Tarikh: 2026-12-11 · Branch: `claude/myriderku-customer-app-30q7uj` · **Status: CALON SAHAJA — TIDAK di-deploy**

Fasa ini hanya menghasilkan fail calon dan ujian. Tiada Rules produksi, fungsi backend,
data Firebase, kredensial atau formula kewangan diubah. Deploy memerlukan keputusan
**D2** (sumber fungsi yang di-deploy), **D12** (Rules produksi) dan **D15** (kelulusan bertulis).

## 1. Fail baharu
| Fail | Tujuan |
|---|---|
| `rules-candidates/database.rules.V92_CANDIDATE.json` | Rules calon berasaskan `database.rules.V85_3_CANDIDATE.json` + pembetulan Customer |
| `rules-candidates/tests/rules.test.js` | 52 ujian silang peranan (Customer, Customer lain, Rider ditugaskan, Rider lain, Vendor, Admin, tanpa log masuk) |
| `functions-candidates/customer-callables.CANDIDATE.js` | Pengendali tulen `listCustomerOrders` dan `customerCancelOrder` (untuk digabung ke backend selepas D2) |
| `functions-candidates/tests/customer-callables.test.js` | 12 ujian terhadap emulator RTDB |

## 2. Perubahan Rules calon (berbanding V85_3)
- `orders` `.indexOn`: `status`, `createdAt`, `customerUid`, `riderUid`.
- `orders/$id/riderLoc`: hanya Rider yang ditugaskan, hanya status `diterima`/`diambil`; lat/lng dalam julat, `t` tidak melebihi masa pelayan + 5 minit, `spd` 0–300; medan lain ditolak. (Menyokong GPS sebenar daripada `rider.html`, tiada koordinat rekaan.)
- `orders/$id/rating`: hanya pemilik, sekali sahaja, hanya status `selesai`; `stars` integer 1–5, ulasan ≤140 aksara.
- `vorders/$v/$o`: Customer pemilik boleh baca pesanan kedai sendiri.
- `customers/$uid`: baca diri sendiri/Admin; tulis hanya melalui backend.
- Tolak eksplisit: `privatePhoneOtp`, `privatePhoneOtpPhoneIndex`, `customerPhoneIndex`, `ratelimit`, `customerOrderReviews`.
- Tiada laluan kewangan (dompet, komisen, harga) boleh ditulis oleh pelanggan.

## 3. Keputusan ujian (dijalankan sebenar pada Firebase Emulator, projek `demo-myriderku`)
| Ujian | Keputusan |
|---|---|
| Rules calon V92 | **52/52 PASS** |
| `database.rules.json` (repo semasa) | 14/52 — mengesahkan K1: pangkalan data terbuka |
| `firebase-rules.json` | 44/52 — mengesahkan K4 (pesanan boleh dibaca semua pengguna log masuk) dan menyekat beberapa fungsi LIVE (rating, riderLoc, togol kedai) |
| Callable calon | **12/12 PASS** |
| E2E Customer App (Firebase tiruan) | **37/37 PASS** (tambah ujian sejarah merentas peranti) |

Nota: ujian dijalankan terhadap emulator dan Firebase tiruan, **bukan** projek produksi. Ujian UAT sebenar belum dilaksanakan.

## 4. Integrasi Customer App
- Skrin *Pesanan Saya* memanggil `listCustomerOrders` (had 50). Jika fungsi belum wujud di pelayan, ia kekal pada senarai peranti tanpa ralat.
- Pembetulan: sebelum ini skrin kosong tidak memanggil pelayan langsung, jadi pelanggan yang log masuk di peranti baharu tidak nampak sejarah. Kini dibetulkan dan diuji.
- `customerCancelOrder` sudah dipanggil oleh app dan `customer-track.html`, tetapi **tiada dalam backend repo** — calon ini mengisinya. Batal hanya untuk status `baru`/`semakan_admin` tanpa Rider; pesanan Marketplace ditolak; idempotent.

## 5. Cara jalankan semula
```
npm i firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10 firebase-admin@13
cp rules-candidates/database.rules.V92_CANDIDATE.json rules.json   # firebase.json emulator database → rules.json
npx firebase emulators:exec --only database --project demo-myriderku \
  "node rules-candidates/tests/rules.test.js && node functions-candidates/tests/customer-callables.test.js"
# Uji Rules lain: RULES=/path/rules.json node rules-candidates/tests/rules.test.js
```

## 6. Masih menunggu keputusan Pengasas
- **D2** sumber backend sebenar (folder `functions/` tiada dalam repo) — perlu sebelum calon callable digabung.
- **D12** Rules produksi — calon V92 sedia untuk disemak.
- **D4–D7** formula 79/19/2, caj hujan/kereta, tip, polisi Pembimbing — tidak disentuh.
- **D9** penyedia pembayaran — FPX/QRPayBiz/E-Wallet kekal tidak aktif.
- **D15** kelulusan bertulis untuk deploy.

## 7. Rollback
Fail calon tidak dirujuk oleh mana-mana sistem LIVE. Rollback: padam `rules-candidates/`, `functions-candidates/` atau `git revert` commit fasa ini.
