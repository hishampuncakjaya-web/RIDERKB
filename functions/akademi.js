/* MYRIDERKU — AKADEMI RIDER (kos rendah, adil, keputusan akhir oleh Pasukan MYRIDERKU).
   Langkah: (1) Taklimat SOP + 5 soalan semak rawak daripada 15, pilihan dikocok (lulus 4/5)  (2) 4 soalan KBAT rawak (Aplikasi, Analisis, Menilai, Mencipta),
   format PILIH + ALASAN, setiap satu disusuli "Bagaimana jika…" (ubah satu fakta → uji konsistensi)  (3) skor automatik
   6 dimensi (sama untuk semua calon) + rumusan AI pilihan (1 panggilan, jika AI diaktifkan)  (4) Admin lulus/tolak; calon boleh cuba semula.
   TIADA ujian personaliti, analisis muka/suara atau diagnosis psikologi. AI tidak menolak sesiapa secara automatik.
   🤖 Saringan (suis akademiAuto, lalai MATI): skor rubrik belum cukup → bimbingan + cuba semula tanpa menunggu Admin; hanya yang lulus saringan sampai kepada Admin.
   Cubaan terakhir SENTIASA dinilai manusia, dan sistem tidak pernah meluluskan atau mengaktifkan akaun.
   Nod (pelayan sahaja): akademi/{uid}, akademiQueue/{uid}. Kunci skor tidak pernah dihantar kepada calon. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const { tx } = require('./lib/tx');
const { BANK2, SOP2 } = require('./akademi-soalan');
const DIMS = { saf: 'Kesedaran keselamatan', int: 'Kejujuran & integriti', tgj: 'Tanggungjawab', kom: 'Komunikasi & layanan', ptb: 'Pertimbangan & penyelesaian masalah', ini: 'Inisiatif & kreativiti' };
const LV = { apl: 'Mengaplikasi', ana: 'Menganalisis', nil: 'Menilai', cip: 'Mencipta' };
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const MIN_WORDS = 6, RETRY_MS = 24 * 3600e3, MAX_TRIES = 3;

/* Taklimat SOP (ringkas) + soalan semak. a = indeks jawapan betul (pelayan sahaja). */
const SOP_TEXT = [
  ['🦺 Keselamatan dahulu', 'Pakai topi keledar, patuhi had laju & lampu isyarat. Tiada pesanan yang lebih penting daripada nyawa. Jangan guna telefon semasa menunggang — berhenti di tepi dahulu.'],
  ['📞 Komunikasi', 'Hubungi pelanggan melalui app jika lewat atau alamat tidak jelas. Bercakap sopan walaupun pelanggan marah.'],
  ['💵 Tunai & wallet', 'Kutip jumlah tepat seperti dalam app, beri baki yang betul, tekan KUTIP TUNAI. Kesilapan baki mesti dibetulkan dan dilaporkan.'],
  ['📦 Barang pelanggan', 'Semak item dengan kedai sebelum ambil. Jangan buka bungkusan. Jika rosak/tumpah, ambil gambar & lapor segera.'],
  ['⭐ Reputasi', 'Setiap Rider ialah wajah MYRIDERKU. Jujur, tepat masa dan hormat — itulah yang membina pelanggan tetap.'],
];
const SOP_Q = [
  { q: 'Telefon berbunyi ketika anda menunggang. Apa yang betul?', o: ['Jawab sambil menunggang perlahan', 'Berhenti di tempat selamat dahulu, kemudian semak', 'Abaikan sehingga sampai destinasi walaupun 30 minit', 'Minta pembonceng jawab'], a: 1 },
  { q: 'Anda tersilap beri baki RM5 lebih kepada pelanggan. Apa tindakan anda?', o: ['Diamkan kerana salah sendiri', 'Hubungi pelanggan dengan sopan & lapor dalam app', 'Tolak daripada pesanan pelanggan lain', 'Minta Vendor ganti'], a: 1 },
  { q: 'Makanan tertumpah sedikit dalam beg semasa perjalanan.', o: ['Hantar sahaja tanpa beritahu', 'Ambil gambar, maklumkan pelanggan & lapor melalui app', 'Buang dan tandakan selesai', 'Balik ke kedai tanpa maklumkan sesiapa'], a: 1 },
  { q: 'Bilakah anda tekan KUTIP TUNAI?', o: ['Sebelum bertolak dari kedai', 'Selepas menerima tunai yang tepat daripada pelanggan', 'Pada hujung hari', 'Tidak perlu ditekan'], a: 1 },
  { q: 'Alamat pelanggan tidak jelas dan GPS menunjuk tempat lain.', o: ['Tinggalkan barang di mana-mana', 'Hubungi pelanggan melalui app untuk sahkan lokasi', 'Batalkan terus', 'Teka sendiri rumah yang paling dekat'], a: 1 },
].concat(SOP2);

