/* 🤍 SAMBUTAN & SEMANGAT (suis sambutanSemangat, lalai MATI). Kos sifar, tiada wang disentuh.
   Pengguna BAHARU sahaja (akaun / pendaftaran peranan ≤ 3 hari ketika pertama kali membuka app). Paling banyak 4 sentuhan bagi setiap peranan:
     hari 0  : kad sambutan dalam app (sekali) + butang WhatsApp
     hari 2  : push bantuan, HANYA jika belum bermula
     hari 7  : push semangat + satu tip
     pencapaian sebenar : pesanan / jualan pertama SELESAI (daripada data sebenar)
   Rider & Vendor: kiraan hari bermula selepas DILULUSKAN (sebelum itu kycRemind sudah membimbing Rider; Vendor hanya menunggu Admin).
   Satu push sehari bagi setiap orang. Selepas 60 hari rekod dibuang. Pengguna boleh menghentikannya (op 'henti').
   WhatsApp percuma sahaja: pengguna sendiri menekan butang (kod peribadi) → bot membalas; mesej lain ikut WhatsApp hanya jika tetingkap 24 jam masih terbuka.
   Data (pelayan sahaja): semangat/u/{uid}/{peranan} = {at, lu, d0, d2, d7, c, cv, kod, wa}, semangat/off/{uid}, semangat/kod/{KOD} = {u, r}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const { pick } = require('./lembut'), asal = require('./asal');
const HARI = 864e5, UID = /^[A-Za-z0-9_-]{1,128}$/, PERANAN = ['rider', 'vendor', 'customer'], KOD = /^[A-HJ-NP-Z2-9]{8}$/;
const TETAP_HARI = 3, BUANG = 60;

/* Setiap mesej: [tajuk (Hook), isi (Problem → Agitate → Relatable → Solution), CTA]. Tiada janji pendapatan. */
const AYAT = {
  rider: {
    d0: [
      ['Anda bukan orang biasa-biasa 🤍', 'Ramai yang menyimpan cita-cita, tetapi langkah pertama selalu terasa paling berat dan akhirnya tertangguh. Kita semua pernah begitu. Anda sudah melangkah, dan kami akan bersama anda sampai siap.'],
      ['Terima kasih kerana berani bermula 🤍', 'Memulakan sesuatu yang baharu memang mendebarkan, dan rasa ragu boleh membuat kita berhenti di tengah jalan. Ramai Rider pernah merasainya. Ambil satu langkah sahaja hari ini, kami bantu yang seterusnya.'],
      ['Keluarga kita bertambah seorang lagi 🤍', 'Mencari rezeki kadang-kadang terasa seperti berjalan seorang diri, dan hari yang panjang terasa lebih berat begitu. Di sini anda ada kawan seperjalanan. Jom siapkan langkah seterusnya bersama.']],
    lulus: [['🏆 Anda sudah sah menjadi Rider MYRIDERKU!', 'Bukan mudah melalui setiap tapisan, dan anda berjaya dengan usaha sendiri. Tekan Online apabila anda bersedia. Selamat jalan, selamat pulang 🤍']],
    d2: [['🛵 Hari pertama anda masih menunggu', 'Permulaan memang rasa kekok, dan semakin lama ditangguh semakin berat rasanya. Ramai Rider begitu pada mulanya 🤍 Buka app, tekan Online walaupun sekejap, dan biasakan diri dahulu.'],
      ['🤍 Tidak perlu tunggu sempurna', 'Kadang-kadang kita menunggu masa yang sesuai sampai semangat menjadi sejuk. Itu biasa. Cuba Online sejam di kawasan yang anda kenal. Kalau ada yang tidak jelas, kami sedia membantu.']],
    d7: [['🌤️ Seminggu bersama kami, terima kasih', 'Ada hari yang laju, ada hari yang sunyi. Hari yang sunyi bukan tanda anda gagal, semua Rider melaluinya 🤍 Tip: cuba Online pada waktu makan dan semak kenderaan setiap pagi.'],
      ['💪 Seminggu, dan anda masih di sini', 'Istiqamah itu yang paling sukar, dan ramai yang berhenti terlalu awal 🤍 Tip: beritahu pelanggan awal jika lewat. Kejujuran kecil begini yang membuat orang mengingati anda.']],
    c: [['🎉 Penghantaran pertama anda selesai!', 'Seseorang menerima barangnya hari ini kerana anda. Yang pertama selalu paling mendebarkan, dan anda sudah melepasinya 🤍 Teruskan dengan selamat.'],
      ['🎉 Satu penghantaran, satu kepercayaan', 'Pelanggan mempercayai anda, dan anda menunaikannya. Simpan rasa bangga ini untuk hari yang penat nanti 🤍']] },
  vendor: {
    d0: [
      ['Di sebalik kedai anda, ada usaha yang kami nampak 🤍', 'Bangun awal, tutup lewat, dan masih risau tiada pelanggan yang tahu. Rasa penat itu berganda apabila tiada siapa menghargainya. Ramai peniaga melaluinya. Mulai hari ini, anda tidak berniaga seorang diri.'],
      ['Selamat datang, tauke yang berani 🤍', 'Membuka kedai perlukan keberanian yang ramai orang tidak ada. Sayangnya, kedai yang bagus pun boleh sunyi jika orang tidak tahu ia wujud. Mari kita perkenalkan kedai anda, satu langkah dahulu.'],
      ['Kedai kecil, hati besar 🤍', 'Anda jaga pelanggan setiap hari, tetapi siapa yang menjaga peniaga? Beban itu mudah membuat semangat luntur, dan anda bukan seorang. Kami bantu anda dikenali jiran di kawasan anda.']],
    lulus: [['✅ Kedai anda sudah diluluskan!', 'Terima kasih kerana sabar menunggu 🤍 Tinggal satu langkah sebelum pelanggan boleh memesan: lengkapkan profil dan tambah produk pertama anda.'],
      ['🎉 Berita baik untuk kedai anda!', 'Kedai anda sudah diluluskan. Kami bangga anda sebahagian daripada keluarga MYRIDERKU 🤍 Tambah produk pertama supaya pelanggan mula mengenali anda.']],
    d2: [['🍽️ Rak kedai anda masih kosong', 'Pelanggan yang singgah belum nampak apa yang anda jual, dan mereka mungkin pergi ke tempat lain. Kami faham, hari berniaga memang sibuk 🤍 Tambah satu produk paling laris dahulu, itu sudah cukup untuk bermula.'],
      ['🤍 Mula dengan satu produk sahaja', 'Mengisi menu penuh terasa banyak kerjanya, lalu tertangguh. Biasa sangat berlaku. Pilih satu sahaja hari ini, dan sambung yang lain bila lapang.']],
    d2b: [['📣 Menu sudah siap, jom kenalkan kedai', 'Kedai yang baik pun perlukan orang pertama yang tahu. Ramai peniaga segan hendak berkongsi 🤍 Hantar pautan kedai anda kepada lima pelanggan tetap hari ini.']],
    d7: [['🌤️ Seminggu bersama, terima kasih tauke', 'Ada hari ramai, ada hari sunyi, dan hari sunyi memang mencabar hati. Semua kedai melaluinya 🤍 Tip: gambar yang terang dan menu yang sentiasa dikemas kini membantu pelanggan lebih yakin.'],
      ['💪 Seminggu, dan kedai anda masih berdiri', 'Berniaga ialah kerja orang yang sabar 🤍 Tip: jawab pesanan dengan cepat dan ucapkan terima kasih. Pelanggan ingat cara mereka dilayan.']],
    c: [['🎉 Jualan pertama anda di MYRIDERKU!', 'Seseorang memilih kedai anda hari ini. Itu bukan perkara kecil 🤍 Terima kasih kerana melayan mereka dengan baik.'],
      ['🎉 Pelanggan pertama sudah merasai hasil tangan anda', 'Di sebaliknya ada penat yang orang tidak nampak, dan kami nampak 🤍 Teruskan, tauke.']] },
  customer: {
    d0: [
      ['Terima kasih kerana memilih yang tempatan 🤍', 'Urusan harian kadang-kadang menumpuk, dan masa bersama keluarga pula yang terkorban. Kita semua pernah rasa begitu. Mulai hari ini, biar jiran anda bantu ambil dan hantar.'],
      ['Anda baru sahaja membantu satu komuniti 🤍', 'Kedai kecil dan Rider tempatan bergantung kepada orang yang sudi memilih mereka. Tanpa itu, satu demi satu akan tutup. Terima kasih kerana menjadi antara yang peduli.'],
      ['Selamat datang ke keluarga kita 🤍', 'Hujan, anak kecil, kerja bertimbun: ada hari kita memang tidak sempat keluar. Memaksa diri pula membuat kita bertambah penat. Tidak mengapa, serahkan urusan itu kepada kami.']],
    d2: [['🛵 Ada urusan yang tertangguh?', 'Dokumen, barang atau makanan, perkara kecil begini mudah tertinggal apabila kita sibuk 🤍 Bila perlu, kami ada. Buat pesanan pertama anda dalam beberapa langkah sahaja.'],
      ['🤍 Kami masih di sini untuk anda', 'Mencuba sesuatu yang baharu kadang-kadang rasa was-was. Itu biasa. Lihat dahulu kedai di kawasan anda, tiada paksaan untuk memesan.']],
    d7: [['🌤️ Seminggu bersama, terima kasih', 'Setiap pesanan membantu rezeki seorang Rider dan sebuah kedai kecil 🤍 Tip: tidak jumpa kedai kegemaran anda? Jemput mereka menyertai, supaya jiran lain pun boleh memesan.']],
    c: [['🎉 Pesanan pertama anda selesai!', 'Hari ini anda membantu rezeki orang tempatan. Terima kasih daripada kami semua 🤍'],
      ['🎉 Terima kasih, anda buat hari seseorang', 'Di sebalik satu pesanan, ada seorang Rider yang tersenyum pulang 🤍 Jumpa lagi bila-bila masa anda perlukan kami.']] }
};
const CTA = {
  rider: { baru: ['Siapkan pengesahan', 'pengesahan.html'], ok: ['Buka app Rider', 'rider.html'] },
  vendor: { baru: ['Lihat status kedai', 'vendor.html'], ok: ['Tambah produk', 'vendor.html#menu'], jual: ['Buka kedai saya', 'vendor.html'] },
  customer: { baru: ['Lihat kedai berdekatan', 'customer-shop.html'], ok: ['Lihat kedai berdekatan', 'customer-shop.html'] }
};

