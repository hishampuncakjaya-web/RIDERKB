/* MYRIDERKU — 🎁 E-baucar Hadiah (suis ebaucarHadiah, lalai MATI). Kos sifar.
   - Pembeli pilih nilai (RM10–RM200), kedai tertentu ATAU semua kedai MYRIDERKU, nama penerima & ucapan.
     Bayar = nilai + caj pengurusan 5% melalui pemindahan bank / DuitNow QR ke akaun rasmi MYRIDERKU + resit
     (seperti deposit Cabutan). Pasukan Pengesahan sahkan (jumlah mesti tepat) → baucar AKTIF 180 hari.
   - Pembeli kongsi pautan; penerima (akaun sebenar) TUNTUT sekali → baucar terikat pada akaunnya.
   - Penerima pesan di kedai: pesanan "online" biasa yang terus DIANGGAP DIBAYAR (pelepasan pegangan bayaran sedia ada,
     sama seperti Billplz) — harga, markup, komisen, wallet & settlement TIDAK berubah. Jumlah pesanan mesti ≤ baki.
     Pesanan dibatal/ditolak → baki dipulangkan automatik. Baki tidak boleh ditunaikan.
   Data (pelayan sahaja): ebc/{kod}, ebcU/{uid}/{kod}=peranan, ebcResit/{kod}; ledger 'ebaucar_in' / 'ebaucar_use'. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const L = require('./lib/ledger');

const CAJ = 0.05, HARI = 864e5, SAH_MS = 180 * HARI, KOD = /^EB[A-Z0-9]{10}$/, UIDRE = /^[A-Za-z0-9_-]{1,128}$/, MAX_DATAURL = 2.2e6;
const NILAI = [10, 20, 30, 50, 100, 150, 200];
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const s = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, n);
const normRef = (r) => String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const NOT_SET = 'NOT_SET';

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, now = () => (deps.now ? deps.now() : Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('ebaucarHadiah');
  const bad = (m) => { throw new HttpsError('invalid-argument', m); };
  const pre = (m) => { throw new HttpsError('failed-precondition', m); };
  const audit = (by, action, ref, extra) => db.ref('adminAudit').push(Object.assign({ at: now(), by, action, ref }, extra || {}));
  const realUser = (req) => { const uid = requireAuth(req), t = (req.auth && req.auth.token) || {}; if (t.firebase && t.firebase.sign_in_provider === 'anonymous') pre('Daftar atau log masuk dahulu.'); return uid; };
  const getE = async (k) => { const e = KOD.test(String(k || '')) ? await val('ebc/' + k) : null; if (!e) throw new HttpsError('not-found', 'E-baucar tidak ditemui.'); return e; };
  const kodBaru = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.randomBytes(10); let x = 'EB'; for (let i = 0; i < 10; i++) x += A[b[i] % A.length]; return x; };

  /* Resit: muat naik PERIBADI ke Cloudinary oleh pelayan (tiada Base64 dalam RTDB). Tanpa Cloudinary → rujukan bank sahaja. */
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  const cfg = () => {
    const g = (f) => { try { const v = String((f && f()) || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(deps.cld && deps.cld.cloudName), apiKey: g(deps.cld && deps.cld.apiKey), apiSecret: g(deps.cld && deps.cld.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName)); return c;
  };
  const sign = (p, sec) => crypto.createHash('sha1').update(Object.keys(p).filter((k) => p[k] !== '' && p[k] != null).sort().map((k) => k + '=' + p[k]).join('&') + sec).digest('hex');
  async function upPriv(img, pid) {
    if (!img) return null;
    const m = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.exec(String(img));
    if (!m || img.length > MAX_DATAURL) bad('Gambar tidak sah atau terlalu besar. Cuba tangkap layar sahaja.');
    const c = cfg(); if (!c.ok) return null;
    const ts = Math.floor(Date.now() / 1000), params = { folder: 'myriderku/ebaucar-resit', public_id: pid + '_' + ts, timestamp: ts, type: 'authenticated', overwrite: 'false' };
    const form = new URLSearchParams(Object.assign({}, params, { file: img, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    try {
      const r = await fetchImpl('https://api.cloudinary.com/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      const up = await r.json().catch(() => ({}));
      if (!r.ok || !up.public_id) throw new Error(String(r.status));
      return { pid: up.public_id, format: String(up.format || m[1]).slice(0, 8) };
    } catch (e) { console.error('ebaucar upload', e.message); throw new HttpsError('unavailable', 'Gambar tidak dapat dimuat naik sekarang. Cuba lagi sebentar.'); }
  }
  function signedImg(pr) {
    const c = cfg(); if (!pr || !pr.pid || !c.ok) return null;
    const ts = Math.floor(Date.now() / 1000), p = { public_id: pr.pid, format: pr.format || 'jpg', type: 'authenticated', timestamp: ts, expires_at: ts + 600 };
    return 'https://api.cloudinary.com/v1_1/' + c.cloudName + '/image/download?' + new URLSearchParams(Object.assign({}, p, { api_key: c.apiKey, signature: sign(p, c.apiSecret) })).toString();
  }

  /* Baki = nilai − penggunaan yang pesanannya masih sah (batal/ditolak dipulangkan). */
  const freedSet = async (e) => {
    const out = new Set();
    for (const [oid, u] of Object.entries(e.guna || {})) { const st = await val('vorders/' + u.v + '/' + oid + '/status'); if (!st || st === 'batal' || st === 'ditolak') out.add(oid); }
    return out;
  };
  const bakiOf = (e, freed) => r2(e.nilai - Object.entries(e.guna || {}).filter(([oid]) => !freed.has(oid)).reduce((a, [, u]) => a + (+u.rm || 0), 0));
  const tahap = (e, t) => (e.status === 'aktif' && t > e.tamat ? 'tamat' : e.status);

  async function view(k, e, uid, admin) {
    const t = now(), freed = await freedSet(e), baki = bakiOf(e, freed), x = {
      kod: e.penerima === uid || e.beli === uid || admin ? k : null, nilai: e.nilai, baki, status: tahap(e, t), kedai: e.kedai || null, v: e.v || null,
      dari: e.dariNama, untuk: e.untuk, ucapan: e.ucapan || '', tamat: e.tamat || null, dituntut: !!e.penerima,
      saya: uid ? (e.penerima === uid ? 'penerima' : e.beli === uid ? 'pembeli' : null) : null,
    };
    if (e.beli === uid || admin) Object.assign(x, { bayar: e.bayar, caj: e.caj, ruj: e.ruj || '', nota: e.nota || '', at: e.at });
    return x;
  }

  const api = {};
  api.ebaucar = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), t = now();
    if (op === 'on') return { on: await on() };
    if (!(await on())) pre('E-baucar Hadiah belum dibuka.');
    if (op === 'info') { const p = (await val('publicConfig/payment')) || {}; return { cajPct: CAJ * 100, nilai: NILAI, bayar: { bank: p.bank || '', acc: p.acc || '', name: p.name || '', qr: p.qr || '' } }; }

    /* ---------- Pasukan Pengesahan (Admin) ---------- */
    if (op.startsWith('a_')) {
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const by = req.auth.uid;
      if (op === 'a_senarai') {
        const ks = Object.keys((await val('ebcSemak')) || {}).slice(0, 100), list = [];
        for (const k of ks) { const e = await val('ebc/' + k); if (e && e.status === 'semak') list.push(await view(k, e, null, true)); }
        return { list };
      }
      const k = String(d.kod || ''), e = await getE(k);
      if (op === 'a_resit') { const r = await val('ebcResit/' + k); return { img: signedImg(r), ruj: (r && r.ruj) || '' }; }
      if (op === 'a_sahkan') {
        if (e.status !== 'semak') pre('E-baucar ini tidak menunggu pengesahan.');
        const jumlah = Number(d.jumlah), ruj = s(d.ruj || e.ruj, 60);
        if (Math.abs(jumlah - e.bayar) > 0.001) pre('Jumlah diterima mesti tepat RM' + e.bayar.toFixed(2) + '.');
        const RJ = require('./lib/rujukan'); if (RJ.norm(ruj).length >= 4) await RJ.tuntut(db, ruj, 'EB_' + k, d.sebab);   // satu rujukan bank = satu bayaran
        await L.postEntry(db, L.entryId('EB_' + k, 'ebaucar_in'), { orderId: 'EB_' + k, kind: 'ebaucar_in', account: 'platform', amountSen: Math.round(e.bayar * 100), status: 'recorded', note: 'E-baucar Hadiah dibeli (nilai RM' + e.nilai.toFixed(2) + ' + caj RM' + e.caj.toFixed(2) + ') · ruj ' + ruj });
        await db.ref().update({ ['ebc/' + k + '/status']: 'aktif', ['ebc/' + k + '/sahAt']: t, ['ebc/' + k + '/tamat']: t + SAH_MS, ['ebc/' + k + '/sahBy']: by, ['ebc/' + k + '/nota']: null, ['ebcSemak/' + k]: null });
        await audit(by, 'ebaucar_sah', k, { rm: e.bayar, ruj });
        if (push) push.toUser(e.beli, ['customer'], { title: '🎁 E-baucar anda aktif!', body: 'Kongsi pautan kepada ' + e.untuk + ' sekarang.', url: 'ebaucar.html', tag: 'eb-' + k }).catch(() => {});
        return { ok: true };
      }
      if (op === 'a_tolak') {
        if (e.status !== 'semak') pre('E-baucar ini tidak menunggu pengesahan.');
        const nota = s(d.nota, 200) || 'Bayaran tidak dapat disahkan.';
        await db.ref().update({ ['ebc/' + k + '/status']: 'draf', ['ebc/' + k + '/nota']: nota, ['ebcSemak/' + k]: null }); await audit(by, 'ebaucar_tolak', k, { nota });
        if (push) push.toUser(e.beli, ['customer'], { title: '⚠️ Resit E-baucar ditolak', body: nota, url: 'ebaucar.html', tag: 'eb-' + k }).catch(() => {});
        return { ok: true };
      }
      bad('Operasi tidak sah.');
    }

    const uid = req.auth && req.auth.uid ? req.auth.uid : null;
    if (op === 'lihat') { const k = String(d.kod || ''), e = await getE(k); return view(k, e, uid, false); }
    const me = realUser(req);
    if (op === 'saya') {
      const mine = (await val('ebcU/' + me)) || {}, list = [];
      for (const k of Object.keys(mine).slice(-40)) { const e = await val('ebc/' + k); if (e) list.push(await view(k, e, me, false)); }
      return { list: list.reverse() };
    }
    if (op === 'cipta') {
      const nilai = Math.round(+d.nilai); if (!NILAI.includes(nilai)) bad('Pilih nilai baucar yang disediakan.');
      const untuk = s(d.untuk, 40); if (untuk.length < 2) bad('Isi nama penerima.');
      let v = null, kedai = null;
      if (d.v) { v = String(d.v); if (!UIDRE.test(v)) bad('Kedai tidak sah.'); const sh = await val('vshops/' + v), vd = await val('vendors/' + v); if (!sh || !vd || vd.approved !== true) pre('Kedai tidak ditemui.'); kedai = s(sh.name, 60); }
      const draf = Object.keys((await val('ebcU/' + me)) || {}).length; if (draf >= 40) throw new HttpsError('resource-exhausted', 'Had E-baucar dicapai.');
      const cust = (await val('customers/' + me)) || {}, caj = r2(Math.ceil(nilai * CAJ * 100) / 100), kod = kodBaru();
      const e = { beli: me, dariNama: s(d.dari || cust.name || 'Rakan anda', 40), untuk, ucapan: s(d.ucapan, 200), nilai, caj, bayar: r2(nilai + caj), v, kedai, status: 'draf', at: t };
      await db.ref().update({ ['ebc/' + kod]: e, ['ebcU/' + me + '/' + kod]: 'beli' });
      return { ok: true, kod, bayar: e.bayar, caj };
    }
    const k = String(d.kod || ''), e = await getE(k);
    if (op === 'resit') {
      if (e.beli !== me) throw new HttpsError('not-found', 'E-baucar tidak ditemui.');
      if (e.status !== 'draf') pre('Resit sudah dihantar.');
      const ruj = s(d.ruj, 60); if (normRef(ruj).length < 4) bad('Isi nombor rujukan transaksi bank.');
      const up = await upPriv(d.img, k);
      await db.ref().update({ ['ebc/' + k + '/status']: 'semak', ['ebc/' + k + '/ruj']: ruj, ['ebc/' + k + '/nota']: null, ['ebcResit/' + k]: Object.assign({ ruj, at: t }, up || {}), ['ebcSemak/' + k]: t });
      if (push) push.toAdmins({ title: '🎁 E-baucar menunggu pengesahan', body: 'RM' + e.bayar.toFixed(2) + ' · ruj ' + ruj + '. Semak penyata bank & sahkan.', url: 'admin-cabutan.html', tag: 'adm-eb' }, 'cabutan').catch(() => {});
      return { ok: true, status: 'semak', gambar: !!up };
    }
    if (op === 'padam') {
      if (e.beli !== me || e.status !== 'draf') pre('Hanya E-baucar yang belum dibayar boleh dipadam.');
      await db.ref().update({ ['ebc/' + k]: null, ['ebcU/' + me + '/' + k]: null, ['ebcResit/' + k]: null }); return { ok: true };
    }
    if (op === 'tuntut') {
      if (tahap(e, t) !== 'aktif') pre(e.status === 'aktif' ? 'E-baucar ini sudah tamat tempoh.' : 'E-baucar ini belum aktif.');
      if (e.beli === me) pre('Kongsi pautan ini kepada penerima — pembeli tidak boleh menuntut baucar sendiri.');
      let res = 'ok';
      await tx(db.ref('ebc/' + k + '/penerima'), (cur) => { if (cur && cur !== me) { res = 'lain'; return; } res = 'ok'; return me; });
      if (res !== 'ok') pre('E-baucar ini sudah dituntut oleh akaun lain.');
      await db.ref('ebcU/' + me + '/' + k).set('terima');
      if (push) push.toUser(e.beli, ['customer'], { title: '🎉 E-baucar anda telah diterima', body: e.untuk + ' telah menuntut hadiah anda.', url: 'ebaucar.html', tag: 'eb-' + k }).catch(() => {});
      return view(k, await val('ebc/' + k), me, false);
    }
    bad('Operasi tidak sah.');
  };

  /** createMarketplaceOrder: semak kelayakan (sebelum pesanan dicipta). */
  async function resolve(k, uid, v) {
    if (!(await on())) pre('E-baucar Hadiah belum dibuka.');
    const e = await getE(String(k || '')), t = now();
    if (e.penerima !== uid) pre('E-baucar ini bukan milik anda. Tuntut dahulu melalui pautan hadiah.');
    if (tahap(e, t) !== 'aktif') pre('E-baucar ini sudah tamat tempoh atau tidak aktif.');
    if (e.v && e.v !== v) pre('E-baucar ini hanya untuk ' + (e.kedai || 'kedai lain') + '.');
    return { kod: k, baki: bakiOf(e, await freedSet(e)) };
  }
  /** Tolak baki secara atomik untuk pesanan; pulangkan false jika baki tidak cukup. */
  async function charge(k, orderId, v, rm) {
    const e0 = await val('ebc/' + k), freed = await freedSet(e0 || {});
    let ok = false;
    await tx(db.ref('ebc/' + k), (e) => {
      if (e === null) return null; ok = false;
      if ((e.guna || {})[orderId]) { ok = true; return; }
      if (bakiOf(e, freed) + 0.001 < rm) return;
      e.guna = e.guna || {}; e.guna[orderId] = { v, rm: r2(rm), at: now() }; ok = true; return e;
    });
    return ok;
  }
  async function uncharge(k, orderId) { await db.ref('ebc/' + k + '/guna/' + orderId).remove().catch(() => {}); }
  async function paid(k, orderId, rm) {
    await L.postEntry(db, L.entryId(orderId, 'ebaucar_use'), { orderId, kind: 'ebaucar_use', account: 'platform', amountSen: Math.round(rm * 100), status: 'recorded', note: 'Dibayar dengan E-baucar Hadiah (dana ebaucar_in ' + k + ')' }).catch((er) => console.error('ebaucar ledger', er.message));
  }
  return { api, resolve, charge, uncharge, paid };
};