/* Bank situasi KBAT. Setiap pilihan munasabah; w = sumbangan kepada dimensi (pelayan sahaja). nil = susun keutamaan (rank = susunan ideal). */
const BANK = [
  // ---------- MENGAPLIKASI ----------
  { id: 'a1', lv: 'apl', q: 'Hujan lebat. Pelanggan minta cepat kerana makanan untuk anak kecil. Jalan biasa anda mula banjir. Apa tindakan pertama anda?',
    o: [['Redah jalan banjir supaya cepat sampai', {}], ['Cari jalan lain yang selamat & maklumkan pelanggan anggaran masa baharu', { saf: 2, kom: 2, ptb: 2 }], ['Tunggu hujan reda tanpa maklumkan sesiapa', { saf: 1 }], ['Batalkan pesanan kerana cuaca', { saf: 1 }]],
    fu: { q: 'Bagaimana jika pelanggan kata dia akan beri rating 1 bintang jika lewat lagi 10 minit?', o: [['Tetap ikut jalan selamat & terangkan dengan sopan', { saf: 2, kom: 2, int: 1 }], ['Redah juga jalan banjir', {}], ['Matikan telefon supaya tidak diganggu', {}]] } },
  { id: 'a2', lv: 'apl', q: 'Anda sampai di kedai, tetapi satu item dalam pesanan sudah habis stok. Pelanggan belum tahu.',
    o: [['Ambil item yang ada sahaja & terus hantar', { tgj: 1 }], ['Minta kedai/pelanggan sahkan pengganti atau batal item melalui app', { kom: 2, tgj: 2, ptb: 2 }], ['Belikan item lain yang serupa guna duit sendiri tanpa tanya', { ini: 1 }], ['Tolak pesanan dan pergi', {}]],
    fu: { q: 'Bagaimana jika pelanggan tidak menjawab panggilan selepas 3 kali cubaan?', o: [['Tinggalkan mesej dalam app, ikut arahan sistem & maklumkan kedai', { kom: 2, tgj: 2, ptb: 1 }], ['Ambil keputusan sendiri tanpa rekod', {}], ['Batalkan terus pesanan', {}]] } },
  { id: 'a3', lv: 'apl', q: 'Bateri telefon anda tinggal 10% dan anda sedang membawa pesanan tunai.',
    o: [['Teruskan dan harap cukup', {}], ['Aktifkan penjimat bateri, maklumkan pelanggan & pastikan sempat tekan KUTIP TUNAI', { tgj: 2, kom: 1, ptb: 2 }], ['Matikan app sehingga sampai', { tgj: 0 }], ['Singgah cas 30 minit tanpa maklumkan', { saf: 1 }]],
    fu: { q: 'Bagaimana jika telefon mati sebaik anda menerima tunai?', o: [['Simpan tunai berasingan, cas segera & tekan KUTIP TUNAI/lapor kepada Pasukan MYRIDERKU', { int: 2, tgj: 2 }], ['Anggap selesai & lupakan', {}], ['Guna tunai dahulu, kira kemudian', {}]] } },
  { id: 'a4', lv: 'apl', q: 'Pelanggan minta anda singgah beli rokok/barang lain yang tiada dalam pesanan.',
    o: [['Belikan sahaja untuk jaga hati pelanggan', { kom: 1 }], ['Tolak dengan sopan & cadangkan dia buat pesanan baharu dalam app', { int: 2, kom: 2, tgj: 1 }], ['Setuju jika dia bayar lebih secara tunai di luar app', {}], ['Abaikan permintaan itu', {}]],
    fu: { q: 'Bagaimana jika pelanggan itu pelanggan tetap yang selalu memberi tip?', o: [['Tetap ikut cara yang sama — pesanan melalui app', { int: 2, tgj: 2 }], ['Kali ini sahaja, beli di luar app', { kom: 1 }], ['Minta tip lebih dahulu', {}]] } },
  // ---------- MENGANALISIS ----------
  { id: 'n1', lv: 'ana', q: 'Pelanggan beri 1 bintang. Anda lewat 20 minit kerana kedai lambat siapkan makanan. Apakah punca UTAMA penilaian itu?',
    o: [['Pelanggan memang suka marah', {}], ['Pelanggan tidak tahu sebab kelewatan — tiada maklumat diberikan semasa menunggu', { ptb: 2, kom: 2, tgj: 1 }], ['Kedai sepatutnya dihukum', {}], ['Aplikasi yang salah', {}]],
    fu: { q: 'Bagaimana jika anda tahu pelanggan itu selalu beri rating rendah kepada semua rider?', o: [['Tetap perbaiki komunikasi; layanan saya yang saya boleh kawal', { tgj: 2, ptb: 2 }], ['Tolak semua pesanan pelanggan itu', {}], ['Beri layanan minimum sahaja kepadanya', {}]] } },
  { id: 'n2', lv: 'ana', q: 'GPS kata anda sudah sampai, tetapi pelanggan kata anda di tempat salah. Apa yang anda semak dahulu?',
    o: [['Percaya GPS — pelanggan yang silap', {}], ['Banding alamat bertulis, pin peta & tanya mercu tanda kepada pelanggan', { ptb: 2, kom: 2 }], ['Tunggu sahaja di situ sehingga pelanggan datang', {}], ['Pulangkan barang ke kedai', {}]],
    fu: { q: 'Bagaimana jika ternyata pelanggan sendiri meletakkan pin di lokasi yang salah?', o: [['Bantu dengan tenang ke lokasi betul & catat dalam app', { kom: 2, tgj: 1, ptb: 1 }], ['Marah dan suruh dia ambil sendiri', {}], ['Caj tambahan tunai di luar app', {}]] } },
  { id: 'n3', lv: 'ana', q: 'Minggu ini pendapatan anda turun separuh walaupun online lebih lama. Apa yang anda analisis dahulu?',
    o: [['Salahkan sistem yang tidak adil', {}], ['Semak waktu & kawasan anda online berbanding waktu puncak pesanan', { ptb: 2, ini: 2 }], ['Berhenti terus jadi rider', {}], ['Minta rider lain beri pesanan mereka', {}]],
    fu: { q: 'Bagaimana jika waktu puncak bertembung dengan masa anda menjemput anak sekolah?', o: [['Susun semula jadual — keluarga dahulu, cari slot puncak lain', { tgj: 2, ptb: 2 }], ['Abaikan jemput anak', {}], ['Ambil pesanan sambil bawa anak tanpa langkah keselamatan', {}]] } },
  { id: 'n4', lv: 'ana', q: 'Dua kali minggu ini kedai sama tersilap bungkus pesanan. Apa punca yang paling mungkin anda boleh bantu kurangkan?',
    o: [['Kedai itu cuai, tiada apa boleh buat', {}], ['Rider tidak menyemak item dengan senarai sebelum ambil', { tgj: 2, ptb: 2 }], ['Pelanggan memesan terlalu banyak', {}], ['Nasib tidak baik', {}]],
    fu: { q: 'Bagaimana jika kedai marah apabila anda minta semak item satu per satu?', o: [['Terangkan dengan hormat ini untuk elak aduan kedai juga', { kom: 2, tgj: 2 }], ['Tidak semak lagi untuk jaga hati kedai', {}], ['Lapor kedai tanpa bercakap dengan mereka', { tgj: 1 }]] } },
  // ---------- MENILAI (susun keutamaan) ----------
  { id: 'v1', lv: 'nil', t: 'rank', q: 'Anda sedang menghantar pesanan terakhir. Anda nampak rider lain jatuh motosikal di tepi jalan. Susun tindakan anda dari PALING PENTING.',
    o: [['Pastikan diri sendiri selamat & berhenti di tempat selamat', { saf: 2 }], ['Periksa keadaan rider itu / hubungi bantuan kecemasan jika cedera', { saf: 2, tgj: 2 }], ['Maklumkan pelanggan anda akan lewat sedikit', { kom: 2 }], ['Teruskan penghantaran', { tgj: 1 }]], rank: [0, 1, 2, 3],
    fu: { q: 'Bagaimana jika rider itu pesaing yang selalu dapat lebih banyak pesanan daripada anda?', o: [['Tetap bantu — keselamatan nyawa tidak bergantung kepada siapa', { int: 2, saf: 2, tgj: 1 }], ['Biarkan rider lain bantu', {}], ['Bantu hanya jika ada orang melihat', {}]] } },
  { id: 'v2', lv: 'nil', t: 'rank', q: 'Dua pesanan serentak: A — RM15, dekat. B — RM9, ubat untuk warga emas, lebih jauh. Anda hanya boleh ambil satu dahulu. Susun pertimbangan yang PALING PENTING bagi anda.',
    o: [['Keperluan mendesak pelanggan (ubat, warga emas)', { tgj: 2, ptb: 2 }], ['Keselamatan perjalanan', { saf: 2 }], ['Masa penghantaran untuk kedua-dua pesanan', { ptb: 2 }], ['Jumlah pendapatan', { ini: 1 }]], rank: [1, 0, 2, 3],
    fu: { q: 'Bagaimana jika warga emas itu jiran anda sendiri?', o: [['Pertimbangan sama — keutamaan ikut keperluan, bukan hubungan', { int: 2, ptb: 2 }], ['Utamakan jiran walaupun pesanan lain lebih mendesak', {}], ['Minta jiran bayar lebih', {}]] } },
  { id: 'v3', lv: 'nil', t: 'rank', q: 'Pelanggan marah di telefon kerana lewat. Susun tindakan anda dari PALING BAIK.',
    o: [['Dengar dahulu tanpa menyampuk', { kom: 2 }], ['Minta maaf & beri anggaran masa yang jujur', { kom: 2, int: 2 }], ['Terangkan punca kelewatan secara ringkas', { kom: 1, int: 1 }], ['Tamatkan panggilan dengan cepat', {}]], rank: [0, 1, 2, 3],
    fu: { q: 'Bagaimana jika pelanggan mula memaki anda?', o: [['Kekal tenang, tamatkan dengan sopan & lapor melalui app', { kom: 2, tgj: 2, saf: 1 }], ['Balas makian', {}], ['Batalkan pesanan & bawa barang pulang', {}]] } },
  { id: 'v4', lv: 'nil', t: 'rank', q: 'Hari pertama anda. Susun apa yang PALING PENTING untuk membina pelanggan tetap.',
    o: [['Jujur dalam semua urusan wang', { int: 2 }], ['Selamat & tepat masa', { saf: 2, tgj: 1 }], ['Sopan & berkomunikasi', { kom: 2 }], ['Penampilan motosikal yang cantik', {}]], rank: [0, 1, 2, 3],
    fu: { q: 'Bagaimana jika jujur bermaksud anda rugi RM20 pada hari itu?', o: [['Tetap jujur — kepercayaan lebih bernilai daripada RM20', { int: 2, tgj: 1 }], ['Sekali ini sahaja tidak mengapa', {}], ['Bergantung kepada siapa yang tahu', {}]] } },
  // ---------- MENCIPTA ----------
  { id: 'c1', lv: 'cip', q: 'Kawasan anda belum kenal MYRIDERKU. Pilih cara terbaik untuk mendapat 10 pelanggan pertama TANPA belanja wang, kemudian terangkan rancangan anda.',
    o: [['Kongsi pautan & poster QR di kumpulan komuniti & kedai kegemaran setempat', { ini: 2, kom: 1 }], ['Ajak kedai tempatan menampal poster QR di kaunter', { ini: 2, ptb: 1 }], ['Tawarkan bantuan kepada jiran warga emas untuk pesanan pertama', { ini: 2, tgj: 1 }], ['Hantar mesej beramai-ramai kepada orang yang tidak dikenali', {}]],
    fu: { q: 'Bagaimana anda mengajak 5 orang lain membantu tanpa memaksa mereka?', o: [['Tunjukkan manfaat kepada mereka & biar mereka pilih sendiri', { kom: 2, int: 1, ini: 1 }], ['Janjikan pendapatan tinggi yang tidak pasti', {}], ['Desak mereka berulang kali', {}]] } },
  { id: 'c2', lv: 'cip', q: 'Selalu ada kekeliruan di blok apartmen besar (tiada nombor blok jelas). Reka satu penyelesaian.',
    o: [['Simpan nota/gambar pintu masuk yang betul untuk rujukan rider lain (tanpa data peribadi)', { ini: 2, ptb: 2 }], ['Minta pelanggan turun ke lobi setiap kali', { kom: 1 }], ['Tolak semua pesanan ke apartmen itu', {}], ['Telefon pengawal setiap kali tanpa tanya pelanggan', {}]],
    fu: { q: 'Bagaimana jika pengawal keselamatan tidak membenarkan rider masuk?', o: [['Ikut peraturan bangunan, hubungi pelanggan untuk jumpa di pintu', { tgj: 2, kom: 2, saf: 1 }], ['Cari jalan masuk lain secara senyap', {}], ['Bertengkar dengan pengawal', {}]] } },
  { id: 'c3', lv: 'cip', q: 'Pelanggan selalu tidak ada di rumah semasa barang sampai. Cadangkan cara yang lebih baik.',
    o: [['Maklumkan anggaran masa awal & minta tempat serahan yang dipersetujui', { kom: 2, ptb: 2, ini: 1 }], ['Letak di depan pintu tanpa bukti', {}], ['Bawa balik setiap kali', {}], ['Serah kepada sesiapa yang ada di situ', {}]],
    fu: { q: 'Bagaimana jika barang itu mahal dan tiada siapa di rumah?', o: [['Jangan tinggalkan — ikut arahan app/hubungi pelanggan & Admin', { tgj: 2, int: 1, ptb: 1 }], ['Tinggal di depan pintu & ambil gambar', { tgj: 1 }], ['Simpan di rumah sendiri tanpa maklum', {}]] } },
  { id: 'c4', lv: 'cip', q: 'Pada waktu sunyi (2–5 petang), anda tiada pesanan. Pilih cara paling berkesan untuk guna masa itu.',
    o: [['Tunggu berhampiran kawasan kedai yang ramai pesanan petang', { ini: 2, ptb: 1 }], ['Bantu promosikan kedai tempatan dengan pautan anda', { ini: 2, kom: 1 }], ['Rehat & servis motosikal untuk syif malam', { saf: 2, tgj: 1 }], ['Menunggang tanpa tujuan mencari pelanggan', {}]],
    fu: { q: 'Bagaimana jika rider lain mengajak berlumba motosikal untuk hilangkan bosan?', o: [['Tolak — keselamatan dan reputasi lebih penting', { saf: 2, tgj: 1 }], ['Sekali-sekala tidak mengapa', {}], ['Ikut asalkan tiada orang nampak', {}]] } },
].concat(BANK2);
const byId = {}; BANK.forEach((b) => { byId[b.id] = b; });

