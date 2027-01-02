#!/usr/bin/env bash
# MYRIDERKU — Tambah INDEKS carian sahaja dalam Firebase Rules LIVE (app lebih laju, kuota lebih jimat). Dijalankan oleh Pengasas di Google Cloud Shell.
#   Tiada kebenaran baca/tulis berubah: skrip membandingkan semuanya dan berhenti jika ada selain indeks yang berbeza.
#   Terus jalan tanpa soalan. Mahu ditanya dahulu: tambah --semak.
#   Undur: bash rules-indeks.sh --undur <fail salinan lama>
set -euo pipefail
DB="${RULES_DB:-https://riderkb-fe7e1-default-rtdb.asia-southeast1.firebasedatabase.app}"; U="$DB/.settings/rules.json"; T=$(date +%Y%m%d-%H%M%S)-$$
TOKEN="${RULES_TOKEN:-$(gcloud auth print-access-token)}"
ambil(){ curl -sSf -H "Authorization: Bearer $TOKEN" "$U" -o "$1"; }
hantar(){ curl -sS -o jawab.txt -w '%{http_code}' -X PUT -H "Authorization: Bearer $TOKEN" --data-binary @"$1" "$U"; }
if [ "${1:-}" = "--undur" ]; then [ -s "${2:?nama fail}" ] || { echo "Fail tiada"; exit 1; }; [ "$(hantar "$2")" = 200 ] && echo "↩️ RULES LAMA DIPULIHKAN" || { cat jawab.txt; exit 1; }; exit; fi
L="rules-lama-$T.json"; B="rules-baharu-$T.json"; ambil "$L"; cp "$L" "$HOME/" 2>/dev/null || true; echo "💾 Salinan lama: $L"
python3 - "$L" "$B" <<'P'
import json,sys,copy
try: R=json.loads(open(sys.argv[1],encoding='utf8').read())
except Exception: sys.exit('Rules LIVE mengandungi komen, jadi tidak diubah. Hantar mesej ini kepada Claude.')
ASAL=copy.deepcopy(R)
I='''orders=createdAt|riders=walletReserved,online|vendors=walletReserved|refundQueue=state,uid|tbTuntut=state,rid|tbKedai=n|withdrawals=createdAt
kyc=status,phone/code|kycAudit=uid|fotoProfil=status|samaran/u=at|wa/q=st,at,phone|support/t/$key/m=at|hebahan/msgs=at|berita/ev=at
iklan=end,uid|kpReq=status|kpReqU/$uid=.value|claimsU/$uid=.value|cadangan=status,at|cadanganU/$uid=.value|cabutan=status,at,org|cabutanAff/$kod=at
pasar/items=at|posPending=at|borongS=status|bRfq=status|svcS=status|titikS=status|sumbangLog/$id=at,uid|grup=at|beramai=at|affVideos=status'''
n=0
for x in I.replace('\n','|').split('|'):
    laluan,ix=x.split('='); nod=R['rules']
    for s in laluan.split('/'):
        if s not in nod:
            d=next((k for k in nod if k.startswith('$')),None)
            if d: s=d                       # guna peraturan $ sedia ada, jangan sekali-kali menindihnya
            else: nod[s]={}
        nod=nod[s]
        if not isinstance(nod,dict): sys.exit('Bentuk Rules tidak dijangka di '+laluan+', jadi tidak diubah.')
    ada=nod.get('.indexOn',[]); ada=[ada] if isinstance(ada,str) else list(ada); baharu=[i for i in ix.split(',') if i not in ada]
    if baharu: nod['.indexOn']=ada+baharu; n+=len(baharu); print('  +',laluan,', '.join(baharu))
def tanpa(x):
    if not isinstance(x,dict): return x
    o={k:tanpa(v) for k,v in x.items() if k!='.indexOn'}
    return {k:v for k,v in o.items() if v!={}}
if tanpa(R)!=tanpa(ASAL): sys.exit('Ada perubahan selain indeks, jadi dibatalkan.')
open(sys.argv[2],'w',encoding='utf8').write(json.dumps(R,indent=2,ensure_ascii=False)+'\n'); print('Indeks ditambah:',n,'| kebenaran akses: TIDAK BERUBAH')
P
if python3 -c "import json,sys;sys.exit(0 if json.load(open('$L'))==json.load(open('$B')) else 1)"; then echo "✅ Semua indeks sudah ada. Tiada apa perlu dibuat."; exit 0; fi
if [ "${1:-}" = "--semak" ]; then read -r -p "Tambah indeks sekarang? Taip YA: " J </dev/tty || J=""; [ "$J" = YA ] || { echo "Dibatalkan. Tiada perubahan."; exit 0; }; fi   # lalai: terus jalan (arahan Pengasas 2 Jan 2027); semakan "indeks sahaja" di atas tetap wajib lulus
K=$(hantar "$B"); [ "$K" = 200 ] || { echo "❌ Ditolak ($K), Rules lama kekal:"; cat jawab.txt; exit 1; }
ambil semak.tmp; python3 -c "import json,sys;sys.exit(0 if json.load(open('semak.tmp'))==json.load(open('$B')) else 1)" && echo "✅ INDEKS DITAMBAH & DISAHKAN. Undur: bash rules-indeks.sh --undur $L" || { echo "⚠️ Tidak sepadan, memulihkan Rules lama..."; [ "$(hantar "$L")" = 200 ] && echo "↩️ RULES LAMA DIPULIHKAN" || echo "Pulihkan: bash rules-indeks.sh --undur $L"; exit 1; }
rm -f semak.tmp jawab.txt
