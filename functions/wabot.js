/* 💬 BOT WHATSAPP TEMPAHAN — Fasa 1 (Dis 2026). Suis: waBot (lalai MATI).
   Customer WhatsApp nombor MYRIDERKU → kongsi lokasi AMBIL & HANTAR + barang → masuk "Peti Masuk WhatsApp" di Admin (masuk sistem).
   Admin tekan "Hantar pautan tempahan" → customer terima pautan borang Ambil & Hantar yang sudah terisi (caj dikira formula rasmi dalam app).
   Mod (settings/waBot/mode): 'lokasi' (bot balas lokasi & pautan sahaja; sembang biasa oleh Meta AI — elak balasan bertindih), 'dengar' (lalai — sistem hanya mendengar; AI agent/admin yang membalas) atau 'balas' (bot membalas langkah demi langkah).
   Keselamatan: tandatangan X-Hub-Signature-256 (WA_APP_SECRET) WAJIB untuk POST; idempoten mengikut id mesej; nombor boleh disekat Admin.
   TIADA wang disentuh, tiada pesanan dicipta automatik. Nod pelayan sahaja: wa/s/{sid}, wa/q/{id}, wa/seen/{msgId}, wa/blok/{sid}. */
'use strict';
const crypto = require('crypto');
const { HttpsError } = require('firebase-functions/v2/https');
const asal = require('./asal');
const HADN = 3000;   // aksara nota dalam Peti Masuk
const waNo = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '6' + d; else if (d.startsWith('1')) d = '60' + d; return /^60\d{8,11}$/.test(d) ? d : ''; };
const sidOf = (waId) => crypto.createHash('sha256').update('mrk-wa:' + String(waId)).digest('hex').slice(0, 24);
/* kunci akses Meta (EAA…) yang tersalah hantar ke bot tidak disimpan dalam pangkalan data */
const TOKEN = /\bEAA[A-Za-z0-9]{20,}/g;
const clean = (s, n) => String(s == null ? '' : s).replace(TOKEN, '[token disembunyikan]').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200);
const ORDER = /customer-track\.html\?id=([A-Za-z0-9_-]{4,40})/;
const COORD = /(?:[?&](?:q|query|ll|destination|daddr|saddr|waypoints)=|@)(-?\d{1,2}\.\d{2,})\s*,\s*(-?\d{1,3}\.\d{2,})/g;
/* Balasan bijak (tanpa AI, tanpa harga rekaan): jawab soalan lazim & bimbing customer ke langkah seterusnya */
const { hook: HK, kisah: KS, susun: SU, HAD: HADWA } = require('./ayatbot');   // 💬 Hook → Problem → Agitate → Relatable, bergilir
/* 🪪 MyKad, selfie & lesen calon Rider: dimuat naik dalam app sahaja, bukan dalam chat. "IC tertinggal, tolong ambilkan" kekal sebagai tempahan. */
const KAD = '(ic|i\\.?c\\.?|mykad|my kad|kad pengenalan|selfie|lesen( memandu)?)';
const DOK = new RegExp('^(?!.*\\b(tertinggal|tinggal|hilang|ambilkan|pejabat|jpn|jpj|ke rumah|alamat)\\b)(?=.*\\b' + KAD + '\\b)(?=.*\\b(gambar|hantar|bagi|send|upload|muat ?naik|sini|sana|mana|macam ?mana|mcm ?mana|cara|perlu|semak|rider|daftar|ini|ni|saya|depan|belakang)\\b)', 'i');
const DOK_JW = 'Untuk menjaga privasi BOSS, gambar MyKad, selfie, lesen dan maklumat bank dimuat naik di halaman rasmi MYRIDERKU sahaja, *bukan dalam chat ini* 🤍\n\nMuat naik di sini:\n👉 https://riderkb-fe7e1.web.app/pengesahan.html';
const BANTU = {   // jawapan kedua apabila soalan sama diulang (fakta langkah sebenar dalam app)
  rider: 'Temuduga Rider dibuat *dalam app*, bukan dalam chat ini. Jom ikut satu-satu 🤍\n\n1️⃣ Buka https://riderkb-fe7e1.web.app/rider.html\n2️⃣ Tekan *Daftar rider baru*\n3️⃣ Lengkapkan maklumat & pengesahan identiti\n4️⃣ Jawab Akademi Rider\n\nTersangkut di langkah mana? Balas nombornya sahaja.',
  vendor: 'Pendaftaran kedai dibuat *dalam app*. Jom ikut satu-satu 🤍\n\n1️⃣ Buka https://riderkb-fe7e1.web.app/vendor.html\n2️⃣ Tekan *Daftar vendor baru*\n3️⃣ Lengkapkan maklumat kedai & tunggu semakan Admin\n\nTersangkut di langkah mana? Balas nombornya sahaja.'
};
const NIAT = [   // [corak, SOLUTION (fakta), tag, topik kisah]
  [DOK, DOK_JW, 'daftar', 'kyc'],
  [/^(?!.*\b(hantar|ambil|ambik|kirim|pos)\b).*\b(ada|ade|join|masuk|sertai|link|pautan|nak)\b.{0,25}\b(group|grup|kumpulan)\b|\b(group|grup) (whatsapp|wasap|wassap|ws|telegram|rider|vendor)\b/i, 'Tempat berkumpul rasmi kami ialah *Komuniti MYRIDERKU* dalam app. Di situ Rider, peniaga & pelanggan boleh berkongsi cerita dan bertanya 😊\n\n👉 https://riderkb-fe7e1.web.app/komuniti.html\n\nNak jadi Rider atau buka kedai? Tulis *nak jadi rider* atau *nak buka kedai* di sini.', 'daftar', ''],
  [/\b(jadi|nak jadi|daftar|mohon|sertai|join|buka) (vendor|kedai|peniaga|seller|merchant)\b|\b(jual|niaga|berniaga) (dalam|di|kat|guna) (app|myriderku)\b|\bvendor\b/i, 'Pendaftaran Vendor dibuat terus dalam app Vendor MYRIDERKU. Admin akan menyemak & mengaktifkan kedai BOSS 😊\n\nTekan *Daftar vendor baru* & lengkapkan maklumat kedai:\n👉 https://riderkb-fe7e1.web.app/vendor.html', 'daftar', 'vendor'],
  [/\b(jadi|nak jadi|mohon|minta|cari|ada) (kerja|rider|runner|driver)\b|\b(daftar|join|sertai|jawatan|kekosongan|temuduga) ?(rider|runner)?\b|\bkerja (hantar|rider|runner)\b/i, 'Pendaftaran & temuduga Rider dibuat terus dalam app Rider MYRIDERKU. Lengkapkan maklumat & pengesahan identiti, kemudian ikuti Akademi Rider. Admin akan menyemak permohonan BOSS 😊\n\nTekan *Daftar rider baru*:\n👉 https://riderkb-fe7e1.web.app/rider.html', 'daftar', 'rider'],
  [/\b(waktu|masa) (operasi|kerja|bertugas)\b|\b(pukul|jam|bila|masih|dah|hari ini|hari ni)\b.{0,20}\b(buka|tutup|operasi)\b|\bbuka (tak|ke|lagi|pukul|jam|hari)\b/i, 'Kami beroperasi *{WAKTU}* setiap hari 😊', '', ''],
  [/\b(ke|di|dari|luar|antara|merentas) (luar |semua )?negeri( lain)?\b|\bnegeri (lain|luar)\b|\bseluruh malaysia\b|^(?!.*\b(ambil|ambik)\b).*\b(pos|poskan|pengeposan|postage|kurier|courier)\b|\b(hantar|kirim)\b.*\bke (johor|kedah|kelantan|melaka|negeri sembilan|pahang|perak|perlis|pulau pinang|penang|sabah|sarawak|selangor|terengganu|kuala lumpur|kl|putrajaya|labuan)\b/i, 'Kalau tempat hantar di negeri lain, Rider kami ambil barang BOSS dan hantar ke *kaunter pos atau kurier berdekatan*. Dari situ, kurier pilihan BOSS membawanya ke destinasi 📮\n\nAda dua bayaran berasingan:\n• Postage: BOSS bayar terus kepada kurier\n• Tambang Rider: sampai kaunter sahaja, dipaparkan SEBELUM BOSS tekan Sahkan\n\nTempah di sini:\n👉 https://riderkb-fe7e1.web.app/customer.html?pos=1&src=wa', 'pos', 'pos'],
  [/^(?!.*\b(hantar|ambil|ambik|kirim|pos)\b).*\b(makan|makanan|lapar|nasi|mee|mi|burger|ayam|minuman|kopi|menu|roti|kuih|pizza|sate|laksa|kek|senarai kedai|kedai apa)\b/i, 'Pilih kedai & menu terus dalam app. Harga dipaparkan sebelum BOSS bayar, dan rider tempatan hantar ke pintu 🛵\n\nLihat kedai berdekatan:\n👉 https://riderkb-fe7e1.web.app/customer-shop.html', 'kedai', 'menu'],
  [/\b(bila|lama|minit|cepat|sampai|rider|tunggu)\b/i, 'Selepas BOSS tekan Sahkan, rider berdekatan dicari secara automatik & BOSS boleh jejak perjalanan secara langsung 🛵', '', 'masa'],
  [/\b(harga|caj|berapa|kos|tambang|mahal|murah|rm\s?\d+)\b/i, 'Caj dikira automatik oleh sistem ikut jarak & dipaparkan dalam app SEBELUM BOSS tekan Sahkan. Tiada caj tersembunyi 👍', '', 'caj'],
  [/\b(bayar|tunai|cash|online|fpx|transfer|qr)\b/i, 'Boleh bayar Tunai kepada rider atau Bayar Online. Pilih di skrin bayaran dalam app 💳', '', 'bayar'],
  [/\b(kawasan|area|luar|jauh|negeri|liputan)\b/i, 'Masukkan lokasi dalam app, sistem akan semak liputan & caj dengan tepat untuk BOSS.', '', 'kawasan'],
  [/\b(terima ?kasih|thanks?|tq|tenkiu)\b/i, 'Sama-sama 😊 MYRIDERKU sentiasa sedia membantu!', 'tk'],
  [/\b(apa|terang|terangkan|macam ?mana|camne|cara|guna|servis|perkhidmatan|info|tolong|bantu)\b/i, 'MYRIDERKU ialah perkhidmatan ambil & hantar barang di kawasan BOSS 🛵\nCaranya mudah:\n1️⃣ Kongsi lokasi AMBIL (📎 → Lokasi)\n2️⃣ Kongsi lokasi HANTAR\n3️⃣ Tekan pautan yang kami hantar, isi barang & semak caj\n4️⃣ Tekan Sahkan, rider dicari automatik & BOSS boleh jejak secara langsung', '', 'cara'],
];
/* Sapaan mesra: jawab salam customer & sebut nama panggilan (dari profil WhatsApp, huruf sahaja) */
const panggil = (name) => { const w = String(name || '').trim().split(/\s+/)[0] || ''; return /^[A-Za-z]{2,15}$/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ''; };
const sapa = (body, name) => { const nm = panggil(name); return (/salam|assalam|slm\b/i.test(body) ? 'Waalaikumussalam' : /\b(hai|hi|hello|helo|hey)\b/i.test(body) ? 'Hai' : 'Salam sejahtera') + ' BOSS' + (nm ? ' ' + nm : '') + ' 😊'; };   // panggilan mesra BOSS (tiada teka jantina)
const PILIH_AKHIR = new Map();   // elak ayat sama dua kali berturut-turut (selagi proses pelayan masih hidup)
const pilih = (a) => { let i = Math.floor(Math.random() * a.length); if (a.length > 1 && i === PILIH_AKHIR.get(a[0])) i = (i + 1) % a.length; PILIH_AKHIR.set(a[0], i); return a[i]; };
/** Skrip jemputan kedai (Hook → Problem → Agitate → Relatable → Solution → CTA), ayat rawak setiap kali. Tiada harga. */
const jemputTeks = (nm, base) => [
  pilih(['Salam sejahtera', 'Hai, salam sejahtera', 'Salam mesra', 'Salam sejahtera, apa khabar?', 'Salam sejahtera, semoga sihat selalu']) + ' Tuan/Puan ' + nm + ' 😊',
  '*' + pilih(['Pernah terfikir, pesanan dari ' + nm + ' boleh sampai terus ke rumah pelanggan?', 'Macam mana kalau pesanan dari ' + nm + ' boleh sampai terus ke pintu jiran-jiran?', 'Bayangkan jiran-jiran boleh order dari ' + nm + ' sambil berehat di rumah.', 'Nak pesanan dari ' + nm + ' sampai ke lebih banyak rumah di kawasan ni?', 'Kalau pelanggan tak sempat datang, boleh tak pesanan dari ' + nm + ' pergi kepada mereka?', 'Jiran dekat, kedai pun dekat. Jom hubungkan ' + nm + ' terus ke rumah mereka!']) + '*',
  pilih(['Pada hari yang sibuk, ramai lebih selesa membuat pesanan dari rumah.', 'Hujan, kerja atau tiada kenderaan boleh menghalang jiran daripada datang.', 'Ramai yang berniat nak singgah, tetapi hari berlalu begitu cepat.', 'Anak kecil atau orang tua di rumah membuatkan ramai susah nak keluar.']),
  pilih(['Kedai yang dekat pun terasa jauh.', 'Akhirnya pelanggan berdekatan membeli di tempat lain.', 'Jualan kepada jiran sendiri boleh terlepas.', 'Yang teringin membeli akhirnya melupakan niat.']),
  pilih(['Ramai antara kita pernah rasa macam tu. Bukan salah sesiapa 🤍', 'Kita semua pernah lalui hari yang sibuk begitu 🤍', 'Perkara ini biasa berlaku, kita faham 🤍', 'Tak mengapa, semua orang ada hari yang kelam-kabut 🤍', 'Jiran-jiran kita pun ramai yang begitu. Kita sama-sama faham 🤍']),
  pilih(['Ada *MYRIDERKU*, rider tempatan kita. ', 'Jom kita bantu sesama sendiri dengan *MYRIDERKU*. ', '*MYRIDERKU* boleh bantu mudahkan. ', 'Sekarang ada jalan yang mudah, iaitu *MYRIDERKU*. ']) + pilih(['Pelanggan order dalam app, rider ambil di kedai dan hantar ke rumah mereka 🛵', 'Pesanan masuk dalam app, kedai sediakan, rider terus hantar 🛵', 'Pelanggan pilih di telefon, kedai siapkan, rider tempatan hantar 🛵']) + ' Pendaftaran kedai percuma.',
  pilih(['Kalau ' + nm + ' sudi sertai, ramai jiran boleh order dengan mudah 😊', 'Kami alu-alukan ' + nm + ' untuk sama-sama menyertai 😊', 'Jom sertai, pendaftarannya percuma 😊', 'Ditunggu kehadiran ' + nm + ' dalam keluarga MYRIDERKU 😊']) + '\n👉 *' + pilih(['Daftar percuma', 'Daftar di sini', 'Cuba daftar percuma']) + ':* ' + base + 'vendor.html?src=jemput\n' + pilih(['Semoga kedai makin maju 🙏', 'Semoga pelanggan makin ramai 🙏', 'Terima kasih, semoga perniagaan terus berkembang 🙏', 'Salam hormat daripada jiran sekitar 🙏'])
].join('\n\n');
const jawabNiat = (n) => (NIAT[n][3] ? SU(NIAT[n][3], NIAT[n][1]) : NIAT[n][1]);   // terima kasih kekal ringkas
/* had 1024 aksara Meta: jika terlalu panjang, bahagian pertama diganti versi ringkas supaya langkah seterusnya tidak terpotong */
const muat = (a, ringkas) => { const j = (x) => x.filter(Boolean).join('\n\n'), t = j(a); return t.length <= HADWA ? t : j([ringkas].concat(a.slice(1))); };
const LANGKAH = 'Nak tempah? Mudah je 👇\n1️⃣ Tekan butang *Hantar lokasi* di bawah & pilih tempat barang DIAMBIL (boleh cari nama kedai/alamat)\n2️⃣ Hantar lokasi tempat barang DIHANTAR\n3️⃣ Kami terus hantar pautan: tulis barang, semak caj & tekan Sahkan ✅\n\nLebih suka taip alamat? Tempah terus dalam app 👉 https://riderkb-fe7e1.web.app/customer.html?src=wa';
const BIASA = /^\s*(ok(ay|ey|e)?|baik|ya|ye|yup|tak|x|hmm+|\W*|(as)?salam.{0,20}|slm|hai+|hi+|hello|helo|hey|test|tes)[\s.!😊👍🙏]*$/iu;
/* 🆘 Pelanggan menghadapi masalah: jangan jawab dengan langkah tempahan; beri pautan jejak & maklumkan Admin */
const MASALAH = /\b(masalah|problem|rosak|hilang|tertinggal|lambat (sangat|lagi|gila|betul|nya)|(kenapa|asyik|punya|dah|sangat) lambat|stuck|error|gagal|kecewa|tergantung|marah|salah (barang|order|pesanan|alamat|lokasi|pin|hantar)|(belum|blm|tak|x|tidak) ?(sampai|dapat|terima|pulang|masuk|jalan|berfungsi|selesai|settle)|(tak|x|tidak) ?(boleh|blh) (buka|log|login|bayar|order|tempah|masuk|guna|hantar)|(mana|kenapa) (rider|driver|barang|order|pesanan|duit)|orang sebenar|(cakap|bercakap|bercakap) dengan (orang|manusia|staf|staff|pegawai)|customer service)\b/i;
const HANDOFF = /\b(admin|aduan|komplen|refund|pulang(kan)? duit|tipu|scam|kecemasan|tolong cepat|kerjasama|tajaan|taja|iklan|affiliate|partner|usahasama|kolaborasi)\b/i;   // perlu keputusan pemilik

