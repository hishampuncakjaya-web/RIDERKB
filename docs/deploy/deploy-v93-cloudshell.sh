#!/usr/bin/env bash
# MYRIDERKU V93 — deploy terkawal dari Google Cloud Shell.
# Jalankan:  curl -fsSLo d.sh https://raw.githubusercontent.com/hishampuncakjaya-web/RIDERKB/claude/myriderku-customer-app-30q7uj/docs/deploy/deploy-v93-cloudshell.sh && bash d.sh
#
# Apa yang dibuat (mengikut urutan):
#  0. Semak akses projek riderkb-fe7e1.
#  1. SANDARAN: eksport RTDB penuh (~/myriderku-sandaran), senarai Functions, versi Hosting LIVE semasa.
#  2. Functions V93 (Cloud Functions Gen2 — berjalan 24 jam di Google, TIDAK bergantung pada Cloud Shell).
#     Kunci Billplz yang belum wujud dicipta sebagai placeholder "BELUM_DITETAPKAN" → bayaran online kekal TIDAK aktif.
#  3. Hosting: bina _site (fail LIVE yang tiada di repo DIKEKALKAN, konfigurasi Hosting LIVE disalin),
#     deploy ke saluran pratonton → ujian asap → baru ke LIVE → ujian asap LIVE → rollback automatik jika gagal.
#  TIDAK disentuh: Firebase Rules, data RTDB, Auth, kunci WhatsApp.
set -uo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1   # gcloud tidak boleh bertanya soalan tersembunyi (y/N)
PROJECT=riderkb-fe7e1; SITE=riderkb-fe7e1; BRANCH=claude/myriderku-customer-app-30q7uj
DIR=~/myriderku-v93; BK=~/myriderku-sandaran/$(date +%Y%m%d-%H%M%S); REPORT=$DIR/LAPORAN_DEPLOY.md
G='\033[1;32m'; R='\033[1;31m'; Y='\033[1;33m'; N='\033[0m'
say(){ echo -e "${Y}▶ $*${N}"; }; okm(){ echo -e "${G}✔ $*${N}"; }; bad(){ echo -e "${R}✖ $*${N}"; }
RES_FN="TIDAK DIJALANKAN"; RES_HOST="TIDAK DIJALANKAN"; RES_BK="TIDAK DIJALANKAN"

say "0. Semak akses projek $PROJECT"
gcloud config set project $PROJECT >/dev/null 2>&1
if ! gcloud projects describe $PROJECT >/dev/null 2>&1; then bad "Akaun $(gcloud config get-value account 2>/dev/null) tiada akses ke $PROJECT. Tukar akaun: gcloud auth login"; exit 1; fi
okm "Akses projek OK ($(gcloud config get-value account 2>/dev/null))"
BILL=$(timeout 60 gcloud billing projects describe $PROJECT --quiet --format="value(billingEnabled)" </dev/null 2>/dev/null)
if [ "$BILL" = "False" ]; then
  bad "BILLING projek $PROJECT TIDAK AKTIF (billingEnabled=${BILL:-tidak diketahui})."
  echo "  Cloud Functions memerlukan pelan Blaze dengan billing aktif. Tiada apa-apa diubah."
  echo "  Aktifkan di: https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT"
  echo "  atau Firebase Console → Usage and billing → Details & settings → Plan Blaze. Kemudian jalankan skrip ini semula."
  exit 1
fi
if [ "$BILL" = "True" ]; then okm "Billing aktif"; else bad "Status billing tidak dapat dibaca — diteruskan; jika Functions gagal, Hosting LIVE tidak akan disentuh"; fi
if command -v firebase >/dev/null 2>&1; then FB=firebase; else FB="npx -y firebase-tools@14"; fi
if ! $FB projects:list >/dev/null 2>&1; then say "Firebase CLI perlu log masuk sekali:"; $FB login --no-localhost || { bad "Log masuk Firebase gagal"; exit 1; }; fi
okm "Firebase CLI OK"

say "Ambil kod V93 (cawangan $BRANCH)"
if [ -d $DIR/.git ]; then git -C $DIR fetch -q origin $BRANCH && git -C $DIR checkout -q -B $BRANCH FETCH_HEAD; else git clone -q --branch $BRANCH https://github.com/hishampuncakjaya-web/RIDERKB.git $DIR; fi
cd $DIR || exit 1; COMMIT=$(git rev-parse --short HEAD); okm "Commit $COMMIT"
echo "# Laporan deploy MYRIDERKU V93 — $(date)" > $REPORT; echo "Commit: \`$COMMIT\` (cawangan $BRANCH)" >> $REPORT; echo >> $REPORT

