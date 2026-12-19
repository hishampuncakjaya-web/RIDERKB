#!/usr/bin/env bash
# MYRIDERKU — GO-LIVE frontend baharu + Rules V93 + API Vercel (https://myriderku-backend.vercel.app)
# Diluluskan Pengasas (D12). Jalankan dalam Google Cloud Shell (shell.cloud.google.com) dengan akaun Google pemilik projek:
#   curl -fsSLo g.sh https://raw.githubusercontent.com/hishampuncakjaya-web/RIDERKB/claude/myriderku-customer-app-30q7uj/docs/deploy/golive-vercel-cloudshell.sh && bash g.sh
#
# Urutan (berhenti SEBELUM mengubah apa-apa jika semakan awal gagal):
#  1. Semak API Vercel: sihat, pangkalan data OK, CORS membenarkan setiap domain Hosting.
#  2. SANDARAN: eksport RTDB penuh, Rules LIVE semasa, versi Hosting LIVE semasa.
#  3. Bina Hosting (fail LIVE yang tiada di repo DIKEKALKAN) → saluran pratonton → ujian asap.
#  4. Rules V93 → Hosting LIVE → ujian asap LIVE (halaman, aset, API, CORS, Rules).
#     Jika ujian LIVE gagal: ROLLBACK automatik Rules + Hosting ke keadaan asal.
#  5. Hidupkan suis "Bayaran Online" (Billplz) — arahan Pengasas.
#  TIDAK disentuh: data pengguna, baki wallet, rekod kewangan, Auth, Cloud Functions.
set -uo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
PROJECT=riderkb-fe7e1; SITE=riderkb-fe7e1; BRANCH=claude/myriderku-customer-app-30q7uj
API=https://myriderku-backend.vercel.app
DB=https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app
DIR=~/myriderku-golive; BK=~/myriderku-sandaran/golive-$(date +%Y%m%d-%H%M%S); REPORT=$DIR/LAPORAN_GOLIVE.md
G='\033[1;32m'; R='\033[1;31m'; Y='\033[1;33m'; N='\033[0m'
say(){ echo -e "${Y}▶ $*${N}"; }; okm(){ echo -e "${G}✔ $*${N}"; }; bad(){ echo -e "${R}✖ $*${N}"; }
stop(){ bad "$*"; echo; bad "DIHENTIKAN — tiada perubahan pada LIVE."; exit 1; }
RES_BK="-"; RES_RULES="TIDAK DIUBAH"; RES_HOST="TIDAK DIUBAH"; RES_PAY="TIDAK DIUBAH"

say "0. Akses projek & alat"
gcloud config set project $PROJECT >/dev/null 2>&1
gcloud projects describe $PROJECT >/dev/null 2>&1 || stop "Akaun $(gcloud config get-value account 2>/dev/null) tiada akses ke $PROJECT. Tukar akaun: gcloud auth login"
okm "Akses projek OK ($(gcloud config get-value account 2>/dev/null))"
if command -v firebase >/dev/null 2>&1; then FB=firebase; else FB="npx -y firebase-tools@14"; fi
if ! $FB projects:list >/dev/null 2>&1; then say "Firebase CLI perlu log masuk sekali:"; $FB login --no-localhost || stop "Log masuk Firebase gagal"; fi
okm "Firebase CLI OK"
TOKEN=$(gcloud auth print-access-token --quiet </dev/null)
H="Authorization: Bearer $TOKEN"
Q="x-goog-user-project: $PROJECT"

say "Ambil kod (cawangan $BRANCH)"
if [ -d $DIR/.git ]; then git -C $DIR fetch -q origin $BRANCH && git -C $DIR checkout -q -B $BRANCH FETCH_HEAD; else git clone -q --branch $BRANCH https://github.com/hishampuncakjaya-web/RIDERKB.git $DIR; fi
cd $DIR || stop "Folder kod tiada"; COMMIT=$(git rev-parse --short HEAD); okm "Commit $COMMIT"
grep -q "apiUrl: \"$API\"" firebase-config.js || stop "firebase-config.js tidak menghala ke $API"
echo "# Laporan go-live MYRIDERKU — $(date)" > $REPORT; echo "Commit \`$COMMIT\` · API $API" >> $REPORT; echo >> $REPORT

