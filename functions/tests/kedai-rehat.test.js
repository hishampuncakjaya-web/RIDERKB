/* Halaman kedai & kawasan: warna zamrud + nota jujur di luar Waktu Operasi. Tiada rangkaian, tiada produksi. */
'use strict';
let p = 0, n = 0; const ok = (c, m) => { n++; if (c) p++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const s = { name: 'KEDAI UJI', cat: 'Makanan', addr: 'Wakaf Bharu', open: true }, D = { 'vshops/KedaiUji1': s, vshops: { KedaiUji1: s }, 'vmenu/KedaiUji1': { a: { n: 'Nasi', p: 5 } } };
const db = { ref: (r) => ({ once: async () => ({ val: () => (r in D ? D[r] : null), exists: () => r in D }) }) };
const jalan = async (f, query) => { const r = { set() { return r; }, status(c) { r.c = c; return r; }, send(b) { r.b = b; return r; } }; await f({ headers: { host: 'kedai.myriderku.com' }, query }, r); return r; };
const J = '7.00 pagi – 7.00 malam', KES = { malam: async () => ({ on: true, buka: false, label: J }), siang: async () => ({ on: true, buka: true, label: J }), mati: async () => ({ on: false, buka: true }), ralat: async () => { throw new Error('x'); }, tiada: undefined };
(async () => {
  for (const [nama, operasi] of Object.entries(KES)) {
    const o = { landing: 'https://myriderku.com/', env: {}, operasi }, k = require('../kawasan')(db, o), q = require('../seo')(db, o);
    for (const [hal, r] of [['kedai', await jalan(q.shopPage, { k: 'KedaiUji1' })], ['senarai', await jalan(k.areaPage, {})], ['kawasan', await jalan(k.areaPage, { a: 'wakaf-bharu' })]]) {
      const nota = /Rider sedang berehat/.test(r.b) && r.b.includes(J);
      ok(r.c === 200 && (nama === 'malam' ? nota : !/berehat/.test(r.b)), hal + ' · ' + nama + (nama === 'malam' ? ': nota rehat keluar' : ': tiada nota'));
      if (nama === 'malam') { ok(!/C8102E|E8333F|9B0D1B|7A0A16/i.test(r.b) && /0D5A3B/.test(r.b), hal + ': hijau zamrud, tiada merah'); if (process.env.SIMPAN) require('fs').writeFileSync(process.env.SIMPAN + '/' + hal + '.html', r.b); }
    }
  }
  console.log('JUMLAH KEDAI REHAT: ' + p + '/' + n); process.exit(p === n ? 0 : 1);
})();
