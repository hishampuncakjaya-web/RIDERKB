/* MYRIDERKU — 📋 Pusat Tuntutan (Customer, Rider, Vendor) — kos sifar.
   Tuntutan rasmi bertiket menggantikan aduan bercampur dalam chat:
     • Nombor tiket (TN-XXXXXX), kategori ikut peranan, pesanan berkaitan (disemak milik pengguna), bukti gambar (≤3, Cloudinary;
       TIADA Base64 dalam RTDB), status yang dipaparkan kepada pengguna, perbualan tiket, dan KEPUTUSAN BERTULIS Admin.
     • Tempoh jawapan (SLA): tiket baharu dijawab ≤24 jam, tiket dalam semakan diputuskan ≤72 jam. Lewat → ditanda merah
       untuk Admin (Perlu Tindakan) dan pengguna nampak "sedang disemak sejak …".
   PRINSIP KEWANGAN (ketetapan Pengasas): modul ini TIDAK menggerakkan wang, wallet, settlement atau komisen. Keputusan Admin
   hanya direkod (remedy: tiada / refund_manual / pelarasan_manual / amaran). Refund sebenar tetap melalui aliran sedia ada
   (Bayaran Dipulangkan) oleh Pasukan MYRIDERKU.
   Anti-salah guna: akaun sebenar (bukan tetamu) dengan rekod peranan; maksimum 3 tiket terbuka; satu tiket bagi setiap pesanan
   setiap pengguna; had kadar 30 saat; teks ditapis (nombor telefon/pautan luar dibuang dari paparan awam — tiket ini peribadi).
   Data: claims/{id} = { no, uid, role, cat, orderId, v, ctx, text, imgs[], status, createdAt, updatedAt, firstReplyAt, decision,
         remedy, by, closedAt }, claims/{id}/m/{mid} = { from:'user'|'admin', text, imgs?, at },
         claimsU/{uid}/{id} = createdAt, claimsOpen/{id} = createdAt, claimsO/{orderId}_{uid} = id.
   Suis Admin: pusatTuntutan (lalai MATI). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const H = 3600e3;
const SLA = { baru: 24 * H, semak: 72 * H, perlu_info: 72 * H };
const OPEN = ['baru', 'semak', 'perlu_info'];
const ST = { baru: 'Diterima', semak: 'Sedang disemak', perlu_info: 'Perlu maklumat tambahan', selesai: 'Selesai', ditolak: 'Ditolak', batal: 'Dibatalkan pengguna' };
/* Fasa A (suis cegahTuntutan): had masa aduan selepas pesanan selesai (jam) & pihak bertanggungjawab (rekod sahaja, tiada wang). */
const LIMIT_H = { customer: { salah: 2, rosak: 2, belum: 24 } };
const LIABLE = { kedai: 'Kedai (Vendor)', rider: 'Rider', pelanggan: 'Pelanggan', luar: 'Di luar kawalan', tiada_bukti: 'Bukti tidak mencukupi' };
const REMEDY = { tiada: 'Tiada tindakan kewangan', refund_manual: 'Bayaran dipulangkan (oleh Pasukan MYRIDERKU)', pelarasan_manual: 'Pelarasan baki (oleh Pasukan MYRIDERKU)', amaran: 'Amaran kepada pihak terlibat' };
const CATS = {
  customer: { belum: 'Belum terima pesanan', salah: 'Barang salah / tidak lengkap', rosak: 'Barang rosak / tumpah', bayar: 'Masalah bayaran / perlu dipulangkan', rider: 'Aduan Rider', kedai: 'Aduan kedai', akaun: 'Akaun saya', lain: 'Lain-lain' },
  rider: { upah: 'Upah tidak masuk / salah', tunai: 'Kutipan tunai', wallet: 'Baki wallet', keluar: 'Pengeluaran wang', pelanggan: 'Aduan pelanggan', kedai: 'Aduan kedai', akaun: 'Akaun / KYC', lain: 'Lain-lain' },
  vendor: { bayar: 'Bayaran kedai tidak masuk / salah', wallet: 'Baki wallet', keluar: 'Pengeluaran wang', rider: 'Aduan Rider', pelanggan: 'Aduan pelanggan', akaun: 'Akaun kedai', lain: 'Lain-lain' },
};
const NEED_ORDER = ['belum', 'salah', 'rosak', 'upah', 'tunai'];
const ROLE_PATH = { customer: 'customers', rider: 'riders', vendor: 'vendors' };
const UID = /^[A-Za-z0-9_-]{6,128}$/, OID = /^[A-Za-z0-9_-]{4,80}$/, CID = /^c[a-z0-9]{8,20}$/;
const MAX_OPEN = 3, GAP = 30e3;
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);