say "1. Semak API Vercel"
HJ=$(curl -s -m 30 $API/api/health)
echo "$HJ" | python3 -c "
import sys,json; j=json.load(sys.stdin); b=j.get('billplz') or {}
print('  configured=%s database=%s callables=%s billplz=%s' % (j.get('configured'), (j.get('database') or {}).get('ok'), j.get('callables'), b))
ok = j.get('configured') and (j.get('database') or {}).get('ok') and (j.get('callables') or 0) >= 70
sys.exit(0 if ok else 1)" || stop "API tidak sihat: $HJ"
okm "API sihat"
DOMS="$SITE.web.app $SITE.firebaseapp.com $(curl -s -m 30 -H "$H" -H "$Q" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/domains" | python3 -c "import sys,json;print(' '.join(d['domainName'] for d in json.load(sys.stdin).get('domains',[])))" 2>/dev/null)"
for d in $DOMS; do
  A=$(curl -s -m 20 -o /dev/null -D - -X OPTIONS -H "Origin: https://$d" -H "Access-Control-Request-Method: POST" "$API/api/call?fn=featureFlags" | tr -d '\r' | awk -F': ' 'tolower($1)=="access-control-allow-origin"{print $2}')
  [ "$A" = "https://$d" ] && okm "CORS https://$d" || stop "API tidak membenarkan https://$d — di Vercel, tambah dalam ALLOW_ORIGINS (dipisah koma), Redeploy, kemudian jalankan skrip ini semula."
done

say "2. SANDARAN → $BK"
mkdir -p $BK
RC=$(curl -s -m 60 -H "$H" -o $BK/rules-sebelum.json -w '%{http_code}' "$DB/.settings/rules.json")
if [ "$RC" != "200" ]; then   # token gcloud ditolak RTDB → guna token Firebase CLI
  RT=$(python3 -c "import json,os;print(json.load(open(os.path.expanduser('~/.config/configstore/firebase-tools.json')))['tokens']['access_token'])" 2>/dev/null)
  H="Authorization: Bearer $RT"; RC=$(curl -s -m 60 -H "$H" -o $BK/rules-sebelum.json -w '%{http_code}' "$DB/.settings/rules.json")
