# Audit & Pembaikan: Tambah Produk Vendor (Marketplace)

Tarikh: 14 Disember 2026 · Cawangan: `claude/myriderku-customer-app-30q7uj`

**Status: DIBAIKI DAN DIUJI DALAM EMULATOR SAHAJA. BELUM DEPLOY.** Tiada perubahan pada LIVE, Firebase LIVE atau Vercel.
Perubahan menunggu kelulusan Pengasas.

Perkara yang **tidak diubah**:
- Formula penghantaran 79/19/2.
- Hak Vendor menerima 100% harga asal.
- Wallet dan settlement.
- Peraturan Firebase.
- Seni bina Firebase.
- Tiada perkhidmatan berbayar ditambah.

---

## 1. Punca setiap isu

### Isu 1: Markup salah (RM6 → RM6.60)
- **Punca:** borang Vendor (`vendor.html`, fungsi `updatePricePreview` dalam `itemModal`) mengira markup sendiri sebagai `harga × 10%`, tanpa minimum RM1.00.
- **Pengiraan lain sudah betul:**
  - Pelayan (`functions/marketplace.js`, `vMarkup`/`priceCart`) mengira `MAX(RM1, 10%)`.
  - Halaman pelanggan memanggil `RKB.vPrice` dalam `common.js`.
- Jadi pesanan sebenar dicaj dengan betul (RM7). Yang salah hanyalah angka yang ditunjukkan kepada Vendor.
- **Pembaikan:**
  - Pratonton Vendor tidak lagi mengira markup.
  - Formula `vMarkup` di pelayan dan `common.js` ditulis semula dalam bentuk rasmi `MAX(1, harga × 10%)`. Hasilnya sama untuk semua harga.
  - Pelayan kekal satu-satunya sumber jumlah kewangan, kerana jumlah daripada pelanggan hanya digunakan untuk semakan.
- **Ditemui semasa audit — Admin:** medan "Markup harga vendor (%)" di `admin.html` tidak berfungsi, kerana fungsi harga tidak membacanya. Kini medan itu dikunci dan memaparkan polisi rasmi.
- **Ditemui semasa audit — Customer:** halaman status pesanan (`customer-shop.html`, `draw`) memaparkan setiap item pada **harga Vendor** sedangkan jumlahnya harga Customer. Contohnya, 2× produk RM6 dipaparkan RM12.00 walhal jumlahnya RM14.00.
  - Pembaikan: pelayan kini menyimpan `cp` (harga jualan seunit Customer) bagi setiap item, dan halaman memaparkan `cp`.

### Isu 2: Pendedahan markup dalaman
- **Vendor:** kini hanya melihat:
  - "Harga anda";
  - "Anda terima setiap unit";
  - "100% harga anda · 0% komisen Vendor · tiada caj tambahan".
- **Customer:** hanya melihat harga jualan akhir. Baris item kini menggunakan `cp`. Respons API `createMarketplaceOrder` tidak mengandungi `markup` atau `sub` (diuji).
- **Admin:** akses penuh melalui lejar (Admin sahaja).
- Lihat **seksyen 6** untuk data yang masih boleh dibaca terus dari pangkalan data. Ia bukan paparan, tetapi tetap perlu keputusan.

### Isu 3: Cloudinary "Invalid Signature"
- **Algoritma tandatangan kita betul.** Ujian baharu menunjukkan fungsi kita menghasilkan nilai yang sama seperti contoh rasmi dokumentasi Cloudinary (`bfd09f95…583e`), bebas daripada stub ujian.
- **Parameter yang ditandatangani dan dihantar adalah sama:** `allowed_formats`, `folder`, `public_id`, `timestamp`.
  - Dalam tangkapan skrin Tuan, "String to sign" daripada Cloudinary sepadan dengan parameter kita.
  - Timestamp datang daripada pelayan, jadi jam telefon tidak terlibat.
- **Kesimpulan:** punca paling mungkin ialah **API Secret dalam Vercel tidak sepadan dengan API Key**. Kemungkinannya:
  - salinan dari pasangan kunci lain;
  - ada tanda petik atau ruang;
  - awalan `CLOUDINARY_API_SECRET=`;
  - medan tertukar.
