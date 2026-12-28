/* MYRIDERKU — app Vendor: 📍 Titik Ambil (mohon, parcel masuk, terima, serah dengan kod) + pautan 🛠️ Servis Rumah.
   Dipaparkan hanya bila suis titikAmbil / servisRumah AKTIF. Semua semakan oleh pelayan (titik.js / servis.js). */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ST = { otw: '🛵 Dalam perjalanan', ada: '📦 Disimpan di kedai', diserah: '✅ Diserahkan' };
  var CSS = 'margin:10px 0;padding:12px 14px;border-radius:16px;background:#fff;border:1px solid #EFE4E0;color:#162033';
  function T(op, d) { return window.MYRIDERKU_V81.titik(op, d || {}).then(function (r) { return r.data; }); }
  function link(id, href, ic, b, sm) {
    var g = document.getElementById('proGrid'); if (!g || document.getElementById(id)) return;
    var a = document.createElement('a'); a.id = id; a.href = href; a.style.cssText = 'display:flex;align-items:center;gap:10px;text-decoration:none;' + CSS;
    a.innerHTML = '<span style="flex:none;width:38px;height:38px;border-radius:12px;background:#FFF1EC;display:flex;align-items:center;justify-content:center;font-size:19px">' + ic + '</span><span style="flex:1;min-width:0"><b style="display:block;font-size:15px;line-height:1.25">' + b + '</b><small style="display:block;margin-top:2px;font-size:12.5px;line-height:1.4;color:#667085">' + sm + '</small></span><span>›</span>'; g.after(a);
  }
  async function panel() {
    var box = document.getElementById('tkCard');
    if (!box) { box = document.createElement('div'); box.id = 'tkCard'; box.style.cssText = CSS; var g = document.getElementById('proGrid'); if (!g) return; (document.getElementById('svLink') || g).after(box); }
    var r; try { r = await T('saya'); } catch (e) { box.innerHTML = '<b>📍 Titik Ambil</b><div style="color:#B42318">' + esc(e.message) + '</div>'; return; }
    if (!r.status || r.status === 'tolak') {
      box.innerHTML = '<b>📍 Jadi Titik Ambil MYRIDERKU</b><div style="color:#8A7A78;font-size:13px;margin:4px 0">Simpan parcel pelanggan di kedai anda. Penerima datang mengambil dengan kod — lebih ramai pelanggan masuk ke kedai.</div>' + (r.sebab ? '<div style="color:#B42318;font-size:13px">Ditolak: ' + esc(r.sebab) + '</div>' : '')
        + '<label style="display:block;font-size:12.5px;margin-top:6px">Waktu buka</label><input id="tkJ" maxlength="60" placeholder="Cth: 9 pagi – 10 malam setiap hari" style="width:100%">'
        + '<label style="display:block;font-size:12.5px;margin-top:6px">Had parcel disimpan serentak</label><input id="tkM" type="number" min="5" max="200" value="30" style="width:100%">'
        + '<label style="display:flex;align-items:flex-start;gap:10px;font-size:13px;line-height:1.45;margin-top:10px"><input type="checkbox" id="tkS" style="flex:none;width:22px!important;height:22px!important;min-height:0!important;margin:0!important;padding:0!important;appearance:auto!important;-webkit-appearance:checkbox!important;accent-color:#D3122A">Saya akan simpan parcel dengan selamat dan serah hanya kepada penerima yang memberi kod betul.</label>'
        + '<div id="tkE" style="color:#B42318;font-size:13px"></div><button type="button" class="btn" id="tkGo" style="width:100%;margin-top:6px">Mohon jadi Titik Ambil</button>';
      return;
    }
    if (r.status !== 'lulus') { box.innerHTML = '<b>📍 Titik Ambil</b><div style="color:#8A7A78">' + (r.status === 'menunggu' ? '⏳ Permohonan sedang disemak oleh Pasukan Pengesahan.' : '⛔ Digantung: ' + esc(r.sebab || '')) + '</div>'; return; }
    var L = r.list;
    box.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><b style="flex:1">📍 Titik Ambil · ' + L.filter(function (x) { return x.st === 'ada'; }).length + ' parcel disimpan</b><label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" id="tkB" style="width:auto"' + (r.buka ? ' checked' : '') + '>Terima parcel</label></div>'
      + (L.length ? L.map(function (x) {
        return '<div data-tk="' + esc(x.id) + '" style="border-top:1px solid #F1E8E5;padding:8px 0"><b>' + esc(x.ref) + '</b> · ' + (ST[x.st] || x.st) + (x.lewat ? ' <b style="color:#B42318">· lebih 14 hari</b>' : '')
          + '<div style="font-size:13px;color:#5B4A48">' + esc(x.jenis) + ' · Penerima: <b>' + esc(x.penerima) + '</b> ' + esc(x.tel4) + (x.rider ? ' · Rider: ' + esc(x.rider) : '') + '</div>'
          + (x.st === 'otw' ? '<button type="button" class="btn" data-tka="terima" style="margin-top:6px"' + (['diambil', 'selesai'].indexOf(x.os) < 0 ? ' disabled title="Rider belum mengambil parcel"' : '') + '>📥 Terima daripada Rider</button>' : '')
          + (x.st === 'ada' ? '<div style="display:flex;gap:6px;margin-top:6px"><input inputmode="numeric" maxlength="6" placeholder="Kod 6 digit penerima" style="flex:1" class="tkK"><button type="button" class="btn" data-tka="serah">Serah</button></div>' : '')
          + '<div class="tkE" style="color:#B42318;font-size:12.5px"></div></div>';
      }).join('') : '<div style="color:#8A7A78;font-size:13px;margin-top:6px">Belum ada parcel. Pelanggan Hantar Barang boleh memilih kedai anda sebagai Titik Ambil.</div>');
  }
  document.addEventListener('click', async function (e) {
    if (e.target.id === 'tkGo') { e.target.disabled = true; try { await T('daftar', { jam: document.getElementById('tkJ').value, maks: +document.getElementById('tkM').value, setuju: document.getElementById('tkS').checked }); panel(); } catch (x) { e.target.disabled = false; document.getElementById('tkE').textContent = x.message; } return; }
    var b = e.target.closest('[data-tka]'); if (!b) return;
    var row = b.closest('[data-tk]'), id = row.dataset.tk, er = row.querySelector('.tkE'); b.disabled = true;
    try {
      if (b.dataset.tka === 'terima') { var r = await T('terima', { orderId: id }); er.style.color = '#146C2E'; er.textContent = 'Diterima. Kod ' + r.kod + ' dihantar kepada pengirim.'; setTimeout(panel, 1500); }
      else { await T('serah', { orderId: id, kod: row.querySelector('.tkK').value }); panel(); }
    } catch (x) { b.disabled = false; er.style.color = '#B42318'; er.textContent = x.message; }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'tkB') T('buka', { buka: e.target.checked }).catch(function (x) { alert(x.message); }); });
  (function start(n) {
    var V = window.MYRIDERKU_V81; if (!V || !V.featureFlags || !V.titik || !document.getElementById('proGrid')) { if (n < 40) setTimeout(function () { start(n + 1); }, 500); return; }
    V.featureFlags().then(function (r) {
      var f = (r && r.data && r.data.flags) || {};
      if (f.servisRumah) link('svLink', 'servis.html#penyedia', '🛠️', 'Servis Rumah', 'Tawarkan servis (tukang, aircond, cuci rumah…) kepada pelanggan berdekatan');
      if (f.titikAmbil) { try { ((window.RKB && RKB.auth) || firebase.auth()).onAuthStateChanged(function (u) { if (u) panel(); }); } catch (_) { panel(); } setInterval(function () { var a = document.activeElement; if (!document.hidden && !(a && a.closest && a.closest('#tkCard'))) panel(); }, 60000); }
    }).catch(function () {});
  })(0);
})();
