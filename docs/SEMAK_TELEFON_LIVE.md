# Senarai Semak Telefon — MYRIDERKU LIVE

Guna selepas setiap deploy. Tandakan ✅ atau ❌ dan hantar tangkapan skrin bagi setiap ❌.
Perlu 3 telefon/akaun berasingan: **Pelanggan**, **Vendor**, **Rider** (boleh pinjam telefon keluarga).
Sebelum mula: tutup setiap app sepenuhnya dan buka semula 2 kali supaya versi baharu dimuatkan.

## A. Paparan (5 minit)
- [ ] Laman utama: kad Ciri Terkini berlaci, footer baharu (WhatsApp · E-mel · 3 lajur)
- [ ] App Pelanggan: kedai berdekatan di atas, laci di bawah, footer "Bantuan · Tentang · Terma · Privasi"
- [ ] App Vendor tab Order: pesanan di atas; laci Dapur & Prestasi / Bantu Pelanggan / Majukan Kedai
- [ ] Vendor → Jawapan Pantas: senarai ringkas → "Ubah jawapan" → Simpan berjaya
- [ ] App Rider: senarai order di atas, laci di bawah
- [ ] Admin Pro: menu sisi berlaci

## B. Perjalanan pesanan penuh — Tunai (15 minit)
1. [ ] Vendor: buka kedai (suis BUKA)
2. [ ] Pelanggan: pilih kedai → tambah 1 item → pesan (Tunai)
3. [ ] Vendor: **bunyi + notifikasi telefon sampai** (skrin terkunci juga) → sahkan item
4. [ ] Rider: **notifikasi sampai** → terima order
5. [ ] Pelanggan: status berubah sendiri (diterima → diambil → dalam perjalanan)
6. [ ] Rider: ambil barang → hantar → KUTIP TUNAI → sahkan
7. [ ] Pelanggan: notifikasi "sampai" + boleh beri ulasan
8. [ ] Admin: pesanan muncul dalam senarai; tiada amaran pelik

Catat untuk setiap notifikasi: **sampai / tidak sampai / lambat (berapa saat)**.
Notifikasi dikira berjaya hanya bila ia muncul di telefon, bukan bila sistem kata "success".

## C. Bayaran dalam talian — Billplz (hanya jika kunci Billplz sebenar sudah dipasang di Vercel)
- [ ] Pelanggan pesan dengan bayaran dalam talian, jumlah kecil
- [ ] Halaman Billplz dibuka → bayar → kembali ke app → status **Dibayar**
- [ ] Admin Kewangan: transaksi tercatat sekali sahaja (tiada pendua)
- [ ] Jika bayaran gagal atau dibatalkan → status jelas, tiada pesanan "tergantung"

Jika kunci belum dipasang, bayaran dalam talian sengaja **tidak berjalan** (fail-closed). Itu betul, bukan rosak.

## D. Jika ada yang rosak
- Hantar tangkapan skrin + langkah mana kepada Claude.
- Undur Hosting segera jika serius: Firebase Console → Hosting → Release history → Rollback
  (nama versi sebelum ada dalam `~/myriderku-rollback-sebelum-v96-387.txt` di Cloud Shell).
