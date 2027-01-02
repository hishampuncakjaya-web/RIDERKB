/* 📅 PERINGATAN PENTING + 🤲 doa baik (Dis 2026). Suis: peringatanPenting (lalai MATI). Kos sifar, tiada wang.
   Pengguna isi tarikh sendiri (hanya dilihat oleh pengguna itu): lesen, road tax, insurans, servis (tarikh terakhir + selang bulan),
   hari jadi (hari & bulan sahaja), Vendor: lesen PBT, sijil halal, suntikan tifoid. Lesen Rider diambil terus daripada pengesahan identiti (kyc).
   Notifikasi: 30, 14, 7, 1 hari sebelum, hari tamat & selepas tamat (sekali bagi setiap peringkat). Setiap mesej disertakan doa rawak
   (bahasa sopan & sesuai untuk semua); pengguna boleh matikan doa. Nod pelayan sahaja: ingat/u/{uid}. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const UID = /^[A-Za-z0-9_-]{1,128}$/, DT = /^\d{4}-\d{2}-\d{2}$/, MD = /^\d{2}-\d{2}$/;
const JENIS = {
  lesen: ['🪪', 'Lesen memandu'], roadtax: ['🚦', 'Road tax (LKM)'], insurans: ['🛡️', 'Insurans kenderaan'],
  pbt: ['🏪', 'Lesen perniagaan PBT'], halal: ['✅', 'Sijil halal'], tifoid: ['💉', 'Suntikan tifoid pengendali makanan'],
};
const STAGE = [30, 14, 7, 1, 0, -1];
const DOA = {
  jalan: ['Semoga sentiasa dilindungi dalam setiap perjalanan, selamat pergi dan selamat pulang kepada keluarga. 🤲',
    'Semoga dipermudahkan segala urusan dan dijauhkan daripada segala musibah di jalan raya.',
    'Semoga setiap kilometer anda membawa rezeki yang baik dan melimpah.',
    'Semoga Tuhan memelihara anda dan keluarga, dan memudahkan setiap langkah anda hari ini.',
    'Semoga urusan anda dilancarkan, hati tenang dan perjalanan sentiasa selamat.',
    'Semoga penat lelah anda menjadi rezeki yang membahagiakan untuk orang tersayang.',
    'Semoga anda sentiasa sihat, selamat dan dimurahkan rezeki.'],
  niaga: ['Semoga perniagaan anda terus maju, dimurahkan rezeki dan dikurniakan pelanggan yang baik.',
    'Semoga segala urusan kedai dipermudahkan dan setiap jualan membawa kegembiraan.',
    'Semoga usaha anda menjadi rezeki yang baik dan berpanjangan.',
    'Semoga kedai anda sentiasa ramai pelanggan dan hati sentiasa tenang. 🤲',
    'Semoga kejujuran anda berniaga dibalas dengan rezeki yang melimpah.',
    'Semoga dipermudahkan urusan dan diberi kesihatan untuk terus berbakti kepada pelanggan.'],
  lahir: ['Semoga dipanjangkan umur dalam kesihatan, dimurahkan rezeki yang baik dan melimpah, dibahagiakan bersama keluarga, dan dipermudahkan segala urusan. 🤍',
    'Semoga tahun ini membawa lebih banyak kebahagiaan, ketenangan hati, kejayaan dan rezeki yang melimpah.',
    'Semoga sentiasa dikurniakan kesihatan yang baik, keluarga yang harmoni, sahabat yang setia dan hati yang tenang.',
    'Semoga setiap impian yang baik dimakbulkan, dan setiap langkah anda dipermudahkan.',
    'Semoga hidup anda dipenuhi kebahagiaan, kasih sayang dan kejayaan.',
    'Semoga umur yang bertambah membawa lebih banyak kebaikan, ilmu yang bermanfaat dan rezeki yang luas.',
    'Semoga anda sentiasa dilindungi, dimudahkan urusan dan dikelilingi orang-orang yang menyayangi anda.'],
};
/* Bergilir ikut hari & pengguna: ayat hari ini tidak sama dengan semalam */
const pick = (a, uid) => a[(Math.floor((Date.now() + 8 * 3600e3) / 864e5) + [...String(uid || '')].reduce((n, c) => n + c.charCodeAt(0), 0)) % a.length];

