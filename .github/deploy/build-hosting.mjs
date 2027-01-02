/* Bina folder _site untuk Firebase Hosting:
   1) fail aplikasi daripada commit ini; 2) KEKALKAN setiap fail yang ada di LIVE tetapi tiada dalam repo (dimuat turun dari LIVE);
   3) konfigurasi Hosting (headers/redirects/rewrites/cleanUrls) DISALIN daripada versi LIVE semasa, supaya tingkah laku tidak berubah.
   Keluaran: _site/, firebase.hosting.deploy.json, $GITHUB_OUTPUT prev_version. Gagal (exit 1) jika konfigurasi LIVE tidak dapat ditukar dengan selamat. */
import fs from 'node:fs'; import path from 'node:path';
import { SITE, LIVE, sh, get } from './common.mjs'; import { folder as tenang } from './tenang.mjs';
const token = sh('gcloud auth print-access-token');
let quota = '';
// Log masuk gcloud manual (bukan kelayakan automatik Cloud Shell/akaun servis) memerlukan projek kuota: cuba semula dengan pengepala itu.
const api = async (u) => { const go = () => fetch('https://firebasehosting.googleapis.com/v1beta1/' + u, { headers: Object.assign({ authorization: 'Bearer ' + token }, quota ? { 'x-goog-user-project': quota } : {}) }); let r = await go();
  if (r.status === 403 && !quota) { const t = await r.text(); if (/quota project/i.test(t)) { quota = SITE; r = await go(); } else throw new Error(u + ' → HTTP 403 ' + t.slice(0, 300)); }
  if (!r.ok) throw new Error(u + ' → HTTP ' + r.status + ' ' + (await r.text()).slice(0, 300)); return r.json(); };