fi
[ "$RC" = "200" ] || rm -f $BK/rules-sebelum.json
[ -s $BK/rules-sebelum.json ] || stop "Rules LIVE semasa tidak dapat disandarkan — tanpa sandaran, Rules tidak akan diubah."
okm "Rules LIVE disandarkan ($(wc -c < $BK/rules-sebelum.json) bait)"
$FB database:get / --project $PROJECT -o $BK/rtdb.json >/dev/null 2>&1 && [ -s $BK/rtdb.json ] || stop "Eksport RTDB gagal — tiada perubahan dibuat."
RES_BK="OK ($(du -h $BK/rtdb.json | cut -f1) RTDB + Rules)"; okm "RTDB dieksport"
LIVEJ=$(curl -s -m 60 -H "Authorization: Bearer $TOKEN" -H "$Q" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live")
PREV=$(echo "$LIVEJ" | python3 -c "import sys,json;print(json.load(sys.stdin)['release']['version']['name'])" 2>/dev/null)
if [ -z "$PREV" ]; then
  echo "  (API Hosting terus: $(echo "$LIVEJ" | tr -d '\n' | head -c 300)) — cuba melalui Firebase CLI"
  PREV=$($FB hosting:channel:list --site $SITE --project $PROJECT --json 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin)['result'];c=d.get('channels',d) if isinstance(d,dict) else d;print([x for x in c if x['name'].endswith('/channels/live')][0]['release']['version']['name'])" 2>/dev/null)
fi
[ -n "$PREV" ] || stop "Versi Hosting LIVE tidak dapat dibaca."
echo "$PREV" > $BK/hosting-versi-sebelum.txt; okm "Versi Hosting LIVE semasa: $PREV"
echo "## Sandaran" >> $REPORT; echo "- \`$BK\` — $RES_BK; Hosting sebelum: \`$PREV\`" >> $REPORT

say "3. Bina Hosting & pratonton"
node .github/deploy/build-hosting.mjs >> $REPORT || stop "Binaan Hosting gagal."
CH=$($FB hosting:channel:deploy golive-semak --expires 7d --project $PROJECT --config firebase.hosting.deploy.json --json 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin)['result'];print(list(d.values())[0]['url'])" 2>/dev/null)
[ -n "$CH" ] || stop "Deploy pratonton gagal."
node .github/deploy/smoke.mjs "$CH" >> $REPORT || stop "Pratonton gagal ujian asap — lihat $REPORT. Pratonton: $CH"
okm "Pratonton lulus: $CH"

rollback(){
  bad "ROLLBACK: $*"
  curl -s -m 60 -X PUT -H "$H" --data-binary @$BK/rules-sebelum.json "$DB/.settings/rules.json" >/dev/null && RES_RULES="DIPULIHKAN ke Rules asal" || RES_RULES="ROLLBACK GAGAL — pulihkan manual dari $BK/rules-sebelum.json"
  curl -s -m 60 -X POST -H "Authorization: Bearer $(gcloud auth print-access-token --quiet </dev/null)" -H "$Q" -f "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV" >/dev/null || $FB hosting:clone "$SITE:@${PREV##*/}" "$SITE:live" --project $PROJECT >/dev/null 2>&1; [ $? = 0 ] && RES_HOST="DIPULIHKAN ke $PREV" || RES_HOST="ROLLBACK GAGAL — pulihkan manual versi $PREV"
}

say "4a. Rules V93"
RC=$(curl -s -m 60 -o $BK/rules-put.txt -w '%{http_code}' -X PUT -H "$H" --data-binary @rules-candidates/database.rules.V93_CANDIDATE.json "$DB/.settings/rules.json")
[ "$RC" = "200" ] || stop "Rules V93 ditolak pelayan (HTTP $RC: $(head -c 300 $BK/rules-put.txt)). Rules asal kekal."
RES_RULES="OK — Rules V93 aktif"; okm "$RES_RULES"

say "4b. Hosting LIVE"
if $FB deploy --only hosting --project $PROJECT --config firebase.hosting.deploy.json --message "Go-live $COMMIT (API Vercel + Rules V93)" --non-interactive 2>&1 | tail -3; [ ${PIPESTATUS[0]} -eq 0 ]; then
  RES_HOST="OK — LIVE dikemas kini"; sleep 8
  if node .github/deploy/smoke.mjs "https://$SITE.web.app" --api $API --rules $DB >> $REPORT; then okm "Ujian LIVE lulus"
  else rollback "ujian LIVE gagal (lihat $REPORT)"; fi
else rollback "deploy Hosting gagal"; fi

if [ "${RES_HOST#OK}" != "$RES_HOST" ]; then
  say "5. Hidupkan Bayaran Online (Billplz)"
  curl -sf -m 30 -X PUT -H "$H" -d "{\"on\":true,\"by\":\"golive-skrip\",\"at\":{\".sv\":\"timestamp\"}}" "$DB/settings/features/bayaranOnline.json" >/dev/null && RES_PAY="AKTIF" || RES_PAY="GAGAL — hidupkan di Admin → Kunci Ciri (taip AKTIF)"
  HB=$(curl -s -m 30 $API/api/health | python3 -c "import sys,json;print(json.load(sys.stdin).get('billplz'))" 2>/dev/null); echo "  billplz: $HB"
fi
echo "## Keputusan" >> $REPORT; printf -- "- Rules: %s\n- Hosting: %s\n- Bayaran Online: %s\n" "$RES_RULES" "$RES_HOST" "$RES_PAY" >> $REPORT

echo; echo "================ RINGKASAN (screenshot bahagian ini) ================"
echo "Commit         : $COMMIT"
echo "Sandaran       : $RES_BK  →  $BK"
echo "Rules V93      : $RES_RULES"
echo "Hosting        : $RES_HOST"
echo "Bayaran Online : $RES_PAY"
echo "URL LIVE       : https://$SITE.web.app/"
grep -E "^\*\*(LULUS|GAGAL)|^- (API|CORS|Rules)" $REPORT | tail -8
echo "Laporan penuh  : $REPORT"
echo "Rollback manual Rules  : curl -X PUT -H \"Authorization: Bearer \$(gcloud auth print-access-token)\" --data-binary @$BK/rules-sebelum.json \"$DB/.settings/rules.json\""
echo "Rollback manual Hosting: curl -X POST -H \"Authorization: Bearer \$(gcloud auth print-access-token)\" -H \"x-goog-user-project: $PROJECT\" \"https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV\""
echo "====================================================================="
