#!/bin/bash
# MYRIDERKU — 💾 Sandaran database (Firebase Realtime Database). BACA SAHAJA: LIVE, Rules, billing dan app tidak diubah.
# Jalankan di Google Cloud Shell dengan akaun Google pemilik projek:
#   bash sandaran.sh              → buat sandaran berkunci (disulitkan)
#   bash sandaran.sh semak FAIL   → buka & semak satu sandaran (tiada apa-apa dihantar)
#   bash sandaran.sh pulih FAIL URL_UJIAN → pulihkan ke database UJIAN sahaja (LIVE sentiasa ditolak)
# Fail mengandungi data peribadi pengguna, jadi ia DISULITKAN dengan kata laluan pilihan Tuan (AES-256).
# ⚠️ Kata laluan hilang = sandaran tidak boleh dibuka oleh sesiapa. Jangan hantar kata laluan atau fail ini dalam chat.
# Tidak termasuk: akaun log masuk (Firebase Auth), gambar Cloudinary, dan kunci rahsia Vercel.
set -euo pipefail; umask 077
LIVE="${MRK_DB:-https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app}"; NS="${MRK_NS:-}"
DIR="${MRK_DIR:-$HOME/sandaran-myriderku}"; SIMPAN=14; MOD="${1:-buat}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
gagal(){ echo "❌ $*"; exit 1; }
token(){ [ -n "${MRK_TOKEN:-}" ] && { echo "$MRK_TOKEN"; return; }; gcloud auth print-access-token 2>/dev/null || true; }
laluan(){ # minta kata laluan (dua kali semasa membuat)
  if [ -n "${MRK_KATA:-}" ]; then return; fi
  read -rsp "Kata laluan sandaran (sekurang-kurangnya 10 aksara): " MRK_KATA </dev/tty; echo
  [ "${#MRK_KATA}" -ge 10 ] || gagal "Kata laluan terlalu pendek."
  if [ "$1" = baru ]; then read -rsp "Taip sekali lagi: " K2 </dev/tty; echo; [ "$K2" = "$MRK_KATA" ] || gagal "Kata laluan tidak sama."; fi
}
# hos + token dihantar melalui fail konfigurasi curl supaya tidak kelihatan dalam senarai proses
ambil(){ printf 'header = "Authorization: Bearer %s"\n' "$1" >"$TMP/curl"; shift; curl -sS -m 900 -K "$TMP/curl" "$@"; }
ringkas(){ python3 -I - "$1" <<'PY'
import json, sys
try: d = json.load(open(sys.argv[1], encoding='utf8'))
except Exception as e: sys.exit('bukan JSON yang sah: ' + str(e))
if not isinstance(d, dict) or not d: sys.exit('database kosong atau tidak lengkap')
if set(d) == {'error'}: sys.exit('database menolak: ' + str(d['error'])[:120])
n = lambda k: sum(len(v) for v in d.get(k, {}).values() if isinstance(v, dict)) if k == 'vorders' else len(d.get(k) or {})
print('   Bahagian data :', len(d))
for k, l in [('orders', 'Pesanan'), ('vorders', 'Pesanan kedai'), ('customers', 'Pelanggan'), ('riders', 'Rider'), ('vendors', 'Vendor'), ('ledger', 'Rekod ledger')]: print('   %-14s: %d' % (l, n(k)))
PY
}
buka(){ [ -f "$1" ] || gagal "Fail tidak ditemui: $1"; export MRK_KATA; openssl enc -d -aes-256-cbc -pbkdf2 -iter 300000 -md sha256 -pass env:MRK_KATA -in "$1" 2>/dev/null | gzip -d >"$TMP/b.json" 2>/dev/null || gagal "Tidak dapat dibuka. Kata laluan salah atau fail rosak."; }