- **Pembaikan:**
  1. `functions/lib/cldcred.js` (baharu) membersihkan tanda petik, ruang, aksara tersembunyi dan awalan `NAMA=`. Ia juga menyokong `CLOUDINARY_URL` rasmi. Digunakan oleh semua modul gambar (produk, komuniti, resit).
  2. `productImageSign` menyemak pasangan kunci melalui Cloudinary `/ping` (cache memori 10 minit) **sebelum** memberi tandatangan. Jika salah, Vendor terus mendapat mesej jelas. Mereka tidak lagi memuat naik dahulu baru gagal.
  3. Kunci Ciri → panel Gambar Produk memaparkan "Semakan kunci: SAH ✓ / TIDAK SAH ✗", bersama langkah pembetulan Vercel dan amaran bentuk (contohnya API Secret kelihatan seperti API Key).
  4. Vendor tidak lagi melihat mesej mentah Cloudinary (tandatangan / "String to sign").
- **Tindakan Tuan selepas lulus:**
  1. Di Cloudinary Console → API Keys, salin semula API Key dan API Secret daripada **baris yang sama**.
  2. Tampal ke dalam Vercel Environment Variables, nilai sahaja.
  3. Redeploy.
  4. Admin → Kunci Ciri → Semak semula. Status mesti **SAH ✓**.
- Gambar kekal di Cloudinary Free. Tiada naik taraf.

### Isu 4: Produk disimpan tetapi gambar gagal
- **Reka bentuk sedia ada sudah memisahkan langkah:**
  - ID produk tetap untuk setiap borang;
  - butiran disimpan dahulu;
  - URL gambar hanya ditulis oleh pelayan selepas Cloudinary mengesahkan;
  - cuba semula menggunakan ID yang sama, jadi tiada pendua.
- **Masalah sebenar ialah paparan status yang mengelirukan.** Pembaikan:
  - Selepas simpan, tajuk bertukar kepada "Edit produk".
  - Status "✅ Produk sudah disimpan · ❌ N gambar belum dimuat naik".
  - Butang "Cuba muat naik semula" dan "Tutup" (simpan tanpa gambar baharu).
  - Gambar yang sudah berjaya tidak dimuat naik semula.
- Harga RM0 kini ditolak di borang (minimum RM0.10), kerana pelayan sudah menolaknya semasa checkout.

### Isu 5: Susun atur borang mudah alih
- **Punca:**
  - Modal menggunakan `max-height:92vh`. Pada Android, `vh` tidak mengambil kira papan kekunci atau bar pelayar.
  - Tajuk ikut tertatal keluar.
  - Mesej ralat dan butang Simpan berada di hujung borang, jadi terpotong.
  - Label tidak dipautkan kepada medan.
- **Pembaikan:**
  - Modal mengikut kawasan yang benar-benar kelihatan (`visualViewport` → `--vvh`/`--vvt`).
  - Tajuk melekat di atas.
  - Status, mesej ralat dan butang "Simpan produk"/"Batal" melekat di bawah. Mesej ralat boleh ditatal dan tidak terpotong.
  - `label for=` untuk semua medan, serta `role="dialog"` dan `aria-live`.

### Isu 6: Papan kekunci Android menutup borang
- **Pembaikan:**
  - `interactive-widget=resizes-content` pada meta viewport (Chrome Android 108+).
  - Sandaran `visualViewport` untuk pelayar lain.
  - Medan aktif ditatal ke tengah apabila fokus atau apabila saiz berubah.
  - Butang "Seterusnya" pada papan kekunci pergi ke medan berikutnya.
  - Papan kekunci nombor (`inputmode="decimal"/"numeric"`) dan biasa disokong.
  - Susun atur pulih apabila papan kekunci ditutup.

### Isu 7: Konsistensi lejar
- **Lejar marketplace sedia ada** (`settle.js` `settleMarketplace` + `lib/finance.js` `splitMarketplace`):
  - Vendor 100% harga asal (`vendor_sale`);
  - markup → MYRIDERKU (`platform_markup`);
  - ganjaran Pembimbing direkod **pending** dan perlu kelulusan Admin.
- Marketplace dan komisen penghantaran berasingan (diuji: tiada entri rider/fare dalam lejar marketplace).
- **Tidak diubah.** Lihat keputusan D1 di bawah.

---

## 2. Fail & fungsi diubah

