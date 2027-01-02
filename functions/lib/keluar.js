/* MYRIDERKU — Keadaan pengeluaran wallet yang tahan gangguan pelayan.
   Aliran: 'preparing' → wang DITAHAN (ledger withdraw_hold = applied) → 'requested' → approved → paid | rejected.
   withdrawKerja/{id} (pelayan sahaja) ditulis SEBELUM langkah wang dan dibuang selepas siap; jika pelayan terputus,
   sambung() menyelesaikan kerja itu tepat sekali. Wang hanya dipulangkan jika ia benar-benar pernah ditahan. */
'use strict';
const L = require('./ledger');
const { tx } = require('./tx');

const WALLET = { rider: 'riders/', vendor: 'vendors/', mentor: 'pembimbing/' };
const TUNGGU = 120e3;                                    // lebih lama daripada had masa fungsi (60 s): jangan ganggu permohonan yang masih berjalan

module.exports = (db) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const K = { WALLET, TUNGGU };
  const jejak = (id) => db.ref('withdrawKerja/' + id);
  const ent = (id, w, sen, kind, x) => Object.assign({ orderId: id, kind, account: w.role + ':' + w.uid, amountSen: sen, status: 'recorded' }, x);
  const kesan = (w) => ({ applyTo: { path: WALLET[w.role] + w.uid, field: 'wallet' } });

  K.mula = (id, uid) => jejak(id).set({ uid, at: Date.now() });
  K.siap = (id) => jejak(id).remove();
  K.wd = (id, w) => ({ ['withdrawals/' + id]: w, ['withdrawKerja/' + id]: { uid: w.uid, at: Date.now() } });

  /** Tolak amaun daripada wallet sekali sahaja. Baki dikunci dan minimum Rider dihormati. */
  K.tahan = async (id, w, by) => {
    const hold = L.entryId(id, 'withdraw_hold');
    const minKeep = w.role === 'rider' ? Number(await val('publicConfig/walletMinCash')) || 0 : 0;
    await L.postEntry(db, hold, ent(id, w, -w.amountSen, 'withdraw_hold', kesan(w)));
    const r = await L.applyEntry(db, hold, by, { minAfterSen: (n) => Math.round((+n.walletReserved || 0) * 100) + Math.round(minKeep * 100) });
    return r.applied || r.duplicate || r.reason === 'already-applied';
  };

  /** Adakah wang benar-benar ditahan? batal=true: jika belum, kunci entri sebagai 'void' supaya ia tidak boleh ditolak kemudian. */
  K.ditahan = async (id, w, batal, by) => {
    const ref = db.ref('ledger/' + L.entryId(id, 'withdraw_hold'));
    let st = ((await ref.once('value')).val() || {}).status || null;
    if (batal && (st === null || st === 'recorded')) {
      const r = await tx(ref, (e) => {
        if (e !== null && e.status !== 'recorded') return;
        return Object.assign(ent(id, w, -w.amountSen, 'withdraw_hold', { at: Date.now() }), e || {}, { status: 'void', voidReason: 'tidak-sempat-ditahan', voidAt: Date.now() });
      });
      st = (r.snapshot.val() || {}).status || null;
    }
    if (st === 'applying') return K.tahan(id, w, by);     // percubaan terputus di tengah jalan: sambung tepat sekali
    return st === 'applied';
  };

  /** Pulangkan amaun ke wallet, HANYA jika ia pernah ditahan. */
  K.lepas = async (id, w, by, note) => {
    if (!(await K.ditahan(id, w, true, by))) return false;
    const back = L.entryId(id, 'withdraw_release');
    await L.postEntry(db, back, ent(id, w, w.amountSen, 'withdraw_release', Object.assign(kesan(w), note ? { note } : {})));
    await L.applyEntry(db, back, by);
    return true;
  };

  /** Rekod bayaran bank dalam lejar (ID tetap: selamat diulang). */
  K.catat = async (id, w) => {
    await L.postEntry(db, L.entryId(id, 'withdraw_paid'), ent(id, w, w.netSen, 'withdraw_paid', { note: 'Dibayar ' + (w.reference || '') + (w.feeSen > 0 ? '; caj RM' + (w.feeSen / 100).toFixed(2) + ' ditanggung pemohon' : '') }));
    if (w.feeSen > 0) await L.postEntry(db, L.entryId(id, 'withdraw_fee'), ent(id, w, w.feeSen, 'withdraw_fee'));   // permohonan lama sahaja
    if (w.kosSen > 0) await L.postEntry(db, L.entryId(id, 'withdraw_cost'), { orderId: id, kind: 'withdraw_cost', account: 'platform', amountSen: -w.kosSen, status: 'recorded', note: 'Kos pindahan bank ditanggung MYRIDERKU' });
  };

  /** Tukar status hanya daripada 'dari'. Pulangkan status muktamad. */
  K.tukar = async (id, dari, ke, x) => {
    const r = await tx(db.ref('withdrawals/' + id), (c) => { if (c === null) return c; if (c.status !== dari) return; return Object.assign(c, { status: ke, [ke + 'At']: Date.now() }, x || {}); });
    return (r.snapshot.val() || {}).status || null;
  };

  /** Sambung satu kerja yang terputus. */
  K.sambung = async (id, now) => {
    let w = await val('withdrawals/' + id);
    if (w && WALLET[w.role]) {
      if (w.status === 'preparing') {
        if (now - (+w.createdAt || 0) < TUNGGU) return 'tunggu';
        if (await K.ditahan(id, w, true, 'sistem')) await K.tukar(id, 'preparing', 'requested');
        else await K.tukar(id, 'preparing', 'rejected', { reason: 'Permohonan terputus sebelum selesai. Baki wallet tidak ditolak.' });
        w = await val('withdrawals/' + id);
      }
      if (w.status === 'rejected') await K.lepas(id, w, 'sistem', w.note || w.reason);
      if (w.status === 'paid') await K.catat(id, w);
    }
    await K.siap(id);
    return w ? w.status : 'tiada';
  };
  K.sambungSemua = async (now, uid) => {
    let n = 0;
    for (const [id, j] of Object.entries((await val('withdrawKerja')) || {})) {
      if (!j || (uid && j.uid !== uid) || now - (+j.at || 0) < TUNGGU) continue;
      try { if ((await K.sambung(id, now)) !== 'tunggu') n++; } catch (e) { console.error('sambung pengeluaran', id, e.message); }
    }
    return n;
  };
  return K;
};
