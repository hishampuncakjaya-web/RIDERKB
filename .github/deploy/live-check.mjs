/* Semakan LIVE awam (baca sahaja, tanpa kelayakan): versi fail yang sedang LIVE dan fungsi backend yang wujud. */
import fs from 'node:fs';
import { LIVE, FUNCTIONS, sh, sha256, get, probeFunction } from './common.mjs';
const files = sh("git ls-files").split('\n').filter((f) => /\.(html|js|css|webmanifest)$/.test(f) && !/^(functions|functions-candidates|rules-candidates|payments-candidates|docs|\.github)\/|(^|\/)tests\//.test(f) && !/^(index\.js|static-check\.js|next-audit-check\.js)$/.test(f));
const mainHas = (f) => { try { return sh(`git show origin/main:${JSON.stringify(f)} | sha256sum`).split(' ')[0]; } catch (_) { return null; } };
const rows = []; const tally = { 'sama dengan cawangan ini (V93)': 0, 'sama dengan main': 0, 'berbeza (versi lain / tiada di GitHub)': 0, 'tiada di LIVE (404)': 0, 'ralat': 0 };
for (const f of files) {
  const r = await get(LIVE + '/' + f);
  let st;
  if (r.status === 404) st = 'tiada di LIVE (404)';
  else if (r.status !== 200) st = 'ralat';
  else { const h = await sha256(r.buf); st = h === await sha256(fs.readFileSync(f)) ? 'sama dengan cawangan ini (V93)' : h === mainHas(f) ? 'sama dengan main' : 'berbeza (versi lain / tiada di GitHub)'; }
  tally[st]++; rows.push(`| \`${f}\` | ${r.status} | ${st} |`);
}
const legacy = ['createOrder', 'riderLocation'];
const fn = []; for (const n of [...FUNCTIONS, ...legacy]) fn.push(await probeFunction(n));
const out = [];
out.push(`## Semakan LIVE awam: ${LIVE} (${new Date().toISOString()})`, '', `Commit diperiksa: \`${process.env.GITHUB_SHA || sh('git rev-parse HEAD')}\``, '');
out.push('### Ringkasan fail', '', ...Object.entries(tally).map(([k, v]) => `- ${k}: **${v}**`), '');
out.push('<details><summary>Butiran setiap fail</summary>', '', '| Fail | HTTP | Status |', '|---|---|---|', ...rows, '', '</details>', '');
out.push('### Fungsi backend (Cloud Functions asia-southeast1)', '', `Wujud: **${fn.filter((x) => x.exists).length}/${fn.length}**`, '', '| Fungsi | HTTP | Wujud | Jawapan |', '|---|---|---|---|', ...fn.map((x) => `| ${x.name} | ${x.status} | ${x.exists ? 'YA' : 'TIDAK'} | ${String(x.detail).replace(/\|/g, '/')} |`), '');
console.log(out.join('\n'));
