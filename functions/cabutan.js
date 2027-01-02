/* MYRIDERKU — 🎁 Cabutan Bertuah Fasa 1: Cabutan Kedai (Vendor) & Cabutan Affiliate (suis cabutanBertuah, lalai MATI).
   Keputusan Pengasas (23 Dis 2026):
   - Penganjur (Vendor diluluskan / Affiliate aktif) mendepositkan jumlah hadiah ke akaun rasmi MYRIDERKU melalui
     pemindahan bank / DuitNow QR + resit. Admin mengesahkan deposit (jumlah mesti tepat) sebelum cabutan dibuka.
   - Caj pengurusan 10% daripada deposit (dipaparkan kepada penganjur sahaja). Deposit = jumlah hadiah ÷ 0.9.
   - Penyertaan HANYA daripada pesanan sebenar yang SELESAI dalam tempoh cabutan (harga TIDAK dinaikkan),
     + 1 penyertaan PERCUMA setiap akaun (jawab soalan kemahiran) — laluan tanpa pembelian.
   - Cabutan telus: kod rahsia dijana & di-hash semasa deposit disahkan; selepas cabutan kod didedahkan supaya
     sesiapa boleh mengesahkan keputusan. Seorang hanya boleh menang satu hadiah.
   - Pemenang menuntut (jawab soalan kemahiran + Maklumat Bank DISAHKAN Pasukan Pengesahan; DuitNow QR pilihan) → arahan bayaran
     dicipta automatik dalam barisan Admin. Admin memindahkan wang & tanda "Sudah dibayar" (rujukan bank).
   - Tidak dituntut dalam 30 hari / hadiah tidak berpemenang / cabutan dibatalkan → dipulangkan kepada penganjur.
   TIDAK menyentuh wallet, settlement, ledger pesanan, formula komisen atau aliran bayaran pesanan.
   Nod (pelayan sahaja): cabutan/{id}, cabutanU/{uid}/{id}, cabutanRahsia/{id}, cabutanResit/{id}, cabutanPercuma/{id}/{uid},
   cabutanAff/{code}/{orderId}, cabutanBayar/{id_i}, cabutanPulang/{id}, cabutanDana/{id}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');

const CAJ = 0.10, HOLD_MS = 24 * 3600e3, TUNTUT_MS = 30 * 864e5, NOT_SET = 'BELUM_DITETAPKAN', MAX_DATAURL = 1400000;
const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B-\u001F\u007F<>]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const IDRE = /^cb[a-z0-9]{8,20}$/, UIDRE = /^[A-Za-z0-9_-]{6,128}$/;
const normRef = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
const sha = (x) => crypto.createHash('sha256').update(String(x)).digest('hex');
const topeng = (n) => { const t = s(n, 40).split(' ')[0] || 'Pengguna'; return t.slice(0, Math.min(3, t.length)) + '***'; };
const depositOf = (hadiah) => r2(Math.ceil((hadiah / (1 - CAJ)) * 100) / 100);

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, push = deps.push, bank = deps.bank;
  const val = async (p) => (await db.ref(p).once('value')).val();
  const now = () => (deps.now ? deps.now() : Date.now());
  const on = () => feat.isOn('cabutanBertuah');
  /* 🎉 Malam Cabutan (suis cabutanAcara): cabutan pada jam tetap 9:00 malam (MYT) selepas tempoh tunggu 24 jam, supaya semua orang tonton serentak. */
  const MYT = 8 * 3600e3, JAM = 21;
  const acara = () => Promise.resolve(feat.isOn('cabutanAcara')).catch(() => false);
  async function jam(c, ac) {
    const base = c.tamat + HOLD_MS; if (!(ac === undefined ? await acara() : ac)) return base;
    const d = new Date(base + MYT); let x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), JAM) - MYT; if (x < base) x += 864e5; return x;
  }
  const fetchImpl = (...a) => (process.env.FUNCTIONS_EMULATOR === 'true' && global.__cldFetch ? global.__cldFetch : fetch)(...a);
  const cfg = () => {
    const g = (f) => { try { const v = String((f && f()) || '').trim(); return v === NOT_SET ? '' : v; } catch (_) { return ''; } };
    const c = { cloudName: g(deps.cld && deps.cld.cloudName), apiKey: g(deps.cld && deps.cld.apiKey), apiSecret: g(deps.cld && deps.cld.apiSecret) };
    c.ok = !!(c.cloudName && c.apiKey && c.apiSecret && /^[a-z0-9_-]{2,64}$/i.test(c.cloudName)); return c;
  };
  const sign = (p, sec) => crypto.createHash('sha1').update(Object.keys(p).filter((k) => p[k] !== '' && p[k] != null).sort().map((k) => k + '=' + p[k]).join('&') + sec).digest('hex');
  /** Muat naik PERIBADI (authenticated) ke Cloudinary oleh pelayan. Pulangkan {pid, format} atau null jika tiada gambar. */
  async function upPriv(img, folder, pid) {
    if (!img) return null;
    const m = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.exec(String(img));
    if (!m || img.length > MAX_DATAURL) throw new HttpsError('invalid-argument', 'Gambar tidak sah atau terlalu besar. Cuba tangkap layar sahaja.');
    const c = cfg(); if (!c.ok) return null;   // Cloudinary belum ditetapkan: Admin sahkan berdasarkan rujukan & penyata bank
    const ts = Math.floor(Date.now() / 1000), params = { folder, public_id: pid + '_' + ts, timestamp: ts, type: 'authenticated', overwrite: 'false' };
    const form = new URLSearchParams(Object.assign({}, params, { file: img, api_key: c.apiKey, signature: sign(params, c.apiSecret) }));
    try {
      const r = await fetchImpl('https://api.cloudinary.com/v1_1/' + c.cloudName + '/image/upload', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString() });
      const up = await r.json().catch(() => ({}));
      if (!r.ok || !up.public_id) throw new Error(String(r.status));
      return { pid: up.public_id, format: String(up.format || m[1]).slice(0, 8) };
    } catch (e) { console.error('cabutan upload', e.message); throw new HttpsError('unavailable', 'Gambar tidak dapat dimuat naik sekarang. Cuba lagi sebentar.'); }
  }
  function signedImg(pr) {
    const c = cfg(); if (!pr || !pr.pid || !c.ok) return null;
    const ts = Math.floor(Date.now() / 1000), p = { public_id: pr.pid, format: pr.format || 'jpg', type: 'authenticated', timestamp: ts, expires_at: ts + 600 };
    return 'https://api.cloudinary.com/v1_1/' + c.cloudName + '/image/download?' + new URLSearchParams(Object.assign({}, p, { api_key: c.apiKey, signature: sign(p, c.apiSecret) })).toString();
  }
  const realUser = (req) => { const uid = requireAuth(req), t = (req.auth && req.auth.token) || {}; if (!t.email || (t.firebase && t.firebase.sign_in_provider === 'anonymous')) throw new HttpsError('permission-denied', 'Log masuk dengan akaun sebenar (E-mel atau Google) dahulu.'); return uid; };
  const audit = (by, action, ref, extra) => db.ref('adminAudit').push(Object.assign({ at: now(), by, action, ref }, extra || {}));
  const getC = async (id) => { const v = IDRE.test(String(id || '')) ? await val('cabutan/' + id) : null; if (!v) throw new HttpsError('not-found', 'Cabutan tidak ditemui.'); return v; };
  const tahap = (c, t) => c.status !== 'lulus' ? c.status : t < c.mula ? 'akan' : t <= c.tamat ? 'aktif' : 'tunggu';

  /* ---------- Penyertaan: dikira daripada pesanan sebenar yang SELESAI ---------- */
  async function entries(id, c) {
    const per = {}, nama = {};
    const add = (u, n, nm) => { if (!u || u === c.org || (c.v && u === c.v)) return; per[u] = Math.min(c.maxE, (per[u] || 0) + n); if (nm && !nama[u]) nama[u] = nm; };
    const ok = (o) => o && o.status === 'selesai' && !o.refund && o.paymentStatus !== 'refunded' && +o.createdAt >= c.mula && +o.createdAt <= c.tamat && +o.total >= c.min;
    if (c.jenis === 'kedai') {
      const all = (await db.ref('vorders/' + c.v).orderByChild('createdAt').startAt(c.mula).endAt(c.tamat).once('value')).val() || {};
      for (const o of Object.values(all)) if (ok(o)) add(o.customerUid, 1, o.name);
    } else {
      const xs = (await db.ref('cabutanAff/' + c.code).orderByChild('at').startAt(c.mula).endAt(c.tamat).once('value')).val() || {};
      await Promise.all(Object.entries(xs).map(async ([oid, a]) => { const o = await val('vorders/' + a.v + '/' + oid); if (ok(o) && o.customerUid === a.c) add(o.customerUid, 1, o.name); }));
    }
    const fr = (await val('cabutanPercuma/' + id)) || {};
    for (const u of Object.keys(fr)) { if (u === c.org || (c.v && u === c.v)) continue; per[u] = (per[u] || 0) + 1; }   // percuma di luar had pembelian
    return { per, nama };
  }

  /* ---------- Cabutan telus (deterministik daripada kod rahsia) ---------- */
  async function cabut(id, by) {
    let lock = false;
    await db.ref('cabutan/' + id + '/drawing').transaction((x) => { if (x && now() - x < 120000) { lock = false; return; } lock = true; return now(); });
    if (!lock) throw new HttpsError('aborted', 'Cabutan sedang dijalankan. Cuba semula sebentar.');
    try {
      const c = await val('cabutan/' + id);
      if (!c || c.status !== 'lulus') throw new HttpsError('failed-precondition', 'Cabutan ini tidak boleh dicabut.');
      if (now() < await jam(c)) throw new HttpsError('failed-precondition', 'Belum tiba masa cabutan (24 jam selepas tempoh tamat, menunggu pesanan selesai).');
      const seed = await val('cabutanRahsia/' + id);
      const { per, nama } = await entries(id, c);
      const uids = Object.keys(per).sort(), list = uids.map((u) => ({ u, n: per[u] }));
      const peserta = list.map((x) => [sha(id + ':' + x.u).slice(0, 12), x.n]);
      const st = {}; let off = 0; for (const x of list) { st[x.u] = off; off += x.n; }   // 🎟️ tiket #1.. mengikut susunan senarai peserta awam
      const win = [], pool = list.slice();
      for (let i = 0; i < c.hadiah.length && pool.length; i++) {
        const tot = pool.reduce((a, x) => a + x.n, 0);
        let k = Number(BigInt('0x' + sha(seed + ':' + i)) % BigInt(tot)), j = 0;
        while (k >= pool[j].n) { k -= pool[j].n; j++; }
        const w = pool.splice(j, 1)[0]; win.push({ i, uid: w.u, rm: c.hadiah[i], tiket: w.n, no: st[w.u] + k + 1 });
      }
      const t = now(), w = {};
      let tak = 0;
      for (let i = win.length; i < c.hadiah.length; i++) tak = r2(tak + c.hadiah[i]);
      for (const x of win) {
        let nm = nama[x.uid]; if (!nm) { const cu = await val('customers/' + x.uid); nm = (cu && (cu.name || cu.nm)) || ''; }
        w['cabutanMenang/' + id + '/' + x.i] = { uid: x.uid, rm: x.rm, nama: topeng(nm), status: 'tuntut', tamatTuntut: t + TUNTUT_MS, at: t, no: x.no };
      }
      w['cabutan/' + id + '/status'] = 'selesai'; w['cabutan/' + id + '/drawing'] = null;
      w['cabutan/' + id + '/keputusan'] = { at: t, by: by || 'auto', seed, peserta, tiket: list.reduce((a, x) => a + x.n, 0), orang: list.length,
        pemenang: win.map((x) => ({ i: x.i, h: sha(id + ':' + x.uid).slice(0, 12), rm: x.rm, no: x.no })) };
      if (tak > 0) { w['cabutanPulang/' + id + '_tak'] = { id, org: c.org, rm: tak, sebab: 'Hadiah tidak berpemenang (peserta tidak mencukupi)', status: 'menunggu', at: t }; }
      await db.ref().update(w);
      await db.ref('cabutanDana/' + id).update({ tiadaPemenang: tak, upAt: t });
      if (push) {
        for (const x of win) push.toUser(x.uid, ['customer'], { title: '🎉 Tahniah! Anda menang Cabutan Bertuah', body: c.tajuk + ' — hadiah RM' + x.rm.toFixed(2) + '. Tuntut dalam 30 hari.', url: 'cabutan.html?id=' + id, tag: 'cb-' + id }).catch(() => {});
        push.toUser(c.org, [c.jenis === 'kedai' ? 'vendor' : 'customer'], { title: '🎁 Cabutan selesai', body: c.tajuk + ': ' + win.length + ' pemenang dipilih.', url: 'cabutan.html?id=' + id, tag: 'cbo-' + id }).catch(() => {});
      }
      return { ok: true, pemenang: win.length };
    } finally { await db.ref('cabutan/' + id + '/drawing').remove().catch(() => {}); }
  }

  /** Hadiah melepasi tempoh tuntutan → dipulangkan kepada penganjur. */
  async function luput(id, c) {
    const m = (await val('cabutanMenang/' + id)) || {}, t = now();
    for (const [i, x] of Object.entries(m)) {
      if (x && x.status === 'tuntut' && t > x.tamatTuntut) {
        await db.ref().update({ ['cabutanMenang/' + id + '/' + i + '/status']: 'luput',
          ['cabutanPulang/' + id + '_' + i]: { id, org: c.org, rm: x.rm, sebab: 'Hadiah #' + (+i + 1) + ' tidak dituntut dalam 30 hari', status: 'menunggu', at: t } });
      }
    }
  }

  function pub(id, c, extra) {
    const t = now();
    return Object.assign({ id, jenis: c.jenis, tajuk: c.tajuk, terma: c.terma || '', orgNama: c.orgNama, v: c.v || null, code: c.code || null, hadiah: c.hadiah,
      jumlah: c.jumlah, min: c.min, maxE: c.maxE, mula: c.mula, tamat: c.tamat, cabutPada: c._jam || c.tamat + HOLD_MS, acara: !!c._ac, tahap: tahap(c, t), hash: c.hash || null,
      soalan: c.soalan ? { q: c.soalan.q, p: c.soalan.p } : null, keputusan: c.keputusan || null }, extra || {});
  }
  async function pemenangPub(id) {
    const m = (await val('cabutanMenang/' + id)) || {};
    return Object.entries(m).map(([i, x]) => ({ i: +i, nama: x.nama, rm: x.rm, status: x.status, dibayarAt: x.dibayarAt || null, ruj: x.ruj4 || null, no: x.no || null })).sort((a, b) => a.i - b.i);
  }
  async function orgCheck(uid, jenis) {
    if (jenis === 'kedai') {
      const vd = await val('vendors/' + uid);
      if (!vd || vd.approved !== true || vd.suspended === true) throw new HttpsError('permission-denied', 'Hanya Vendor yang diluluskan boleh menganjurkan Cabutan Kedai.');
      const sh = await val('vshops/' + uid);
      return { nama: s((sh && (sh.name || sh.n)) || vd.shopName || vd.name || 'Kedai', 60), v: uid };
    }
    const p = await val('pembimbing/' + uid);
    if (!p || p.status !== 'active' || !p.code || (p.hold && p.hold.confirmedFraud)) throw new HttpsError('permission-denied', 'Hanya MYRIDERKU Affiliate yang aktif boleh menganjurkan Cabutan Affiliate.');
    const cu = await val('customers/' + uid);
    return { nama: s((cu && cu.name) || p.name || 'Affiliate ' + p.code, 60), code: p.code };
  }

  const api = {};
  /** Dipanggil oleh marketplace selepas pesanan dicipta melalui pautan Cabutan Affiliate (tiada kesan kewangan). */
  api.noteAff = async (orderId, code, vendorUid, custUid) => {
    try {
      code = String(code || '').toUpperCase(); if (!/^[A-Z0-9]{4,20}$/.test(code)) return;
      const au = await val('refCodes/' + code); if (!au || au === custUid || au === vendorUid) return;
      await db.ref('cabutanAff/' + code + '/' + orderId).set({ v: vendorUid, c: custUid, at: now() });
    } catch (e) { console.error('cabutan noteAff', e.message); }
  };

  api.cabutan = async (req) => {
    const d = req.data || {}, op = String(d.op || ''), t = now();
    if (op === 'info') { const p = (await val('publicConfig/payment')) || {}; return { ok: true, on: await on(), cajPct: CAJ * 100, bayar: { bank: p.bank || '', acc: p.acc || '', name: p.name || '', qr: p.qr || '' } }; }

    /* ---------- Admin ---------- */
    if (op.startsWith('a_')) {
      requireAuth(req); if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const by = req.auth.uid;
      if (op === 'a_senarai') {
        const all = (await db.ref('cabutan').orderByChild('at').limitToLast(300).once('value')).val() || {};
        for (const [id, c] of Object.entries(all)) if (c.status === 'selesai') await luput(id, c);
        const bayar = (await val('cabutanBayar')) || {}, pulang = (await val('cabutanPulang')) || {}, dana = (await val('cabutanDana')) || {};
        const list = Object.entries(all).map(([id, c]) => pub(id, c, { status: c.status, org: c.org, deposit: c.deposit, caj: c.caj, ruj: c.ruj || '', resitAt: c.resitAt || null, nota: c.nota || '', dana: dana[id] || null })).sort((a, b) => (b.status === 'semak') - (a.status === 'semak') || b.mula - a.mula);
        const nm = async (u) => { const b = await val('bankAccounts/' + u); return b ? { status: b.status, bank: b.bankCode, acc: b.accountNo, nama: b.accountName } : null; };
        const q = await Promise.all(Object.entries(bayar).filter(([, x]) => x.status === 'menunggu').map(async ([k, x]) => Object.assign({ k }, x, { bankKini: await nm(x.uid) })));
        const p = await Promise.all(Object.entries(pulang).filter(([, x]) => x.status === 'menunggu').map(async ([k, x]) => Object.assign({ k }, x, { bankKini: await nm(x.org) })));
        return { ok: true, list, bayar: q, pulang: p, cloud: cfg().ok };
      }
      if (op === 'a_peserta') {   // 👥 Admin: senarai & profil peserta cabutan — BACA SAHAJA (kiraan sama seperti cabutan; tiada tulisan, tiada perubahan wang)
        const who = async (u) => { const [c0, r0, v0] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u)]); const C = c0 || {}, R = r0 || {}, V0 = v0 || {};
          return { nama: s(C.name || R.name || V0.name, 60) || null, phone: s(C.phone || R.phone || V0.phone, 20) || null, email: s(C.email || R.email || V0.email, 120) || null, disekat: !!(C.status === 'blocked' || C.blocked) }; };
        const u = s(d.uid, 128);
        if (!u) {
          const id = s(d.id, 60), c = id && await val('cabutan/' + id); if (!c || !c.mula) throw new HttpsError('not-found', 'Cabutan tidak ditemui.');
          const [{ per, nama }, fr, mg] = await Promise.all([entries(id, c), val('cabutanPercuma/' + id), val('cabutanMenang/' + id)]), F = fr || {}, M = mg || {};
          const win = {}; for (const [i, x] of Object.entries(M)) if (x && x.uid) win[x.uid] = { i: +i, rm: x.rm, status: x.status };
          const list = await Promise.all(Object.entries(per).map(async ([pu, n]) => { const w = await who(pu); return Object.assign({ uid: pu, tiket: n, percuma: !!F[pu], menang: win[pu] || null }, w, { nama: w.nama || s(nama[pu], 60) || null }); }));
          list.sort((a, b) => (!!b.menang - !!a.menang) || b.tiket - a.tiket);
          return { ok: true, id, tajuk: c.tajuk, status: c.status, orang: list.length, tiket: list.reduce((a, x) => a + x.tiket, 0), list: list.slice(0, 500) };
        }
        if (!/^[A-Za-z0-9_-]{6,128}$/.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const all = (await db.ref('cabutan').orderByChild('at').limitToLast(40).once('value')).val() || {}, mg = (await val('cabutanMenang')) || {}, ikut = [], menang = [];
        for (const [id, c] of Object.entries(all)) {
          if (!c || !c.mula || c.status === 'draf' || c.status === 'semak' || c.status === 'batal') continue;
          const { per } = await entries(id, c); if (per[u]) ikut.push({ id, tajuk: c.tajuk, status: c.status, tiket: per[u], mula: c.mula, tamat: c.tamat, menang: false });
        }
        for (const [id, m] of Object.entries(mg)) for (const [i, x] of Object.entries(m || {})) if (x && x.uid === u) {
          const c = all[id] || (await val('cabutan/' + id)) || {}; menang.push({ id, tajuk: c.tajuk || '-', i: +i, rm: +x.rm || 0, status: x.status, at: x.at || 0, dibayarAt: x.dibayarAt || null });
          const k = ikut.find((y) => y.id === id); if (k) k.menang = true; }
        ikut.sort((a, b) => b.mula - a.mula); menang.sort((a, b) => b.at - a.at);
        return { ok: true, uid: u, who: await who(u), ikut, menang, stat: { ikut: ikut.length, tiket: ikut.reduce((a, x) => a + x.tiket, 0), menang: menang.length, rm: r2(menang.reduce((a, x) => a + x.rm, 0)), dibayar: r2(menang.filter((x) => x.status === 'dibayar').reduce((a, x) => a + x.rm, 0)) } };
      }
      if (op === 'a_penganjur') {   // 👤 Admin: profil penganjur cabutan — BACA SAHAJA (tiada tulisan, tiada perubahan wang)
        const u = s(d.uid, 128); if (!/^[A-Za-z0-9_-]{6,128}$/.test(u)) throw new HttpsError('invalid-argument', 'ID tidak sah.');
        const [c0, r0, v0, pb, bk, mine] = await Promise.all([val('customers/' + u), val('riders/' + u), val('vendors/' + u), val('pembimbing/' + u), val('bankAccounts/' + u),
          db.ref('cabutan').orderByChild('org').equalTo(u).limitToLast(100).once('value').then((x) => x.val() || {})]);
        const C = c0 || {}, R = r0 || {}, V0 = v0 || {}, dana = {};
        await Promise.all(Object.keys(mine).map(async (id) => { dana[id] = (await val('cabutanDana/' + id)) || null; }));
        const list = Object.entries(mine).map(([id, c]) => ({ id, tajuk: c.tajuk, jenis: c.jenis, status: c.status, jumlah: +c.jumlah || 0, deposit: +c.deposit || 0, caj: +c.caj || 0, mula: c.mula, tamat: c.tamat,
          peserta: c.keputusan ? c.keputusan.orang : null, tiket: c.keputusan ? c.keputusan.tiket : null, dana: dana[id] })).sort((a, b) => (b.mula || 0) - (a.mula || 0));
        const sum = (f) => r2(list.reduce((a, x) => a + f(x), 0)), cnt = (st) => list.filter((x) => x.status === st).length;
        return { ok: true, uid: u, nama: s(C.name || R.name || V0.name, 60) || null, phone: s(C.phone || R.phone || V0.phone, 20) || null, email: s(C.email || R.email || V0.email, 120) || null,
          kedai: s(V0.shop, 60) || null, peranan: [c0 && 'Pelanggan', r0 && 'Rider', v0 && 'Vendor', pb && pb.code && 'Affiliate'].filter(Boolean), kodAff: (pb && pb.code) || null,
          disekat: !!(C.status === 'blocked' || R.suspended || V0.suspended), bank: bk ? { status: bk.status, kod: bk.bankCode, acc: bk.accountNo, nama: bk.accountName } : null,
          stat: { n: list.length, lulus: cnt('lulus'), selesai: cnt('selesai'), batal: cnt('batal'), semak: cnt('semak'), hadiah: sum((x) => x.jumlah), deposit: sum((x) => x.deposit),
            dibayar: sum((x) => +(x.dana && x.dana.dibayar) || 0), dipulang: sum((x) => +(x.dana && x.dana.dipulang) || 0), peserta: list.reduce((a, x) => a + (+x.peserta || 0), 0) }, list: list.slice(0, 30) };
      }
      const id = String(d.id || '');
      if (op === 'a_resit') { const r = await val('cabutanResit/' + id); return { ok: true, img: signedImg(r), ruj: r && r.ruj || '' }; }
      if (op === 'a_qr') { const x = await val('cabutanBayar/' + s(d.k, 60)); return { ok: true, img: x && signedImg(x.qr) }; }
      if (op === 'a_sahkan') {
        const c = await getC(id), jumlah = r2(d.jumlah), ruj = s(d.ruj, 60);
        if (c.status !== 'semak') throw new HttpsError('failed-precondition', 'Cabutan ini tidak menunggu pengesahan deposit.');
        if (normRef(ruj).length < 4) throw new HttpsError('invalid-argument', 'Isi rujukan transaksi bank (sekurang-kurangnya 4 huruf/nombor).');
        if (Math.abs(jumlah - c.deposit) > 0.001) throw new HttpsError('failed-precondition', 'Jumlah diterima mesti tepat RM' + c.deposit.toFixed(2) + '.');
        const seed = crypto.randomBytes(32).toString('hex');
        await db.ref().update({ ['cabutanRahsia/' + id]: seed, ['cabutan/' + id + '/status']: 'lulus', ['cabutan/' + id + '/hash']: sha(seed), ['cabutan/' + id + '/upAt']: t, ['cabutan/' + id + '/nota']: null,
          ['cabutanDana/' + id]: { deposit: c.deposit, caj: c.caj, hadiah: c.jumlah, dibayar: 0, dipulang: 0, ruj, sahAt: t, by } });
        await audit(by, 'cabutan_deposit_sah', id, { rm: c.deposit, ruj });
        if (push) push.toUser(c.org, [c.jenis === 'kedai' ? 'vendor' : 'customer'], { title: '✅ Deposit cabutan disahkan', body: c.tajuk + ' dibuka pada ' + new Date(c.mula + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') + '.', url: 'cabutan.html?id=' + id, tag: 'cbo-' + id }).catch(() => {});
        return { ok: true };
      }
      if (op === 'a_tolak') {
        const c = await getC(id), nota = s(d.sebab, 200);
        if (c.status !== 'semak') throw new HttpsError('failed-precondition', 'Cabutan ini tidak menunggu pengesahan.');
        if (nota.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan sebab supaya penganjur boleh membetulkannya.');
        await db.ref('cabutan/' + id).update({ status: 'draf', nota, upAt: t });
        await audit(by, 'cabutan_deposit_tolak', id, { nota });
        if (push) push.toUser(c.org, [c.jenis === 'kedai' ? 'vendor' : 'customer'], { title: '⚠️ Resit deposit cabutan ditolak', body: nota, url: 'cabutan.html?urus=1', tag: 'cbo-' + id }).catch(() => {});
        return { ok: true };
      }
      if (op === 'a_batal') {
        const c = await getC(id), nota = s(d.sebab, 200);
        if (!['lulus', 'semak', 'draf'].includes(c.status)) throw new HttpsError('failed-precondition', 'Cabutan ini tidak boleh dibatalkan.');
        if (nota.length < 3) throw new HttpsError('invalid-argument', 'Nyatakan sebab pembatalan.');
        const w = { ['cabutan/' + id + '/status']: 'batal', ['cabutan/' + id + '/nota']: nota, ['cabutan/' + id + '/upAt']: t };
        if (c.status === 'lulus') { const rm = t < c.mula ? c.deposit : c.jumlah; w['cabutanPulang/' + id + '_batal'] = { id, org: c.org, rm, sebab: 'Cabutan dibatalkan: ' + nota, status: 'menunggu', at: t }; }
        await db.ref().update(w); await audit(by, 'cabutan_batal', id, { nota });
        return { ok: true };
      }
      if (op === 'a_cabut') return cabut(id, by);
      if (op === 'a_bayar' || op === 'a_pulang') {
        const k = s(d.k, 60), ruj = s(d.ruj, 60), node = op === 'a_bayar' ? 'cabutanBayar/' : 'cabutanPulang/';
        if (normRef(ruj).length < 4) throw new HttpsError('invalid-argument', 'Isi rujukan pemindahan bank.');
        const x = await val(node + k); if (!x || x.status !== 'menunggu') throw new HttpsError('failed-precondition', 'Arahan ini tidak menunggu bayaran.');
        const w = { [node + k + '/status']: 'dibayar', [node + k + '/ruj']: ruj, [node + k + '/dibayarAt']: t, [node + k + '/by']: by };
        if (op === 'a_bayar') { w['cabutanMenang/' + x.id + '/' + x.i + '/status'] = 'dibayar'; w['cabutanMenang/' + x.id + '/' + x.i + '/dibayarAt'] = t; w['cabutanMenang/' + x.id + '/' + x.i + '/ruj4'] = normRef(ruj).slice(-4); }
        await db.ref().update(w);
        await db.ref('cabutanDana/' + x.id + '/' + (op === 'a_bayar' ? 'dibayar' : 'dipulang')).transaction((n) => r2((+n || 0) + x.rm));
        await audit(by, op === 'a_bayar' ? 'cabutan_hadiah_dibayar' : 'cabutan_pulang_dibayar', k, { rm: x.rm, ruj });
        if (push) push.toUser(op === 'a_bayar' ? x.uid : x.org, ['customer', 'vendor'], { title: op === 'a_bayar' ? '💸 Hadiah cabutan telah dipindahkan' : '💸 Wang cabutan dipulangkan', body: 'RM' + r2(x.rm).toFixed(2) + ' dipindahkan ke akaun bank anda (ruj. ****' + normRef(ruj).slice(-4) + ').', url: 'cabutan.html?id=' + x.id, tag: 'cbp-' + k }).catch(() => {});
        return { ok: true };
      }
      throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    }

    /* ---------- Awam ---------- */
    if (!(await on())) throw new HttpsError('failed-precondition', 'Cabutan Bertuah belum dibuka.');
    if (op === 'senarai') {
      const all = (await db.ref('cabutan').orderByChild('at').limitToLast(300).once('value')).val() || {};
      const v = d.v ? String(d.v) : null, code = d.code ? String(d.code).toUpperCase() : null;
      const list = Object.entries(all).filter(([, c]) => (c.status === 'lulus' || (c.status === 'selesai' && t - c.tamat < 45 * 864e5)) && (!v || c.v === v) && (!code || c.code === code))
        .map(([id, c]) => pub(id, c)).sort((a, b) => (a.tahap === 'aktif' ? 0 : a.tahap === 'akan' ? 1 : 2) - (b.tahap === 'aktif' ? 0 : b.tahap === 'akan' ? 1 : 2) || a.tamat - b.tamat).slice(0, 40);
      return { ok: true, list };
    }
    if (op === 'ingat') {   // 🔔 Ingatkan saya sebelum Malam Cabutan
      const uid = realUser(req), id = String(d.id || ''), c = await getC(id);
      if (!(await acara())) throw new HttpsError('failed-precondition', 'Malam Cabutan belum diaktifkan.');
      if (c.status !== 'lulus') throw new HttpsError('failed-precondition', 'Cabutan ini sudah selesai.');
      const v = d.on === false ? null : true; await db.ref('cabutanIngat/' + id + '/' + uid).set(v); return { ok: true, on: !!v };
    }
    if (op === 'lihat') {
      const id = String(d.id || ''); let c = await getC(id);
      if (!['lulus', 'selesai'].includes(c.status)) {
        const uid = req.auth && req.auth.uid; if (!uid || (uid !== c.org && !isAdmin(req))) throw new HttpsError('not-found', 'Cabutan tidak ditemui.');
      }
      const ac = await acara(); c._ac = ac; c._jam = await jam(c, ac);
      if (c.status === 'lulus' && t >= c._jam) { try { await cabut(id, 'auto'); } catch (e) { if (e.code !== 'aborted') console.error('cabut auto', id, e.message); } c = await getC(id); c._ac = ac; c._jam = await jam(c, ac); }   // 🎲 cabutan automatik bila tiba masanya
      if (c.status === 'selesai') await luput(id, c);
      const out = pub(id, c, { pemenang: c.status === 'selesai' ? await pemenangPub(id) : [] });
      const uid = req.auth && req.auth.uid;
      if (uid) {
        if (c.status === 'lulus') { const { per } = await entries(id, c); out.saya = { tiket: per[uid] || 0, percuma: !!(await val('cabutanPercuma/' + id + '/' + uid)) }; }
        if (c.status === 'selesai' && c.keputusan && Array.isArray(c.keputusan.peserta)) {   // 🎟️ julat nombor tiket saya (dikira daripada senarai awam)
          const h = sha(id + ':' + uid).slice(0, 12); let o = 0;
          for (const [ph, n] of c.keputusan.peserta) { if (ph === h) { out.saya = { tiket: n, no: [o + 1, o + n] }; break; } o += n; }
        }
        if (ac && c.status === 'lulus') out.ingat = !!(await val('cabutanIngat/' + id + '/' + uid));
        const m = (await val('cabutanMenang/' + id)) || {};
        const mine = Object.entries(m).find(([, x]) => x.uid === uid);
        if (mine) out.menang = { i: +mine[0], rm: mine[1].rm, status: mine[1].status, tamatTuntut: mine[1].tamatTuntut };
        if (uid === c.org) out.penganjur = { status: c.status, deposit: c.deposit, caj: c.caj, nota: c.nota || '', dana: (await val('cabutanDana/' + id)) || null };
      }
      return { ok: true, c: out };
    }

    /* ---------- Peserta ---------- */
    if (op === 'percuma') {
      const uid = realUser(req), id = String(d.id || ''), c = await getC(id);
      if (tahap(c, t) !== 'aktif') throw new HttpsError('failed-precondition', 'Cabutan ini tidak dibuka untuk penyertaan sekarang.');
      if (uid === c.org || uid === c.v) throw new HttpsError('permission-denied', 'Penganjur tidak boleh menyertai cabutan sendiri.');
      if (Number(d.jawapan) !== c.soalan.b) throw new HttpsError('invalid-argument', 'Jawapan belum tepat. Baca soalan sekali lagi.');
      let dup = false;
      await db.ref('cabutanPercuma/' + id + '/' + uid).transaction((x) => { if (x) { dup = true; return; } return t; });
      if (dup) throw new HttpsError('already-exists', 'Anda sudah menuntut penyertaan percuma untuk cabutan ini.');
      return { ok: true };
    }
    if (op === 'tuntut') {
      const uid = realUser(req), id = String(d.id || ''), c = await getC(id);
      const m = (await val('cabutanMenang/' + id)) || {}, ent = Object.entries(m).find(([, x]) => x.uid === uid);
      if (!ent) throw new HttpsError('permission-denied', 'Anda bukan pemenang cabutan ini.');
      const [i, x] = ent;
      if (x.status !== 'tuntut') throw new HttpsError('failed-precondition', x.status === 'luput' ? 'Tempoh tuntutan telah tamat.' : 'Hadiah ini sudah dituntut.');
      if (t > x.tamatTuntut) { await luput(id, c); throw new HttpsError('failed-precondition', 'Tempoh tuntutan telah tamat.'); }
      if (Number(d.jawapan) !== c.soalan.b) throw new HttpsError('invalid-argument', 'Jawapan soalan kemahiran belum tepat. Cuba lagi.');
      const b = await bank.verifiedBank(uid);   // mesej jelas jika belum isi / belum disahkan oleh Pasukan Pengesahan
      const qr = await upPriv(d.qr, 'myriderku/cabutan-qr', id + '_' + i);
      let ok = false;
      await db.ref('cabutanMenang/' + id + '/' + i + '/status').transaction((st) => { if (st == null) return null; if (st !== 'tuntut') { ok = false; return; } ok = true; return 'menunggu_bayar'; });
      if (!ok) throw new HttpsError('failed-precondition', 'Hadiah ini sudah dituntut.');
      await db.ref().update({ ['cabutanMenang/' + id + '/' + i + '/tuntutAt']: t, ['cabutanMenang/' + id + '/' + i + '/namaPenuh']: d.namaPenuh === true || null,
        ['cabutanBayar/' + id + '_' + i]: { id, i: +i, uid, rm: x.rm, tajuk: c.tajuk, bank: { kod: b.bankCode, acc: b.accountNo, nama: b.accountName }, qr: qr || null, status: 'menunggu', at: t } });
      if (d.namaPenuh === true && b.accountName) await db.ref('cabutanMenang/' + id + '/' + i + '/nama').set(s(b.accountName, 40).split(' ').slice(0, 2).join(' '));
      if (push) push.toAdmins({ title: '🎁 Tuntutan hadiah cabutan', body: 'RM' + x.rm.toFixed(2) + ' — ' + c.tajuk + '. Sila pindahkan & tanda dibayar.', url: 'admin-cabutan.html', tag: 'adm-cb' }, 'cabutan').catch(() => {});
      return { ok: true, status: 'menunggu_bayar' };
    }

    /* ---------- Penganjur ---------- */
    const uid = realUser(req);
    if (op === 'saya') {
      const ids = Object.keys((await val('cabutanU/' + uid)) || {});
      const xs = await Promise.all(ids.map(async (id) => { const c = await val('cabutan/' + id); return c && pub(id, c, { status: c.status, deposit: c.deposit, caj: c.caj, nota: c.nota || '', dana: await val('cabutanDana/' + id), pemenang: c.status === 'selesai' ? await pemenangPub(id) : [] }); }));
      const vd = await val('vendors/' + uid), p = await val('pembimbing/' + uid);
      return { ok: true, list: xs.filter(Boolean).sort((a, b) => b.mula - a.mula), boleh: { kedai: !!(vd && vd.approved === true), affiliate: !!(p && p.status === 'active' && p.code) } };
    }
    if (op === 'cipta') {
      const jenis = d.jenis === 'affiliate' ? 'affiliate' : 'kedai', o = await orgCheck(uid, jenis);
      const tajuk = s(d.tajuk, 80); if (tajuk.length < 5) throw new HttpsError('invalid-argument', 'Tajuk cabutan sekurang-kurangnya 5 aksara.');
      const hadiah = (Array.isArray(d.hadiah) ? d.hadiah : []).map(r2);
      if (!hadiah.length || hadiah.length > 20 || hadiah.some((x) => !(x >= 5 && x <= 10000))) throw new HttpsError('invalid-argument', 'Hadiah: 1 hingga 20 pemenang, setiap hadiah RM5 hingga RM10,000.');
      const jumlah = r2(hadiah.reduce((a, x) => a + x, 0)); if (jumlah < 20) throw new HttpsError('invalid-argument', 'Jumlah hadiah minimum RM20.');
      hadiah.sort((a, b) => b - a);
      const min = r2(d.min); if (!(min >= 5 && min <= 1000)) throw new HttpsError('invalid-argument', 'Belanja minimum setiap penyertaan: RM5 hingga RM1,000.');
      const maxE = Math.max(1, Math.min(20, Math.round(+d.maxE || 10)));
      const mula = Math.round(+d.mula), tamat = Math.round(+d.tamat);
      if (!(mula > t - 3600e3 && mula < t + 60 * 864e5)) throw new HttpsError('invalid-argument', 'Tarikh mula mesti dalam 60 hari akan datang.');
      if (!(tamat - mula >= 864e5 && tamat - mula <= 31 * 864e5)) throw new HttpsError('invalid-argument', 'Tempoh cabutan: 1 hingga 31 hari.');
      const q = s(d.soalan, 160), p = (Array.isArray(d.pilihan) ? d.pilihan : []).map((x) => s(x, 60)).filter(Boolean), b = Math.round(+d.betul);
      if (q.length < 8 || p.length !== 3 || !(b >= 0 && b <= 2)) throw new HttpsError('invalid-argument', 'Isi soalan kemahiran dengan 3 pilihan jawapan dan tandakan jawapan yang betul.');
      const deposit = depositOf(jumlah), caj = r2(deposit - jumlah);
      const id = 'cb' + t.toString(36) + crypto.randomBytes(3).toString('hex');
      const rec = { jenis, org: uid, orgNama: o.nama, v: o.v || null, code: o.code || null, tajuk, hadiah, jumlah, deposit, caj, min, maxE, mula, tamat,
        soalan: { q, p, b }, terma: s(d.terma, 600), status: 'draf', at: t, upAt: t };
      await db.ref().update({ ['cabutan/' + id]: rec, ['cabutanU/' + uid + '/' + id]: t });
      return { ok: true, id, deposit, caj, jumlah };
    }
    const id = String(d.id || ''), c = await getC(id);
    if (c.org !== uid) throw new HttpsError('permission-denied', 'Cabutan ini bukan milik anda.');
    if (op === 'resit') {
      if (c.status !== 'draf') throw new HttpsError('failed-precondition', 'Resit hanya boleh dihantar untuk cabutan draf.');
      if (c.mula < t - 3600e3) throw new HttpsError('failed-precondition', 'Tarikh mula telah berlalu. Cipta cabutan baharu dengan tarikh baharu.');
      const ruj = s(d.ruj, 60); if (normRef(ruj).length < 4) throw new HttpsError('invalid-argument', 'Isi nombor rujukan transaksi bank.');
      const up = await upPriv(d.img, 'myriderku/cabutan-resit', id);
      await db.ref().update({ ['cabutan/' + id + '/status']: 'semak', ['cabutan/' + id + '/ruj']: ruj, ['cabutan/' + id + '/resitAt']: t, ['cabutan/' + id + '/nota']: null,
        ['cabutanResit/' + id]: Object.assign({ ruj, at: t }, up || {}) });
      if (push) push.toAdmins({ title: '🎁 Deposit cabutan baharu', body: 'RM' + c.deposit.toFixed(2) + ' — ' + c.tajuk + '. Semak penyata bank & sahkan.', url: 'admin-cabutan.html', tag: 'adm-cb' }, 'cabutan').catch(() => {});
      return { ok: true, status: 'semak', gambar: !!up };
    }
    if (op === 'padam') {
      if (c.status !== 'draf') throw new HttpsError('failed-precondition', 'Hanya cabutan draf (belum dibayar) boleh dipadam.');
      await db.ref('cabutan/' + id + '/status').set('batal'); return { ok: true };
    }
    if (op === 'cabut') return cabut(id, uid);
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };
  /** 🔔 Peringatan Malam Cabutan: ~1 jam dan ~5 minit sebelum. Sekali sahaja setiap peringkat (transaksi). Peserta bertiket + yang tekan Ingatkan saya. */
  async function ingatkan() {
    if (!(await on()) || !(await acara()) || !push) return { sent: 0 };
    const all = (await db.ref('cabutan').orderByChild('status').equalTo('lulus').once('value')).val() || {}, t = now(); let sent = 0;
    for (const [id, c] of Object.entries(all)) {
      if (!c || t < c.tamat) continue;
      const J = await jam(c, true), dt = J - t; if (dt <= 0) continue;
      const tahap = dt <= 10 * 6e4 ? 'm5' : dt <= 75 * 6e4 ? 'h1' : null; if (!tahap) continue;
      let go = false; await db.ref('cabutan/' + id + '/ingat/' + tahap).transaction((x) => { if (x) { go = false; return; } go = true; return t; });
      if (!go) continue;
      const { per } = await entries(id, c), ing = (await val('cabutanIngat/' + id)) || {};
      const uids = Array.from(new Set(Object.keys(per).concat(Object.keys(ing)))).slice(0, 2000);
      const mins = Math.max(1, Math.round(dt / 6e4)), msg = tahap === 'm5'
        ? { title: '🥁 ' + mins + ' minit lagi! Malam Cabutan bermula', body: c.tajuk + ' — buka sekarang & tonton nombor tiket bertuah didedahkan.' }
        : { title: '🎉 Malam Cabutan jam 9:00 malam ini', body: c.tajuk + ' — hadiah RM' + (+c.jumlah || 0).toFixed(2) + '. Jangan terlepas detik cabutan!' };
      for (let i = 0; i < uids.length; i += 50) await Promise.all(uids.slice(i, i + 50).map((u) => push.toUser(u, ['customer'], Object.assign({ url: 'cabutan.html?id=' + id, tag: 'cbi-' + id }, msg)).then(() => { sent++; }).catch(() => {})));
    }
    return { sent };
  }
  return { api, noteAff: api.noteAff, depositOf, ingatkan };
};
