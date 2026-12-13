# Maklumat Bank: Customer, Rider, Vendor dan Pembimbing

**Arahan Pengasas (13 Dis 2026):**
> "customer rider vendor mmg kena ada maklumat bank sbb nak claim pendapatan dan sebagainya"

**Status:** kod siap dan lulus ujian emulator. **BELUM di-deploy.**

## Aliran
1. Pengguna membuka **Maklumat Bank** (`bank.html`). Pautan disediakan di:
   - Customer: menu grid "Maklumat Bank";
   - Rider dan Vendor: butang 💳 di kepala aplikasi;
   - Pembimbing: pautan di sebelah "Keluarkan";
   - halaman Pengeluaran.
2. Pengguna memilih bank (22 bank Malaysia, kod BIC), mengisi nombor akaun dan nama pemegang akaun, kemudian **menandakan pengesahan pemilikan**.
3. Status menjadi **Sedang disemak Admin**. Pengguna hanya nampak nombor akaun separa, contohnya `****8901`.
4. Admin membuka **admin-kewangan.html → Pengesahan Maklumat Bank**:
   - Admin nampak nombor penuh, nama pemegang **dan nama berdaftar** setiap peranan (Customer / Rider / Vendor) untuk perbandingan.
   - Admin menekan **Sahkan**, atau **Tolak**. Penolakan wajib disertakan sebab, dan sebab itu dipaparkan kepada pengguna.
5. **Pengeluaran** hanya dibenarkan ke akaun yang **disahkan**. Backend mengabaikan sebarang maklumat bank yang dihantar oleh telefon.
6. Jika pengguna **menukar** maklumat bank, status kembali kepada menunggu dan pengeluaran disekat sehingga disahkan semula. Rekod akaun sebelumnya (4 digit terakhir) disimpan untuk Admin.

## Keselamatan
- Data disimpan di `bankAccounts/{uid}`. Rules: **tiada akses klien langsung**, termasuk pemilik. Semua akses melalui backend.
- Jejak audit di `bankAudit/{uid}` merekod tambah, tukar, disahkan dan ditolak, beserta masa dan pelaku.
- Had perubahan ialah 5 kali sehari (`bankRL`).
- Maklumat bank tidak dipaparkan kepada pengguna lain.
- Modul ini tidak mengubah wallet, formula kewangan atau ledger.

## Fail
- `functions/bank.js`: modul baharu, mengandungi `bankGet`, `bankSave`, `adminBankList`, `adminBankReview`, dan `verifiedBank` untuk pengeluaran.
- `functions/index.js`: eksport 4 callable, dan `payments.withdrawRequest` kini menggunakan akaun yang disahkan.
- `bank.html`: halaman baharu.
- Diubah: `pengeluaran.html`, `admin-kewangan.html`, `rider.html`, `vendor.html`, `customer.html`, `pembimbing.html` dan `v81-callables.js` (v=100).
- `rules-candidates/database.rules.V93_CANDIDATE.json`: `bankAccounts`, `bankAudit` dan `bankRL` ditutup kepada klien.
- `.github/deploy/common.mjs` dan `smoke.mjs`: fungsi dan halaman baharu ditambah ke senarai deploy dan semakan.
