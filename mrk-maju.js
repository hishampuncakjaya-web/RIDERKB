/* 🎓 Akademi Vendor · 📊 Penanda Aras Kedai · 🛟 Rider Selamat Pulang. Backend: functions/vmaju.js. */
(function (g, d) {
  'use strict';
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); alert(t); };
  var msg = function (e) { return (e && e.message ? String(e.message) : 'Ralat').replace(/^.*?:\s*/, ''); };
  var data = function (r) { return (r && r.data) || {}; };
  var card = function (id, bg, bd) { var c = d.getElementById(id) || d.createElement('div'); c.id = id; c.className = 'mpc-card'; c.style.background = bg; c.style.borderColor = bd; return c; };

  /* ---------- 🎓 Akademi Vendor ---------- */
  var MRKAkademiV = {
    vendor: function (box) {
      if (!box || !V() || !V().akademiVendor) return;
      var c = card('akvC', 'linear-gradient(135deg,#F0FDF4,#ECFEFF)', '#BBF7D0');
      V().akademiVendor('status').then(function (r) {
        var x = data(r); if (!x.enabled) { c.remove(); return; }
        var n = x.modul.filter(function (m) { return m.siap; }).length, t = x.modul.length;
        c.innerHTML = '<div style="display:flex;align-items:center;gap:10px"><b style="font-size:16px;flex:1">🎓 Akademi Vendor</b>' + (x.lulus ? '<span style="background:#16A34A;color:#fff;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:800">✓ Kedai Terlatih</span>' : '<small style="font-weight:800">' + n + '/' + t + '</small>') + '</div>'
          + '<div style="height:8px;background:#DCFCE7;border-radius:99px;margin:8px 0;overflow:hidden"><div style="height:100%;width:' + Math.round(n / t * 100) + '%;background:linear-gradient(90deg,#16A34A,#0EA5E9)"></div></div>'
          + '<div style="font-size:13px;opacity:.8;margin-bottom:6px">' + (x.lulus ? 'Tahniah! Lencana "Kedai Terlatih" dipaparkan kepada pelanggan.' : 'Lengkapkan semua modul (2–3 minit setiap satu) untuk dapat lencana "Kedai Terlatih".') + '</div>'
          + x.modul.map(function (m) { return '<button type="button" data-akm="' + esc(m.id) + '" style="display:flex;width:100%;align-items:center;gap:8px;text-align:left;border:1px solid #D1FAE5;background:#fff;border-radius:12px;padding:10px;margin-top:6px"><span style="flex:1">' + esc(m.t) + '</span><span>' + (m.siap ? '✅' : '›') + '</span></button>'; }).join('');
        c.onclick = function (e) { var b = e.target.closest('[data-akm]'); if (b) MRKAkademiV.modul(x.modul.filter(function (m) { return m.id === b.dataset.akm; })[0], function () { MRKAkademiV.vendor(box); }); };
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    },
    modul: function (m, done) {
      if (!m) return;
      var w = d.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(15,27,61,.45);display:flex;align-items:flex-end';
      w.innerHTML = '<div style="background:#fff;width:100%;max-height:90vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px"><div style="display:flex;align-items:center"><b style="flex:1;font-size:18px">' + esc(m.t) + '</b><button type="button" data-x aria-label="Tutup" style="border:0;background:#F1F5F9;border-radius:50%;width:36px;height:36px;font-size:18px">✕</button></div>'
        + '<ul style="padding-left:18px;line-height:1.55">' + m.b.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>'
        + m.q.map(function (q, i) { return '<fieldset data-q="' + i + '" style="border:1px solid #E2E8F0;border-radius:12px;margin:10px 0;padding:10px"><legend style="font-weight:700;padding:0 4px">' + (i + 1) + '. ' + esc(q.q) + '</legend>' + q.o.map(function (o, j) { return '<label style="display:flex;gap:8px;padding:6px 0"><input type="radio" name="q' + i + '" value="' + j + '"> ' + esc(o) + '</label>'; }).join('') + '</fieldset>'; }).join('')
        + '<div id="akmR" style="font-weight:700;margin:6px 0"></div><button type="button" data-hantar class="mpc-go" style="width:100%">Hantar jawapan</button></div>';
      d.body.appendChild(w);
      w.addEventListener('click', function (e) {
        if (e.target === w || e.target.closest('[data-x]')) return w.remove();
        if (!e.target.closest('[data-hantar]')) return;
        var j = m.q.map(function (q, i) { var s = w.querySelector('input[name="q' + i + '"]:checked'); return s ? +s.value : -1; });
        if (j.indexOf(-1) >= 0) return toast('Jawab semua soalan dahulu.');
        V().akademiVendor('jawab', { id: m.id, j: j }).then(function (r) {
          var x = data(r); w.querySelectorAll('fieldset').forEach(function (f) { f.style.borderColor = '#E2E8F0'; });
          if (x.betul) { w.remove(); toast(x.lulus ? '🎓 Tahniah! Anda kini Kedai Terlatih.' : '✅ Modul lulus'); done(); return; }
          (x.salah || []).forEach(function (i) { var f = w.querySelector('[data-q="' + i + '"]'); if (f) f.style.borderColor = '#DC2626'; });
          w.querySelector('#akmR').textContent = '❌ Soalan bertanda merah belum tepat. Baca semula taklimat dan cuba lagi.';
        }).catch(function (e2) { toast(msg(e2)); });
      });
    },
    badge: function (v, el) {   // pelanggan: lencana Kedai Terlatih di halaman kedai
      if (!v || !el || !V() || !V().akademiVendor) return;
      V().akademiVendor('kedai', { v: v }).then(function (r) { var x = data(r); if (x.enabled && x.terlatih && !el.querySelector('.akv-b')) el.insertAdjacentHTML('beforeend', ' <span class="akv-b" title="Lulus Akademi Vendor MYRIDERKU" style="display:inline-block;background:#DCFCE7;color:#166534;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:800;vertical-align:middle">🎓 Kedai Terlatih</span>'); }).catch(function () {});
    }
  };

  /* ---------- 📊 Penanda Aras ---------- */
  var MRKAras = {
    vendor: function (box) {
      if (!box || !V() || !V().penandaAras) return;
      var c = card('parC', 'linear-gradient(135deg,#FFF7ED,#FEF2F2)', '#FED7AA');
      V().penandaAras().then(function (r) {
        var x = data(r); if (!x.enabled) { c.remove(); return; }
        if (!x.cukup) c.innerHTML = '<b style="font-size:16px">📊 Penanda Aras Kedai</b><div style="font-size:14px;margin-top:6px">' + esc(x.sebab) + '</div>';
        else {
          var fmt = function (v, u) { return v == null ? '—' : u === '★' ? v + '★' : v + (u === '%' ? '%' : ' ' + u); };
          c.innerHTML = '<b style="font-size:16px">📊 Penanda Aras Kedai</b><div style="font-size:13px;opacity:.8;margin:2px 0 8px">Berbanding purata ' + x.n + ' kedai ' + (x.skop === 'kawasan' ? 'dalam ' + x.km + ' km' : 'MYRIDERKU') + ' · 30 hari · nama kedai lain tidak dipaparkan</div>'
            + x.metrik.map(function (m) { return '<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid rgba(0,0,0,.06)"><span style="flex:1;font-size:14px">' + esc(m.n) + '</span><b style="min-width:58px;text-align:right">' + fmt(m.saya, m.u) + '</b><small style="min-width:78px;text-align:right;opacity:.7">purata ' + fmt(m.purata, m.u) + '</small><span>' + (m.lebihBaik == null ? '' : m.lebihBaik ? '🟢' : '🟠') + '</span></div>'; }).join('')
            + '<small style="display:block;opacity:.7;margin-top:6px">🟢 setanding/lebih baik · 🟠 ada ruang untuk diperbaiki</small>';
        }
        if (!c.parentNode) box.appendChild(c);
      }).catch(function () {});
    }
  };

  /* ---------- 🛟 Selamat Pulang ---------- */
  var MRKSelamat = {
    rider: function (box) {
      if (!box || !V() || !V().selamatPulang) return;
      var c = card('spC', 'linear-gradient(135deg,#EFF6FF,#F0FDFA)', '#BFDBFE');
      var draw = function (x) {
        if (!x.enabled) { c.remove(); return; }
        var t = x.hingga ? new Date(x.hingga).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }) : '';
        c.innerHTML = '<b style="font-size:16px">🛟 Selamat Pulang</b>' + (x.aktif
          ? '<div style="font-size:14px;margin:6px 0">Dalam perjalanan pulang · sahkan sebelum <b>' + t + '</b>' + (x.lewat ? ' <span style="color:#DC2626;font-weight:800">(lewat — Admin dimaklumkan)</span>' : '') + '</div><button type="button" class="mpc-go" data-sp="sampai" style="width:100%">✅ Saya selamat sampai</button><button type="button" data-sp="batal" style="border:0;background:none;width:100%;margin-top:6px;opacity:.7">Batal</button>'
          : '<div style="font-size:13px;opacity:.8;margin:4px 0 8px">Pulang lewat malam? Pilih anggaran masa. Jika anda tidak sahkan selamat sampai, Pasukan MYRIDERKU akan semak. Lokasi tidak dijejak.</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + [15, 30, 45, 60, 90].map(function (m) { return '<button type="button" class="mpc-chip" data-spm="' + m + '">' + m + ' min</button>'; }).join('') + '</div><input id="spK" type="tel" inputmode="tel" placeholder="Nombor kenalan kecemasan (pilihan)" style="width:100%;margin-top:8px;padding:10px;border:1px solid #CBD5E1;border-radius:10px">');
      };
      var call = function (op, o) { V().selamatPulang(op, o).then(function (r) { draw(data(r)); if (op === 'sampai') toast('👍 Terima kasih, selamat berehat!'); if (op === 'mula') toast('🛟 Selamat Pulang dimulakan'); }).catch(function (e) { toast(msg(e)); }); };
      c.onclick = function (e) {
        var b = e.target.closest('[data-spm]'); if (b) { var k = (c.querySelector('#spK') || {}).value || ''; try { if (k) localStorage.setItem('mrk_spk', k); } catch (_) {} return call('mula', { min: +b.dataset.spm, kenalan: k }); }
        b = e.target.closest('[data-sp]'); if (b) call(b.dataset.sp);
      };
      if (!c.parentNode) box.appendChild(c);
      V().selamatPulang('status').then(function (r) { draw(data(r)); try { var k = localStorage.getItem('mrk_spk'), i = c.querySelector('#spK'); if (k && i) i.value = k; } catch (_) {} }).catch(function () { c.remove(); });
    }
  };
  g.MRKAkademiV = MRKAkademiV; g.MRKAras = MRKAras; g.MRKSelamat = MRKSelamat;
})(window, document);
