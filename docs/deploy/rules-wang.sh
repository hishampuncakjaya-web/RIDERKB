#!/usr/bin/env bash
# MYRIDERKU — Kunci rekod wang dalam Firebase Rules LIVE. Dijalankan oleh Pengasas di Google Cloud Shell, SELEPAS app v96-613 LIVE.
#   Langkah: simpan salinan Rules lama → ubah 4 baris sahaja → papar perbezaan → tunggu "YA" → hantar → sahkan.
#   Undur: bash rules-wang.sh --undur <fail salinan lama>
set -euo pipefail
DB="${RULES_DB:-https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app}"; U="$DB/.settings/rules.json"; T=$(date +%Y%m%d-%H%M%S)-$$
TOKEN="${RULES_TOKEN:-$(gcloud auth print-access-token)}"
ambil(){ curl -sSf -H "Authorization: Bearer $TOKEN" "$U" -o "$1"; }
hantar(){ curl -sS -o jawab.txt -w '%{http_code}' -X PUT -H "Authorization: Bearer $TOKEN" --data-binary @"$1" "$U"; }
if [ "${1:-}" = "--undur" ]; then [ -s "${2:?nama fail}" ] || { echo "Fail tiada"; exit 1; }; [ "$(hantar "$2")" = 200 ] && echo "↩️ RULES LAMA DIPULIHKAN" || { cat jawab.txt; exit 1; }; exit; fi
L="rules-lama-$T.json"; B="rules-baharu-$T.json"; ambil "$L"; cp "$L" "$HOME/" 2>/dev/null || true; echo "💾 Salinan lama: $L"
python3 - "$L" "$B" <<'P'
import json,re,sys
teks=open(sys.argv[1],encoding='utf8').read()
try: R=json.loads(teks)
except Exception: sys.exit('Rules LIVE mengandungi komen, jadi tidak diubah. Hantar mesej ini kepada Claude.')
r=R['rules']; A="newData.child('walletLog').val() == data.child('walletLog').val()"; T=" && newData.child('walletApplied').exists() == data.child('walletApplied').exists()"
n=0
for k in ('riders','vendors'):
    u=r[k]['$uid']; w=u['.write']
    if 'walletApplied' not in w:
        if w.count(A)!=1: sys.exit('Rules '+k+' tidak seperti dijangka, jadi tidak diubah.')
        u['.write']=w.replace(A,A+T); n+=1
    if (u.get('walletApplied') or {}).get('.validate') not in (False,'false'): u['walletApplied']={'.validate':False}; n+=1
for k in ('vpayouts','walletLog'):
    d=next((x for x in r.get(k,{}) if x.startswith('$')),None)
    if not d: sys.exit('Rules '+k+' tidak ditemui, jadi tidak diubah.')
    if r[k][d].get('.write') is not False: r[k][d]['.write']=False; n+=1
    if '.write' in r[k] and r[k]['.write'] is not False: r[k]['.write']=False; n+=1
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(R,indent=2,ensure_ascii=False)); print('Perubahan:',n)
P
python3 -c "import json,sys;json.dump(json.load(open('$L')),open('a.tmp','w'),indent=2,ensure_ascii=False)"
if cmp -s a.tmp "$B"; then echo "✅ Rules wang sudah terkunci. Tiada apa perlu dibuat."; rm -f a.tmp; exit 0; fi
diff a.tmp "$B" | grep '^>' | sed -E "s/[A-Za-z0-9._-]+@[a-z.]+/ADMIN/g" | cut -c1-120 || true; rm -f a.tmp
read -r -p "Kunci rekod wang sekarang? Taip YA: " J </dev/tty || J="${RULES_JAWAB:-}"; [ "$J" = YA ] || { echo "Dibatalkan. Tiada perubahan."; exit 0; }
K=$(hantar "$B"); [ "$K" = 200 ] || { echo "❌ Ditolak ($K), Rules lama kekal:"; cat jawab.txt; exit 1; }
ambil semak.tmp; python3 -c "import json,sys;sys.exit(0 if json.load(open('semak.tmp'))==json.load(open('$B')) else 1)" && echo "✅ RULES WANG TERKUNCI & DISAHKAN. Undur: bash rules-wang.sh --undur $L" || { echo "⚠️ Tidak sepadan. Undur: bash rules-wang.sh --undur $L"; exit 1; }
rm -f semak.tmp jawab.txt
