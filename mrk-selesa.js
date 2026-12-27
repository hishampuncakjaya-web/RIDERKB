/* ⏸️ Rehat Sekejap Kedai · ❤️ Menu Kegemaran · 🛡️ Kongsi Syif Rider — paparan. Backend: functions/selesa.js. Semua berpandukan suis Admin. */
(function (g, d) {
  'use strict';
  var V = function () { return g.MYRIDERKU_V81; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (t) { if (g.MRPro && MRPro.toast) return MRPro.toast(t); alert(t); };
  var msg = function (e) { return (e && e.message ? String(e.message) : 'Ralat').replace(/^.*?:\s*/, ''); };
  var jam = function (t) { var x = new Date(t); return x.toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit' }); };
  var data = function (r) { return (r && r.data) || {}; };

  /* ---------- ⏸️ Rehat (Vendor) ---------- */
  var MRKRehat = {
    vendor: function (box) {
      if (!box || !V() || !V().rehatKedai) return;
      var c = d.getElementById('rhC') || d.createElement('div'); c.id = 'rhC'; c.className = 'mpc-card'; c.style.background = '#FFF8EC'; c.style.borderColor = '#F7D9A6';
      var draw = function (x) {
        if (!x.enabled) { c.remove(); return; }
        if (x.hingga) {
          c.innerHTML = '<b style="font-size:16px">⏸️ Kedai sedang rehat</b><div style="margin:4px 0 8px">Buka semula automatik pada <b>' + jam(x.hingga) + '</b> (<span id="rhLeft"></span>). Pelanggan nampak masa buka semula.</div><button type="button" class="mpc-go" data-rh="0">▶️ Buka sekarang</button>';
          var tick = function () { var l = d.getElementById('rhLeft'); if (!l) return; var s = Math.max(0, Math.round((x.hingga - Date.now()) / 1000)); l.textContent = Math.floor(s / 60) + ' min ' + ('0' + s % 60).slice(-2) + ' s lagi'; if (s <= 0) return load(); setTimeout(tick, 1000); }; tick();
        } else c.innerHTML = '<b style="font-size:16px">⏸️ Rehat Sekejap</b><div style="margin:4px 0 8px;font-size:14px">Sibuk, solat atau bahan habis? Kedai tutup sementara dan <b>buka semula sendiri</b>. Baki hari ini: ' + x.baki + ' kali.</div><div style="display:flex;gap:8px">' + [15, 30, 60].map(function (m) { return '<button type="button" class="mpc-go" style="flex:1;margin:0" data-rh="' + m + '"' + (x.baki ? '' : ' disabled') + '>' + m + ' min</button>'; }).join('') + '</div>';
      };
      var load = function () { V().rehatKedai('status').then(function (r) { draw(data(r)); }).catch(function () {}); };
      c.onclick = function (e) {
        var b = e.target.closest('[data-rh]'); if (!b) return; b.disabled = true; var m = +b.dataset.rh;
        V().rehatKedai(m ? 'mula' : 'tamat', m ? { min: m } : {}).then(function () { toast(m ? '⏸️ Rehat ' + m + ' minit bermula' : '▶️ Kedai dibuka semula'); load(); }).catch(function (e2) { b.disabled = false; toast(msg(e2)); });
      };
      if (!c.parentNode) box.insertBefore(c, box.firstChild); load();
    }
  };

  /* ---------- ❤️ Menu Kegemaran (Pelanggan) ---------- */
  var ids = null;
  var MRKFav = {
    ids: function (force) {
      if (ids && !force) return Promise.resolve(ids);
      return V().kegemaran('senarai').then(function (r) { var x = data(r); ids = {}; (x.ids || []).forEach(function (k) { ids[k] = 1; }); MRKFav._list = x.list || []; return ids; });
    },
    /** Tambah butang ❤️ pada setiap .it[data-pid] dalam halaman kedai v. */
    decorate: function (v) {
      if (!V() || !V().kegemaran) return;
      var u = g.firebase && firebase.auth && firebase.auth().currentUser; if (!u || u.isAnonymous) return;
      MRKFav.ids().then(function (F) {
        d.querySelectorAll('.it[data-pid]').forEach(function (el) {
          if (el.querySelector('.fvH')) return; var k = v + '_' + el.dataset.pid, nm = el.querySelector('.nm'); if (!nm) return;
          var b = d.createElement('button'); b.type = 'button'; b.className = 'fvH'; b.setAttribute('aria-label', 'Menu kegemaran'); b.setAttribute('aria-pressed', !!F[k]);
          b.style.cssText = 'border:0;background:none;font-size:18px;padding:0 0 0 6px;cursor:pointer;vertical-align:middle'; b.textContent = F[k] ? '❤️' : '🤍';
          b.onclick = function (e) {
            e.stopPropagation(); b.disabled = true;
            V().kegemaran('tukar', { v: v, item: el.dataset.pid }).then(function (r) { var on = data(r).suka; if (on) F[k] = 1; else delete F[k]; b.textContent = on ? '❤️' : '🤍'; b.setAttribute('aria-pressed', on); b.disabled = false; toast(on ? '❤️ Disimpan. Anda akan dimaklumkan bila ada Flash Sale.' : 'Dibuang dari kegemaran'); if (on && g.MRKAppHidup && MRKAppHidup.pop) MRKAppHidup.pop(b); })
              .catch(function (e2) { b.disabled = false; toast(msg(e2)); });
          };
          nm.appendChild(b);
        });
      }).catch(function () {});
    },
    /** Senarai kegemaran (helaian). go(v, item) membuka kedai. */
    open: function (go) {
      var w = d.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(15,27,61,.45);display:flex;align-items:flex-end';
      w.innerHTML = '<div style="background:#fff;width:100%;max-height:85vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px"><div style="display:flex;align-items:center"><b style="flex:1;font-size:18px">❤️ Menu Kegemaran</b><button type="button" data-x style="border:0;background:#F1F5F9;border-radius:50%;width:36px;height:36px;font-size:18px" aria-label="Tutup">✕</button></div><div id="fvL" style="margin-top:10px">Memuat…</div></div>';
      d.body.appendChild(w); w.onclick = function (e) { if (e.target === w || e.target.closest('[data-x]')) w.remove(); var r = e.target.closest('[data-fv]'); if (r) { w.remove(); go(r.dataset.v, r.dataset.fv); } };
      MRKFav.ids(true).then(function () {
        var L = MRKFav._list, el = w.querySelector('#fvL');
        el.innerHTML = L.length ? L.map(function (x) {
          return '<button type="button" data-fv="' + esc(x.item) + '" data-v="' + esc(x.v) + '" style="display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:1px solid #EEF0F4;background:#fff;border-radius:14px;padding:8px;margin:0 0 8px">' + (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" style="width:56px;height:56px;object-fit:cover;border-radius:10px">' : '<span style="width:56px;height:56px;display:grid;place-items:center;background:#FFF1EE;border-radius:10px;font-size:26px">🍽️</span>') + '<span style="flex:1;min-width:0"><b style="display:block">' + esc(x.n) + '</b><small style="opacity:.75">' + esc(x.kedai) + '</small><br>' + (x.flash ? '<small style="color:#C8102E;font-weight:800">⚡ Flash Sale sekarang</small>' : !x.ada ? '<small style="opacity:.6">Habis</small>' : x.buka ? '<small style="color:#16834a">🟢 Kedai buka</small>' : '<small style="opacity:.6">Kedai tutup</small>') + '</span><span>›</span></button>';
        }).join('') : '<p style="opacity:.75">Belum ada. Tekan 🤍 pada mana-mana menu di halaman kedai untuk simpan.</p>';
      }).catch(function (e) { w.querySelector('#fvL').textContent = msg(e); });
    }
  };

  /* ---------- 🛡️ Kongsi Syif (Rider) ---------- */
  var MRKSyif = {
    rider: function (box) {
      if (!box || !V() || !V().kongsiSyif) return;
      var c = d.getElementById('syC') || d.createElement('div'); c.id = 'syC'; c.className = 'mpc-card'; c.style.background = '#EEF7FF'; c.style.borderColor = '#CDE4FA';
      var url = function (t) { return location.origin.replace(/riderkb-fe7e1\.(web\.app|firebaseapp\.com)/,'myriderku.com') + '/syif.html?t=' + t; };
      var draw = function (x) {
        if (!x.enabled) { c.remove(); return; }
        c.innerHTML = '<b style="font-size:16px">🛡️ Kongsi Syif dengan Keluarga</b><div style="margin:4px 0 8px;font-size:14px">Keluarga nampak status anda (Online / Dalam penghantaran / Offline) dan lokasi <b>semasa syif sahaja</b>. Butiran pelanggan tidak dikongsi. Pautan tamat bila anda offline lama atau selepas 16 jam.</div>'
          + (x.t ? '<button type="button" class="mpc-go" data-sy="kongsi">📲 Hantar pautan ke keluarga</button><button type="button" class="mpc-go" style="background:#64748B" data-sy="tutup">⛔ Hentikan perkongsian</button><small style="opacity:.7">Aktif hingga ' + jam(x.tamat) + '</small>' : '<button type="button" class="mpc-go" data-sy="buka">🛡️ Mula kongsi syif</button>');
        c._t = x.t;
      };
      var load = function () { V().kongsiSyif('status').then(function (r) { draw(data(r)); }).catch(function () {}); };
      var share = function (t) {
        var tx = g.MRKCopy ? g.MRKCopy.make('syif', { url: url(t) }).text : '🛡️ Saya sedang bekerja sebagai Rider MYRIDERKU. Lihat status syif saya di sini: ' + url(t);
        if (navigator.share) navigator.share({ title: 'Syif Rider', text: tx }).catch(function () {}); else g.open('https://wa.me/?text=' + encodeURIComponent(tx), '_blank', 'noopener');
      };
      c.onclick = function (e) {
        var b = e.target.closest('[data-sy]'); if (!b) return; var op = b.dataset.sy;
        if (op === 'kongsi') return share(c._t);
        b.disabled = true;
        V().kongsiSyif(op).then(function (r) { var x = data(r); if (op === 'buka' && x.t) share(x.t); else toast('Perkongsian syif dihentikan'); load(); }).catch(function (e2) { b.disabled = false; toast(msg(e2)); });
      };
      if (!c.parentNode) box.appendChild(c); load();
    }
  };
  g.MRKRehat = MRKRehat; g.MRKFav = MRKFav; g.MRKSyif = MRKSyif;
})(window, document);
