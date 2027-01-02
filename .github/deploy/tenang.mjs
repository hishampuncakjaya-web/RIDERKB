/* 💚 Tema HIJAU ZAMRUD MYRIDERKU (arahan Pengasas 2 Jan 2027). Dibina satu app pada satu masa; folder aktif ditetapkan dalam build-hosting.mjs.
   Merah jenama → hijau zamrud SEMASA BINA: tiada skrip tambahan di telefon; folder app yang belum diaktifkan tidak berubah.
   Rupa komponen (kad, butang, kepala) ditetapkan dalam SATU fail: mrk-zamrud.css.
   KEKAL merah: ralat, SOS, batal (makna), logo/gambar, serta kad & poster kongsi (identiti rasmi). */
import fs from 'node:fs'; import path from 'node:path';
export const VERSI = 'z6';
/* Poster, kad dan kod QR kongsi: identiti rasmi dikekalkan. */
const KEKAL_FAIL = /^(mrk-kad|mrk-kadqr|mrk-studio|mrk-studio-media|mrk-vidkilat|mrk-gambar|promo-kedai|qrcode)\.(js|html|css)$/;
/* Merah bermakna "ralat / bahaya" dan merah jambu hati: tidak ditukar. */
const MAKNA = new Set('B42318 DC2626 EF4444 B91C1C F04438 FDA29B FEE4E2 FECDCA 7F1D1D 991B1B FECACA FCA5A5 FEE2E2 912018 D92D20 F87171 9B1C1C FF0000 FDE8E8 FDE2E2 FBD5D5 E1306C DC2743 BE123C FB7185 FF5D8F EF476F E11D48 FFF1F2 FDA4AF 9F1239 FECDD3 FFE4E6 D94870 FF6F9F FFD6E3 FFE0EB 9D174D'.split(' '));
const MAKNA_RGB = new Set(['220,38,38', '239,68,68', '127,29,29', '255,93,143', '180,35,24']);
const PILIH_KEKAL = /\b(err|error|danger|ralat|bahaya|sos)\b/i;
/* Pin HANTAR mesti berbeza daripada pin AMBIL (hijau): terakota lembut. */
const HANTAR = '#C9683A';
const TITIK = [[0, 0], [.1, .09], [.17, .14], [.33, .2], [.45, .235], [.56, .29], [.7, .52], [.86, .86], [1, 1]];
const aras = (l) => { for (let i = 1; i < TITIK.length; i++) if (l <= TITIK[i][0]) { const [a, b] = TITIK[i - 1], [c, d] = TITIK[i]; return b + (d - b) * (l - a) / (c - a); } return l; };
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2; if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const rgb = (h, s, l) => [0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
export function tukar(r, g, b) {
  const [h, s, l] = hsl(r, g, b);
  if (h >= 16 && h <= 32 && l > .9 && s > .3) return rgb(44, .62, Math.min(l, .955));   /* pic lembut → champagne */
  if ((h <= 16 || h >= 340) && l > .93 && s > .3 && r > g) return rgb(44, .62, Math.min(l, .955));   /* merah jambu sangat lembut → champagne */
  if (!((h <= 16 || h >= 335) && s > .25 && r > g + 12)) return null;
  return rgb(l > .8 ? 150 : 156, Math.min(s, l > .8 ? .42 : l < .2 ? .66 : .82), aras(l));
}
const hex2 = (a) => '#' + a.map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();
function warnaBlok(t) {
  return t.replace(/#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?(?![0-9a-zA-Z_-])/g, (m, x, a) => { if (MAKNA.has(x.toUpperCase())) return m; const n = tukar(...[0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16))); return n ? hex2(n) + (a || '') : m; })
    .replace(/(rgba?\(\s*)(\d{1,3})(\s*[, ]\s*)(\d{1,3})(\s*[, ]\s*)(\d{1,3})(?=[\s,)\/])/g, (m, p, r, c1, g, c2, b) => { if (MAKNA_RGB.has([r, g, b].map(Number).join())) return m; const n = tukar(+r, +g, +b); return n ? p + n[0] + c1 + n[1] + c2 + n[2] : m; });
}
/* Rider OS (skrin gelap): emas atas hutan, bukan zamrud atas gelap (tulisan akan tenggelam). */
const OS = { '13233F': '0B3527', D3122A: 'E7C069', '4A0B13': '0A3B2A', '06112A': '06281D', '12244C': '0E4A35', '14264F': '0E4A35', '08132E': '082E21', '13213C': '0A3B2A', '0D1B2E': '082E21', '2A3150': '1D4A39', '39415A': '2C5A49', FF2A2A: '12895C', A30000: '07543A', FF4B4B: '12895C', '8D0000': '07543A', '2A0606': '0A3B2A', '120412': '06281D', FFB3B3: 'F8E3AE', FF8A8A: 'F8E3AE', FF9A9A: 'F8E3AE', FF3B3B: 'E7C069', '2A1018': '082E21' };
const os = (t) => t.replace(/#D3122A("><\/i><div><b>AMBIL)/g, '#40D97A$1').replace(/#D3122A("><\/i><div><b>HANTAR)/g, '#E58A5F$1').replace(/rgba\(74,11,19/g, 'rgba(10,59,42').replace(/rgba\(6,10,25/g, 'rgba(4,24,17').replace(/#aab4cc/gi, '#CFE3D9').replace(/#([0-9a-fA-F]{6})\b/g, (m, x) => OS[x.toUpperCase()] ? '#' + OS[x.toUpperCase()] : m).replace(/rgba\(211,\s*18,\s*42/g, 'rgba(231,192,105').replace(/#600\b/g, '#8A5A0B')
  .replace(/\{[^{}]*background:(?:#E7C069|linear-gradient\([^)]*#E7C069\))[^{}]*\}/g, (b) => b.replace(/([;{]color:)#fff\b/, '$1#1E1403'));
const GAYA = '<link rel="stylesheet" href="mrk-zamrud.css?v=6">';
/** Tukar warna dalam teks satu fail. Peraturan CSS dengan pemilih ralat/SOS dilangkau. */
export function warna(t, fail = '') {
  const n = path.basename(fail);
  if (/^rider-os\.(css|js)$/.test(n)) return os(t);
  t = t.replace(/(mkIcon\([^()\n]*)'#D3122A'/g, "$1'" + HANTAR + "'").replace(/((?:\.pin\.d(?:\.on)?|\.rc-ic\.d)\{[^}]*?)#D3122A/g, '$1' + HANTAR)
    .replace(/(<i style="background:)#F04438("><\/i>Hantar)/g, '$1' + HANTAR + '$2');
  if (/^admin/.test(n)) t = t.replace(/--red:\s*#D3122A/gi, '--red:#B42318')   /* Admin: --red bermakna ralat/bahaya */
    .replace("'#4A0B13',y:'#D3122A'", "'#4A0B13',y:'#D2A448'").replace(/(--yellow:)#D3122A/g, '$1#E7C069').replace(/#7EA6FF/g, '#4FC796').replace(/#3A4A68/g, '#2F5646').replace(/#16305f/gi, '#0E4A35')
    .replace(/#1F2A44/gi, '#0A3B2A');
  if (!KEKAL_FAIL.test(n)) t = t.split(/(?<=\})/).map((b) => { const i = b.lastIndexOf('{'); return i > 0 && PILIH_KEKAL.test(b.slice(Math.max(0, i - 160), i)) && !/[;'"]\s*(var|const|let|function)\b/.test(b) ? b : warnaBlok(b); }).join('');
  if (/\.html$/.test(n) && !KEKAL_FAIL.test(n) && t.includes('mrk-fon.css') && !t.includes('mrk-zamrud.css')) t = t.replace(/<\/head>/i, GAYA + '</head>');
  return t.replace(/(\.(?:css|js)\?v=[\w.-]+?)(?:-z\d+)*(?![\w.-])/g, '$1-' + VERSI);   /* cache telefon: fail baharu dimuat semula */
}
export function folder(d) {
  let n = 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
    if (e.isDirectory() || !/\.(css|js|html|webmanifest)$/.test(e.name) || e.name === 'sw.js') continue;   /* leaflet/ dan fail binaan lain tidak disentuh */
    const a = fs.readFileSync(p, 'utf8'), b = warna(a, e.name); if (a !== b) { fs.writeFileSync(p, b); n++; } }
  return n;
}
