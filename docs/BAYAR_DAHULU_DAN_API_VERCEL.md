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

### Billplz (FPX / Kad) — dihidupkan atas arahan Pengasas ("on semuanya termasuklah billplz")

- Pada skrin bayaran yang sama, pelanggan nampak butang **🏦 Bayar FPX / Kad (Billplz)** di atas pilihan Transfer/QR. Butang ini muncul **hanya** apabila:
  1. tiga kunci Billplz ada dalam Environment Variables; **dan**
  2. Admin menghidupkan **Bayaran Online** di Kunci Ciri (taip `AKTIF`).

  Jika salah satu tiada, butang tidak dipaparkan; tiada butang hiasan.
- Amaun bil dikira pelayan. Pesanan hanya ditanda **dibayar** selepas callback bertandatangan X-Signature **dan** semakan semula bil dengan Billplz. Pegangan (`payHold`) kemudian dilepaskan, dan pesanan dihantar kepada rider atau vendor.
- Semasa bil Billplz dibuka, tempoh bayaran dilanjutkan kepada **60 minit**, supaya pesanan tidak dibatalkan ketika pelanggan berada di halaman FPX bank.
- **Elak bayar dua kali:**
  - jika resit Transfer/QR sedang disemak Admin, bil Billplz **tidak** boleh dicipta;
  - pesanan yang sudah tamat tempoh juga tidak boleh dibayar.
- Top Up Wallet kekal **AKAN DATANG** (suis berasingan); tidak berubah.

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
| v93-journey (termasuk Billplz + K1: butang, lanjutan 60 minit, sekatan bayar dua kali) | 50/50 |
| regression | 64/64 |
| social / social2 / social3 / features / push / pro-v2 / images | 15/15 · 9/9 · 8/8 · 11/11 · 11/11 · 17/17 · 15/15 |
| rules-v93 | 24/24 |
| API Vercel (handler sebenar + token Auth Emulator + jambatan frontend + laluan callback Billplz) | 11/11 |
| Widget butang FPX (pelayar sebenar: tersembunyi bila OFF; bila ON membuka halaman Billplz) | 2/2 |
| UI e2e (pelayar sebenar, termasuk 4 ujian Bayar Dahulu) | 38/38 |

**Belum diuji:**
- muat naik ke akaun Cloudinary sebenar (stub mengesahkan tandatangan);
- deploy sebenar ke Vercel;
- peranti Android sebenar;
- pemindahan bank sebenar;
- **bayaran Billplz sebenar** (Billplz sandbox/LIVE tidak boleh dihubungi dari persekitaran ujian; API Billplz diganti stub yang meniru bil dan X-Signature).

## 4. Go-live (D12 diluluskan Pengasas)

- API Vercel LIVE: `https://myriderku-backend.vercel.app`. Semakan Pengasas: `configured:true`, pangkalan data OK, 71 callable, Billplz `keys:true`, `mode:"live"`, `callback:true`.
- `firebase-config.js` → `apiUrl: "https://myriderku-backend.vercel.app"`. Ujian emulator memaksa `apiUrl=''` supaya kekal pada emulator.
- Skrip go-live Cloud Shell: `docs/deploy/golive-vercel-cloudshell.sh`. Urutannya:
  1. semak API dan CORS untuk setiap domain Hosting;
  2. sandaran RTDB, Rules LIVE dan versi Hosting. Jika sandaran gagal, skrip berhenti tanpa mengubah apa-apa;
  3. binaan Hosting, saluran pratonton dan ujian asap;
  4. Rules V93, kemudian Hosting LIVE, kemudian ujian asap LIVE:
     - halaman dan aset;
     - `/api/health`;
     - CORS dari domain LIVE;
     - `publicConfig` boleh dibaca, `orders` ditolak tanpa log masuk.

     Jika ujian gagal, **rollback automatik** Rules dan Hosting;
  5. suis Bayaran Online dihidupkan.
- Tidak disentuh: data pengguna, baki wallet, rekod kewangan, Auth.
- Belum diisi di Vercel (pilihan, tidak menghalang go-live):
  - `WA_*`: OTP tidak diwajibkan untuk pelanggan;
  - `CLOUDINARY_*`: tanpanya, skrin bayaran menunjukkan arahan hantar resit melalui WhatsApp, dan muat naik gambar produk tidak aktif.

### Keputusan go-live (dijalankan Pengasas di Cloud Shell, 13 Dis 2026)

| Langkah | Keputusan |
|---|---|
| Sandaran | OK: 2.6M RTDB + Rules (8807 bait) di Cloud Shell `~/myriderku-sandaran/golive-20261213-125717` |
| Versi Hosting sebelum (titik rollback) | `sites/riderkb-fe7e1/versions/8db7118edad91bc5` |
| Pratonton | lulus ujian asap |
| Rules V93 | aktif. `orders` tanpa log masuk → 401; `publicConfig` → 200 |
| Hosting LIVE | dikemas kini ke commit `965145d`; ujian asap LIVE lulus |
| API dari LIVE | HTTP 200, pangkalan data OK, 71 callable, CORS `riderkb-fe7e1.web.app` OK |
| Bayaran Online (Billplz LIVE) | AKTIF (`adminSwitch:true`) |

Larian pertama berhenti sebelum sebarang perubahan kerana CORS. Puncanya nilai `ALLOW_ORIGINS` di Vercel. Pembaikan API (`636b7a2`): domain rasmi sentiasa dibenarkan, dan nilai tambahan dibersihkan daripada kesilapan taip.

**Belum diuji:** pesanan sebenar oleh pelanggan, bayaran Billplz sebenar, dan peranti Android sebenar selepas go-live.