const jejakUrl = (id, v) => (v ? 'customer-shop.html?v=' + encodeURIComponent(v) + '&o=' : 'customer-track.html?id=') + encodeURIComponent(id);
const KW = (j) => require('./notis').kisahWa(j);   // 🤍 kisah Problem → Agitate → Relatable, bergilir
module.exports = (db, deps) => {
  deps = deps || {};
  const env = deps.env || process.env, feat = deps.feat, isAdmin = deps.isAdmin || (() => false), nowF = deps.now || (() => Date.now());
  const fetchF = deps.fetch || (typeof fetch === 'function' ? fetch : null), base = deps.base || 'https://riderkb-fe7e1.web.app/';
  const on = async () => !!(feat && await feat.isOn('waBot'));
  const op = deps.operasi || null;   // 🕖 waktu operasi + batal (operasi.js)
  const plus = async () => !!(feat && await feat.isOn('waPlus'));   // WhatsApp Plus (status pesanan, ULANG, MENU, gambar, amaran pemilik) — lalai MATI
  const W24 = 24 * 3600e3 - 60e3;   // tetingkap layanan pelanggan Meta (percuma) — hanya balas dalam 24 jam selepas mesej terakhir customer
  const inWin = async (sid) => { const li = await val('wa/last/' + sid); return !!li && nowF() - li < W24; };
  const admNo = async () => { const v = String((await val('settings/waBot/adm')) || '').replace(/\D/g, ''); return v ? v.replace(/^0/, '60') : ''; };
  /* Amaran kepada WhatsApp pemilik: percuma hanya jika pemilik mesej bot dalam 24 jam lepas (taip apa-apa sekali sehari) */
  /** 🛵 Amaran job kepada Rider yang Daftar Masuk (ON) dalam 24 jam & masih dalam tetingkap Meta (percuma). Had 6 / jam setiap Rider. */
  async function amaranRider(uids, txt) {
    if (!(await feat.isOn('riderBertugas'))) return 0;
    const R = (await val('riders')) || {}, B = (await val('wa/rider')) || {}; let n = 0;
    for (const u of uids) {
      const b = B[u], r = R[u], no = r && waNo(r.phone);
      if (!b || !no || !r.approved || r.suspended === true || nowF() - Number(b.at || 0) > W24 || sidOf(no) !== b.sid || !(await inWin(b.sid))) continue;
      const hr = Math.floor(nowF() / 3600e3), c = await db.ref('wa/rcap/' + u).transaction((v) => (v && v.h === hr ? (v.n >= 6 ? undefined : { h: hr, n: v.n + 1 }) : { h: hr, n: 1 }));
      if (!c.committed) continue;
      await send(no, String(txt).slice(0, 800).replace(/\n(?=[^\n]*$)/, '\n\n' + KW('r_tunggu') + '\n\n') + '\n' + (await tapak(sidOf(no))) + 'rider.html').catch(() => {}); n++;
    }
    return n;
  }
  /** Alamat app yang nombor ini gunakan (wa/asal/{sid}, pelayan sahaja); tidak diketahui → alamat lalai. */
  const tapak = async (sid) => { const o = asal.sah(await val('wa/asal/' + sid)); return o ? o + '/' : base; };
  /** 🪪 Ingatkan calon Rider melalui WhatsApp: hanya nombor yang disahkan sepadan dan masih dalam 24 jam selepas kod dihantar (percuma). */
  async function ingatKyc(k, tinggal) {
    const w = k && k.phone && k.phone.wa;
    if (!w || w.sama !== true || !/^\d{9,15}$/.test(String(w.from || '')) || nowF() - Number(w.at || 0) > W24) return false;
    if (!(await on()) || (await val('settings/waBot/mode')) === 'dengar') return false;
    const t = (tinggal || []).slice(0, 12), f = t.length ? 'Permohonan Rider anda belum dihantar lagi. Tinggal:\n' + t.map((x) => '○ ' + x).join('\n') : 'Semua maklumat sudah lengkap, cuma butang Hantar belum ditekan.';
    const o = asal.sah(k.phone.o), r = await send(w.from, SU('kycingat', f, 'Tekan pautan ini, siapkan dan tekan *Hantar untuk semakan* 👉 ' + (o ? o + '/' : await tapak(sidOf(w.from))) + 'pengesahan.html')).catch(() => null);
    return !!(r && r.ok);
  }
  /** Hantar hanya jika nombor ini mesej kita dalam 24 jam lepas (percuma). */
  const jikaBuka = async (no, txt) => (/^\d{8,15}$/.test(String(no)) && (await inWin(sidOf(no))) && !(await val('wa/blok/' + sidOf(no))) ? send(no, txt) : { ok: false, why: 'tetingkap' });
  const bertugas = async () => { const B = (await val('wa/rider')) || {}; return Object.values(B).filter((b) => b && nowF() - Number(b.at || 0) <= W24).length; };
  /* Meta hanya membenarkan mesej percuma dalam 24 jam selepas pemilik menghantar mesej. Di luar tempoh itu amaran DISIMPAN (wa/admQ)
     dan diberi sekali gus sebaik pemilik taip apa-apa. Had 40 sejam; SOS dan laporan penting (o.utama) tidak dihadkan. */
  const HAD_ADM = 40, SIMPAN = 30;
  const simpan = (txt) => db.ref('wa/admQ').transaction((v) => { const L = Array.isArray(v) ? v : Object.values(v || {}); L.push({ at: nowF(), t: String(txt).slice(0, 220) }); return L.slice(-SIMPAN); }).then(() => ({ ok: false, simpan: true })).catch(() => null);
  const bakiTetingkap = async (no) => W24 - (nowF() - Number((await val('wa/last/' + sidOf(no))) || 0));
  async function amaran(txt, o) {
    if (!(await plus())) return null; const no = await admNo(); if (!no) return null;
    o = o || {}; const baki = await bakiTetingkap(no);
    if (baki <= 0) return simpan(txt);
    if (!o.utama) {
      const hr = Math.floor(nowF() / 3600e3), c = await db.ref('wa/admCap').transaction((v) => (v && v.h === hr ? (v.n >= HAD_ADM ? undefined : { h: hr, n: v.n + 1 }) : { h: hr, n: 1 }));
      if (!c.committed) return simpan(txt);
    }
    const r = await send(no, '🔔 *Amaran MYRIDERKU*\n' + String(txt).slice(0, 900) + (o.url ? '\n👉 ' + (/^https?:/.test(o.url) ? '' : await tapak(sidOf(no))) + o.url : '') + (baki < 4 * 3600e3 ? '\n\n⏳ Balas *OK* supaya amaran tidak terhenti.' : '')).catch(() => null);
    return r && r.ok ? r : simpan(txt);
  }
  /** Notis telefon + WhatsApp Admin (jika push disambung), supaya tidak bergantung pada satu saluran. */
  const beritahu = (title, body) => Promise.resolve(deps.notis ? deps.notis({ title, body, url: 'admin-wa.html', tag: 'wa-bantu' }) : amaran('*' + title + '*\n' + body, { url: 'admin-wa.html' })).catch((e) => { console.warn('beritahu', e && e.message); return null; });
  /** Amaran yang tersimpan semasa tetingkap tertutup: ambil & kosongkan (sekali sahaja). */
  async function ambilSimpanan() {
    let L = []; await db.ref('wa/admQ').transaction((v) => { L = v ? (Array.isArray(v) ? v : Object.values(v)).filter(Boolean) : []; return null; });
    return L.length ? '\n\n📥 *Semasa BOSS tiada (' + L.length + '):*\n' + L.map((x) => '• ' + new Date(Number(x.at) + 8 * 3600e3).toISOString().slice(5, 16).replace('T', ' ') + ' ' + String(x.t).replace(/\n+/g, ' ')).join('\n').slice(-3000) : '';
  }
  /** Pagi & petang (cron): jika baki tetingkap < 12 jam minta OK; jika sudah tertutup, notis telefon dengan pautan WhatsApp siap. */
  async function jagaTetingkap(push) {
    if (!(await on()) || !(await plus())) return null; const no = await admNo(); if (!no) return null;
    const baki = await bakiTetingkap(no); if (baki >= 12 * 3600e3) return 'cukup';
    if (baki > 0) { const r = await send(no, require('./lembut').pick(['🤍 Salam BOSS. Balas *OK* supaya semua amaran MYRIDERKU terus sampai di sini.', '🤍 BOSS, sekejap sahaja: balas *OK* supaya tiada hal penting terlepas pandang.', '🤍 Terima kasih menjaga MYRIDERKU hari ini. Balas *OK* untuk sambung amaran 24 jam lagi.'])).catch(() => null); if (r && r.ok) return 'minta'; }
    await push.toAdmins({ title: '💬 Amaran WhatsApp sedang berehat', body: 'Tekan di sini dan hantar OK supaya hal penting terus sampai ke WhatsApp anda 🤍', url: 'https://wa.me/601139900099?text=OK', tag: 'adm-wa', wa: false }, 'wa');
    return 'tutup';
  }
  const val = async (p) => (await db.ref(p).once('value')).val();

  const sigOk = (raw, sig) => {
    const sec = env.WA_APP_SECRET; if (!sec || !raw || !/^sha256=[0-9a-f]{64}$/.test(String(sig || ''))) return false;
    const exp = 'sha256=' + crypto.createHmac('sha256', sec).update(raw).digest('hex');
    return exp.length === String(sig).length && crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(String(sig)));
  };
  /* btn: mesej dengan butang "📍 Hantar lokasi" (WhatsApp location_request_message) — customer tekan butang, terus pilih lokasi tanpa cari 📎.
     Jika butang tidak disokong peranti/akaun, hantar semula sebagai teks biasa (tidak pernah lebih teruk). */
  async function send(to, text, btn) {
    if (btn) {
      const r = await post1(to, { type: 'interactive', interactive: { type: 'location_request_message', body: { text: String(text).slice(0, 1024) }, action: { name: 'send_location' } } });
      if (r.ok || /#(190|10|200|100\/33)\b|http 40[13]/.test(r.why || '')) return r;   // masalah token/kebenaran: jangan ulang
      return post1(to, { type: 'text', text: { preview_url: true, body: String(text).slice(0, 4000) } });
    }
    return post1(to, { type: 'text', text: { preview_url: true, body: String(text).slice(0, 4000) } });
  }
  async function post1(to, msg) {   // balasan dalam tetingkap 24 jam (dimulakan customer)
    if (!fetchF || !env.WA_ACCESS_TOKEN || !env.WA_PHONE_NUMBER_ID || /BELUM|^x$/.test(env.WA_ACCESS_TOKEN)) return { ok: false, why: 'tiada-konfigurasi' };
    try {
      const r = await fetchF('https://graph.facebook.com/v21.0/' + encodeURIComponent(env.WA_PHONE_NUMBER_ID) + '/messages', { method: 'POST', headers: { Authorization: 'Bearer ' + env.WA_ACCESS_TOKEN, 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ messaging_product: 'whatsapp', to: String(to) }, msg)) });
      if (r.ok) { let mid = ''; try { mid = String((((await r.json()) || {}).messages || [])[0].id || ''); } catch (e) { /* tiada id */ } return { ok: true, status: r.status, mid }; }
      let why = 'http ' + r.status;   // simpan sebab sebenar Meta (tanpa token) supaya admin tahu apa perlu dibaiki
      try { const j = await r.json(), e = j && j.error; if (e) why += ' · (#' + (e.code || '?') + (e.error_subcode ? '/' + e.error_subcode : '') + ') ' + clean((e.error_data && e.error_data.details) || e.message || '', 160); } catch (_) {}
      return { ok: false, status: r.status, why };
    } catch (e) { return { ok: false, why: 'rangkaian' }; }
  }
  const linkOf = (q, b) => {
    const p = new URLSearchParams();
    if (q.pk) { p.set('pk', q.pk.lat + ',' + q.pk.lng); p.set('pa', clean(q.pk.a || 'Lokasi ambil', 200)); }
    if (q.dk) { p.set('dk', q.dk.lat + ',' + q.dk.lng); p.set('da', clean(q.dk.a || 'Lokasi hantar', 200)); }
    p.set('src', 'wa'); if (q.id) p.set('w', q.id);   // w = rujukan entri Peti Masuk (status pesanan dihantar semula ke WhatsApp ini)   // teks chat TIDAK dimasukkan sebagai nota barang (customer tulis barang sendiri dalam app)
    return (b || base) + 'customer.html?' + p.toString();
  };

  /** Proses satu mesej masuk. Pulangkan tindakan (untuk ujian). */
  async function handle(m, contact) {
    const t = nowF(), waId = String(m.from || ''); if (!/^\d{8,15}$/.test(waId)) return 'abai';
    const seen = await db.ref('wa/seen/' + String(m.id || '').replace(/[.#$/[\]]/g, '_').slice(0, 120)).transaction((v) => (v ? undefined : t));
    if (!seen.committed) return 'ulang';
    const sid = sidOf(waId); if (await val('wa/blok/' + sid)) return 'disekat';
    const base = await tapak(sid);   // semua pautan dalam balasan ini kembali ke alamat app yang pengguna guna
    const lk = (x) => String(x).split('https://riderkb-fe7e1.web.app/').join(base).split('{WAKTU}').join(waktuOp); let waktuOp = '7 pagi – 7 malam';
    if (op) await op.sapuMalas();   // ⏱️ setiap mesej masuk turut mencetuskan sapuan Pesanan Tanpa Rider (berdikit 2 minit)
    if (deps.sah && m.type === 'text' && m.text) { const js = await deps.sah(waId, sid, m.text.body); if (js) { await db.ref('wa/last/' + sid).set(t); await send(waId, js); return 'sah'; } }   // ✅ pengesahan nombor telefon (sahno.js): dijawab dalam semua mod
    await db.ref('wa/last/' + sid).set(t);   // masa mesej terakhir customer (tetingkap 24 jam Meta untuk balasan admin)
    /* 🛍️ Pautan kedai membawa w = rekod WhatsApp ini, supaya status pesanan kedai turut dihantar ke sini (satu rekod → satu pesanan) */
    const kedaiW = async (x) => {
      const RK = /customer-shop\.html(\?[^\s]*)?/g; if (!RK.test(x) || !(await plus())) return x;
      let id = s && (s.q || s.tq); if (id && (await val('wa/q/' + id + '/ord'))) id = null;
      if (!id) {   // belum ada pesanan: disimpan di luar Peti Masuk (wa/kl); masuk Peti Masuk hanya apabila pesanan dibuat
        const k0 = await val('wa/kls/' + sid);
        if (k0 && k0.id && t - k0.at < 20 * 3600e3) id = k0.id;
        else { id = db.ref('wa/kl').push().key; await db.ref('wa').update({ ['kl/' + id]: { sid, phone: waId, name: name || null, at: t }, ['kls/' + sid]: { id, at: t } }); }
      }
      return x.replace(RK, (m0, k) => 'customer-shop.html' + (k ? k + '&' : '?') + 'src=wa&w=' + id);
    };
    const mv = (await val('settings/waBot/mode')), mode = mv === 'dengar' || mv === 'lokasi' ? mv : 'balas'   /* lalai AUTO; 'lokasi' = bot urus mesej LOKASI sahaja (AMBIL → minta HANTAR → pautan); semua teks oleh Meta AI; 'dengar' = rekod sahaja */, reply = async (txt, loc, btn) => {   // kegagalan hantar direkod pada entri Peti Masuk supaya admin nampak sebabnya
      if (!(mode === 'balas' || (mode === 'lokasi' && loc))) return null;
      const id = s && (s.q || s.tq), r = await send(waId, await tiket((await kedaiW(lk(txt))).split('customer.html?src=wa').join('customer.html?src=wa' + (id ? '&w=' + id : '')).replace(/(customer\.html\?src=wa&w=[\w-]+)(&src=wa)?/g, '$1'), waId, sid, name, btn ? 1024 : 4000), btn);   // w = status pesanan dihantar semula ke WhatsApp ini
      if (!r.ok && id) await db.ref('wa/q/' + id).update({ err: r.why || ('http ' + r.status) }).catch(() => {});
      return r;
    };
    const isPlus = await plus();
    if (isPlus && waId === await admNo()) {   // pemilik buka tetingkap 24 jam untuk amaran: pengesahan SEKALI sahaja setiap ~20 jam; mesej lain diproses seperti biasa (pemilik boleh uji sebagai customer)
      const aa = await db.ref('wa/admAt').transaction((v) => (v && t - v < 20 * 3600e3 ? undefined : t));
      if (aa.committed || /^\s*(ok|okay|okey|aktif)[\s.!👍🤍]*$/iu.test(String((m.text && m.text.body) || ''))) {
        const smp = await ambilSimpanan();
        if (mode !== 'dengar' || smp) { const r = await send(waId, '✔ Amaran Admin aktif untuk 24 jam: SOS, pesanan, bayaran, laporan dan semua yang perlukan BOSS.' + smp); if (smp && !(r && r.ok)) await simpan(smp.trim()); }
        return 'adm';
      }
    }
    const ref = db.ref('wa/s/' + sid); let s = (await val('wa/s/' + sid)) || {};
    if (s.at && t - s.at > 3 * 3600e3) s = {};   // sesi tamat selepas 3 jam
    {   // entri lama sudah ditutup admin (Selesai/Tolak) atau pautan dihantar >30 minit lalu → mula perbualan baharu (sapaan + butang), bukan ulang pautan lama
      const oid = s.q || s.tq, ov = oid ? await val('wa/q/' + oid) : null;
      if (oid && (!ov || ['selesai', 'tolak', 'disekat', 'app'].includes(ov.st) || (s.q && ov.sentAt && t - ov.sentAt > 30 * 60e3))) s = {};
    }
    const name = clean(contact && contact.profile && contact.profile.name, 60);
    /* lokasi (dari butang Lokasi WhatsApp ATAU pautan Google Maps dalam teks) */
    const lokasi = async (L) => {
      if (!(Math.abs(L.lat) <= 90 && Math.abs(L.lng) <= 180) || (L.lat === 0 && L.lng === 0)) return 'abai';
      if (!s.pk || s.q) { const tq = !s.q && s.tq ? s.tq : null; s = tq ? { pk: L, at: t, tq } : { pk: L, at: t }; await ref.set(s); await reply('✔ Lokasi AMBIL diterima. ' + SU('ambil', '', '2️⃣ Sekarang tekan *Hantar lokasi* di bawah & pilih tempat barang DIHANTAR (boleh cari nama tempat atau alih pin di peta) 👇'), true, true); return 'pk'; }   // semua mesej lokasi diurus bot (mod AUTO & LOKASI)
      s.dk = L; s.at = t;
      if (s.tq) { await db.ref('wa/q/' + s.tq).update({ pk: s.pk, dk: L, teks: null, at: t, name: name || null }); s.q = s.tq; delete s.tq; }
      else { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, pk: s.pk, dk: L, n: '', at: t, st: 'baru' }); s.q = q.key; }
      await ref.set(s); await db.ref('wa/u/' + sid).set({ pk: s.pk, dk: L, at: t });   // laluan terakhir (untuk ULANG)
      if (mode !== 'dengar') {   // AUTO / LOKASI: terus hantar pautan tempahan siap (tiada harga dalam mesej; caj dipaparkan dalam app sebelum customer sahkan)
        const qv = Object.assign({ id: s.q }, (await val('wa/q/' + s.q)) || {}), r = await send(waId, await tiket('✔ Lokasi AMBIL & HANTAR diterima.\n' + SU('siap', 'Selepas disahkan, rider dicari secara automatik & BOSS boleh jejak secara langsung 🛵', 'Tekan pautan ini, isi barang, semak caj & tekan Sahkan:\n👉 ' + linkOf(qv, base)), waId, sid, name));
        await db.ref('wa/q/' + s.q).update(r.ok ? { st: 'dihantar', sentAt: t, auto: true, err: null } : { err: r.why || ('http ' + r.status) });
        return 'dk-auto';
      }
      return 'dk';
    };
    const hoTxt = async () => {   // kes aduan / perlu keputusan pemilik: minta customer telefon terus (nombor dari tetapan Admin)
      const tel = String((await val('settings/waBot/tel')) || '').replace(/\D/g, '');
      return tel ? HK('penting') + '\n\nPerkara ini perlu keputusan pemilik MYRIDERKU sendiri. Mohon hubungi terus melalui *panggilan telefon biasa* di ' + tel.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2 $3') + '.\n\n' + KS('penting') + ' Admin juga akan membalas di sini secepat mungkin. Terima kasih atas kesabaran BOSS 😊' : SU('penting', 'Admin kami akan membalas BOSS di sini secepat mungkin 🙏', 'Sementara itu, tulis butiran penuh di sini supaya kami dapat membantu dengan lebih cepat 👇');
    };
    const pesanan = async () => { const oid = await val('wa/os/' + sid), v = oid ? await val('wa/ord/' + oid + '/v') : null, od = oid ? await val(v ? 'vorders/' + v + '/' + oid : 'orders/' + oid) : null; return { oid, od, v, url: oid ? base + jejakUrl(oid, v) : '', aktif: !!(od && od.status && !['selesai', 'batal', 'ditolak'].includes(od.status)) }; };
    /* 🆘 Semua kes yang perlu manusia melalui satu pintu ini: direkod di Peti Masuk, Admin dimaklumkan (sekali setiap 10 minit bagi setiap pelanggan), pelanggan sentiasa dijawab. */
    const aduan = async (body, o) => {
      o = o || {}; let id = s.q || s.tq;
      if (id) { await nota(id, body); await db.ref('wa/q/' + id).update({ ho: true, at2: t }); }
      else { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, n: clean(body, HADN), at: t, st: 'baru', teks: true, ho: true }); id = q.key; s = Object.assign(s, { tq: id }); }
      if (o.med) await db.ref('wa/q/' + id + '/med').push(o.med);
      s.at = t; s.ser = t; await ref.set(s);
      const { oid, od, aktif, url } = await pesanan();
      const baru = (await db.ref('wa/aduan/' + sid).transaction((v) => (v && t - v < 10 * 60e3 ? undefined : t))).committed;
      if (baru) await beritahu('💬 Pelanggan perlukan bantuan', (o.sebab || 'Kes perlu keputusan anda') + ' daripada ' + (name || 'customer') + (aktif ? ' (pesanan ' + String(od.ref || oid).slice(0, 30) + ', status ' + String(od.status).slice(0, 20) + ')' : '') + ': "' + clean(body, 200) + '". Buka Peti Masuk WhatsApp di Admin.');
      const jejak = aktif ? 'Pesanan BOSS boleh dilihat di sini 👉 ' + url + '\n\n' : '';
      await reply(baru ? jejak + (o.jawab || await hoTxt()) : '✔ Sudah dicatat BOSS, dan disampaikan kepada Admin 🤍');
      return o.ret || 'admin';
    };
    /* pujuk: jawab niat + ingatkan langkah seterusnya. Elak spam: niat sama tidak diulang dalam 2 minit; peringatan umum sekali setiap 10 minit */
    const pujuk = async (body) => {
      if (mode !== 'balas') return;
      let n = NIAT.findIndex((x) => x[0].test(body)); if (n >= 0 && s.q && NIAT[n][2] === 'kedai') n = -1;   // selepas pautan, "2 nasi ayam" ialah nota barang, bukan carian kedai
      const ans = n >= 0 ? jawabNiat(n) : '';
      const mahu = /\b(tempah|tempahan|order|pesan|hantar|ambil|ambik|kirim|runner)\b/i.test(body);   // jelas mahu menempah → sentiasa dibimbing
      if (n < 0 && s.ser && !mahu) { if (t - (s.nAt || 0) < 10 * 60e3) return; const r = await reply('✔ Mesej BOSS sudah dicatat. Admin akan membalas di sini secepat mungkin 🤍'); if (r && r.ok) { s.nAt = t; await ref.set(s); } return; }   // sudah diserah: jangan ajak tempah lagi
      if (n < 0 && !s.q && !mahu && !BIASA.test(body) && (s.tf = (s.tf || 0) + 1) >= 2) return aduan(body, { sebab: 'Bot belum dapat membantu. Mesej terakhir' });   // dua kali tak faham → serah kepada manusia
      if (n < 0) await ref.set(s);
      if (n >= 0 && s.li === n && t - (s.liAt || 0) < 120e3) {   // soalan sama diulang = mungkin tersangkut: bantu sekali, kemudian serah kepada Admin sekali; selepas itu senyap (elak spam)
        s.ul = (s.ul || 0) + 1; s.liAt = t; await ref.set(s);
        if (s.ul === 1) { await reply(SU('siap', BANTU[NIAT[n][3]] || 'BOSS dah terima jawapan kami tadi? Kalau belum jelas, tulis bahagian mana yang tersangkut.', 'Nak bercakap dengan Admin? Tulis *ADMIN* di sini 👇')); return; }
        if (s.ul === 2) return aduan(body, { sebab: 'Mesej yang sama diulang, mungkin tersangkut' });
        return;
      }
      if (n >= 0) s.ul = 0;
      if (n < 0 && t - (s.nAt || 0) < 120e3) return;   // peringatan umum paling kerap 2 minit sekali (customer tidak dibiarkan lama tanpa balasan)
      let next, btn = true;
      if (s.q) { const qv = Object.assign({ id: s.q }, (await val('wa/q/' + s.q)) || {}); if (qv.pk && qv.dk) btn = false; next = qv.pk && qv.dk ? 'Pautan tempahan BOSS 👉 ' + linkOf(qv, base) + '\nTekan, tulis barang, semak caj & Sahkan. Untuk tempahan baharu, hantar lokasi AMBIL baharu (📎 → Lokasi).' : 'Untuk tempahan baharu, tekan *Hantar lokasi* di bawah & pilih tempat barang DIAMBIL.'; }
      else if (s.pk) next = '✔ Lokasi AMBIL sudah diterima.\n2️⃣ Tekan *Hantar lokasi* di bawah & pilih tempat barang DIHANTAR. Kami terus sediakan pautan tempahan siap 😊';
      else next = s.nAt ? 'Bila BOSS dah sedia, tekan *Hantar lokasi* di bawah & pilih tempat barang DIAMBIL ya. Jangan risau, kami sentiasa sedia membantu 🙏' : LANGKAH;   // langkah penuh sekali sahaja; selepas itu peringatan ringkas
      const tag = n >= 0 ? NIAT[n][2] : ''; if ((tag === 'tk' && s.q) || tag === 'daftar' || tag === 'kedai' || tag === 'pos') next = '';   // terima kasih selepas pautan / pendaftaran rider/vendor: tiada peringatan tempahan
      const r = await reply(muat([n >= 0 ? ans : /salam|assalam|slm\b|\b(hai|hi|hello|helo|hey)\b/i.test(body) ? sapa(body, name) + ' Ada apa yang boleh kami bantu hari ni?\n\n' + KS('umum') : HK('umum') + '\n\n' + KS('umum'), next], n >= 0 ? NIAT[n][1] : 'Baik BOSS 😊'), false, btn && !!next);
      if (!r || !r.ok) return;   // gagal hantar: jangan kira sebagai sudah dibalas
      if (n >= 0) { s.li = n; s.liAt = t; } else s.nAt = t;
      await ref.set(s);
    };
    const nota = async (id, txt) => db.ref('wa/q/' + id).transaction((q) => { if (!q) return q; { const j = clean((q.n ? q.n + ' | ' : '') + txt, 9000); q.n = j.length > HADN ? '…' + j.slice(-HADN) : j; }   /* mesej TERBARU sentiasa disimpan */ if (/online|fpx|transfer|bank/i.test(txt)) q.pay = 'online'; else if (/tunai|cash/i.test(txt)) q.pay = 'tunai'; if (HANDOFF.test(txt)) q.ho = true; q.at2 = t; return q; });
    /* 🌙 Waktu rehat: pelanggan tidak dibiarkan senyap. Soalan lazim & pendaftaran tetap dijawab, aduan diberi nombor pemilik; tiada tempahan dimulakan.
       Elak spam: soalan sama 2 minit sekali, peringatan umum 15 minit sekali. */
    const malam = async (label) => {
      const body = m.type === 'text' && m.text ? String(m.text.body || '') : '', ho = HANDOFF.test(body), n = ho ? -2 : NIAT.findIndex((x) => x[0].test(body));
      const kunci = ho ? 'ho' : n >= 0 ? 'n' + n : 'umum', jeda = kunci === 'umum' ? 15 * 60e3 : 120e3;
      const g = await db.ref('wa/malam/' + sid + '/' + kunci).transaction((v) => (v && t - v < jeda ? undefined : t)); if (!g.committed) return;
if (ho) return aduan(body, { sebab: 'Mesej waktu rehat' });
      const buka = 'Tempahan dibuka semula dalam waktu operasi (' + label + ') 🤍';
      return send(waId, await kedaiW(n >= 0 ? lk(muat([jawabNiat(n), NIAT[n][2] === 'daftar' || NIAT[n][2] === 'tk' ? '' : buka], NIAT[n][1])) : sapa(body, name) + '\n' + SU('tutup', op.tutupMsg(label), 'Sementara itu, BOSS boleh lihat kedai & menu dahulu 👉 ' + base + 'customer-shop.html')));
    };
    /* 🕖 Di luar waktu operasi: maklumkan (mod dengar/lokasi: sekali setiap 3 jam), tiada tempahan dimulakan */
    const tutup = async () => {
      const os = op ? await op.status() : { buka: true }; if (os.label) waktuOp = os.label; if (os.buka) return false;
      if (mode === 'balas') { await malam(os.label); return true; }
      const g = await db.ref('wa/tutup/' + sid).transaction((v) => (v && t - v < 3 * 3600e3 ? undefined : t));
      if (g.committed && mode !== 'dengar') await send(waId, sapa('', name) + '\n' + SU('tutup', op.tutupMsg(os.label), 'Mesej BOSS sudah kami terima. Hubungi kami semula dalam waktu operasi ya 😊'));
      return true;
    };
    if (m.type === 'location' && m.location && isFinite(m.location.latitude) && isFinite(m.location.longitude)) {
      if (await tutup()) return 'tutup';
      return lokasi({ lat: +(+m.location.latitude).toFixed(6), lng: +(+m.location.longitude).toFixed(6), a: clean(m.location.name || m.location.address || '', 200) });
    }
    /* butang / senarai yang ditekan → dianggap teks; pelekat pertama → sapaan */
    const bt = m.type === 'button' ? m.button && m.button.text : m.type === 'interactive' && m.interactive ? ((m.interactive.button_reply || m.interactive.list_reply) || {}).title : m.type === 'sticker' && !s.at ? 'hai' : '';
    if (bt) m = Object.assign({}, m, { type: 'text', text: { body: String(bt) } });
    const JM = { image: '📎 Gambar', document: '📎 Fail', audio: '🎤 Mesej suara', voice: '🎤 Mesej suara', video: '🎬 Video', contacts: '👤 Kenalan', order: '🛒 Pesanan katalog', unsupported: '📩 Mesej yang tidak dapat dibaca sistem' };
    if (JM[m.type]) {   // rujukan media sahaja (fail kekal di Meta, tiada Base64 dalam RTDB); Admin lihat / dengar di Peti Masuk
      const md = m[m.type] || {}, suara = /^🎤/.test(JM[m.type]), med = isPlus && md.id ? { mid: clean(md.id, 80), mime: clean(md.mime_type, 60), cap: clean(md.caption || md.filename || '', 200), t } : null;
      const kad = (m.type === 'image' || m.type === 'document') && (new RegExp('\\b' + KAD + '\\b', 'i').test(String(md.caption || md.filename || '')) || (s.li != null && NIAT[s.li] && /^(kyc|rider)$/.test(NIAT[s.li][3])));   // kapsyen menyebut kad, atau dia baru bertanya tentang menjadi Rider
      if (kad) return aduan('📎 Mungkin dokumen peribadi calon Rider (minta muat naik dalam app)', { ret: 'media', sebab: 'Calon Rider menghantar gambar dalam chat', jawab: SU('kyc', 'Gambar BOSS sudah sampai. ' + DOK_JW, 'BOSS boleh padam gambar tadi daripada chat ini. Tersangkut? Tulis di sini, kami bantu 👇') });
      return aduan(JM[m.type] + (md.caption ? ': ' + clean(md.caption, 200) : ''), { med, ret: 'media', sebab: 'Kiriman baharu',
        jawab: suara ? SU('fail', 'Mesej suara BOSS sudah kami terima. Admin akan mendengar & membalas di sini secepat mungkin 🙏', 'Nak jawapan lebih cepat? Taip ringkas apa yang BOSS perlukan di sini 👇')
          : SU('fail', 'Kiriman BOSS telah diterima. Admin MYRIDERKU akan menyemak & membalas di sini secepat mungkin 🙏', 'Kalau ada butiran tambahan, tulis di sini ya 👇') });
    }
    if (m.type === 'text' && m.text && m.text.body) {
      const body = clean(m.text.body, HADN), raw = String(m.text.body).slice(0, 4000);
      /* 0a) Pengesahan telefon Rider (dari pengesahan.html): padankan kod dengan permohonan KYC → direkod untuk Admin; BUKAN pelanggan (tiada sapaan tempahan) */
      const kc = /Pengesahan Rider MYRIDERKU\.?\s*Kod saya:\s*(\d{6})/i.exec(raw);
      if (kc) {
        const hit = (await db.ref('kyc').orderByChild('phone/code').equalTo(kc[1]).once('value')).val() || {}, uid = Object.keys(hit)[0];
        const k = uid && hit[uid], num = String((k && k.phone && k.phone.num) || '').replace(/\D/g, ''), sama = !!num && num.slice(-9) === waId.slice(-9);
        if (uid && k.status !== 'approved') await db.ref('kyc/' + uid + '/phone/wa').set({ at: t, from: waId, sama });
        const ko = k && asal.sah(k.phone.o), kb = ko ? ko + '/' : base; if (ko && sama) await db.ref('wa/asal/' + sid).set(ko);
        if (mode !== 'dengar') await send(waId, uid ? SU('kyc', '✔ Kod pengesahan Rider diterima' + (sama ? ' & nombor WhatsApp sepadan dengan akaun anda' : '') + '. Permohonan anda BELUM dihantar lagi.', 'Kembali ke halaman ini, lengkapkan yang tinggal dan tekan *Hantar untuk semakan*. Selepas itu barulah kami boleh menyemak 👉 ' + kb + 'pengesahan.html') : SU('kyctiada', 'Kod pengesahan tidak dijumpai 🙏', 'Buka app Rider → Pengesahan Identiti → tekan butang WhatsApp sekali lagi untuk kod baharu 👉 ' + base + 'rider.html'));
        return uid ? 'kyc' : 'kyc-tiada';
      }
      /* 0) Arahan ringkas WhatsApp Plus: ULANG (laluan terakhir) & MENU <kedai> — dijawab bot dalam mod AUTO & LOKASI */
      if (isPlus && /^\s*ulang\s*[.!]*\s*$/i.test(raw)) {
        const u = await val('wa/u/' + sid);
        if (!u || !u.pk || !u.dk) { await reply(SU('ulangtiada', 'Selepas tempahan WhatsApp pertama, BOSS boleh taip *ULANG* bila-bila masa.', 'Tekan *Hantar lokasi* di bawah & pilih tempat barang DIAMBIL 👇'), true, true); return 'ulang-tiada'; }
        const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, pk: u.pk, dk: u.dk, n: 'ULANG', at: t, st: 'baru' });
        s = { pk: u.pk, dk: u.dk, at: t, q: q.key }; await ref.set(s);
        const r = await reply(SU('ulang', 'Laluan sama seperti tempahan lepas:\n📍 AMBIL: ' + clean(u.pk.a || 'lokasi ambil', 80) + '\n🏁 HANTAR: ' + clean(u.dk.a || 'lokasi hantar', 80), 'Tekan pautan, tulis barang, semak caj & Sahkan:\n👉 ' + linkOf(Object.assign({ id: q.key }, u), base)), true);
        await q.update(r && r.ok ? { st: 'dihantar', sentAt: t, auto: true } : { err: (r && r.why) || 'gagal' });
        return 'ulang';
      }
      /* PAUTAN: pautan baharu dengan tiket baharu (Masuk Sekali Tekan) */
      if (/^\s*pautan( baharu| baru)?[\s.!]*$/i.test(raw) && feat && await feat.isOn('masukWa')) {
        const qv = s.q ? await val('wa/q/' + s.q) : null, siap = !!(qv && qv.pk && qv.dk);
        if (!s.q && !s.tq) { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, n: 'PAUTAN', at: t, st: 'baru', teks: true }); s = Object.assign(s, { at: t, tq: q.key }); await ref.set(s); }
        await reply('Ini pautan baharu untuk BOSS 🤍\n👉 ' + (siap ? linkOf(Object.assign({ id: s.q }, qv), base) : base + 'customer.html?src=wa') + '\nSemak caj, kemudian tekan Sahkan.', true);
        return 'pautan-baharu';
      }
      const mn = /^\s*menu\s+(.{2,60})$/i.exec(raw.trim());
      if (isPlus && mn) {
        const w = mn[1].trim().toLowerCase(), all = (await val('vshops')) || {}, arch = (await val('settings/vendorArchive')) || {};
        const hit = Object.entries(all).filter(([k, v]) => v && v.name && v.suspended !== true && !arch[k] && (k === mn[1].trim() || String(v.name).toLowerCase().includes(w))).slice(0, 3);
        await reply(hit.length ? SU('menu', 'Pilih menu, masuk troli & Sahkan. Rider hantar terus 🛵', '🛍️ ' + hit.map(([k, v]) => '*' + clean(v.name, 60) + '*\n👉 ' + base + 'customer-shop.html?kedai=' + encodeURIComponent(k)).join('\n\n'))
          : SU('menutiada', 'Maaf, kedai "' + clean(mn[1], 40) + '" tidak dijumpai 🙏 Kedai lain masih ada untuk BOSS terokai, atau taip *JEMPUT nama kedai* untuk mengajaknya.', 'Lihat semua kedai 👉 ' + base + 'customer-shop.html'), true);
        return hit.length ? 'menu' : 'menu-tiada';
      }
      /* JEMPUT <nama kedai> → mesej jemputan siap (ayat rawak) untuk pengguna majukan sendiri kepada pemilik kedai dari telefon mereka */
      const jm = /^\s*jemput\s+(.{2,60})$/i.exec(raw.trim());
      if (isPlus && jm) {
        const nm = clean(jm[1].trim(), 60), w = nm.toLowerCase(), all = (await val('vshops')) || {}, arch = (await val('settings/vendorArchive')) || {};
        const ada = Object.entries(all).find(([k, v]) => v && v.name && v.suspended !== true && !arch[k] && String(v.name).toLowerCase() === w);
        if (ada) { await reply(SU('jemputada', '*' + clean(ada[1].name, 60) + '* sudah ada dalam MYRIDERKU!', 'Lihat menunya 👉 ' + base + 'customer-shop.html?kedai=' + encodeURIComponent(ada[0])), true); return 'jemput-ada'; }
        await reply(SU('jemput', 'Kami sudah sediakan mesej jemputan untuk *' + nm + '*.', 'Salin / majukan (forward) mesej di bawah kepada pemilik kedai dari WhatsApp BOSS sendiri 👇'), true);
        await send(waId, jemputTeks(nm, base));
        return 'jemput';
      }
      /* 🤍 "SEMANGAT <kod>" daripada butang kad sambutan app (suis sambutanSemangat) */
      const smg = /^\s*semangat\s+([A-Za-z0-9]{8})\s*$/i.exec(raw);
      if (smg && deps.semangat && mode !== 'dengar') { const j = await deps.semangat(waId, smg[1].toUpperCase(), sid); if (j) { await send(waId, j); return 'semangat'; } }
      /* 🟢 Rider Daftar Masuk Bertugas: ON / OFF dari nombor Rider berdaftar (suis riderBertugas) — membuka tetingkap 24 jam supaya amaran job percuma */
      const onm = /^\s*(on|off)\s*$/i.exec(raw);
      if (onm && await feat.isOn('riderBertugas')) {
        const R = (await val('riders')) || {}, ru = Object.keys(R).find((u) => R[u] && R[u].approved === true && waNo(R[u].phone) === waId);
        if (ru) {
          if (R[ru].suspended === true) { await send(waId, 'Akaun Rider anda sedang digantung buat sementara 🙏\n\n' + KS('penting') + '\n\nTaip *admin* di sini untuk bercakap dengan kami 👉'); return 'rider-gantung'; }
          if (/on/i.test(onm[1]) && !/off/i.test(onm[1])) { await db.ref('wa/rider/' + ru).set({ sid, at: t });
            await send(waId, '✅ Anda *BERTUGAS* hari ini.\n\n' + SU('ron', 'Kami akan WhatsApp anda bila ada pesanan menunggu Rider.', 'Buka app & tekan *Online* untuk terima job 👉 ' + base + 'rider.html\nTaip *OFF* untuk berhenti.')); return 'rider-on'; }
          await db.ref('wa/rider/' + ru).remove(); await send(waId, SU('roff', 'Anda tidak lagi menerima amaran job hari ini.', 'Taip *ON* bila mahu bertugas semula 👉')); return 'rider-off';
        }
      }
      /* 🚫 BATAL / CANCEL (termasuk salah ejaan): batal pesanan WhatsApp terakhir — hanya jika belum ada Rider & belum dibayar online */
      if (/^\s*(tukar|ubah|anjak|tunda|change)\b[\s\S]{0,80}$/i.test(raw) && /(masa|pukul|pkul|jam|pagi|petang|tengah|hari|slot|\d)/i.test(raw)) {   // 📅 tukar masa tempahan berjadual → pautan
        const oid = await val('wa/os/' + sid), o = oid ? await val('orders/' + oid) : null;
        if (o && o.status === 'jadual') {
          if (mode !== 'dengar') await send(waId, SU('jadual', 'Tempahan *' + String(o.ref || '').slice(0, 30) + '* kini dijadualkan ' + require('./tempahjadual').label(o.jadualAt) + '. BOSS boleh menukar masanya secara percuma 😊', 'Tekan pautan ini & pilih masa baharu 👉 ' + base + 'customer-track.html?id=' + encodeURIComponent(oid)));
          return 'tukar-jadual';
        }
      }
      if (op && /^\s*(batal(kan)?|cancel+|cancle|cansel|cancal|kensel)\b[\s\S]{0,40}$/i.test(raw)) {
        const oid = await val('wa/os/' + sid), say = (x) => (mode !== 'dengar' ? send(waId, x) : null);
        if (!oid) { await say(SU('batal', 'Tiada pesanan aktif dari WhatsApp ini untuk dibatalkan 🙏', 'Kalau tempahan dibuat dalam app, tekan *Batal* di halaman jejak pesanan 👉')); return 'batal-tiada'; }
        const vk = await val('wa/ord/' + oid + '/v');
        if (vk) { await say(SU('batal', 'Pesanan kedai dibatalkan di halaman pesanan BOSS. Kalau kedai sudah mula menyediakannya, tulis sebabnya di sini dan kami bantu 🤍', 'Buka pesanan BOSS 👉 ' + base + jejakUrl(oid, vk))); return 'batal-kedai'; }
        await db.ref('wa/ord/' + oid + '/s/batal').set(t);   // mesej batal dihantar di sini (bukan dua kali)
        const r = await op.batal(oid, 'customer_wa');
        if (r === 'ok' && deps.onBatal) await Promise.resolve(deps.onBatal(oid)).catch(() => {});
        await say(r === 'ok' || r === 'already' ? '✔ Baik BOSS, pesanan telah *dibatalkan*. Tiada bayaran dikenakan.\n\n' + SU('batal', 'Kami sedia membantu lagi dalam waktu operasi 😊', 'Bila BOSS bersedia, hantar lokasi AMBIL di sini 👉')
          : r === 'claimed' ? 'Pesanan ini sudah diterima Rider & tidak boleh dibatalkan di sini.\n\n' + KS('batal') + '\n\nSila hubungi Rider melalui halaman jejak pesanan 👉 ' + base + 'customer-track.html?id=' + encodeURIComponent(oid)
          : r === 'paid' ? 'Pesanan ini sudah dibayar online. Pasukan MYRIDERKU akan uruskan pembatalan & bayaran balik — kami hubungi BOSS secepat mungkin 🙏\n\n' + KS('penting') + '\n\nKalau ada butiran tambahan, tulis di sini ya 👇'
          : 'Maaf, pesanan tidak dapat dibatalkan di sini. Pasukan MYRIDERKU akan membantu 🙏\n\n' + KS('penting') + '\n\nTulis sebab pembatalan di sini supaya kami dapat membantu 👇');
        if (r === 'paid' || r === 'not-found' || r === 'kedai') await amaran('Pelanggan minta BATAL pesanan ' + oid + ' melalui WhatsApp (' + r + '). Semak di Admin.');
        return 'batal-' + r;
      }
      if (!/https?:\/\//i.test(raw) && (HANDOFF.test(body) || MASALAH.test(body))) return aduan(body, MASALAH.test(body) ? { sebab: 'Aduan / masalah' } : {});
      /* 🛵 Sudah ada pesanan berjalan: jawab tentang pesanan itu, bukan ajak tempah semula */
      if (!/https?:\/\//i.test(raw)) {
        const { oid, od, aktif, v, url } = await pesanan(), ni0 = NIAT.findIndex((x) => x[0].test(body));
        if (aktif && ((ni0 >= 0 && NIAT[ni0][3] === 'masa') || /\b(status|jejak|track)\b/i.test(body) || (ni0 < 0 && /^\W*((as)?salam|slm|hai|hi|hello|helo|hey)\b/i.test(body) && BIASA.test(body)))) {
          const ST = v ? { baru: 'Sedang menunggu pengesahan kedai.', diterima: 'Kedai sedang menyediakan pesanan BOSS.', siap: 'Pesanan BOSS sudah siap di kedai.' } : { baru: 'Kami sedang mencarikan Rider untuk BOSS.', jadual: 'Pesanan BOSS sudah dijadualkan.', diterima: 'Rider sudah menerima pesanan dan menuju ke lokasi AMBIL.', diambil: 'Barang sudah diambil dan sedang dihantar.' };
          await reply(SU('jejak', '📦 Pesanan *' + String(od.ref || oid).slice(0, 30) + '*: ' + (ST[od.status] || 'sedang diuruskan.'), 'Lihat kedudukan terkini 👉 ' + url)); return 'status';
        }
        if (aktif && ni0 < 0 && BIASA.test(body)) return 'baik';   // "ok" selepas menempah: tiada apa perlu dijawab
        if (aktif && (ni0 < 0 || (NIAT[ni0][3] === 'cara' && !/\b(macam ?mana|camne|cara|guna)\b/i.test(body)))) {
          /* 💬 Terus kepada Rider/Kedai melalui sembang pesanan (suis arahanRider); jika tidak boleh, cara lama: Peti Masuk Admin */
          const ke = deps.arahan && mode !== 'dengar' ? await deps.arahan(oid, body).catch((e) => { console.error('arahan', e); return null; }) : null;
          if (ke) {
            const wq = await val('wa/ord/' + oid + '/q'); if (wq) await nota(wq, '💬 ' + body);
            await reply(require('./lembut').pick(ke === 'rider' ? ['✅ Pesan BOSS sudah masuk ke app Rider 🤍', '✅ Baik BOSS, Rider boleh lihat pesan ini dalam app sekarang 🤍'] : ke === 'vendor' ? ['✅ Pesan BOSS sudah masuk ke app kedai 🤍', '✅ Baik BOSS, kedai boleh lihat pesan ini dalam app sekarang 🤍'] : ['✅ Pesan BOSS sudah disimpan. Ia dipaparkan sebaik sahaja Rider menerima pesanan 🤍', '✅ Baik BOSS, kami simpan pesan ini untuk Rider yang menerima pesanan nanti 🤍']) + '\n\nPerlukan bantuan kami? Taip *admin* 👉');
            return 'arahan-' + ke;
          }
          return aduan(body, { sebab: 'Mesej tentang pesanan' }); }   // cth. "tolong letak di pondok pengawal"
      }
      if (!/https?:\/\/\S*customer-track/i.test(raw) && await tutup()) return 'tutup';
      /* 1) Mesej ringkasan pesanan dari app (ada pautan Jejak) → sudah dalam sistem; rekod sahaja, tiada tempahan pendua */
      const ord = ORDER.exec(raw);
      if (ord) { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, n: 'Pesanan sudah ditempah dalam app', ord: ord[1], at: t, st: 'app' }); await reply(SU('jejak', '✔ Pesanan BOSS sudah diterima dalam sistem MYRIDERKU.', 'Jejak di sini 👉 ' + base + 'customer-track.html?id=' + ord[1])); return 'app'; }
      /* 2) Pautan Google Maps berkoordinat → dianggap lokasi */
      const seenC = {}, coords = []; let mm; COORD.lastIndex = 0;
      while ((mm = COORD.exec(raw)) && coords.length < 2) { const k = mm[1] + ',' + mm[2]; if (seenC[k]) continue; seenC[k] = 1; coords.push({ lat: +(+mm[1]).toFixed(6), lng: +(+mm[2]).toFixed(6), a: '' }); }
      if (coords.length) {
        let r = 'abai'; for (const L of coords) r = await lokasi(L);
        const rest = clean(raw.replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' '), 600);
        if (rest && s.q) await nota(s.q, rest);
        else if (rest && s.tq) await nota(s.tq, rest);
        else if (rest) { const q = db.ref('wa/q').push(); await q.set({ sid, phone: waId, name, n: rest, at: t, st: 'baru', teks: true }); s.tq = q.key; await ref.set(s); }
        return r === 'abai' ? 'abai' : 'pautan-' + r;
      }
      if (s.q) { if (!HANDOFF.test(body)) await nota(s.q, body); if (HANDOFF.test(body)) return aduan(body); await pujuk(body); return 'nota'; }
      /* 3) Teks sebelum lokasi → rekod di Peti Masuk (satu entri setiap sesi) supaya admin nampak semua yang menghubungi */
      if (s.tq) { if (!HANDOFF.test(body)) await nota(s.tq, body); s.at = t; await ref.set(s); if (HANDOFF.test(body)) return aduan(body); await pujuk(body); return 'teks'; }
      if (HANDOFF.test(body)) return aduan(body);
      const q = db.ref('wa/q').push();
      await q.set({ sid, phone: waId, name, n: body, at: t, st: 'baru', teks: true });
      s = Object.assign(s.pk ? s : {}, { at: t, tq: q.key }); await ref.set(s);
      if (s.pk) { await pujuk(body); return 'teks'; }
      const ni = NIAT.findIndex((x) => x[0].test(body));
      if (ni >= 0 && (NIAT[ni][2] === 'daftar' || NIAT[ni][2] === 'kedai' || NIAT[ni][2] === 'pos')) { await reply(jawabNiat(ni)); s.li = ni; s.liAt = t; await ref.set(s); return 'teks'; }   // calon rider/vendor: terus pautan pendaftaran, tanpa langkah tempahan
      const lama = isPlus && await val('wa/u/' + sid);   // customer pernah tempah melalui WhatsApp
      const kepala = sapa(body, name) + (ni >= 0 ? '' : ' ' + HK('sapa') + '\n\n' + KS('sapa')), badan = 'Selamat datang ke *MYRIDERKU* 🛵 Kami sedia bantu ambil & hantar barang, makanan & dokumen BOSS.' + (lama ? '\n\nGembira jumpa BOSS lagi 🤗 Nak laluan sama macam tempahan lepas? Taip *ULANG* je.' : ''), jw = ni >= 0 ? jawabNiat(ni) : '';
      const penuh = (j) => [kepala, badan, j, LANGKAH].filter(Boolean).join('\n\n');
      await reply(penuh(jw).length <= HADWA ? penuh(jw) : penuh(ni >= 0 ? NIAT[ni][1] : ''), false, true);
      s.nAt = t; if (ni >= 0) { s.li = ni; s.liAt = t; } await ref.set(s);
      return 'teks';
    }
    return 'abai';
  }

  // Vercel menghurai JSON lebih awal (tiada rawBody) → bina semula gaya Meta (\uXXXX untuk bukan-ASCII, \/ untuk slash).
  const metaJson = (o) => JSON.stringify(o).replace(/[\u007f-\uffff]/g, (c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4)).replace(/\//g, '\\/');
  async function readRaw(req) {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return Buffer.from(metaJson(req.body));
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return null;
  }
  /** Jaring keselamatan: ralat semasa memproses → mesej tetap direkod, pelanggan dijawab, Admin dimaklumkan. */
  async function selamat(m) {
    const no = String(m.from || ''), sid = sidOf(no), n = clean((m.text && m.text.body) || ('[' + (m.type || 'mesej') + ']'), HADN); if (!/^\d{8,15}$/.test(no) || await val('wa/blok/' + sid)) return;
    await db.ref('wa/q').push().set({ sid, phone: no, name: '', n, at: nowF(), st: 'baru', teks: true, ho: true, err: 'ralat sistem' });
    if ((await val('settings/waBot/mode')) !== 'dengar') await send(no, SU('penting', 'Mesej BOSS sudah kami terima, dan Admin akan membalas di sini secepat mungkin 🙏', 'Nak terus menempah? Buka app 👉 ' + base + 'customer.html?src=wa'));
    await beritahu('⚠️ Bot WhatsApp menghadapi ralat', 'Mesej pelanggan perlu dijawab sendiri: "' + n.slice(0, 200) + '". Buka Peti Masuk WhatsApp di Admin.');
  }
  const tiket = (txt, no, sid, nama, had) => (deps.masuk ? deps.masuk(txt, no, sid, nama, had) : Promise.resolve(txt));   // 🔑 Masuk Sekali Tekan (masukwa.js)
  const kunciMid = (m) => crypto.createHash('sha256').update(String(m)).digest('hex').slice(0, 32);
  /** ✓ dihantar / ✓✓ sampai / ✓✓ dibaca / gagal: hanya untuk balasan Admin yang direkod dalam Peti Masuk. */
  async function statusMesej(x) {
    const T = { sent: 1, delivered: 2, read: 3, failed: 4 }, st = String((x && x.status) || ''); if (!T[st] || !x.id) return;
    const km = 'wa/mid/' + kunciMid(x.id), r = await val(km); if (!r || !r.q || !r.k || !(await val('wa/q/' + r.q + '/bl/' + r.k))) return;
    await db.ref('wa/q/' + r.q + '/bl/' + r.k + '/st').transaction((v) => ((T[v] || 0) >= T[st] ? undefined : st));
    if (st === 'read' || st === 'failed') await db.ref(km).remove();
    if (st === 'failed') await db.ref('wa/q/' + r.q).update({ ho: true, err: clean((((x.errors || [])[0] || {}).title) || 'Meta gagal menghantar', 120) });
  }
  /** HTTP: GET pengesahan Meta; POST mesej (tandatangan wajib). Sentiasa balas 200 dengan cepat untuk POST yang sah. */
  async function hook(req, res) {
    if (req.method === 'GET') {
      const q = req.query || {};
      const want = String(env.WA_VERIFY_TOKEN || '').trim(), got = String(q['hub.verify_token'] || '').trim();
      if (q['hub.mode'] === 'subscribe' && want && !/BELUM|^x$/.test(want) && got === want) return res.status(200).send(String(q['hub.challenge'] || ''));
      // sebab ringkas (tiada nilai rahsia didedahkan) untuk memudahkan semakan tetapan
      return res.status(403).send('forbidden: ' + (!want ? 'WA_VERIFY_TOKEN tiada di pelayan' : q['hub.mode'] !== 'subscribe' ? 'hub.mode bukan subscribe' : got.toLowerCase() === want.toLowerCase() ? 'huruf besar/kecil berbeza' : 'token tidak sepadan'));
    }
    if (req.method !== 'POST') return res.status(405).send('method');
    const raw = req.rawBody || await readRaw(req); if (!sigOk(raw, req.headers && req.headers['x-hub-signature-256'])) return res.status(401).send('signature');
    let body = null; try { body = JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw)); } catch (e) { return res.status(400).send('json'); }
    if (!(await on())) return res.status(200).send('off');
    try {
      for (const e of (body && body.entry) || []) for (const c of e.changes || []) {
        const v = c.value || {}, contacts = v.contacts || [];
        for (const x of (v.statuses || []).slice(0, 50)) await statusMesej(x).catch((er) => console.error('waStatus', er && er.message));
        for (const m of (v.messages || []).slice(0, 20)) {
          try { await handle(m, contacts.find((x) => x.wa_id === m.from) || contacts[0]); }
          catch (er) { console.error('waHook', er); await selamat(m).catch((e2) => console.error('waSelamat', e2)); }   // satu mesej gagal tidak menjejaskan yang lain
        }
      }
    } catch (e) { console.error('waHook', e); }
    return res.status(200).send('ok');
  }

  /** Callable Admin: senarai / hantar pautan / tolak / sekat / mod. */
  async function api(req) {
    if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
    const d = (req && req.data) || {}, op = String(d.op || 'senarai'), id = String(d.id || '').replace(/[.#$/[\]]/g, '').slice(0, 40);
    if (op === 'senarai') {
      const all = (await val('wa/q')) || {}, last = (await val('wa/last')) || {}, mv = (await val('settings/waBot/mode')), mode = mv === 'dengar' || mv === 'lokasi' ? mv : 'balas';
      const rows = Object.entries(all).map(([k, q]) => Object.assign({ id: k, link: (q.pk || q.dk) ? linkOf(Object.assign({ id: k }, q)) : null, lastIn: last[q.sid] || null }, q)).sort((a, b) => Math.max(b.at || 0, b.at2 || 0) - Math.max(a.at || 0, a.at2 || 0)).slice(0, 60);
      return { ok: true, rows, mode, tel: (await val('settings/waBot/tel')) || '', adm: (await val('settings/waBot/adm')) || '', admBaki: await (async () => { const n = await admNo(); return n ? Math.max(0, await bakiTetingkap(n)) : 0; })(), admSimpan: Object.keys((await val('wa/admQ')) || {}).length, plus: await plus(), on: await on(), ready: !!(env.WA_ACCESS_TOKEN && env.WA_PHONE_NUMBER_ID && env.WA_APP_SECRET && env.WA_VERIFY_TOKEN && !/BELUM|^x$/.test(env.WA_ACCESS_TOKEN)) };
    }
    if (op === 'tel') {   // nombor telefon pemilik untuk kes perlu keputusan ('' = tiada; bot guna "admin akan membalas")
      const v = String(d.v || '').replace(/\D/g, '').replace(/^60/, '0');
      if (v && !/^0\d{8,10}$/.test(v)) throw new HttpsError('invalid-argument', 'Nombor telefon tidak sah (contoh 0123456789).');
      await db.ref('settings/waBot/tel').set(v || null); return { ok: true };
    }
    if (op === 'adm') {   // nombor WhatsApp peribadi pemilik untuk amaran ('' = tiada)
      const v = String(d.v || '').replace(/\D/g, '').replace(/^60/, '0');
      if (v && !/^0\d{8,10}$/.test(v)) throw new HttpsError('invalid-argument', 'Nombor tidak sah (contoh 0123456789).');
      await db.ref('settings/waBot/adm').set(v || null); return { ok: true };
    }
    if (op === 'admUji') {   // butang Uji amaran: laporkan keadaan sebenar
      if (!(await plus())) return { ok: false, why: 'Suis waPlus masih MATI.' }; const no = await admNo();
      if (!no) return { ok: false, why: 'Simpan nombor WhatsApp pemilik dahulu.' };
      if (await bakiTetingkap(no) <= 0) return { ok: false, tutup: true, why: 'Hantar OK dari nombor itu kepada WhatsApp MYRIDERKU dahulu.' };
      const r = await send(no, '🔔 *Amaran MYRIDERKU*\nIni mesej ujian. Jika BOSS nampak mesej ini, amaran WhatsApp berfungsi 🤍').catch(() => null);
      return { ok: !!(r && r.ok), why: r && r.ok ? '' : (r && r.why) || 'Meta tidak menerima mesej.' };
    }
    if (op === 'mod') { await db.ref('settings/waBot/mode').set(['balas', 'lokasi'].includes(d.v) ? d.v : 'dengar'); return { ok: true }; }
    const q = id && await val('wa/q/' + id); if (!q) throw new HttpsError('not-found', 'Tiada.');
    if (op === 'pautan') {
      const link = linkOf(Object.assign({ id }, q), await tapak(q.sid)), txt = SU('siap', 'Tempahan BOSS sudah kami sediakan. Selepas disahkan, BOSS boleh jejak rider secara langsung 🛵', 'Tekan pautan ini, semak & tekan Sahkan (caj dipaparkan sebelum BOSS sahkan' + (q.pay === 'online' ? '; pilih Bayar Online di skrin bayaran' : '') + '):\n👉 ' + link);
      const r = await send(q.phone, await tiket(txt, q.phone, q.sid, q.name)); if (r.ok && q.pk && q.dk) await db.ref('wa/u/' + q.sid).set({ pk: q.pk, dk: q.dk, at: nowF() }); await db.ref('wa/q/' + id).update({ st: r.ok ? 'dihantar' : q.st, sentAt: r.ok ? nowF() : null, err: r.ok ? null : (r.why || ('http ' + r.status)) });
      return { ok: r.ok, link, why: r.ok ? null : (r.why || 'Meta menolak (semak token / tetingkap 24 jam)') };
    }
    if (op === 'balas') {   // 💬 Admin balas dari nombor rasmi MYRIDERKU (Cloud API), direkod pada entri
      const teks = clean(d.teks, 1000); if (!teks) throw new HttpsError('invalid-argument', 'Tulis balasan dahulu.');
      const li = await val('wa/last/' + q.sid);
      if (!li || nowF() - li > 24 * 3600e3 - 60e3) return { ok: false, why: 'Sudah lebih 24 jam sejak mesej terakhir customer. Meta tidak benarkan balasan bebas; tunggu customer mesej semula atau guna Chat (telefon).' };
      const r = await send(q.phone, teks);
      if (!r.ok) { await db.ref('wa/q/' + id).update({ err: r.why || ('http ' + r.status) }); return { ok: false, why: r.why || 'Meta menolak' }; }
      const bk = db.ref('wa/q/' + id + '/bl').push(); await bk.set({ t: nowF(), teks, by: (req.auth && req.auth.uid) || 'admin', st: 'sent' });
      if (r.mid) await db.ref('wa/mid/' + kunciMid(r.mid)).set({ q: id, k: bk.key, t: nowF() }).catch(() => {});   // untuk ✓✓ sampai / dibaca
      await db.ref('wa/q/' + id).update({ err: null, ho: null });
      return { ok: true };
    }
    if (op === 'media') {   // papar gambar/fail customer kepada Admin sahaja (diambil terus dari Meta, tidak disimpan)
      const mid = String(d.mid || '').replace(/[^0-9]/g, '').slice(0, 40), ok = mid && Object.values(q.med || {}).some((x) => x.mid === mid);
      if (!ok) throw new HttpsError('not-found', 'Tiada fail.');
      if (!fetchF || !env.WA_ACCESS_TOKEN) return { ok: false, why: 'tiada-konfigurasi' };
      const H = { Authorization: 'Bearer ' + env.WA_ACCESS_TOKEN };
      try {
        const j = await (await fetchF('https://graph.facebook.com/v21.0/' + mid, { headers: H })).json();
        if (!j || !/^https:\/\//.test(j.url || '')) return { ok: false, why: 'Fail sudah tamat di Meta (disimpan ~30 hari).' };
        if (+j.file_size > 5 * 1024 * 1024) return { ok: false, why: 'Fail melebihi 5MB.' };
        const r = await fetchF(j.url, { headers: H }); if (!r.ok) return { ok: false, why: 'http ' + r.status };
        const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5 * 1024 * 1024) return { ok: false, why: 'Fail melebihi 5MB.' };
        return { ok: true, mime: clean(j.mime_type, 60) || 'application/octet-stream', b64: b.toString('base64') };
      } catch (e) { return { ok: false, why: 'rangkaian' }; }
    }
    if (op === 'tolak') { await db.ref('wa/q/' + id).update({ st: 'tolak', at3: nowF() }); return { ok: true }; }
    if (op === 'sudah') {   // Admin sudah membalas melalui app WhatsApp / telefon: ditanda sendiri (tiada mesej dihantar)
      await db.ref('wa/q/' + id + '/bl').push({ t: nowF(), teks: '', luar: true, by: (req.auth && req.auth.uid) || 'admin' });
      await db.ref('wa/q/' + id).update({ ho: null }); return { ok: true };
    }
    if (op === 'selesai') { await db.ref('wa/q/' + id).update({ st: 'selesai', at3: nowF() }); return { ok: true }; }
    if (op === 'sekat') { await db.ref().update({ ['wa/blok/' + q.sid]: nowF(), ['wa/q/' + id + '/st']: 'disekat' }); return { ok: true }; }
    throw new HttpsError('invalid-argument', 'Op tidak sah.');
  }

  /** Callable customer: sambung pesanan yang dibuat dari pautan WhatsApp (w) supaya status dihantar ke WhatsApp itu. */
  async function sambung(req) {
    const uid = req && req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'Log masuk dahulu.');
    const d = (req && req.data) || {}, oid = String(d.orderId || '').replace(/[.#$/[\]]/g, '').slice(0, 128), w = String(d.w || '').replace(/[.#$/[\]]/g, '').slice(0, 40), v = String(d.v || '').replace(/[.#$/[\]]/g, '').slice(0, 128);
    if (!oid || !w || !(await on())) return { ok: false };
    let [o, q] = await Promise.all([val(v ? 'vorders/' + v + '/' + oid : 'orders/' + oid), val('wa/q/' + w)]);
    if (v && !q) q = await val('wa/kl/' + w);   // pautan kedai
    if (!o || o.customerUid !== uid || !q || !q.sid) return { ok: false };
    if (q.ord && q.ord !== oid) return { ok: false };   // satu entri WhatsApp → satu pesanan
    if (nowF() - (q.at || 0) > 24 * 3600e3) return { ok: false };
    const tx = await db.ref('wa/ord/' + oid).transaction((x) => (x ? undefined : Object.assign({ q: w, sid: q.sid, at: nowF() }, v ? { v } : {})));
    if (!tx.committed) return { ok: true };
    const oa = asal.daripada(req); if (oa) await db.ref('wa/asal/' + q.sid).set(oa);   // alamat app yang pelanggan ini guna
    await db.ref('wa/q/' + w).update(v ? { sid: q.sid, phone: q.phone, name: q.name || null, n: q.n || 'Pesanan kedai', at: q.at, ord: oid, st: 'app' } : { ord: oid, st: 'app' });
    if (v) await db.ref('wa').update({ ['kl/' + w]: null, ['kls/' + q.sid]: null });
    await db.ref('wa/os/' + q.sid).set(oid);   // pesanan WhatsApp terakhir (arahan BATAL)
    if (v) {   // 🛍️ pesanan kedai: satu pengesahan, kemudian status melalui onVorder
      if (q.phone && (await plus()) && (await val('settings/waBot/mode')) !== 'dengar' && await inWin(q.sid)) await send(q.phone, '🛍️ Pesanan *' + String(o.ref || oid).slice(0, 30) + '* sudah direkodkan. Kami maklumkan perkembangannya di sini, jadi BOSS boleh berehat dahulu 🤍\n\nLihat pesanan 👉 ' + (await tapak(q.sid)) + jejakUrl(oid, v));
      return { ok: true };
    }
    if (o.status === 'jadual' && q.phone && (await val('settings/waBot/mode')) !== 'dengar' && await inWin(q.sid)) {   // 📅 tempahan berjadual
      await send(q.phone, msgJadual(o, oid, await tapak(q.sid))); return { ok: true };
    }
    if (op && q.phone && (await val('settings/waBot/mode')) !== 'dengar' && await inWin(q.sid) && (await op.riderOnline()) === 0)   // 🛵 jujur: tiada Rider bertugas sekarang
      await send(q.phone, '🙏 Tempahan BOSS diterima. Buat masa ini *tiada Rider bertugas*; kami sedang cuba dapatkan Rider untuk BOSS.\n\n' + KS('masa') + '\n\nKalau tidak mahu menunggu, taip *BATAL* bila-bila masa — tiada bayaran dikenakan.' + ((await feat.isOn('batalTanpaRider')) ? '\nJika tiada Rider dalam ' + (await op.jam()).had + ' minit, pesanan dibatalkan secara automatik.' : ''));
    return { ok: true };
  }
  /** Pencetus pesanan (sama seperti push): status ke WhatsApp customer + amaran pesanan baharu kepada pemilik. Tiada harga dalam mesej. */
  function msgJadual(o, id, base) {
    return '📅 Terima kasih BOSS! ' + KW('o_jadual') + '\n\nTempahan BOSS telah *dijadualkan*:\n🗓️ *' + require('./tempahjadual').label(o.jadualAt) + '*\nKami akan mula carikan Rider 30 minit sebelum masa itu dan maklumkan BOSS di sini 😊\nNak tukar masa atau batal? 👉 ' + base + 'customer-track.html?id=' + encodeURIComponent(id) + '\n(atau taip *BATAL*)';
  }
  async function onOrder(id, b, a) {
    if (!a || !(await on()) || !(await plus())) return null;
    b = b || {}; const out = [];
    if ((!b || !b.status) && a.status && !a.marketplace) out.push(amaran('🆕 Pesanan baharu ' + String(a.ref || id).slice(0, 30) + '. Pantau di Admin.'));
    const L = await val('wa/ord/' + id);
    if (L && L.q && (await val('settings/waBot/mode')) !== 'dengar') {
      const tp = await tapak(L.sid || sidOf(L.phone || '')), trk = tp + 'customer-track.html?id=' + encodeURIComponent(id), M = {
        jadual: msgJadual(a, id, tp),
        ...(b.status === 'jadual' && a.status === 'baru' ? { baru: '⏰ Tempahan berjadual BOSS kini *aktif* — kami sedang carikan Rider untuk BOSS.\n' + KW('o_jadual') + (a.jadualHujan ? '\n🌧️ Hujan dikesan di lokasi, jadi caj hujan *RM2* telah ditambah (jumlah kini RM' + (Number(a.price) || 0).toFixed(2) + ').' : '') + '\nJejak 👉 ' + trk } : {}),
        diterima: require('./lembut').pick(['🛵 Rider sudah dijumpai & dalam perjalanan ke lokasi AMBIL.', '🛵 Berita baik BOSS! Rider tempatan sedang menuju ke lokasi AMBIL 🤍', '🛵 Pesanan BOSS di tangan yang baik. Rider dalam perjalanan ke lokasi AMBIL.']) + '\n\n' + KW('o_diterima') + '\n\nJejak secara langsung 👉 ' + trk,   // 🤍 berubah setiap kali
        diambil: require('./lembut').pick(['📦 Barang sudah diambil. Rider sedang menghantar ke lokasi BOSS.', '📦 Barang dalam perjalanan ke BOSS, dibawa dengan berhati-hati 🤍', '📦 Sekejap lagi sampai 🤍 Rider sedang menghantar ke lokasi BOSS.']) + '\n\n' + KW('o_diambil') + '\n\nJejak sampai ke pintu 👉 ' + trk,
        selesai: require('./lembut').pick(['✅ Pesanan selesai. Terima kasih BOSS kerana memilih MYRIDERKU 🙏', '✅ Selamat sampai! Terima kasih BOSS kerana menyokong Rider tempatan 🤍', '✅ Siap BOSS! Gembira dapat membantu hari ini 🙏']) + '\nSemoga hari BOSS ceria & sihat sentiasa 🤍\n\n' + KW('o_selesai') + '\n⭐ Sudi bagi penilaian untuk rider? (30 saat je):\n👉 ' + trk + '\n\n🔁 Nak tempah laluan sama lain kali? Taip *ULANG*.',
        batal: a.cancelledBy === 'sistem_tiada_rider' ? (a.batalSebab === 'luar_waktu'
            ? 'Salam sejahtera BOSS 🙏\nMohon maaf sangat-sangat, tempahan BOSS dibuat di luar waktu Rider kami bertugas, jadi tiada Rider dapat mengambilnya. Tempahan ini kami batalkan dahulu — *tiada sebarang bayaran dikenakan*.\nMYRIDERKU beroperasi *' + (a.batalJam || '7 pagi – 7 malam') + '* setiap hari.\n\n' + KW('batal') + ' Kami nantikan tempahan BOSS nanti 😊🧡\n🔁 ' + trk
            : 'Salam sejahtera BOSS 🙏\nMohon maaf sangat-sangat, Rider kami semuanya sedang sibuk dan tidak sempat ambil tempahan BOSS kali ini. Supaya BOSS tidak terus menunggu, tempahan ini kami batalkan dahulu — *tiada sebarang bayaran dikenakan*.\n\n' + KW('batal') + ' Kalau BOSS masih perlukan, boleh cuba tempah semula sebentar lagi ya 😊\n🔁 ' + trk + '\nTerima kasih kerana memilih MYRIDERKU 🧡')
          : a.cancelledBy === 'admin' ? 'Salam sejahtera BOSS 🙏\nTerlebih dahulu kami mohon maaf sangat-sangat. Kali ini kami terpaksa batalkan tempahan BOSS kerana kami belum dapat memberikan servis terbaik yang BOSS layak terima — *tiada sebarang bayaran dikenakan*.\n\n' + KW('batal') + ' Kami sangat menghargai kepercayaan BOSS kepada MYRIDERKU 🧡 Bila-bila masa BOSS perlukan, kami sentiasa sedia membantu. Kalau ada apa-apa, balas sahaja mesej ini ya 😊\n🔁 ' + trk
          : '🚫 Pesanan BOSS telah dibatalkan. Maaf atas kesulitan 🙏\n\n' + KW('batal') + '\n\nKalau perlu bantuan, balas je mesej ini ya 👉' };
      const ev = [];
      if (a.status === 'selesai' && b.status !== 'selesai' && await feat.isOn('notisJemput') && (await feat.isOn('jemputDekat') || await feat.isOn('jemputPeniaga'))) {   // 🏪 sekali seminggu bagi setiap pengguna
        const jn = await db.ref('wa/jn/' + L.sid).transaction((v) => (v && Date.now() - v < 7 * 864e5 ? undefined : Date.now()));
        if (jn.committed) M.selesai += '\n\n🏪 Ada kedai kegemaran BOSS yang belum ada dalam MYRIDERKU? Taip *JEMPUT nama kedai* — kami sediakan mesej jemputan untuk BOSS kongsi 🤝';
      }
      if (L.v) { delete M.batal; delete M.jadual; }   // pesanan kedai: pembatalan & bayaran diterangkan oleh onVorder
      if (a.status !== b.status && M[a.status]) ev.push([a.status, M[a.status]]);
      if (a.arrivedAt && !b.arrivedAt) ev.push(['tiba', '📍 Rider telah tiba di lokasi AMBIL.\n\n' + KW('tiba') + '\n\nLihat kedudukannya 👉 ' + trk]);
      out.push(hantarStatus(id, L, ev));
    }
    return Promise.all(out);
  }
  /** 💬 Balasan Rider/Kedai dalam sembang → WhatsApp pelanggan (pesanan yang disambung sahaja, dalam tetingkap 24 jam). Pautan dibuang demi keselamatan. */
  async function keCust(id, role, teks) {
    if (!(await on()) || !(await plus()) || (await val('settings/waBot/mode')) === 'dengar') return false;
    const L = await val('wa/ord/' + id); if (!L || !L.q || !(await inWin(L.sid))) return false;
    const q = (await val('wa/q/' + L.q)) || {}; if (!q.phone) return false;
    const x = clean(String(teks).replace(/(https?:\/\/|www\.)\S+/gi, '(pautan dibuang)'), 500);
    const r = await send(q.phone, ({ rider: '🛵 *Rider BOSS:*', vendor: '🏪 *Kedai:*', admin: '💙 *Pasukan MYRIDERKU:*' }[role] || '💬') + '\n' + x + '\n\nBalas sahaja di sini 🤍'); return !!r.ok;
  }
  async function hantarStatus(id, L, ev) {
    if (!ev.length) return null;
    const q = (await val('wa/q/' + L.q)) || {}; if (!q.phone || !(await inWin(L.sid))) return null;
    for (const [k, txt] of ev) {
      const tx = await db.ref('wa/ord/' + id + '/s/' + k).transaction((v) => (v ? undefined : nowF())); if (!tx.committed) continue;   // sekali sahaja setiap status
      const r = await send(q.phone, txt); if (!r.ok) await db.ref('wa/q/' + L.q).update({ err: r.why || 'gagal' });
    }
    return null;
  }
  /** 🛍️ Status pesanan KEDAI ke WhatsApp pelanggan (pesanan dari pautan WhatsApp sahaja). Tiada harga dan tiada janji bayaran balik. */
  async function onVorder(vendorUid, id, b, a) {
    if (!a || !b || !b.status || a.status === b.status || !(await on()) || !(await plus())) return null;
    const L = await val('wa/ord/' + id); if (!L || !L.q || L.v !== vendorUid || (await val('settings/waBot/mode')) === 'dengar') return null;
    const nm = '*' + clean((await val('vshops/' + vendorUid + '/name')) || 'Kedai', 50).toUpperCase() + '*', lihat = (await tapak(L.sid)) + jejakUrl(id, vendorUid), P = require('./lembut').pick, ambil = /^\[AMBIL SENDIRI\]/.test(String(a.notes || '')), pos = !!a.pos;
    const bayar = a.pay === 'online' ? '\n\nKalau BOSS sudah membayar, balas di sini dan kami bantu semak bayaran itu.' : '';
    const M = {
      diterima: P(['👨‍🍳 ' + nm + ' sudah menerima pesanan BOSS dan sedang menyediakannya 🤍', '🧡 Berita baik BOSS! ' + nm + ' sedang menyediakan pesanan dengan teliti.', '👨‍🍳 Pesanan BOSS di tangan yang baik. ' + nm + ' sedang menyediakannya.']) + '\n\nLihat perkembangannya 👉 ' + lihat,
      siap: (ambil ? P(['✅ Pesanan BOSS sudah siap. Boleh singgah ambil di ' + nm + ' 🤍', '✅ Siap BOSS! ' + nm + ' menunggu BOSS datang mengambilnya 🤍']) : pos ? '✅ Pesanan BOSS sudah siap di ' + nm + ' dan akan dihantar melalui pos 🤍' : P(['✅ Pesanan BOSS sudah siap di ' + nm + '. Rider akan menghantarnya 🤍', '✅ Siap BOSS! Langkah seterusnya, Rider ambil dari ' + nm + ' dan hantar kepada BOSS 🤍'])) + '\n\nLihat pesanan 👉 ' + lihat,
      ditolak: '🙏 Maaf BOSS, ' + nm + ' tidak dapat menerima pesanan kali ini. Kami faham BOSS sudah menunggu. Ini bukan salah BOSS 🤍' + bayar + '\n\nMungkin kedai lain ada yang sama 👉 ' + (await tapak(L.sid)) + 'customer-shop.html',
      selesai: P(['✅ Pesanan selesai. Terima kasih BOSS kerana menyokong ' + nm + ' 🤍', '✅ Selamat menikmati, BOSS! Sokongan BOSS sangat bermakna buat ' + nm + ' 🤍']) + '\nSemoga hari BOSS ceria & sihat sentiasa.\n\n⭐ Sudi beri penilaian? 👉 ' + lihat,
      batal: '🙏 Pesanan BOSS dengan ' + nm + ' telah dibatalkan. Maaf atas kesulitan ini.' + bayar + '\n\nKalau perlu bantuan, balas sahaja di sini 🤍' };
    return M[a.status] ? hantarStatus(id, L, [[a.status === 'selesai' ? 'selesai' : 'k_' + a.status, M[a.status]]]) : null;
  }

  return { jikaBuka, hook, api, handle, sigOk, linkOf, sidOf, sambung, onOrder, onVorder, keCust, amaran, jagaTetingkap, amaranRider, bertugas, ingatKyc };
};
