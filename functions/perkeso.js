/* MYRIDERKU — 🛡️ Caruman PERKESO (SOCSO) Rider. Suis perkesoRider, lalai MATI: tiada apa-apa ditolak selagi MATI.
   • Ditolak daripada pendapatan Rider (tidak termasuk tip) bagi setiap pesanan selesai, dibulatkan ke sen seterusnya.
   • Formula 79/19/2 TIDAK diubah: bahagian MYRIDERKU, Affiliate dan tip kekal. Caruman ialah wang amanah, bukan hasil MYRIDERKU.
   • Tepat sekali: jumlah setiap pesanan ditempah dalam SATU transaksi (had tahunan dikira di situ), kemudian entri lejar ID tetap.
   perkeso/o/<uid>/<tahun> = { sen, upah, n, b:{bulan:{s,u,n}}, o:{orderId: sen} }   sumber jumlah
   perkeso/b/<bulan>/<uid> = { s, u, n }                                             salinan untuk laporan Admin
   perkeso/notis/<bulan>   = tanda mesej awal bulan yang sudah dihantar
   perkeso/bayar/<bulan>   = { sen, r:{rujukan:{sen,at,by}} }                        bayaran kepada PERKESO
   settings/perkeso        = { daftar, mula, kadar, had }   kadar = per sepuluh ribu (125 = 1.25%), had = sen setahun (0 = tiada) */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const L = require('./lib/ledger'), RJ = require('./lib/rujukan');
const { tx } = require('./lib/tx');
const KUNCI = 'perkesoRider', MYT = 8 * 36e5, LALAI = { kadar: 125, had: 15720 }, KIND = 'rider_perkeso', MIN = Date.UTC(2026, 2, 31) - MYT;
const BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;
const NAMA = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], namaBulan = (b) => NAMA[+b.slice(5) - 1] + ' ' + b.slice(0, 4);
const bulanOf = (t) => new Date(t + MYT).toISOString().slice(0, 7);
/** Fungsi tulen: caruman (sen) daripada pendapatan (sen), dibulatkan ke atas. */
const caruman = (sen, kadar) => (sen > 0 && kadar > 0 ? Math.ceil((sen * kadar) / 10000) : 0);

