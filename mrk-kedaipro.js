/* MYRIDERKU — 📊 Vendor Pro & 📣 Iklan Kedai (panel Vendor, tab Jualan). Semua angka daripada pelayan (data pesanan sebenar kedai ini).
   Bayaran: pindahan ke akaun MYRIDERKU + resit → Admin sahkan. Tiada potongan wallet. */
(function(){
  var V=function(){ return window.MYRIDERKU_V81; };
  var esc=function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var rm=function(n){ return 'RM'+(+n||0).toFixed(2); }, dt=function(t){ return new Date(t).toLocaleDateString('ms-MY',{day:'2-digit',month:'short',year:'numeric'}); };
  var hh=function(h){ return (h%12||12)+(h<12?' pagi':h<19?' petang':' malam'); };
  var S={days:7}, box=null;
  function css(){ if(document.getElementById('kpCss')) return; var s=document.createElement('style'); s.id='kpCss';
    s.textContent='.kp-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.kp-pro{font:800 11px system-ui!important;background:#4A0B13!important;color:#E9B949!important;border-radius:99px;padding:2px 9px;vertical-align:middle}#kpD{width:auto!important;min-width:0;padding:6px 10px}'
      +'.kp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:8px 0}.kp-g div{background:#F6F2EE;border-radius:12px;padding:9px}.kp-g small{display:block;color:#5f6b7f;font-size:11.5px}.kp-g b{font-size:17px}'
      +'.kp-hr{display:flex;align-items:flex-end;gap:2px;height:70px;margin:6px 0}.kp-hr i{flex:1;background:#D3122A;border-radius:3px 3px 0 0;min-height:2px;opacity:.85}.kp-lock{background:#FFF8E6;border:1px dashed #E9B949;border-radius:12px;padding:10px;margin-top:8px;font-size:13px}'
      +'.kp-pk{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.kp-pk button{border:1px solid #ebe3df;background:#fff;border-radius:12px;padding:8px 10px;font:700 13px system-ui;cursor:pointer}.kp-pk button.on{border-color:#D3122A;box-shadow:0 0 0 2px #D3122A33}'
      +'.kp-pay{background:#F6F2EE;border-radius:12px;padding:10px;font-size:13px;margin:6px 0}.kp-row{font-size:13px;padding:6px 0;border-top:1px solid #ebe3df}.kp-er{color:#D3122A;font-size:12.5px;margin-top:4px}';
    document.head.appendChild(s); }
  function report(r, proUntil, onPro){
    var h='<div class="kp-h"><h3 style="margin:0">Laporan Kedai '+(r.pro?'<span class="kp-pro">PRO</span>':'')+'</h3>'
      +(r.pro?'<select id="kpD"><option value="7"'+(r.days===7?' selected':'')+'>7 hari</option><option value="30"'+(r.days===30?' selected':'')+'>30 hari</option></select>':'<span class="mut" style="font-size:12px">7 hari</span>')+'</div>';
    h+='<div class="kp-g"><div><small>Jualan selesai</small><b>'+rm(r.jualan)+'</b></div><div><small>Pesanan selesai</small><b>'+r.done+'</b></div><div><small>Purata / pesanan</small><b>'+rm(r.purata)+'</b></div><div><small>Dibatal / ditolak</small><b>'+r.batal+' ('+r.batalPct+'%)</b></div></div>';
    if(r.top.length) h+='<div class="mut" style="font-size:12px">Menu paling laris</div>'+r.top.map(function(t,i){ return '<div class="kp-row">'+(i+1)+'. '+esc(t.n)+' <b style="float:right">'+t.q+'</b></div>'; }).join('');
    if(r.pro){
      if(r.peak&&r.peak.length){ var mx=Math.max.apply(null,r.hours)||1;
        h+='<div class="mut" style="font-size:12px;margin-top:10px">Waktu pesanan (jam 12 tgh malam → 11 malam) · paling sibuk: <b>'+r.peak.map(hh).join(', ')+'</b></div><div class="kp-hr">'+r.hours.map(function(c,i){ return '<i title="'+i+':00 · '+c+'" style="height:'+Math.round(c/mx*100)+'%"></i>'; }).join('')+'</div>'; }
      h+='<div class="kp-g"><div><small>Pelanggan</small><b>'+r.pelanggan+'</b></div><div><small>Pelanggan berulang</small><b>'+r.berulang+'</b></div>'
        +(r.kawasan?'<div><small>Purata pesanan kedai aktif di '+esc(r.kawasan.n)+'</small><b>'+r.kawasan.purata+'</b><small>'+(r.done>=r.kawasan.purata?'Anda di atas purata 👍':'Anda di bawah purata')+'</small></div>':'')+'</div>';
      if(r.slow&&r.slow.length) h+='<div class="mut" style="font-size:12px">Menu tiada jualan dalam '+r.days+' hari — pertimbang gambar baharu, harga atau promosi:</div><div style="font-size:13px;margin:4px 0">'+r.slow.map(esc).join(' · ')+'</div>';
      if(r.iklan&&r.iklan.length) h+='<div class="mut" style="font-size:12px;margin-top:8px">Prestasi iklan anda</div>'+r.iklan.slice(0,5).map(function(a){ return '<div class="kp-row">'+esc(a.area)+' · '+dt(a.start)+'–'+dt(a.end)+'<b style="float:right">'+a.papar+' papar · '+a.klik+' klik</b></div>'; }).join('');
      if(r.cadangan&&r.cadangan.length) h+='<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:#FFF7E6;border:1px solid #F6D18A"><b>💡 Cadangan pintar untuk kedai anda</b>'+r.cadangan.map(function(t){ return '<div style="font-size:13px;margin-top:6px">• '+esc(t)+'</div>'; }).join('')+'</div>';
      h+='<div class="mut" style="font-size:12px;margin-top:6px">Vendor Pro aktif sehingga '+dt(proUntil)+'</div>';
    } else if(onPro) h+='<div class="kp-lock">🔒 <b>Vendor Pro</b>: waktu paling sibuk, menu tak laku, pelanggan berulang, 💡 cadangan pintar, banding dengan kedai di kawasan anda, laporan 30 hari & prestasi iklan.</div>';
    return h;
  }
  function buyForm(P, type){
    var pk=type==='pro'?[['m1','1 bulan',P.harga.pro.m1],['m3','3 bulan',P.harga.pro.m3]]:[['d1','1 hari',P.harga.iklan.d1],['d7','7 hari',P.harga.iklan.d7],['d30','30 hari',P.harga.iklan.d30]];
    var h='<div class="kp-pk" data-t="'+type+'">'+pk.map(function(x){ return '<button type="button" data-pk="'+x[0]+'">'+x[1]+'<br><b>'+rm(x[2])+'</b></button>'; }).join('')+'</div>';
    if(type==='iklan') h+='<label class="mut" style="font-size:12px">Kawasan paparan</label><select id="kpA"><option value="">Semua kawasan</option>'+P.kawasan.map(function(a){ return '<option value="'+esc(a.k)+'"'+(a.penuh?' disabled':'')+'>'+esc(a.n)+(a.penuh?' (penuh)':'')+'</option>'; }).join('')+'</select>';
    return h;
  }
  async function paint(el){
    box=el||box; if(!box||!V()||!V().kedaiPro) return; css();
    try{
      var R=(await V().kedaiPro('laporan',{hari:S.days})).data;
      var P=(await V().kedaiPro('pakej')).data, M=(await V().kedaiPro('saya')).data.list;
      var h='<div class="card">'+report(R.r,R.proUntil,R.onPro)+'</div>';
      var pend=M.filter(function(x){ return x.status==='menunggu'; })[0];
      if(P.onAd||P.onPro){
        h+='<div class="card"><h3>'+(P.onAd?'📣 Iklankan kedai anda':'')+(P.onAd&&P.onPro?' · ':'')+(P.onPro?'📊 Langgan Vendor Pro':'')+'</h3>';
        if(pend) h+='<div class="kp-pay">⏳ Permohonan <b>'+esc(pend.type==='pro'?'Vendor Pro':'Iklan')+' '+esc(pend.pkgN)+'</b> ('+rm(pend.rm)+') sedang disemak oleh Pasukan Pengesahan. <button type="button" class="btn sm gry" data-kb="'+esc(pend.id)+'">Batal</button></div>';
        else {
          if(P.onAd) h+='<div class="mut" style="font-size:12.5px">Kedai anda dipaparkan di bahagian <b>“Kedai pilihan · Ditaja”</b> di laman utama pelanggan. Slot terhad ('+P.slot+' kedai setiap kawasan).</div>'+buyForm(P,'iklan');
          if(P.onPro) h+='<div class="mut" style="font-size:12.5px;margin-top:10px">Vendor Pro'+(P.proUntil?' (aktif hingga '+dt(P.proUntil)+' — langganan baharu disambung selepas tarikh itu)':'')+'</div>'+buyForm(P,'pro');
          h+=P.pay?'<div class="kp-pay">Pindahkan jumlah pakej ke:<br><b>'+esc(P.pay.bank)+' · '+esc(P.pay.acc)+'</b><br>'+esc(P.pay.name)+(P.pay.qr?'<br><img src="'+esc(P.pay.qr)+'" alt="QR" style="width:150px;margin-top:6px;border-radius:10px">':'')+'</div>'
            +'<input id="kpRef" placeholder="No. rujukan pindahan (pilihan)" style="width:100%;margin:4px 0"><button type="button" class="btn full" id="kpGo" disabled>Pilih pakej dahulu</button><div class="kp-er" id="kpEr"></div>'
            :'<div class="kp-er">Maklumat akaun bayaran MYRIDERKU belum ditetapkan. Hubungi Pasukan Sokongan MYRIDERKU.</div>';
        }
        h+=M.filter(function(x){ return x.status!=='menunggu'; }).slice(0,4).map(function(x){ return '<div class="kp-row">'+esc(x.type==='pro'?'Vendor Pro':'Iklan')+' '+esc(x.pkgN)+(x.type==='iklan'?' · '+esc(x.areaN||''):'')+' · '+rm(x.rm)+'<b style="float:right">'+esc(x.statusN)+'</b>'+(x.sebab?'<div class="mut" style="font-size:12px">'+esc(x.sebab)+'</div>':'')+'</div>'; }).join('');
        h+='</div>';
      }
      box.innerHTML=h; wire(P);
    }catch(e){ box.innerHTML=/belum diaktifkan/i.test(e.message||'')?'':'<div class="card">'+(e instanceof TypeError?'Nak tengok prestasi kedai? Laporan belum sempat dimuat, bukan salah anda 🤍 Jualan anda selamat.':esc(e.message))+'<br><button type="button" class="btn sm gry" data-ul style="margin-top:8px">Cuba lagi</button></div>'; var u=box.querySelector('[data-ul]'); if(u) u.onclick=function(){ u.disabled=true; paint(); }; }
  }
  function wire(P){
    /* kad boleh dipindahkan ke dalam laci (mrk-laci-vendor.js), jadi carian & klik diikat pada kad itu sendiri, bukan pada kotak asal */
    var kad=[].slice.call(box.children);
    function semua(q){ return kad.reduce(function(a,k){ return a.concat([].slice.call(k.querySelectorAll(q))); },[]); }
    function cari(q){ return semua(q)[0]||null; }
    /* paparan dilukis semula bila jualan berubah: pilihan pakej & no. rujukan pengguna dikekalkan */
    var sel=S.sel||null, rf=cari('#kpRef'), ar=cari('#kpA'); if(rf){ rf.value=S.ref||''; rf.oninput=function(){ S.ref=rf.value; }; } if(ar){ if(S.area!=null) ar.value=S.area; if(ar.selectedIndex<0) ar.value=''; ar.onchange=function(){ S.area=ar.value; }; }
    function pilih(){ var g=cari('#kpGo'), b=sel&&cari('[data-t="'+sel.type+'"] [data-pk="'+sel.pkg+'"]'); if(!b){ sel=null; return; } semua('[data-pk]').forEach(function(x){ x.classList.toggle('on',x===b); }); if(g){ g.disabled=false; g.textContent='📎 Muat naik resit & hantar ('+rm(P.harga[sel.type][sel.pkg])+')'; } }
    pilih();
    var d=cari('#kpD'); if(d) d.onchange=function(){ S.days=+d.value; paint(); };
    var klik=async function(e){
      var kb=e.target.closest('[data-kb]'); if(kb){ if(!confirm('Batalkan permohonan ini?')) return; try{ await V().kedaiPro('batal',{id:kb.dataset.kb}); paint(); }catch(er){ alert(er.message); } return; }
      var b=e.target.closest('[data-pk]'); if(b){ sel=S.sel={type:b.parentNode.dataset.t,pkg:b.dataset.pk}; pilih(); return; }
      if(e.target.id==='kpGo'&&sel){
        var i=document.createElement('input'); i.type='file'; i.accept='image/*';
        i.onchange=async function(){ var er=cari('#kpEr'), g=cari('#kpGo'); try{ var f=i.files&&i.files[0]; if(!f) return; g.disabled=true; g.textContent='Menghantar…';
          var img=await window.RKB.compressImg(f,1200,.7), a=cari('#kpA');
          await V().kedaiPro('mohon',{type:sel.type,pkg:sel.pkg,area:sel.type==='iklan'&&a?a.value:'',ref:(cari('#kpRef')||{}).value||'',resit:img});
          S.sel=null; S.ref=''; paint(); }catch(x){ g.disabled=false; g.textContent='Cuba lagi'; er.textContent=x.message; } };
        i.click(); }
    };
    kad.forEach(function(k){ k.onclick=klik; });
  }
  window.MRKKedaiPro={ paint:paint };
})();
