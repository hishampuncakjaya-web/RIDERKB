// Jana logo profil media sosial daripada tanda rasmi MYRIDERKU (skuter), dilukis semula sebagai vektor.
// Guna: NODE_PATH=$(npm root -g) node docs/brand/sosial/jana-logo.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const D = __dirname;
const KERETA = [ // bahagian merah: topi, kotak + garis laju, badan skuter
  'M117.7 44.7C115 39.5 110.5 36 104.8 36C98.2 36 93 41.5 93 48.8C93 54.5 97.5 58 102.5 59.3C105.5 60 107.5 60.6 110 60.6C113 60.6 115 57.5 115 54.6C115 53.6 114.4 53.1 113.4 53.1H110.5C108.7 53.1 107.2 51 107.2 49C107.2 46.8 108.4 45.2 110 45.2H113.5C115 45.6 116.5 45.7 117.7 44.7Z',
  'M45.5 62H76C77.3 62 78 62.7 78 64V95C78 96.3 77.3 97 76 97H43.5C40.5 96 38.6 92.5 38.6 89V87.6C38.6 86.6 39.2 86 40.2 86H53.6C54.9 86 55.6 85.2 55.6 84V82.8C55.6 81.6 54.9 80.8 53.6 80.8H23.9C22.7 80.8 21.8 79.9 21.8 78.7C21.8 77.5 22.7 76.6 23.9 76.6H57C58.3 76.6 59 75.8 59 74.6V72.8C59 71.6 58.3 70.8 57 70.8H35.8C34.9 70.8 34.5 70.2 34.6 69.3C34.9 67.4 36 65.9 37.8 65.9H40.6C41.4 65.9 41.9 65.6 42.4 65L44 62.9C44.4 62.3 44.8 62 45.5 62Z',
  'M44.8 111.7H51.5C52.4 111.7 52.7 112.3 52.3 113L50.8 115.1C50.4 115.8 49.9 116.1 49.1 116.1H44.8C43.6 116.1 42.7 115.1 42.7 113.9C42.7 112.7 43.6 111.7 44.8 111.7Z',
  'M26.2 122.5H42C43.2 122.5 44.1 123.5 44.1 124.7C44.1 125.9 43.2 126.9 42 126.9H26.2C25 126.9 24.1 125.9 24.1 124.7C24.1 123.5 25 122.5 26.2 122.5Z',
  'M62 108H98.2C99.6 108 100.2 108.8 100.1 110.2C99.9 116 95.8 118.5 95.8 124.6C95.8 129 98.3 132.2 102 132.2H122.5C124.5 132.2 125.8 131.4 127 130C132.3 124 134.3 116.5 134.3 109C134.3 101 131 94.5 128.6 88C128 86 128.5 84.5 127.9 83.3L127 82C126.8 81.6 126.9 81.2 127.3 80.9C131 77.6 136 75.8 141.8 75.8C143.2 75.8 144 76.6 144 78V87.2C144 88.6 143.2 89.2 141.8 89.2L138.3 89.6C136.8 89.8 136.4 90.7 137.2 92C141 98.4 147 102.5 147.3 111.9C155.5 111.6 164 114.5 168 121.6C168.5 122.6 168 123.2 166.9 123.1C160 122.4 154.5 122 149.5 124.4C143.5 127.4 138 132.5 132.5 137.2C131.3 138.3 130.3 138.9 128.6 138.9H42.8C41.4 138.9 40.9 137.8 41.5 136.4L50.5 117.6C53.2 111.5 57 108 62 108Z'];
const RIDER = [ // bahagian maroon: rider, tempat duduk, tayar
  'M98 59.4C102.8 59.4 105.4 62.6 107.6 66.6L111.4 74C112.3 75.8 113.5 76.9 115.5 77.4L122.5 79C125 79.6 126.3 81.6 126.3 84C126.3 86.6 124.7 88.1 122.3 87.9L112 86.5C109.5 86.2 107.8 85.3 106.3 83.5L101.4 78.6L100.3 92.3C100.2 93.4 100.7 94 101.8 94.1L114.3 96.3C119 97.2 121.7 100.3 121.3 105.2L116.6 127.3C116.3 128.6 115.6 129.2 114.3 129.2H108.6C107.1 129.2 106.4 128.3 106.6 126.9L110 107.4C97 105.5 70 105 53.2 106.2C50.8 106.4 49.6 104.6 49.6 102.6C49.6 100.8 50.6 99.7 52.4 99.7H76C80 99.7 83.5 100 87 101C83.5 97.6 81.9 93.5 82.2 88.6L88.2 67.5C89.8 62.4 93.4 59.4 98 59.4Z',
  'M49 140.6H56.8C58.6 145.2 62 147.7 66.2 147.7C70.4 147.7 73.6 145.6 75.6 141.3H84.2C81.2 150.6 74.6 156 66.4 156C57.6 156 51 150 49 140.6Z',
  'M145.6 130.8C143.6 133.4 143.6 141 145.6 143.4C147.4 146.3 150.2 147.8 153.4 147.8C158.6 147.8 162.6 143.7 162.6 138.6C162.6 133.4 158.8 129.8 153.6 129.8C152 129.8 150.6 129.7 149 129.3C151.4 126.4 155 124.8 158.6 124.8C165.2 124.8 170.2 131 170.2 138.4C170.2 148 163 155.6 153.6 155.6C144.4 155.6 137.2 148.6 136.4 139.2C136.3 138.2 136.7 137.5 137.5 136.9Z'];
const tanda = (k, r) => KERETA.map(d => `<path fill="${k}" d="${d}"/>`).join('') + RIDER.map(d => `<path fill="${r}" d="${d}"/>`).join('');
const fon = 'data:font/woff2;base64,' + fs.readFileSync(path.join(D, 'montserrat-latin-700-normal.woff2')).toString('base64');
const teks = v => `<style>@font-face{font-family:M;src:url(${fon});font-weight:700}</style><svg style="position:absolute;left:0;top:0" width="1080" height="1080"><text x="540" y="${v.ny}" text-anchor="middle" textLength="${v.nama}" font-family="M" font-weight="700" font-size="116" fill="${v.n1}">MY<tspan fill="${v.n2}">RIDER</tspan>KU</text></svg>`;
const halaman = v => `<body style="margin:0;width:1080px;height:1080px;position:relative;overflow:hidden;background:${v.bg}"><svg style="position:absolute;left:${v.x}px;top:${v.y}px" width="${v.w}" viewBox="18 32 156 128">${tanda(v.k, v.r)}</svg>${teks(v)}</body>`;
const V = {
  'myriderku-profil-merah': { bg: 'radial-gradient(circle at 50% 38%,#EC2B40 0%,#D3122A 48%,#A50B1F 100%)', k: '#fff', r: '#3A060D', x: 210, y: 175, w: 660, nama: 720, ny: 868, n1: '#fff', n2: '#fff' },
  'myriderku-profil-putih': { bg: '#fff', k: '#D3122A', r: '#4A0B13', x: 210, y: 175, w: 660, nama: 720, ny: 868, n1: '#4A0B13', n2: '#D3122A' }
};
(async () => {
  fs.writeFileSync(path.join(D, 'myriderku-tanda.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 32 156 128">${tanda('#D3122A', '#4A0B13')}</svg>`);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  for (const n in V) { await p.setContent(halaman(V[n])); await p.evaluate(() => document.fonts.load('700 116px M')); await p.waitForTimeout(150); await p.screenshot({ path: path.join(D, n + '.png') }); }
  await b.close();
})();
