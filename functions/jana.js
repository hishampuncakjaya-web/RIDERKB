/* MYRIDERKU — 📈 Jana Pendapatan (suis janaPendapatan, lalai MATI). Kos sifar.
   Panduan langkah demi langkah bagi setiap peranan (Rider, Vendor, MYRIDERKU Affiliate) + cara bermula untuk Pelanggan.
   Status setiap langkah DIKIRA daripada data sebenar pengguna (tiada angka rekaan, tiada kadar komisen atau maklumat dalaman).
   Hanya membaca — tiada wang, pesanan atau rekod pengguna diubah. */
'use strict';
const { HttpsError } = require('firebase-functions/v2/https');

const ymd = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');

module.exports = function (db, requireAuth, isAdmin, deps) {
  const feat = deps.feat, now = () => (deps.now ? deps.now() : Date.now());
  const val = async (p) => (await db.ref(p).once('value')).val();
  // Bilangan pesanan selesai (sepanjang masa) dari cache Prestasi sedia ada — elak imbasan pesanan tanpa index.
  const perfDone = async (role, uid) => { try { const s = deps.perfStats ? await deps.perfStats() : null; return +((((s || {})[role] || {})[uid] || {}).all || {}).done || 0; } catch (e) { return 0; } };
  const S = (k, t, d, done, link, cta) => ({ k, t, d, done: !!done, link, cta });
  const pack = (langkah, tips) => { const siap = langkah.filter((x) => x.done).length; return { langkah, siap, jumlah: langkah.length, seterusnya: (langkah.find((x) => !x.done) || null), tips }; };

  async function rider(uid, r, bank) {
    const [k, ak, on, ps] = await Promise.all([val('kyc/' + uid), val('akademi/' + uid), val('riderOn/' + uid + '/d'), perfDone('rider', uid)]);
    const d = on || {}, t = now();
    let aktif = 0; for (let i = 0; i < 7; i++) if ((+d[ymd(t - i * 864e5)] || 0) >= 30) aktif++;
    const anyOn = Object.values(d).some((m) => +m > 0), siap = ps > 0;
    return pack([
      S('lulus', 'Akaun Rider diluluskan', 'Lengkapkan pendaftaran Rider. Akaun disemak oleh Pasukan Pengesahan MYRIDERKU.', r.approved === true, 'rider.html', 'Buka app Rider'),
      S('kyc', 'Identiti disahkan', 'Pengesahan identiti melindungi pelanggan dan anda. Rider yang disahkan lebih dipercayai.', k && k.status === 'approved', 'pengesahan.html', 'Sahkan identiti'),
      S('akademi', 'Lulus Akademi Rider', 'Pelajari SOP ambil & hantar yang betul — kurang aduan, lebih banyak pesanan berulang.', ak && ak.status === 'passed', 'akademi.html', 'Mula Akademi'),
      S('bank', 'Maklumat Bank disahkan', 'Diperlukan untuk pengeluaran pendapatan ke akaun bank anda.', bank, 'bank.html', 'Isi Maklumat Bank'),
      S('online', 'ONLINE buat kali pertama', 'Tekan suis ONLINE di app Rider untuk mula menerima tawaran pesanan dari kawasan anda.', anyOn, 'rider.html', 'Pergi ONLINE'),
      S('pertama', 'Selesaikan pesanan pertama', 'Ambil, hantar & tekan Selesai. Pendapatan masuk ke wallet anda.', siap, 'rider.html', 'Lihat pesanan'),
      S('konsisten', 'ONLINE ≥30 minit pada 3 hari dalam seminggu', 'Rider yang konsisten lebih kerap dapat tawaran dan dikenali pelanggan kawasan. Minggu ini: ' + aktif + '/3 hari.', aktif >= 3, 'rider.html', 'Pergi ONLINE'),
    ], [
      '⏰ Pergi ONLINE pada waktu makan (sekitar 11 pagi–2 petang dan 6–9 malam) — masa pesanan biasanya paling banyak.',
      '📍 Perhatikan amaran "kawasan sibuk" di Command Centre — ia dikira daripada pesanan sebenar yang menunggu berhampiran anda.',
      '⭐ Layanan baik (salam, hantar cepat, barang selamat) membawa tip & pelanggan berulang. Tip pelanggan sepenuhnya milik anda.',
      '🤝 Jemput rakan menjadi Rider atau pelanggan melalui pautan MYRIDERKU Affiliate anda untuk pendapatan tambahan.',
    ]);
  }

  async function vendor(uid, v, bank) {
    const [sh, mn, vv, cb, n] = await Promise.all([val('vshops/' + uid), val('vmenu/' + uid), val('vvouch/' + uid), val('cabutanU/' + uid), perfDone('vendor', uid)]);
    const done = n > 0;
    const items = Object.values(mn || {}).filter((m) => m && m.on !== false), img = items.filter((m) => m.img).length, flash = items.some((m) => m.fs);
    return pack([
      S('lulus', 'Kedai diluluskan', 'Lengkapkan pendaftaran Vendor. Kedai disemak oleh Pasukan Pengesahan MYRIDERKU.', v.approved === true, 'vendor.html', 'Buka app Vendor'),
      S('profil', 'Profil kedai lengkap (nama, alamat & lokasi)', 'Pelanggan berdekatan menemui kedai anda berdasarkan lokasi — pastikan pin lokasi tepat.', sh && sh.name && sh.addr && sh.lat, 'vendor.html', 'Lengkapkan profil'),
      S('menu', 'Sekurang-kurangnya 5 item menu aktif', 'Lebih banyak pilihan = troli lebih besar. Sekarang: ' + items.length + ' item.', items.length >= 5, 'vendor.html', 'Tambah menu'),
      S('gambar', 'Gambar pada sekurang-kurangnya 3 item', 'Item bergambar lebih menarik perhatian. Sekarang: ' + img + ' item bergambar.', img >= 3, 'vendor.html', 'Tambah gambar'),
      S('bank', 'Maklumat Bank disahkan', 'Diperlukan untuk pengeluaran hasil jualan ke akaun bank anda.', bank, 'bank.html', 'Isi Maklumat Bank'),
      S('pertama', 'Pesanan pertama selesai', 'Kongsi pautan kedai kepada pelanggan sedia ada (WhatsApp, Facebook) untuk pesanan pertama.', done, 'vendor.html', 'Kongsi kedai'),
      S('promosi', 'Guna satu alat promosi (Baucar, Flash Sale atau Cabutan Bertuah)', 'Promosi memberi sebab untuk pelanggan memesan hari ini.', (vv && Object.keys(vv).length) || flash || (cb && Object.keys(cb).length), 'vendor.html', 'Buat promosi'),
    ], [
      '📸 Gambar terang & dekat (makanan memenuhi bingkai) — pelanggan "makan dengan mata".',
      '🕐 Pastikan kedai BUKA pada waktu makan, dan tutup item yang habis supaya tiada pesanan dibatalkan.',
      '🎟️ Baucar belanja minimum sedikit di atas purata pesanan menggalakkan pelanggan menambah item.',
      '🎁 Cabutan Kedai: setiap pesanan selesai = 1 penyertaan — sebab untuk pelanggan kembali semula.',
      '📤 Butang Kongsi menjana ayat baharu setiap kali (Hook → Masalah → Penyelesaian → CTA) — kongsi setiap hari di status WhatsApp.',
    ]);
  }

  async function affiliate(uid, p, bank) {
    const st = (p && p.stats) || {};
    const [refs, paff] = await Promise.all([p ? val('referrals/' + uid) : null,
      p ? val('pembimbing/' + uid + '/rewards').then((x) => Object.values(x || {}).some((w) => w && w.kind === 'product_aff' && w.status !== 'reversed')) : false]);
    const aktif = Object.values(refs || {}).some((x) => x && x.status === 'active');
    return pack([
      S('aktif', 'Aktifkan MYRIDERKU Affiliate', 'Dapatkan kod & pautan jemputan peribadi anda — percuma.', p && p.status === 'active' && p.code, 'pembimbing.html', 'Aktifkan sekarang'),
      S('bank', 'Maklumat Bank disahkan', 'Diperlukan untuk pengeluaran ganjaran Affiliate ke akaun bank anda.', bank, 'bank.html', 'Isi Maklumat Bank'),
      S('klik', 'Pautan anda diklik buat kali pertama', 'Kongsi pautan dengan ayat yang menarik. Klik setakat ini: ' + (+st.clicks || 0) + '.', +st.clicks > 0, 'pembimbing.html', 'Kongsi pautan'),
      S('daftar', 'Rakan pertama mendaftar dengan kod anda', 'Bantu rakan mendaftar langkah demi langkah. Pendaftaran setakat ini: ' + (+st.signups || 0) + '.', +st.signups > 0, 'pembimbing.html', 'Jemput rakan'),
      S('rakanAktif', 'Rakan pertama membuat pesanan', 'Tunjukkan cara memesan kali pertama — rakan yang aktif membawa ganjaran berterusan.', aktif, 'pembimbing.html', 'Lihat rakan saya'),
      S('produk', 'Jualan pertama melalui Product Affiliate', 'Kongsi produk tertentu (yang ditanda Affiliate oleh Vendor) kepada orang yang sesuai.', paff, 'pembimbing.html', 'Kongsi produk'),
    ], [
      '🎯 Kongsi kepada orang yang memang perlu (kumpulan taman, rakan sekerja, keluarga) — bukan spam.',
      '✍️ Guna butang Kongsi: ayat Hook → Masalah → Penyelesaian → CTA berubah setiap kali supaya tidak membosankan.',
      '🧑‍🏫 Bantu rakan pada pesanan pertama — ramai berhenti kerana tidak tahu caranya.',
      '🏆 Sertai Liga Duta mingguan dan anjurkan Cabutan Affiliate untuk menarik lebih ramai pembeli melalui pautan anda.',
    ]);
  }

  const api = {};
  api.jana = async (req) => {
    const d = req.data || {}, op = String(d.op || 'saya');
    if (op === 'on') return { on: await feat.isOn('janaPendapatan') };   // kad pautan dalam app (tiada data peribadi)
    const uid = requireAuth(req);
    if (op === 'a_peserta') {   // 📈 Admin: senarai & profil kemajuan Jana Pendapatan — BACA SAHAJA (dikira sama seperti 'saya'; tiada tulisan)
      if (!isAdmin(req)) throw new HttpsError('permission-denied', 'Admin sahaja.');
      const T = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001F\u007F<>]/g, ' ').trim().slice(0, n), ID = /^[A-Za-z0-9_-]{1,128}$/;
      const prog = async (u) => {
        const [r, v, p, b, c] = await Promise.all([val('riders/' + u), val('vendors/' + u), val('pembimbing/' + u), val('bankAccounts/' + u + '/status'), val('customers/' + u)]);
        const bank = b === 'verified', P = {}, tk = [];
        if (r) tk.push(rider(u, r, bank).then((x) => { P.rider = x; }));
        if (v) tk.push(vendor(u, v, bank).then((x) => { P.vendor = x; }));
        if (p) tk.push(affiliate(u, p, bank).then((x) => { P.affiliate = x; }));
        await Promise.all(tk);
        const C = c || {}, R = r || {}, V0 = v || {};
        return { uid: u, nama: T(R.name || V0.name || C.name, 60) || null, kedai: T(V0.shop, 60) || null, phone: T(R.phone || V0.phone || C.phone, 20) || null, email: T(R.email || V0.email || C.email, 120) || null, bank, peranan: P };
      };
      const want = String(d.uid || '');
      if (want) { if (!ID.test(want)) throw new HttpsError('invalid-argument', 'ID tidak sah.'); return Object.assign({ ok: true, on: await feat.isOn('janaPendapatan') }, await prog(want)); }
      const [rs, vs, ps] = await Promise.all(['riders', 'vendors', 'pembimbing'].map((k) => db.ref(k).once('value').then((x) => x.val() || {})));
      const ids = [...new Set([...Object.keys(rs), ...Object.keys(vs), ...Object.keys(ps)])].filter((u) => ID.test(u)).slice(0, 200);
      const list = await Promise.all(ids.map(async (u) => { const x = await prog(u), ring = {};
        for (const [k, q] of Object.entries(x.peranan)) ring[k] = { siap: q.siap, jumlah: q.jumlah, seterusnya: q.seterusnya ? q.seterusnya.t : null };
        const tot = Object.values(ring).reduce((a, q) => [a[0] + q.siap, a[1] + q.jumlah], [0, 0]);
        return { uid: u, nama: x.nama, kedai: x.kedai, phone: x.phone, bank: x.bank, peranan: ring, pct: tot[1] ? Math.round(tot[0] * 100 / tot[1]) : 0 }; }));
      list.sort((a, b) => a.pct - b.pct);
      return { ok: true, on: await feat.isOn('janaPendapatan'), total: ids.length, list };
    }
    if (op !== 'saya') throw new HttpsError('invalid-argument', 'Operasi tidak sah.');
    if (!(await feat.isOn('janaPendapatan'))) throw new HttpsError('failed-precondition', 'Jana Pendapatan belum dibuka.');
    const [r, v, p, b, cu] = await Promise.all([val('riders/' + uid), val('vendors/' + uid), val('pembimbing/' + uid), val('bankAccounts/' + uid + '/status'), val('customers/' + uid + '/name')]);
    const bank = b === 'verified';
    const out = { ok: true, nama: String((r && r.name) || (v && (v.shop || v.name)) || cu || '').slice(0, 40), peranan: {} };
    const tasks = [];
    if (r) tasks.push(rider(uid, r, bank).then((x) => { out.peranan.rider = x; }));
    if (v) tasks.push(vendor(uid, v, bank).then((x) => { out.peranan.vendor = x; }));
    tasks.push(affiliate(uid, p, bank).then((x) => { out.peranan.affiliate = x; }));
    await Promise.all(tasks);
    out.mula = { rider: !r, vendor: !v };   // laluan pendapatan yang belum dicuba
    return out;
  };
  return { api };
};
