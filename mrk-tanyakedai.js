/* 🔔 Tanya Kedai — Hook → Problem → Agitate → Relatable → Solution → CTA.
   Pelanggan: pop-up minit ke-5, 10, 15 selagi pesanan belum diterima (sekali setiap tahap). Vendor: suis persetujuan dihubungi. */
(function (W, d) {
  if (W.MRKTanya) return;
  var cur = null, timer = null;
  function pilih(k, a) { return W.MRKLembut ? W.MRKLembut.pick(k, a) : a[0]; }
  function api(x) { var V = W.MYRIDERKU_V81; return V && V.tanyaKedai ? V.tanyaKedai(x).then(function (r) { return r.data; }) : Promise.reject(new Error('Sambungan belum sedia.')); }
  function toast(t) { if (W.MRPro && W.MRPro.toast) W.MRPro.toast(t); else alert(t); }
  function css() { if (d.getElementById('tkCss')) return; var s = d.createElement('style'); s.id = 'tkCss';
    s.textContent = '.tk{background:#FFF4EC;border:1.5px solid #F3C3B5;border-radius:16px;padding:12px 14px;color:#3B0d14;text-align:left;margin:8px 0}.tk h3{margin:0 0 6px;font-size:16px}.tk p{margin:0 0 8px;font-size:14px}'
      + '.tk .b{display:flex;flex-direction:column;gap:8px}.tk .b>*{min-height:44px;border-radius:12px;border:1px solid #D0D5DD;background:#fff;color:#101828;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer}'
      + '.tk .b>.u{background:#C8102E;border-color:#C8102E;color:#fff}#tkPop{position:fixed;inset:0;z-index:10050;background:rgba(16,8,10,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px}#tkPop .tk{width:100%;max-width:440px;margin:0;max-height:88vh;overflow:auto}';
    d.head.appendChild(s); }
  function tahap(min) { return min >= 15 ? 15 : min >= 10 ? 10 : min >= 5 ? 5 : 0; }
  function isi(st, r) {
    var hook = pilih('tk-h' + st, st >= 15 ? ['Dah lama menunggu ya? Kami faham 🤍', '15 minit sudah, kedai masih senyap 🤍'] : ['Kedai belum jawab pesanan anda? 🤍', 'Masih menunggu kedai? Jom kita tanya 🤍', 'Pesanan belum disambut lagi? 🤍']);
    var cerita = pilih('tk-c', ['Mungkin app kedai tertutup atau mereka sedang sibuk melayan pelanggan. Menunggu tanpa berita memang merisaukan, lebih-lebih bila perut dah lapar. Ramai pernah alami, bukan salah anda.',
      'Kedai mungkin tak perasan notifikasi. Kalau dibiarkan, anda terus tertunggu tanpa kepastian. Perkara biasa berlaku, dan bukan salah anda.']);
    var bayar = cur.o.pay === 'online' || cur.o.payment;
    return '<h3>' + hook + '</h3><p>' + cerita + '</p><p>' + pilih('tk-s', ['Ingatkan mereka dengan lembut, atau bertanya terus.', 'MYRIDERKU boleh ketuk pintu kedai untuk anda. Pilih di bawah 👇']) + '</p><div class="b">'
      + (r.baki > 0 ? '<button type="button" class="u" data-tk="ingat">🔔 Ingatkan kedai</button>' : '')
      + (W.MRChat ? '<button type="button" data-tk="chat">💬 Chat kedai</button>' : '')
      + (r.tel ? '<a href="tel:+' + r.tel + '">📞 Telefon kedai</a><a target="_blank" rel="noopener" href="https://wa.me/' + r.tel + '?text=' + encodeURIComponent('Salam, saya pelanggan MYRIDERKU. Boleh bantu semak pesanan #' + (cur.o.ref || '') + '? Terima kasih 🤍') + '"' + (W.MRKWaApp ? W.MRKWaApp.atr('kedai', cur.o, { saya: cur.o.name }) : '') + '>🟢 WhatsApp kedai</a>' : '')
      + (st >= 15 ? '<button type="button" data-tk="batal">🚫 Batalkan &amp; pilih kedai lain</button>' : '') + '</div>'
      + (st >= 15 && bayar ? '<p style="margin-top:8px;font-size:12.5px">Jika sudah dibayar, pemulangan wang disemak oleh Pasukan MYRIDERKU. Hubungi Sokongan dalam app.</p>' : '');
  }
  function tutup() { var p = d.getElementById('tkPop'); if (p) p.remove(); }
  function klik(e) { var b = e.target.closest('[data-tk]'); if (!b || !cur) return; var a = b.dataset.tk;
    if (a === 'tutup') return tutup();
    if (a === 'chat') { tutup(); if (W.MRChat) W.MRChat.open(); return; }
    if (a === 'batal') { tutup(); var cx = d.getElementById('cx'); if (cx) cx.click(); return; }
    b.disabled = true;
    api({ op: 'ingat', vendorUid: cur.v, orderId: cur.id }).then(function (r) {
      toast(r.dihantar ? pilih('tk-ok', ['Dah dihantar 🤍 Kedai dimaklumkan yang anda sedang menunggu. Sementara itu boleh Chat mereka.', 'Ingatan lembut sudah sampai ke kedai 🤍 Nak cepat? Tekan Chat.'])
        : r.sebab === 'tiada-notis' ? pilih('tk-tn', ['Kedai belum hidupkan notifikasi, jadi ingatan tak sampai. Bukan salah anda 🤍 Tekan Chat untuk bertanya terus.', 'Telefon kedai belum terima notifikasi 🤍 Jom tanya terus melalui Chat.'])
        : r.sebab === 'had' ? pilih('tk-had', ['Ingatan dah 3 kali dihantar. Anda sudah sabar sangat 🤍 Tekan Chat, atau batalkan jika perlu.', 'Dah 3 kali kita ketuk pintu kedai 🤍 Cuba Chat atau telefon mereka.'])
        : pilih('tk-tg', ['Ingatan baru dihantar tadi 🤍 Beri kedai sekejap, kemudian cuba lagi.', 'Sabar sekejap ya 🤍 Ingatan tadi masih hangat, cuba lagi sebentar nanti.']));
      tutup(); semak();
    }).catch(function (er) { b.disabled = false; toast(er.message || 'Tak dapat dihantar. Cuba lagi ya 🤍'); });
  }
  function lukis(st, r) {
    var el = cur.el; if (el && el.isConnected) { el.innerHTML = '<div class="tk">' + isi(st, r) + '</div>'; el.onclick = klik; }
    var k = 'mrk_tk_' + cur.id, lepas = 0; try { lepas = +sessionStorage.getItem(k) || 0; } catch (e) {}
    if (st <= lepas || d.getElementById('tkPop')) return;
    try { sessionStorage.setItem(k, String(st)); } catch (e) {}
    var p = d.createElement('div'); p.id = 'tkPop'; p.setAttribute('role', 'dialog');
    p.innerHTML = '<div class="tk">' + isi(st, r) + '<div class="b" style="margin-top:8px"><button type="button" data-tk="tutup">Tunggu dulu</button></div></div>';
    p.onclick = klik; d.body.appendChild(p);
  }
  function semak() {
    clearTimeout(timer); if (!cur) return; var c = cur;
    if (!d.getElementById('cx')) { tutup(); cur = null; return; }   // pelanggan sudah keluar halaman pesanan / status berubah
    var min = (Date.now() - Number(c.o.createdAt || Date.now())) / 60000, st = tahap(min);
    var lagi = min < 5 ? (5 - min) * 60000 : 60000;
    timer = setTimeout(semak, Math.max(5000, Math.min(lagi, 60000)));
    if (!st) return;
    api({ op: 'status', vendorUid: c.v, orderId: c.id }).then(function (r) {
      if (cur !== c) return; if (!r.on || !r.menunggu) { clearTimeout(timer); if (c.el) c.el.innerHTML = ''; tutup(); return; }
      lukis(st, r);
    }).catch(function () {});
  }
  function order(el, id, v, o) {
    if (!el || !o || o.status !== 'baru' || o.payHold || o.sched) { cur = null; clearTimeout(timer); tutup(); return; }
    css(); cur = { el: el, id: id, v: v, o: o }; semak();
  }
  /* Vendor: kad hidupkan notifikasi + makluman nombor kedai boleh dihubungi */
  function vendor(n) {
    var c = d.getElementById('jdCard'), a = null; try { a = W.firebase.app('vendor').auth().currentUser; } catch (e) {}
    if (!c || !a || !(W.MYRIDERKU_V81 && W.MYRIDERKU_V81.tanyaKedai)) { if (n < 40) setTimeout(function () { vendor(n + 1); }, 1500); return; }
    api({ op: 'vendor' }).then(function (r) {
      if (!r.on || d.getElementById('tkVd')) return; css();
      var k = d.createElement('div'); k.id = 'tkVd'; k.className = 'tk';
      c.parentNode.insertBefore(k, c.nextSibling); kadVendor(k);
    }).catch(function () {});
  }
  function kadVendor(k) {
    var izin = 'Notification' in W ? W.Notification.permission : 'tiada', hidup = izin === 'granted';
    var nota = '<p style="font-size:13px">📞 Pelanggan yang menunggu lebih 5 minit boleh telefon atau WhatsApp nombor berdaftar kedai anda.</p>';
    k.innerHTML = '<details' + (hidup ? '' : ' open') + '><summary style="font-weight:700">' + (hidup ? '🔔 Notifikasi pesanan hidup ✅' : pilih('tk-vh', ['🔔 Pernah terlepas pesanan sebab telefon senyap?', '🔔 Jangan biar pelanggan tertunggu anda 🤍'])) + '</summary>'
      + (hidup ? '<p style="margin-top:8px;font-size:14px">Bagus! Pesanan baharu dan ingatan pelanggan boleh sampai ke telefon ini.</p>'
        : '<p style="margin-top:8px">Bila sibuk di dapur, pesanan mudah terlepas. Pelanggan lapar menunggu lalu batal, dan rezeki anda, rider serta semua pihak terlepas. Perkara biasa bagi peniaga, bukan salah anda. Hidupkan notifikasi sekali sahaja.</p>'
          + (izin === 'default' ? '<div class="b"><button type="button" class="u" id="tkNt">🔔 Hidupkan notifikasi</button></div>'
            : '<p><b>' + (izin === 'denied' ? 'Notifikasi disekat. Buka tetapan pelayar → Tetapan tapak → Pemberitahuan → Benarkan.' : 'Buka app ini dalam Chrome supaya notifikasi boleh dihidupkan.') + '</b></p>'))
      + nota + '</details>';
    var b = k.querySelector('#tkNt');
    if (b) b.onclick = function () { b.disabled = true; W.Notification.requestPermission().then(function (p) { if (p === 'granted' && W.RKB && W.RKB.pushRetry) W.RKB.pushRetry(); kadVendor(k); }).catch(function () { b.disabled = false; }); };
  }
  W.MRKTanya = { order: order };
  if (/vendor/.test(location.pathname)) vendor(0);
})(window, document);
