#!/usr/bin/env bash
# MYRIDERKU — Deploy Firebase Hosting SAHAJA (frontend): commit terkini branch kerja (atau commit yang diberi sebagai argumen).
# TIDAK menyentuh: Realtime Database Rules, data, Functions, API Vercel, Billplz, wallet atau tetapan harga.
# Aliran selamat: rekod versi LIVE (titik rollback) → bina _site → PRATONTON + ujian → terbit terus jika lulus (--semak: tunggu YA) → uji LIVE → rollback automatik jika gagal.
# Cara jalan (Google Cloud Shell, log masuk dengan akaun pemilik projek):
#   curl -fsSLo golive.sh https://raw.githubusercontent.com/hishampuncakjaya-web/RIDERKB/claude/myriderku-customer-app-30q7uj/docs/deploy/golive-hosting.sh && bash golive.sh
set -Eeuo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
PROJECT="riderkb-fe7e1"
SITE="riderkb-fe7e1"
REPO="https://github.com/hishampuncakjaya-web/RIDERKB.git"
BRANCH="claude/myriderku-customer-app-30q7uj"
SEMAK=0; COMMIT=""
for a in "$@"; do case "$a" in --semak) SEMAK=1 ;; *) COMMIT="$a" ;; esac; done
DIR="$HOME/myriderku-v96"
say(){ printf '\n▶ %s\n' "$*"; }
stop(){ printf '\n✖ DIHENTIKAN: %s\n' "$*" >&2; exit 1; }

say "1/7 Semak akses Google Cloud & Firebase"
# Cloud Shell kadang-kadang "terlupa" akaun aktif walaupun masih log masuk → pilih semula jika hanya ada SATU akaun.
if [ -z "$(gcloud config get-value account 2>/dev/null)" ]; then
  AK="$(gcloud auth list --format='value(account)' 2>/dev/null || true)"
  if [ -n "$AK" ] && [ "$(printf '%s\n' "$AK" | wc -l)" = 1 ]; then gcloud config set account "$AK" >/dev/null 2>&1; else stop "Belum log masuk. Jalankan: gcloud auth login"; fi
fi
gcloud config set project "$PROJECT" >/dev/null
gcloud projects describe "$PROJECT" >/dev/null 2>&1 || stop "Akaun Google ini tiada akses kepada projek $PROJECT. Log masuk dengan akaun pemilik projek."
if command -v firebase >/dev/null 2>&1; then FB=(firebase); else FB=(npx -y firebase-tools@14); fi
"${FB[@]}" projects:list >/dev/null 2>&1 || { "${FB[@]}" login --no-localhost || stop "Log masuk Firebase gagal."; }
TOKEN="$(gcloud auth print-access-token --quiet)"; [ -n "$TOKEN" ] || stop "Token Google tidak diperoleh."

say "2/7 Ambil kod terkini"
if [ -d "$DIR/.git" ]; then git -C "$DIR" fetch -q origin "$BRANCH"; else git clone -q --branch "$BRANCH" "$REPO" "$DIR"; fi
[ -n "$COMMIT" ] || COMMIT="$(git -C "$DIR" rev-parse "origin/$BRANCH")"
git -C "$DIR" checkout -q --detach "$COMMIT" || stop "Commit $COMMIT tidak ditemui."
cd "$DIR"
SWVER="$(grep -o "myriderku-v96-[0-9]*" sw.js | head -1)"; [ -n "$SWVER" ] || stop "Versi sw.js tidak dibaca."
CHANNEL="semak"   # satu saluran pratonton sahaja (elak had bilangan saluran)
RBFILE="$HOME/myriderku-rollback-sebelum-${SWVER#myriderku-}.txt"
[ "$(git rev-parse HEAD)" = "$COMMIT" ] || stop "Commit yang diperiksa tidak sepadan."
grep -q '__v93' v81-callables.js || stop "Jambatan V93 tiada."
grep -q 'myriderku-backend.vercel.app' firebase-config.js || stop "firebase-config.js tidak menunjuk ke API Vercel."
echo "Commit: $(git rev-parse --short HEAD) · versi app: $SWVER"

say "3/7 Rekod versi Hosting LIVE semasa (titik rollback)"
PREV="$(curl -fsS -H "Authorization: Bearer $TOKEN" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live" | python3 -c 'import sys,json; print(json.load(sys.stdin)["release"]["version"]["name"])')" || stop "Tidak dapat membaca versi LIVE. Tiada perubahan dibuat."
echo "Versi LIVE sebelum deploy: $PREV"
echo "$PREV" > "$RBFILE"

say "4/7 Bina _site (kekalkan fail & konfigurasi Hosting LIVE yang tiada dalam repo)"
node .github/deploy/build-hosting.mjs

