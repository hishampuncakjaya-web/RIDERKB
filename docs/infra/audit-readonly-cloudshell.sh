#!/usr/bin/env bash
# MYRIDERKU — inventori infrastruktur BACA SAHAJA untuk Google Cloud Shell.
# Tiada arahan create/update/delete/deploy. Tiada nilai rahsia dicetak (nama sahaja).
# Jalankan:  bash audit-readonly-cloudshell.sh 2>&1 | tee ~/myriderku-audit-$(date +%F).txt
# Kemudian hantar fail .txt itu kepada pasukan audit (semak dahulu; ia tidak sepatutnya mengandungi kunci).
set -u
P=${1:-riderkb-fe7e1}
DB="https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app"
SITE="https://riderkb-fe7e1.web.app"
h(){ printf '\n===== %s =====\n' "$*"; }
run(){ echo "\$ $*"; "$@" 2>&1 | sed -E 's/(AIza[0-9A-Za-z_-]{20,}|sk_(live|test)_[0-9A-Za-z]+|-----BEGIN[^-]+-----)/[DISEMBUNYIKAN]/g' | head -200; }
TOKEN=$(gcloud auth print-access-token 2>/dev/null)
api(){ echo "\$ GET $1"; curl -s -m 30 -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $P" "$1" | head -c 6000; echo; }

h "1. Akaun & projek"
run gcloud config list --format='value(core.account,core.project)'
run gcloud projects list --format='table(projectId,projectNumber,name,lifecycleState)'
run gcloud billing projects describe "$P" --format='value(billingEnabled,billingAccountName)'

h "2. Cloud Functions (Gen1 + Gen2) — nama, gen, wilayah, runtime, kemas kini"
run gcloud functions list --project "$P" --format='table(name.basename(),environment,state,updateTime,buildConfig.runtime,runtime)'
h "3. Cloud Run (termasuk fungsi Gen2)"
run gcloud run services list --project "$P" --format='table(metadata.name,region,status.url,metadata.annotations.serving.knative.dev/lastModifier,status.conditions[0].lastTransitionTime)'
h "4. Cloud Scheduler"
for L in asia-southeast1 us-central1; do run gcloud scheduler jobs list --project "$P" --location "$L" --format='table(name.basename(),schedule,state,httpTarget.uri)'; done
h "5. Cloud Build (10 terkini) & Artifact Registry"
run gcloud builds list --project "$P" --limit 10 --format='table(id.slice(0:8),createTime,status,substitutions._FUNCTION_NAME)'
run gcloud artifacts repositories list --project "$P" --format='table(name.basename(),format,location,sizeBytes)'
h "6. Secret Manager — NAMA sahaja"
run gcloud secrets list --project "$P" --format='value(name)'
h "7. API yang diaktifkan"
run gcloud services list --enabled --project "$P" --format='value(config.name)'

h "8. Firebase: projek, apps, hosting sites & channels, database"
run npx -y firebase-tools@latest projects:list
run npx -y firebase-tools@latest apps:list --project "$P"
run npx -y firebase-tools@latest hosting:sites:list --project "$P"
run npx -y firebase-tools@latest hosting:channel:list --project "$P"
run npx -y firebase-tools@latest database:instances:list --project "$P"
h "9. Hosting: 5 release terkini (versi, masa, siapa)"
api "https://firebasehosting.googleapis.com/v1beta1/sites/riderkb-fe7e1/channels/live/releases?pageSize=5"
h "10. Auth: penyedia log masuk & domain dibenarkan"
api "https://identitytoolkit.googleapis.com/admin/v2/projects/$P/config"
api "https://identitytoolkit.googleapis.com/admin/v2/projects/$P/defaultSupportedIdpConfigs"
h "11. App Check & Storage"
api "https://firebaseappcheck.googleapis.com/v1/projects/$P/services"
run gcloud storage buckets list --project "$P" --format='table(name,location,storageClass)'
h "12. Firestore (backend myriderku-api menggunakan Firestore)"
run gcloud firestore databases list --project "$P"

h "13. Rules RTDB yang AKTIF (baca sahaja) — simpan salinan, jangan ubah"
echo "\$ GET $DB/.settings/rules.json"; curl -s -m 30 -H "Authorization: Bearer $TOKEN" "$DB/.settings/rules.json" > ~/rules-aktif-$(date +%F).json; sha256sum ~/rules-aktif-$(date +%F).json; head -c 1500 ~/rules-aktif-$(date +%F).json; echo
h "14. Ujian akses TANPA log masuk (S1) — 200 bermakna data terdedah kepada umum"
for n in "" orders riders customers vshops publicConfig riderWallets privatePhoneOtp; do printf '%-18s ' "/$n"; curl -s -o /dev/null -m 15 -w '%{http_code}\n' "$DB/$n.json?shallow=true&limitToFirst=1"; done

h "15. Fungsi yang dipanggil oleh halaman LIVE — wujud atau tidak (GET tanpa data: 400/405 = wujud, 404 = tiada; tiada kesan sampingan)"
for f in createCustomerOrder acceptOrder createMarketplaceOrder cancelMarketplaceOrder customerCancelOrder riderSaveProof riderPublishLocation listCustomerOrders getCustomerSession startWhatsAppOtp; do printf '%-24s ' "$f"; curl -s -o /dev/null -m 15 -w '%{http_code}\n' "https://asia-southeast1-$P.cloudfunctions.net/$f"; done

h "16. Fail LIVE vs GitHub main (sha256)"
for f in index.html customer.html customer-shop.html rider.html vendor.html admin.html v81-callables.js common.js firebase-config.js sw.js; do
  a=$(curl -s -m 20 "$SITE/$f" | sha256sum | cut -c1-16); b=$(curl -s -m 20 "https://raw.githubusercontent.com/hishampuncakjaya-web/RIDERKB/main/$f" | sha256sum | cut -c1-16)
  printf '%-22s live=%s github=%s %s\n' "$f" "$a" "$b" "$([ "$a" = "$b" ] && echo SAMA || echo BERBEZA)"; done
echo "\$ head v81-callables.js LIVE"; curl -s -m 20 "$SITE/v81-callables.js" | head -3
h "17. Domain lain"
for u in https://ohmyriderku.netlify.app/ https://hishampuncakjaya-web.github.io/RIDERKB/ https://myriderku-api.vercel.app/ https://myriderku-api.vercel.app/api/check-new-order; do printf '%-55s ' "$u"; curl -s -o /dev/null -m 15 -w '%{http_code}\n' "$u"; done

h "18. Folder deploy dalam Cloud Shell (cari firebase.json)"
find ~ -maxdepth 4 -name firebase.json -not -path '*/node_modules/*' 2>/dev/null | while read -r f; do echo "--- $f"; cat "$f"; d=$(dirname "$f"); ls "$d" | head -40; [ -f "$d/functions/index.js" ] && { echo "functions/index.js: $(wc -l <"$d/functions/index.js") baris sha=$(sha256sum "$d/functions/index.js"|cut -c1-16)"; grep -oE 'exports\.[A-Za-z0-9_]+' "$d/functions/index.js" | sort -u | tr '\n' ' '; echo; }; done
echo; echo "SELESAI — tiada perubahan dibuat."
