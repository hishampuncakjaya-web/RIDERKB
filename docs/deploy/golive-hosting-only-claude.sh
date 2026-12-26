#!/usr/bin/env bash
# Deploy semula commit Claude yang dipulihkan ke Firebase Hosting sahaja.
# TIDAK deploy/ubah Realtime Database Rules, Functions, API Vercel atau Billplz.
set -Eeuo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
PROJECT="riderkb-fe7e1"
SITE="riderkb-fe7e1"
REPO="https://github.com/hishampuncakjaya-web/RIDERKB.git"
COMMIT="5c4935539988e2ef79787ecb185901f46c336665"
DIR="$HOME/myriderku-restore-claude"
say(){ printf '\n▶ %s\n' "$*"; }
stop(){ printf '\n✖ DIHENTIKAN: %s\n' "$*" >&2; exit 1; }

say "Semak akses Google Cloud"
gcloud config set project "$PROJECT" >/dev/null
gcloud projects describe "$PROJECT" >/dev/null 2>&1 || stop "Akaun Google tiada akses kepada projek $PROJECT."
if command -v firebase >/dev/null 2>&1; then FB=(firebase); else FB=(npx -y firebase-tools@14); fi
"${FB[@]}" projects:list >/dev/null 2>&1 || { "${FB[@]}" login --no-localhost || stop "Log masuk Firebase gagal."; }
TOKEN="$(gcloud auth print-access-token --quiet)"
[ -n "$TOKEN" ] || stop "Token Google tidak diperoleh."

say "Ambil kod Claude yang dipulihkan"
if [ -d "$DIR/.git" ]; then
  git -C "$DIR" fetch -q origin
else
  git clone -q "$REPO" "$DIR"
fi
git -C "$DIR" checkout -q --detach "$COMMIT"
cd "$DIR"
[ "$(git rev-parse HEAD)" = "$COMMIT" ] || stop "Commit yang diperiksa tidak sepadan."
echo "Commit: $(git rev-parse --short HEAD)"
grep -q 'myriderku-pro.js' rider.html || stop "Fail Rider tidak sepadan dengan versi Claude."
grep -q '__v93' v81-callables.js || stop "Jambatan V93 tiada; hentikan deploy."

say "Rekod versi Hosting LIVE untuk rollback"
PREV="$(curl -fsS -H "Authorization: Bearer $TOKEN" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live" | python3 -c 'import sys,json; print(json.load(sys.stdin)["release"]["version"]["name"])')" || stop "Tidak dapat membaca versi LIVE. Tiada perubahan dibuat."
echo "Versi sebelum: $PREV"

say "Bina _site daripada commit Claude dan kekalkan fail/config LIVE yang perlu"
node .github/deploy/build-hosting.mjs

say "Deploy pratonton dan jalankan ujian"
PREVIEW_JSON="$("${FB[@]}" hosting:channel:deploy restore-claude-check --expires 1d --project "$PROJECT" --config firebase.hosting.deploy.json --json)"
PREVIEW_URL="$(printf '%s' "$PREVIEW_JSON" | python3 -c 'import sys,json; d=json.load(sys.stdin)["result"]; print(next(iter(d.values()))["url"])')" || stop "URL pratonton tidak diperoleh."
echo "Pratonton: $PREVIEW_URL"
node .github/deploy/smoke.mjs "$PREVIEW_URL"

say "Terbitkan Firebase Hosting sahaja"
if "${FB[@]}" deploy --only hosting --project "$PROJECT" --config firebase.hosting.deploy.json --message "Restore Claude commit $COMMIT" --non-interactive; then
  say "Uji LIVE"
  if node .github/deploy/smoke.mjs "https://$SITE.web.app"; then
    echo
    echo "BERJAYA: Firebase Hosting LIVE kini menggunakan commit Claude $(git rev-parse --short HEAD)."
    echo "Rules: TIDAK DIUBAH | Functions: TIDAK DIUBAH | Vercel API: TIDAK DIUBAH | Billplz: TIDAK DIUBAH"
    echo "URL: https://$SITE.web.app/rider.html"
  else
    echo "Ujian LIVE gagal. Cuba rollback Hosting sahaja ke versi sebelum: $PREV" >&2
    curl -fsS -X POST -H "Authorization: Bearer $(gcloud auth print-access-token --quiet)" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live/releases?versionName=$PREV" >/dev/null || stop "Rollback Hosting automatik gagal. Versi sebelum ialah $PREV"
    stop "Ujian LIVE gagal; Hosting dipulihkan ke versi sebelum."
  fi
else
  stop "Deploy Hosting gagal. Rules, Functions, API dan Billplz tidak disentuh."
fi
