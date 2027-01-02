/* MYRIDERKU — Pusat Kewangan (pelayan sahaja).
   • larasWallet   : pelarasan wallet Rider / Kedai oleh Admin MELALUI lejar (tepat sekali, ada sebab, ada audit).
   • bayarKedai    : bayaran manual jualan online LAMA kepada Kedai (had dikira pelayan, rujukan bank wajib dan unik).
   • adminKewangan : ringkasan kedudukan, penyata bulanan (catatan bergu) dan semakan keseimbangan.
   • harian        : semakan automatik sehari sekali; perubahan wallet di luar lejar dimaklumkan kepada Admin.
   Tiada formula komisen diubah di sini. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const L = require('./lib/ledger'), J = require('./lib/jurnal'), RJ = require('./lib/rujukan'), BK = require('./lib/bakikedai');
const { tx } = require('./lib/tx');
const PERANAN = { rider: 'riders', vendor: 'vendors', mentor: 'pembimbing' }, MYT = 8 * 36e5, DAY = 864e5;
const sen = (n) => Math.round((+n || 0) * 100), txt = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

module.exports = (db, isAdmin, deps) => {
  deps = deps || {};
  const api = {}, val = async (p) => (await db.ref(p).once('value')).val();
  const admin = (req) => { if (!req.auth || !isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };

  api.larasWallet = async (req) => {
    const by = admin(req), d = req.data || {}, role = d.role === 'vendor' ? 'vendor' : 'rider', uid = txt(d.uid || d.riderUid, 128), amount = Number(d.amount), note = txt(d.note, 160) || (d.reqId ? '' : 'Tanpa sebab (app versi lama)');
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid) || !Number.isFinite(amount) || sen(amount) === 0 || Math.abs(amount) > 10000) throw new HttpsError('invalid-argument', 'UID atau jumlah pelarasan tidak sah.');
    if (note.length < 3) throw new HttpsError('invalid-argument', 'Tulis sebab pelarasan (sekurang-kurangnya 3 huruf). Ia disimpan dalam rekod audit.');
    if (!(await db.ref(PERANAN[role] + '/' + uid).once('value')).exists()) throw new HttpsError('not-found', 'Akaun tidak ditemui.');
    const rid = /^[A-Za-z0-9_-]{6,40}$/.test(String(d.reqId || '')) ? d.reqId : Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
    const ref = 'adj_' + rid, id = L.entryId(ref, 'admin_adjust');
    const { created, entry } = await L.postEntry(db, id, { orderId: ref, kind: 'admin_adjust', account: role + ':' + uid, amountSen: sen(amount), status: 'recorded', note, by, applyTo: { path: PERANAN[role] + '/' + uid, field: 'wallet' } });
    if (!created && (entry.account !== role + ':' + uid || entry.amountSen !== sen(amount))) throw new HttpsError('failed-precondition', 'Permintaan ini sudah digunakan untuk pelarasan lain.');
    const r = await L.applyEntry(db, id, by, { minAfterSen: (n) => Math.max(0, sen(n.walletReserved)) });
    const ok = r.applied || r.duplicate || r.reason === 'already-applied';
    await db.ref('adminAudit/' + ref).set({ action: 'laras_wallet', ref: uid, role, amount, note, by, at: Date.now(), logId: id, keadaan: ok ? 'siap' : 'ditolak' });
    if (!ok) throw new HttpsError('failed-precondition', 'Pelarasan gagal; baki tidak boleh kurang daripada jumlah COD yang ditempah.');
    const balance = r.balanceAfter != null ? r.balanceAfter : (+(await val(PERANAN[role] + '/' + uid + '/wallet')) || 0);
    return { ok: true, balance };
  };

  /** Jualan online lama yang masih perlu dibayar secara manual. */
  async function hutangKedai(v) {
    const [o, p] = await Promise.all([val('vorders/' + v), val('vpayouts/' + v)]);
    return BK.kira(Object.values(o || {}), Math.max(0, ...Object.values(p || {}).map((x) => +x.upto || 0)));
  }
  api.bayarKedai = async (req) => {
    const by = admin(req), d = req.data || {}, v = txt(d.vendorUid, 128), nr = RJ.norm(d.reference), reference = txt(d.reference, 60), amount = Math.round(Number(d.amount) * 100) / 100;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.');
    if (d.op === 'semak') return { ok: true, ...(await hutangKedai(v)) };
    if (nr.length < 4) throw new HttpsError('invalid-argument', 'Masukkan no. rujukan pindahan bank (sekurang-kurangnya 4 aksara).');
    if (!(amount > 0)) throw new HttpsError('invalid-argument', 'Jumlah tidak sah.');
    const key = 'vp_' + nr, kunci = db.ref('vpayKunci/' + v), tk = crypto.randomBytes(6).toString('hex'); let dapat = false;
    await tx(kunci, (k) => { dapat = !(k && Date.now() - (+k.at || 0) < 90e3); return dapat ? { k: tk, at: Date.now() } : undefined; });
    if (!dapat) throw new HttpsError('aborted', 'Bayaran kedai ini sedang diproses. Tunggu sebentar.');
    try {
      let rec = await val('vpayouts/' + v + '/' + key);
      if (rec && sen(rec.amt) !== sen(amount)) throw new HttpsError('already-exists', 'Rujukan bank ini sudah direkodkan dengan jumlah lain.');
      if (!rec) {
        const h = await hutangKedai(v);
        if (!h.n) throw new HttpsError('failed-precondition', 'Tiada jualan yang perlu dibayar manual.');
        /* Rekod menutup SEMUA jualan sehingga 'upto', jadi jumlah mesti tepat. */
        if (sen(amount) !== sen(h.net)) throw new HttpsError('failed-precondition', 'Jumlah mesti tepat RM' + h.net.toFixed(2) + ' (semua jualan yang belum dibayar).');
        rec = { amt: amount, t: Date.now(), upto: h.upto, ref: reference, note: txt(d.note, 100) || 'Ruj ' + reference, by };
        await db.ref('vpayouts/' + v + '/' + key).set(rec);
      }
      await L.postEntry(db, L.entryId(key + '_' + v, 'vendor_payout_manual'), { orderId: key, kind: 'vendor_payout_manual', account: 'vendor:' + v, vendorUid: v, amountSen: -sen(amount), status: 'recorded', note: 'Bayaran manual jualan lama · ruj ' + reference });
      await db.ref('adminAudit/' + key + '_' + v).set({ action: 'bayar_kedai', ref: v, amount, note: reference, by, at: Date.now() });
      return { ok: true, amount, upto: rec.upto };
    } finally { await tx(kunci, (k) => (k === null || k.k === tk ? null : undefined)).catch(() => {}); }
  };

  /* ---------- Semakan keseimbangan ---------- */
  const logSen = (l) => Object.values(l || {}).reduce((a, x) => a + sen(x && x.amount), 0);
  /** Beza = baki wallet − semua pergerakan yang direkod. Nilai asas disimpan kali pertama; selepas itu beza mesti kekal. */
  async function semak(now) {
    const [nodR, nodV, nodM, log, asas, led] = await Promise.all([val('riders'), val('vendors'), val('pembimbing'), val('walletLog'), val('imbang/asas'), db.ref('ledger').orderByChild('at').startAt(now - 60 * DAY).once('value').then((s) => s.val() || {})]);
    const nod = { rider: nodR || {}, vendor: nodV || {}, mentor: nodM || {} }, isu = [], tulis = {}, W = {};
    for (const role of Object.keys(PERANAN)) { const w = W[role] = { n: 0, sen: 0, kunciSen: 0, negatif: 0 };
      for (const [uid, x] of Object.entries(nod[role])) {
        if (!x || typeof x !== 'object') continue;
        const baki = sen(x.wallet), gerak = Object.values(x.walletApplied || {}).reduce((a, m) => a + (+(m || {}).a || 0), 0) + (role === 'rider' ? logSen((log || {})[uid]) : 0), beza = baki - gerak;
        if (baki) w.n++; w.sen += baki; w.kunciSen += sen(x.walletReserved); if (baki < 0) w.negatif += -baki;
        const a = ((asas || {})[role] || {})[uid];
        if (a === undefined) { if (beza) tulis[role + '/' + uid] = beza; }                     // belum pernah dilihat: 0 tidak disimpan
        else if (+a !== beza) { isu.push({ k: role + '_' + uid, role, uid, text: 'Baki wallet berubah RM' + ((beza - a) / 100).toFixed(2) + ' tanpa rekod lejar' }); }
        if (a === undefined && asas && beza) { isu.push({ k: role + '_' + uid, role, uid, text: 'Baki wallet RM' + (beza / 100).toFixed(2) + ' tanpa rekod lejar' }); delete tulis[role + '/' + uid]; }
      } }
    for (const [id, e] of Object.entries(led)) {                                                 // tanda wallet hilang / tidak sepadan
      if (!e || e.status !== 'applied' || !e.applyTo) continue; const [p, uid] = String(e.applyTo.path).split('/'), role = Object.keys(PERANAN).find((r) => PERANAN[r] === p), x = role && nod[role][uid];
      if (x && !(x.walletApplied && x.walletApplied[id] && +x.walletApplied[id].a === +e.amountSen)) isu.push({ k: 'led_' + id, role, uid, text: 'Entri lejar ' + e.kind + ' RM' + (e.amountSen / 100).toFixed(2) + ' tiada pada wallet' });
    }
    return { isu, tulis, pertama: !asas, W };
  }
  async function kedudukan(now, W) {
    const [wd, rq, led] = await Promise.all([val('withdrawals'), val('refundQueue'), db.ref('ledger').orderByChild('status').equalTo('pending').once('value').then((s) => s.val() || {})]);
    const jum = (o, f, g) => Object.values(o || {}).filter((x) => x && f(x)).reduce((a, x) => { a.n++; a.sen += g(x); return a; }, { n: 0, sen: 0 });
    return { wallet: W, pengeluaran: jum(wd, (x) => ['requested', 'approved'].includes(x.status), (x) => +x.netSen || +x.amountSen || 0), pulangan: jum(rq, (x) => x.state === 'needed', (x) => (+x.amountSen || 0) - (+x.refundedSen || 0)), ganjaran: jum(led, (x) => /^mentor_/.test(x.kind || ''), (x) => +x.amountSen || 0), at: now };
  }
  /** Sehari sekali (cron). Tidak menukar mana-mana baki. */
  api.harian = async (now, paksa) => {
    now = now || Date.now(); const hari = new Date(now + MYT).toISOString().slice(0, 10); let giliran = false;
    await tx(db.ref('imbang/hari'), (h) => { giliran = paksa || h !== hari; return giliran ? hari : undefined; });
    if (!giliran) return { skipped: true };
    const s = await semak(now), K = await kedudukan(now, s.W), isu = s.isu.slice(0, 100);
    if (s.pertama) await db.ref('imbang/asas').set(Object.assign({ mula: now }, Object.keys(s.tulis).reduce((a, k) => { const [r, u] = k.split('/'); (a[r] = a[r] || {})[u] = s.tulis[k]; return a; }, {})));
    const dulu = (await val('imbang/isu')) || {}, kini = Object.fromEntries(isu.map((x) => [x.k.replace(/[.#$/[\]]/g, '_'), Object.assign({ at: (dulu[x.k] || {}).at || now }, x)]));
    await db.ref('imbang').update({ isu: Object.keys(kini).length ? kini : null, akhir: { at: now, n: s.isu.length, ...K } });
    const baharu = Object.keys(kini).filter((k) => !dulu[k]).length;
    if (baharu && deps.push) await deps.push({ title: '🧮 Semakan wang harian', body: baharu + ' perkara perlu disemak: baki wallet tidak sepadan dengan lejar.', url: 'admin-kewangan.html#pkCard', tag: 'imbang-' + hari }).catch(() => {});
    return { ok: true, isu: s.isu.length, baharu };
  };

  api.adminKewangan = async (req) => {
    const by = admin(req), d = req.data || {}, op = String(d.op || 'ringkasan'), now = Date.now();
    if (op === 'semak') { const r = await api.harian(now, true); return { ok: true, ...r, akhir: await val('imbang/akhir'), isu: Object.values((await val('imbang/isu')) || {}) }; }
    if (op === 'sahkan') {   // Admin sudah menyiasat satu beza: jadikan asas baharu, dengan sebab
      const k = txt(d.k, 200), sebab = txt(d.sebab, 200), x = await val('imbang/isu/' + k.replace(/[.#$/[\]]/g, '_')); if (!x) throw new HttpsError('not-found', 'Rekod tidak ditemui.');
      if (sebab.length < 8) throw new HttpsError('invalid-argument', 'Tulis hasil siasatan (sekurang-kurangnya 8 aksara).');
      if (/^led_/.test(k)) throw new HttpsError('failed-precondition', 'Beza ini berkaitan entri lejar dan tidak boleh diketepikan. Semak pesanan berkenaan.');
      const n = (await val(PERANAN[x.role] + '/' + x.uid)) || {}, beza = sen(n.wallet) - Object.values(n.walletApplied || {}).reduce((a, m) => a + (+(m || {}).a || 0), 0) - (x.role === 'rider' ? logSen(await val('walletLog/' + x.uid)) : 0);
      await db.ref('imbang/asas/' + x.role + '/' + x.uid).set(beza); await db.ref('imbang/isu/' + x.k).remove();
      await db.ref('adminAudit').push({ action: 'imbang_sahkan', ref: x.uid, note: x.text + ' · ' + sebab, by, at: now });
      return { ok: true };
    }
    if (op === 'ringkasan') { const a = await val('imbang/akhir'); return { ok: true, akhir: a, isu: Object.values((await val('imbang/isu')) || {}) }; }
    if (op === 'penyata') {
      const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(d.bulan || new Date(now + MYT).toISOString().slice(0, 7))); if (!m) throw new HttpsError('invalid-argument', 'Bulan tidak sah.');
      const dari = Date.UTC(+m[1], +m[2] - 1, 1) - MYT, hingga = Date.UTC(+m[1], +m[2], 1) - MYT - 1;
      const semua = await db.ref('ledger').orderByChild('at').endAt(hingga).once('value').then((s) => s.val() || {}), bln = Object.fromEntries(Object.entries(semua).filter(([, e]) => +e.at >= dari));
      const b = J.ringkas(bln), k = J.ringkas(semua), baris = (r, t) => Object.entries(J.AKAUN).filter(([, a]) => t.includes(a[1])).map(([x, a]) => ({ k: x, nama: a[0], jenis: a[1], sen: r.baki[x] }));
      return { ok: true, bulan: m[0], n: b.n, hasil: b.hasil, kos: b.kos, untung: b.untung, untungRugi: baris(b, ['hasil', 'kos']), kedudukan: baris(k, ['aset', 'liabiliti']), debit: b.debit, kredit: b.kredit, seimbang: b.seimbang && k.seimbang, asing: Object.assign({}, k.asing) };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  return api;
};
