/* MYRIDERKU — 🔁 Langganan Kedai (suis langgananKedai, lalai MATI). Kos sifar.
   Pelanggan melanggan pesanan sama pada hari & masa tetap (cth. sarapan Isnin–Jumaat 7:30 pagi).
   - Setiap hari (kerja berjadual langgananJana) sistem mencipta PRA-PESANAN untuk ESOK melalui createMarketplaceOrder
     sedia ada: harga dikira semula oleh pelayan, markup/komisen/escrow/wallet/dispatch TIDAK berubah.
   - Bayaran Tunai sahaja (tiada caj automatik); syarat pra-pesanan sedia ada terpakai (kedai terima pra-pesanan,
     akaun ada sekurang-kurangnya satu pesanan selesai).
   - Pelanggan boleh langkau tarikh, jeda/sambung, atau henti bila-bila masa; pesanan yang sudah dicipta boleh dibatal
     seperti pra-pesanan biasa. 3 kegagalan berturut-turut → langganan dijeda automatik & pelanggan dimaklumkan.
   Data: langgan/{uid}/{sid}, langganIdx/{sid} = uid (pelayan sahaja). */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const MYT = 8 * 3600e3, DAY = 864e5, MAX_SUB = 3, MAX_GAGAL = 3;
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/, SID = /^s[a-z0-9]{6,20}$/, YMD = /^20\d{6}$/, UIDRE = /^[A-Za-z0-9_-]{1,128}$/;
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const ymdOf = (t) => new Date(t + MYT).toISOString().slice(0, 10).replace(/-/g, '');
const dayStart = (t) => Math.floor((t + MYT) / DAY) * DAY - MYT;

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, now = () => (deps.now ? deps.now() : Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = () => feat.isOn('langgananKedai');
  const need = async () => { if (!(await on())) throw new HttpsError('failed-precondition', 'Langganan Kedai belum dibuka.'); };
  const bad = (m) => { throw new HttpsError('invalid-argument', m); };
  const label = (s) => s.hari.map((h) => HARI[h].slice(0, 3)).join(', ') + ' · ' + s.masa;
  const pub = (sid, s) => ({ sid, kedai: s.kedai, item: s.ringkas, hari: s.hari, masa: s.masa, label: label(s), aktif: !!s.aktif, langkau: Object.keys(s.langkau || {}).sort(), gagal: s.gagal || 0, nota: s.nota || null, akhir: s.akhir || null, at: s.at });

  // Templat = muatan checkout biasa (tanpa jumlah klien: harga sentiasa dikira semula oleh pelayan).
  function template(d) {
    const t = d.tpl || {}, o = t.order || {};
    if (!UIDRE.test(String(t.vendorUid || ''))) bad('Kedai tidak sah.');
    if (o.pay !== 'cash') bad('Langganan hanya untuk bayaran Tunai.');
    const items = o.items && typeof o.items === 'object' ? o.items : null;
    if (!items || !Object.keys(items).length || Object.keys(items).length > 30) bad('Pilih item untuk dilanggan.');
    const order = JSON.parse(JSON.stringify(o)); delete order.total;
    order.notes = ('🔁 LANGGANAN · ' + String(o.notes || '').replace(/🔁 LANGGANAN · /g, '')).slice(0, 200);
    const keep = { vendorUid: t.vendorUid, delivery: t.delivery === true, order };
    if (JSON.stringify(keep).length > 8000) bad('Data pesanan terlalu besar.');
    return keep;
  }

  const api = {};
  api.langganan = async (req) => {
    const d = req.data || {}, op = String(d.op || '');
    if (op === 'on') return { on: await on() };
    const uid = requireAuth(req);
    if (op === 'a_peserta') {   // 🔁 Admin: senarai & profil pelanggan Langganan Kedai — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n);
      const who = async (u) => { const [c, r, v] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c || {}, R = r || {}, V0 = v || {};
        return { nama: T(C.name || R.name || V0.name, 60) || null, phone: T(C.phone || R.phone || V0.phone, 20) || null, email: T(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
      const want = String(d.uid || '');
      if (want) {
        if (!UIDRE.test(want)) bad('ID tidak sah.');
        const subs = (await val('langgan/' + want)) || {}, VO = {}, list = [];
        for (const [sid, x] of Object.entries(subs)) { if (!x || !x.tpl) continue; const v = x.tpl.vendorUid;
          VO[v] = VO[v] || (await val('vorders/' + v)) || {};
          const ords = Object.entries(VO[v]).filter(([k, o]) => k.startsWith('LG') && k.endsWith(sid) && o && o.customerUid === want)
            .map(([k, o]) => ({ id: k, ymd: k.slice(2, 10), status: T(o.status, 30), total: Math.round((+o.total || 0) * 100) / 100 })).sort((a, b) => (a.ymd < b.ymd ? 1 : -1));
          const ok = ords.filter((o) => o.status === 'selesai');
          list.push(Object.assign(pub(sid, x), { v, pesanan: ords.slice(0, 20), n: ords.length, selesai: ok.length, batal: ords.filter((o) => /batal|ditolak/.test(o.status)).length, rm: Math.round(ok.reduce((a, o) => a + o.total, 0) * 100) / 100 })); }
        list.sort((a, b) => b.at - a.at);
        return { ok: true, on: await on(), uid: want, who: await who(want), list, stat: { n: list.length, aktif: list.filter((x) => x.aktif).length, pesanan: list.reduce((a, x) => a + x.n, 0), selesai: list.reduce((a, x) => a + x.selesai, 0), rm: Math.round(list.reduce((a, x) => a + x.rm, 0) * 100) / 100 } };
      }
      const all = (await val('langgan')) || {};
      const list = await Promise.all(Object.entries(all).filter(([u]) => UIDRE.test(u)).map(async ([u, subs]) => { const S0 = Object.values(subs || {}).filter((x) => x && x.tpl);
        return Object.assign({ uid: u, n: S0.length, aktif: S0.filter((x) => x.aktif).length, gagal: S0.reduce((a, x) => a + (+x.gagal || 0), 0), kedai: [...new Set(S0.map((x) => T(x.kedai, 40)))].slice(0, 3), last: S0.reduce((a, x) => Math.max(a, +x.at || 0), 0) }, await who(u)); }));
      list.sort((a, b) => b.aktif - a.aktif || b.last - a.last);
      return { ok: true, on: await on(), list: list.filter((x) => x.n).slice(0, 200) };
    }
    await need();
    const base = 'langgan/' + uid;
    if (op === 'senarai') { const all = (await val(base)) || {}; return { list: Object.entries(all).map(([k, s]) => pub(k, s)).sort((a, b) => b.at - a.at) }; }
    if (op === 'cipta') {
      const prov = (req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider) || '';
      if (!prov || prov === 'anonymous') throw new HttpsError('failed-precondition', 'Daftar atau log masuk untuk melanggan.');
      const tpl = template(d), masa = String(d.masa || '');
      const hari = [...new Set((Array.isArray(d.hari) ? d.hari : []).map(Number).filter((h) => h >= 0 && h <= 6))].sort();
      if (!hari.length) bad('Pilih sekurang-kurangnya satu hari.');
      if (!HHMM.test(masa)) bad('Masa tidak sah.');
      const [hh, mm] = masa.split(':').map(Number); if (hh * 60 + mm < 7 * 60 || hh * 60 + mm > 22 * 60 + 30) bad('Masa mesti antara 7:00 pagi dan 10:30 malam.');
      const [mine, shop, menu] = await Promise.all([val(base), val('vshops/' + tpl.vendorUid), val('vmenu/' + tpl.vendorUid)]);
      if (!shop) throw new HttpsError('not-found', 'Kedai tidak ditemui.');
      if (shop.pre !== true) throw new HttpsError('failed-precondition', 'Kedai ini belum menerima pra-pesanan, jadi belum boleh dilanggan.');
      if (Object.values(mine || {}).filter((s) => s.aktif).length >= MAX_SUB) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX_SUB + ' langganan aktif.');
      const ringkas = Object.values(tpl.order.items).map((i) => (+i.q || 1) + '× ' + String(((menu || {})[i.id] || {}).n || i.n || 'item').slice(0, 30)).join(', ').slice(0, 160);
      const sid = 's' + now().toString(36) + Math.random().toString(36).slice(2, 6);
      const s = { tpl, hari, masa, aktif: true, prov, kedai: String(shop.name || '').slice(0, 60), ringkas, at: now(), gagal: 0 };
      await db.ref().update({ [base + '/' + sid]: s, ['langganIdx/' + sid]: uid });
      return { ok: true, sub: pub(sid, s) };
    }
    const sid = String(d.sid || ''); if (!SID.test(sid)) bad('Langganan tidak sah.');
    const s = await val(base + '/' + sid); if (!s) throw new HttpsError('not-found', 'Langganan tidak ditemui.');
    const ref = db.ref(base + '/' + sid);
    if (op === 'langkau') { const y = String(d.ymd || ''); if (!YMD.test(y)) bad('Tarikh tidak sah.'); await ref.child('langkau/' + y).set(d.batal ? null : true); }
    else if (op === 'jeda') await ref.update({ aktif: false, nota: null });
    else if (op === 'sambung') {
      const n = Object.entries((await val(base)) || {}).filter(([k, x]) => x.aktif && k !== sid).length;
      if (n >= MAX_SUB) throw new HttpsError('resource-exhausted', 'Maksimum ' + MAX_SUB + ' langganan aktif.');
      await ref.update({ aktif: true, gagal: 0, nota: null });
    } else if (op === 'henti') await db.ref().update({ [base + '/' + sid]: null, ['langganIdx/' + sid]: null });
    else bad('Operasi tidak sah.');
    const x = await val(base + '/' + sid); return { ok: true, sub: x ? pub(sid, x) : null };
  };

  /** Kerja berjadual: cipta pra-pesanan ESOK bagi setiap langganan aktif. Idempoten (ID pesanan tetap setiap tarikh). */
  api.jana = async () => {
    if (!(await on())) return { skip: 'off' };
    const t = now(), esok = dayStart(t) + DAY, y = ymdOf(esok), dow = new Date(esok + MYT).getUTCDay();
    const idx = (await val('langganIdx')) || {}, out = { dibuat: 0, gagal: 0, langkau: 0 };
    for (const [sid, uid] of Object.entries(idx)) {
      const base = 'langgan/' + uid + '/' + sid, s = await val(base);
      if (!s || !s.aktif || !s.hari.includes(dow)) continue;
      if (s.langkau && s.langkau[y]) { out.langkau++; continue; }
      const orderId = 'LG' + y + sid, v = s.tpl.vendorUid;
      if (await val('vorders/' + v + '/' + orderId + '/status')) continue;   // sudah dicipta
      const [hh, mm] = s.masa.split(':').map(Number), at = esok + (hh * 60 + mm) * 60e3;
      try {
        await deps.createOrder({ auth: { uid, token: { firebase: { sign_in_provider: s.prov } } }, data: Object.assign({}, s.tpl, { orderId, sched: { at } }), rawRequest: { headers: {} } });
        const tot = await val('vorders/' + v + '/' + orderId + '/total');
        await db.ref(base).update({ gagal: 0, akhir: { ymd: y, orderId, ok: true }, nota: null });
        out.dibuat++;
        if (push) push.toUser(uid, ['customer'], { title: '🔁 Pesanan langganan esok dibuat', body: s.kedai + ' · ' + s.masa + (tot ? ' · RM' + Number(tot).toFixed(2) : '') + '. Boleh batal atau langkau dalam Langganan Saya.', url: 'langganan.html', tag: 'lg-' + sid }).catch(() => {});
      } catch (e) {
        const g = (s.gagal || 0) + 1, henti = g >= MAX_GAGAL, msg = String((e && e.message) || 'Ralat').slice(0, 160);
        await db.ref(base).update({ gagal: g, akhir: { ymd: y, ok: false, msg }, nota: henti ? 'Dijeda automatik selepas ' + g + ' kali gagal: ' + msg : msg, aktif: henti ? false : true });
        out.gagal++;
        if (push) push.toUser(uid, ['customer'], { title: henti ? '⏸️ Langganan dijeda' : '⚠️ Pesanan langganan esok tidak dapat dibuat', body: s.kedai + ': ' + msg, url: 'langganan.html', tag: 'lg-' + sid }).catch(() => {});
      }
    }
    return out;
  };
  return { api };
};
