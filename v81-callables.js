/* MYRIDERKU V93 callable bridge (tahan ralat). Selamat dimuat dua kali.
   V93: tambah 5 pemetaan yang dipanggil halaman tetapi hilang (marketplace, batal, bukti, lokasi)
   serta Pembimbing, bayaran Billplz, pengeluaran dan panel Admin kewangan. */
(function(g){
  if (g.MYRIDERKU_V81 && g.MYRIDERKU_V81.__v93) return;
  var names={
    startWhatsAppOtp:['startWhatsAppOtp',function(phone){return {phone:phone}}],
    verifyWhatsAppOtp:['verifyWhatsAppOtp',function(phone,otp){return {phone:phone,otp:otp}}],
    getCustomerSession:['getCustomerSession',function(){return undefined}],
    saveCustomerProfile:['saveCustomerProfile',function(name,address,phone){return {name:name,address:address,phone:phone||''}}],
    adminListCustomers:['adminListCustomers',function(){return undefined}],
    adminSetCustomerBlocked:['adminSetCustomerBlocked',function(uid,blocked,reason){return {uid:uid,blocked:blocked,reason:reason||''}}],
    adminSetCustomerProfile:['adminSetCustomerProfile',function(d){return d||{}}],
    fotoProfil:['fotoProfil',function(op,d){var o=d||{};o.op=op||'status';return o}],
    createOrder:['createCustomerOrder',function(p){return p}],
    acceptOrder:['acceptOrder',function(orderId){return {orderId:orderId}}],
    listRiderOrders:['listRiderOrders',function(){return undefined}],
    riderStatus:['riderUpdateOrderStatus',function(orderId,action,extra){return Object.assign({orderId:orderId,action:action},extra||{})}],
    riderArrival:['riderMarkArrival',function(orderId,kind){return {orderId:orderId,kind:kind}}],
    riderCashIssue:['riderCashIssue',function(orderId,note,loc){return {orderId:orderId,note:note||'',lat:loc?loc.lat:null,lng:loc?loc.lng:null}}],
    vendorStatus:['updateVendorOrderStatus',function(orderId,action,prep,reason){return {orderId:orderId,action:action,prepMinutes:prep||0,reason:reason||''}}],
    imgSign:['productImageSign',function(itemId){return {itemId:itemId}}],
    imgSet:['productImagesSet',function(itemId,keep,add){return {itemId:itemId,keep:keep||[],add:add||[]}}],
    adminImageStatus:['adminImageStatus',function(refresh){return {refresh:!!refresh}}],
    vendorCheck:['updateVendorOrderStatus',function(orderId,item,on){return {orderId:orderId,action:'check',item:item,on:on!==false}}],
    adminWallet:['adminAdjustRiderWallet',function(riderUid,amount,note,x){return Object.assign({riderUid:riderUid,amount:amount,note:note||'',reqId:Date.now().toString(36)+Math.random().toString(36).slice(2,10)},x||{})}],
    customerReceipt:['customerConfirmReceipt',function(orderId,value,message){return {orderId:orderId,value:value,message:message||''}}],
    vendorSetCover:['vendorSetCover',function(image){return image?{image:image}:{remove:true}}],
    rateOrder:['rateOrder',function(vendorUid,orderId,stars,comment){return {vendorUid:vendorUid,orderId:orderId,stars:stars,comment:comment||''}}],
    adminRebuildShopRatings:['adminRebuildShopRatings',function(){return {}}],
    chatSend:['chatSend',function(orderId,text){return {orderId:orderId,text:text}}],
    chatFetch:['chatFetch',function(orderId,since){return {orderId:orderId,since:since||0}}],
    listCustomerOrders:['listCustomerOrders',function(d){return d||undefined}],
    customerCancelOrder:['customerCancelOrder',function(orderId){return {orderId:orderId}}],
    createMarketplaceOrder:['createMarketplaceOrder',function(p){return p}],
    cancelMarketplaceOrder:['cancelMarketplaceOrder',function(vendorUid,orderId){return {vendorUid:vendorUid,orderId:orderId}}],
    tanyaKedai:['tanyaKedai',function(d){return d}],
    samaran:['samaran',function(d){return d||{}}],
    riderSaveProof:['riderSaveProof',function(orderId,kind,image){return {orderId:orderId,kind:kind,image:image}}],
    riderLocation:['riderPublishLocation',function(orderId,loc){return {orderId:orderId,loc:loc}}],
    riderDecline:['riderDeclineOrder',function(orderId){return {orderId:orderId}}],
    pembimbingMe:['pembimbingMe',function(){return undefined}],
    pembimbingClaim:['pembimbingClaim',function(code,deviceId){return {code:code,deviceId:deviceId||''}}],
    affVideo:['affVideo',function(op,d){var o=d||{};o.op=op;return o}],
    affiliateProducts:['affiliateProducts',function(){return {}}],
    pembimbingDevice:['pembimbingDevice',function(deviceId,ua){return {deviceId:deviceId,ua:ua||null}}],
    pembimbingDashboard:['pembimbingDashboard',function(){return undefined}],
    trackShare:['trackShareCreate',function(orderId){return {orderId:orderId}}],
    paymentCreate:['paymentCreate',function(p){return p}],
    paymentStatus:['paymentStatus',function(payId){return {payId:payId}}],
    withdrawRequest:['withdrawRequest',function(p){return p}],
    bankGet:['bankGet',function(){return {}}],
    bankSave:['bankSave',function(p){return p}],
    adminBankList:['adminBankList',function(status){return {status:status||'pending'}}],
    adminBankReview:['adminBankReview',function(uid,action,note,updatedAt){return {uid:uid,action:action,note:note||'',updatedAt:updatedAt||''}}],
    // Bayar Dahulu (Transfer / DuitNow QR) + pengesahan Pasukan Pengesahan — nama & susunan argumen serasi dengan LIVE K1
    customerGetPayment:['customerGetPayment',function(orderId,vendorUid){var d={orderId:orderId};if(vendorUid)d.vendorUid=vendorUid;return d}],
    submitPaymentProof:['submitPaymentProof',function(orderId,image,reference,vendorUid){var d={orderId:orderId,image:image,reference:reference||''};if(vendorUid)d.vendorUid=vendorUid;return d}],
    adminListPendingPayments:['adminListPendingPayments',function(){return {}}],
    adminGetPaymentProof:['adminGetPaymentProof',function(orderId){return {orderId:orderId}}],
    adminVerifyPayment:['adminVerifyManualPayment',function(orderId,reference,amount,vendorUid,sebab){var d={orderId:orderId,reference:reference,amount:amount};if(vendorUid)d.vendorUid=vendorUid;if(sebab)d.sebab=sebab;return d}],
    adminRejectPaymentProof:['adminRejectPaymentProof',function(orderId,reason,vendorUid){var d={orderId:orderId,reason:reason};if(vendorUid)d.vendorUid=vendorUid;return d}],
    adminSavePaymentSettings:['adminSavePaymentSettings',function(d){return d}],
    adminListRewards:['adminListRewards',function(p){return p||{}}],
    adminAffiliates:['adminAffiliates',function(p){return p||{}}],
    adminReviewReward:['adminReviewReward',function(entryId,approve,note){return {entryId:entryId,approve:!!approve,note:note||''}}],
    adminResolveFlag:['adminResolveFlag',function(flagId,release){return {flagId:flagId,release:!!release}}],
    adminApplyLedger:['adminApplyLedger',function(p){return p}],
    adminLedgerSummary:['adminLedgerSummary',function(p){return p||{}}],
    adminSettleOrder:['adminSettleOrder',function(p){return p}],
    adminReconcilePayments:['adminReconcilePayments',function(payId){return payId?{payId:payId}:{}}],
    adminKewangan:['adminKewangan',function(op,d){return Object.assign({op:op},d||{})}],
    adminPerkeso:['adminPerkeso',function(op,d){return Object.assign({op:op},d||{})}],
    perkesoSaya:['perkesoSaya',function(t){return t?{tahun:String(t)}:{}}],
    adminBayarKedai:['adminBayarKedai',function(d){return d||{}}],
    adminPulangAduan:['adminPulangAduan',function(op,d){return Object.assign({op:op},d||{})}],
    adminOverview:['adminOverview',function(){return {}}],
    adminTransactions:['adminTransactions',function(p){return p||{}}],
    adminAuditLog:['adminAuditLog',function(){return {}}],
    adminPaymentRefunds:['adminPaymentRefunds',function(){return {}}],
    adminPaymentRefund:['adminPaymentRefund',function(payId,amount,reference,x){return Object.assign({payId:payId,amount:amount,reference:reference},x||{})}],
    perfMe:['perfMe',function(role){return {role:role||''}}],
    perfBoard:['perfBoard',function(role,period){return {role:role,period:period}}],
    adminPerfConfig:['adminPerfConfig',function(p){return p||{}}],
    aiStatus:['aiStatus',function(role){return {role:role||'customer'}}],
    dutaBoard:['dutaBoard',function(){return {}}],
    sosRider:['sosRider',function(d){return d||{}}],
    waPeti:['waPeti',function(op,d){var o=d||{};o.op=op;return o}],
    jemputDekat:['jemputDekat',function(op,d){var o=d||{};o.op=op;return o}],
    tongSampah:['tongSampah',function(op,d){return Object.assign({op:op},d||{})}],
    sahNombor:['sahNombor',function(op,phone){return phone?{op:op,phone:phone}:{op:op}}],
    masukWa:['masukWa',function(op,t){return {op:op,t:t}}],
    waSambung:['waSambung',function(orderId,w,v){return v?{orderId:orderId,w:w,v:v}:{orderId:orderId,w:w}}],
    peringatan:['peringatan',function(op,d){var o=d||{};o.op=op;return o}],
    dutaTerimaKasih:['dutaTerimaKasih',function(op,d){var o=d||{};o.op=op;return o}],
    aiAsk:['aiAsk',function(role,message,history,mode){return {role:role||'customer',message:message,history:history||[],mode:mode||null}}],
    adminAiConfig:['adminAiConfig',function(set){return set?{set:set}:{}}],
    adminAiUsage:['adminAiUsage',function(){return {}}],
    featureFlags:['featureFlags',function(){return {}}],
    social:['social',function(op,d){var o=d||{};o.op=op;return o}],
    grow:['grow',function(op,d){var o=d||{};o.op=op;return o}],
    adminGrow:['adminGrow',function(op,d){var o=d||{};o.op=op;return o}],
    hebahan:['hebahan',function(op,d){var o=d||{};o.op=op;return o}],
    adminHebahan:['adminHebahan',function(op,d){var o=d||{};o.op=op;return o}],
    support:['support',function(op,d){var o=d||{};o.op=op;return o}],
    adminSupport:['adminSupport',function(op,d){var o=d||{};o.op=op;return o}],
    pushConfig:['pushConfig',function(){return {}}],
    pushRegister:['pushRegister',function(role,token){return {role:role||'customer',token:token}}],
    pushOrder:['pushRegister',function(orderId,token){return {orderId:orderId,token:token}}],
    vendorBaharu:['vendorBaharu',function(){return {}}],
    pushUnregister:['pushUnregister',function(token){return {token:token}}],
    adminPush:['adminPush',function(op,d){var o=d||{};o.op=op||'status';return o}],
    adminSocial:['adminSocial',function(op,d){var o=d||{};o.op=op;return o}],
    adminImgRetention:['adminImgRetention',function(op,d){var o=d||{};o.op=op||'get';return o}],
    kyc:['kyc',function(op,d){var o=d||{};o.op=op;return o}],
    semangat:['semangat',function(op,d){var o=d||{};o.op=op;return o}],
    garaj:['garaj',function(op,d){var o=d||{};o.op=op;return o}],
    akademi:['akademi',function(op,d){var o=d||{};o.op=op;return o}],
    flash:['flash',function(op,d){var o=d||{};o.op=op;return o}],
    pasar:['pasar',function(op,d){var o=d||{};o.op=op;return o}],
    voucher:['voucher',function(op,d){var o=d||{};o.op=op;return o}],
    troli:['troli',function(op,d){var o=d||{};o.op=op;return o}],
    grup:['grup',function(op,d){var o=d||{};o.op=op;return o}],
    wrapped:['wrapped',function(d){return d||{}}],
    ulang:['ulang',function(op,d){var o=d||{};o.op=op;return o}],
    gerai:['gerai',function(op,d){var o=d||{};o.op=op;return o}],
    adminKpi:['adminKpi',function(d){return d||{}}],
    adminGoogle:['adminGoogle',function(op,d){var o=d||{};o.op=op;return o}],
    rumah:['rumah',function(op,d){var o=d||{};o.op=op;return o}],
    jadual:['jadual',function(op,d){var o=d||{};o.op=op;return o}],
    petaRider:['petaRider',function(d){return d||{}}],
    katering:['katering',function(op,d){var o=d||{};o.op=op;return o}],hot:['hot',function(op,d){var o=d||{};o.op=op;return o}],tuntutan:['tuntutan',function(op,d){var o=d||{};o.op=op;return o}],kadCop:['kadCop',function(op,d){var o=d||{};o.op=op;return o}],siaranKedai:['siaranKedai',function(op,d){var o=d||{};o.op=op;return o}],bilaBuka:['bilaBuka',function(op,d){var o=d||{};o.op=op;return o}],
berita:['berita',function(op,d){var o=d||{};o.op=op;return o}],pinSalah:['pinSalah',function(op,d){var o=d||{};o.op=op;return o}],kedaiDelyva:['kedaiDelyva',function(op,d){var o=d||{};o.op=op;return o}],kedaiPos:['kedaiPos',function(op,d){var o=d||{};o.op=op;return o}],yakin:['yakin',function(op,d){var o=d||{};o.op=op;return o}],solat:['solat',function(op,d){var o=d||{};o.op=op;return o}],rajaJemput:['rajaJemput',function(op,d){var o=d||{};o.op=op;return o}],bajet:['bajet',function(op,d){var o=d||{};o.op=op;return o}],riderKegemaran:['riderKegemaran',function(op,d){var o=d||{};o.op=op;return o}],kedaiSibuk:['kedaiSibuk',function(op,d){var o=d||{};o.op=op;return o}],resit:['resit',function(op,d){var o=d||{};o.op=op;return o}],petunjuk:['petunjuk',function(op,d){var o=d||{};o.op=op;return o}],nilaiRider:['nilaiRider',function(op,d){var o=d||{};o.op=op;return o}],mainan:['mainan',function(op,d){var o=d||{};o.op=op;return o}],masaSedia:['masaSedia',function(){return {}}],rehatKedai:['rehatKedai',function(op,d){var o=d||{};o.op=op;return o}],kegemaran:['kegemaran',function(op,d){var o=d||{};o.op=op;return o}],kongsiSyif:['kongsiSyif',function(op,d){var o=d||{};o.op=op;return o}],jagaMotor:['jagaMotor',function(op,d){var o=d||{};o.op=op;return o}],jawapanKedai:['jawapanKedai',function(op,d){var o=d||{};o.op=op;return o}],tanpaPlastik:['tanpaPlastik',function(){return {}}],akademiVendor:['akademiVendor',function(op,d){var o=d||{};o.op=op;return o}],penandaAras:['penandaAras',function(){return {}}],selamatPulang:['selamatPulang',function(op,d){var o=d||{};o.op=op;return o}],ramalanSibuk:['ramalanSibuk',function(d){return d||{}}],pelanMakan:['pelanMakan',function(op,d){var o=d||{};o.op=op;return o}],pencapaian:['pencapaian',function(){return {}}],percaya:['percaya',function(op,d){var o=d||{};o.op=op;return o}],kadQr:['kadQr',function(d){return d||{}}],pantas:['pantas',function(op,d){var o=d||{};o.op=op;return o}],untukAnda:['untukAnda',function(op,d){var o=d||{};o.op=op;return o}],laporanVendor:['laporanVendor',function(op,d){var o=d||{};o.op=op;return o}],riderStandby:['riderStandby',function(op,d){var o=d||{};o.op=op;return o}],waktuNiaga:['waktuNiaga',function(op,d){var o=d||{};o.op=op;return o}],bandar:['bandar',function(op,d){var o=d||{};o.op=op;return o}],penjaga:['penjaga',function(op,d){var o=d||{};o.op=op;return o}],bukti:['bukti',function(op,d){var o=d||{};o.op=op;return o}],kedaiPro:['kedaiPro',function(op,d){var o=d||{};o.op=op;return o}],hantar:['hantar',function(op,d){var o=d||{};o.op=op;return o}],borong:['borong',function(op,d){var o=d||{};o.op=op;return o}],tolong:['tolong',function(op,d){var o=d||{};o.op=op;return o}],vip:['vip',function(op,d){var o=d||{};o.op=op;return o}],titik:['titik',function(op,d){var o=d||{};o.op=op;return o}],servis:['servis',function(op,d){var o=d||{};o.op=op;return o}],cadangan:['cadangan',function(op,d){var o=d||{};o.op=op;return o}],sumbang:['sumbang',function(op,d){var o=d||{};o.op=op;return o}],riderAktif:['riderAktif',function(op,d){var o=d||{};o.op=op;return o}],cabutan:['cabutan',function(op,d){var o=d||{};o.op=op;return o}],kualiti:['kualiti',function(op,d){var o=d||{};o.op=op;return o}],ebaucar:['ebaucar',function(op,d){var o=d||{};o.op=op;return o}],beramai:['beramai',function(op,d){var o=d||{};o.op=op;return o}],langganan:['langganan',function(op,d){var o=d||{};o.op=op;return o}],jana:['jana',function(op,d){var o=d||{};o.op=op;return o}],
    riderOsStatus:['riderOsStatus',function(){return {}}],
    riderSetUi:['riderSetUi',function(ui){return {ui:ui}}],
    waktuOperasi:['waktuOperasi',function(op,d){var o=d||{};o.op=op||'status';return o}],
    tempahJadual:['tempahJadual',function(op,d){var o=d||{};o.op=op||'info';return o}],
    padanBayar:['padanBayar',function(op,d){var o=d||{};o.op=op||'info';return o}],
    adminRiderOs:['adminRiderOs',function(op,d){var o=d||{};o.op=op||'get';return o}],
    adminFeatureFlags:['adminFeatureFlags',function(k,on,confirm){return k?{set:(function(o){o[k]=!!on;return o})({}),confirm:confirm||''}:{}}],
    adminReviewWithdrawal:['adminReviewWithdrawal',function(id,action,note,reference){return {id:id,action:action,note:note||'',reference:reference||''}}]
  };
  var fns=null;
  /* API Vercel (RKB_CFG.apiUrl ditetapkan): panggilan melalui fetch ke <apiUrl>/api/call?fn=<nama> dengan token Firebase.
     Format ralat sama seperti SDK (e.code = 'functions/<kod>'), jadi halaman tidak perlu tahu backend mana digunakan. */
  function apiBase(){ return String((g.RKB_CFG&&g.RKB_CFG.apiUrl)||'').replace(/\/$/,''); }
  function fetchFns(base){
    var m=/\/(admin|rider|vendor)(\.html)?\/?$/.exec(location.pathname), role=g.MYRIDERKU_ROLE||(m?m[1]:null), app;
    try{ app=role?g.firebase.app(role):g.firebase.app(); }catch(e){ app=g.firebase.app(); }
    return {httpsCallable:function(name){ return function(data){
      var u=app.auth&&app.auth().currentUser;
      return (u?u.getIdToken():Promise.resolve(null)).then(function(tok){
        var h={'Content-Type':'application/json'}; if(tok) h.Authorization='Bearer '+tok;
        return fetch(base+'/api/call?fn='+encodeURIComponent(name),{method:'POST',headers:h,body:JSON.stringify({data:data===undefined?null:data})});
      }).then(function(r){ return r.json().catch(function(){return {}}).then(function(j){
        if(!r.ok||(j&&j.error)){ var er=new Error((j&&j.error&&j.error.message)||('HTTP '+r.status)); er.code='functions/'+((j&&j.error&&j.error.code)||'internal'); er.details=j&&j.error&&j.error.details; g.MRKRalatAPI=er.message; throw er; }
        return {data:j.result};
      }); }, function(e){ var er=new Error('Sambungan ke pelayan MYRIDERKU gagal. Semak internet dan cuba lagi.'); er.code='functions/unavailable'; throw er; });
    }; }};
  }
  function getFns(){
    if(fns) return fns;
    var base=apiBase(); if(base) return (fns=fetchFns(base));
    if(!g.firebase||!g.firebase.functions) throw new Error('Perkhidmatan Firebase Functions belum dimuat. Muat semula halaman.');
    var m=/\/(admin|rider|vendor)(\.html)?\/?$/.exec(location.pathname), role=g.MYRIDERKU_ROLE||(m?m[1]:null), app;
    try{ app=role?g.firebase.app(role):g.firebase.app(); }catch(e){ app=g.firebase.app(); }
    fns=app.functions('asia-southeast1');
    /* SDK Functions 10.x cuba mendapatkan token Messaging pada SETIAP panggilan bila kebenaran notifikasi diberi; jika
       service worker lalai gagal didaftar, janji yang ditolak terlepas dari try/catch SDK dan panggilan (tempahan, wallet…)
       turut gagal. Backend MYRIDERKU tidak menggunakan token itu (push didaftar melalui pushRegister), jadi ia dimatikan. */
    try{ var cp=fns._delegate&&fns._delegate.contextProvider; if(cp&&typeof cp.getMessagingToken==='function') cp.getMessagingToken=function(){ return Promise.resolve(undefined); }; }catch(e){}
    return fns;
  }
  var api={__v87:true,__v93:true};
  /* URL fungsi HTTP (cth. gambar kedai). MYRIDERKU_FN_BASE boleh ditetapkan untuk emulator. */
  api.fnUrl=function(name){ var ab=apiBase(); if(ab) return ab+'/api/req/'+name; var b=g.MYRIDERKU_FN_BASE; if(!b){ var p=(g.RKB_CFG&&g.RKB_CFG.firebase&&g.RKB_CFG.firebase.projectId)||'riderkb-fe7e1'; b='https://asia-southeast1-'+p+'.cloudfunctions.net/'; } return b+name; };
  /* Anti tekan berulang (semua app): butang yang baru ditekan dikunci sehingga pelayan menjawab, dan panggilan
     yang SAMA (nama + data) semasa masih berjalan tidak dihantar dua kali — ia berkongsi jawapan yang sama. */
  var lastBtn=null, lastAt=0, inflight={};
  try{ g.document&&g.document.addEventListener('click',function(e){ var b=e.target&&e.target.closest&&e.target.closest('button,a.btn,[role="button"]'); if(b){ lastBtn=b; lastAt=Date.now(); } },true); }catch(e){}
  function lockBtn(){
    var b=lastBtn; if(!b||Date.now()-lastAt>1500||!b.isConnected) return function(){};
    if(b.tagName==='BUTTON'){ if(b.disabled) return function(){}; b.disabled=true; b.setAttribute('aria-busy','true'); return function(){ b.removeAttribute('aria-busy'); b.disabled=false; }; }
    if(b.getAttribute('aria-disabled')==='true') return function(){};
    b.setAttribute('aria-disabled','true'); return function(){ b.removeAttribute('aria-disabled'); };
  }
  Object.keys(names).forEach(function(k){
    api[k]=function(){
      var a=arguments, spec=names[k];
      try{
        var c=getFns().httpsCallable(spec[0]), d=spec[1].apply(null,a), key;
        try{ key=spec[0]+'|'+JSON.stringify(d===undefined?null:d); }catch(e){ key=null; }
        if(key&&inflight[key]) return inflight[key];
        var undo=lockBtn(), p=(d===undefined?c():c(d));
        var done=function(){ if(key) delete inflight[key]; undo(); };
        p.then(done,done);
        if(key) inflight[key]=p;
        return p;
      }catch(e){ return Promise.reject(e); }
    };
  });
  g.MYRIDERKU_V81=api;
  /* V93 Pembimbing: tangkap ?ref=KOD dan tuntut sekali selepas log masuk (atribusi automatik).
     Backend mengesahkan semua syarat (sekali sahaja, 7 hari, bukan diri sendiri, anti-fraud). */
  try{
    var q=/[?&]ref=([A-Za-z0-9]{4,16})/.exec(location.search);
    if(q) localStorage.setItem('mrk_ref',q[1].toUpperCase());
    var dev=localStorage.getItem('mrk_dev');
    if(!dev){ var b=new Uint8Array(12); (g.crypto||{}).getRandomValues&&g.crypto.getRandomValues(b); dev='d'+Array.prototype.map.call(b,function(x){return (x%36).toString(36)}).join(''); localStorage.setItem('mrk_dev',dev); }
    var hook=function(){
      var fb; try{ var m2=/\/(admin|rider|vendor)(\.html)?\/?$/.exec(location.pathname), r=g.MYRIDERKU_ROLE||(m2?m2[1]:null); fb=r?g.firebase.app(r):g.firebase.app(); }catch(e){ return; }
      if(!fb.auth) return;
      fb.auth().onAuthStateChanged(function(u){
        if(!u){ if(r!=='admin'&&g.MRKRef) g.MRKRef.lupa(r); return; }
        var kodku=g.MRKRef?g.MRKRef.untuk(u.uid):'';   /* 🔗 kod Affiliate sendiri → dipasang pada setiap pautan yang dikongsi */
        var siap=kodku||u.isAnonymous||!g.MRKRef||r==='admin'?Promise.resolve(kodku):api.pembimbingMe().then(function(r){ var c=String(r&&r.data&&r.data.code||''); g.MRKRef.set(u.uid,c,r); return c; }).catch(function(){ return ''; });
        var dk='mrk_dev2_'+u.uid;   /* v2: turut hantar model telefon (sekali bagi setiap akaun di setiap peranti) */
        if(!localStorage.getItem(dk)){ var go=function(ua){ api.pembimbingDevice(dev,ua).then(function(){ localStorage.setItem(dk,'1') }).catch(function(){}); }, nav=g.navigator||{}, uad=nav.userAgentData;
          if(uad&&uad.getHighEntropyValues) uad.getHighEntropyValues(['model','platformVersion']).then(function(h){ go(((h.platform||'')+' '+(h.platformVersion||'')+'; '+(h.model||'')).trim()); },function(){ go(nav.userAgent); }); else go(nav.userAgent); }
        var code=localStorage.getItem('mrk_ref'); if(!code) return;
        siap.then(function(sendiri){ if(sendiri&&sendiri===code){ localStorage.removeItem('mrk_ref'); return; }   /* buka pautan sendiri: bukan cubaan menipu */
        api.pembimbingClaim(code,dev).then(function(){ localStorage.removeItem('mrk_ref'); try{ g.dispatchEvent(new CustomEvent('mrk-ref-claimed',{detail:{code:code}})) }catch(e){} }).catch(function(e){
          var c=String(e&&e.code||''); if(/already-exists|failed-precondition|invalid-argument|not-found|permission-denied/.test(c)) localStorage.removeItem('mrk_ref');
        }); });
      });
    };
    if(g.firebase&&g.firebase.apps&&g.firebase.apps.length) setTimeout(hook,0); else g.addEventListener('load',hook);
  }catch(e){}
})(window);