module.exports = (db, requireAuth, deps) => {
  const feat = deps.feat, push = deps.push, isAdmin = deps.isAdmin || (() => false), nowF = deps.now || (() => Date.now()), base = deps.base || 'https://riderkb-fe7e1.web.app/';
  let wabot = null;   // disambung selepas wabot dicipta (elak kebergantungan berpusing)
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = async () => !!(await feat.isOn('sambutanSemangat'));
  const siap = (o) => !!o && (o.status === 'selesai' || (o.riderStatus === 'selesai' && !['batal', 'ditolak'].includes(o.status)));
  const rekod = (r, uid) => val((r === 'customer' ? 'customers/' : r + 's/') + uid);
  const lulus = (r, p) => r === 'customer' ? true : !!p && p.approved === true;
  const sekat = (p) => !!p && (p.suspended === true || p.archived === true || p.approved === false || p.status === 'blocked');
  /** {mula: sudah ada aktiviti sebenar, siap: sekurang-kurangnya satu pesanan selesai} */
  async function gerak(r, uid) {
    let L;
    if (r === 'vendor') L = await val('vorders/' + uid);
    else L = (await db.ref('orders').orderByChild(r === 'rider' ? 'riderUid' : 'customerUid').equalTo(uid).limitToLast(60).once('value')).val();
    L = Object.values(L || {}).filter(Boolean);
    return { mula: L.length > 0, siap: L.some(siap), menu: r === 'vendor' && !!(await db.ref('vmenu/' + uid).limitToFirst(1).once('value')).val() };
  }
  const cta = (r, p, g) => !lulus(r, p) ? CTA[r].baru : r === 'vendor' && g && g.menu ? CTA.vendor.jual : CTA[r].ok;
  async function waHidup() { return (await feat.isOn('waBot')) && (await val('settings/waBot/mode')) !== 'dengar'; }

  async function hantar(uid, r, m, c) {
    if (push && push.toUser) await Promise.resolve(push.toUser(uid, [r], { title: m[0], body: m[1], url: c[1], tag: 'semangat-' + r })).catch(() => {});
    const x = (await val('semangat/u/' + uid + '/' + r)) || {}, no = x.wa, o = asal.sah(x.o), b = o ? o + '/' : base;
    if (no && wabot && await waHidup()) await Promise.resolve(wabot.jikaBuka(no, '*' + m[0] + '*\n\n' + m[1] + '\n\n' + c[0] + ' 👉 ' + b + c[1])).catch(() => {});
  }

  async function api(req) {
    const uid = requireAuth(req), d = (req && req.data) || {}, op = String(d.op || 'mula'), t = nowF();
    if (!(await on())) return { enabled: false };
    if (op === 'lulus') {   // ✅ Admin baru meluluskan kedai: maklumkan terus (sekali sahaja; Admin sahaja)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const u = String(d.uid || ''); if (!UID.test(u)) throw new HttpsError('invalid-argument', 'Vendor tidak sah.');
      const p = await rekod('vendor', u); if (!lulus('vendor', p) || sekat(p)) return { enabled: true, sent: false };
      return { enabled: true, sent: await sahLulus(u, 'vendor', t, p) };
    }
    const r = PERANAN.includes(d.role) ? d.role : 'customer';
    if (op === 'henti') { await db.ref('semangat/off/' + uid).set(t); return { enabled: true, off: true }; }
    const prov = req.auth && req.auth.token && req.auth.token.firebase && req.auth.token.firebase.sign_in_provider;
    if (prov === 'anonymous' || (await val('semangat/off/' + uid))) return { enabled: true };
    const ref = db.ref('semangat/u/' + uid + '/' + r), p = await rekod(r, uid);
    if (sekat(p) || (r !== 'customer' && !p)) return { enabled: true };
    let x = await val('semangat/u/' + uid + '/' + r); const o = asal.daripada(req);
    if (x && o && x.o !== o) await ref.update({ o });   // alamat app terkini pengguna
    if (op === 'lihat') { if (x) await ref.update(d.k === 'c' ? { cv: t } : { d0: x.d0 || t }); return { enabled: true }; }
    if (!x) {
      const reg = Number(p && p.reg) || 0, lahir = await Promise.resolve(deps.accountCreated(uid)).catch(() => 0) || 0;
      if (t - Math.max(reg, lahir) > TETAP_HARI * HARI) return { enabled: true };   // pengguna lama: tiada mesej
      const kod = Array.from(crypto.randomBytes(8), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
      const c = await ref.transaction((v) => (v ? undefined : { at: t, kod, o })); x = c.snapshot.val() || { at: t, kod };
      if (c.committed) await db.ref('semangat/kod/' + kod).set({ u: uid, r });
    }
    const wa = x.kod && await waHidup() ? 'SEMANGAT ' + x.kod : null;
    if (!x.d0) { const m = pick(AYAT[r].d0), c = cta(r, p, r === 'vendor' ? await gerak(r, uid) : null); return { enabled: true, kad: { k: 'd0', t: m[0], b: m[1], cta: c[0], url: c[1], wa } }; }
    if (!x.cv && t - x.at < BUANG * HARI && lulus(r, p) && (x.c || (await gerak(r, uid)).siap)) { const m = pick(AYAT[r].c); return { enabled: true, kad: { k: 'c', t: m[0], b: m[1], cta: 'Terima kasih 🤍', url: '', wa: null } }; }
    return { enabled: true };
  }

  /** Tandakan lulus sekali. Vendor menerima push; Rider sudah menerima push daripada Akademi / Pengesahan. */
  async function sahLulus(uid, r, t, p) {
    if (await val('semangat/off/' + uid)) return false;
    const reg = Number(p && p.reg) || 0; let ok = false;
    await db.ref('semangat/u/' + uid + '/' + r).transaction((v) => { ok = false; if (v ? v.lu : t - reg > BUANG * HARI) return v ? undefined : null; ok = true; return Object.assign({ at: t }, v || { d0: t }, { lu: t }); });
    if (ok && r === 'vendor') await hantar(uid, r, pick(AYAT.vendor.lulus), CTA.vendor.ok);
    return ok;
  }

  /** Harian (Vercel Cron): paling banyak satu push bagi setiap orang sehari. */
  async function daily(t) {
    t = t || nowF(); if (!(await on())) return { sent: 0, off: true };
    const U = (await val('semangat/u')) || {}, OFF = (await val('semangat/off')) || {}; let sent = 0;
    for (const uid of Object.keys(U).slice(0, 3000)) {
      let sudah = false;
      for (const r of PERANAN) {
        const x = U[uid][r]; if (!x) continue; const ref = db.ref('semangat/u/' + uid + '/' + r);
        if (t - x.at > BUANG * HARI) { await ref.remove(); if (x.kod) await db.ref('semangat/kod/' + x.kod).remove(); continue; }
        if (sudah || OFF[uid]) continue;
        const p = await rekod(r, uid); if (sekat(p) || !lulus(r, p)) continue;
        if (r !== 'customer' && !x.lu) { if (await sahLulus(uid, r, t, p)) sudah = r === 'vendor'; if (sudah) sent++; continue; }
        if (x.c && x.d7) continue;
        const h = (t - (x.lu || x.at)) / HARI + 0.1, g = await gerak(r, uid), up = {}; let m = null;   // 0.1 hari: kelonggaran masa jadual
        if (g.siap && !x.c) { up.c = t; m = x.cv ? null : pick(AYAT[r].c); }
        else if (h >= 7 && !x.d7) { up.d7 = t; m = pick(AYAT[r].d7); }
        else if (h >= 2 && !x.d2 && h < 7) { up.d2 = t; m = g.mula ? null : pick(r === 'vendor' && g.menu ? AYAT.vendor.d2b : AYAT[r].d2); }
        if (!Object.keys(up).length) continue;
        await ref.update(up); if (!m) continue;
        await hantar(uid, r, m, cta(r, p, g)); sent++; sudah = true;
      }
    }
    return { sent };
  }

  /** 💬 "SEMANGAT <KOD>" dari WhatsApp pengguna sendiri → balasan mesra + langkah seterusnya. Kod membuktikan akaun ini milik nombor itu. */
  async function balasWa(waId, kod, sid) {
    if (!(await on())) return null;
    const k = KOD.test(kod || '') ? await val('semangat/kod/' + kod) : null, r = k && PERANAN.includes(k.r) ? k.r : 'customer', p = k ? await rekod(r, k.u) : null;
    const o = k && asal.sah(await val('semangat/u/' + k.u + '/' + r + '/o')), b = o ? o + '/' : base;
    if (k && !sekat(p)) { await db.ref('semangat/u/' + k.u + '/' + r + '/wa').set(waId); if (o && sid) await db.ref('wa/asal/' + sid).set(o); }
    const m = pick(AYAT[r].d0), c = k ? cta(r, p, r === 'vendor' ? await gerak(r, k.u) : null) : ['Lihat MYRIDERKU', ''];
    return '*' + m[0] + '*\n\n' + m[1] + '\n\n' + c[0] + ' 👉 ' + b + c[1] + '\n\nAda soalan? Taip sahaja di sini, kami sedia membantu 😊';
  }
  return { api, daily, balasWa, setWa: (w) => { wabot = w; }, AYAT, _: { KOD } };
};