module.exports = (db, requireAuth, deps) => {
  deps = deps || {};
  const feat = deps.feat, push = deps.push, nowF = deps.now || (() => Date.now());
  const on = async () => !!(feat && await feat.isOn('peringatanPenting'));
  const val = async (p) => (await db.ref(p).once('value')).val();
  const myt = (t) => new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const days = (date, t) => Math.round((Date.parse(date + 'T00:00:00+08:00') - Date.parse(myt(t) + 'T00:00:00+08:00')) / 864e5);
  const addM = (date, m) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
  const roleOf = async (uid) => ((await val('vendors/' + uid + '/approved')) != null ? 'vendor' : (await val('riders/' + uid + '/name')) != null ? 'rider' : 'customer');

  /** Senarai peringatan pengguna + bilangan hari berbaki. */
  async function list(uid, t) {
    const [u, k] = await Promise.all([val('ingat/u/' + uid), val('kyc/' + uid + '/licenseExpiry')]);
    const x = u || {}, dd = Object.assign({}, x.d || {}), items = [];
    if (!dd.lesen && k && DT.test(String(k))) { dd.lesen = String(k); }
    Object.keys(JENIS).forEach((j) => { if (dd[j]) items.push({ k: j, em: JENIS[j][0], t: JENIS[j][1], date: dd[j], left: days(dd[j], t), kyc: j === 'lesen' && !(x.d || {}).lesen && !!k }); });
    if (x.servis && DT.test(x.servis.at || '')) { const due = addM(x.servis.at, Number(x.servis.b) || 3); items.push({ k: 'servis', em: '🔧', t: 'Servis kenderaan', date: due, last: x.servis.at, b: Number(x.servis.b) || 3, left: days(due, t) }); }
    items.sort((a, b) => a.left - b.left);
    return { items, lahir: x.lahir || null, doa: x.doa !== false, role: x.r || null };
  }

  async function api(req) {
    const uid = requireAuth(req), d = (req && req.data) || {}, t = nowF();
    if (!(await on())) throw new HttpsError('failed-precondition', 'Ciri ini belum diaktifkan.');
    const ref = db.ref('ingat/u/' + uid), op = String(d.op || 'senarai');
    if (op === 'set') {
      const k = String(d.k || ''), up = {};
      if (k === 'lahir') { const v = String(d.v || ''); if (v && !MD.test(v)) throw new HttpsError('invalid-argument', 'Format hari jadi: MM-DD.'); up.lahir = v || null; }
      else if (k === 'servis') { const at = String(d.at || ''), b = Math.floor(Number(d.b) || 3); if (!DT.test(at) || b < 1 || b > 12) throw new HttpsError('invalid-argument', 'Tarikh servis atau selang tidak sah.'); up.servis = { at, b }; up['sent/servis'] = null; }
      else if (JENIS[k]) { const v = String(d.v || ''); if (v && !DT.test(v)) throw new HttpsError('invalid-argument', 'Tarikh tidak sah.'); up['d/' + k] = v || null; up['sent/' + k] = null; }
      else throw new HttpsError('invalid-argument', 'Jenis tidak sah.');
      up.r = await roleOf(uid); up.at = t;
      await ref.update(up); await db.ref('ingat/idx/' + uid).set(true);
    } else if (op === 'padam') {
      const k = String(d.k || ''); if (k === 'servis') await ref.update({ servis: null, 'sent/servis': null }); else if (JENIS[k]) await ref.update({ ['d/' + k]: null, ['sent/' + k]: null }); else if (k === 'lahir') await ref.update({ lahir: null });
    } else if (op === 'doa') { await ref.update({ doa: !!d.v }); }
    return Object.assign({ ok: true }, await list(uid, t));
  }

  const msgFor = (it, n, doa, role) => {
    const when = n > 1 ? 'tamat dalam ' + n + ' hari (' + it.date + ').' : n === 1 ? 'tamat ESOK (' + it.date + ').' : n === 0 ? 'tamat HARI INI.' : 'sudah tamat tempoh. Sila perbaharui segera.';
    const title = it.k === 'servis' ? (n > 0 ? '🔧 Servis kenderaan dalam ' + n + ' hari' : '🔧 Sudah tiba masa servis kenderaan') : it.em + ' ' + it.t + ' ' + (n > 1 ? 'tamat dalam ' + n + ' hari' : n === 1 ? 'tamat esok' : n === 0 ? 'tamat hari ini' : 'sudah tamat');
    const body0 = it.k === 'servis' ? 'Jaga kenderaan, jaga diri.' : it.t + ' anda ' + when;
    const bank = /^(pbt|halal|tifoid)$/.test(it.k) ? DOA.niaga : DOA.jalan;
    return { title, body: body0 + (doa ? ' ' + pick(bank, typeof uid !== 'undefined' ? uid : it.k) : '') };
  };

  /** Harian (Vercel Cron): hantar peringatan mengikut peringkat; sekali sahaja bagi setiap peringkat. */
  async function daily(t) {
    t = t || nowF(); if (!(await on())) return { sent: 0, off: true };
    const idx = (await val('ingat/idx')) || {}, today = myt(t), md = today.slice(5);
    // Rider berlesen (kyc) yang tamat dalam 31 hari turut dimasukkan walaupun belum buka skrin peringatan
    const ky = (await val('kyc')) || {};
    Object.keys(ky).forEach((u) => { const e = ky[u] && ky[u].licenseExpiry; if (UID.test(u) && e && DT.test(String(e)) && days(String(e), t) <= 31 && days(String(e), t) >= -1) idx[u] = true; });
    let sent = 0;
    for (const uid of Object.keys(idx).filter((u) => UID.test(u)).slice(0, 3000)) {
      const L = await list(uid, t), x = (await val('ingat/u/' + uid)) || {}, role = x.r || (ky[uid] ? 'rider' : 'customer'), sentM = x.sent || {}, up = {};
      const url = (role === 'vendor' ? 'vendor.html' : role === 'rider' ? 'rider.html' : 'customer.html') + '#buka=Peringatan Penting';
      for (const it of L.items) {
        const st = STAGE.find((s) => it.left === s) ?? (it.left < -1 && it.left >= -30 && it.left % 7 === 0 ? it.left : null);
        if (st == null) continue; const tag = st + '|' + it.date; if (sentM[it.k] === tag) continue;
        if (it.k === 'servis' && !(st === 7 || st === 0 || st < 0)) continue;
        const m = msgFor(it, it.left, L.doa, role);
        if (push && push.toUser) { await push.toUser(uid, null, { title: m.title, body: m.body, url, tag: 'ingat-' + it.k }).catch(() => {}); sent++; }
        up['sent/' + it.k] = tag;
      }
      if (L.lahir === md && sentM.lahir !== today.slice(0, 4)) {
        if (push && push.toUser) { await push.toUser(uid, null, { title: '🎂 Selamat Hari Jadi daripada MYRIDERKU!', body: pick(DOA.lahir, uid), url, tag: 'ingat-lahir' }).catch(() => {}); sent++; }
        up['sent/lahir'] = today.slice(0, 4);
      }
      if (Object.keys(up).length) await db.ref('ingat/u/' + uid).update(up);
    }
    return { sent };
  }

  return { api, daily, list, DOA };
};
