# Gambar Produk Vendor: Cloudinary Free (signed upload)

## 1. Audit: kenapa ralat "Firebase Storage belum diaktifkan"

| Penemuan | Bukti |
|---|---|
| Kod LIVE yang memaparkan ralat itu **tiada dalam GitHub** | Mesej itu tidak wujud di mana-mana commit, branch atau ZIP dalam repo RIDERKB |
| Firebase Storage projek `riderkb-fe7e1` **tidak wujud** | Kedua-dua bucket `riderkb-fe7e1.firebasestorage.app` dan `riderkb-fe7e1.appspot.com` memberi 404 (bucket yang wujud tetapi dikunci memberi 403) |
| Bucket Storage baharu memerlukan pelan Blaze | Projek masih pada pelan Spark |
| Versi GitHub sebelum ini guna Cloudinary *unsigned*, tetapi tetapannya masih `YOUR_CLOUD_NAME` | `cloudinary-config.js` |

Gambar sedia ada (contoh Chicken chop) tidak disentuh dan tetap dipaparkan.

## 2. Seni bina baharu

- **Firebase RTDB kekal sebagai pangkalan data utama.** Ia menyimpan metadata produk dan URL HTTPS.
- **Cloudinary Free menyimpan fail imej.** Tiada Base64 dalam RTDB.
- Aliran: pelayar semak jenis dan saiz → mampat (≤1600px, WebP bila disokong, JPEG jika tidak) → `productImageSign` (backend menandatangani SATU `public_id` dalam folder kedai sendiri) → muat naik terus ke Cloudinary dengan bar kemajuan → `productImagesSet` (backend mengesahkan imej melalui Cloudinary Admin API, kemudian menulis rekod produk).
- **API Secret hanya dalam Secret Manager** (`CLOUDINARY_API_SECRET`). Ia tidak dihantar ke pelayar dan tidak disimpan dalam RTDB. Ujian mengesahkan perkara ini.

### Rekod produk (`vmenu/{vendorUid}/{productId}`)

| Medan | Isi |
|---|---|
| `productId` | ID produk |
| `imageUrls` | URL HTTPS `res.cloudinary.com` (maksimum 3) |
| `img` | Salinan `imageUrls`. Halaman pelanggan sedia ada membaca medan ini, jadi tiada perubahan di sisi pelanggan |
| `cloudinaryPublicIds` | `public_id` setiap imej Cloudinary |
| `imageCount`, `updatedAt` | Bilangan gambar dan masa kemas kini |

### Keselamatan

| Kawalan | Pelaksanaan |
|---|---|
| Identiti | Vendor mesti log masuk, diluluskan dan tidak digantung |
| Pemilikan | Laluan sentiasa `vmenu/{uid pemanggil}`. `public_id` mesti dalam `myriderku/products/{uid}/p_{productId}_…` dan ditandatangani oleh MYRIDERKU (`imgPending`) |
| URL rawak | Ditolak. Gambar yang dikekalkan mesti sudah ada pada produk itu. Rules V93 menyekat klien daripada menulis `img`, `imageUrls`, `cloudinaryPublicIds`, `imageCount`, `productId` dan `updatedAt` |
| Format dan saiz | Disemak di pelayar. `allowed_formats=jpg,png,webp` ditandatangani, jadi Cloudinary menolak format lain. Backend sahkan semula format dan ≤5MB; imej yang ditolak dipadam |
| Had penggunaan | 30 tandatangan sehari setiap Vendor |
| Pemadaman | Imej lama dipadam hanya jika tiada produk lain dalam kedai itu masih merujuknya. Kegagalan padam direkod dalam `imgTrash` (tiada data hilang) |

### Kuota percuma
- Kuota dibaca daripada Cloudinary Usage API (cache 6 jam). Admin boleh semak segera di **Admin → Kunci Ciri → Gambar Produk**.
- **≥80%:** amaran dipaparkan kepada Admin dan direkod dalam `imgUsage/alerts`.
- **≥100%:** muat naik dihentikan dengan mesej jelas kepada Vendor. Gambar sedia ada kekal, dan Vendor boleh cuba semula apabila kuota dibuka.
- **Tiada naik taraf pelan automatik.**

## 3. Fail yang diubah

| Fail | Perubahan |
|---|---|
| `functions/images.js` (baharu) | `productImageSign`, `productImagesSet`, `adminImageStatus`, pencetus `productImagesOnMenu` (pembersihan imej bila produk dipadam) |
| `functions/index.js` | Sambungan modul; `CLOUDINARY_API_SECRET` (secret), `CLOUDINARY_CLOUD_NAME` dan `CLOUDINARY_API_KEY` (pemboleh ubah persekitaran) |
| `vendor.html` | Muat naik signed, pemampatan WebP, kemajuan %, status (dipilih / memuat naik / berjaya / gagal), cuba semula tanpa berganda, edit/tukar/padam. Mesej ralat Firebase Storage dibuang |
| `v81-callables.js` | `imgSign`, `imgSet`, `adminImageStatus` |
| `admin-ciri.html` | Kad status Cloudinary: konfigurasi, kuota, amaran, langkah setup |
| `health-check.js` | Semakan Cloudinary melalui backend |
| `rules-candidates/database.rules.V93_CANDIDATE.json` | Kunci medan gambar; nod `img*` tertutup kepada klien |
| `.github/deploy/common.mjs`, `docs/deploy/deploy-v93-cloudshell.sh` | Senarai fungsi; placeholder `CLOUDINARY_API_SECRET` |
| `functions/.gitignore` | `.env.*` dan `.secret.local` tidak di-commit |
| Ujian | `functions/tests/images.test.js` (baharu), `rules-v93.test.js`, `ui-e2e.emulator.js` |

## 4. Pemboleh ubah persekitaran (perlu disediakan Pengasas)

| Nama | Jenis | Di mana |
|---|---|---|
| `CLOUDINARY_CLOUD_NAME` | Bukan rahsia | `functions/.env.riderkb-fe7e1` |
| `CLOUDINARY_API_KEY` | Bukan rahsia | `functions/.env.riderkb-fe7e1` |
| `CLOUDINARY_API_SECRET` | **RAHSIA** | Secret Manager: `firebase functions:secrets:set CLOUDINARY_API_SECRET --project riderkb-fe7e1` |

Langkah:
1. Daftar Cloudinary Free di cloudinary.com. Kad kredit tidak diperlukan.
2. Dashboard → salin Cloud Name, API Key dan API Secret. **Jangan hantar API Secret dalam chat.**
3. Di Cloud Shell, dalam folder repo:
   ```
   printf 'CLOUDINARY_CLOUD_NAME=<cloud name>\nCLOUDINARY_API_KEY=<api key>\n' > functions/.env.riderkb-fe7e1
   firebase functions:secrets:set CLOUDINARY_API_SECRET --project riderkb-fe7e1
   ```
4. Jalankan `docs/deploy/deploy-v93-cloudshell.sh`. **Perlu billing Blaze aktif**, kerana Cloud Functions tidak boleh di-deploy pada pelan Spark. Cloudinary sendiri kekal percuma.
5. Uji dengan akaun Vendor sebenar: tambah produk dengan 1–3 gambar.

Selagi kunci belum ditetapkan, ciri ini kekal **TIDAK AKTIF** (fail-closed). Vendor masih boleh simpan produk tanpa gambar, dengan mesej jelas.

## 5. Status
Lihat bahagian keputusan ujian dan status deploy dalam laporan commit dan dalam mesej kepada Pengasas.
