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
      + (r.tel ? '<a href="tel:+' + r.tel + '">📞 Telefon kedai</a><a target="_blank" rel="noopener" href="https://wa.me/' + r.tel + '?text=' + encodeURIComponent('Salam, saya pelanggan MYRIDERKU. Boleh bantu semak pesanan #' + (cur.o.ref || '') + '? Terima kasih 🤍') + '">🟢 WhatsApp kedai</a>' : '')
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
        : r.sebab === 'tiada-notis' ? 'Kedai belum hidupkan notifikasi, jadi ingatan tak sampai. Bukan salah anda 🤍 Tekan Chat untuk bertanya terus.'
        : r.sebab === 'had' ? 'Ingatan dah 3 kali dihantar. Anda sudah sabar sangat 🤍 Tekan Chat, atau batalkan jika perlu.'
        : 'Ingatan baru dihantar tadi 🤍 Beri kedai sekejap, kemudian cuba lagi.');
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
  /* Vendor: kad persetujuan dihubungi */
  function vendor(n) {
    var c = d.getElementById('jdCard'), a = null; try { a = W.firebase.app('vendor').auth().currentUser; } catch (e) {}
    if (!c || !a || !(W.MYRIDERKU_V81 && W.MYRIDERKU_V81.tanyaKedai)) { if (n < 40) setTimeout(function () { vendor(n + 1); }, 1500); return; }
    api({ op: 'izin' }).then(function (r) {
      if (!r.on || d.getElementById('tkVd')) return; css();
      var k = d.createElement('div'); k.id = 'tkVd'; k.className = 'tk';
      k.innerHTML = '<details><summary style="font-weight:700">🔔 Pelanggan tertunggu jawapan anda?</summary><p style="margin-top:8px">Bila sibuk, pesanan boleh terlepas pandang, lalu pelanggan membatalkan dan rezeki terlepas. Perkara biasa bagi peniaga. Benarkan pelanggan yang menunggu lebih 5 minit menelefon atau WhatsApp nombor berdaftar kedai anda.</p><label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="tkIz"> Benarkan pelanggan hubungi saya</label><p style="margin-top:8px">Pastikan juga notifikasi telefon dihidupkan supaya ingatan pesanan sampai 🤍</p></details>';
      c.parentNode.insertBefore(k, c.nextSibling);
      var x = k.querySelector('#tkIz'); x.checked = !!r.izin;
      x.onchange = function () { x.disabled = true; api({ op: 'izin', set: x.checked }).then(function (s) { x.checked = !!s.izin; x.disabled = false; toast(s.izin ? 'Dibenarkan 🤍' : 'Dimatikan'); }).catch(function () { x.checked = !x.checked; x.disabled = false; toast('Tak dapat disimpan. Cuba lagi ya 🤍'); }); };
    }).catch(function () {});
  }
  W.MRKTanya = { order: order };
  if (/vendor/.test(location.pathname)) vendor(0);
})(window, document);
