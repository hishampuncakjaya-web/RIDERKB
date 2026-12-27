/* 🔔 Tanya Kedai: pesanan kedai belum diterima → pelanggan boleh Ingatkan (push kepada Vendor), dan selepas 5 minit
   boleh Call/WhatsApp nombor berdaftar kedai (keputusan Pengasas: tiada suis persetujuan, Vendor dimaklumkan dalam app). Nombor hanya diberi kepada pemilik pesanan yang masih menunggu.
   Tidak menyentuh harga, komisen, wallet atau bayaran. Suis Admin `tanyaKedai` (lalai MATI). */
const { HttpsError } = require('firebase-functions/v2/https');
const MIN = 60000, INGAT_DARI = 5 * MIN, TELEFON_DARI = 5 * MIN, SELA = 4 * MIN, HAD = 3;

module.exports = (db, requireAuth, feat, push) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const key = (v) => { const s = String(v || ''); if (!/^[A-Za-z0-9_-]{1,128}$/.test(s)) throw new HttpsError('invalid-argument', 'Permintaan tidak sah.'); return s; };
  const api = {};
  api.tanyaKedai = async (req) => {
    const uid = requireAuth(req), d = req.data || {};
    if (!(await feat.isOn('tanyaKedai'))) return { ok: true, on: false };
    if (d.op === 'vendor') return { ok: true, on: true };   // app Vendor: papar kad notifikasi hanya bila suis hidup
    const v = key(d.vendorUid), id = key(d.orderId), o = await val('vorders/' + v + '/' + id);
    if (!o || o.customerUid !== uid) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
    const umur = Date.now() - Number(o.createdAt || Date.now());
    if (o.status !== 'baru' || o.payHold || o.sched) return { ok: true, on: true, menunggu: false };   // sudah dijawab / belum dibayar / pra-pesanan
    const rec = (await val('tanyaKedai/ingat/' + id)) || {};
    if (d.op === 'ingat') {
      if (umur < INGAT_DARI) throw new HttpsError('failed-precondition', 'Beri kedai sedikit masa lagi ya 🤍 Butang dibuka selepas 5 minit.');
      const now = Date.now();
      const t = await db.ref('tanyaKedai/ingat/' + id).transaction((r) => {
        r = r || { n: 0, at: 0 };
        if (r.n >= HAD || now - r.at < SELA) return;
        return { n: r.n + 1, at: now };
      });
      if (!t.committed) return { ok: true, on: true, menunggu: true, dihantar: false, sebab: (rec.n || 0) >= HAD ? 'had' : 'tunggu' };
      const no = '#' + String(o.ref || '').slice(0, 20), [tajuk, isi] = [   // bergilir: setiap ingatan ayat lain
        ['🔔 Ada pelanggan tertunggu anda 🤍', 'Pesanan ' + no + ' belum diterima. Lama menunggu, rezeki boleh terlepas. Biasa bila sibuk. Tekan untuk terima sekarang 👉'],
        ['👋 Sibuk di dapur ya?', 'Pesanan ' + no + ' masih menunggu. Pelanggan mungkin dah lapar. Semua peniaga pernah terlepas, tekan untuk semak 👉'],
        ['🤍 Pelanggan masih setia menunggu', 'Pesanan ' + no + ' belum dijawab. Sebelum mereka berubah fikiran, tekan untuk terima atau tolak 👉'],
      ][((t.snapshot.val() || {}).n || 1) % 3];
      const p = await push.toUser(v, ['vendor'], { title: tajuk, body: isi, url: 'vendor.html', tag: 'tanya-' + id });
      if (!p || !p.sent) { await db.ref('tanyaKedai/ingat/' + id).set(rec.n ? rec : null); return { ok: true, on: true, menunggu: true, dihantar: false, sebab: 'tiada-notis' }; }
      return { ok: true, on: true, menunggu: true, dihantar: true, baki: HAD - (t.snapshot.val() || {}).n };
    }
    let tel = null;
    if (umur >= TELEFON_DARI) {
      const p = String((await val('vendors/' + v + '/phone')) || '').replace(/\D/g, '').replace(/^0/, '60');
      if (/^60\d{8,11}$/.test(p)) tel = p;
    }
    return { ok: true, on: true, menunggu: true, baki: Math.max(0, HAD - (rec.n || 0)), tel };
  };
  return { api };
};
