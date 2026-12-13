# Bayar Dahulu (Transfer / QR) + API Vercel baharu (13 Dis 2026)

Status: **kod siap dan diuji di emulator. BELUM DI-DEPLOY.** Tiada perubahan dibuat pada LIVE.

## 1. Bayar Dahulu — pengesahan Admin seperti LIVE

1. Customer memilih **Transfer / QR**. Pesanan dicipta dengan `payHold: true` dan tempoh bayar 15 minit.
   - Rider tidak nampak pesanan ini dan tidak boleh menerimanya.
   - Vendor tidak melihatnya dan tidak boleh menerimanya.
2. Halaman jejak (Tempah) atau halaman pesanan kedai memaparkan perkara berikut:
   - jumlah tepat dan kiraan masa;
   - QR dan akaun rasmi MYRIDERKU;
   - butang muat naik resit beserta ruang no. rujukan bank.
3. Resit dimuat naik **oleh pelayan** ke Cloudinary sebagai aset **peribadi** (authenticated).
   - RTDB menyimpan `public_id` sahaja. Tiada Base64 dalam RTDB.
   - Pesanan yang sudah ada resit **tidak** tamat secara automatik.
4. Admin membuka **Admin Kewangan → Bayaran Transfer / QR**, menekan **Lihat resit** (pautan bertandatangan yang tamat dalam 10 minit), kemudian membuat salah satu:
   - **Sahkan diterima:** wajib isi rujukan bank, dan jumlah mesti sama tepat. Pesanan menjadi `paid`, entri ledger `payment_in` direkod, pesanan Tempah ditawarkan kepada Rider dan pesanan Kedai muncul kepada Vendor.
   - **Tolak resit:** sebab wajib diisi. Customer diberi 10 minit untuk menghantar resit yang betul.
5. Pesanan tanpa resit dalam 15 minit dibatalkan (`expired_unpaid`). Tiada wang bergerak, dan tiada polisi refund automatik.
6. Semua tindakan direkod dalam `paymentAudit`. Rujukan bank yang sama pada pesanan lain ditanda ⚠️.
7. Pesanan **COD tidak berubah**.

Untuk Billplz (kekal HOLD): jika diaktifkan kelak, pegangan pesanan hanya dilepaskan selepas callback disahkan pelayan.

Akaun dan QR rasmi diurus di Admin Kewangan → **Akaun bayaran rasmi**:
- QR dimuat naik ke Cloudinary, dan RTDB menyimpan URL sahaja;
- setiap perubahan direkod dalam audit.

## 2. API Vercel baharu (akaun Vercel baharu)

- Repo **private**: `myriderku-backend`, folder `myriderku-api/`, cawangan `claude/myriderku-customer-app-30q7uj`.
- Kod backend **satu sumber** ialah `RIDERKB/functions`. Ia disalin ke API melalui skrip penyelarasan yang merekod commit sumber dalam `SOURCE.json`. Commit sumber juga dipaparkan di `/api/health`.
- Frontend: jika `apiUrl` dalam `firebase-config.js` diisi, semua panggilan pergi ke API Vercel. Jika kosong, Cloud Functions digunakan.
- Langkah penuh dan senarai Environment Variables ada dalam `myriderku-backend/myriderku-api/README.md`.

### Perkara yang PERLU diputuskan Pengasas sebelum go-live

1. **Frontend LIVE (V99.3) tidak boleh dihalakan terus ke API baharu.** Ia memanggil 11 fungsi yang kod asalnya hanya ada di akaun Vercel lama, iaitu:
   - `getShopMenu`, `customerGetOrder`, `vendorListOrders`, `getCodPolicy`;
   - `adminRebuildViews`, `adminIndexLegacyPayments`, dan lain-lain;

   serta salinan `cview`/`vview`.

   Go-live yang betul ialah deploy **frontend cawangan ini + API baharu bersama-sama**.
2. Frontend cawangan ini bergantung pada **Rules V93 (keputusan D12)**.
3. **Vercel Hobby** tidak dibenarkan untuk kegunaan komersial. Pelan Pro ialah keputusan Pengasas.
4. Pesanan Transfer/QR lama dalam LIVE (sebelum Bayar Dahulu) tidak mempunyai `payHold`. Ia kekal diuruskan secara manual.

## 3. Bukti ujian (emulator, projek demo-*)

| Suite | Keputusan |
|---|---|
| k1pay (Bayar Dahulu backend) | 16/16 |
| v93-journey | 49/49 |
| regression | 64/64 |
| social / social2 / social3 / features / push / pro-v2 / images | 15/15 · 9/9 · 8/8 · 11/11 · 11/11 · 17/17 · 15/15 |
| rules-v93 | 24/24 |
| API Vercel (handler sebenar + token Auth Emulator + jambatan frontend) | 10/10 |
| UI e2e (pelayar sebenar, termasuk 4 ujian Bayar Dahulu) | 38/38 |

**Belum diuji:**
- muat naik ke akaun Cloudinary sebenar (stub mengesahkan tandatangan);
- deploy sebenar ke Vercel;
- peranti Android sebenar;
- pemindahan bank sebenar.
