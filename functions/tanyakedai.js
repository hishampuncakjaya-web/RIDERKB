/* 🔔 Tanya Kedai: pesanan kedai belum diterima → pelanggan boleh Ingatkan (push kepada Vendor), dan selepas 5 minit
   boleh Call/WhatsApp JIKA Vendor setuju. Nombor hanya diberi kepada pemilik pesanan yang masih menunggu.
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
    if (d.op === 'izin') {   // Vendor: setuju / tarik balik dihubungi
      if (!(await val('vshops/' + uid + '/name'))) return { ok: true, on: false };
      if (typeof d.set === 'boolean') await db.ref('tanyaKedai/izin/' + uid).set(d.set ? true : null);
      return { ok: true, on: true, izin: (await val('tanyaKedai/izin/' + uid)) === true };
    }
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
      const p = await push.toUser(v, ['vendor'], { title: '🔔 Ada pelanggan tertunggu anda 🤍', body: 'Pesanan #' + String(o.ref || '').slice(0, 20) + ' belum diterima. Lama menunggu, rezeki boleh terlepas. Biasa bila sibuk. Tekan untuk terima sekarang 👉', url: 'vendor.html', tag: 'tanya-' + id });
      if (!p || !p.sent) { await db.ref('tanyaKedai/ingat/' + id).set(rec.n ? rec : null); return { ok: true, on: true, menunggu: true, dihantar: false, sebab: 'tiada-notis' }; }
      return { ok: true, on: true, menunggu: true, dihantar: true, baki: HAD - (t.snapshot.val() || {}).n };
    }
    let tel = null;
    if (umur >= TELEFON_DARI && (await val('tanyaKedai/izin/' + v)) === true) {
      const p = String((await val('vendors/' + v + '/phone')) || '').replace(/\D/g, '').replace(/^0/, '60');
      if (/^60\d{8,11}$/.test(p)) tel = p;
    }
    return { ok: true, on: true, menunggu: true, baki: Math.max(0, HAD - (rec.n || 0)), tel };
  };
  return { api };
};