say "1. SANDARAN → $BK"
mkdir -p $BK
if $FB database:get / --project $PROJECT -o $BK/rtdb.json >/dev/null 2>&1 && [ -s $BK/rtdb.json ]; then RES_BK="OK ($(du -h $BK/rtdb.json | cut -f1) RTDB)"; okm "RTDB dieksport"; else RES_BK="RTDB GAGAL dieksport"; bad "$RES_BK"; fi
say "  senarai fungsi & versi Hosting semasa (maks 90 s)"
timeout 90 gcloud functions list --regions asia-southeast1 --quiet --format="table(name,state,updateTime)" </dev/null > $BK/functions-sebelum.txt 2>/dev/null
timeout 90 gcloud run services list --region asia-southeast1 --quiet --format="value(metadata.name,status.latestReadyRevisionName)" </dev/null > $BK/revisi-sebelum.txt 2>/dev/null
TOKEN=$(timeout 60 gcloud auth print-access-token --quiet </dev/null)
PREV=$(curl -s -m 60 -H "Authorization: Bearer $TOKEN" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live" | python3 -c "import sys,json;print(json.load(sys.stdin)['release']['version']['name'])" 2>/dev/null)
echo "$PREV" > $BK/hosting-versi-sebelum.txt
[ -n "$PREV" ] && okm "Versi Hosting LIVE semasa: $PREV" || bad "Versi Hosting LIVE tidak dapat dibaca"
echo "## 1. Sandaran" >> $REPORT; echo "- Lokasi: \`$BK\` — $RES_BK; versi Hosting sebelum: \`$PREV\`" >> $REPORT

say "2. Functions V93"
export CLOUDSDK_CORE_DISABLE_PROMPTS=1   # tiada soalan tersembunyi (y/N) daripada gcloud
say "  2a. Pastikan API Secret Manager, FCM (push) & Eventarc (pencetus) aktif"
timeout 240 gcloud services enable secretmanager.googleapis.com fcm.googleapis.com eventarc.googleapis.com pubsub.googleapis.com cloudscheduler.googleapis.com --project $PROJECT --quiet </dev/null 2>&1 | tail -2
say "  2b. Placeholder kunci (Billplz, AI & Cloudinary — kekal TIDAK aktif sehingga kunci sebenar ditetapkan)"
for s in BILLPLZ_API_KEY BILLPLZ_XSIGN_KEY AI_API_KEY CLOUDINARY_API_SECRET; do
  if timeout 60 gcloud secrets describe $s --project $PROJECT --quiet </dev/null >/dev/null 2>&1; then echo "  $s sudah wujud"
  else printf 'BELUM_DITETAPKAN' | timeout 60 gcloud secrets create $s --project $PROJECT --data-file=- --replication-policy=automatic --quiet >/dev/null 2>&1 && echo "  placeholder $s dicipta" || bad "  $s tidak dapat dicipta"; fi
done
say "  2c. Pasang pakej functions (1–3 minit)"
(cd functions && npm ci --no-audit --no-fund --loglevel=error </dev/null 2>&1 | tail -3) || bad "npm ci functions gagal"
say "  2d. Deploy fungsi (10–15 minit) — kemajuan dipaparkan di bawah"
ALL=$(node -e "import('./.github/deploy/common.mjs').then(m=>console.log(m.FUNCTIONS.concat(m.TRIGGERS).map(f=>'functions:'+f).join(',')))")
fdeploy(){ $FB deploy --project $PROJECT --only "$1" --non-interactive --force </dev/null 2>&1 | tee -a $BK/deploy-functions.log | grep --line-buffered -E "Successful|Deploy complete|Error|error:|Failed|failed" | cut -c1-110; return ${PIPESTATUS[0]}; }
# Pencetus RTDB Gen2 kali pertama kadang-kadang gagal (kebenaran Eventarc belum tersebar) — cuba semula SEKALI selepas 90 s
if fdeploy "$ALL" || { bad "Percubaan pertama gagal — cuba semula dalam 90 s (biasa untuk pencetus kali pertama)"; sleep 90; fdeploy "$ALL"; }; then RES_FN="OK ($(echo "$ALL" | tr "," "\n" | wc -l) fungsi)"; okm "Functions dideploy"
else
  bad "Deploy penuh gagal — cuba semula tanpa fungsi OTP WhatsApp, pembayaran & AI (diasingkan)"
  PART=$(node -e "import('./.github/deploy/common.mjs').then(m=>console.log(m.FUNCTIONS.filter(f=>!['startWhatsAppOtp','verifyWhatsAppOtp','paymentCreate','billplzWebhook','adminReconcilePayments','aiStatus','aiAsk','adminAiConfig','adminFeatureFlags'].includes(f)).map(f=>'functions:'+f).join(',')))")
  if $FB deploy --project $PROJECT --only "$PART" --non-interactive --force </dev/null 2>&1 | tee -a $BK/deploy-functions.log | grep --line-buffered -E "Successful|Deploy complete|Error|error:|Failed|failed" | cut -c1-110; [ ${PIPESTATUS[0]} -eq 0 ]; then RES_FN="SEPARA (OTP, pembayaran & AI diasingkan — lihat deploy-functions.log)"; else RES_FN="GAGAL (lihat $BK/deploy-functions.log)"; fi
fi
echo "## 2. Functions" >> $REPORT; echo "- $RES_FN" >> $REPORT

say "3. Hosting — bina, pratonton, ujian"
if [ "${RES_FN#OK}" = "$RES_FN" ]; then
  RES_HOST="TIDAK DIJALANKAN — Functions tidak dideploy sepenuhnya, jadi Hosting LIVE DIKEKALKAN (frontend baharu memerlukan backend baharu)"
  bad "$RES_HOST"
elif node .github/deploy/build-hosting.mjs >> $REPORT; then
  CH=$($FB hosting:channel:deploy v93-semak --expires 7d --project $PROJECT --config firebase.hosting.deploy.json --json 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin)['result'];print(list(d.values())[0]['url'])" 2>/dev/null)
  if [ -n "$CH" ] && node .github/deploy/smoke.mjs "$CH" >> $REPORT; then
    okm "Pratonton lulus: $CH"
    if $FB deploy --only hosting --project $PROJECT --config firebase.hosting.deploy.json --message "V93 $COMMIT" --non-interactive 2>&1 | tail -3; [ ${PIPESTATUS[0]} -eq 0 ]; then
      sleep 5
      if node .github/deploy/smoke.mjs "https://$SITE.web.app" >> $REPORT; then RES_HOST="OK — LIVE dikemas kini"; okm "$RES_HOST"
      else
        bad "Ujian LIVE gagal — ROLLBACK Hosting ke $PREV"
        curl -s -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV" >/dev/null && RES_HOST="ROLLBACK dibuat (ujian LIVE gagal — lihat laporan)"
      fi
    else RES_HOST="GAGAL deploy LIVE (LIVE tidak berubah)"; fi
  else RES_HOST="DIHENTIKAN — pratonton gagal ujian (LIVE tidak berubah). Pratonton: $CH"; fi
else RES_HOST="DIHENTIKAN — binaan gagal (LIVE tidak berubah)"; fi
echo "## 3. Hosting" >> $REPORT; echo "- $RES_HOST" >> $REPORT
echo "## 4. Semakan fungsi LIVE (maklumat)" >> $REPORT; node -e "import('./.github/deploy/common.mjs').then(async m=>{let y=0,t=[];for(const f of m.FUNCTIONS){const x=await m.probeFunction(f);if(x.exists)y++;else t.push(f)}console.log('- Fungsi wujud: '+y+'/'+m.FUNCTIONS.length+(t.length?' — tiada: '+t.join(', '):''))})" | tee -a $REPORT

echo; echo "================ RINGKASAN (screenshot bahagian ini) ================"
echo "Commit       : $COMMIT"
echo "Sandaran     : $RES_BK  →  $BK"
echo "Functions    : $RES_FN"
echo "Hosting      : $RES_HOST"
echo "URL LIVE     : https://$SITE.web.app/"
grep -E "^\*\*(LULUS|GAGAL)|^- .*(rosak|tiada|bukan)" $REPORT | head -12
echo "Laporan penuh: $REPORT"
echo "Rollback Hosting manual: curl -X POST -H \"Authorization: Bearer \$(gcloud auth print-access-token)\" \"https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV\""
echo "====================================================================="
