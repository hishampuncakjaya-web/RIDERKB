# Pengesahan Identiti Rider (KYC) — Laporan

Status: **dibina dan diuji dalam emulator sahaja.** Belum deploy ke LIVE. Ujian emulator bukan bukti LIVE berfungsi.

## Kenapa

Admin tidak dapat mengenal pasti Rider baharu (tiada MyKad, lesen, media sosial). Platform penghantaran yang besar mewajibkan maklumat asli sebelum Rider menerima pesanan. Ciri ini menjadikannya wajib untuk Rider MYRIDERKU.

## Aliran

1. Rider daftar seperti biasa. Akaun "Menunggu kelulusan" dan kad di app Rider membawa ke **pengesahan.html**.
2. Rider mengisi 7 langkah:
   1. Nama penuh (ikut MyKad) + no. MyKad (umur 18+ disemak daripada no. MyKad).
   2. Kelas lesen, tarikh tamat lesen (mesti belum tamat), no. plat, jenama/model/warna kenderaan.
   3. Waris / kontak kecemasan (nombor mesti berbeza daripada nombor Rider).
   4. Gambar: MyKad depan, selfie pegang MyKad, lesen memandu, kenderaan dengan plat.
   5. Sahkan nombor telefon melalui WhatsApp (kod 6 digit dihantar ke nombor rasmi MYRIDERKU).
   6. Media sosial (pilihan): Facebook, TikTok, Instagram.
   7. Notis privasi + persetujuan, kemudian "Hantar untuk semakan Admin".
3. Admin dapat notifikasi. Di **Admin Pro → Pengesahan Identiti Rider** (admin-pengesahan.html) Admin melihat maklumat akaun, butang WhatsApp/Telefon, maklumat identiti, gambar dokumen dan senarai semak.
4. **Lulus** hanya boleh selepas kelima-lima semakan ditanda (nama, selfie, lesen, plat, telefon). Lulus terus mengaktifkan Rider. **Tolak** wajib dengan sebab yang Rider boleh baca, dan Rider boleh membetulkan lalu hantar semula.
5. Di admin.html, Rider baharu tidak lagi boleh diluluskan tanpa pengesahan identiti. Butang membawa ke halaman semakan.
6. Rider lama yang sudah aktif **tidak disekat**. Mereka nampak banner meminta melengkapkan pengesahan.

## Privasi dan keselamatan

- No. MyKad penuh **tidak disimpan**. Hanya 4 digit akhir, tahun lahir, dan kod HMAC (untuk mengesan MyKad sama didaftar pada dua akaun — Admin diberi amaran "MyKad pendua").
- Gambar disimpan di Cloudinary sebagai **peribadi (authenticated)**. Tiada Base64 dalam Firebase. RTDB hanya menyimpan `public_id`.
- Admin melihat gambar melalui pautan bertandatangan yang tamat dalam 10 minit.
- API secret Cloudinary hanya di pelayan.
- Setiap tontonan dan keputusan Admin direkod (jejak audit).
- Had muat naik: 25 sehari bagi setiap Rider.
- Pembersihan automatik (kerja harian sedia ada, tiada cron baharu): gambar permohonan yang ditolak lebih 30 hari, atau draf tidak disentuh lebih 60 hari, dipadam dari Cloudinary.
- Nod `kyc*` hanya boleh diakses pelayan (peraturan root `.read`/`.write` = false). Tiada perubahan peraturan diperlukan.

## Fail

- Baharu: `functions/kyc.js`, `pengesahan.html`, `admin-pengesahan.html`, `functions/tests/kyc.test.js`, `functions/tests/kyc-ui.emulator.js`.
- Diubah: `functions/index.js` (callable `kyc`, pembersihan harian), `functions/adminpro.js` (tindakan "menunggu semakan"), `rider.html`, `admin.html`, `admin-pro.html`, `v81-callables.js`, `sw.js`.
- Tidak disentuh: formula komisen, wallet, settlement, aliran pembayaran.

## Tetapan yang Tuan perlu ada

