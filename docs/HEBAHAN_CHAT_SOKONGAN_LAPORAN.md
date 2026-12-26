# Hebahan Admin, Chat Sokongan, Carian Admin & Nama Huruf Besar — Laporan

Status: **kod siap dan diuji di EMULATOR sahaja.** Ini bukan bukti LIVE berfungsi. LIVE hanya berubah selepas
Pengasas menjalankan arahan deploy sendiri. Callable baharu di Vercel juga memerlukan cawangan backend digabung ke `main`,
dan itu perlu kelulusan Pengasas.

## 1. Hebahan Admin (`admin-hebahan.html`, `functions/hebahan.js`, `mrk-hebahan.js`)
- Admin menghantar pengumuman kepada Rider, Vendor, Customer atau Semua. Kiraan penerima diambil daripada akaun sebenar.
- Pengumuman muncul sebagai kad dalam app sehingga pengguna menekan **Faham**. Ia aktif selama 14 hari.
- Had 10 hebahan sehari. Pautan hanya boleh ke halaman dalam app (bukan pautan luar), untuk mengelakkan penipuan.
- Notifikasi push adalah pilihan. Ia hanya dihantar jika suis `pushTelefon` HIDUP dan kunci VAPID sudah ditetapkan.
- Sejarah hebahan menunjukkan Sasaran, Dilihat dan Ditutup (kiraan sebenar). Admin boleh menarik balik hebahan.

## 2. Chat Sokongan Admin ↔ pengguna (`admin-sokongan.html`, `functions/support.js`, `mrk-sokongan.js`)
- **Pengguna:** kad **Hubungi Admin MYRIDERKU** dipaparkan dalam app Rider dan Vendor (di atas menu), dan dalam laman Kedai
  Customer selepas log masuk. Butang pantas membantu pengguna memulakan mesej.
- **Admin:** konsol **Chat Sokongan** mempunyai:
  - peti masuk dengan lencana mesej belum dibaca;
  - tapisan (Semua, Belum dibaca, Rider, Vendor, Customer) dan carian nama;
  - balasan pantas;
  - butang 📞 Panggil;
  - butang ✔ Selesai.
- Admin boleh memulakan chat dari kad pengguna di halaman Admin melalui butang **💬 Chat app**.
- Push dihantar kepada pengguna apabila Admin membalas, jika push aktif. Pautan push `?sokongan=1` membuka chat terus.
- Semua perbualan direkod di `support/*`, yang ditulis oleh pelayan sahaja. Rules V93 menolak baca/tulis terus oleh klien.
  Dengan cara ini nombor peribadi Admin tidak perlu digunakan.
- Rider atau Vendor yang belum diluluskan atau digantung masih boleh menghubungi Admin. Pengguna mesti ada rekod akaun bagi peranan itu.
- Kawalan kos (zero-cost):
  - had 500 aksara setiap mesej;
  - 1 mesej setiap 0.8 saat;
  - 60 mesej sehari bagi setiap pengguna;
  - app menyemak mesej baharu setiap 2 minit sahaja, dan hanya bila skrin kelihatan;
  - semakan setiap 4 saat hanya berlaku semasa chat dibuka.
- Rules: indeks `support/t` → `meta/at` ditambah. Laluan ini tetap `.read:false` / `.write:false` untuk klien.

## 3. Carian & tapis Rider / Vendor di Admin (`admin.html`)
- **Rider:** carian nama, telefon atau plat, dengan tapisan Online / Menunggu / Diluluskan / Digantung.
- **Vendor:** carian kedai, pemilik, telefon atau e-mel, dengan tapisan Dibuka / Menunggu / Diluluskan / Digantung / Ada bayaran.

## 4. Nama huruf besar
- Di Admin, nama dipaparkan dalam huruf besar dan e-mel dalam huruf kecil.
- Dalam app Rider, Vendor dan Customer, nama pelanggan, rider dan kedai dipaparkan dalam huruf besar (`RKB.up`).
- Ini perubahan **paparan sahaja**. Data asal dalam pangkalan data tidak diubah.

## Tidak disentuh
Formula komisen, wallet, settlement dan aliran pembayaran tidak diubah. Tiada data asal dipadam.
Ujian mengesahkan wallet Rider dan Vendor kekal.

## Ujian (emulator sahaja)
| Ujian | Keputusan |
|---|---|
| `functions/tests/support.test.js` | 14/14 |
| `functions/tests/support-ui.emulator.js` | 8/8 |
| `functions/tests/hebahan.test.js` | 11/11 |
| `functions/tests/hebahan-ui.emulator.js` | 8/8 |

Regresi UI penuh dijalankan semula; keputusan dilaporkan dalam mesej penghantaran.
