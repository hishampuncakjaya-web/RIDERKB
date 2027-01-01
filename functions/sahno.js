/* MYRIDERKU — ✅ Pengesahan nombor telefon melalui WhatsApp (suis sahTelefon, lalai MATI). PERCUMA: pelanggan yang memulakan mesej.
   Aliran: app beri kod sekali guna (15 minit) → pelanggan hantar kod itu ke WhatsApp MYRIDERKU → Meta memberitahu nombor pengirim
   (webhook bertandatangan) → nombor pengirim mesti sama dengan nombor yang diisi → akaun ditanda disahkan.
   Satu nombor = satu akaun (customerPhoneIndex). Tersilap / ditipu orang: balas BATAL SAH dalam 24 jam.
   Suis sahTunai (lalai MATI): akaun yang belum pernah ada pesanan selesai perlu sahkan nombor sebelum bayar TUNAI. Bayar online tidak terjejas;
   jika Bot WhatsApp tutup, syarat ini dilangkau supaya pelanggan tidak tersekat.
   Tidak menyentuh harga, wallet, komisen atau bayaran. Nod pelayan sahaja: wa/sah, wa/sahU, wa/sahB, wa/sahX. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { pick } = require('./lembut');
const AZ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LUPUT = 15 * 60e3, HAD = 5, BATAL_MS = 24 * 3600e3;
const RX = /\bSAH-([A-HJKMNP-Z2-9]{6})\b/i;
const kodBaru = () => Array.from({ length: 6 }, () => AZ[crypto.randomInt(AZ.length)]).join('');

module.exports = (db, { isOn, txn, norm, providerOf, now }) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const masa = () => (now ? now() : Date.now());
  const sedia = async () => (await isOn('sahTelefon')) && (await isOn('waBot'));
  const had = async (p, n, ms) => { const t = masa(); const r = await txn(db.ref(p), (v) => (!v || t - v.at > ms ? { at: t, n: 1 } : v.n >= n ? undefined : { at: v.at, n: v.n + 1 })); return r.committed; };

  async function api(req) {
    const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'Log masuk diperlukan.');
    const d = req.data || {}, p = (await val('customers/' + uid)) || {};
    if (p.status === 'blocked') throw new HttpsError('permission-denied', 'Akaun Customer disekat oleh Pasukan MYRIDERKU.');
    if (d.op === 'semak') return { sah: p.phoneVerified === true, phone: p.phone || '', sebab: p.phoneVerified === true ? '' : (await val('wa/sahU/' + uid + '/sebab')) || '' };
    if (d.op !== 'mula') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    if (!(await sedia())) throw new HttpsError('failed-precondition', 'Pengesahan nombor belum dibuka. Anda masih boleh menggunakan MYRIDERKU seperti biasa 🤍');
    if (providerOf(req) === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar atau log masuk dahulu (E-mel / Google), kemudian sahkan nombor anda.', { reason: 'ACCOUNT_REQUIRED' });
    const phone = norm(d.phone || p.phone);
    if (p.phoneVerified === true && p.phone === phone) return { sah: true, phone };
    if (!(await had('ratelimit/sah-' + uid, HAD, 10 * 60e3))) throw new HttpsError('resource-exhausted', 'Kita berehat sekejap ya 🤍 Cuba lagi selepas 10 minit.');
    const lama = await val('wa/sahU/' + uid), kod = kodBaru(), luput = masa() + LUPUT;
    await db.ref('wa').update({ ...(lama && lama.kod ? { ['sah/' + lama.kod]: null } : {}), ['sah/' + kod]: { uid, phone, luput }, ['sahU/' + uid]: { kod, luput } });
    return { sah: false, kod: 'SAH-' + kod, luput, phone };
  }

  /** Mesej WhatsApp masuk. null = bukan urusan pengesahan (bot teruskan seperti biasa); selain itu teks balasan. */
  async function dariWa(waId, sid, body) {
    body = String(body || ''); const m = RX.exec(body), batal = /^\s*batal\s+sah[\s.!]*$/i.test(body);
    if (!m && !batal) return null;
    const t = masa();
    if (batal) {   // sentiasa dibenarkan walaupun suis sudah ditutup
      const b = await val('wa/sahB/' + sid); if (!b || t - b.at > BATAL_MS) return 'Tiada pengesahan baharu untuk dibatalkan pada nombor ini 🤍 Perlukan bantuan? Tulis *ADMIN*.';
      const r = await txn(db.ref('customers/' + b.uid), (v) => { if (v === null) return v; if (v.phone !== waId || v.phoneVerified !== true) return; v.phoneVerified = null; v.phoneVerifiedAt = null; v.sahCara = null; v.updatedAt = t; return v; });
      if (r.committed) await txn(db.ref('customerPhoneIndex/' + waId), (v) => (v === null || v === b.uid ? null : undefined));
      await db.ref('wa/sahB/' + sid).remove();
      return 'Siap BOSS, pengesahan itu sudah dibatalkan dan nombor ini tidak lagi ditanda pada akaun tersebut 🤍\n\nTerima kasih kerana menjaga nombor anda.';
    }
    if (!(await sedia())) return 'Pengesahan nombor ditutup buat sementara 🙏 BOSS masih boleh guna MYRIDERKU seperti biasa.';
    if (!(await had('wa/sahX/' + sid, 10, 3600e3))) return 'Terlalu banyak cubaan. Mohon cuba lagi selepas sejam ya BOSS 🤍';
    const habis = 'Kod ini sudah tamat atau sudah digunakan 🤍 Bukan salah BOSS. Buka semula app MYRIDERKU dan tekan *Sahkan melalui WhatsApp* untuk kod baharu.';
    let c = null; await txn(db.ref('wa/sah/' + m[1].toUpperCase()), (v) => { c = v; return null; });   // sekali guna
    if (!c || !c.uid || t > Number(c.luput)) return habis;
    const gagal = async (sebab, teks) => { await db.ref('wa/sahU/' + c.uid).set({ sebab, at: t }); return teks; };
    if (c.phone !== waId) return gagal('nombor', 'Nombor WhatsApp ini tidak sama dengan nombor yang diisi dalam app 🤍\n\nHantar kod dari WhatsApp nombor tersebut, atau tukar nombor dalam app kemudian cuba semula.');
    const p = (await val('customers/' + c.uid)) || {};
    if (p.status === 'blocked') return gagal('sekat', 'Akaun ini perlu disemak oleh Admin dahulu. Tulis *ADMIN* untuk bantuan.');
    const idx = db.ref('customerPhoneIndex/' + waId), pemilik = await val('customerPhoneIndex/' + waId);
    let basi = null;
    if (pemilik && pemilik !== c.uid) { const q = (await val('customers/' + pemilik)) || {}; if (q.status !== 'blocked' && !(q.phoneVerified === true && q.phone === waId)) basi = pemilik; }   // pemilik lama sudah bertukar nombor
    const k = await txn(idx, (v) => (v === null || v === c.uid || v === basi ? c.uid : undefined));
    if (!k.committed) return gagal('guna', 'Nombor ini sudah disahkan pada akaun MYRIDERKU yang lain 🤍\n\nLog masuk ke akaun itu, atau tulis *ADMIN* jika BOSS perlukan bantuan.');
    await db.ref().update({ ['customers/' + c.uid + '/phone']: waId, ['customers/' + c.uid + '/phoneVerified']: true, ['customers/' + c.uid + '/phoneVerifiedAt']: t, ['customers/' + c.uid + '/sahCara']: 'wa',
      ...(p.createdAt ? {} : { ['customers/' + c.uid + '/createdAt']: t }), ['wa/sahU/' + c.uid]: null, ['wa/sahB/' + sid]: { uid: c.uid, at: t } });
    if (p.phoneVerified === true && p.phone && p.phone !== waId && /^\d+$/.test(p.phone)) await txn(db.ref('customerPhoneIndex/' + p.phone), (v) => (v === null || v === c.uid ? null : undefined));
    return pick(['✅ *Siap BOSS, nombor ini sudah disahkan!*', '✅ *Terima kasih BOSS, nombor anda sudah disahkan!*', '✅ *Selesai! Nombor BOSS sudah disahkan.*']) + '\n\nKembali ke app MYRIDERKU untuk teruskan 🤍\n\nBukan BOSS yang minta? Balas *BATAL SAH* dalam 24 jam.';
  }

  /** true = pesanan Tunai ini perlu pengesahan nombor dahulu. Ralat / bot tutup = jangan sekat pelanggan. */
  async function perlu(uid, pernahSelesai) {
    try {
      if (!(await isOn('sahTunai')) || !(await sedia())) return false;
      if ((await val('customers/' + uid + '/phoneVerified')) === true) return false;
      return !(await pernahSelesai());
    } catch (e) { console.error('sahno', e && e.message); return false; }
  }
  return { api, dariWa, perlu };
};