- Cloudinary mesti ditetapkan di Vercel (sudah digunakan untuk gambar produk). Tanpanya, muat naik dokumen ditolak dengan selamat.
- Pilihan: `KYC_PEPPER` (sekurang-kurangnya 16 aksara rawak) dalam env Vercel. Jika tidak ditetapkan, kunci diterbitkan daripada rahsia Cloudinary. Jika rahsia Cloudinary ditukar kemudian, pengesanan MyKad pendua untuk rekod lama tidak lagi sepadan.

## Ujian (emulator sahaja)

| Ujian | Keputusan |
|---|---|
| kyc (backend) | 9/9 |
| kyc-ui (pelayar, aliran penuh Rider → Admin → Rider aktif) | 6/6 |
| adminpro | 9/9 |
| v93-journey | 67/67 |

---

# Bahagian B — Kesan banyak akaun (telefon / rangkaian sama) + tempoh percubaan

Status: **dibina dan diuji dalam emulator sahaja.**

## Apa yang direkod (sekali bagi setiap akaun di setiap telefon)
- **ID peranti app**: ID rawak dalam pelayar (bukan IMEI). Sistem ini sudah wujud untuk Pembimbing; kini turut membina indeks "telefon ini digunakan oleh akaun mana".
- **Model telefon**: cth. "Android 14; SM-A155F", daripada pelayar.
- **Rangkaian (IP)**: hanya kod HMAC. Alamat IP mentah **tidak disimpan**.

## Apa yang berlaku
- Bila akaun kedua log masuk di telefon yang sama, satu bendera **"Banyak akaun di telefon yang sama"** muncul di Admin Kewangan → Bendera anti-penipuan, sekali sahaja bagi setiap pasangan.
- Kad bendera memaparkan identiti akaun baharu **dan** akaun lain di telefon itu, dengan butang WhatsApp, Telefon dan E-mel.
- Ganjaran Pembimbing daripada akaun baharu itu ditahan sehingga Admin menekan "Lepaskan" atau "Sahkan penipuan".
- **Tiada akaun disekat secara automatik.** Ahli keluarga yang berkongsi telefon adalah perkara biasa; Admin yang memutuskan.
- Setiap kad identiti di bendera anti-penipuan dan di halaman semakan Pengesahan Identiti kini memaparkan model telefon, akaun lain di telefon sama, dan bilangan akaun di rangkaian sama.
- Rangkaian sama **bukan bukti**: ramai pengguna telco berkongsi IP. Ia dipaparkan sebagai maklumat sahaja.

## Tempoh percubaan Rider
- 14 hari selepas pengesahan identiti diluluskan, Admin nampak label "🆕 Percubaan hari X/14" di senarai Rider dan di halaman semakan.
- Ini **paparan untuk pemantauan sahaja**. Aliran pesanan, pembayaran, wallet dan komisen **tidak diubah**.

## Privasi
- Notis privasi di halaman Pengesahan Identiti ditambah: ID peranti, model telefon dan kod rangkaian disulitkan direkod untuk mengelak penipuan.
- Tiada halaman dasar privasi umum dalam app sekarang. Jika Tuan ada dasar privasi rasmi (laman web/PDF), ayat yang sama perlu ditambah di sana.

## Nod baharu (pelayan sahaja, tiada perubahan Rules)
`devUsers/{peranti}/{uid}`, `devInfo/{peranti}`, `ipUsers/{hash}/{uid}`, `acctIp/{uid}/{hash}`, `multiAcctSeen/{peranti}/{uid}`.

## Had yang perlu Tuan tahu
- Jika pengguna memadam data pelayar atau guna pelayar lain, ID peranti baharu dicipta. Pengesahan Identiti (MyKad pendua) kekal sebagai perlindungan utama untuk Rider.
- Pengguna sedia ada akan menghantar model telefon sekali lagi pada kali pertama mereka membuka app selepas kemas kini.

## Ujian (emulator sahaja)
| Ujian | Keputusan |
|---|---|
| v93-journey (termasuk ujian baharu banyak akaun) | 68/68 |
| kyc | 9/9 |
| kyc-ui (termasuk amaran telefon sama) | 6/6 |
| adminpro | 9/9 |
| ui-e2e | 44/44 |
| adminpro-ui / sound-ui / alert-ui | 25/25, 14/14, 8/8 |
| customer-auth-ui / vendor-form-ui / promo-ui | 12/12, 7/7, 8/8 |