const ch = await api(`sites/${SITE}/channels/live`);
const ver = ch.release && ch.release.version; if (!ver) throw new Error('Tiada release LIVE ditemui.');
const cfg = ver.config || {};
let liveFiles = [], tok = '';
do { const j = await api(`${ver.name}/files?pageSize=1000${tok ? '&pageToken=' + tok : ''}`); liveFiles.push(...(j.files || []).map((f) => f.path.replace(/^\//, ''))); tok = j.nextPageToken || ''; } while (tok);
const EXCL = /^(functions|functions-candidates|rules-candidates|payments-candidates|docs|\.github)\/|(^|\/)tests\/|\.(md|zip)$|^(database\.rules.*\.json|firebase\.json|package(-lock)?\.json|\.gitignore|netlify\.toml|_headers|_redirects|testfile)$/;
fs.rmSync('_site', { recursive: true, force: true });
const repo = sh('git ls-files').split('\n').filter((f) => f && !EXCL.test(f));
for (const f of repo) { fs.mkdirSync(path.join('_site', path.dirname(f)), { recursive: true }); fs.copyFileSync(f, path.join('_site', f)); }
const kept = [];
/* Fail konfigurasi yang LIVE mungkin isi dengan nilai sebenar (repo hanya ada contoh): kekalkan versi LIVE. */
for (const f of ['cloudinary-config.js']) {
  const r = await get(LIVE + '/' + f);
  if (r.status === 200 && !/YOUR_CLOUD_NAME|YOUR_UNSIGNED_PRESET/.test(r.buf.toString())) { fs.writeFileSync(path.join('_site', f), r.buf); kept.push(f + ' (konfigurasi LIVE dikekalkan)'); }
}
const APPS = { c: 'manifest.webmanifest', r: 'manifest-rider.webmanifest', v: 'manifest-vendor.webmanifest', a: 'manifest-admin.webmanifest' };
const inApp = (f) => Object.prototype.hasOwnProperty.call(APPS, f.split('/')[0]) && f.includes('/');
for (const f of liveFiles) {
  if (inApp(f)) continue; /* dijana semula di bawah */
  if (fs.existsSync(path.join('_site', f))) continue;
  const r = await get(LIVE + '/' + f.split('/').map(encodeURIComponent).join('/'));
  if (r.status !== 200) throw new Error(`Fail LIVE "${f}" tidak dapat disalin (HTTP ${r.status}) — deploy dihentikan supaya tiada fail LIVE hilang.`);
  fs.mkdirSync(path.join('_site', path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join('_site', f), r.buf); kept.push(f);
}
/* Folder setiap app (c/ r/ v/ a/): salinan penuh laman supaya setiap PWA ada skop sendiri — Chrome Android hanya benarkan satu app
   bagi satu skop. Manifest dalam folder app itu sendiri ditukar ke skop "./"; manifest app lain menunjuk ke folder masing-masing. */
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = path.join(d, e.name); return e.isDirectory() ? walk(p) : [p]; });
const base = walk('_site').map((p) => path.relative('_site', p)).filter((f) => !inApp(f));
for (const d of Object.keys(APPS)) {
  for (const f of base) {
    const to = path.join('_site', d, f); fs.mkdirSync(path.dirname(to), { recursive: true });
    if (f in Object.fromEntries(Object.values(APPS).map((m) => [m, 1]))) {
      const m = JSON.parse(fs.readFileSync(path.join('_site', f), 'utf8'));
      const own = APPS[d] === f;
      for (const k of ['start_url', 'scope']) m[k] = String(m[k]).replace(/^\.\/([crva])\//, (x, g) => own ? './' : '../' + g + '/');
      for (const sc of m.shortcuts || []) sc.url = String(sc.url).replace(/^\.\/([crva])\//, (x, g) => own ? './' : '../' + g + '/');   /* pintasan app ikut folder app */
      fs.writeFileSync(to, JSON.stringify(m, null, 2));
    } else fs.copyFileSync(path.join('_site', f), to);
  }
}
const ZAMRUD = ['c', 'r', 'v', 'a', '.'];   /* '.' = laman utama & halaman carian */   /* app yang sudah bertema Hijau Zamrud (docs/deploy/ZAMRUD.md) */
for (const d of ZAMRUD) console.log(`Hijau Zamrud ${d}/: ${tenang('_site/' + d)} fail`);
/* Tukar konfigurasi API → firebase.json */
const KNOWN = new Set(['headers', 'redirects', 'rewrites', 'cleanUrls', 'trailingSlashBehavior']);
const unknown = Object.keys(cfg).filter((k) => !KNOWN.has(k)); if (unknown.length) throw new Error('Konfigurasi LIVE mempunyai medan tidak disokong: ' + unknown.join(', '));
const match = (x) => x.glob != null ? { source: x.glob } : x.regex != null ? { regex: x.regex } : x.path != null ? { source: x.path } : (() => { throw new Error('Matcher tidak dikenali: ' + JSON.stringify(x)); })();
const hosting = { site: SITE, public: '_site', ignore: ['**/.*', '**/node_modules/**'] };
if (cfg.cleanUrls) hosting.cleanUrls = true;
if (cfg.trailingSlashBehavior === 'ADD') hosting.trailingSlash = true; else if (cfg.trailingSlashBehavior === 'REMOVE') hosting.trailingSlash = false;
if (cfg.headers) hosting.headers = cfg.headers.map((h) => ({ ...match(h), headers: Object.entries(h.headers || {}).map(([key, value]) => ({ key, value })) }));
if (cfg.redirects) hosting.redirects = cfg.redirects.map((r) => ({ ...match(r), destination: r.location, type: r.statusCode || 301 }));
if (cfg.rewrites) hosting.rewrites = cfg.rewrites.map((r) => {
  const m = match(r);
  if (r.path) return { ...m, destination: r.path };
  if (r.function) return { ...m, function: { functionId: r.function, ...(r.functionRegion ? { region: r.functionRegion } : {}) } };
  if (r.run) return { ...m, run: { serviceId: r.run.serviceId, region: r.run.region } };
  throw new Error('Rewrite tidak disokong: ' + JSON.stringify(r));
});
fs.writeFileSync('firebase.hosting.deploy.json', JSON.stringify({ hosting }, null, 2));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `prev_version=${ver.name}\n`);
console.log([`## Binaan Hosting`, '', `- Versi LIVE sebelum deploy (titik rollback): \`${ver.name}\``, `- Fail di LIVE: ${liveFiles.length}; fail dari commit ini: ${repo.length}; folder app c/ r/ v/ a/: ${base.length} fail setiap satu; fail LIVE-sahaja yang dikekalkan: ${kept.length}`,
  kept.length ? '- Dikekalkan: ' + kept.map((f) => '`' + f + '`').join(', ') : '', `- Konfigurasi LIVE disalin: ${JSON.stringify({ cleanUrls: hosting.cleanUrls, trailingSlash: hosting.trailingSlash, headers: (hosting.headers || []).length, redirects: (hosting.redirects || []).length, rewrites: (hosting.rewrites || []).length })}`, ''].join('\n'));
