#!/usr/bin/env bash
# MYRIDERKU — Semakan Rules Firebase PRODUKSI (BACA SAHAJA).
# Dijalankan oleh Pengasas sendiri di Google Cloud Shell (akaun yang ada akses projek riderkb-fe7e1).
# Skrip ini TIDAK menulis, TIDAK menukar Rules dan TIDAK deploy apa-apa.
#
#   bash rules-candidates/semak-rules-produksi.sh
#
# Hasil:
#   rules-live-<tarikh>.json  — salinan Rules yang sedang aktif (untuk diuji pada Emulator)
#   Ringkasan ujian akses tanpa log masuk (shallow, hanya nama kunci; tiada data dimuat turun)
set -euo pipefail
DB="https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app"
OUT="rules-live-$(date +%Y%m%d-%H%M).json"

echo "1) Muat turun Rules aktif (GET sahaja, perlukan gcloud auth)…"
TOKEN="$(gcloud auth print-access-token)"
curl -sf -H "Authorization: Bearer ${TOKEN}" "${DB}/.settings/rules.json" -o "${OUT}" \
  && echo "   Disimpan: ${OUT}" \
  || echo "   GAGAL — salin manual: Firebase Console > Realtime Database > Rules, simpan sebagai ${OUT}"

echo "2) Ujian akses TANPA log masuk (shallow=true: hanya senarai kunci, tiada isi)…"
for p in "" orders riders customers orderContacts walletLog settings privatePhoneOtp vshops publicConfig; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "${DB}/${p}.json?shallow=true")
  case "$code" in
    200) verdict="TERBUKA (boleh dibaca tanpa log masuk)";;
    401|403) verdict="ditutup";;
    *) verdict="kod ${code}";;
  esac
  printf '   %-18s %s\n' "/${p}" "${verdict}"
done
echo
echo "Jangka selamat: hanya /vshops dan /publicConfig TERBUKA. Lain-lain mesti 'ditutup'."
echo "3) Uji fail ${OUT} dengan 74 ujian silang peranan pada Emulator:"
echo "   RULES=${OUT} firebase emulators:exec --only database --project demo-myriderku \"node rules-candidates/tests/rules.test.js\""