say "5/7 Deploy PRATONTON (LIVE belum berubah) & ujian automatik"
pratonton(){ "${FB[@]}" hosting:channel:deploy "$CHANNEL" --expires 2d --project "$PROJECT" --config firebase.hosting.deploy.json --json; }
# Had saluran pratonton penuh: padam saluran SEMENTARA buatan skrip ini sahaja (nama bermula "semak-"). Saluran live tidak disentuh.
bersih(){
  local api="https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels" id n=0
  for id in $(curl -fsS -H "Authorization: Bearer $TOKEN" "$api?pageSize=100" | python3 -c 'import sys,json,re; [print(c["name"].split("/")[-1]) for c in json.load(sys.stdin).get("channels",[]) if re.fullmatch(r"semak-[A-Za-z0-9._-]+", c["name"].split("/")[-1])]'); do
    curl -fsS -o /dev/null -X DELETE -H "Authorization: Bearer $TOKEN" "$api/$id" && n=$((n+1)) || echo "  (tak dapat padam $id)"
  done
  echo "Saluran pratonton lama dipadam: $n"
}
PJSON="$(pratonton)" || { if printf '%s' "$PJSON" | grep -q 'channel quota'; then echo "Had saluran pratonton penuh — membersihkan yang lama…"; bersih || echo "  (senarai saluran tidak dapat dibaca)"; fi; false; } || { echo "Cubaan pertama gagal, cuba sekali lagi dalam 20 saat…"; sleep 20; PJSON="$(pratonton)"; } || { printf '%s\n' "$PJSON" | tail -c 1500 >&2; stop "Pratonton gagal (sebab di atas). LIVE TIDAK diubah. Hantar screenshot bahagian ini."; }
PURL="$(printf '%s' "$PJSON" | python3 -c 'import sys,json; d=json.load(sys.stdin)["result"]; print(next(iter(d.values()))["url"])')" || stop "URL pratonton tidak diperoleh. LIVE tidak berubah."
node .github/deploy/smoke.mjs "$PURL" || stop "Ujian pratonton gagal. LIVE TIDAK diubah."
echo
echo "════════════════════════════════════════════════════════"
echo " PRATONTON SIAP (LIVE belum berubah):"
echo "   $PURL/index.html"
echo "   $PURL/customer.html   $PURL/vendor.html"
echo "   $PURL/rider.html      $PURL/admin-pro.html"
echo " Buka di telefon dan semak: laci, skrin log masuk, footer."
echo "════════════════════════════════════════════════════════"
if [ "$SEMAK" = "1" ]; then
  read -r -p "Taip YA untuk terbitkan ke LIVE (lain-lain = batal): " OK </dev/tty || OK=""
  OK="$(printf '%s' "$OK" | tr '[:lower:]' '[:upper:]' | tr -d '[:space:]')"
  [ "$OK" = "YA" ] || stop "Dibatalkan oleh Tuan. LIVE tidak diubah. Pratonton tamat sendiri dalam 2 hari."
else
  echo "Ujian pratonton LULUS — terus terbitkan ke LIVE (guna 'bash golive.sh --semak' jika mahu semak dahulu)."
fi

say "6/7 Terbitkan Firebase Hosting SAHAJA"
"${FB[@]}" deploy --only hosting --project "$PROJECT" --config firebase.hosting.deploy.json --message "MYRIDERKU $SWVER ($COMMIT)" --non-interactive || stop "Deploy Hosting gagal. LIVE kekal versi lama. Rules, Functions, API dan Billplz tidak disentuh."

say "7/7 Uji LIVE"
swok(){ # CDN mungkin masih menyerahkan sw.js lama beberapa saat selepas terbit: cuba semula dengan pautan anti-cache
  local i body
  for i in 1 2 3 4 5 6 7 8; do
    body="$(curl -sS -H 'Cache-Control: no-cache' "https://$SITE.web.app/sw.js?semak=$(date +%s)$i" 2>&1 || true)"
    if printf '%s' "$body" | grep -q "$SWVER"; then echo "sw.js LIVE: $SWVER ✔ (cubaan $i)"; return 0; fi
    echo "sw.js belum $SWVER (cubaan $i/8): $(printf '%s' "$body" | head -c 80 | tr '\n' ' ')"; sleep 15
  done
  return 1
}
if node .github/deploy/smoke.mjs "https://$SITE.web.app" && swok; then
  echo
  echo "✅ BERJAYA: Firebase Hosting LIVE kini $SWVER (commit $(git rev-parse --short HEAD))."
  echo "Rules: TIDAK DIUBAH | Functions: TIDAK DIUBAH | API Vercel: TIDAK DIUBAH | Billplz: TIDAK DIUBAH"
  echo "Jika perlu undur: versi sebelum disimpan dalam $RBFILE"
  # 🔎 IndexNow (percuma): maklumkan Bing dan enjin carian lain bahawa halaman awam sudah dikemas kini. Kegagalan tidak menjejaskan deploy.
  python3 - "7208fb28c8497a27a30712d8cef8bb01" <<'PY' || echo "IndexNow: tidak dapat dimaklumkan kali ini (deploy tetap berjaya)."
import sys, re, json, urllib.request
k = sys.argv[1]; u = re.findall(r'<loc>([^<]+)</loc>', open('sitemap.xml', encoding='utf8').read())
b = json.dumps({'host': 'myriderku.com', 'key': k, 'keyLocation': 'https://myriderku.com/' + k + '.txt', 'urlList': u}).encode()
r = urllib.request.urlopen(urllib.request.Request('https://api.indexnow.org/indexnow', b, {'Content-Type': 'application/json; charset=utf-8'}), timeout=20)
print('IndexNow: %d halaman dimaklumkan (HTTP %d).' % (len(u), r.status))
PY
else
  echo "Ujian LIVE gagal — undur Hosting ke versi sebelum: $PREV" >&2
  curl -fsS -X POST -H "Authorization: Bearer $(gcloud auth print-access-token --quiet)" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV" >/dev/null || stop "Rollback automatik gagal. Versi sebelum: $PREV (Firebase Console → Hosting → Release history → Rollback)."
  stop "Ujian LIVE gagal; Hosting sudah diundurkan ke versi sebelum."
fi