/** Lewat SLA? (fungsi tulen, diuji) */
function late(c, now) {
  if (!c || !OPEN.includes(c.status)) return false;
  const since = c.status === 'baru' ? +c.createdAt : (+c.updatedAt || +c.createdAt);
  return now - since > SLA[c.status];
}

module.exports = (db, requireAuth, isAdmin, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, media = deps.media, nowFn = deps.now || (() => Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const need = async () => { const f = (await feat.api.featureFlags()).flags; if (!f.pusatTuntutan) throw new HttpsError('failed-precondition', 'Pusat Tuntutan belum diaktifkan oleh Pasukan MYRIDERKU. Sila guna Chat Sokongan buat masa ini.'); };
  const realUser = (req) => {
    const uid = requireAuth(req), p = req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider;
    if (p === 'anonymous') throw new HttpsError('failed-precondition', 'Sila log masuk dengan akaun anda untuk membuat tuntutan.');
    return uid;
  };
  const notify = (uid, role, title, body) => { if (push && push.toUser) push.toUser(uid, [role], { title, body }).catch(() => {}); };

  async function imgsUp(list, id) {
    const a = Array.isArray(list) ? list.slice(0, 3) : [];
    if (!a.length) return [];
    if (!media || !media.upTo) throw new HttpsError('failed-precondition', 'Bukti gambar belum tersedia. Hantar tuntutan tanpa gambar dan terangkan dalam teks.');
    const out = [];
    for (let i = 0; i < a.length; i++) { const u = await media.upTo(String(a[i]), 'myriderku/tuntutan', id + '_' + i); out.push(u.url); }
    return out;
  }

  /** Konteks pesanan (disemak: pengguna mesti terlibat). Tiada data pihak lain yang tidak perlu. */
  async function orderCtx(uid, role, orderId, v) {
    const o = await val('orders/' + orderId);
    if (o) {
      const mp = o.marketplace || {};
      const ok = (role === 'customer' && o.customerUid === uid) || (role === 'rider' && o.riderUid === uid) || (role === 'vendor' && mp.vendorUid === uid);
      if (!ok) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
      if (role !== 'vendor' && o.riderUid && o.customerUid === o.riderUid) throw new HttpsError('failed-precondition', 'Pesanan ini anda hantar sendiri, jadi tuntutan tidak boleh dibuat. Hubungi Pasukan Sokongan jika perlukan bantuan.');
      return { kind: 'hantar', ref: clean(o.ref, 30), status: clean(o.status, 20), pay: clean(o.pay, 12), at: +o.createdAt || 0, v: mp.vendorUid || null, riderUid: o.riderUid || null, customerUid: o.customerUid || null, doneAt: (o.t && +o.t.selesai) || 0, parcel: o.parcel ? { jenisN: clean(o.parcel.jenisN, 40), nilai: +o.parcel.nilai || 0, sah: o.parcel.sah === true } : null };
    }
    if (UID.test(String(v || ''))) {
      const x = await val('vorders/' + v + '/' + orderId);
      if (x) {
        const ok = (role === 'customer' && x.customerUid === uid) || (role === 'vendor' && v === uid);
        if (!ok) throw new HttpsError('permission-denied', 'Pesanan ini bukan milik anda.');
        return { kind: 'kedai', ref: clean(x.ref, 30), status: clean(x.status, 20), pay: clean(x.pay, 12), at: +x.createdAt || 0, v, customerUid: x.customerUid || null, total: Number(x.total) || 0, doneAt: (x.t && +x.t.selesai) || 0 };
      }
    }
    throw new HttpsError('not-found', 'Pesanan tidak ditemui. Semak nombor pesanan.');
  }

  const pubOf = (id, c, now, full) => {
    const o = { id, no: c.no, role: c.role, cat: c.cat, catN: (CATS[c.role] || {})[c.cat] || c.cat, ref: (c.ctx && c.ctx.ref) || null, status: c.status, statusN: ST[c.status] || c.status,
      createdAt: c.createdAt, updatedAt: c.updatedAt || c.createdAt, decision: c.decision || null, remedyN: c.remedy ? REMEDY[c.remedy] : null, liableN: c.liable ? LIABLE[c.liable] : null, late: late(c, now),
      dueAt: OPEN.includes(c.status) ? (c.status === 'baru' ? +c.createdAt : (+c.updatedAt || +c.createdAt)) + SLA[c.status] : null };
    if (full) { o.text = c.text; o.imgs = c.imgs || []; o.m = Object.entries(c.m || {}).map(([k, m]) => ({ k, from: m.from, text: m.text, imgs: m.imgs || [], at: m.at })).sort((a, b) => a.at - b.at); }
    return o;
  };

  /** Bukti pesanan untuk Admin: gambar bungkusan (Vendor), ambil & hantar (Rider), kod serahan. */
  async function buktiOf(orderId, x) {
    const [bi, o, pp, pd] = await Promise.all([val('buktiImg/' + orderId), val('orders/' + orderId), val('proofsP/' + orderId), val('proofs/' + orderId)]);
    const vo = x.v && UID.test(String(x.v)) ? await val('vorders/' + x.v + '/' + orderId) : null;
    const img = (a, b) => (a && a.url) || (typeof b === 'string' && /^(https:|data:image\/)/.test(b) ? b : null);
    const b = bi || {};
    return { siap: img(b.siap), siapAt: (vo && +vo.packPhoto) || 0, ambil: img(b.pickup, pp), ambilAt: (o && +o.pickPhoto) || 0, hantar: img(b.drop, pd), hantarAt: (o && +o.dropPhoto) || 0,
      kodAt: (o && +o.dropCode) || 0, selesaiAt: x.doneAt || 0 };
  }

  const api = {};
  api.tuntutan = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), now = nowFn();
    if (op.startsWith('a_')) return admin(req, d, op, now);
    await need();
    if (op === 'cats') return { ok: true, cats: CATS, needOrder: NEED_ORDER, sla: { first: 24, decide: 72 }, remedy: REMEDY };
    const uid = realUser(req);
    if (op === 'hantar') {
      const role = String(d.role || '');
      if (!CATS[role]) throw new HttpsError('invalid-argument', 'Peranan tidak sah.');
      if (!(await val(ROLE_PATH[role] + '/' + uid))) throw new HttpsError('permission-denied', 'Akaun ' + role + ' anda tidak ditemui.');
      const cat = String(d.cat || '');
      if (!CATS[role][cat]) throw new HttpsError('invalid-argument', 'Sila pilih jenis tuntutan.');
      const text = clean(d.text, 1000);
      if (text.length < 15) throw new HttpsError('invalid-argument', 'Terangkan masalah dengan lebih jelas (sekurang-kurangnya 15 aksara).');
      const orderId = String(d.orderId || '').trim();
      if (NEED_ORDER.includes(cat) && !orderId) throw new HttpsError('invalid-argument', 'Tuntutan jenis ini memerlukan nombor pesanan.');
      if (orderId && !OID.test(orderId)) throw new HttpsError('invalid-argument', 'Nombor pesanan tidak sah.');
      const ctx = orderId ? await orderCtx(uid, role, orderId, d.v) : null;
      const lim = ctx && LIMIT_H[role] && LIMIT_H[role][cat];
      if (lim && ctx.doneAt && now - ctx.doneAt > lim * 3600e3 && (await feat.isOn('cegahTuntutan')))
        throw new HttpsError('failed-precondition', 'Aduan jenis ini mesti dibuat dalam ' + lim + ' jam selepas pesanan diterima. Pesanan ini sudah melepasi tempoh tersebut.');
      if (orderId && (await val('claimsO/' + orderId + '_' + uid))) throw new HttpsError('already-exists', 'Anda sudah membuat tuntutan untuk pesanan ini. Sila semak "Tuntutan saya".');
      const mine = (await val('claimsU/' + uid)) || {};
      let open = 0; for (const k of Object.keys(mine).slice(-20)) { const s = await val('claims/' + k + '/status'); if (OPEN.includes(s)) open++; }
      if (open >= MAX_OPEN) throw new HttpsError('resource-exhausted', 'Anda mempunyai ' + open + ' tuntutan yang masih dibuka. Tunggu keputusan dahulu atau tambah maklumat pada tiket sedia ada.');
      const rl = await db.ref('ratelimit/tn_' + uid).transaction((t) => (t && now - Number(t) < GAP) ? undefined : now);
      if (!rl.committed) throw new HttpsError('resource-exhausted', 'Sila tunggu sebentar sebelum menghantar tuntutan baharu.');
      const id = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 6);
      const imgs = await imgsUp(d.imgs, id);
      const no = 'TN-' + id.slice(-6).toUpperCase();
      const c = { no, uid, role, cat, orderId: orderId || null, v: (ctx && ctx.v) || null, ctx, text, imgs, status: 'baru', createdAt: now, updatedAt: now };
      await db.ref().update({ ['claims/' + id]: c, ['claimsU/' + uid + '/' + id]: now, ['claimsOpen/' + id]: now, ...(orderId ? { ['claimsO/' + orderId + '_' + uid]: id } : {}) });
      if (push && push.toAdmins) await push.toAdmins({ title: '📮 Tuntutan baharu ' + no, body: CATS[role][cat] + ': ' + text.slice(0, 140), url: 'admin-tuntutan.html', tag: 'tn-' + id }, 'tuntutan').catch(() => {});
      return { ok: true, id, no, dueAt: now + SLA.baru };
    }
    if (op === 'saya') {
      const ks = Object.keys((await db.ref('claimsU/' + uid).orderByValue().limitToLast(30).once('value')).val() || {});
      const list = [];
      for (const k of ks) { const c = await val('claims/' + k); if (c && c.uid === uid) list.push(pubOf(k, c, now, true)); }
      return { ok: true, list: list.sort((a, b) => b.createdAt - a.createdAt) };
    }
    const id = String(d.id || '');
    if (!CID.test(id)) throw new HttpsError('invalid-argument', 'Tiket tidak sah.');
    const c = await val('claims/' + id);
    if (!c || c.uid !== uid) throw new HttpsError('not-found', 'Tiket tidak ditemui.');
    if (op === 'balas') {
      if (!OPEN.includes(c.status)) throw new HttpsError('failed-precondition', 'Tiket ini sudah ditutup.');
      const text = clean(d.text, 800); if (text.length < 2) throw new HttpsError('invalid-argument', 'Tulis maklumat tambahan.');
      const n = Object.values(c.m || {}).filter((m) => m.from === 'user').length; if (n >= 20) throw new HttpsError('resource-exhausted', 'Had mesej tiket dicapai. Pasukan MYRIDERKU akan menjawab.');
      const rl = await db.ref('ratelimit/tnm_' + uid).transaction((t) => (t && now - Number(t) < 5000) ? undefined : now);
      if (!rl.committed) throw new HttpsError('resource-exhausted', 'Sila tunggu sebentar.');
      const imgs = await imgsUp(d.imgs, id + '_m' + n);
      const up = { ['claims/' + id + '/m/m' + now.toString(36)]: { from: 'user', text, imgs, at: now } };
      if (c.status === 'perlu_info') { up['claims/' + id + '/status'] = 'semak'; up['claims/' + id + '/updatedAt'] = now; }
      await db.ref().update(up);
      return { ok: true };
    }
    if (op === 'batal') {
      if (!OPEN.includes(c.status)) throw new HttpsError('failed-precondition', 'Tiket ini sudah ditutup.');
      await db.ref().update({ ['claims/' + id + '/status']: 'batal', ['claims/' + id + '/updatedAt']: now, ['claims/' + id + '/closedAt']: now, ['claimsOpen/' + id]: null });
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };

  async function admin(req, d, op, now) {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const by = req.auth.uid;
    if (op === 'a_senarai') {
      const st = String(d.status || 'buka');
      let ids;
      if (st === 'buka') ids = Object.keys((await val('claimsOpen')) || {});
      else ids = Object.keys((await db.ref('claims').orderByKey().limitToLast(150).once('value')).val() || {});
      const list = [];
      for (const k of ids.slice(-150)) {
        const c = await val('claims/' + k); if (!c) continue;
        if (st !== 'buka' && st !== 'semua' && c.status !== st) continue;
        const p = pubOf(k, c, now, false); p.text = clean(c.text, 120); p.uid = c.uid; list.push(p);
      }
      list.sort((a, b) => (b.late - a.late) || (a.createdAt - b.createdAt));
      return { ok: true, list, late: list.filter((x) => x.late).length, sla: { first: 24, decide: 72 } };
    }
    const id = String(d.id || ''); if (!CID.test(id)) throw new HttpsError('invalid-argument', 'Tiket tidak sah.');
    const c = await val('claims/' + id); if (!c) throw new HttpsError('not-found', 'Tiket tidak ditemui.');
    if (op === 'a_lihat') {
      const prof = (await val(ROLE_PATH[c.role] + '/' + c.uid)) || {};
      const hist = Object.keys((await val('claimsU/' + c.uid)) || {}).length;
      const stats = (await val('claimStats/' + c.uid)) || {};
      const x = c.ctx || {}, bukti = c.orderId ? await buktiOf(c.orderId, x) : null;
      const fault = {};
      for (const [k, u] of [['rider', x.riderUid], ['kedai', x.v]]) if (u && UID.test(String(u))) fault[k] = (await val('faultStats/' + u)) || { n: 0 };
      return { ok: true, c: Object.assign(pubOf(id, c, now, true), { uid: c.uid, orderId: c.orderId, v: c.v, ctx: c.ctx, by: c.by || null }), liable: LIABLE, bukti, fault,
        user: { name: clean(prof.name || prof.shop || '', 60), phone: clean(prof.phone || '', 20), claims: hist, ok: +stats.ok || 0, no: +stats.no || 0, frequent: (+stats.no || 0) >= 3 } };
    }
    if (op === 'a_jawab') {
      const st = String(d.status || '');
      if (!['semak', 'perlu_info', 'selesai', 'ditolak'].includes(st)) throw new HttpsError('invalid-argument', 'Status tidak sah.');
      if (!OPEN.includes(c.status)) throw new HttpsError('failed-precondition', 'Tiket ini sudah ditutup.');
      const text = clean(d.text, 1000);
      const closing = st === 'selesai' || st === 'ditolak';
      if (closing && text.length < 10) throw new HttpsError('invalid-argument', 'Keputusan bertulis wajib (sekurang-kurangnya 10 aksara) sebelum menutup tiket.');
      if (st === 'perlu_info' && text.length < 5) throw new HttpsError('invalid-argument', 'Nyatakan maklumat yang diperlukan.');
      const remedy = closing ? (REMEDY[d.remedy] ? d.remedy : 'tiada') : null;
      const liable = closing && LIABLE[d.liable] ? d.liable : null;
      if (st === 'selesai' && !liable) throw new HttpsError('invalid-argument', 'Pilih pihak yang bertanggungjawab berdasarkan bukti sebelum menerima tuntutan.');
      const up = { ['claims/' + id + '/status']: st, ['claims/' + id + '/updatedAt']: now, ['claims/' + id + '/by']: by };
      if (!c.firstReplyAt) up['claims/' + id + '/firstReplyAt'] = now;
      if (text) up['claims/' + id + '/m/a' + now.toString(36)] = { from: 'admin', text, at: now };
      if (closing) Object.assign(up, { ['claims/' + id + '/decision']: text, ['claims/' + id + '/remedy']: remedy, ['claims/' + id + '/liable']: liable, ['claims/' + id + '/closedAt']: now, ['claimsOpen/' + id]: null });
      await db.ref().update(up);
      if (closing) {   // rekod per akaun: tuntutan diterima/ditolak & kecuaian pihak (rekod sahaja — tiada wang bergerak)
        await db.ref('claimStats/' + c.uid).transaction((x) => { x = x || {}; x.n = (+x.n || 0) + 1; x[st === 'selesai' ? 'ok' : 'no'] = (+x[st === 'selesai' ? 'ok' : 'no'] || 0) + 1; x.at = now; return x; });
        const x = c.ctx || {}, who = liable === 'rider' ? x.riderUid : liable === 'kedai' ? x.v : null;
        if (st === 'selesai' && who && UID.test(String(who))) await db.ref('faultStats/' + who).transaction((f) => { f = f || {}; f.n = (+f.n || 0) + 1; f.at = now; f.last = c.no; return f; });
      }
      await db.ref('adminAudit').push({ at: now, by, action: 'tuntutan_' + st, ref: c.no, remedy: remedy || null, liable }).catch(() => {});
      notify(c.uid, c.role, '📋 Tuntutan ' + c.no + ': ' + ST[st], text ? text.slice(0, 120) : 'Status tuntutan anda dikemas kini.');
      return { ok: true };
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  }

  /** Untuk Admin Pro → Perlu Tindakan. */
  api.openSummary = async (now) => {
    now = now || nowFn();
    const ids = Object.keys((await val('claimsOpen')) || {}); const items = []; let lateN = 0;
    for (const k of ids.slice(-60)) { const c = await val('claims/' + k); if (!c) continue; const l = late(c, now); if (l) lateN++; items.push({ id: k, ref: c.no, at: +c.createdAt || 0, text: ((CATS[c.role] || {})[c.cat] || c.cat) + (l ? ' · LEWAT' : '') }); }
    return { n: ids.length, late: lateN, items };
  };
  return { api };
};
module.exports.late = late;
module.exports.CATS = CATS;
module.exports.SLA = SLA;
