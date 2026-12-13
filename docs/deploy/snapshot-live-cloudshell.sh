#!/bin/bash
# MYRIDERKU — Salin SEMUA fail LIVE (Firebase Hosting riderkb-fe7e1) ke satu ZIP untuk audit.
# BACA SAHAJA: tiada deploy, tiada perubahan pada LIVE, Rules, database atau billing. Berfungsi pada pelan Spark.
# Jalankan di Google Cloud Shell (log masuk dengan akaun Google pemilik projek):
#   bash snapshot-live-cloudshell.sh
# Hasil: ~/myriderku-live-<tarikh>.zip  → Cloud Shell menu ⋮ → Download → muat naik ke GitHub atau hantar kepada pembangun.
set -u
PROJECT=riderkb-fe7e1; SITE=riderkb-fe7e1; BASE="https://$SITE.web.app"
STAMP=$(date +%Y%m%d-%H%M); OUT="$HOME/myriderku-live-$STAMP"; mkdir -p "$OUT"
echo "== 1. Token akaun Google (baca sahaja)"
TOKEN=$(gcloud auth print-access-token 2>/dev/null) || { echo "Gagal: log masuk dahulu dengan 'gcloud auth login'"; exit 1; }
echo "== 2. Versi Hosting LIVE semasa"
REL=$(curl -s -m 60 -H "Authorization: Bearer $TOKEN" "https://firebasehosting.googleapis.com/v1beta1/sites/$SITE/channels/live")
VER=$(echo "$REL" | python3 -c "import sys,json;print(json.load(sys.stdin)['release']['version']['name'])" 2>/dev/null)
[ -n "$VER" ] || { echo "Gagal membaca versi LIVE: $REL" | head -c 400; exit 1; }
echo "   $VER"; echo "$REL" > "$OUT/_release.json"
echo "== 3. Senarai & muat turun fail (beberapa minit)"
python3 - "$VER" "$TOKEN" "$OUT" "$BASE" <<'PY'
import sys, json, os, urllib.request, urllib.parse
ver, tok, out, base = sys.argv[1:5]
files, pt = [], ''
while True:
    u = f"https://firebasehosting.googleapis.com/v1beta1/{ver}/files?pageSize=1000" + (f"&pageToken={pt}" if pt else '')
    r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'Authorization': 'Bearer ' + tok}), timeout=60))
    files += r.get('files', []); pt = r.get('nextPageToken', '')
    if not pt: break
ok, bad = 0, []
for f in files:
    p = f['path']; dest = os.path.join(out, p.lstrip('/'))
    os.makedirs(os.path.dirname(dest) or out, exist_ok=True)
    try:
        req = urllib.request.Request(base + urllib.parse.quote(p), headers={'Cache-Control': 'no-cache', 'User-Agent': 'myriderku-snapshot'})
        with urllib.request.urlopen(req, timeout=60) as resp, open(dest, 'wb') as w: w.write(resp.read())
        ok += 1
    except Exception as e:
        bad.append(f"{p}: {e}")
with open(os.path.join(out, '_files.json'), 'w') as w: json.dump(files, w, indent=1)
with open(os.path.join(out, '_gagal.txt'), 'w') as w: w.write('\n'.join(bad))
print(f"   {ok}/{len(files)} fail disalin" + (f"; {len(bad)} gagal (lihat _gagal.txt)" if bad else ''))
PY
echo "== 4. Firebase Rules LIVE (baca sahaja)"
curl -s -m 60 -H "Authorization: Bearer $TOKEN" "https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app/.settings/rules.json" > "$OUT/_rules-live.json" \
  && echo "   disimpan" || echo "   tidak dapat dibaca (tidak mengapa)"
echo "== 5. ZIP"
(cd "$HOME" && zip -qr "myriderku-live-$STAMP.zip" "myriderku-live-$STAMP") && echo "SIAP: $HOME/myriderku-live-$STAMP.zip"
echo "Muat turun: menu ⋮ Cloud Shell → Download → masukkan laluan di atas."
