# Audit Anti-Penipuan Aliran Wang MYRIDERKU (Dis 2026)

Skop: semua kod yang menggerakkan wang atau mengubah wallet. Ini termasuk tempahan, marketplace, escrow tunai, Billplz/K1, pengeluaran, ledger, Tolong Belikan, baucar, e-baucar, Beli Beramai, Tepat Masa, affiliate dan peraturan pangkalan data LIVE (V93).

Keputusan ujian di bawah datang daripada **emulator sahaja**. Ia bukan bukti bahawa LIVE berfungsi.

## Isu ditemui dan dibaiki

| # | Tahap | Isu | Siapa rugi | Pembaikan |
|---|---|---|---|---|
| 1 | **TINGGI** | Rider/Vendor boleh menulis `walletApplied` dalam rekod sendiri (peraturan LIVE). Ledger menganggap tanda itu sebagai "sudah dikenakan", jadi tanda palsu boleh mengelak tolakan komisen tunai, bayaran kedai escrow dan markup. | MYRIDERKU | (a) `lib/ledger.js`: tanda hanya dipercayai untuk pemulihan percubaan terganggu (`applying`) **dan** amaun mesti sepadan. Rules tidak boleh membandingkan objek `walletApplied`, jadi perlindungan dibuat di pelayan. Tanda palsu tidak memberi kesan. |
| 2 | **TINGGI** | Jarak (km) tempahan dan marketplace diambil daripada klien. App yang diubah boleh menghantar km kecil untuk tambang murah. | Rider, MYRIDERKU | `lib/geo.js`: km tambang ≥ jarak garis lurus (ambil→hantar / kedai→pelanggan). Jarak jalan sentiasa ≥ garis lurus, jadi pelanggan jujur tidak terjejas. Pesanan yang dilaras ditanda `kmLaras`. |
| 3 | SEDERHANA | Rider boleh menerima pesanan akaun sendiri (pakatan untuk ganjaran, kredit atau cabutan). | MYRIDERKU | `acceptOrder` menolak pesanan `customerUid === rider`. |
| 4 | RENDAH | Vendor membeli dari kedai sendiri dan sengaja lewat untuk mendapat Kredit Tepat Masa. | MYRIDERKU | Tiada kredit jika pelanggan = Vendor. |
| 5 | SEDERHANA | Tolong Belikan bayar dahulu: kredit digunakan serentak; batal selepas bayar. | Pelanggan, MYRIDERKU | Kunci per pelanggan; jumlah dibayar menjadi kredit (dibaiki sebelum audit ini). |

## Disemak dan selamat

- **Wallet, walletReserved, walletLog, approved, suspended**: dikunci oleh rules. Hanya pelayan atau Admin yang boleh mengubahnya.
- **ledger, payments, bankAccounts, customers, pembimbing, kyc, tbKredit, custOrders**: tiada tulisan klien.
- **Pengeluaran**: hanya ke akaun bank yang disahkan Pasukan. Amaun ditahan secara atomik dengan semakan baki (tolak kunci + baki minimum). Ia dipulangkan jika ditolak. Transisi status dikawal dengan transaksi.
- **Billplz**: X-Signature disahkan (timing-safe). Status disahkan pelayan-ke-pelayan. Amaun dan ID bil mesti sama. "Dibayar" ditanda sekali sahaja. Bayaran selepas batal atau berganda dimasukkan ke senarai Perlu Dipulangkan.
- **K1 Transfer/QR**: Pasukan mesti memasukkan amaun tepat. Jumlah dikira di pelayan.
- **Harga marketplace**: harga daripada `vmenu` pelayan. Jumlah klien mesti sama. Markup dikira di pelayan. Baucar, Beramai dan Flash ditanggung Vendor, manakala markup kekal.
- **Ledger**: ID tetap dan transaksi, jadi tiada entri berganda atau dikenakan dua kali.
- **Pelarasan wallet Admin**: Admin sahaja, dalam transaksi, dan dilog.
- **Affiliate**: kod sendiri dan kitaran disekat dan ditanda. Ganjaran `pending` sehingga diluluskan, dan dibalikkan bila refund.
- **Tip**: tidak boleh diset oleh klien.

## Risiko baki (perlu keputusan / pemantauan)

1. **Lokasi kedai** boleh diubah Vendor. Pin palsu akan dikesan Rider di lapangan. Cadangan: log perubahan lokasi.
2. **Pesanan tunai**: Rider sahkan tunai diterima. Pertikaian dikendalikan melalui `riderCashIssue` dan Pusat Tuntutan.
3. **Banyak akaun / peranti**: dikesan dan ditanda (B). Keputusan akhir tetap pada Pasukan Pengesahan.

## Ujian (emulator)

| Ujian | Keputusan |
|---|---|
| `functions/tests/audit-wang.test.js` | 5/5 (tanda palsu diabaikan, pemulihan sah, rules kunci, jarak, pakatan) |
| Regresi: v93-journey, k1pay, tumbuh3, kualiti, ebaucar, beramai, tolong-vip, tbdahulu | Semua lulus |

## Untuk LIVE

- Tiada perubahan Rules.
- Kod backend melalui cawangan backend dan memerlukan kelulusan merge.

## Tambahan (23 Dis 2026): Pengeluaran ke akaun bank yang ditolak

**Kes LIVE:** Rider memohon pengeluaran, kemudian Maklumat Bank ditolak. Amaun pengeluaran sudah **ditahan** daripada wallet (ledger `withdraw_hold`). Wang tidak hilang: ia menunggu tindakan Admin.

**Pembaikan:**
1. `adminBankReview` (tolak): permohonan `requested` ke akaun yang ditolak itu dibatalkan secara automatik dan amaun dipulangkan melalui `withdraw_release`. Pemulangan berlaku sekali sahaja (idempoten). Permohonan ke akaun lain yang masih sah tidak terjejas.
2. `adminReviewWithdrawal` (lulus): ditolak jika akaun bank permohonan tidak lagi disahkan atau tidak sama.
3. Isyarat Admin baharu: "Pengeluaran ke akaun bank tidak sah" (merah), dengan lencana pada setiap menu Kewangan.

**Untuk kes sedia ada:** Admin → Pengeluaran → tekan **Tolak (pulang baki)**, dan amaun kembali ke wallet Rider.
Tiada perubahan Rules. Tiada perubahan formula komisen atau settlement.
