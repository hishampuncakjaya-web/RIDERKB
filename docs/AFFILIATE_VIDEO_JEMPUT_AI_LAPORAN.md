# Video Affiliate, Jemput Peniaga untuk Pelanggan, AI Percuma

Status: **dibina dan diuji dalam emulator sahaja**. Ia belum LIVE. Ia hanya LIVE selepas backend digabungkan ke `main` (dengan kelulusan Pengasas), kemudian deploy di Cloud Shell.

## 1. Video Affiliate (kos sifar)

**Aliran kerja**
- Affiliate merakam video di akaun TikTok, YouTube Shorts, Facebook atau Instagram Reels mereka sendiri. MYRIDERKU tidak menyimpan video.
- Di tab **Video**, Affiliate memilih produk atau kedai, menampal pautan video, kemudian menekan **Hantar untuk semakan**.
- Admin menyemak di **Admin Kewangan → Video Affiliate menunggu semakan**. Admin boleh Buka video, Lulus atau Tolak (dengan sebab). Video yang sudah diluluskan boleh **Tarik balik**.

**Selepas video diluluskan**
- Halaman kedai memaparkan bahagian **"🎬 Video tentang kedai ini"**. Ia hanya pautan ke app media sosial; tiada pemain pihak ketiga dan tiada kos.
- Kod atau identiti Affiliate **tidak** didedahkan di halaman kedai.
- Affiliate boleh **Salin pautan tempahan**, iaitu pautan produk bertanda `vd=ID`, untuk diletak dalam kapsyen atau bio.
- Pesanan melalui pautan itu dikira dalam statistik video, dengan syarat video telah diluluskan, kodnya sama dan kedainya sama. Statistik itu ialah jumlah pesanan, jualan selesai dan komisen.
- Vendor nampak video tentang kedainya, beserta statistik, di tab **Menu**. Vendor boleh **Lapor** video. Laporan menjadi bendera `video-report` di Admin.

**Wang**
- Tiada bonus wang untuk video.
- Affiliate dibayar hanya melalui komisen produk sedia ada, iaitu yang ditetapkan Vendor dan diluluskan Admin.
- MYRIDERKU tidak menanggung kos.

**Kawalan**
- Hanya domain rasmi TikTok, YouTube, Facebook dan Instagram diterima, melalui `https` sahaja.
- Pautan yang sama tidak boleh dihantar dua kali.
- Had 5 video sehari dan 30 video menunggu semakan bagi setiap Affiliate.
- Video tentang kedai sendiri ditolak.
- Affiliate yang ditahan kerana penipuan tidak boleh menghantar video.

## 2. Jemput Peniaga untuk Pelanggan

- Sebelum ini hanya Rider dan Vendor boleh menjemput peniaga. Kini **Pelanggan berdaftar** juga boleh.
- Kad **Jemput Peniaga** muncul di app Pelanggan apabila suis Admin `jemputPeniaga` AKTIF.
- Kawalan spam:
  - Akaun mesti berumur sekurang-kurangnya **24 jam** dan tidak disekat.
  - Had **3 jemputan sehari**. Admin boleh mengubahnya melalui tetapan `invPerDayCustomer`.
- Peniaga yang mendaftar menggunakan pautan itu dipautkan kepada kod Affiliate pengajak, mengikut formula sedia ada (tidak diubah).

## 3. MYRIDERKU AI: penyedia percuma

- Dua penyedia baharu ditambah, kedua-duanya OpenAI-compatible:
  - **Google Gemini (percuma)**, model lalai `gemini-2.5-flash-lite`.
  - **Groq · Llama 3.3 70B (percuma)**.
- Halaman Admin AI dibetulkan. Backend kini di **Vercel**, jadi kunci `AI_API_KEY` ditetapkan di **Vercel → Settings → Environment Variables**, kemudian **Redeploy**. Arahan lama (Google Secret Manager) tidak lagi digunakan oleh backend Vercel.
- Nama Rider atau Pelanggan tidak lagi dihantar kepada penyedia AI. Hanya maklumat kedai, statistik dan peranan dihantar.
- Had soalan sedia ada (per pengguna, harian dan bulanan) kekal melindungi had pakej percuma.
- **Belum disahkan LIVE.** Saya tidak boleh menghubungi Google atau Groq dari sesi ini. Nama model dan had pakej percuma ditetapkan oleh penyedia dan boleh berubah. Jika status menunjukkan ralat, tukar nama model di Admin AI mengikut senarai di laman penyedia.

## Ujian (emulator sahaja, bukan bukti LIVE)

| Suite | Keputusan |
|---|---|
| v93-journey | 71/71, termasuk ujian VIDEO AFFILIATE |
| grow | 15/15, termasuk ujian jemputan Pelanggan |
| grow-ui | 19/19, termasuk kad Jemput Peniaga di app Pelanggan |
| promo-ui | 13/13, termasuk tab Video dan video dipaparkan di kedai |
| pro-v2 | 18/18, termasuk penyedia Gemini dan Groq |
| ui-e2e | 44/44 |
| adminpro-ui | 25/25 |
| sound-ui | 14/14 |
| alert-ui | 8/8 |
| customer-auth-ui | 12/12 |
| vendor-form-ui | 7/7 |
| kyc-ui | 6/6 |
| smoke | LULUS |

Jumlah callable: **91**, dengan tambahan `affVideo`.
