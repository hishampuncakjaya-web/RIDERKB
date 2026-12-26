# Enjin Pertumbuhan Auto (kos sifar) — Dis 2026

Status: dibina dan diuji dalam **emulator / pelayar tempatan sahaja**. Ia LIVE selepas dua langkah:
1. Backend `claude/enjin-auto` digabung ke `main` (perlu kelulusan Pengasas).
2. Deploy frontend di Cloud Shell.

## A1 — Halaman kedai SEO (auto)
- `https://<API Vercel>/s/<uidKedai>` ialah halaman kedai yang dirender di pelayan. Kandungannya:
  - nama, kategori, alamat, penilaian, status buka/tutup;
  - menu dengan **harga pelanggan sebenar** (sama seperti dalam app);
  - `og:title`, `og:image` (gambar kedai), JSON-LD `Restaurant`/`Store` dan `canonical`;
  - butang **🛵 Tempah sekarang** yang membawa terus ke app.
- Item yang disorok, kedai yang digantung dan kedai yang diarkib tidak dipaparkan (404 `noindex`).
- Tiada kadar komisen, caj platform atau data peribadi.
- `/sitemap.xml` menyenaraikan **semua kedai aktif secara automatik**. Setiap kedai baharu mendapat halaman baharu tanpa kerja manual.
- `/robots.txt` menunjuk ke sitemap.

## A2 — Pratonton pautan cantik
- Pautan promosi kedai `/r/KOD?k=<kedai>` (Promosi Kedai, Studio Promosi Vendor) kini mengenali bot pratonton (WhatsApp, Facebook, Telegram, X dan lain-lain). Bot menerima kad kedai bergambar, dan **klik bot tidak dikira**.
- Manusia terus dihantar ke kedai dalam app tanpa langkah tambahan, dan klik mereka dikira seperti biasa.

## A3 — Saluran Telegram rasmi (auto harian)
- Vercel Cron (`vercel.json`) menjalankan `tgAutoPost` setiap hari jam 10:07 pagi waktu Malaysia.
- Yang disiarkan:
  - **Kedai baharu** (dengan 5 menu dan pautan `/s/`), sekali sahaja.
  - Kemudian **menu baharu sahaja**.
- Had 10 siaran setiap larian; selebihnya disiar pada hari berikutnya. Siaran yang gagal dicuba semula pada larian seterusnya.
- **Fail-closed:** tiada apa-apa disiar selagi env `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` belum ditetapkan.
- Log siaran disimpan di `growth/telegramLog`.

Langkah Pengasas (sekali sahaja, percuma):
1. Telegram: cipta saluran awam, contohnya `@myriderku`.
2. Buka @BotFather, taip `/newbot`, dan simpan token bot. **Jangan tampal token dalam chat.**
3. Tambah bot itu sebagai **Admin** saluran, dengan kebenaran menyiarkan mesej.
4. Vercel → projek myriderku-backend → Settings → Environment Variables (Production):
   - `TELEGRAM_BOT_TOKEN` = token bot;
   - `TELEGRAM_CHAT_ID` = `@namasaluran`.
5. Pastikan `CRON_SECRET` sudah ada. Vercel menghantarnya secara automatik kepada cron. Kemudian Redeploy.

## A4 — Kongsi selepas pesanan selesai
- Skrin "Pesanan selesai 🎉" di Jejak Pesanan kini ada butang **🎁 Kongsi MYRIDERKU & dapat ganjaran**.
- Butang ini menggunakan pautan Affiliate pengguna sendiri, melalui kongsi telefon atau WhatsApp. Perkongsian dibuat secara manual oleh pengguna.

## Google Search Console (Pengasas, sekali sahaja)
Tambah harta URL-prefix untuk domain API Vercel, sahkan melalui kaedah yang ditawarkan, kemudian hantar `https://<API Vercel>/sitemap.xml`. Ulang perkara yang sama di Bing Webmaster.

## Ujian (emulator, bukan bukti LIVE)

| Suite | Keputusan |
|---|---|
| seo.test | 8/8 |
| promo.test | 7/7 |
| vercel-api | 13/13, termasuk `/s/`, sitemap, robots dan cron |
| studio-ui.static | 14/14 |
| smoke | LULUS |
