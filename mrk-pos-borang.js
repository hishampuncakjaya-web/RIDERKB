/* 📮 Pos ke negeri lain: satu borang "dari mana → ke mana" untuk semua pengguna.
   Hasil: butiran siap disalin untuk tempah label kurier + slip alamat (imej). Selepas label siap, Rider ambil parcel dan serah di kaunter pos.
   MYRIDERKU belum menempah atau mengutip caj kurier di sini. Alamat penerima kekal dalam tab ini sahaja (sessionStorage); tidak dihantar ke pelayan.
   Hanya bandar, negeri dan berat ditambah pada nota Rider. Tambang Rider dan aliran bayaran tidak berubah. */
(function () {
  'use strict';
  var d = document, $ = function (i) { return d.getElementById(i); }, card = $('rCard'); if (!card || $('pbB') || $('pbL')) return;
  var st = d.createElement('style');
  st.textContent = '#pbL{display:flex;align-items:center;gap:12px;min-height:56px;margin:10px 0;padding:10px 14px;border-radius:16px;background:#fff;border:1.5px solid #CFE3D8;color:#101828;text-decoration:none;box-sizing:border-box}#pbL i{font-style:normal;font-size:24px}#pbL span{flex:1;min-width:0}#pbL b{display:block;font-size:15.5px;color:#0B3D2A}#pbL small{display:block;font-size:13px;line-height:1.4;color:#475467}'
    + '#pbB{margin:12px 0;padding:14px;border-radius:20px;background:#fff;box-shadow:0 6px 18px rgba(13,27,46,.07);color:#101828}#pbB h3{margin:0 0 10px;font-size:16px;line-height:1.3;color:#101828}#pbB .s{display:grid;grid-template-columns:1fr 1fr;gap:8px}#pbB button{min-height:48px;border-radius:14px;border:1.5px solid #CFE3D8;background:#fff;color:#0B3D2A;font:700 15px Inter,system-ui,sans-serif;padding:6px 8px;cursor:pointer}#pbB button[aria-pressed=true],#pbB .go{background:#0B6B45;border-color:#0B6B45;color:#fff}'
    + '#pbB [hidden]{display:none!important}#pbB p{margin:10px 0 4px;font-size:13.5px;line-height:1.5;color:#475467}#pbB h4{margin:16px 0 0;font-size:14.5px;color:#0B6B45}#pbB label{display:block;margin:10px 0 4px;font-size:14px;font-weight:700;color:#101828}#pbB input,#pbB select,#pbB textarea{width:100%;box-sizing:border-box;min-height:50px;font-size:16px}#pbB textarea{min-height:76px}#pbB .d{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}#pbB .d.t{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#pbB .sah{display:flex;gap:10px;align-items:flex-start;font-weight:600;line-height:1.45;margin-top:14px}#pbB .sah input{width:22px;min-height:22px;height:22px;flex:none;margin:0}#pbB .bad{border-color:#B42318!important}#pbB .e{color:#B42318;font-size:13.5px;font-weight:600;margin-top:8px}#pbB .e:empty{display:none}#pbB .full{width:100%;margin-top:10px}';
  d.head.appendChild(st);
  if (!/[?&]pos=1(&|$)/.test(location.search)) {
    var a = d.createElement('a'); a.id = 'pbL'; a.href = 'customer.html?pos=1&minta=1';
    a.innerHTML = '<i>📮</i><span><b>Pos ke negeri lain</b><small>Isi dari mana, ke mana. Rider ambil dan serah di kaunter pos.</small></span><span style="flex:none" aria-hidden="true">›</span>';
    (($('tmA') || card)).insertAdjacentElement($('tmA') ? 'afterend' : 'beforebegin', a); return;
  }
  var NG = ['Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya'];
  var KEY = 'mrk_pos_borang', D = {}, M = ['psN', 'psT', 'psA', 'psP', 'psC', 'psS', 'pbN', 'pbT', 'pbA', 'pbP', 'pbC', 'pbS', 'pbJ', 'pbI', 'pbQ', 'pbW', 'pbV', 'pbX1', 'pbX2', 'pbX3', 'pbO1']; try { D = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  var kotak = function (i, t, h) { return '<div><label for="' + i + '">' + t + '</label>' + h + '</div>'; };
  var orang = function (k, n) {
    return kotak(k + 'N', 'Nama ' + n, '<input id="' + k + 'N" maxlength="60" autocomplete="off" placeholder="Contoh: SITI">') + kotak(k + 'T', 'No. telefon ' + n, '<input id="' + k + 'T" type="tel" inputmode="tel" maxlength="16" autocomplete="off" placeholder="Contoh: 012 345 6789">')
      + kotak(k + 'A', 'Alamat ' + n, '<textarea id="' + k + 'A" maxlength="200" autocomplete="off" placeholder="No. rumah, jalan, taman"></textarea>')
      + '<div class="d">' + kotak(k + 'P', 'Poskod', '<input id="' + k + 'P" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 angka">') + kotak(k + 'C', 'Bandar', '<input id="' + k + 'C" maxlength="50" autocomplete="off">') + '</div>'
      + kotak(k + 'S', 'Negeri', '<select id="' + k + 'S"><option value="">Pilih negeri</option>' + NG.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select>');
  };
  var b = d.createElement('div'); b.id = 'pbB';
  b.innerHTML = '<h3 id="pbH">📮 Parcel sudah ada label pos?</h3><div class="s" role="group" aria-labelledby="pbH"><button type="button" data-l="ada">Sudah ada</button><button type="button" data-l="belum">Belum, bantu saya</button></div>'
    + '<div id="pbF" hidden><p>Alamat tertinggal satu nombor, parcel boleh lama di jalan. Ramai pernah lalui. Isi sekali di sini, kemudian salin untuk tempah label dengan kurier pilihan anda 🤍</p>'
    + '<h4>1 · PENGIRIM</h4>' + orang('ps', 'pengirim') + '<h4>2 · PENERIMA</h4>' + orang('pb', 'penerima')
    + '<h4>3 · BUNGKUSAN</h4><div class="d">' + kotak('pbJ', 'Jenis', '<select id="pbJ"><option>Parcel</option><option>Dokumen</option></select>') + kotak('pbQ', 'Bilangan', '<input id="pbQ" inputmode="numeric" maxlength="2" autocomplete="off" value="1">') + '</div>'
    + kotak('pbI', 'Isi barang', '<input id="pbI" maxlength="60" autocomplete="off" placeholder="Contoh: baju 2 helai">')
    + '<div class="d">' + kotak('pbW', 'Berat (kg)', '<input id="pbW" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="1">') + kotak('pbV', 'Nilai barang (RM)', '<input id="pbV" inputmode="decimal" maxlength="7" autocomplete="off" placeholder="50">') + '</div>'
    + '<label for="pbX1">Ukuran kotak (cm) <span style="font-weight:400;color:#475467">· jika ada</span></label><div class="d t"><input id="pbX1" inputmode="decimal" maxlength="3" autocomplete="off" placeholder="Panjang" aria-label="Panjang cm"><input id="pbX2" inputmode="decimal" maxlength="3" autocomplete="off" placeholder="Lebar" aria-label="Lebar cm"><input id="pbX3" inputmode="decimal" maxlength="3" autocomplete="off" placeholder="Tinggi" aria-label="Tinggi cm"></div><p>Kotak besar tetapi ringan mungkin dicaj ikut saiz oleh kurier.</p>'
    + kotak('pbO1', 'Catatan penghantaran <span style="font-weight:400;color:#475467">· jika ada</span>', '<input id="pbO1" maxlength="80" autocomplete="off" placeholder="Contoh: mudah pecah">')
    + '<label class="sah"><input type="checkbox" id="pbZ"><span>Saya sahkan maklumat ini betul dan barang bukan barang larangan.</span></label>'
    + '<div class="e" id="pbE" role="alert"></div><button type="button" class="go full" data-k="salin">📋 Salin butiran untuk label</button><button type="button" class="full" data-k="slip">🏷️ Simpan slip alamat</button>'
    + '<p>Slip alamat bukan label pos. Tempah dan bayar label kepada kurier, lekatkan pada parcel, kemudian tekan butang di bawah.</p><button type="button" class="go full" data-l="ada">✅ Label sudah dilekatkan</button><p>🔒 Butiran ini kekal di telefon anda dan hilang apabila tab ditutup.</p></div>'
    + '<p id="pbO" hidden>Bagus 🤍 Pilih lokasi ambil dan kaunter pos, kemudian tekan Seterusnya.</p><div class="e" id="pbX" role="alert"></div>';
  card.insertAdjacentElement('beforebegin', b);
  var v = function (i) { return String($(i).value || '').replace(/\s+/g, ' ').trim(); }, tel = function (x) { x = String(x || '').replace(/\D/g, ''); return x.indexOf('60') === 0 ? '0' + x.slice(2) : x; };
  var toast = function (t) { if (window.MRPro && MRPro.toast) MRPro.toast(t); else $('pbX').textContent = t; };
  function simpan() { M.forEach(function (i) { D[i] = $(i).value; }); try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
  /* Pengirim diisi siap daripada nama, telefon dan lokasi ambil; boleh diubah */
  function isiSiap() {
    var a = v('pick'), m = a.match(/^(.*?)[,\s]*\b(\d{5})\b\s*([^,]*)/), P = $('psP'), S1 = $('psS');   // "jalan, 15000 Kota Bharu, Kelantan" → alamat · poskod · bandar
    [['psN', v('name').toUpperCase()], ['psT', v('phone')], ['psA', m && m[1].length > 5 ? m[1] : a], ['psP', m ? m[2] : ''], ['psC', m ? m[3].trim() : '']].forEach(function (x) { var e = $(x[0]); if (!e.dataset.ubah && x[1] && d.activeElement !== e) e.value = x[1].slice(0, +e.maxLength || 200); });
    if (!S1.value) { var A = a.toLowerCase(); NG.some(function (n) { if (A.indexOf(n.replace('W.P. ', '').toLowerCase()) < 0) return false; S1.value = n; return true; }); }
  }
  function lukis() {
    [].forEach.call(b.querySelectorAll('.s [data-l]'), function (x) { x.setAttribute('aria-pressed', String(x.dataset.l === D.l)); });
    $('pbF').hidden = D.l !== 'belum'; $('pbO').hidden = D.l !== 'ada'; $('pbX').textContent = '';
    if (D.l === 'belum') isiSiap();
  }
  function semakBorang() {
    var no = function (i) { return +v(i).replace(',', '.'); }, u = [v('pbX1'), v('pbX2'), v('pbX3')].filter(Boolean).length, s = [];
    [['ps', 'pengirim'], ['pb', 'penerima']].forEach(function (x) {
      var k = x[0], n = x[1];
      s.push([k + 'N', v(k + 'N').length > 1, 'Isi nama ' + n + '.'], [k + 'T', /^(01\d{8,9}|0[3-9]\d{7,8})$/.test(tel(v(k + 'T'))), 'Semak semula nombor telefon ' + n + '.'], [k + 'A', v(k + 'A').length > 5, 'Isi alamat penuh ' + n + '.'], [k + 'P', /^\d{5}$/.test(v(k + 'P')), 'Poskod ' + n + ' perlu 5 angka.'], [k + 'C', v(k + 'C').length > 1, 'Isi bandar ' + n + '.'], [k + 'S', !!v(k + 'S'), 'Pilih negeri ' + n + '.']);
    });
    s.push(['pbQ', /^[1-9]\d?$/.test(v('pbQ')), 'Isi bilangan bungkusan.'], ['pbI', v('pbI').length > 1, 'Tulis isi barang.'], ['pbW', no('pbW') > 0 && no('pbW') <= 70, 'Isi berat dalam kg, contoh 1.5.'], ['pbV', v('pbV') !== '' && no('pbV') >= 0, 'Isi nilai barang. Tulis 0 untuk dokumen.'],
      ['pbX1', !u || (u === 3 && no('pbX1') > 0 && no('pbX2') > 0 && no('pbX3') > 0), 'Isi ketiga-tiga ukuran, atau kosongkan semuanya.'], ['pbZ', $('pbZ').checked, 'Tandakan pengesahan di bawah dahulu.']);
    M.forEach(function (i) { $(i).classList.remove('bad'); }); $('pbE').textContent = '';
    for (var i = 0; i < s.length; i++) if (!s[i][1]) { var e = $(s[i][0]); e.classList.add('bad'); $('pbE').textContent = s[i][2]; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); try { e.focus({ preventScroll: true }); } catch (_) {} toast(s[i][2]); return false; }
    return true;
  }
  function blok() {
    var o = function (k) { return [v(k + 'N').toUpperCase(), tel(v(k + 'T')), v(k + 'A').toUpperCase(), v(k + 'P') + ' ' + v(k + 'C').toUpperCase(), v(k + 'S').toUpperCase()]; }, n = function (i) { return String(+v(i).replace(',', '.')); };
    var i = [['JENIS', v('pbJ').toUpperCase()], ['BILANGAN', v('pbQ')], ['ISI', v('pbI').toUpperCase()], ['BERAT', n('pbW') + ' KG'], ['NILAI', 'RM' + (+n('pbV')).toFixed(2)]];
    if (v('pbX1')) i.push(['UKURAN', n('pbX1') + ' x ' + n('pbX2') + ' x ' + n('pbX3') + ' CM']); if (v('pbO1')) i.push(['CATATAN', v('pbO1').toUpperCase()]);
    return { f: o('ps'), k: o('pb'), i: i.map(function (x) { return x[0] + ': ' + x[1]; }) };
  }
  function slip() {
    var x = blok(), c = d.createElement('canvas'), g = c.getContext('2d'), y = 90; c.width = 1000; c.height = 2000; g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 2000); g.fillStyle = '#101828';
    var tulis = function (t, sz, w) { g.font = (w || 600) + ' ' + sz + 'px Inter,Arial,sans-serif'; var L = ''; String(t).split(' ').forEach(function (p) { if (L && g.measureText(L + ' ' + p).width > 880) { g.fillText(L, 60, y); y += sz * 1.3; L = p; } else L = L ? L + ' ' + p : p; }); g.fillText(L, 60, y); y += sz * 1.35; };
    tulis('KEPADA', 34, 800); y += 10; x.k.forEach(function (t, i) { tulis(t, i < 2 ? 58 : 46, i < 2 ? 800 : 600); }); y += 20; g.fillRect(60, y - 20, 880, 4); y += 50; tulis('DARI', 30, 800); x.f.forEach(function (t) { tulis(t, 34); }); y += 10; g.fillRect(60, y - 20, 880, 4); y += 40; tulis('BUNGKUSAN', 30, 800); x.i.forEach(function (t) { tulis(t, 32); }); y += 14; tulis('Slip alamat sahaja, bukan label pos', 26, 500);
    var o = d.createElement('canvas'); o.width = 1000; o.height = Math.min(2000, Math.ceil(y + 10)); o.getContext('2d').drawImage(c, 0, 0);
    o.toBlob(function (bl) { var f = null; try { f = new File([bl], 'slip-alamat.png', { type: 'image/png' }); } catch (e) {} if (f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).catch(function () {}); var l = d.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'slip-alamat.png'; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5e3); toast('Slip alamat disimpan 🤍'); }, 'image/png');
  }
  b.addEventListener('input', function (e) { if (e.target.classList) e.target.classList.remove('bad'); if (/^ps/.test(e.target.id)) e.target.dataset.ubah = '1'; $('pbE').textContent = ''; simpan(); }); b.addEventListener('change', simpan);
  b.addEventListener('click', function (ev) {
    var l = ev.target.closest('[data-l]'), k = ev.target.closest('[data-k]');
    if (l) { D.l = l.dataset.l; var er = $('err'); if (er) er.textContent = ''; simpan(); lukis(); if (!l.closest('.s')) b.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    if (k && semakBorang()) { if (k.dataset.k === 'slip') return slip(); var x = blok(), t = 'DARI:\n' + x.f.join('\n') + '\n\nKEPADA:\n' + x.k.join('\n') + '\n\nBUNGKUSAN:\n' + x.i.join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Disalin. Tampal di laman kurier pilihan anda 🤍'); }, function () { prompt('Salin:', t); }); }
  });
  M.forEach(function (i) { if (D[i]) { $(i).value = D[i]; if (/^ps/.test(i)) $(i).dataset.ubah = '1'; } }); lukis(); ['name', 'phone', 'pick'].forEach(function (i) { var e = $(i); if (e) e.addEventListener('change', isiSiap); });
  setInterval(function () { if (!$('pbF').hidden) isiSiap(); }, 1500);
  window.MRKPenerima = {
    semak: function () { if (D.l === 'ada') return ''; var m = D.l === 'belum' ? 'Lekatkan label pos dahulu, kemudian tekan "Label sudah dilekatkan" 🤍' : 'Beritahu kami dahulu: parcel sudah ada label pos?'; $('pbX').textContent = m; b.scrollIntoView({ block: 'start', behavior: 'smooth' }); return m; },
    nota: function (n) { var c = v('pbC'), s = v('pbS'), w = v('pbW'); return (c && s ? '📮 Pos ke ' + c.toUpperCase() + ', ' + s.toUpperCase() + (w ? ' · ' + w.replace(',', '.') + ' kg' : '') + '\n' : '') + n; }
  };
})();