| Fail | Perubahan |
|---|---|
| `vendor.html` | `itemModal`: struktur borang (tajuk/kaki melekat, label), `updatePricePreview` (tiada markup), semakan harga ≥ RM0.10, status simpan/muat naik; `uploadToCloudinary`: mesej ralat difahami; skrip papan kekunci (`visualViewport`); meta viewport; CSS `.modal/.mbox/.mform` |
| `functions/marketplace.js` | `vMarkup` = `MAX(1, 10%)`, `vPrice` baharu, `priceCart` menyimpan `cp` |
| `common.js` | `vMarkup` ditulis dalam bentuk rasmi (hasil sama) |
| `customer-shop.html` | `draw`: baris item guna harga Customer (`cp`) |
| `admin.html` | Medan markup tidak berfungsi → dikunci + polisi rasmi |
| `functions/lib/cldcred.js` (baharu) | Pembersihan kunci Cloudinary + `CLOUDINARY_URL` + amaran bentuk |
| `functions/images.js` | `credCheck` (/ping), `productImageSign` menolak awal jika kunci salah, `adminImageStatus` memaparkan semakan + langkah Vercel |
| `functions/index.js` | Satu sumber kunci Cloudinary (`cldCreds`) untuk produk, komuniti, resit |
| `admin-ciri.html` | Paparan "Semakan kunci" + amaran |
| `sw.js`, halaman HTML | Versi cache (`v96-15`, `common.js?v=97`) |
| Ujian | `marketplace-pricing.test.js` (baharu), `vendor-form-ui.emulator.js` (baharu), `images.test.js` (+3), `cld-stub.js`, `ui-e2e.emulator.js` |

## 3. Jadual ujian harga (pelayan = paparan, diuji)

| Harga Vendor | Markup | Harga Customer | Dijangka |
|---|---|---|---|
| RM5.00 | RM1.00 | RM6.00 | RM6.00 ✅ |
| RM6.00 | RM1.00 | RM7.00 | RM7.00 ✅ |
| RM8.00 | RM1.00 | RM9.00 | RM9.00 ✅ |
| RM10.00 | RM1.00 | RM11.00 | RM11.00 ✅ |
| RM20.00 | RM2.00 | RM22.00 | RM22.00 ✅ |
| RM50.00 | RM5.00 | RM55.00 | RM55.00 ✅ |
| RM100.00 | RM10.00 | RM110.00 | RM110.00 ✅ |
| RM10.05 | RM1.01 | RM11.06 | RM11.06 ✅ |
| RM0.50 | RM1.00 | RM1.50 | RM1.50 ✅ |

## 4. Keputusan ujian lejar (emulator)

| Kes | Bayaran Customer | Vendor | Markup | Pembimbing Vendor | Pembimbing Customer | MYRIDERKU |
|---|---|---|---|---|---|---|
| RM5×2 + RM20 + promosi RM9 | RM44.00 | RM39.00 | RM5.00 | RM0.50 | – | RM4.50 |
| RM100 (kedua-dua Pembimbing) | RM110.00 | RM100.00 | RM10.00 | RM1.00 | RM0.50 | RM8.50 |

Semua kes juga lulus semakan berikut:
- Jumlah lejar sama dengan bayaran Customer.
- Settlement dua kali tidak menggandakan entri.
- Pesanan batal tidak mencipta lejar.
- Customer tidak boleh membatalkan selepas kedai menerima pesanan.
- Pesanan lama kekal pada harga asal selepas Vendor mengedit harga.
- Harga palsu daripada klien diabaikan.

## 5. Ujian penerimaan (15)

| # | Ujian | Keputusan |
|---|---|---|
| 1–5 | RM5, RM6, RM10, RM20, RM100 | PASS (pelayan, paparan, checkout) |
| 6 | Produk tanpa gambar | PASS |
| 7 | Muat naik berjaya (JPG, PNG, WebP, maksimum 3) | PASS (stub Cloudinary) |
| 8 | Gagal "Invalid Signature" → cuba semula | PASS: produk sekali, mesej jelas, tiada pendua |
| 9 | Edit produk | PASS |
| 10 | Checkout Customer | PASS (dikira semula di pelayan) |
| 11 | Bayaran Vendor | PASS (100%) |
| 12 | Ganjaran rujukan | PASS (10% markup Vendor; lihat D1) |
| 13 | Refund & pembatalan | Pembatalan PASS; **refund: tiada aliran automatik** (lihat seksyen 7) |
| 14 | Papan kekunci Android | PASS pada 360×640, 393×851, 412×915 (emulasi) |
| 15 | Pendedahan API & data kewangan | PASS untuk API/lejar; lihat seksyen 6 |

**Jumlah ujian (emulator):**

