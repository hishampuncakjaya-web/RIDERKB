/* 🆘 SOS Rider melalui pelayan. Sebelum ini app menulis terus ke reports/ tanpa uid (ditolak oleh Rules) dan Admin hanya nampak jika halaman Admin terbuka.
   Kini: rekod disimpan oleh pelayan, kemudian Admin dimaklumkan melalui notis telefon + WhatsApp. Tiada pesanan atau wang diubah. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);

module.exports = (db, requireAuth, deps) => {
  const now = deps.now || Date.now;
  const val = async (p) => (await db.ref(p).once('value')).val();
  /** data: { orderId?, lat?, lng? } */
  return async (req) => {
    const uid = requireAuth(req), d = req.data || {}, r = await val('riders/' + uid);
    if (!r) throw new HttpsError('permission-denied', 'Akaun Rider tidak ditemui.');
    const id = /^[A-Za-z0-9_-]{1,128}$/.test(String(d.orderId || '')) ? String(d.orderId) : null, o = id ? await val('orders/' + id) : null;
    const milik = o && o.riderUid === uid ? o : null, t = now();
    const la = Number(d.lat), ln = Number(d.lng), loc = d.lat != null && d.lng != null && Math.abs(la) <= 90 && Math.abs(ln) <= 180 ? { lat: +la.toFixed(6), lng: +ln.toFixed(6) } : null;
    /* Tekan berulang dalam 20 saat = satu SOS, kecuali kali ini membawa lokasi yang tiada sebelum ini. Slot dilepaskan jika simpanan gagal. */
    const k = 'ratelimit/sos_' + uid, lama = await val(k);
    if (lama && t - Number(lama.at || 0) < 20e3 && (lama.loc || !loc)) return { ok: true, sudah: true };
    await db.ref('reports').push({ t, uid, type: 'sos', from: 'rider', orderId: milik ? id : null, ref: milik ? s(o.ref || id, 40) : '', name: s(r.name, 80), phone: s(r.phone, 24), msg: '🆘 SOS rider', loc });
    await db.ref(k).set({ at: t, loc: !!loc }).catch(() => {});
    let maklum = null;
    try {
      maklum = await deps.push.toAdmins({ title: '🆘 SOS RIDER: perlu bantuan segera', body: s(r.name, 40) + (r.phone ? ' · ' + s(r.phone, 24) : '') + (milik ? ' · #' + s(o.ref || id, 30) : '') + '. Sila hubungi sekarang.',
        url: 'admin.html', tag: 'sos-' + uid, utama: true, tambah: loc ? '📍 https://maps.google.com/?q=' + loc.lat + ',' + loc.lng : '📍 Lokasi tidak dapat dibaca' }, 'sos');
    } catch (e) { console.error('sos notis', e); }
    return { ok: true, dimaklum: !!(maklum && (maklum.sent > 0 || (maklum.wa && maklum.wa.ok))) };
  };
};