case "$MOD" in
buat)
  command -v openssl >/dev/null || gagal "openssl tiada."
  echo "== 1. Semak akses (baca sahaja)"; T=$(token); [ -n "$T" ] || gagal "Belum log masuk. Jalankan: gcloud auth login"
  K=$(ambil "$T" -o "$TMP/s.json" -w '%{http_code}' "$LIVE/.json?shallow=true${NS:+&ns=$NS}"); [ "$K" = 200 ] || gagal "Firebase menjawab $K. Pastikan akaun ini pemilik projek, kemudian cuba lagi."
  laluan baru
  echo "== 2. Muat turun database"; K=$(ambil "$T" -o "$TMP/d.json" -w '%{http_code}' "$LIVE/.json?format=export${NS:+&ns=$NS}"); [ "$K" = 200 ] || gagal "Muat turun gagal ($K)."
  python3 -I -c "import json,sys;a=set(json.load(open(sys.argv[1])) or {});b=set(json.load(open(sys.argv[2])) or {});sys.exit(0 if a and a<=b else 1)" "$TMP/s.json" "$TMP/d.json" || gagal "Muat turun tidak lengkap. Cuba lagi."
  ringkas "$TMP/d.json" || gagal "Sandaran tidak disimpan."
  echo "== 3. Kunci & sahkan"; mkdir -p "$DIR"; F="$DIR/myriderku-$(date +%Y%m%d-%H%M%S).json.gz.enc"; export MRK_KATA
  gzip -9 <"$TMP/d.json" | openssl enc -aes-256-cbc -pbkdf2 -iter 300000 -md sha256 -salt -pass env:MRK_KATA -out "$F.separa"
  buka "$F.separa"; cmp -s "$TMP/d.json" "$TMP/b.json" || { rm -f "$F.separa"; gagal "Semakan gagal: salinan tidak sama."; }
  mv "$F.separa" "$F"; (cd "$DIR" && sha256sum "$(basename "$F")" >"$(basename "$F").sha256")
  ls -1t "$DIR"/myriderku-*.json.gz.enc | tail -n +$((SIMPAN+1)) | while read -r L; do rm -f "$L" "$L.sha256"; done
  echo "✅ SIAP & DISAHKAN: $F ($(du -h "$F" | cut -f1))"
  echo "   Seterusnya: Cloud Shell ⋮ → Download → tampal laluan di atas, kemudian simpan di Google Drive peribadi."
  ;;
semak) laluan lama; buka "${2:-}"; ringkas "$TMP/b.json" || gagal "Sandaran rosak."; echo "✅ Sandaran boleh dibuka dan datanya lengkap dibaca." ;;
pulih)
  U="${3:-}"; U="${U%/}"; [ -n "$U" ] || gagal "Beri URL database UJIAN."
  case "$U" in *riderkb-fe7e1*) gagal "DITOLAK: itu database LIVE. Skrip ini tidak boleh menulis ke LIVE." ;; esac
  case "$U" in http://127.0.0.1:*|https://*.firebasedatabase.app|https://*.firebaseio.com) ;; *) gagal "URL database tidak dikenali." ;; esac
  laluan lama; buka "${2:-}"; ringkas "$TMP/b.json" || gagal "Sandaran rosak."
  T=$(token); S=$(ambil "$T" "$U/.json?shallow=true${NS:+&ns=$NS}"); [ "$S" = null ] || gagal "Database ujian itu tidak kosong (atau akses ditolak). Tiada apa-apa ditulis."
  K=$(ambil "$T" -X PUT --data-binary @"$TMP/b.json" -o /dev/null -w '%{http_code}' "$U/.json?print=silent${NS:+&ns=$NS}"); [ "$K" = 204 ] || [ "$K" = 200 ] || gagal "Pemulihan gagal ($K)."
  ambil "$T" -o "$TMP/p.json" "$U/.json?format=export${NS:+&ns=$NS}"
  python3 -I -c "import json,sys;sys.exit(0 if json.load(open(sys.argv[1]))==json.load(open(sys.argv[2])) else 1)" "$TMP/b.json" "$TMP/p.json" || gagal "Data selepas pulih tidak sama."
  echo "✅ Dipulihkan ke database ujian, dan datanya sama 100%." ;;
*) gagal "Guna: bash sandaran.sh [buat | semak FAIL | pulih FAIL URL_UJIAN]" ;;
esac
