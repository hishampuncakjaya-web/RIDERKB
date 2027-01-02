/* Ujian 📖 bacaan pesanan jimat — Firebase Emulator (projek demo-*, TIADA produksi). Bacaan pantas MESTI sama hasilnya dengan bacaan penuh. */
'use strict';
const PROJECT = 'demo-myriderku', DBHOST = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000';
process.env.GCLOUD_PROJECT = PROJECT;
const { initializeApp } = require('firebase-admin/app'); initializeApp({ projectId: PROJECT, databaseURL: `http://${DBHOST}?ns=${PROJECT}` });
const db = require('firebase-admin/database').getDatabase();
const baca = require('../lib/baca');
const results = [], DAY = 864e5, now = Date.now();
const T = async (n, f) => { try { await f(); results.push(['PASS', n]); } catch (e) { results.push(['FAIL', n, String(e.stack || e).split('\n').slice(0, 3).join(' | ')]); } };
const expect = (c, m) => { if (!c) throw new Error(m); };
const val = async (p) => (await db.ref(p).once('value')).val();
let b = 7; const rnd = () => (b = (b * 48271) % 2147483647) / 2147483647, pilih = (a) => a[Math.floor(rnd() * a.length)];
const ST = ['baru', 'diterima', 'diambil', 'jadual', 'semakan_admin', 'pelik', 'zzz', 'aaa', 'selesaix', 'batalx', null, 5, ...baca.FINAL, 'selesai', 'selesai', 'selesai', 'batal'];
(async () => {
  const rl = await fetch(`http://${DBHOST}/.settings/rules.json?ns=${PROJECT}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: require('fs').readFileSync(process.env.RULES_FAIL || __dirname + '/../../database.rules.json') });
  if (!rl.ok) throw new Error('rules ' + rl.status + ' ' + (await rl.text()));   // indeks sebenar, supaya julat dinilai oleh pelayan seperti LIVE
  await db.ref().set(null);
  const orders = {}, vorders = {}, riders = {}, vendors = {};
  for (let i = 0; i < 12; i++) { riders['R' + i] = { name: 'R' + i, approved: true, online: pilih([true, false, 'true', null]), wallet: 50, walletReserved: pilih([0, 10, 25]) }; vendors['V' + i] = { shop: 'V' + i, approved: true, walletReserved: pilih([0, 5]) }; }
  for (let i = 0; i < 900; i++) {
    const c = rnd() < 0.05 ? null : now - Math.floor(rnd() * 200) * DAY - 7 * 3600e3, o = { ref: 'O' + i, status: pilih(ST), createdAt: c, price: 8, customerUid: 'C1' };
    if (rnd() < 0.5) { o.riderUid = pilih(Object.keys(riders)); o.walletReservedBy = o.riderUid; o.walletReservedAmount = 5; if (rnd() < 0.5) o.walletReservationReleased = true; }
    if (o.status === 'selesai') { o.t = { selesai: (c || now - 90 * DAY) + 36e5 }; if (rnd() < 0.1) o.settleHold = { at: o.t.selesai }; else if (rnd() < 0.7) o.settlement = { version: 2, autoApplied: true, at: rnd() < 0.1 ? now - 3 * DAY : o.t.selesai }; }
    if (rnd() < 0.05) o.cashIssue = { at: now - 2 * DAY, due: 5 };
    if (rnd() < 0.05) Object.assign(o, { payHold: true, status: 'baru', payment: { status: 'proof_submitted', amountDue: 9, proof: { at: now - 2 * DAY } } });
    orders['o' + i] = o;
    const w = { ref: 'K' + i, status: pilih(ST), createdAt: rnd() < 0.05 ? null : now - Math.floor(rnd() * 200) * DAY - 13 * 3600e3, total: 9, customerUid: 'C1' };
    if (rnd() < 0.3) w.vLock = 5; if (rnd() < 0.2) Object.assign(w, { payHold: true, payment: { status: 'proof_submitted', amountDue: 9 } }); if (w.status === 'selesai') w.t = { selesai: (w.createdAt || now - 90 * DAY) };
    const v = pilih(Object.keys(vendors).concat('YATIM')); (vorders[v] = vorders[v] || {})['k' + i] = w;
  }
  await db.ref().update({ orders, vorders, riders, vendors });
  const ledger = {}; const Lg = require('../lib/ledger');
  for (const [id, o] of Object.entries(orders)) if (o.settlement && o.settlement.at > now - 50 * DAY && rnd() < 0.3) ledger[Lg.entryId(id, 'rider_earning')] = { kind: 'rider_earning', applyTo: 'x', status: 'recorded', at: o.settlement.at, orderId: id };
  await db.ref('ledger').set(ledger);

  await T('belumFinal = semua status selain yang muktamad (termasuk kosong, nombor & status pelik)', async () => {
    const a = Object.keys(await baca.belumFinal(db)).sort(), p = Object.keys(await val('orders')).filter((id) => !baca.FINAL.includes(orders[id].status)).sort();
    expect(a.length > 200 && JSON.stringify(a) === JSON.stringify(p), a.length + ' ≠ ' + p.length);
  });
  const pj = require('../penjaga')(db, () => 'A1', () => true, { feat: { isOn: async () => true }, push: { toAdmins: async () => ({}), toUser: async () => ({}) } });
  const ov = require('../adminpro')(db, () => true, {});
  let penuh, ovPenuh;
  const kunciI = (L) => JSON.stringify(L.map((x) => [x.key, x.at, x.amount || 0, x.text]).sort());
  const nilai = (r) => JSON.stringify({ k: r.kpi, s: r.series, a: (r.actions || []).map((x) => [x.k, x.n]), r: (r.recent || []).length });
  await T('Tiada ingatan → bacaan penuh seperti dahulu, tiada tulisan oleh bacaan biasa', async () => { penuh = kunciI(await pj.scan(now)); ovPenuh = nilai(await ov.adminOverview({ auth: { uid: 'A1' } })); expect((await val('penjaga/lama')) === null && ovPenuh.length > 500, 'lama'); });
  await T('Imbasan penuh harian menulis ingatan kes lama', async () => { await pj.scan(now, true, true); const m = await val('penjaga/lama'); expect(Object.keys(m.o).length > 5 && Object.keys(m.v).length > 5, JSON.stringify(m).slice(0, 80)); });
  await T('Penjaga: imbasan pantas SAMA dengan imbasan penuh (setiap perkara, jumlah & masa)', async () => { const c = kunciI(await pj.scan(now)); expect(JSON.parse(c).length > 100 && c === penuh, JSON.parse(c).length + ' ≠ ' + JSON.parse(penuh).length); });
  await T('Imbasan pantas 35 jam kemudian masih SAMA dengan penuh', async () => { const t = now + 35 * 36e5, c = kunciI(await pj.scan(t)); expect(c === kunciI(await pj.scan(t, false, true)), 'beza'); });
  await T('Admin Pro: angka, graf & senarai tindakan SAMA', async () => { const c = nilai(await ov.adminOverview({ auth: { uid: 'A1' } })); const A = JSON.parse(c), B = JSON.parse(ovPenuh), beza = []; for (const g of ['k', 's', 'a']) for (const i in B[g]) if (JSON.stringify(A[g][i]) !== JSON.stringify(B[g][i])) beza.push(g + '.' + i + ' ' + JSON.stringify(A[g][i]) + ' ≠ ' + JSON.stringify(B[g][i])); expect(c === ovPenuh, beza.join(' ; ') + ' r ' + A.r + '/' + B.r); });
  await T('Bacaan pantas benar-benar membaca kurang', async () => { const m = await baca.segar(db, now), a = await baca.pesanan(db, now - 60 * DAY, m); expect(Object.keys(a).length < 800, Object.keys(a).length); console.log('pesanan dibaca', Object.keys(a).length, '/ 900'); });
  await T('Ingatan basi (> 36 jam) → kembali kepada bacaan penuh', async () => { expect((await baca.segar(db, now + 37 * 36e5)) === null, 'basi'); });
  await T('Tutup pesanan: senarai tergantung lengkap', async () => { const r = await require('../tutup')(db, {}).senarai(now); expect(r.list.length === 50, r.list.length); });
  await T('Rider online: pertanyaan berindeks sama dengan tapisan asal', async () => { const q = Object.keys((await db.ref('riders').orderByChild('online').equalTo(true).once('value')).val() || {}).sort(), p = Object.keys(riders).filter((u) => riders[u].online === true).sort(); expect(p.length && q.join() === p.join(), q + '≠' + p); });
  const pass = results.filter((r) => r[0] === 'PASS').length;
  results.forEach((r) => console.log(r[0] + '  ' + r[1] + (r[2] ? '\n      ' + r[2] : '')));
  console.log(`\nJUMLAH BACAAN JIMAT: ${pass}/${results.length} PASS (emulator sahaja — bukan bukti LIVE)`); process.exit(pass === results.length ? 0 : 1);
})();
