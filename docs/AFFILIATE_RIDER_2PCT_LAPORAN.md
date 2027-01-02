# Rider Affiliate 2%: "ganti bila kosong" (Keputusan Pengasas, Dis 2026)

Status: **dibina dan diuji dalam emulator sahaja**. Ia hanya LIVE selepas backend digabungkan ke `main` (dengan kelulusan Pengasas) dan deploy di Cloud Shell.

## Peraturan
- Pecahan tambang penghantaran kekal **79 / 19 / 2**:
  - Rider: 79%.
  - MYRIDERKU: 19% minimum.
  - Affiliate: 2%.
- 2% Affiliate diberi mengikut keutamaan ini:
  1. **Affiliate pelanggan**, jika layak. Ini sama seperti sebelum ini, dengan jenis `mentor_fare_2pct`.
  2. Jika pelanggan **tiada** Affiliate layak, 2% diberi kepada **Affiliate yang menjemput Rider** itu (jenis baharu `mentor_rider_fare_2pct`).
  3. Jika kedua-duanya tiada, MYRIDERKU mengambil 21% (seperti asal).
- Tiada siapa yang mendapat kurang daripada formula asal. MYRIDERKU tidak pernah turun bawah 19%, dan Rider tidak berubah.

## Kawalan sedia ada (tidak diubah)
- Ganjaran direkod sebagai **pending** dan hanya masuk wallet selepas **Admin lulus**.
- Affiliate yang ditahan, atau Rider yang akaun Affiliatenya ditahan, tidak layak (`eligibleMentorOf`).
- Refund membatalkan ganjaran yang belum dibayar secara automatik. Ganjaran yang sudah dibayar dibenderakan untuk semakan Admin.
- Jika Affiliate Rider juga pelanggan pesanan itu, nota "Affiliate juga pelanggan pesanan ini" dipaparkan kepada Admin.

## Paparan
- **Dashboard Affiliate**: baris baharu "Rider · penghantaran", dan label "Ganjaran Rider jemputan".
- **Admin Kewangan dan Admin Pro**: label "Penghantaran (Rider dijemput)" dan "Ganjaran Affiliate Rider".
- Kadar komisen tidak dipaparkan kepada Rider atau di paparan umum.

## Ujian (emulator sahaja, bukan bukti LIVE)

| Suite | Keputusan |
|---|---|
| v93-journey | 72/72, termasuk ujian RIDER AFFILIATE baharu |
| marketplace-pricing | 12/12 |
| promo | 7/7 |
| ui-e2e | 44/44 |
| adminpro-ui | 25/25 |
| sound-ui | 14/14 |
| alert-ui | 8/8 |
| promo-ui | 13/13 |
| smoke | LULUS |

Ujian RIDER AFFILIATE menyemak:
- Pelanggan tiada Affiliate: Affiliate Rider mendapat RM0.20 daripada tambang RM10 (pending), dan MYRIDERKU mendapat RM1.90.
- Pelanggan ada Affiliate: 2% kekal kepada Affiliate pelanggan.
- Potongan Rider untuk pesanan tunai ialah RM2.10, jadi Rider kekal 79%.
- Penyelesaian berganda tidak menggandakan ganjaran.
- Refund membatalkan ganjaran.