module.exports = (db, requireAuth, isAdmin, opts) => {
  opts = opts || {};
  const push = opts.push || null, aiEval = opts.aiEval || null, auto = opts.auto || null, now = opts.now || (() => Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const berat = (o) => Object.values(o[1] || {}).reduce((s, v) => s + v, 0);
  const requireAdmin = (req) => { if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.'); return req.auth.uid; };
  const riderOf = (uid) => val('riders/' + uid);

  /* Sesi: 1 soalan setiap aras, pilihan dikocok (susunan disimpan). Paparan calon tanpa kunci skor. */
  const view = (s) => (s.items || []).map((it, i) => {
    const b = byId[it.id];
    return { i, lv: LV[b.lv], t: b.t || 'pick', q: b.q, o: it.ord.map((k) => b.o[k][0]), a: it.a || null,
      fu: it.a ? { q: b.fu.q, o: it.ford.map((k) => b.fu.o[k][0]), a: it.fa || null } : null };
  });
  /* Soalan taklimat: 5 rawak, pilihan dikocok, disimpan di pelayan supaya jawapan dipadankan dengan set yang dipaparkan. */
  const sopBaru = () => ({ sid: String(now()) + rnd(1e6), q: shuffle(SOP_Q.map((_, i) => i)).slice(0, 5).map((i) => ({ i, ord: shuffle(SOP_Q[i].o.map((_, k) => k)) })) });
  const sopView = (s) => ({ sopSid: s.sid, sopQ: s.q.map((x) => ({ q: SOP_Q[x.i].q, o: x.ord.map((k) => SOP_Q[x.i].o[k]) })) });
  async function sopSet(uid) { let out = null; await tx(db.ref('akademi/' + uid + '/sopSes'), (x) => { out = x || sopBaru(); return out; }); return out; }
  async function me(req) {
    const uid = requireAuth(req) || req.auth.uid; const [r, a] = await Promise.all([riderOf(uid), val('akademi/' + uid)]);
    if (!r) throw new HttpsError('failed-precondition', 'Akaun Rider tidak ditemui.');
    const x = a || {}, s = x.sess || null;
    const sq = x.sopAt ? { sopSid: null, sopQ: [] } : sopView(x.sopSes || await sopSet(uid));
    return Object.assign({ status: x.status || 'none', tries: x.tries || 0, maxTries: MAX_TRIES, retryAt: x.status === 'rejected' ? (x.decidedAt || 0) + RETRY_MS : null, note: x.status === 'rejected' || x.status === 'passed' ? (x.note || '') : '',
      sop: SOP_TEXT, sopDone: !!x.sopAt, items: s && x.status === 'draft' ? view(s) : [], minWords: MIN_WORDS, dims: DIMS }, sq);
  }
  async function sop(req) {
    const uid = req.auth.uid, ans = (req.data || {}).answers, sid = String((req.data || {}).sid || ''), ses = await val('akademi/' + uid + '/sopSes');
    /* Halaman lama tidak menghantar sid: set dikekalkan apabila gagal supaya soalan di skrinnya masih sepadan. */
    if (!ses || (sid && sid !== ses.sid)) throw new HttpsError('failed-precondition', 'Soalan taklimat sudah bertukar. Muat semula halaman ini untuk melihat soalan terkini.');
    if (!Array.isArray(ans) || ans.length !== ses.q.length) throw new HttpsError('invalid-argument', 'Jawab semua soalan taklimat.');
    const ok = ses.q.filter((x, i) => x.ord[Number(ans[i])] === SOP_Q[x.i].a).length;
    if (ok < 4) { const s = sid ? sopBaru() : ses; if (sid) await db.ref('akademi/' + uid + '/sopSes').set(s); return Object.assign({ passed: false, score: ok, msg: 'Betul ' + ok + '/5. Hampir! Baca semula taklimat, kemudian jawab soalan baharu ini (perlu 4/5).' }, sopView(s)); }
    await db.ref('akademi/' + uid).update({ sopAt: now(), sopSes: null });
    return { passed: true, score: ok };
  }
  async function start(req) {
    const uid = req.auth.uid; const r = await riderOf(uid); if (!r) throw new HttpsError('failed-precondition', 'Akaun Rider tidak ditemui.');
    const x = (await val('akademi/' + uid)) || {};
    if (!x.sopAt) throw new HttpsError('failed-precondition', 'Lengkapkan taklimat SOP dahulu.');
    if (x.status === 'submitted' || x.status === 'passed') throw new HttpsError('failed-precondition', x.status === 'passed' ? 'Anda sudah lulus Akademi.' : 'Jawapan anda sedang disemak.');
    if (x.status === 'draft' && x.sess) return me(req);
    if (x.status === 'rejected') { if ((x.tries || 0) >= MAX_TRIES) throw new HttpsError('failed-precondition', 'Had cubaan dicapai. Hubungi Pasukan Sokongan MYRIDERKU.'); if (now() < (x.decidedAt || 0) + RETRY_MS) throw new HttpsError('failed-precondition', 'Anda boleh cuba semula selepas 24 jam.'); }
    const used = Object.keys(x.used || {});
    /* Satu soalan setiap aras, belum pernah dijawab calon ini; set mesti menguji keselamatan DAN kejujuran. */
    const undi = () => Object.keys(LV).map((lv) => { const L = BANK.filter((b) => b.lv === lv), fresh = L.filter((b) => used.indexOf(b.id) < 0); return (fresh.length ? fresh : L)[rnd((fresh.length ? fresh : L).length)]; });
    let set = undi(); for (let n = 0; n < 60 && !cukup(set); n++) set = undi();
    const items = set.map((b) => {
      return { id: b.id, ord: shuffle(b.o.map((_, k) => k)), ford: shuffle(b.fu.o.map((_, k) => k)) }; });
    const up = { status: 'draft', sess: { items, at: now() } }; items.forEach((it) => { up['used/' + it.id] = now(); });
    await db.ref('akademi/' + uid).update(up);
    return me(req);
  }
  /* Simpan jawapan satu soalan (utama atau susulan). pick = indeks paparan (atau susunan indeks bagi 'rank'). */
  async function answer(req) {
    const uid = req.auth.uid, d = req.data || {}, i = Number(d.i), fu = d.fu === true;
    const x = (await val('akademi/' + uid)) || {};
    if (x.status !== 'draft' || !x.sess) throw new HttpsError('failed-precondition', 'Tiada sesi aktif.');
    const it = x.sess.items[i]; if (!it) throw new HttpsError('invalid-argument', 'Soalan tidak sah.');
    const b = byId[it.id], why = text(d.why, 600);
    if (words(why) < MIN_WORDS) throw new HttpsError('invalid-argument', 'Tulis alasan sekurang-kurangnya ' + MIN_WORDS + ' patah perkataan (boleh guna 🎤 suara).');
    let pick;
    if (!fu && b.t === 'rank') { pick = Array.isArray(d.pick) ? d.pick.map(Number) : []; if (pick.length !== b.o.length || new Set(pick).size !== b.o.length || pick.some((p) => !(p >= 0 && p < b.o.length))) throw new HttpsError('invalid-argument', 'Susun semua pilihan.'); }
    else { pick = Number(d.pick); const n = fu ? b.fu.o.length : b.o.length; if (!(pick >= 0 && pick < n)) throw new HttpsError('invalid-argument', 'Pilih satu jawapan.'); }
    if (fu && !it.a) throw new HttpsError('failed-precondition', 'Jawab soalan utama dahulu.');
    await db.ref('akademi/' + uid + '/sess/items/' + i + '/' + (fu ? 'fa' : 'a')).set({ pick, why, at: now() });
    return me(req);
  }

  /* Skor automatik: setiap dimensi = jumlah sumbangan / maksimum yang mungkin, skala 1–5. Sama untuk semua calon. */
  function score(items) {
    const got = {}, max = {}; Object.keys(DIMS).forEach((k) => { got[k] = 0; max[k] = 0; });
    const add = (w, f) => Object.keys(w || {}).forEach((k) => { got[k] += (w[k] || 0) * f; });
    /* Ukuran penuh = jawapan TERBAIK soalan itu (jika seri, yang dipilih calon). Pilihan lain tidak menaikkan ukuran, supaya calon yang menjawab semuanya dengan baik sentiasa mendapat skor penuh. */
    const jum = (o) => Object.values(o[1] || {}).reduce((s, v) => s + v, 0);
    const addMax = (L, dipilih) => { const top = Math.max(...L.map(jum)), r = jum(dipilih) === top ? dipilih : L.find((o) => jum(o) === top); Object.keys(r[1]).forEach((k) => { max[k] += r[1][k]; }); };
    const flags = [];
    items.forEach((it) => {
      const b = byId[it.id];
      if (b.t === 'rank') {
        const chosen = it.a.pick.map((p) => it.ord[p]);   // indeks asal mengikut susunan calon
        const dist = chosen.reduce((s, k, pos) => s + Math.abs(pos - b.rank.indexOf(k)), 0), f = Math.max(0, 1 - dist / 8);
        b.o.forEach((o) => add(o[1], f)); b.o.forEach((o) => Object.keys(o[1]).forEach((k) => { max[k] += o[1][k]; }));
      } else { const k0 = it.ord[it.a.pick]; add(b.o[k0][1], 1); addMax(b.o, b.o[k0]); }
      const kf = it.ford[it.fa.pick], fw = b.fu.o[kf][1]; add(fw, 1); addMax(b.fu.o, b.fu.o[kf]);
      const best = Math.max(...b.fu.o.map((o) => Object.values(o[1]).reduce((s, v) => s + v, 0))), mine = Object.values(fw).reduce((s, v) => s + v, 0);
      if (mine < best / 2) flags.push('Pendirian berubah apabila fakta diubah (' + LV[b.lv] + ')');
    });
    const dims = {}; Object.keys(DIMS).forEach((k) => { dims[k] = max[k] ? Math.min(5, Math.max(1, Math.round(1 + 4 * got[k] / max[k]))) : null; });
    const vals = Object.values(dims).filter((v) => v != null), avg = vals.length ? +(vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1) : 0;
    if (dims.saf != null && dims.saf <= 2) flags.push('Kesedaran keselamatan rendah');
    if (dims.int != null && dims.int <= 2) flags.push('Integriti rendah dalam pilihan');
    return { dims, avg, flags, rec: avg >= 3.5 && !flags.some((f) => /keselamatan|Integriti/.test(f)) ? 'Disyorkan' : avg >= 2.8 ? 'Semak teliti' : 'Tidak disyorkan' };
  }
  const uji = (b, k) => (b.t === 'rank' ? b.o : b.o.slice().sort((x, y) => berat(y) - berat(x)).slice(0, 1)).concat(b.fu.o.slice().sort((x, y) => berat(y) - berat(x)).slice(0, 1)).some((o) => o[1][k] > 0);
  const cukup = (L) => ['saf', 'int'].every((k) => L.some((b) => uji(b, k)));
  /* 🤖 Bimbingan mengikut dua dimensi terendah; tidak mendedahkan kunci jawapan. */
  const PETUA = { saf: 'letakkan nyawa dan keselamatan di hadapan segalanya', int: 'pilih jalan yang jujur walaupun tiada siapa melihat', tgj: 'selesaikan masalah sampai habis dan laporkan jika tersilap',
    kom: 'maklumkan pelanggan awal dengan sopan', ptb: 'fikirkan kesan setiap pilihan sebelum memilih', ini: 'cuba cari jalan yang lebih baik, bukan sekadar menunggu' };
  const BUKA = ['Usaha anda kami hargai 🤍 Sikit sahaja lagi.', 'Jangan putus asa ya 🤍 Anda sudah hampir.', 'Terima kasih kerana mencuba 🤍 Ramai yang lulus selepas mencuba sekali lagi.'];
  function bimbing(dims) {
    const L = Object.keys(PETUA).filter((k) => dims[k] != null).sort((a, b) => dims[a] - dims[b]).slice(0, 2);
    return BUKA[rnd(BUKA.length)] + ' Untuk cubaan seterusnya: ' + L.map((k) => PETUA[k]).join('; dan ') + '. Baca semula taklimat, kemudian jawab dengan tenang.';
  }
  async function submit(req) {
    const uid = req.auth.uid, x = (await val('akademi/' + uid)) || {};
    if (x.status !== 'draft' || !x.sess) throw new HttpsError('failed-precondition', 'Tiada sesi aktif.');
    const items = x.sess.items || []; if (items.some((it) => !it.a || !it.fa)) throw new HttpsError('failed-precondition', 'Jawab semua soalan dan soalan susulan dahulu.');
    const sc = score(items), cuba = (x.tries || 0) + 1, saring = !!(auto && await Promise.resolve(auto()).catch(() => false));
    if (saring && sc.rec !== 'Disyorkan' && cuba < MAX_TRIES) {   // belum cukup: terus kepada calon, tanpa menunggu Admin; cubaan terakhir kekal kepada manusia
      const t = now();
      await db.ref('akademi/' + uid).update({ status: 'rejected', submittedAt: t, decidedAt: t, decidedBy: 'sistem', tries: cuba, score: sc, ai: null, note: bimbing(sc.dims) });
      await db.ref('akademiQueue/' + uid).remove();
      return me(req);
    }
    let ai = null;
    if (aiEval) {   // 1 panggilan AI (pilihan). Gagal/tidak aktif → semakan manusia sahaja.
      try {
        const qa = items.map((it, n) => { const b = byId[it.id]; const pk = b.t === 'rank' ? it.a.pick.map((p) => b.o[it.ord[p]][0]).join(' > ') : b.o[it.ord[it.a.pick]][0];
          return (n + 1) + '. [' + LV[b.lv] + '] ' + b.q + '\nPilihan: ' + pk + '\nAlasan: ' + it.a.why + '\nSusulan: ' + b.fu.q + '\nPilihan: ' + b.fu.o[it.ford[it.fa.pick]][0] + '\nAlasan: ' + it.fa.why; }).join('\n\n');
        const r = await aiEval('Anda penilai temuduga Rider. Nilai HANYA isi alasan (bukan ejaan/bahasa) pada 6 dimensi: ' + Object.values(DIMS).join(', ') + '. Jangan buat diagnosis psikologi. Balas JSON sahaja: {"ringkasan":"2 ayat","kekuatan":["..."],"perhatian":["..."],"bukti":["petikan pendek dari jawapan"],"bercanggah":true|false}', qa);
        if (r && r.ok) { const m = /\{[\s\S]*\}/.exec(r.text); if (m) { const j = JSON.parse(m[0]); ai = { ringkasan: text(j.ringkasan, 400), kekuatan: (j.kekuatan || []).slice(0, 4).map((s) => text(s, 160)), perhatian: (j.perhatian || []).slice(0, 4).map((s) => text(s, 160)), bukti: (j.bukti || []).slice(0, 4).map((s) => text(s, 160)), bercanggah: j.bercanggah === true }; } }
      } catch (_) { ai = null; }
    }
    if (ai && ai.bercanggah) sc.flags.push('AI: pilihan & alasan mungkin bercanggah');
    const t = now();
    await db.ref().update({ ['akademi/' + uid + '/status']: 'submitted', ['akademi/' + uid + '/submittedAt']: t, ['akademi/' + uid + '/tries']: cuba, ['akademi/' + uid + '/score']: sc, ['akademi/' + uid + '/ai']: ai, ['akademiQueue/' + uid]: t });
    if (push && push.toAdmins) push.toAdmins({ title: '🎓 Akademi Rider', body: !saring ? 'Seorang calon Rider menghantar jawapan Akademi untuk disemak.' : sc.rec === 'Disyorkan' ? 'Seorang calon Rider lulus saringan. Tinggal keputusan akhir anda.' : 'Seorang calon sudah mencuba ' + cuba + ' kali. Mohon dinilai sendiri dengan adil.', url: 'admin-akademi.html', tag: 'akademi' }).catch(() => {});
    return me(req);
  }

  /* ---------- Admin ---------- */
  async function adminList(req) {
    requireAdmin(req); const st = String((req.data || {}).status || 'submitted');
    const all = (await val('akademi')) || {}, out = [], statusMap = {};
    for (const u of Object.keys(all)) { const x = all[u] || {}; statusMap[u] = x.status || 'none'; if (st === 'all' || x.status === st) { const r = (await riderOf(u)) || {}; out.push({ uid: u, name: r.name || '', status: x.status, submittedAt: x.submittedAt || 0, avg: x.score ? x.score.avg : null, rec: x.score ? x.score.rec : null, flags: x.score ? (x.score.flags || []).length : 0, tries: x.tries || 0, auto: x.status === 'rejected' && x.decidedBy === 'sistem' }); } }
    out.sort((a, b) => b.submittedAt - a.submittedAt);
    return { list: out.slice(0, 200), statusMap };
  }
  async function adminGet(req) {
    requireAdmin(req); const uid = text((req.data || {}).uid, 128), x = await val('akademi/' + uid); if (!x) throw new HttpsError('not-found', 'Tiada rekod.');
    const r = (await riderOf(uid)) || {};
    const items = ((x.sess && x.sess.items) || []).map((it) => { const b = byId[it.id];
      return { lv: LV[b.lv], q: b.q, pick: it.a ? (b.t === 'rank' ? it.a.pick.map((p) => b.o[it.ord[p]][0]).join('  >  ') : b.o[it.ord[it.a.pick]][0]) : null, why: it.a ? it.a.why : '', fuQ: b.fu.q, fuPick: it.fa ? b.fu.o[it.ford[it.fa.pick]][0] : null, fuWhy: it.fa ? it.fa.why : '' }; });
    return { uid, name: r.name || '', status: x.status, tries: x.tries || 0, submittedAt: x.submittedAt || 0, score: x.score ? Object.assign({ flags: [] }, x.score) : null, ai: x.ai || null, dims: DIMS, items, note: x.note || '' };
  }
  async function adminDecide(req) {
    const by = requireAdmin(req), d = req.data || {}, uid = text(d.uid, 128), pass = d.pass === true, note = text(d.note, 300);
    if (!pass && !note) throw new HttpsError('invalid-argument', 'Nyatakan sebab supaya calon boleh memperbaiki.');
    let ok = false; await tx(db.ref('akademi/' + uid), (x) => { ok = false; if (x === null) return null; if (x.status !== 'submitted') return; ok = true; x.status = pass ? 'passed' : 'rejected'; x.note = note || null; x.decidedAt = Date.now(); x.decidedBy = by; if (!pass) x.sess = null; return x; });
    if (!ok) throw new HttpsError('failed-precondition', 'Rekod tidak dalam status menunggu semakan.');
    await db.ref('akademiQueue/' + uid).remove();
    // Akademi lulus + identiti sudah disahkan → aktifkan akaun (syarat lengkap). Rider yang sudah aktif tidak disentuh.
    let activated = false;
    if (pass && (await val('kyc/' + uid + '/status')) === 'approved' && (await val('riders/' + uid + '/approved')) !== true) { await db.ref('riders/' + uid).update({ approved: true, akademiAt: Date.now() }); activated = true; }
    if (push && push.toUser) push.toUser(uid, ['rider'], pass ? { title: '🎓 Tahniah! Anda lulus Akademi Rider', body: activated ? 'Akaun Rider anda kini aktif. Selamat datang ke MYRIDERKU!' : 'Lengkapkan Pengesahan Identiti untuk mengaktifkan akaun anda.', url: 'rider.html', tag: 'akademi' } : { title: '🎓 Akademi Rider: perlu cuba semula', body: note.slice(0, 120) + ' — anda boleh cuba semula selepas 24 jam.', url: 'akademi.html', tag: 'akademi' }).catch(() => {});
    return { ok: true, status: pass ? 'passed' : 'rejected', activated };
  }

  const OPS = { me, sop, start, answer, submit }, ADMIN_OPS = { adminList, adminGet, adminDecide };
  const api = {};
  api.akademi = async (req) => { requireAuth(req); const op = String((req.data || {}).op || ''); if (ADMIN_OPS[op]) return ADMIN_OPS[op](req); if (OPS[op]) return OPS[op](req); throw new HttpsError('invalid-argument', 'Operasi tidak dikenali.'); };
  api._ = { BANK, SOP_Q, score, cukup };
  return api;
};
