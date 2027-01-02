/* Kod kongsi: customer (index/track), rider, admin */
(function(){
  const cfg=window.RKB_CFG||{}, fbc=cfg.firebase||{};
  let db=null, auth=null;
  const configured=!!(window.firebase&&fbc.apiKey&&!/^ISI/i.test(fbc.apiKey));
  if(configured){
    try{ firebase.initializeApp(fbc);   // app lalai (diperlukan oleh push messaging)
      /* V61: sesi log masuk berasingan bagi rider/vendor/admin supaya tak perlu log keluar bila tukar app. Customer kekal pada app lalai. */
      const role=window.MRK_APP_ROLE||(/\/(rider|vendor|admin)(\.html)?\/?$/.exec(location.pathname)||[])[1];   /* halaman kecil Rider/Vendor (cth. Peta Permintaan) menetapkan MRK_APP_ROLE supaya guna log masuk app itu */
      const fb=role?firebase.initializeApp(fbc,role):firebase.app();
      if(cfg.appCheckKey&&firebase.appCheck){ try{ firebase.appCheck(fb).activate(cfg.appCheckKey,true) }catch(e){ console.warn('AppCheck',e) } }
      db=fb.database(); auth=fb.auth?fb.auth():null; }
    catch(e){ console.error('Firebase',e); db=null; }
  }
  // status order: baru > diterima > diambil > selesai  (batal = dibatalkan)
  const ST=[['baru','🆕','Mencari rider'],['diterima','✅','Rider sedia'],['diambil','📦','Dalam perjalanan'],['selesai','🎉','Sampai']];
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rm=n=>'RM '+(+n||0).toFixed(2);
  const ago=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<60?s+' saat lalu':s<3600?Math.round(s/60)+' min lalu':s<86400?Math.round(s/3600)+' jam lalu':Math.round(s/86400)+' hari lalu'};
  const hm=t=>new Date(t).toLocaleTimeString('ms-MY',{hour:'2-digit',minute:'2-digit'});
  const tel=p=>{p=String(p||'').replace(/\D/g,'');if(p.startsWith('0'))p='6'+p;return p};
  const f6=ll=>(+ll[0]).toFixed(6)+','+(+ll[1]).toFixed(6);
  const gmNav=ll=>`https://www.google.com/maps/dir/?api=1&destination=${f6(ll)}&travelmode=two-wheeler`;
  const gmFull=(pick,drop,vehicle)=>`https://www.google.com/maps/dir/?api=1&destination=${f6(drop)}&waypoints=${f6(pick)}&travelmode=${vehicle==='Kereta'?'driving':'two-wheeler'}`;
  function newId(){const a=new Uint8Array(10);crypto.getRandomValues(a);return [...a].map(x=>(x%36).toString(36)).join('')}
  async function getRoute(a,b){ // a,b = [lat,lng]; pulang null jika gagal
    const q=`${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
    const hosts=['https://router.project-osrm.org/route/v1/driving/','https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
    for(const h of hosts){
      try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);const r=await fetch(h+q,{signal:ctl.signal});clearTimeout(t);const j=await r.json();if(j.routes&&j.routes[0])return j.routes[0]}catch(e){}
    }
    return null;
  }
  const mkIcon=c=>L.divIcon({className:'',html:`<div class="mk" style="background:${c}"></div>`,iconSize:[26,26],iconAnchor:[13,26]});
  const riderIcon=label=>L.divIcon({className:'',html:'<div class="rdr"><span>🛵</span></div>'+(label?`<div class="rlbl">${esc(label)}</div>`:''),iconSize:[38,38],iconAnchor:[19,19]});
  function baseMap(el){
    let c0=null; try{ const q=JSON.parse(localStorage.getItem('mrk_lastLL')||'null'); if(q&&isFinite(q[0])&&isFinite(q[1])) c0=q; }catch(_){}
    const m=L.map(el,{zoomControl:true}).setView(c0||[4.2,108.0],c0?13:5);   /* 🇲🇾 buka di lokasi terakhir pengguna; tiada → peta Malaysia */
    if(!c0&&navigator.geolocation) navigator.geolocation.getCurrentPosition(p=>{ const ll=[p.coords.latitude,p.coords.longitude]; try{ localStorage.setItem('mrk_lastLL',JSON.stringify(ll)); }catch(_){} try{ if(m.getZoom()<=6) m.setView(ll,13); }catch(_){} },()=>{},{timeout:8000,maximumAge:600000});
    m.on('moveend',()=>{ try{ if(m.getZoom()>=11){ const c=m.getCenter(); localStorage.setItem('mrk_lastLL',JSON.stringify([+c.lat.toFixed(4),+c.lng.toFixed(4)])); } }catch(_){} });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);
    const FS=L.Control.extend({options:{position:'topright'},onAdd(){
      const b=L.DomUtil.create('button','fsb'); b.type='button'; b.textContent='⛶ Skrin penuh';
      L.DomEvent.disableClickPropagation(b);
      let ph=null;
      const toggle=force=>{ const c=m.getContainer(), want=(typeof force==='boolean')?force:!c.classList.contains('fs'); if(want===c.classList.contains('fs')) return;
        if(want){ ph=document.createElement('div'); ph.style.height=c.offsetHeight+'px'; ph.style.width='100%'; c.parentNode.insertBefore(ph,c); document.body.appendChild(c); c.classList.add('fs') }
        else { c.classList.remove('fs'); if(ph&&ph.parentNode){ ph.parentNode.insertBefore(c,ph); ph.remove() } ph=null }
        document.body.style.overflow=want?'hidden':''; b.textContent=want?'✕ Keluar':'⛶ Skrin penuh'; [60,250,600].forEach(t=>setTimeout(()=>m.invalidateSize(),t)) };
      b.onclick=()=>toggle();
      addEventListener('keydown',e=>{ if(e.key==='Escape') toggle(false) });
      m._toggleFs=toggle;
      return b }});
    m.addControl(new FS());
    return m;
  }
  const flowLine=(geo)=>L.geoJSON(geo,{style:{color:'#2563eb',weight:6,opacity:1,lineCap:'round',lineJoin:'round',className:'flow'}});
  function glide(m,to,ms){
    ms=ms||1200; cancelAnimationFrame(m._raf); const f=m.getLatLng(),t0=performance.now();
    const step=n=>{const k=Math.min(1,(n-t0)/ms);m.setLatLng([f.lat+(to[0]-f.lat)*k,f.lng+(to[1]-f.lng)*k]);if(k<1)m._raf=requestAnimationFrame(step)};
    m._raf=requestAnimationFrame(step);
  }
  // Bunyi: satu AudioContext dikongsi, dibuka (unlock) pada sentuhan pertama supaya telefon tak senyapkan
  let _ac=null;
  function _ctx(){ try{ const A=window.AudioContext||window.webkitAudioContext; if(!A) return null; if(!_ac) _ac=new A(); if(_ac.state==='suspended') _ac.resume(); return _ac }catch(e){ return null } }
  ['touchstart','click','keydown'].forEach(ev=>addEventListener(ev,()=>{ const c=_ctx(); if(c&&c.state==='running'){ try{ const o=c.createOscillator(),g=c.createGain(); g.gain.value=0.0001; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+.01) }catch(e){} } },{passive:true}));
  function beep(info){
    if(window.MRKSound) return MRKSound.play(info);   /* bunyi pilihan pengguna (mrk-sound.js) */
    const c=_ctx();
    if(c){ try{ [0,.22,.44,.66].forEach((d,i)=>{ const o=c.createOscillator(),g=c.createGain(); o.type='square'; o.frequency.value=i%2?1100:800; o.connect(g); g.connect(c.destination); const t=c.currentTime+d; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.6,t+.02); g.gain.exponentialRampToValueAtTime(.001,t+.2); o.start(t); o.stop(t+.22) }) }catch(e){} }
    try{navigator.vibrate&&navigator.vibrate([300,120,300,120,300])}catch(e){}
  }

  const hav=(a,b)=>{const R=6371,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
  /* Garis navigasi ikut fasa order:
     baru      : garis ambil->hantar (sederhana)
     diterima  : rider->ambil TERANG, ambil->hantar KABUR
     diambil   : rider->hantar TERANG (garis lain hilang)
     lain      : semua garis dibuang */
  function makeNav(map,onInfo){
    let bright=null,dim=null,dimKey='',brKey='',brT=0,brLL=null,seq=0,dseq=0,brFb=false;
    const rmv=l=>{if(l)map.removeLayer(l);return null};
    const dimStyle=op=>({color:'#2563eb',weight:5,opacity:op,dashArray:'3 11',lineCap:'round',lineJoin:'round'});
    async function update(o,loc){
      const st=o&&o.status;
      if(!o||!['baru','diterima','diambil'].includes(st)){if(onInfo)onInfo(null);seq++;dseq++;bright=rmv(bright);dim=rmv(dim);dimKey='';brKey='';return}
      const P=[o.pick.lat,o.pick.lng],D=[o.drop.lat,o.drop.lng];
      if(st==='diambil'){dim=rmv(dim);dimKey=''}
      else{
        const k=o.ref+st;
        if(dimKey!==k){
          dimKey=k;const my=++dseq;const r=await getRoute(P,D);
          if(my===dseq&&dimKey===k){
            dim=rmv(dim);
            dim=(r?L.geoJSON(r.geometry,{style:dimStyle(st==='baru'?.6:.3)}):L.polyline([P,D],dimStyle(st==='baru'?.6:.3))).addTo(map);
            if(bright&&bright.bringToFront)bright.bringToFront();
          }
        }
      }
      if(st==='baru'){bright=rmv(bright);brKey='';return}
      // Tiada lokasi rider: guna titik ambil sebagai permulaan supaya garisan tetap terang ke lokasi hantar
      const from=loc||(st==='diambil'?P:null);
      if(!from){bright=rmv(bright);brKey='';return}
      const target=st==='diterima'?P:D,k=o.ref+st,now=Date.now(),moved=brLL?hav(brLL,from):9;
      if(k!==brKey)bright=rmv(bright);
      if(k!==brKey||(now-brT>15000&&moved>0.08)||(brFb&&now-brT>6000)){
        brKey=k;brT=now;brLL=from;const my=++seq;
        const r=await getRoute(from,target);
        if(my===seq&&brKey===k){
          bright=rmv(bright);brFb=!r;
          if(onInfo)onInfo(r&&loc?{key:k,km:(+r.distance||0)/1000,min:Math.max(1,Math.ceil((+r.duration||0)/60))}:null);
          bright=(r?flowLine(r.geometry):L.polyline([from,target],{color:'#2563eb',weight:6,opacity:1,dashArray:'12 11',className:'flow'})).addTo(map);
        }
      }
    }
    return{update,clear:()=>update(null)};
  }
  async function osmCams(lat,lng,r){
    const q=`[out:json][timeout:12];(node(around:${r},${lat},${lng})[highway=speed_camera];node(around:${r},${lat},${lng})[enforcement=maxspeed];);out;`;
    try{
      const res=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});
      const j=await res.json();
      return (j.elements||[]).map(e=>({id:'osm'+e.id,lat:e.lat,lng:e.lon,type:'aes',label:'Kamera kelajuan (OSM)',limit:parseInt(e.tags&&e.tags.maxspeed)||null,src:'osm'}));
    }catch(err){return[]}
  }
  const hazIcon=t=>L.divIcon({className:'',html:`<div class="haz">${t==='speedtrap'?'🚔':'📷'}</div>`,iconSize:[30,30],iconAnchor:[15,15]});
  const pick=a=>{ let i=Math.floor(Math.random()*a.length); const k='mrk_pk_'+String(a[0]&&a[0].t||a[0]).slice(0,24); try{ const l=localStorage.getItem(k); if(a.length>1&&l!==null&&+l===i) i=(i+1)%a.length; localStorage.setItem(k,i) }catch(_){} return a[i] };
  const msgRider=()=>pick([
    {t:'🎉 Penat tadi berbaloi, kan?',m:'Jalan sesak, cuaca tak menentu, hati pun risau nak cepat sampai. Semua rider pernah rasa. Satu order lagi selamat dihantar. Semoga rezeki anda dimurahkan. Rehat dan minum air dulu, kemudian sambung bila sedia 👍'},
    {t:'💪 Satu lagi keluarga gembira',m:'Kadang penat rasa tak dihargai, dan ramai rider rasa begitu. Hari ini ada pelanggan tersenyum sebab anda. Semoga perjalanan anda selamat. Tutup ini dan teruskan bila sudah bersedia 🛵'},
    {t:'🌟 Siapa hero jalan raya hari ni?',m:'Mengejar masa boleh buat kita lupa jaga diri, biasalah tu. Order sudah selesai, anda hebat. Tarik nafas, semak motosikal, dan teruskan dengan tenang 🤍'},
    {t:'🛵 Dah berapa jauh pusing hari ni?',m:'Lenguh badan dan telefon pun panas, rider mana tak rasa. Satu lagi amanah selesai. Regangkan badan sekejap, semoga urusan anda lancar. Tutup dan sambung bila sedia 👍'},
    {t:'🤝 Ada orang tertolong sebab anda',m:'Kadang kerja ini terasa sunyi, dan itu biasa. Tapi pelanggan tadi menerima pesanannya sebab anda sanggup hantar. Jaga diri di jalan. Tekan tutup untuk teruskan 🤍'}
  ]);
  const msgCust=()=>pick([
    {t:'🎉 Dah lega sekarang?',m:'Menunggu memang buat hati tertanya-tanya, ramai pernah rasa. Pesanan anda sudah selamat sampai. Semoga hari anda indah. Kongsi penilaian jujur anda supaya rider tempatan dikenali 👇'},
    {t:'😊 Sampai dengan selamat?',m:'Bila barang lambat atau tak seperti diharap, kita mudah susah hati. Kalau semuanya baik, beritahu rider melalui penilaian. Kalau ada masalah, tekan bantuan dan kami dengar 🤍'},
    {t:'💛 Terima kasih, jiran!',m:'Rider dan peniaga kecil selalu tertanya sama ada usaha mereka disenangi. Sepatah ulasan anda jawapannya. Semoga urusan anda dipermudahkan. Tinggalkan ulasan bila sempat 👇'},
    {t:'🍽️ Perut dah boleh senyum?',m:'Lapar sambil menunggu memang menguji sabar, semua pernah lalui. Kini sudah sampai, selamat menikmati. Kalau sedap, beri bintang supaya jiran lain tahu 👇'},
    {t:'🏡 Selamat sampai ke pintu',m:'Kita selalu risau barang tersilap atau tercicir. Semak dulu ya. Semua elok? Beritahu rider melalui penilaian. Ada yang tak kena? Tekan bantuan 🤍'}
  ]);

  /* Kategori kedai (kongsi: customer + admin). f = penapis Overpass; r = radius (m) */
  const CATS=[
    {id:'makan',e:'🍴',n:'Makan',f:['[amenity~"^(restaurant|fast_food|food_court)$"]']},
    {id:'kafe',e:'☕',n:'Kafe',f:['[amenity=cafe]']},
    {id:'boba',e:'🧋',n:'Air Viral / Boba',f:['[cuisine=bubble_tea]','[amenity~"^(cafe|fast_food|restaurant|ice_cream)$"][name~"boba|bubble|tealive|chatime|gong cha|coolblog|alley|xing fu|dakasi|jus|juice|cendol|air viral",i]']},
    {id:'kek',e:'🎂',n:'Kek / Bakery / Roti',f:['[shop~"^(bakery|pastry|confectionery)$"]','[shop][name~"kek|cake|bakery|roti|donut|pastri|brownies",i]']},
    {id:'runcit',e:'🛒',n:'Runcit / Pasar',f:['[shop~"^(supermarket|convenience|greengrocer|general|variety_store)$"]']},
    {id:'basah',e:'🐟',n:'Pasar Basah / Ayam / Ikan / Daging',f:['[shop~"^(butcher|seafood|farm)$"]','[amenity=marketplace]','[shop][name~"pasar basah|ayam|ikan|daging|sotong|udang|sayur",i]']},
    {id:'malam',e:'🌙',n:'Pasar Malam / Bazar',r:8000,f:['[name~"pasar malam|pasar tani|bazar|bazaar|night market",i][!highway]']},
    {id:'hardware',e:'🔧',n:'Hardware',f:['[shop~"^(hardware|doityourself|trade|paint|tools|building_materials)$"]']},
    {id:'farmasi',e:'💊',n:'Farmasi',f:['[amenity=pharmacy]','[shop=chemist]','[healthcare=pharmacy]']},
    {id:'pos',e:'📮',n:'Pos / Kurier',f:['[amenity=post_office]','[office=courier]','[name~"j&t|poslaju|pos laju|dhl|gdex|ninja ?van|flash express|courier|kurier",i][!highway]']},
    {id:'baby',e:'🍼',n:'Baby / Susu / Pampers',f:['[shop~"^(baby_goods|toys|children)$"]','[shop][name~"baby|bayi|mothercare|susu|pampers|kids",i]']},
    {id:'pet',e:'🐶',n:'Pet / Makanan Kucing',f:['[shop~"^(pet|pet_grooming)$"]','[amenity=veterinary]','[shop][name~"pet|kucing|cat food|veterinar",i]']},
    {id:'dobi',e:'👕',n:'Dobi / Laundry',f:['[shop~"^(laundry|dry_cleaning)$"]','[amenity=laundry]','[name~"dobi|laundry",i][!highway]']},
    {id:'buku',e:'📚',n:'Buku / Alat Tulis / Print',f:['[shop~"^(books|stationery|copyshop|printing)$"]','[office=printing]','[shop][name~"print|photostat|buku|stationery|alat tulis|popular|mph",i]']},
    {id:'topup',e:'📱',n:'Topup / Bil / E-Wallet',f:['[shop~"^(mobile_phone|telecommunication)$"]','[amenity=post_office]','[shop][name~"7-eleven|7 eleven|kk mart|99 speedmart|topup|top up|maxis|celcom|digi|umobile|unifi|tm point|bill",i]']},
    {id:'bunga',e:'💐',n:'Bunga / Gift / Surprise',f:['[shop~"^(florist|gift|party|garden_centre)$"]','[shop][name~"bunga|florist|gift|hadiah|balloon|belon|surprise",i]']},
    {id:'elektrik',e:'🔌',n:'Elektrik / Kedai RM2 / DIY',f:['[shop~"^(electronics|electrical|variety_store|houseware|discount)$"]','[shop][name~"rm ?2|mr ?diy|mr dollar|ecoshop|eco shop|elektrik",i]']},
    {id:'masjid',e:'🕌',n:'Barangan Masjid / Frozen / Kuih Raya',f:['[shop~"^(frozen_food|religion|confectionery)$"]','[shop][name~"frozen|kuih|sejuk beku|tikar|sejadah|kopiah|telekung|islamic|muslim|kurma",i]']}
  ];
  /* Status pengesahan customer selepas order selesai (customer tekan, atau auto-sah selepas confAutoMin minit) */
  function confState(o){
    if(!o||o.status!=='selesai') return null;
    if(o.conf&&o.conf.v==='ok') return {k:'ok',t:'✅ Customer sahkan terima'};
    if(o.conf&&o.conf.v==='issue') return {k:'issue',t:'⚠️ Customer lapor: belum terima'+(o.conf.m?' ('+o.conf.m+')':'')};
    const mins=+(cfg.confAutoMin||30), at=(o.t&&o.t.selesai)||0;
    return (at&&Date.now()-at>mins*60000)?{k:'auto',t:'🕒 Auto-sah (tiada bantahan)'}:{k:'wait',t:'⏳ Menunggu pengesahan customer'};
  }
  const phoneOf=(o,c)=>(c&&c.phone)||(o&&o.phone)||'';
  const phoneKey=p=>String(p||'').replace(/\D/g,'').slice(-10);
  const report=o=>db?db.ref('reports').push(Object.assign({t:firebase.database.ServerValue.TIMESTAMP},o)):Promise.reject(new Error('nodb'));   // masa pelayan: tak terjejas jam telefon salah
  function compressImg(file,max,q){ return new Promise((res,rej)=>{ const fr=new FileReader(); fr.onerror=rej; fr.onload=()=>{ const im=new Image(); im.onerror=rej; im.onload=()=>{ const k=Math.min(1,max/Math.max(im.width,im.height)), cv=document.createElement('canvas'); cv.width=Math.round(im.width*k); cv.height=Math.round(im.height*k); const cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height); res(cv.toDataURL('image/jpeg',q)) }; im.src=fr.result }; fr.readAsDataURL(file) }) }
  /* Loghat tempatan = PILIHAN pengguna sahaja (lalai MATI: Bahasa Melayu biasa untuk semua). MYRIDERKU untuk semua, bukan satu negeri. */
  const kb=()=>{ try{ return localStorage.getItem('rkb-loghat')==='1' }catch(e){ return false } };
  const say=(bm,k)=>kb()?k:bm;
  const toggleLoghat=()=>{ try{ localStorage.setItem('rkb-loghat',kb()?'0':'1') }catch(e){} return kb() };
  const confetti=()=>{ if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return; const E=['🎉','✨','🌙','💛','🛵']; for(let i=0;i<26;i++){ const s=document.createElement('span'); s.className='cf'; s.textContent=E[i%E.length]; s.style.left=(Math.random()*96)+'vw'; s.style.animationDelay=(Math.random()*0.8)+'s'; s.style.fontSize=(16+Math.random()*16)+'px'; document.body.appendChild(s); setTimeout(()=>s.remove(),4200) } };
  /* Kongsi upah rider & markup vendor. Nilai sebenar dibaca daripada settings (admin tukar), lalai daripada firebase-config.js */
  const _sh={rider:cfg.platformShare!=null?100-(+cfg.platformShare):(+cfg.riderShare||80),mark:cfg.vendorMarkup!=null?+cfg.vendorMarkup:10};
  const r2=n=>Math.round((+n||0)*100)/100;
  // V60: tetapan awam dibaca daripada allowlist /publicConfig sahaja.
  // riderShare/vendorMarkup kekal daripada konfigurasi dalaman; jangan dedahkan /settings kepada pelanggan.
  const readPublicConfig=()=>db?db.ref('publicConfig').once('value').then(s=>{ const v=s.val()||{}; if(v.payout&&v.payout.platformShare!=null){ const pct=Math.max(0,Math.min(50,+v.payout.platformShare||0)); _sh.rider=100-pct; } return v }).catch(()=>({})):Promise.resolve({});
  const loadShares=()=>readPublicConfig().then(()=>_sh);
  const readPublicPayment=()=>readPublicConfig().then(v=>v.payment||null);
  const riderPay=o=>o&&o.riderPay!=null?+o.riderPay:r2((+(o&&o.price)||0)*_sh.rider/100);          // bahagian rider (apa yang rider nampak)
  const platCut=o=>r2((+(o&&o.price)||0)-riderPay(o));                                              // untung platform daripada upah (admin sahaja)
  const vMarkup=b=>{const base=r2(Math.max(0,+b||0));return Math.max(1,r2(base*0.10))};   // POLISI RASMI: MAX(RM1.00, harga Vendor × 10%) seunit — sama dengan functions/marketplace.js (pelayan menentukan jumlah)
  const vPrice=b=>r2(Math.max(0,+b||0)+vMarkup(b)); // Polisi rasmi: markup MYRIDERKU atas harga vendor (lihat vMarkup); vendor kekal terima harga asal
  // akaun admin tersangkut di halaman rider/vendor: tunjuk mesej jelas (bukan skrin kosong)
  const adminGuard=(u,role)=>{
    const old=document.getElementById('admGuard'); if(old) old.remove();
    if(!u||!u.email||(cfg.admins||[]).indexOf(u.email.toLowerCase())<0) return false;
    const d=document.createElement('div'); d.id='admGuard'; d.className='pad';
    d.innerHTML='<div class="card" style="text-align:center"><div style="font-size:42px">🧑‍💼</div><div class="big">Anda log masuk sebagai ADMIN</div><div class="mut" style="margin:8px 0 12px;line-height:1.6">Akaun admin tak boleh guna app '+role+'. Buka panel admin, atau log keluar dan masuk dengan akaun '+role+'.</div><a class="btn full" href="admin.html" style="display:block;text-decoration:none;margin-bottom:8px">Buka panel admin</a><button class="btn full" id="admOut" type="button" style="background:transparent;border:1px solid var(--line)">Log keluar</button></div>';
    document.body.appendChild(d);
    d.querySelector('#admOut').onclick=()=>auth.signOut();
    ['login','pend','susp','setup','app','gate'].forEach(x=>{const e=document.getElementById(x); if(e) e.classList.add('hide')});
    return true;
  };
  async function ensureGuestAuth(){
    if(!auth) throw new Error('Firebase Authentication tidak tersedia.');
    if(auth.currentUser) return auth.currentUser;
    /* Tunggu sesi tersimpan dipulihkan dahulu. Tanpa ini, sesi tetamu baharu dibuka sebelum akaun
       Pelanggan (E-mel/Google) sempat dipulihkan — pelanggan terkeluar dan UID bertukar. */
    const restored=await new Promise(res=>{ const off=auth.onAuthStateChanged(u=>{ off(); res(u) }) });
    if(restored) return restored;
    if(auth.currentUser) return auth.currentUser;
    if(!ensureGuestAuth._p) ensureGuestAuth._p=auth.signInAnonymously().finally(()=>{ ensureGuestAuth._p=null });   // elak dua sesi tetamu serentak
    const result=await ensureGuestAuth._p;
    if(!result || !result.user) throw new Error('Sesi pelanggan tidak dapat disahkan.');
    return result.user;
  }
  /* Nama dipaparkan dalam HURUF BESAR (paparan sahaja — data asal tidak diubah). */
  const up=x=>String(x==null?'':x).trim().toLocaleUpperCase('ms-MY');
  /* Dengar nod RTDB dengan cubaan semula. Selepas app dibuka semula, permintaan kadang-kadang dihantar sebelum sesi log masuk
     dipulihkan sepenuhnya → ditolak (permission-denied) dan pendengar terhenti selamanya. Cuba semula 4 kali (token disegarkan). */
  function listen(ref,cb,onFail){
    let n=0, live=true, cur=null;
    const go=()=>{ if(!live) return; cur=ref; ref.on('value',cb,async err=>{
      if(!live) return;
      if(n<4){ const wait=[700,1500,3000,5000][n++]; try{ if(auth&&auth.currentUser) await auth.currentUser.getIdToken(true) }catch(_){}
        setTimeout(go,wait); return; }
      if(onFail) onFail(err);
    }); };
    go();
    return ()=>{ live=false; try{ if(cur) cur.off('value',cb) }catch(_){} };
  }
  window.RKB={listen,ensureGuestAuth,adminGuard,r2,loadShares,readPublicConfig,readPublicPayment,riderPay,platCut,vMarkup,vPrice,shares:()=>_sh,confState,phoneOf,kb,say,toggleLoghat,confetti,phoneKey,report,compressImg,cfg,ok:!!db,db,auth,ST,esc,rm,ago,hm,tel,f6,gmNav,gmFull,newId,getRoute,mkIcon,riderIcon,baseMap,flowLine,glide,beep,hav,makeNav,osmCams,hazIcon,msgRider,msgCust,CATS,up};
})();

/* ===== Pasang app (banner) =====
   Pelayar tak benarkan pasang senyap tanpa pengguna. Ini tunjuk banner supaya pengguna cuma tekan SATU butang "Pasang". */
(function(){
  var dip=window.__dip||null;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); dip=window.__dip=e; if(window.__ibShow) window.__ibShow(); });
  function standalone(){ try{ return ['standalone','fullscreen','minimal-ui'].some(function(m){return matchMedia('(display-mode: '+m+')').matches})||navigator.standalone===true }catch(e){return false} }
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream;
  window.RKB.installBanner=function(appName){
    if(standalone()) return;
    try{ if(+localStorage.getItem('rkb_ib_'+appName)>Date.now()) return }catch(e){}
    var b=document.createElement('div');
    var nv=document.querySelector('.nav'),off=nv?(nv.offsetHeight+14):10; b.style.cssText='position:fixed;left:10px;right:10px;bottom:calc('+off+'px + env(safe-area-inset-bottom));z-index:2500;background:#111827;color:#fff;border-radius:16px;padding:12px 14px;display:none;align-items:center;gap:10px;box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:14px;line-height:1.4';
    var t=document.createElement('div'); t.style.flex='1'; t.innerHTML='📲 <b>Pasang app '+appName+'</b><br><span style="opacity:.8;font-size:12px">'+(ios?'Tekan ikon Kongsi, kemudian "Tambah ke Skrin Utama".':'Terus dari skrin utama, tanpa buka pelayar.')+'</span>';
    var go=document.createElement('button'); go.type='button'; go.textContent='Pasang'; go.style.cssText='background:#22c55e;color:#210408;border:0;border-radius:12px;padding:10px 16px;font:inherit;font-weight:800;min-height:44px;display:'+(ios?'none':'block');
    var x=document.createElement('button'); x.type='button'; x.textContent='✕'; x.setAttribute('aria-label','Tutup'); x.style.cssText='background:none;border:0;color:#fff;font-size:20px;min-width:36px;min-height:44px';
    b.appendChild(t); b.appendChild(go); b.appendChild(x); document.body.appendChild(b);
    function hide(days){ b.style.display='none'; try{ localStorage.setItem('rkb_ib_'+appName,String(Date.now()+days*864e5)) }catch(e){} }
    go.onclick=function(){ if(!dip) return; dip.prompt(); (dip.userChoice||Promise.resolve()).then(function(){ dip=window.__dip=null; hide(30) }).catch(function(){}); };
    x.onclick=function(){ hide(3) };
    window.addEventListener('appinstalled',function(){ b.style.display='none' });
    window.__ibShow=function(){ if(dip||ios){ go.style.display=ios?'none':'block'; b.style.display='flex' } };
    window.__ibShow();
    // Chrome tak hantar tawaran (cth app lain dalam folder sama sudah dipasang / tawaran pernah ditolak): tunjuk cara manual
    setTimeout(function(){ if(!dip&&!ios&&b.style.display==='none'){ t.innerHTML='📲 <b>Pasang app '+appName+'</b><br><span style="opacity:.8;font-size:12px">Tekan <b>⋮</b> di Chrome, kemudian <b>Pasang app</b> atau <b>Tambah ke skrin utama</b>.</span>'; go.style.display='none'; b.style.display='flex' } },4000);
  };
})();


/* ===== Push sebenar (FCM): notifikasi sampai walaupun app ditutup =====
   V96: token didaftarkan MELALUI BACKEND (pushRegister) — bukan tulis terus ke RTDB. Kunci awam Web Push diambil daripada
   firebase-config.js (vapidKey) atau ditetapkan Admin (pushConfig). Tiada kunci / suis MATI = push tidak diaktifkan. */
(function(){
  var R=window.RKB; if(!R||!R.ok) return;
  var cur=null, wait=false, keyP=null, last=null;
  function ok(){ return 'serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window&&window.firebase&&firebase.messaging&&(!firebase.messaging.isSupported||firebase.messaging.isSupported()) }
  function V(){ return window.MYRIDERKU_V81 }
  function key(){
    if(keyP) return keyP; var v=V();
    if(!v||!v.pushConfig) return Promise.resolve('');
    keyP=v.pushConfig().then(function(r){ var d=r.data||{}; return d.active?(R.cfg.vapidKey||d.vapidKey||''):'' },function(){ return '' });
    return keyP;
  }
  async function token(){ var k=await key(); if(!k||!ok()) return null; var sw=await navigator.serviceWorker.ready; return firebase.messaging().getToken({vapidKey:k,serviceWorkerRegistration:sw}) }
  function ask(fn){
    if(Notification.permission==='granted') return fn();
    if(Notification.permission==='default'&&!wait){ wait=true; var h=function(){ removeEventListener('click',h,true); var pr=window.__mrkAskP=Notification.requestPermission(); pr.then(function(p){ wait=false; window.__mrkAskP=null; if(p==='granted') fn() }) }; addEventListener('click',h,true) }
  }
  // pelanggan menjejak pesanan: token dikaitkan dengan id pesanan; dibuang oleh backend bila pesanan tamat
  R.pushCustomer=function(id){
    if(!id||!('Notification' in window)||!ok()) return;
    key().then(function(k){ if(k) ask(async function(){ try{ var t=await token(); if(t) await V().pushOrder(id,t) }catch(e){ console.warn('push',e) } }) });
  };
  R.pushRetry=function(){ if(last) { var l=last; cur=null; R.pushInit(l[0],l[1]) } };
  R.pushInit=function(role,user){
    last=[role,user];
    if(!user||!('Notification' in window)) return;
    if(cur&&cur.uid===user.uid&&cur.role===role) return;
    key().then(function(k){ if(k) ask(async function(){ try{ var t=await token(); if(!t) return; await V().pushRegister(role,t); cur={role:role,uid:user.uid,token:t} }catch(e){ console.warn('push',e) } }) });
  };
  // buang token sebelum log keluar supaya telefon ini tak terima push akaun lama
  if(!R.auth) return;   // halaman pelanggan tak muat modul auth
  var os=R.auth.signOut.bind(R.auth);
  R.auth.signOut=async function(){ try{ if(cur){ await V().pushUnregister(cur.token); try{ await firebase.messaging().deleteToken() }catch(e){} cur=null } }catch(e){} return os() };
})();


/* ===== V36: skrin wajib pasang (pelanggan) + tab navigasi seragam ===== */
(function(){
  var R=window.RKB; if(!R) return;
  var dip=window.__dip||null;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); dip=window.__dip=e; var b=document.getElementById('rkgGo'); if(b) b.style.display='block'; });
  function standalone(){ try{ return ['standalone','fullscreen','minimal-ui'].some(function(m){return matchMedia('(display-mode: '+m+')').matches})||navigator.standalone===true }catch(e){ return false } }
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream;

/* Pelayar Android bukan Chrome (pelayar bawaan telefon, Opera, UC, Mi, HeyTap, dalam-app) tidak menyokong Pasang app → buka halaman yang sama dalam Chrome. */
window.RKB_notChrome=function(){ var u=navigator.userAgent; if(!/Android/i.test(u)) return false; if(/SamsungBrowser|EdgA/i.test(u)) return false; return !/Chrome\/\d+/.test(u)||/OPR|OPX|UCBrowser|MiuiBrowser|HeyTapBrowser|OppoBrowser|VivoBrowser|HuaweiBrowser|YaBrowser|Phoenix|; wv\)|FBAN|FBAV|Instagram|Line\//i.test(u)||/Version\/[\d.]+ Chrome/.test(u); };
window.RKB_openChrome=function(){ var l=location; location.href='intent://'+l.host+l.pathname+l.search+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(l.href)+';end'; };
  R.gateInstall=function(appName){
    var mode=R.cfg.customerInstall; if(mode===false||mode==='off') return;
    if(standalone()) return;
    try{ if(sessionStorage.getItem('rkb_skip_install')==='1') return }catch(e){}
    var hard=(mode===true||mode==='hard');
    var nm=String(appName||'').replace(/myriderku/ig,'');   // buang jenama dahulu: 'MYRIDERKU' sendiri mengandungi 'RIDER'
    var K=/admin/i.test(nm)?'a':/vendor/i.test(nm)?'v':/rider/i.test(nm)?'r':'c';
    if(K==='a') hard=false;   // Admin mesti sentiasa boleh masuk melalui pelayar
    var C={
      v:{i:'🏪',h:'Kedai anda boleh terima pesanan walaupun anda sibuk di dapur.',p:'Pesanan melalui WhatsApp mudah terlepas — mesej bertimbun, alamat tak jelas, pelanggan tertunggu.',a:'Satu pesanan terlepas, pelanggan beralih ke kedai lain… dan mungkin tidak kembali.',r:'Ramai peniaga kecil rasa begini — semua kena buat sendiri.',s0:'Dengan app MYRIDERKU Vendor:',s:['🔔 Pesanan baharu berbunyi terus di telefon','🛵 Rider tempatan ambil & hantar untuk anda','📊 Jualan & bayaran direkod kemas'],cta:'Pasang & mula terima pesanan'},
      r:{i:'🛵',h:'Masa lapang anda boleh jadi pendapatan hari ini.',p:'Tunggu job dalam group WhatsApp — siapa cepat dia dapat, selalu terlepas.',a:'Minyak habis berpusing, tapi job tak kunjung tiba.',r:'Ramai rider pernah rasa begini. Anda tidak keseorangan.',s0:'Dengan app MYRIDERKU Rider:',s:['🔔 Job berdekatan berbunyi terus di telefon','🗺️ Lokasi ambil & hantar jelas','💰 Upah & wallet direkod telus, tip 100% milik anda'],cta:'Pasang & mula terima job'},
      a:{i:'🛡️',h:'Pasang app MYRIDERKU Admin',p:'Amaran pesanan, bayaran dan tuntutan perlu sampai segera.',a:'Jika terlepas, pelanggan, rider dan kedai yang menunggu.',r:'Semua pasukan sokongan pernah melaluinya.',s0:'Dengan app Admin dipasang:',s:['🔔 Amaran terus di telefon','⚡ Buka lebih pantas dari skrin utama'],cta:'Pasang app Admin'},
      c:{i:'🛍️',h:'Barang sampai ke pintu, anda kekal selesa di rumah.',p:'Nak beli sesuatu, tapi kena keluar, cari parking dan beratur.',a:'Masa terbuang, badan penat — kadang-kadang kedai dah tutup bila sampai.',r:'Kita semua pernah begitu.',s0:'Dengan app MYRIDERKU:',s:['🏪 Pesan dari kedai tempatan berdekatan','📍 Jejak rider secara langsung','🔔 Notifikasi setiap status pesanan'],cta:'Pasang & pesan sekarang'}
    }[K];
    var g=document.createElement('div'); g.id='rkGate';
    g.style.cssText='position:fixed;inset:0;z-index:2147483000;background:linear-gradient(160deg,#4A0B13,#6B0F1B 62%,#9B0D1B);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
    var help=ios?'Tekan ikon <b>Kongsi ⬆️</b> di Safari, pilih <b>Tambah ke Skrin Utama</b>, kemudian buka app dari skrin utama.':'Tekan butang <b>Pasang app</b> di bawah. Kalau tak keluar: tekan <b>⋮</b> di Chrome, pilih <b>Pasang app</b> / <b>Tambah ke skrin utama</b>.';
    g.innerHTML='<div style="background:#fff;color:#31171A;border-radius:24px;padding:26px 22px;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.3);font-family:system-ui,-apple-system,Segoe UI,sans-serif">'
      +'<div style="font-size:44px;line-height:1">'+C.i+'</div>'
      +'<div style="font-size:22px;font-weight:900;line-height:1.25;margin:10px 0 8px;letter-spacing:-.01em">'+C.h+'</div>'
      +'<div style="text-align:left;color:#475467;line-height:1.55;font-size:14.5px;margin-bottom:12px">'
        +'<p style="margin:0 0 7px">'+C.p+'</p><p style="margin:0 0 7px">'+C.a+'</p><p style="margin:0 0 9px;color:#667085;font-style:italic">'+C.r+'</p>'
        +'<div style="background:#F0FAF4;border:1px solid #CDEBD8;border-radius:14px;padding:10px 12px;color:#14532D"><b>'+C.s0+'</b><ul style="margin:6px 0 0;padding-left:18px">'+C.s.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>'
      +'</div>'
      +'<button id="rkgGo" type="button" style="display:block;width:100%;min-height:54px;border:0;border-radius:16px;background:linear-gradient(135deg,#E8333F,#9B0D1B);color:#fff;font:inherit;font-weight:900;font-size:17px;box-shadow:0 10px 22px rgba(200,16,46,.3)">'+(ios?'Lihat cara pasang':window.RKB_notChrome()?'🌐 Buka dalam Chrome untuk pasang':C.cta)+'</button>'
      +'<div style="font-size:12.5px;color:#667085;margin-top:7px">✓ Percuma &nbsp;✓ Tiada yuran pendaftaran</div>'
      +'<div id="rkgHelp" style="background:#FDECEE;border-radius:14px;padding:9px 12px;font-size:12.5px;line-height:1.5;color:#4A0B13;margin-top:12px">'+help+'</div>'
      +('<button id="rkgSkip" type="button" style="'+(hard?'display:none;':'')+'margin-top:12px;width:100%;background:#fff;border:2px solid #D3122A;border-radius:16px;color:#4A0B13;font:inherit;font-weight:800;font-size:15px;min-height:48px">Teruskan di pelayar ›</button>')
      +'</div>';
    document.body.appendChild(g);
    var go=g.querySelector('#rkgGo');
    if(!ios&&window.RKB_notChrome()) g.querySelector('#rkgHelp').innerHTML='Pelayar ini tidak menyokong pemasangan app. Tekan butang di atas untuk buka dalam <b>Google Chrome</b>, kemudian tekan <b>Pasang</b>. Tiada Chrome? Pasang <b>Google Chrome</b> dari Play Store dahulu.';
    go.onclick=function(){ if(!ios&&window.RKB_notChrome()){ window.RKB_openChrome(); return; } dip=dip||window.__dip; if(!dip){ if(sk) sk.style.display=''; /* telefon tidak menawarkan pemasangan: jangan kunci pengguna di luar */ if(window.MRKInstall) MRKInstall.open(); else g.querySelector('#rkgHelp').style.boxShadow='0 0 0 2px #D3122A'; return; } dip.prompt(); (dip.userChoice||Promise.resolve()).then(function(){ dip=window.__dip=null }).catch(function(){}); };
    var sk=g.querySelector('#rkgSkip'); if(sk) sk.onclick=function(){ try{ sessionStorage.setItem('rkb_skip_install','1') }catch(e){} g.remove() };
    window.addEventListener('appinstalled',function(){ g.querySelector('#rkgHelp').innerHTML='✅ Dah dipasang! Tutup halaman ini dan buka app dari skrin utama.'; go.style.display='none'; if(sk) sk.style.display='none' });
  };
  R.customerTabs=function(active){
    function build(){
      if(document.getElementById('rkTabs')) return;
      var h=document.querySelector('.hd')||document.querySelector('header'); if(!h) return;
      var last=''; try{ last=localStorage.getItem('rkb-last')||'' }catch(e){}
      var I=function(d){return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px">'+d+'</svg>'};
      var t=[['tempah',I('<rect x="2" y="7" width="13" height="10" rx="1.5"/><path d="M15 10h4l3 3v4h-7"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/>'),'Tempah','customer.html'],['kedai',I('<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M9 20v-6h6v6"/>'),'Kedai','customer-shop.html'],['jejak',I('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'),'Jejak',last?('customer-track.html?id='+encodeURIComponent(last)):''],['komuniti',I('<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),'Komuniti','komuniti.html'],['akaun',I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),'Profil','akaun.html']];
      if(!document.getElementById('rktS')){ var st=document.createElement('style'); st.id='rktS'; st.textContent='html body .rkt.r5{gap:4px;padding:6px 6px}html body .rkt.r5 a,html body .rkt.r5 .off{flex-direction:column;gap:1px;min-height:50px;font-size:11.5px;padding:3px 2px;border-radius:12px;min-width:0}html body .rkt.r5 a>span,html body .rkt.r5 .off>span{line-height:1}'; document.head.appendChild(st); }
      var n=document.createElement('nav'); n.id='rkTabs'; n.className='rkt r5'; n.setAttribute('aria-label','Navigasi utama');
      n.innerHTML=t.map(function(x){ var on=x[0]===active; return x[3]?'<a href="'+x[3]+'" class="'+(on?'on':'')+'"'+(on?' aria-current="page"':'')+'><span>'+x[1]+'</span>'+x[2]+'</a>':'<span class="off" title="Belum ada tempahan"><span>'+x[1]+'</span>'+x[2]+'</span>' }).join('');
      h.insertAdjacentElement('afterend',n);
      /* Tekan tab halaman semasa: jangan muat semula halaman yang sama — terus ke kandungan utama (cth. Tempah → borang tempahan) */
      var cur=n.querySelector('a.on'); if(cur) cur.addEventListener('click',function(e){ e.preventDefault();
        if(typeof window.RKTabSame==='function'){ try{ window.RKTabSame(); return; }catch(_){} }
        window.scrollTo({top:0,behavior:'smooth'}); });
    }
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
  };
})();

/* ===== Butang terapung "Pasang app" (Pelanggan) — TIDAK memaksa =====
   Pelanggan boleh terus guna di pelayar. Butang kecil di penjuru bawah; tekan → tawaran pasang asli (Android/Chrome)
   atau arahan ringkas (iPhone / Chrome tanpa tawaran). ✕ menyembunyikan selama 7 hari. Tiada butang bila app sudah dipasang. */
(function(){
  var R=window.RKB; if(!R) return;
  var dip=window.__dip||null;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); dip=window.__dip=e; });
  function standalone(){ try{ return ['standalone','fullscreen','minimal-ui'].some(function(m){return matchMedia('(display-mode: '+m+')').matches})||navigator.standalone===true }catch(e){ return false } }
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream, KEY='rkb_fab_x2'; /* x2: dipaparkan semula selepas app dipindah ke folder sendiri (c/ r/ v/ a/) */
  var UA=navigator.userAgent, crios=/CriOS/i.test(UA), inapp=/FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\//i.test(UA);
  var SHR='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  R.installFab=function(appName){
    return; /* diganti mrk-install.js (butang terapung bersatu untuk semua app) */
    if(standalone()) return;
    try{ if(+localStorage.getItem(KEY)>Date.now()) return }catch(e){}
    function build(){
      if(document.getElementById('rkFab')) return;
      var st=document.createElement('style'); st.id='rkFabS';
      st.textContent='#rkFab{position:fixed;right:14px;bottom:calc(var(--fabb,16px) + env(safe-area-inset-bottom));z-index:2400;display:flex;align-items:center;gap:2px;background:#4A0B13;color:#fff;border-radius:999px;box-shadow:0 6px 18px rgba(74,11,19,.28);font:600 13.5px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;transition:bottom .2s,opacity .2s}'
        +'#rkFab button{background:none;border:0;color:inherit;font:inherit;cursor:pointer;min-height:44px}'
        +'#rkFab .go{display:flex;align-items:center;gap:7px;padding:0 6px 0 14px}#rkFab .go svg{width:18px;height:18px}'
        +'#rkFab .x{width:34px;padding:0 10px 0 4px;opacity:.7;font-size:15px}'
        +'#rkFabH{position:fixed;inset:0;z-index:9500;background:rgba(5,12,24,.55);display:flex;align-items:flex-end;justify-content:center}'
        +'#rkFabH .sh{background:#fff;color:#101828;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}'
        +'#rkFabH b.t{display:block;font-size:17px;margin-bottom:6px}#rkFabH ol{margin:10px 0 14px;padding-left:20px;color:#344054}#rkFabH li{margin:4px 0}'
        +'#rkFabH .ok{width:100%;min-height:46px;border:0;border-radius:10px;background:#4A0B13;color:#fff;font:inherit;font-weight:600}';
      document.head.appendChild(st);
      var f=document.createElement('div'); f.id='rkFab'; f.setAttribute('role','group'); f.setAttribute('aria-label','Pasang app');
      f.innerHTML='<button class="go" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>Pasang app</button><button class="x" type="button" aria-label="Sembunyikan butang pasang app">✕</button>';
      document.body.appendChild(f);
      function gone(){ f.remove(); clearInterval(tm); }
      f.querySelector('.x').onclick=function(){ try{ localStorage.setItem(KEY,String(Date.now()+7*864e5)) }catch(e){} gone(); };
      f.querySelector('.go').onclick=function(){
        if(dip){ var d=dip; d.prompt(); (d.userChoice||Promise.resolve()).then(function(c){ dip=window.__dip=null; if(c&&c.outcome==='accepted') gone(); }).catch(function(){}); return; }
        var h=document.createElement('div'); h.id='rkFabH';
        h.innerHTML='<div class="sh" role="dialog" aria-modal="true" aria-label="Cara pasang app"><b class="t">Pasang '+appName+' di telefon</b>Buka terus dari skrin utama, lebih laju dan boleh terima notifikasi order.'
          +(ios&&inapp?'<ol><li>Anda sedang membuka pautan dalam app lain (WhatsApp/Facebook/Instagram). Tekan <b>⋯</b> atau ikon kompas, pilih <b>Buka dalam Safari</b>.</li><li>Di Safari, tekan ikon <b>Kongsi</b> '+SHR+' di bawah skrin.</li><li>Pilih <b>Tambah ke Skrin Utama</b>, kemudian <b>Tambah</b>.</li></ol>'
           :ios?'<ol><li>Tekan ikon <b>Kongsi</b> '+SHR+' '+(crios?'di atas, sebelah alamat (Chrome)':'di bawah skrin (Safari)')+'.</li><li>Skrol ke bawah, pilih <b>Tambah ke Skrin Utama</b>.</li><li>Tekan <b>Tambah</b>. Ikon MYRIDERKU muncul di skrin utama.</li></ol><small style="color:#667085">Notifikasi pesanan di iPhone berfungsi selepas app ditambah ke Skrin Utama (iOS 16.4 ke atas).</small>'
               :'<ol><li>Tekan menu <b>⋮</b> di penjuru atas Chrome.</li><li>Pilih <b>Pasang app</b> atau <b>Tambah ke skrin utama</b>.</li></ol>')
          +'<button class="ok" type="button">Faham</button></div>';
        h.onclick=function(e){ if(e.target===h||e.target.classList.contains('ok')) h.remove(); };
        document.body.appendChild(h);
      };
      window.addEventListener('appinstalled',gone);
      // Elak menutup bar/butang tetap di bawah skrin (cth butang Tempah atau navigasi bawah)
      function place(){ var y=innerHeight-4, el=document.elementFromPoint(innerWidth/2,y), off=16;
        for(var e=el;e&&e!==document.body;e=e.parentElement){ if(e===f) break; var p=getComputedStyle(e).position; if(p==='fixed'||p==='sticky'){ var r=e.getBoundingClientRect(); if(r.bottom>=innerHeight-6&&r.height<innerHeight*.5){ off=Math.round(innerHeight-r.top+12); } break; } }
        f.style.setProperty('--fabb',off+'px'); }
      place(); var tm=setInterval(place,1200); addEventListener('resize',place);
    }
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',build); else build();
  };
})();

/* ===== Simpan QR bayaran ke galeri (pelanggan bayar guna telefon yang sama) =====
   Butang [data-sqr] mengambil <img> QR terdekat sebelum butang. */
(function(){
  if(window.__mrkSqr) return; window.__mrkSqr=1;
  var st=document.createElement('style'); st.textContent='.mrk-sqr{display:block;width:100%;max-width:280px;margin:10px auto 4px;min-height:46px;border:0;border-radius:12px;background:#D3122A;color:#fff;font-weight:800;font-size:15px;cursor:pointer}.mrk-sqr:disabled{opacity:.7}.mrk-sqrn{font-size:12.5px;line-height:1.45;text-align:center;opacity:.85;margin:0 auto 6px;max-width:320px}';
  (document.head||document.documentElement).appendChild(st);
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-sqr]'); if(!b) return; e.preventDefault();
    var box=b.parentNode, im=null, n=b.previousElementSibling;
    while(n&&!im){ im=n.tagName==='IMG'?n:(n.querySelector&&n.querySelector('img')); n=n.previousElementSibling; }
    if(!im&&box) im=box.querySelector('img'); if(!im||!im.src) return;
    var url=im.src, nm='QR-MYRIDERKU.png', old=b.textContent; b.disabled=true; b.textContent='⏳ Menyimpan…';
    var done=function(ok){ b.disabled=false; b.textContent=ok?'✓ QR disimpan — buka app bank → Scan → 🖼️ Galeri':'Tekan lama gambar QR → Simpan imej'; };
    fetch(url).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(bl){
      var f=null; try{ f=new File([bl],nm,{type:bl.type||'image/png'}); }catch(_){}
      if(f&&navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad/i.test(navigator.userAgent)) return navigator.share({files:[f],title:'QR MYRIDERKU'}).then(function(){done(true)},function(){done(false)});
      var u=URL.createObjectURL(bl), a=document.createElement('a'); a.href=u; a.download=nm; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(u)},4000); done(true);
    }).catch(function(){ done(false); });
  });
})();
