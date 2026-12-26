/* 🎓 Akademi Vendor (suis akademiVendor) · 📊 Penanda Aras Kedai (suis penandaAras) · 🛟 Rider Selamat Pulang (suis selamatPulang). Lalai MATI.
   Tiada wang, harga, komisen, wallet atau tambang disentuh. Data sebenar sahaja.
   - Akademi Vendor: 5 modul ringkas (taklimat + 2 soalan). Kunci jawapan di pelayan sahaja. Semua modul lulus → lencana "Kedai Terlatih"
     (akademiV/{uid}, pelayan sahaja; dipaparkan kepada pelanggan melalui op 'kedai' — tiada perubahan Rules).
   - Penanda Aras: bandingkan skorKedai/{v}.p (dikira harian oleh Skor Kualiti) dengan PURATA kedai lain dalam 15 km (perlu ≥ 5 kedai,
     jika tidak guna purata semua kedai). Nama/ID kedai lain tidak pernah dipulangkan.
   - Selamat Pulang: Rider PILIH sendiri mula pulang (15–90 min). Jika tidak tekan "Saya selamat sampai" dalam masa + 15 min tangguh,
     status menjadi 'lewat' dan dipaparkan dalam Admin Pro › Perlu Tindakan (kritikal) bersama kenalan kecemasan pilihan Rider.
     selamat/{uid} = { mula, hingga, kenalan?, nama }. Tiada lokasi dijejak. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');
const KM = 15, MIN_KEDAI = 5, TANGGUH = 15 * 60e3;

const MODUL = [
  { id: 'foto', t: '📸 Foto menu yang laku', b: ['Ambil gambar di tempat terang (cahaya tingkap), dari atas atau sudut 45°.', 'Satu hidangan satu gambar, latar bersih. Jangan guna gambar internet — pelanggan rasa tertipu.', 'Tulis nama & penerangan jelas: saiz, pedas, isi utama.'],
    q: [{ q: 'Gambar mana paling sesuai untuk menu?', o: ['Gambar dari internet yang lebih cantik', 'Gambar sebenar hidangan, terang & latar bersih', 'Gambar gelap tapi nampak banyak'], a: 1 },
      { q: 'Apa patut ada dalam penerangan menu?', o: ['Saiz, tahap pedas & isi utama', 'Hanya nama sahaja', 'Harga pesaing'], a: 0 }] },
  { id: 'bungkus', t: '📦 Bungkus tanpa tumpah', b: ['Kuah & air dalam bekas bertutup ketat, ikat atau balut plastik di bahagian penutup.', 'Pisahkan makanan panas & sejuk. Letak yang berat di bawah.', 'Semak semula item ikut pesanan sebelum tekan SIAP.'],
    q: [{ q: 'Pesanan ada sup & nasi. Cara terbaik?', o: ['Satu plastik, sup di atas', 'Sup dalam bekas bertutup ketat, diletak di bawah & tegak', 'Ikat sup bersama nasi'], a: 1 },
      { q: 'Bila perlu semak item pesanan?', o: ['Selepas Rider pergi', 'Sebelum tekan SIAP', 'Tidak perlu jika sibuk'], a: 1 }] },
  { id: 'masa', t: '⏱️ Tepat masa', b: ['Tetapkan Masa Sedia yang jujur — lebih baik janji 15 minit dan siap 12, daripada janji 5 dan siap 20.', 'Waktu puncak: sediakan bahan awal (lihat Ramalan Sibuk).', 'Jika bahan habis, tanda menu HABIS segera supaya pelanggan tidak kecewa.'],
    q: [{ q: 'Bahan nasi ayam habis. Apa patut dibuat?', o: ['Terima pesanan dan ganti menu lain', 'Tanda menu HABIS segera', 'Biarkan, nanti batalkan'], a: 1 },
      { q: 'Masa Sedia terbaik ialah…', o: ['Paling singkat supaya nampak laju', 'Jujur ikut masa sebenar menyediakan', 'Sentiasa 60 minit'], a: 1 }] },
  { id: 'ulasan', t: '⭐ Balas ulasan dengan bijak', b: ['Ucap terima kasih untuk ulasan baik.', 'Ulasan buruk: minta maaf, terangkan langkah pembaikan, jangan bertengkar.', 'Ulasan yang dibalas dengan sopan meningkatkan kepercayaan pelanggan baharu.'],
    q: [{ q: 'Pelanggan beri 2 bintang: "lambat". Balasan terbaik?', o: ['"Anda pun lambat bayar"', '"Maaf atas kelewatan, kami sudah tambah pembantu waktu puncak. Terima kasih maklum balas."', 'Abaikan'], a: 1 },
      { q: 'Kenapa perlu balas ulasan?', o: ['Membina kepercayaan pelanggan baharu', 'Untuk menang hujah', 'Tiada sebab'], a: 0 }] },
  { id: 'bersih', t: '🧼 Kebersihan & halal', b: ['Basuh tangan, pakai penutup kepala, asingkan papan pemotong mentah & masak.', 'Simpan bahan pada suhu betul; buang bahan yang sudah rosak.', 'Paparkan status halal dengan jujur — jangan dakwa jika tiada pensijilan.'],
    q: [{ q: 'Papan pemotong ayam mentah…', o: ['Boleh guna terus untuk sayur masak', 'Diasingkan daripada makanan yang sudah masak', 'Cukup lap dengan kain'], a: 1 },
      { q: 'Status halal kedai patut…', o: ['Ditulis halal walaupun tiada sijil', 'Dipaparkan dengan jujur', 'Disembunyikan'], a: 1 }] },
];
const hav = (a, b) => { const R = 6371, t = Math.PI / 180, x = (b[0] - a[0]) * t, y = (b[1] - a[1]) * t, h = Math.sin(x / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const ID = /^[A-Za-z0-9_-]{4,128}$/;

module.exports = (db, requireAuth, deps) => {
  const val = async (p) => (await db.ref(p).once('value')).val();
  const on = (k) => deps.feat.isOn(k);
  const vendorOk = async (uid) => { const v = await val('vendors/' + uid); if (!v || v.approved !== true) throw new HttpsError('permission-denied', 'Untuk Vendor yang diluluskan sahaja.'); };
  const api = {};

  /* ---------- 🎓 Akademi Vendor ---------- */
  api.akademiVendor = async (req) => {
    const d = req.data || {}, op = String(d.op || 'status');
    if (!(await on('akademiVendor'))) return { enabled: false };
    if (op === 'kedai') { const v = String(d.v || ''); if (!ID.test(v)) throw new HttpsError('invalid-argument', 'Kedai tidak sah.'); const a = await val('akademiV/' + v + '/lulus'); return { enabled: true, terlatih: !!a }; }
    const uid = requireAuth(req); await vendorOk(uid);
    const me = (await val('akademiV/' + uid)) || {}, m = me.m || {};
    const out = () => ({ enabled: true, lulus: me.lulus || null, modul: MODUL.map((x) => ({ id: x.id, t: x.t, b: x.b, q: x.q.map((y) => ({ q: y.q, o: y.o })), siap: !!m[x.id] })) });
    if (op === 'status') return out();
    if (op === 'jawab') {
      const x = MODUL.find((y) => y.id === d.id); if (!x) throw new HttpsError('invalid-argument', 'Modul tidak sah.');
      const j = Array.isArray(d.j) ? d.j.map(Number) : []; const salah = x.q.map((y, i) => (j[i] === y.a ? -1 : i)).filter((i) => i >= 0);
      if (salah.length) return Object.assign(out(), { betul: false, salah });   // tiada jawapan betul didedahkan; boleh cuba semula
      const now = Date.now(); m[x.id] = now; const up = { ['akademiV/' + uid + '/m/' + x.id]: now };
      if (!me.lulus && MODUL.every((y) => m[y.id])) { me.lulus = now; up['akademiV/' + uid + '/lulus'] = now; }
      await db.ref().update(up); return Object.assign(out(), { betul: true });
    }
    throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
  };

  /* ---------- 📊 Penanda Aras Kedai ---------- */
  api.penandaAras = async (req) => {
    const uid = requireAuth(req);
    if (!(await on('penandaAras'))) return { enabled: false };
    await vendorOk(uid);
    const [S, shops] = await Promise.all([val('skorKedai'), val('vshops')]); const all = S || {}, sh = shops || {};
    const me = all[uid];
    if (!me || me.baharu || !me.p) return { enabled: true, cukup: false, sebab: 'Penanda aras perlu sekurang-kurangnya 5 pesanan dalam 30 hari (dikira setiap hari).' };
    const pos = (v) => sh[v] && isFinite(+sh[v].lat) && isFinite(+sh[v].lng) ? [+sh[v].lat, +sh[v].lng] : null, p0 = pos(uid);
    const lain = Object.entries(all).filter(([v, x]) => v !== uid && x && !x.baharu && x.p);
    const dekat = p0 ? lain.filter(([v]) => { const p = pos(v); return p && hav(p0, p) <= KM; }) : [];
    const ref = dekat.length >= MIN_KEDAI ? dekat : lain, skop = dekat.length >= MIN_KEDAI ? 'kawasan' : 'semua';
    if (ref.length < MIN_KEDAI) return { enabled: true, cukup: false, sebab: 'Belum cukup kedai untuk dibandingkan (perlu sekurang-kurangnya 5 kedai lain).' };
    const avg = (k) => { const L = ref.map(([, x]) => x.p[k]).filter((n) => n != null && isFinite(+n)); return L.length ? Math.round(L.reduce((a, b) => a + +b, 0) / L.length * 10) / 10 : null; };
    const M = [['terima', 'Kadar terima pesanan', '%', 1], ['tepat', 'Siap tepat masa', '%', 1], ['nilai', 'Penilaian pelanggan', '★', 1], ['pantasMin', 'Masa untuk terima pesanan', 'min', -1]];
    return { enabled: true, cukup: true, skop, n: ref.length, km: KM, metrik: M.map(([k, n, u, arah]) => { const a = me.p[k], b = avg(k); return { k, n, u, saya: a == null ? null : a, purata: b, lebihBaik: a == null || b == null ? null : (arah > 0 ? a >= b : a <= b) }; }) };
  };

  /* ---------- 🛟 Rider Selamat Pulang ---------- */
  api.selamatPulang = async (req) => {
    const uid = requireAuth(req), d = req.data || {}, op = String(d.op || 'status');
    if (!(await on('selamatPulang'))) return { enabled: false };
    const r = await val('riders/' + uid); if (!r || r.approved !== true) throw new HttpsError('permission-denied', 'Untuk Rider yang diluluskan sahaja.');
    const now = Date.now(), cur = await val('selamat/' + uid);
    if (op === 'mula') {
      const min = +d.min; if (![15, 30, 45, 60, 90].includes(min)) throw new HttpsError('invalid-argument', 'Pilih 15, 30, 45, 60 atau 90 minit.');
      const k = String(d.kenalan || '').replace(/[^\d+]/g, '').slice(0, 15);
      if (k && !/^\+?\d{9,14}$/.test(k)) throw new HttpsError('invalid-argument', 'Nombor kenalan kecemasan tidak sah.');
      const x = { mula: now, hingga: now + min * 60e3, nama: String(r.name || 'Rider').slice(0, 40), ...(k ? { kenalan: k } : {}) };
      await db.ref('selamat/' + uid).set(x); return { enabled: true, aktif: true, hingga: x.hingga };
    }
    if (op === 'sampai' || op === 'batal') { await db.ref('selamat/' + uid).remove(); if (op === 'sampai') await db.ref('selamatLog/' + uid).set({ at: now }); return { enabled: true, aktif: false }; }
    return { enabled: true, aktif: !!cur, hingga: cur ? cur.hingga : null, lewat: !!(cur && now > cur.hingga + TANGGUH) };
  };
  /** Untuk Admin Pro: Rider yang lewat mengesahkan selamat (data sebenar). */
  api.lewat = async (now) => {
    if (!(await on('selamatPulang'))) return [];
    const S = (await val('selamat')) || {};
    return Object.entries(S).filter(([, x]) => x && now > +x.hingga + TANGGUH).map(([u, x]) => ({ id: u, ref: String(x.nama || 'Rider').slice(0, 40), at: +x.hingga, text: 'Lewat ' + Math.round((now - x.hingga) / 60e3) + ' min' + (x.kenalan ? ' · kenalan kecemasan ' + x.kenalan : '') }));
  };
  api._ = { MODUL };
  return api;
};
