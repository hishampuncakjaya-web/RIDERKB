# MYRIDERKU — Panduan Kerja (arahan Pengasas)

## PRINSIP WAJIB: Hook → Problem → Agitate → Relatable → Solution → CTA (untuk SEMUA hal)

Setiap perkara MYRIDERKU yang dilihat atau dibaca oleh pengguna mesti mengikut urutan ini:

1. **Hook**: satu soalan atau ayat yang terus mengena keadaan pengguna.
2. **Problem**: masalah sebenar yang mereka hadapi.
3. **Agitate**: kesan atau kerugian jika masalah itu dibiarkan.
4. **Relatable**: "Ramai yang rasa begini / kita semua pernah lalui."
5. **Solution**: bagaimana MYRIDERKU menyelesaikannya. Hanya fakta yang benar-benar berfungsi.
6. **CTA**: satu tindakan yang jelas, iaitu butang atau pautan yang benar-benar berfungsi.

Prinsip ini merangkumi:
- ciri baharu dan paparan app (Customer, Rider, Vendor, Admin);
- laci dan kad tetapan;
- borang dan kad ajakan;
- notifikasi dan hebahan;
- mesej bot dan WhatsApp;
- laman utama, iaitu kad CIRI dalam `mrk-ciri.js` (BM dan EN);
- poster dan kandungan kongsi;
- e-mel;
- mesej ralat.

**Corak paparan ringkas tetapi lengkap (berlaci):**
- Baris tertutup memaparkan **Hook** dalam satu ayat. Jika ciri sedang aktif, ia memaparkan status.
- Laci yang dibuka memaparkan **Problem → Agitate → Relatable** dalam satu perenggan pendek.
- Isi laci ialah **Solution**, dan butangnya ialah **CTA**.

Contoh rujukan: `mrk-laci-vendor.js`.

**Larangan:**
- Tiada dakwaan palsu atau tidak disahkan.
- Tiada angka komisen, markup atau caj platform dalam ayat awam.
- Tiada butang hiasan yang tidak berfungsi.

## Rasa app antarabangsa (tidak menakutkan)
- **Gambar dahulu, tulisan kemudian.** Penerangan panjang disimpan dalam laci, guna `mrk-laci-hp.js`.
- **Nada positif dan mesra.** Tiada blok amaran di skrin utama.
- **Amaran keselamatan hanya muncul pada saat ia relevan**, contohnya peringatan bayaran semasa membayar.
- **Footer ringkas:** Bantuan · Tentang · Terma · Privasi.
- **Kerja utama pengguna sentiasa di atas:** Menu & Stok untuk Vendor, dan senarai order untuk Rider.
- **Skrin log masuk dan daftar:** sapaan, diikuti kisah Hook → Problem → Agitate → Relatable → Solution → CTA.

## Nada kasih sayang yang sentiasa berubah (arahan Pengasas)
- Semua ayat kepada pengguna bernada **kasih sayang**: seperti keluarga dan jiran yang menjaga satu sama lain. Ia tidak menakutkan dan tidak menyalahkan pengguna ("Bukan salah anda 🤍").
- Urutan tetap **Hook → Problem → Agitate → Relatable → Solution → CTA**. Agitate disampaikan dengan empati, bukan ugutan.
- **Sentiasa berubah supaya tidak bosan.** Setiap sapaan, skrin kosong dan mesej ralat ada beberapa versi. Versi yang sama tidak diulang berturut-turut. Guna `MRKLembut.pick(kunci, [versi...])` daripada `mrk-lembut.js`.
- `mrk-lembut.js` melembutkan ralat teknikal (toast/alert), skrin kosong dan sapaan #sambut di semua app. Ayat baharu ditambah di situ (RALAT, KOSONG, SAMBUT), bukan disebar ke banyak fail.

## Kad & poster (satu enjin)
- Semua kad kebanggaan dan poster kongsi guna `mrk-kad.js` (`MRKKadSedia().then(K => K.tunjuk({...}))`). Jangan lukis kad baharu dalam fail lain.
- Atas kad = kebanggaan orang yang berkongsi (data sebenar sahaja). Bawah kad = kisah Hook → … → CTA dengan QR berkod Affiliate.
- **Privasi:** kad peribadi (`orang: true`) hanya memaparkan **nama samaran** pilihan pengguna. Nama akaun dan gambar muka tidak dipaparkan secara automatik. Nama sebenar kekal untuk pesanan dan pengesahan.
- Kisah, warna, corak dan ucapan bergilir (dek kad). Kisah baharu ditambah di `KISAH`. Tiada janji pendapatan atau "paling hebat" yang tidak dapat dibuktikan.
- Pautan kongsi dapat kod Affiliate automatik melalui `mrk-ref.js`.

## Kelulusan umum Pengasas (26 Dis 2026)
"Saya luluskan kesemuanya cadangan awak asal kan tidak merugikan sesiapa pun dan menguntungkan myriderku."
- **Boleh terus dibuat tanpa tanya lagi:** penambahbaikan paparan/teks (nada kasih sayang, Hook → Problem → Agitate → Relatable → Solution → CTA), SEO, siaran mingguan Google Business Profile yang jujur (tiada harga, tiada nombor telefon dalam teks, tiada dakwaan belum disahkan), pembaikan pepijat frontend, dokumen.
- **Masih WAJIB minta kelulusan khusus setiap kali** (kelulusan umum TIDAK meliputi): apa-apa melibatkan wang (komisen, caj, wallet, settlement, aliran bayaran, harga), Firebase Rules / database LIVE, merge backend ke `main`, memadam data atau kandungan awam, dan apa-apa yang boleh merugikan pengguna, rider, vendor atau MYRIDERKU.
- Deploy frontend tetap dijalankan oleh Pengasas sendiri (`docs/deploy/golive-hosting.sh`).
