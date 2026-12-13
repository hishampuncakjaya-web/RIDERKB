#!/usr/bin/env bash
# MYRIDERKU: salin kod sumber deployment Production Vercel "myriderku-api" (BACA SAHAJA).
# Tidak deploy, tidak ubah tetapan dan tidak membaca Environment Variables.
# Token Vercel dimasukkan secara tersembunyi. Ia tidak disimpan ke fail dan tidak dicetak.
set -u
OUT="$HOME/myriderku-api-v993"
ZIP="$HOME/myriderku-api-v993.zip"
AUTH="$HOME/.local/share/com.vercel.cli/auth.json"
VERCEL_TOKEN=""
if [ -f "$AUTH" ]; then
  VERCEL_TOKEN=$(node -e "try{process.stdout.write(require(process.argv[1]).token||'')}catch(e){}" "$AUTH")
  [ -n "$VERCEL_TOKEN" ] && echo "Menggunakan log masuk Vercel CLI sedia ada dalam Cloud Shell."
fi
if [ -z "$VERCEL_TOKEN" ]; then
  echo "Masukkan Vercel Token (tulisan tidak akan kelihatan), kemudian tekan Enter:"
  read -rs VERCEL_TOKEN; echo
fi
[ -n "$VERCEL_TOKEN" ] || { echo "Tiada token."; exit 1; }
rm -rf "$OUT" "$ZIP"; mkdir -p "$OUT"
VERCEL_TOKEN="$VERCEL_TOKEN" OUT="$OUT" node - <<'NODE'
const tok = process.env.VERCEL_TOKEN, OUT = process.env.OUT;
const fs = require('fs'), path = require('path');
const H = { Authorization: 'Bearer ' + tok };
async function j(u) {
  const r = await fetch('https://api.vercel.com' + u, { headers: H });
  const t = await r.text();
  if (!r.ok) throw new Error(r.status + ' ' + u.split('?')[0] + ' ' + t.slice(0, 160));
  return JSON.parse(t);
}
(async () => {
  let team = '';
  let list;
  try {
    list = await j('/v6/deployments?app=myriderku-api&target=production&state=READY&limit=1');
  } catch (e) { list = { deployments: [] }; }
  if (!list.deployments || !list.deployments.length) {
    const teams = await j('/v2/teams?limit=20');
    for (const t of teams.teams || []) {
      const l = await j('/v6/deployments?app=myriderku-api&target=production&state=READY&limit=1&teamId=' + t.id);
      if (l.deployments && l.deployments.length) { list = l; team = t.id; break; }
    }
  }
  const d = list.deployments && list.deployments[0];
  if (!d) throw new Error('Deployment Production myriderku-api tidak ditemui.');
  const q = team ? '?teamId=' + team : '';
  console.log('Deployment:', d.uid, d.url, new Date(d.created).toISOString());
  const tree = await j('/v6/deployments/' + d.uid + '/files' + q);
  let n = 0, skipped = 0;
  async function walk(nodes, rel) {
    for (const f of nodes || []) {
      const p = path.join(rel, f.name);
      if (/(^|\/)(node_modules|\.git)(\/|$)/.test(p)) { skipped++; continue; }
      if (/(^|\/)\.env/.test(p) || /adminsdk|serviceAccount|service-account|\.pem$|\.key$/i.test(p)) { skipped++; console.log('  LANGKAU (rahsia):', p); continue; }
      if (f.type === 'directory') { await walk(f.children, p); continue; }
      if (f.type !== 'file') continue;
      const r = await fetch('https://api.vercel.com/v7/deployments/' + d.uid + '/files/' + f.uid + q, { headers: H });
      if (!r.ok) { console.log('  GAGAL', p, r.status); continue; }
      let buf = Buffer.from(await r.arrayBuffer());
      try { const o = JSON.parse(buf.toString('utf8')); if (o && typeof o.data === 'string') buf = Buffer.from(o.data, 'base64'); } catch (_) {}
      const dest = path.join(OUT, p);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf); n++;
    }
  }
  await walk(tree, '');
  fs.writeFileSync(path.join(OUT, '_deployment.json'), JSON.stringify({ uid: d.uid, url: d.url, created: d.created }, null, 2));
  console.log('Fail disalin:', n, ' dilangkau:', skipped);
})().catch(e => { console.error('RALAT:', e.message); process.exit(1); });
NODE
[ $? -eq 0 ] || exit 1
cd "$HOME" && zip -qr "$ZIP" "$(basename "$OUT")"
echo "RAHSIA: $(unzip -p "$ZIP" | grep -acE 'BEGIN PRIVATE KEY|"private_key"|sk_live_')   (mesti 0)"
ls -lh "$ZIP"
echo "Senarai fail utama:"; (cd "$OUT" && find . -type f -not -path '*/node_modules/*' | head -40)
