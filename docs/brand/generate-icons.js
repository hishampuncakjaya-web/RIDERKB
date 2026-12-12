/* Jana ikon jenama MYRIDERKU V93 (moden, tanpa kartun) daripada SVG → PNG menggunakan Playwright.
   Jalankan dari akar repo: node docs/brand/generate-icons.js   (menulis semula icon-*.png & apple-touch-icon*.png) */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const ROLES = {
  customer: { bg: ['#E00000', '#9E0000'], mark: '#F2D27A', dot: '#FFFFFF', label: '' },
  rider:    { bg: ['#12285A', '#0B1B3D'], mark: '#F2D27A', dot: '#E00000', label: 'RIDER' },
  vendor:   { bg: ['#E3C25E', '#B8902A'], mark: '#0B1B3D', dot: '#D70000', label: 'VENDOR' },
  admin:    { bg: ['#1A1F2B', '#05070C'], mark: '#D4AF37', dot: '#E00000', label: 'ADMIN' },
};
function svg(r, { maskable = false } = {}) {
  const c = ROLES[r], s = maskable ? 0.72 : 1, o = (512 - 512 * s) / 2;
  const lbl = c.label ? `<text x="256" y="452" text-anchor="middle" font-family="Inter,Segoe UI,Helvetica,Arial,sans-serif" font-size="50" font-weight="800" letter-spacing="10" fill="${c.mark}" opacity=".92">${c.label}</text>` : '';
  const my = c.label ? -18 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="1" stop-color="${c.bg[1]}"/></linearGradient>
  <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="512" height="512" rx="${maskable ? 0 : 116}" fill="url(#g)"/><rect width="512" height="512" rx="${maskable ? 0 : 116}" fill="url(#sh)"/>
  <g transform="translate(${o} ${o + my * s}) scale(${s})">
    <path d="M118 372V178l138 128 138-128v194" fill="none" stroke="${c.mark}" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M70 250h40M52 300h52" stroke="${c.mark}" stroke-width="18" stroke-linecap="round" opacity=".55"/>
    <circle cx="256" cy="150" r="26" fill="${c.dot}"/>
    ${maskable ? '' : lbl}
  </g></svg>`;
}
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const out = async (s, size, file) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`); await p.screenshot({ path: path.join(ROOT, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }); };
  for (const r of Object.keys(ROLES)) {
    fs.writeFileSync(path.join(__dirname, `icon-${r}.svg`), svg(r));
    await out(svg(r), 192, `icon-${r}-192.png`); await out(svg(r), 512, `icon-${r}-512.png`);
    await out(svg(r, { maskable: true }), 512, `icon-${r}-maskable-512.png`); await out(svg(r), 180, `apple-touch-icon-${r}.png`);
  }
  await out(svg('customer'), 192, 'icon-192.png'); await out(svg('customer'), 512, 'icon-512.png'); await out(svg('customer'), 180, 'apple-touch-icon.png');
  fs.writeFileSync(path.join(ROOT, 'favicon.svg'), svg('customer'));
  await b.close(); console.log('ikon dijana');
})();
