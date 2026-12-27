const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..', '..'), H = 'index customer customer-shop vendor rider pasar borong servis bazar jana beramai komuniti kedai-dicari jemput cabutan vip pembimbing langganan ebaucar shop'.split(' ');
test('pratonton pautan: enam langkah, seluruh Malaysia, imej wujud', () => {
  A.ok(fs.existsSync(R + '/og-kongsi.jpg'));
  for (const h of H) {
    const s = fs.readFileSync(R + '/' + h + '.html', 'utf8'), g = p => { const m = s.match(new RegExp('property="og:' + p + '" content="([^"]*)"')); return m && m[1]; }, d = g('description');
    A.equal((s.match(/property="og:description"/g) || []).length, 1, h);
    A.ok(g('title') && g('image'), h); A.match(d, /\?.*(ramai|kita semua).*🤍.+(Jom|Tekan|Buka) /i, h);
    A.doesNotMatch(g('title') + d, /Kelantan|Kota Bharu|komisen|RM\d/, h);
  }
});