module.exports = (db, auth, isAdmin, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const cfg = async () => Object.assign({}, LALAI, (await val('settings/perkeso')) || {});
  const sedia = async () => { const c = await cfg(); return !!(c.daftar && +c.mula > 0); };
  const admin = (req) => { if (!req.auth || !isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };

  /** Caruman bagi satu pesanan selesai (sen). Selamat diulang dan diputuskan di mana-mana. 0 = tiada potongan. */
  async function tempah(orderId, o, upah) {
    const uid = o.riderUid, t = +((o.t || {}).selesai) || +o.createdAt || 0, bulan = bulanOf(t || Date.now()), ref = db.ref('perkeso/o/' + uid + '/' + bulan.slice(0, 4));
    let sen = (await ref.child('o/' + orderId).once('value')).val();              // sudah ditempah: nilai asal kekal walaupun suis berubah
    if (sen === null) {
      if (!(await deps.isOn(KUNCI))) return 0;
      const c = await cfg(); if (!c.daftar || !(+c.mula > 0) || !t || t < +c.mula) return 0;
      const mahu = caruman(upah, +c.kadar); if (!mahu) return 0;
      await tx(ref, (y) => {
        y = y || { sen: 0, upah: 0, n: 0 }; y.o = y.o || {}; y.b = y.b || {};
        if (y.o[orderId] != null) { sen = +y.o[orderId]; return y; }
        sen = +c.had > 0 ? Math.max(0, Math.min(mahu, +c.had - y.sen)) : mahu;
        const b = y.b[bulan] = y.b[bulan] || { s: 0, u: 0, n: 0 };
        y.o[orderId] = sen; y.sen += sen; y.upah += upah; y.n++; b.s += sen; b.u += upah; b.n++;
        return y;
      });
    }
    const b = await val('perkeso/o/' + uid + '/' + bulan.slice(0, 4) + '/b/' + bulan);
    if (b) await tx(db.ref('perkeso/b/' + bulan + '/' + uid), (x) => (x && +x.n >= +b.n ? x : b));   // salinan laporan: hanya maju
    return +sen || 0;
  }

  const api = { tempah, sedia };
  /** Cron harian: awal bulan → ringkasan kepada setiap Rider + jumlah perlu dibayar kepada Admin; kemudian ingatkan Admin sehingga bayaran direkod.
      Tiada wang digerakkan di sini. Setiap mesej sekali sahaja walaupun cron berulang. */
  api.harian = async (now) => {
    now = now || Date.now(); if (!(await deps.isOn(KUNCI))) return { skipped: true };
    const hari = new Date(now + MYT).getUTCDate(), d0 = new Date(now + MYT), lepas = bulanOf(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), 0) - MYT), nama = namaBulan(lepas);
    const sekali = async (k) => { let g = false; await tx(db.ref('perkeso/notis/' + lepas + '/' + k), (x) => { g = x === null; return g ? now : undefined; }); return g; };
    const senarai = (await val('perkeso/b/' + lepas)) || {}, uids = Object.keys(senarai).filter((u) => +senarai[u].s > 0), jumlah = uids.reduce((a, u) => a + senarai[u].s, 0), baki = jumlah - (+(await val('perkeso/bayar/' + lepas + '/sen')) || 0), out = { rider: 0, admin: false };
    if (!uids.length) return out;
    for (const u of uids) if (await sekali('r_' + u)) { out.rider++; await deps.rider(u, { title: '🛡️ Caruman PERKESO ' + nama, body: 'Caruman anda RM' + (senarai[u].s / 100).toFixed(2) + ' daripada ' + senarai[u].n + ' tugasan. Terima kasih kerana bekerja dengan selamat 🤍', url: 'rider.html?perkeso=1', tag: 'pks-' + lepas }).catch(() => {}); }
    const giliran = [20, 13, 10, 5, 1].find((x) => hari >= x);
    if (baki > 0 && await sekali('a_' + giliran)) { out.admin = true; await deps.admin({ title: '🛡️ Bayar caruman PERKESO ' + nama, body: 'RM' + (baki / 100).toFixed(2) + ' untuk ' + uids.length + ' Rider belum direkod sebagai dibayar. Senarai sudah disediakan.', url: 'admin-kewangan.html?pks=' + lepas + '#pksCard', tag: 'pks-adm-' + lepas }).catch(() => {}); }
    return out;
  };
  /** Rider: caruman sendiri mengikut tahun. */
  api.perkesoSaya = async (req) => {
    const uid = auth(req), th = String((req.data || {}).tahun || bulanOf(Date.now()).slice(0, 4)); if (!/^20\d\d$/.test(th)) throw new HttpsError('invalid-argument', 'Tahun tidak sah.');
    const p = 'perkeso/o/' + uid + '/' + th, [on, c, sen, upah, n, b] = await Promise.all([deps.isOn(KUNCI), cfg(), val(p + '/sen'), val(p + '/upah'), val(p + '/n'), val(p + '/b')]);
    return { ok: true, aktif: on, tahun: +th, mula: +c.mula || 0, had: +c.had || 0, sen: +sen || 0, upah: +upah || 0, n: +n || 0, bulan: Object.entries(b || {}).sort((x, y) => (x[0] < y[0] ? 1 : -1)).map(([k, x]) => ({ bulan: k, sen: x.s, upah: x.u, n: x.n })) };
  };

  api.adminPerkeso = async (req) => {
    const by = admin(req), d = req.data || {}, op = String(d.op || 'bulan'), now = Date.now();
    if (op === 'tetap') {
      const daftar = String(d.daftar || '').trim().slice(0, 40), m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(d.mula || '')), mula = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - MYT : 0, kadar = Math.round(Number(d.kadar) * 100), had = Math.round(Number(d.had) * 100);
      if (!/^[A-Za-z0-9\-\/ ]{4,40}$/.test(daftar)) throw new HttpsError('invalid-argument', 'Masukkan nombor pendaftaran platform daripada PERKESO.');
      if (!(mula >= MIN) || mula > now + 366 * 864e5) throw new HttpsError('invalid-argument', 'Tarikh mula tidak sah.');
      if (!(kadar >= 1 && kadar <= 500)) throw new HttpsError('invalid-argument', 'Kadar mesti antara 0.01% dan 5%.');
      if (!(had >= 0 && had <= 100000)) throw new HttpsError('invalid-argument', 'Had setahun tidak sah.');
      const dulu = await cfg(); await db.ref('settings/perkeso').set({ daftar, mula, kadar, had, by, at: now });
      await db.ref('adminAudit').push({ action: 'perkeso_tetap', ref: daftar, note: 'kadar ' + dulu.kadar + '→' + kadar + ' · had ' + dulu.had + '→' + had + ' · mula ' + d.mula, by, at: now });
      /* Satu langkah: menyimpan pendaftaran terus menghidupkan suis; potongan bermula sendiri pada tarikh mula. */
      if (d.hidup === true) { await db.ref('settings/features/' + KUNCI).set({ on: true, by, at: now }); await db.ref('adminLogs').push({ type: 'feature_flag', feature: KUNCI, to: true, by, at: now }); }
      return { ok: true };
    }
    const bulan = String(d.bulan || bulanOf(now)); if (!BULAN.test(bulan)) throw new HttpsError('invalid-argument', 'Bulan tidak sah.');
    const senarai = (await val('perkeso/b/' + bulan)) || {}, jumlah = Object.values(senarai).reduce((a, x) => a + (+x.s || 0), 0);
    if (op === 'bayar') {
      const nr = RJ.norm(d.reference), sen = Math.round(Number(d.amount) * 100); if (nr.length < 4) throw new HttpsError('invalid-argument', 'Masukkan nombor rujukan bayaran (sekurang-kurangnya 4 aksara).');
      if (!(sen > 0)) throw new HttpsError('invalid-argument', 'Jumlah tidak sah.');
      let salah = '', ada = false;
      await tx(db.ref('perkeso/bayar/' + bulan), (x) => {
        salah = ''; ada = false; x = x || { sen: 0 }; x.r = x.r || {};
        if (x.r[nr]) { ada = true; if (+x.r[nr].sen !== sen) salah = 'Rujukan ini sudah direkodkan dengan jumlah lain.'; return x; }
        if (x.sen + sen > jumlah) { salah = 'Jumlah melebihi baki caruman bulan ini (RM' + ((jumlah - x.sen) / 100).toFixed(2) + ').'; return x.sen ? x : null; }
        x.r[nr] = { sen, at: now, by }; x.sen += sen; return x;
      });
      if (salah) throw new HttpsError('failed-precondition', salah);
      const id = 'pks_' + bulan + '_' + nr;
      await L.postEntry(db, L.entryId(id, 'perkeso_bayar'), { orderId: id, kind: 'perkeso_bayar', account: 'perkeso', amountSen: -sen, status: 'recorded', note: 'Caruman Rider ' + bulan + ' · ruj ' + String(d.reference).trim().slice(0, 60) });
      await db.ref('adminAudit/' + id).set({ action: 'perkeso_bayar', ref: bulan, amount: sen / 100, note: String(d.reference).trim().slice(0, 60), by, at: now });
      return { ok: true, sudahAda: ada };
    }
    if (op !== 'bulan') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    const [c, on, byr] = await Promise.all([cfg(), deps.isOn(KUNCI), val('perkeso/bayar/' + bulan)]), uids = Object.keys(senarai), nama = await Promise.all(uids.map((u) => val('riders/' + u + '/name')));
    return { ok: true, aktif: on, sedia: !!(c.daftar && +c.mula > 0), tetapan: { daftar: c.daftar || '', mula: +c.mula || 0, kadar: c.kadar / 100, had: c.had / 100 }, bulan, jumlah, dibayar: +(byr || {}).sen || 0,
      bayaran: Object.entries((byr || {}).r || {}).map(([k, x]) => ({ ruj: k, sen: x.sen, at: x.at })), riders: uids.map((u, i) => ({ uid: u, nama: String(nama[i] || '').toUpperCase(), sen: senarai[u].s, upah: senarai[u].u, n: senarai[u].n })).sort((a, b) => b.sen - a.sen) };
  };
  return api;
};
Object.assign(module.exports, { caruman, KUNCI, KIND });
