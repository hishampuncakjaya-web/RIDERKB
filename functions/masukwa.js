/* MYRIDERKU — 🔑 Masuk Sekali Tekan dari WhatsApp (suis masukWa, lalai MATI; perlukan Bot WhatsApp). Percuma, tiada OTP.
   Bot menghantar pautan tempahan kepada nombor yang memulakan mesej (webhook bertandatangan Meta = nombor sudah terbukti).
   Pautan membawa tiket rawak dalam #m= (bahagian # tidak dihantar ke pelayan web). Tiket: sekali guna, 15 minit, disimpan sebagai cincangan sahaja.
   Hanya membuka akaun PELANGGAN khas WhatsApp (uid "wa_…") yang dicipta di sini. Akaun sedia ada (Google / E-mel), Rider, Vendor dan Admin
   TIDAK PERNAH dibuka melalui tiket: jika nombor sudah disahkan pada akaun lain, pelanggan log masuk seperti biasa.
   Tidak menyentuh harga, wallet, komisen atau bayaran. Nod pelayan sahaja: wa/masuk, wa/masukS, wa/masukX, wa/akaun. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const LUPUT = 15 * 60e3, HAD = 20, LAMA = 180 * 864e5;   // nombor yang lama tidak digunakan mungkin sudah bertukar pemilik → akaun baharu
const RX = /(customer(?:-shop)?\.html\?[^\s#]*\bw=[A-Za-z0-9_-]+[^\s#]*)(?![^\s]*#)/g;
const cincang = (t) => crypto.createHash('sha256').update('mrk-masuk:' + t).digest('hex');
const NOTA = '\n\n🔑 Tekan sahaja, tak perlu kata laluan. Pautan ini untuk BOSS seorang dan tamat dalam 15 minit. Sudah tamat? Taip *PAUTAN*.';
const namaSah = (s) => { const n = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 60); return /^[\p{L}][\p{L}\p{M} .'’@\/-]{2,59}$/u.test(n) ? n.toUpperCase() : ''; };

module.exports = (db, { isOn, txn, buatToken, now }) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const masa = () => (now ? now() : Date.now());
  const sedia = async () => (await isOn('masukWa')) && (await isOn('waBot'));
  const punyaLain = async (phone, sid) => { const [p, a] = await Promise.all([val('customerPhoneIndex/' + phone), val('wa/akaun/' + sid)]); return !!p && p !== (a && a.uid); };

  /** Tambah tiket pada pautan tempahan / kedai dalam mesej bot. Apa-apa masalah → mesej asal (log masuk biasa). */
  async function tampal(txt, waId, sid, name, had) {
    try {
      txt = String(txt || ''); RX.lastIndex = 0;
      if (!RX.test(txt) || !/^60\d{8,11}$/.test(String(waId)) || txt.length + NOTA.length + 50 > (had || 4000) || !(await sedia())) return txt;
      if (await punyaLain(waId, sid) || await val('wa/blok/' + sid)) return txt;
      const t = masa(), h = await txn(db.ref('wa/masukX/' + sid), (v) => (!v || t - v.at > 3600e3 ? { at: t, n: 1 } : v.n >= HAD ? undefined : { at: v.at, n: v.n + 1 }));
      if (!h.committed) return txt;
      const tok = crypto.randomBytes(24).toString('base64url'), k = cincang(tok), lama = (await val('wa/masukS/' + sid)) || {}, upd = {};
      for (const [x, l] of Object.entries(lama)) if (Number(l) < t) { upd['wa/masuk/' + x] = null; upd['wa/masukS/' + sid + '/' + x] = null; }
      upd['wa/masuk/' + k] = { sid, phone: String(waId), name: namaSah(name) || null, luput: t + LUPUT }; upd['wa/masukS/' + sid + '/' + k] = t + LUPUT;
      await db.ref().update(upd); RX.lastIndex = 0;
      return txt.replace(RX, '$1#m=' + tok) + NOTA;
    } catch (e) { console.error('masukWa tampal', e && e.message); return txt; }
  }

  /** Callable tanpa log masuk. semak = papar nombor bertopeng (tiket kekal); masuk = guna tiket sekali & beri token akaun pelanggan. */
  async function api(req) {
    const d = (req && req.data) || {}, tok = String(d.t || ''), op = String(d.op || '');
    if (!['semak', 'masuk'].includes(op)) throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    if (!/^[A-Za-z0-9_-]{32}$/.test(tok)) return { ok: false, sebab: 'tamat' };
    if (!(await sedia())) return { ok: false, sebab: 'tutup' };
    const k = cincang(tok), ref = db.ref('wa/masuk/' + k), r = await val('wa/masuk/' + k), t = masa();
    if (!r || t > Number(r.luput)) return { ok: false, sebab: 'tamat' };
    if (await punyaLain(r.phone, r.sid)) return { ok: false, sebab: 'akaun' };
    if (op === 'semak') return { ok: true, no: '•••• ' + r.phone.slice(-4) };
    let g = null; const tx = await txn(ref, (v) => { g = v; return null; });   // sekali guna: hanya satu permintaan boleh memilikinya
    if (!tx.committed || !g || t > Number(g.luput)) return { ok: false, sebab: 'tamat' };
    await db.ref('wa/masukS/' + g.sid + '/' + k).remove();
    if (await val('wa/blok/' + g.sid)) return { ok: false, sebab: 'sekat' };
    const baru = 'wa_' + crypto.randomBytes(13).toString('hex'); let lama = null;
    const a = await txn(db.ref('wa/akaun/' + g.sid), (v) => { lama = null; if (v && v.uid && t - Number(v.at || 0) < LAMA) return { uid: v.uid, at: t }; if (v && v.uid) lama = v.uid; return { uid: baru, at: t }; });
    const uid = a.committed && a.snapshot.val().uid; if (!/^wa_[0-9a-f]{26}$/.test(String(uid))) throw new HttpsError('aborted', 'Cuba sekali lagi ya 🤍');
    const p = (await val('customers/' + uid)) || {};
    if (p.status === 'blocked') return { ok: false, sebab: 'sekat' };
    const ix = await txn(db.ref('customerPhoneIndex/' + g.phone), (v) => (v === null || v === uid || (lama && v === lama) ? uid : undefined));
    if (!ix.committed) return { ok: false, sebab: 'akaun' };
    const nama = p.name || g.name || '';
    await db.ref('customers/' + uid).update({ phone: g.phone, phoneVerified: true, phoneVerifiedAt: p.phoneVerifiedAt || t, sahCara: 'wa', via: 'wa', status: p.status || 'active', createdAt: p.createdAt || t, lastLoginAt: t, ...(nama && !p.name ? { name: nama } : {}), ...(p.profileComplete ? {} : { profileComplete: false }) });
    if (lama) await db.ref('customers/' + lama).update({ phoneVerified: null, phoneVerifiedAt: null });
    return { ok: true, customToken: await buatToken(uid), phone: g.phone, name: nama, address: p.address || '' };
  }
  return { tampal, api };
};
