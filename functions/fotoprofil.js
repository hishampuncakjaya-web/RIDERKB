/* MYRIDERKU — 📸 Foto Profil: foto gaya pasport Rider & logo kedai Vendor (seperti app antarabangsa).
   • Rider: foto wajah jelas (gaya pasport) → status 'menunggu' → Pasukan Pengesahan bandingkan dengan selfie KYC → LULUS / TOLAK (dengan sebab).
     Hanya foto yang DILULUSKAN dipaparkan kepada pelanggan (melalui pelayan, hanya untuk pelanggan pesanan itu sendiri).
     Foto lama yang diluluskan kekal dipaparkan sehingga foto baharu diluluskan.
   • Vendor: logo kedai → terus dipaparkan (vshops/{u}/logo, awam seperti nama kedai). Admin boleh buang.
   • Gambar disimpan di Cloudinary (muat naik bertandatangan dari pelayan; API Secret hanya di pelayan). TIADA Base64 dalam RTDB.
   • Selfie KYC (pegang MyKad) TIDAK digunakan sebagai foto profil — ia kekal peribadi.
   • Suis Kunci Ciri `fotoProfil` (lalai MATI). Tiada wang / komisen / pesanan diubah.
   Nod (pelayan sahaja): fotoProfil/{uid} = { role, url, publicId, status, at, sebab, okUrl, okPid, okAt }, fotoProfilRL/{uid}/{hari}.
   Disalin untuk paparan: riders/{uid}/foto (URL diluluskan), vshops/{uid}/logo. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const UID = /^[A-Za-z0-9_-]{6,128}$/, OID = /^[A-Za-z0-9_-]{1,128}$/, HARIAN = 10;
const mytDay = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);

module.exports = (db, deps) => {
  const { requireAuth, isAdmin, feat, media } = deps;
  const now = deps.now || Date.now;
  /* Notis telefon: kegagalan notis tidak menggagalkan foto. Ditunggu (await) kerana pelayan boleh berhenti sebaik jawapan dihantar. */
  const notis = async (f) => { try { if (deps.push) await f(deps.push); } catch (e) { console.warn('foto notis', e && e.message); } };
  const val = async (p) => (await db.ref(p).once('value')).val();
  const OFF = 'Foto Profil belum diaktifkan oleh Pasukan MYRIDERKU.';
  const awam = (f) => (f && f.okUrl ? { url: f.okUrl, at: f.okAt || null } : null);
  const ringkas = (f) => f ? { status: f.status || null, url: f.url || null, sebab: f.sebab || null, at: f.at || null, ok: awam(f) } : null;

  async function peranan(uid) {
    const [r, v] = await Promise.all([val('riders/' + uid), val('vendors/' + uid)]);
    return { r: r || null, v: v || null };
  }
  async function hadHarian(uid) {
    const tx = await db.ref('fotoProfilRL/' + uid + '/' + mytDay(now())).transaction((n) => ((n || 0) >= HARIAN ? undefined : (n || 0) + 1));
    if (!tx.committed) throw new HttpsError('resource-exhausted', 'Had muat naik foto hari ini dicapai. Cuba lagi esok.');
  }

  async function api(req) {
    const d = req.data || {}, op = String(d.op || 'status');
    const admin = isAdmin(req);

    if (op === 'lihat') {   // pelanggan pesanan sahaja: foto Rider yang DILULUSKAN untuk pesanan ini
      const uid = requireAuth(req), oid = String(d.orderId || '');
      if (!OID.test(oid)) throw new HttpsError('invalid-argument', 'Pesanan tidak sah.');
      if (!(await feat.isOn('fotoProfil'))) return { enabled: false };
      const o = await val('orders/' + oid);
      if (!o || (o.customerUid !== uid && !admin)) throw new HttpsError('permission-denied', 'Bukan pesanan anda.');
      if (!o.riderUid || !UID.test(String(o.riderUid))) return { enabled: true, foto: null };
      const f = await val('fotoProfil/' + o.riderUid);
      return { enabled: true, foto: awam(f) };
    }

    if (op === 'status') {
      const uid = requireAuth(req);
      return { enabled: await feat.isOn('fotoProfil'), ready: !!(media && media.ready && media.ready()), foto: ringkas(await val('fotoProfil/' + uid)) };
    }

    if (op === 'hantar') {   // Rider / Vendor muat naik foto sendiri (Admin boleh bagi pihak: d.uid)
      const self = requireAuth(req);
      if (!(await feat.isOn('fotoProfil'))) throw new HttpsError('failed-precondition', OFF);
      const uid = admin && d.uid ? String(d.uid) : self;
      if (!UID.test(uid)) throw new HttpsError('invalid-argument', 'ID pengguna tidak sah.');
      const P = await peranan(uid);
      const role = d.role === 'vendor' ? 'vendor' : 'rider';
      const akaun = role === 'vendor' ? P.v : P.r;
      if (!akaun) throw new HttpsError('permission-denied', role === 'vendor' ? 'Akaun Vendor tidak ditemui.' : 'Akaun Rider tidak ditemui.');
      if (akaun.suspended === true && !admin) throw new HttpsError('permission-denied', 'Akaun digantung.');
      if (!admin) await hadHarian(uid);
      const t = now(), up = await media.upTo(String(d.image || ''), 'myriderku/profil', role + '_' + uid + '_' + t);
      const lama = (await val('fotoProfil/' + uid)) || {};
      if (lama.publicId && lama.publicId !== lama.okPid) await media.destroyId(lama.publicId).catch(() => {});   // foto menunggu lama yang belum diluluskan
      if (role === 'vendor') {   // logo kedai: terus dipaparkan
        if (lama.okPid) await media.destroyId(lama.okPid).catch(() => {});
        await db.ref('fotoProfil/' + uid).set({ role, url: up.url, publicId: up.publicId, status: 'lulus', at: t, okUrl: up.url, okPid: up.publicId, okAt: t, oleh: admin && uid !== self ? 'admin' : 'sendiri' });
        await db.ref('vshops/' + uid + '/logo').set(up.url);
        return { ok: true, status: 'lulus', url: up.url };
      }
      await db.ref('fotoProfil/' + uid).update({ role, url: up.url, publicId: up.publicId, status: 'menunggu', at: t, sebab: null, oleh: admin && uid !== self ? 'admin' : 'sendiri' });
      if (!admin) await notis((p) => p.toAdmins({ title: '📸 Foto Rider menunggu semakan', body: (akaun.name ? String(akaun.name).slice(0, 40) : 'Seorang Rider') + ' menghantar foto profil. Jom semak supaya pelanggan kenal siapa yang datang 🤍', url: 'admin.html?tab=rider&foto=1', tag: 'foto-' + uid }, 'foto'));
      return { ok: true, status: 'menunggu', url: up.url };
    }

    /* ---------- Admin ---------- */
    if (!admin) throw new HttpsError('permission-denied', 'Akses Admin sahaja.');
    if (op === 'senarai') {   // foto Rider menunggu semakan
      const all = (await val('fotoProfil')) || {}, R = (await val('riders')) || {};
      const L = Object.entries(all).filter(([, f]) => f && f.role === 'rider' && f.status === 'menunggu')
        .map(([u, f]) => ({ uid: u, nama: (R[u] && R[u].name) || '', url: f.url, at: f.at, ok: awam(f) })).sort((a, b) => a.at - b.at);
      return { ok: true, senarai: L.slice(0, 100), jumlah: L.length };
    }
    if (op === 'putus') {
      const uid = String(d.uid || ''), lulus = d.lulus === true;
      if (!UID.test(uid)) throw new HttpsError('invalid-argument', 'ID pengguna tidak sah.');
      const f = await val('fotoProfil/' + uid);
      if (!f || f.status !== 'menunggu') throw new HttpsError('failed-precondition', 'Tiada foto menunggu semakan.');
      const t = now();
      if (lulus) {
        if (f.okPid && f.okPid !== f.publicId) await media.destroyId(f.okPid).catch(() => {});
        await db.ref('fotoProfil/' + uid).update({ status: 'lulus', okUrl: f.url, okPid: f.publicId, okAt: t, sebab: null, oleh: req.auth.uid });
        await db.ref('riders/' + uid + '/foto').set(f.url);
        await notis((p) => p.toUser(uid, ['rider'], { title: '✅ Foto profil anda diluluskan', body: 'Pelanggan kini kenal siapa yang datang ke pintu mereka. Terima kasih 🤍', url: 'rider.html', tag: 'foto' }));
        return { ok: true, status: 'lulus' };
      }
      const sebab = String(d.sebab || 'Foto tidak memenuhi syarat (wajah jelas, latar kosong, tanpa cermin mata gelap / topi).').trim().slice(0, 200);
      await media.destroyId(f.publicId).catch(() => {});
      await db.ref('fotoProfil/' + uid).update({ status: 'ditolak', sebab, url: null, publicId: null, putusAt: t, oleh: req.auth.uid });
      await notis((p) => p.toUser(uid, ['rider'], { title: '📸 Jom ambil foto sekali lagi', body: sebab.slice(0, 120), url: 'rider.html', tag: 'foto' }));
      return { ok: true, status: 'ditolak' };
    }
    if (op === 'buang') {   // Admin buang foto (Rider atau logo Vendor)
      const uid = String(d.uid || '');
      if (!UID.test(uid)) throw new HttpsError('invalid-argument', 'ID pengguna tidak sah.');
      const f = await val('fotoProfil/' + uid);
      if (!f) return { ok: true, removed: false };
      for (const p of [f.publicId, f.okPid]) if (p) await media.destroyId(p).catch(() => {});
      await db.ref('fotoProfil/' + uid).remove();
      if (f.role === 'vendor') await db.ref('vshops/' + uid + '/logo').remove(); else await db.ref('riders/' + uid + '/foto').remove();
      return { ok: true, removed: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.');
  }
  return { api };
};
