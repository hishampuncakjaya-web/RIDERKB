/* 🎬 Skrip Video AI (Dis 2026) — PERCUMA & AUTO. Struktur Hook → Masalah → Penyelesaian → CTA.
   Disusun dengan templat DALAM telefon (tiada panggilan AI, kos sifar kepada MYRIDERKU).
   Hasil: (1) prompt video lengkap untuk Google Flow / Gemini / Meta AI (akaun pengguna sendiri),
          (2) skrip dialog Bahasa Melayu, (3) kapsyen + hashtag, (4) terus jadi Video Kilat.
   Tiada harga, tiada dakwaan palsu. Suis Admin: videoKilat. API: MRKSkrip.open({role, nama, kat}) */
(function (g, d) {
  'use strict';
  if (g.MRKSkrip) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  /* Bank ayat ikut kategori. {N} = nama produk/kedai. Setiap jana memilih gabungan berbeza (tidak berulang berturut). */
  var K = {
    makanan: { l: '🍛 Makanan', v: 'delicious local Malaysian food, steam rising, close-up',
      h: ['Lapar tengah malam, tapi malas nak keluar?', 'Ni rahsia makan sedap tanpa beratur!', 'Korang pernah rasa {N}? Serius, jangan skip!', 'Hujan lebat, perut berbunyi… apa nak buat?'],
      m: ['Kedai jauh, parking susah, beratur pula lama.', 'Nak masak dah penat, order luar mahal caj macam-macam.', 'Teringin makan sedap, tapi tak sempat keluar rumah.'],
      p: ['Sekarang boleh pesan dari {N} terus dalam MYRIDERKU — rider tempatan hantar sampai depan pintu.', 'Buka MYRIDERKU, pilih {N}, tekan pesan. Siap! Rider kawasan sendiri yang hantar.', '{N} dah ada dalam MYRIDERKU. Panas-panas sampai rumah.'] },
    runcit: { l: '🛒 Runcit', v: 'neat local grocery items, fresh produce, everyday household goods',
      h: ['Barang dapur habis waktu nak masak?', 'Stop! Jangan keluar rumah semata-mata nak beli gula.', 'Ni cara paling senang beli barang dapur.'],
      m: ['Nak ke kedai kena bersiap, panas, jalan sesak.', 'Lupa beli satu barang, kena patah balik lagi.', 'Anak kecil di rumah, susah nak keluar.'],
      p: ['{N} kini dalam MYRIDERKU — senaraikan barang, rider tempatan belikan & hantar.', 'Pesan barang {N} melalui MYRIDERKU, terus sampai ke rumah.'] },
    fesyen: { l: '👕 Fesyen', v: 'stylish modest Malaysian fashion, outfit try-on, mirror shot',
      h: ['Outfit raya / kenduri belum ada lagi?', 'Ni pilihan baju yang ramai tanya!', 'Nak nampak kemas tapi bajet terhad?'],
      m: ['Pusing mall penat, saiz pula tak ada.', 'Beli online jauh, lama sampai.'],
      p: ['{N} ada dalam MYRIDERKU — kedai tempatan, sampai lebih cepat.', 'Pilih di {N} melalui MYRIDERKU, rider tempatan hantar terus.'] },
    kecantikan: { l: '💄 Kecantikan', v: 'clean skincare and beauty products on a vanity, soft light',
      h: ['Rutin penjagaan diri korang macam mana?', 'Barang penjagaan diri habis, nak keluar malas?'],
      m: ['Kedai jauh, kena cari parking, beratur.', 'Nak cepat tapi tak sempat singgah.'],
      p: ['{N} kini dalam MYRIDERKU — pesan dan rider tempatan hantar terus.', 'Dapatkan dari {N} melalui MYRIDERKU, senang dan cepat.'] },
    servis: { l: '🔧 Servis', v: 'friendly local service worker, tools, helpful neighbourhood vibe',
      h: ['Ada barang nak dihantar segera?', 'Dokumen tertinggal, hari ni juga kena sampai?'],
      m: ['Nak hantar sendiri, kerja tak boleh tinggal.', 'Cari orang boleh dipercayai, susah.'],
      p: ['Guna MYRIDERKU — rider tempatan ambil & hantar, boleh jejak sepanjang jalan.', '{N} melalui MYRIDERKU: tempah, jejak, siap.'] },
    rider: { l: '🛵 Jadi Rider', v: 'Malaysian delivery rider on motorcycle, helmet, sunny local town street',
      h: ['Nak duit tambahan ikut masa sendiri?', 'Ada motor? Ni peluang jana pendapatan!', 'Kerja part-time yang ramai tak tahu.'],
      m: ['Kos hidup naik, gaji tak cukup.', 'Nak kerja tapi masa tak tetap.'],
      p: ['Jadi Rider MYRIDERKU — online bila senang, terima pesanan kawasan sendiri, pendapatan terus ke wallet.', 'Daftar Rider MYRIDERKU, hantar pesanan jiran tetangga, kerja ikut masa sendiri.'] },
    app: { l: '📱 Promosi App', v: 'happy Malaysian family at home receiving a delivery at the door',
      h: ['Semua benda boleh sampai depan rumah?', 'App ni memang menyenangkan hidup!'],
      m: ['Keluar beli barang makan masa, tenaga & minyak.'],
      p: ['MYRIDERKU — makanan, barang & penghantaran tempatan dalam satu app. Rider dari kawasan sendiri.', 'Pesan apa saja di MYRIDERKU, sokong peniaga & rider tempatan.'] }
  };
  var CTA = ['Muat turun MYRIDERKU sekarang — pautan di bio!', 'Imbas kod QR / tekan pautan, terus pesan!', 'Cuba hari ni, sokong peniaga tempatan!', 'Jangan tunggu, pesan sekarang di MYRIDERKU!'];
  var RCTA = ['Daftar jadi Rider MYRIDERKU — pautan di bio!', 'Tekan pautan, daftar Rider hari ni!'];
  var GAYA = { ugc: ['UGC', 'authentic UGC smartphone selfie style, handheld, natural lighting, real home/street setting'], iklan: ['Iklan', 'polished commercial ad style, cinematic lighting, smooth camera moves, shallow depth of field'], pov: ['POV', 'first-person POV smartphone shots, hands visible, immersive'] };
  var WATAK = { tiada: ['Tiada', null], lelaki: ['Lelaki', 'a friendly Malaysian man in his 20s-30s, casual modest outfit'], perempuan: ['Perempuan', 'a friendly Malaysian woman in her 20s-30s, wearing a modest outfit and hijab'] };
  var LOG = { std: ['Standard', 'standard Malaysian Malay'], utara: ['Utara', 'Northern Malaysian (Kedah/Penang) Malay dialect'], kel: ['Kelantan', 'Kelantanese Malay dialect'], ns: ['N. Sembilan', 'Negeri Sembilan Malay dialect'] };
  var CSS = '.sk-ov{position:fixed;inset:0;z-index:2147480100;background:rgba(15,27,61,.55);display:flex;align-items:flex-end;justify-content:center}'
    + '.sk-s{background:#fff;color:#0F1B3D;width:100%;max-width:520px;max-height:92vh;overflow-y:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
    + '.sk-h{display:flex;align-items:center;justify-content:space-between}.sk-h b{font-size:19px}.sk-x{border:0;background:#F1F3F7;width:38px;height:38px;border-radius:12px;font-size:18px;color:#0F1B3D}'
    + '.sk-p{margin:4px 0 10px;color:#55607A;font-size:13.5px}.sk-l{display:block;font-weight:800;font-size:13px;margin:12px 0 6px}'
    + '.sk-ch{display:flex;gap:6px;flex-wrap:wrap}.sk-ch button{border:1.5px solid #D9DEE8;background:#fff;color:#0F1B3D;border-radius:999px;padding:7px 12px;font-weight:700;font-size:13.5px}.sk-ch button.on{background:#0F1B3D;border-color:#0F1B3D;color:#fff}'
    + '.sk-in{width:100%;box-sizing:border-box;border:1.5px solid #D9DEE8;border-radius:12px;padding:10px 12px;font:inherit;color:#0F1B3D;background:#fff}'
    + '.sk-go{width:100%;margin-top:14px;border:0;border-radius:14px;padding:15px;font:800 16px system-ui;color:#fff;background:linear-gradient(135deg,#E8333F,#B3122A)}'
    + '.sk-c{margin-top:12px;border:1.5px solid #E3E7EF;border-radius:14px;padding:12px}.sk-c h4{margin:0 0 6px;font-size:14px}.sk-t{white-space:pre-wrap;font-size:13.5px;line-height:1.5;color:#1d2945;max-height:240px;overflow:auto}'
    + '.sk-a{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.sk-a button,.sk-a a{border:1.5px solid #0F1B3D;background:#fff;color:#0F1B3D;border-radius:12px;padding:11px;font-weight:800;font-size:13.5px;text-align:center;text-decoration:none}.sk-a .pri{background:#0F1B3D;color:#fff}'
    + '.sk-n{font-size:12px;color:#7A849A;margin-top:10px}.sk-m{font-size:13px;color:#178a4c;min-height:18px;margin-top:6px}';
  /* pilih tanpa ulang item yang sama berturut-turut (ingatan ringan dalam localStorage) */
  var pick = function (arr, key) { var last = -1; try { last = +localStorage.getItem('mrk_sk_' + key); } catch (e) {} var i = Math.floor(Math.random() * arr.length); if (arr.length > 1 && i === last) i = (i + 1) % arr.length; try { localStorage.setItem('mrk_sk_' + key, String(i)); } catch (e) {} return arr[i]; };

  function build(o) {
    var k = K[o.kat] || K.app, nm = (o.nama || '').trim() || (o.kat === 'rider' ? 'Rider MYRIDERKU' : o.kat === 'app' ? 'MYRIDERKU' : 'kedai kami'), f = function (t) { t = t.replace(/\{N\}/g, nm); return t.charAt(0).toUpperCase() + t.slice(1); };
    var s = { hook: f(pick(k.h, o.kat + 'h')), masalah: f(pick(k.m, o.kat + 'm')), sol: f(pick(k.p, o.kat + 'p')), cta: pick(o.kat === 'rider' ? RCTA : CTA, o.kat === 'rider' ? 'rc' : 'c') };
    var dur = o.dur || 12, sc = dur <= 8 ? [2, 2, 2, 2] : [3, 3, 3, 3], t = 0, tm = sc.map(function (x) { var a = t; t += x; return a + '-' + t + 's'; });
    var w = WATAK[o.watak] || WATAK.tiada, gy = GAYA[o.gaya] || GAYA.ugc, lg = LOG[o.log] || LOG.std, who = w[1] ? w[1] : 'no on-screen person (voice-over narrator only)';
    var prompt = 'Create a vertical 9:16 video, about ' + t + ' seconds, ' + gy[1] + ', set in Malaysia.\n'
      + 'Subject: ' + nm + ' — ' + k.v + '.\n'
      + 'Character: ' + who + '. Keep the same character and look in every scene.\n'
      + 'Spoken language: ' + lg[1] + ', warm and natural tone, lip-sync if a person speaks.\n\n'
      + 'Scene 1 (' + tm[0] + ') HOOK — grab attention instantly, close-up, expressive reaction. Line: "' + s.hook + '"\n'
      + 'Scene 2 (' + tm[1] + ') PROBLEM — show the everyday frustration realistically. Line: "' + s.masalah + '"\n'
      + 'Scene 3 (' + tm[2] + ') SOLUTION — show ' + (o.kat === 'rider' ? 'riding a motorcycle and delivering an order with a smile' : 'the product/service clearly, then a local delivery rider arriving at the door') + '. Line: "' + s.sol + '"\n'
      + 'Scene 4 (' + tm[3] + ') CALL TO ACTION — person smiles at camera holding a smartphone. Line: "' + s.cta + '"\n\n'
      + 'Rules: no prices, no discount claims, no other brands or logos, no on-screen text or subtitles, no medical or income guarantees, family-friendly, modest clothing.'
      + (o.gambar ? '\nUse my uploaded product photo as the exact reference for the product\'s look.' : '');
    var skrip = '🎣 HOOK: ' + s.hook + '\n😩 MASALAH: ' + s.masalah + '\n✅ PENYELESAIAN: ' + s.sol + '\n👉 CTA: ' + s.cta;
    var tag = { makanan: '#MakanSedap #FoodMalaysia', runcit: '#BarangDapur #KedaiRuncit', fesyen: '#FesyenMuslimah #OOTDMalaysia', kecantikan: '#Skincare #CantikSelalu', servis: '#HantarBarang #Servis', rider: '#KerjaPartTime #RiderMalaysia', app: '#AppMalaysia #SokongLokal' }[o.kat] || '';
    var kap = s.hook + '\n\n' + s.sol + '\n\n' + s.cta + (o.url ? '\n👉 ' + o.url : '') + '\n\n#MYRIDERKU #PenghantaranTempatan ' + tag;
    return { s: s, prompt: prompt, skrip: skrip, kap: kap };
  }

  function open(o0) {
    o0 = o0 || {}; var role = o0.role || 'customer';
    if (!d.getElementById('skCss')) { var st0 = d.createElement('style'); st0.id = 'skCss'; st0.textContent = CSS; d.head.appendChild(st0); }
    var st = { kat: o0.kat || (role === 'rider' ? 'rider' : role === 'vendor' ? 'makanan' : 'app'), gaya: 'ugc', watak: 'perempuan', log: 'std', dur: 12, gambar: role === 'vendor', url: o0.url || null }, res = null;
    var chips = function (id, obj, cur) { return '<div class="sk-ch" id="' + id + '">' + Object.keys(obj).map(function (k) { return '<button type="button" data-v="' + k + '"' + (k === cur ? ' class="on"' : '') + '>' + esc(obj[k].l || obj[k][0]) + '</button>'; }).join('') + '</div>'; };
    var ov = d.createElement('div'); ov.className = 'sk-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="sk-s"><div class="sk-h"><b>🎬 Skrip Video AI</b><button type="button" class="sk-x" aria-label="Tutup">✕</button></div>'
      + '<p class="sk-p">Percuma & automatik: Hook → Masalah → Penyelesaian → CTA. Tekan satu butang, dapat prompt video, skrip dan kapsyen.</p>'
      + '<label class="sk-l" for="skN">Nama produk / kedai (pilihan)</label><input class="sk-in" id="skN" maxlength="50" placeholder="Contoh: Nasi Lemak Mak Long">'
      + '<label class="sk-l">Kategori</label>' + chips('skK', K, st.kat)
      + '<label class="sk-l">Gaya video</label>' + chips('skG', GAYA, st.gaya)
      + '<label class="sk-l">Watak</label>' + chips('skW', WATAK, st.watak)
      + '<label class="sk-l">Loghat</label>' + chips('skL', LOG, st.log)
      + '<button type="button" class="sk-go" id="skGo">✨ Jana Skrip Automatik</button><div class="sk-m" id="skM" aria-live="polite"></div><div id="skOut"></div>'
      + '<p class="sk-n">Prompt boleh ditampal ke Google Flow, Gemini atau Meta AI menggunakan akaun anda sendiri (ikut kuota & polisi platform itu). Video AI boleh tersilap — semak sebelum dikongsi.</p></div>';
    d.body.appendChild(ov); d.documentElement.style.overflow = 'hidden';
    var $ = function (id) { return ov.querySelector('#' + id); };
    $('skN').value = o0.nama || '';
    [['skK', 'kat'], ['skG', 'gaya'], ['skW', 'watak'], ['skL', 'log']].forEach(function (p) { $(p[0]).onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; [].forEach.call(this.children, function (c) { c.classList.toggle('on', c === b); }); st[p[1]] = b.getAttribute('data-v'); }; });
    var close = function () { ov.remove(); d.documentElement.style.overflow = ''; };
    ov.querySelector('.sk-x').onclick = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var copy = function (t, m) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $('skM').textContent = '✔ ' + m + ' disalin'; }).catch(function () { var ta = d.createElement('textarea'); ta.value = t; d.body.appendChild(ta); ta.select(); try { d.execCommand('copy'); $('skM').textContent = '✔ ' + m + ' disalin'; } catch (e) {} ta.remove(); }); };
    var urlP = st.url ? Promise.resolve(st.url) : (g.MYRIDERKU_V81 && MYRIDERKU_V81.pembimbingDashboard ? MYRIDERKU_V81.pembimbingDashboard().then(function (r) { return r && r.data && r.data.url || null; }).catch(function () { return null; }) : Promise.resolve(null));
    var gen = function () {
      urlP.then(function (u) {
        res = build({ kat: st.kat, gaya: st.gaya, watak: st.watak, log: st.log, dur: st.dur, nama: $('skN').value, gambar: st.gambar, url: u });
        $('skOut').innerHTML = '<div class="sk-c"><h4>1️⃣ Skrip (Hook → Masalah → Penyelesaian → CTA)</h4><div class="sk-t">' + esc(res.skrip) + '</div>'
          + '<div class="sk-a"><button type="button" id="skR">🎲 Variasi lain</button>' + (g.MRKVidKilat ? '<button type="button" class="pri" id="skV">🎞️ Jadikan Video Kilat</button>' : '') + '</div></div>'
          + '<div class="sk-c"><h4>2️⃣ Prompt video AI realistik</h4><div class="sk-t">' + esc(res.prompt) + '</div>'
          + '<div class="sk-a"><button type="button" class="pri" id="skP">📋 Salin prompt</button><a href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener">↗ Buka Google Flow</a></div></div>'
          + '<div class="sk-c"><h4>3️⃣ Kapsyen + hashtag</h4><div class="sk-t">' + esc(res.kap) + '</div><div class="sk-a"><button type="button" id="skC">📋 Salin kapsyen</button>' + (navigator.share ? '<button type="button" id="skS">↗ Kongsi</button>' : '') + '</div></div>';
        $('skR').onclick = gen;
        $('skP').onclick = function () { copy(res.prompt, 'Prompt'); };
        $('skC').onclick = function () { copy(res.kap, 'Kapsyen'); };
        if ($('skS')) $('skS').onclick = function () { navigator.share({ text: res.kap }).catch(function () {}); };
        if ($('skV')) $('skV').onclick = function () { var r = res; close(); g.MRKVidKilat.open({ role: role, title: r.s.hook, sub: r.s.sol.replace(/\s*—.*$/, '').slice(0, 80), url: st.url, skrip: r.s, kat: st.kat, nama: $('skN').value }); };
        $('skM').textContent = '✅ Siap. Tekan 🎲 untuk versi lain.';
        try { $('skOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      });
    };
    $('skGo').onclick = gen;
  }
  g.MRKSkrip = { open: open, build: build };
})(window, document);
