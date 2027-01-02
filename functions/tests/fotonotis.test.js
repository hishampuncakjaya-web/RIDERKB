/* Notis foto profil: Admin diberitahu bila Rider hantar; Rider diberitahu keputusan; kegagalan notis tidak menggagalkan foto. DB tiruan dalam ingatan. */
'use strict';
const D = { riders: { RIDER0001: { name: 'ALI', approved: true } }, vendors: { VEND00001: { approved: true } } };
const at = (p) => p.split('/').reduce((o, k) => (o == null ? o : o[k]), D);
const put = (p, v) => { const k = p.split('/'), z = k.pop(); let o = D; for (const x of k) o = o[x] = o[x] || {}; if (v == null) delete o[z]; else o[z] = v; };
const db = { ref: (p) => ({ once: async () => ({ val: () => (at(p) === undefined ? null : at(p)) }), set: async (v) => put(p, v), remove: async () => put(p, null), update: async (v) => put(p, Object.assign({}, at(p), v)), transaction: async (f) => { const n = f(at(p)); if (n === undefined) return { committed: false }; put(p, n); return { committed: true }; } }) };
let L = [], rosak = false, id = 0;
const kirim = (k) => async (...a) => { if (rosak) throw new Error('fcm'); L.push([k, ...a]); return { sent: 1 }; };
const { api } = require('../fotoprofil')(db, { requireAuth: (r) => r.auth.uid, isAdmin: (r) => !!r.auth.adm, feat: { isOn: async () => true }, media: { ready: () => true, upTo: async () => ({ url: 'https://x/' + (++id), publicId: 'p' + id }), destroyId: async () => {} }, push: { toAdmins: kirim('admin'), toUser: kirim('rider') } });
const call = (uid, data, adm) => { L = []; return api({ auth: { uid, adm }, data }); };
let gagal = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) gagal++; };
(async () => {
  await call('RIDER0001', { op: 'hantar', image: 'x' });
  ok('Rider hantar → satu notis Admin dengan pautan terus ke senarai foto', L.length === 1 && L[0][0] === 'admin' && L[0][1].url === 'admin.html?tab=rider&foto=1' && /ALI/.test(L[0][1].body));
  await call('ADMIN0001', { op: 'putus', uid: 'RIDER0001', lulus: true }, true);
  ok('Lulus → notis kepada Rider itu sahaja', L.length === 1 && L[0][0] === 'rider' && L[0][1] === 'RIDER0001' && /diluluskan/.test(L[0][3].title));
  await call('RIDER0001', { op: 'hantar', image: 'x' });
  await call('ADMIN0001', { op: 'putus', uid: 'RIDER0001', lulus: false, sebab: 'Wajah kabur' }, true);
  ok('Tolak → Rider nampak sebab', L.length === 1 && L[0][3].body === 'Wajah kabur');
  await call('VEND00001', { op: 'hantar', role: 'vendor', image: 'x' }); ok('Logo kedai (terus lulus) → tiada notis semakan', L.length === 0);
  await call('ADMIN0001', { op: 'hantar', uid: 'RIDER0001', image: 'x' }, true); ok('Admin muat naik sendiri → tiada notis kepada diri', L.length === 0);
  rosak = true; const r = await call('RIDER0001', { op: 'hantar', image: 'x' }); ok('Notis gagal → foto tetap diterima', r.ok && D.fotoProfil.RIDER0001.status === 'menunggu');
  process.exit(gagal ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