| Suite | Keputusan |
|---|---|
| UI | 40/40 |
| Borang Vendor | 7/7 |
| Harga & Lejar | 12/12 |
| Gambar Produk | 18/18 |
| Regression | 64/64 |
| Perjalanan | 50/50 |
| K1 | 16/16 |
| Lain-lain suite | semua PASS |

Versi lama (sebelum pembaikan): Borang Vendor 0/6. Ia menghasilkan semula masalah dalam tangkapan skrin Tuan.

## 6. Semakan keselamatan Firebase

| Data | Siapa boleh baca | Status |
|---|---|---|
| `ledger`, `settings` | Admin sahaja | ✅ |
| `mkIndex` | Tiada siapa (pelayan sahaja) | ✅ |
| API kewangan Admin (`adminLedgerSummary`, `adminSettleOrder`, `adminApplyLedger`) | Admin sahaja | ✅ diuji |
| Kunci Cloudinary | Tidak dipulangkan, tidak disimpan di RTDB | ✅ diuji |
| `vorders/{vendor}/{order}` | Vendor, Customer pesanan itu, Admin | ⚠️ Customer boleh membaca medan `sub`/`markup`/`items.p` secara teknikal (bukan dipaparkan) |
| `vmenu/{vendor}` | Awam | ⚠️ Mengandungi harga asal Vendor (`p`); harga Customer dikira daripadanya |

Item ⚠️ tidak boleh ditutup dengan rules, kerana rules tidak dapat menyembunyikan sebahagian medan. Menutupnya memerlukan perubahan struktur data (contohnya nod awam harga jualan yang ditulis pelayan, dan paparan pesanan Customer melalui callable). Arahan Tuan ialah "jangan ubah seni bina Firebase", jadi ia **tidak diubah** dan menunggu keputusan **D2**.

## 7. Baki pepijat & risiko

1. **Kunci Cloudinary LIVE belum disahkan.** Pembetulan memerlukan Tuan menyemak Vercel (seksyen 1, Isu 3). Muat naik sebenar ke Cloudinary belum diuji dari sini.
2. **Papan kekunci:** diuji dengan emulasi saiz skrin dalam Chromium. Belum diuji pada telefon Android sebenar.
3. **Refund:** tiada aliran refund automatik untuk marketplace. Pesanan bayar-dahulu yang dibatalkan selepas bayaran diuruskan Admin secara manual. Tiada entri lejar "refund" dicipta.
4. **Rekod kewangan:**
   - Tiada entri lejar khusus "bayaran Customer diterima". Bayaran direkod dalam modul Bayar Dahulu (`payments`), bukan `ledger`.
   - Tiada entri "ganjaran dibayar" berasingan; status ganjaran bertukar daripada pending → applied apabila Admin meluluskan.
5. **Pesanan lama** tanpa `cp`: halaman memaparkan harga Customer jika jumlahnya sepadan dengan polisi semasa. Jika tidak, hanya kuantiti dipaparkan (bukan harga salah).
6. Lihat seksyen 6 (⚠️).

## 8. Keputusan diperlukan daripada Pengasas

- **D1 — Ganjaran rujukan marketplace.**
  - Arahan baharu: "10% daripada markup".
  - Polisi sedia ada yang telah diluluskan: Pembimbing Vendor 10% + Pembimbing Customer 5% daripada markup (maksimum 15%).
  - Saya **tidak mengubahnya**, mengikut arahan "Jangan ubah formula komisen … Pembimbing".
  - Sila sahkan: kekalkan 10% + 5%, atau 10% sahaja (buang 5% Pembimbing Customer)?
- **D2 — Sembunyikan harga asal Vendor/markup daripada data mentah Customer.** Ini memerlukan perubahan struktur data (seksyen 6). Teruskan dalam fasa berasingan?
- **D3 — Aliran refund marketplace** (lejar refund + pembalikan ganjaran). Bina dalam fasa berasingan?
- **D4 — Pratonton harga Vendor.** Kini Vendor tidak melihat harga jualan kepada pelanggan. Mahu tunjuk harga jualan akhir (tanpa pecahan markup)?

## 9. Deploy (hanya selepas kelulusan)

1. Sync backend dan push ke `main` (Vercel). Ini membawa:
   - fungsi harga (`cp`);
   - semakan kunci Cloudinary;
   - mesej pelayan.
2. Hosting melalui arahan Cloud Shell biasa.
3. Betulkan kunci Cloudinary di Vercel → Admin semak SAH ✓ → cuba tambah produk bergambar.
