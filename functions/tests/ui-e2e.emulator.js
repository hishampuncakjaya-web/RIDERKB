/* Jalankan (dari folder emulator yang firebase.json-nya menunjuk ke functions/):
   FIREBASE_SDK_DIR=<node_modules/firebase/> firebase emulators:exec --only auth,database,functions --project demo-myriderku "node functions/tests/ui-e2e.emulator.js" */
/* E2E pelayar V93 pada emulator (Auth+RTDB+Functions). Projek demo-myriderku — tiada sambungan produksi. */
const http=require('http'),fs=require('fs'),path=require('path');
require('./_buka-laci');
const { chromium } = require('playwright');
const ROOT=process.env.ROOT||require('path').join(__dirname,'..','..'), FB=process.env.FIREBASE_SDK_DIR||require('path').dirname(require.resolve('firebase/package.json'))+'/';
const NS='demo-myriderku', PROJ='demo-myriderku', ADMIN_EMAIL='mnhzuan@gmail.com';

/* Stub Cloudinary tempatan (port 8091) untuk ujian UI gambar produk — mengesahkan tandatangan SHA-1 seperti Cloudinary sebenar.
   Cloudinary sebenar tidak boleh dihubungi dari persekitaran ujian; muat naik ke akaun Cloudinary sebenar perlu diuji selepas konfigurasi. */
const CLD_SECRET='rahsiaUjianCloudinary_JANGAN_BOCOR', CLD_KEY='123456789012345', CLD_NAME='myriderku-ujian';
const CLD={store:{},destroyed:[],failNext:0,uploads:0};
const cldSig=(p)=>require('crypto').createHash('sha1').update(Object.keys(p).sort().map(k=>k+'='+p[k]).join('&')+CLD_SECRET).digest('hex');
http.createServer((q,s)=>{const ch=[];q.on('data',c=>ch.push(c));q.on('end',()=>{const body=Buffer.concat(ch),u=new URL(q.url,'http://x'),J=(st,o)=>{s.writeHead(st,{'content-type':'application/json','access-control-allow-origin':'*'});s.end(JSON.stringify(o))};
  const authOk=q.headers.authorization==='Basic '+Buffer.from(CLD_KEY+':'+CLD_SECRET).toString('base64'), pre='/v1_1/'+CLD_NAME+'/';
  if(q.method==='OPTIONS'){s.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST'});return s.end()}
  if(!u.pathname.startsWith(pre)) return J(404,{error:{message:'cloud'}});
  const rest=u.pathname.slice(pre.length);
  if(rest==='image/upload'&&q.method==='POST'&&/x-www-form-urlencoded/.test(q.headers['content-type']||'')){   // muat naik oleh PELAYAN (resit/QR Bayar Dahulu)
    const f=Object.fromEntries(new URLSearchParams(body.toString())), {file,api_key,signature,...sg}=f;
    if(api_key!==CLD_KEY||cldSig(sg)!==signature) return J(401,{error:{message:'Invalid Signature'}});
    const m=/^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(file||''); if(!m) return J(400,{error:{message:'file'}});
    const pid=sg.folder+'/'+sg.public_id, fmt=m[1]==='jpeg'?'jpg':m[1], type=sg.type||'upload'; CLD.srvUploads=(CLD.srvUploads||0)+1;
    CLD.store[pid]={public_id:pid,format:fmt,type,bytes:m[2].length,secure_url:'https://res.cloudinary.com/'+CLD_NAME+'/image/'+type+'/v1700000000/'+pid+'.'+fmt,data:Buffer.from(m[2],'base64'),mime:'image/'+m[1]};
    const r=Object.assign({},CLD.store[pid]);delete r.data;delete r.mime;return J(200,r)}
  if(rest==='image/download'&&q.method==='GET'){   // pautan muat turun bertandatangan untuk aset peribadi
    const {api_key,signature,...sg}=Object.fromEntries(u.searchParams), r=CLD.store[sg.public_id];
    if(api_key!==CLD_KEY||cldSig(sg)!==signature||+sg.expires_at<Date.now()/1000) return J(401,{error:{message:'Invalid Signature'}});
    if(!r||r.type!=='authenticated') return J(404,{});
    s.writeHead(200,{'content-type':r.mime,'access-control-allow-origin':'*'}); return s.end(r.data)}
  if(rest==='image/upload'&&q.method==='POST'){
    if(CLD.failNext>0){CLD.failNext--;return q.socket.destroy()}          // simulasi internet terputus semasa muat naik
    const b='--'+/boundary=(.+)$/.exec(q.headers['content-type'])[1], f={}; let file=null;
    body.toString('latin1').split(b).forEach(part=>{const m=/name="([^"]+)"(?:; filename="[^"]*")?\r\n(?:Content-Type: [^\r]+\r\n)?\r\n([\s\S]*)\r\n$/.exec(part);if(!m)return;if(/filename=/.test(part))file=Buffer.from(m[2],'latin1');else f[m[1]]=m[2]});
    if(f.api_key!==CLD_KEY||cldSig({allowed_formats:f.allowed_formats,folder:f.folder,public_id:f.public_id,timestamp:f.timestamp})!==f.signature) return J(401,{error:{message:'Invalid Signature'}});
    const fmt=file&&file.slice(8,12).toString()==='WEBP'?'webp':file&&file[0]===0xFF&&file[1]===0xD8?'jpg':file&&file[0]===0x89?'png':'lain';
    if(!f.allowed_formats.split(',').includes(fmt)) return J(400,{error:{message:'Image format not allowed'}});
    const pid=f.folder+'/'+f.public_id; CLD.uploads++;
    CLD.store[pid]={public_id:pid,format:fmt,bytes:file.length,secure_url:'https://res.cloudinary.com/'+CLD_NAME+'/image/upload/v1700000000/'+pid+'.'+fmt,data:file};
    const r=Object.assign({},CLD.store[pid]);delete r.data;return J(200,r)}
  if(rest==='ping') return authOk?J(200,{status:'ok'}):J(401,{error:{message:'Invalid api_key or api_secret'}});
  if(rest==='usage') return authOk?J(200,{plan:'Free',credits:{usage:1,limit:25,used_percent:4}}):J(401,{});
  if(rest.startsWith('resources/image/upload/')){if(!authOk)return J(401,{});const r=CLD.store[decodeURIComponent(rest.slice(23))];if(!r)return J(404,{error:{message:'not found'}});const o=Object.assign({},r);delete o.data;return J(200,o)}
  if(rest==='image/destroy'){const p=new URLSearchParams(body.toString()),pid=p.get('public_id');if(p.get('signature')!==cldSig({public_id:pid,timestamp:p.get('timestamp')}))return J(401,{});CLD.destroyed.push(pid);const had=!!CLD.store[pid];delete CLD.store[pid];return J(200,{result:had?'ok':'not found'})}
  J(404,{})})}).listen(8091);
function makePng(w,h,rgb){const z=require('zlib'),crc=b=>{let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}c=0xFFFFFFFF;for(const x of b)c=t[(c^x)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
  const chunk=(ty,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(ty),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;const row=Buffer.alloc(1+w*3);for(let x=0;x<w;x++){row[1+x*3]=rgb[0];row[2+x*3]=(rgb[1]+x)&255;row[3+x*3]=rgb[2]}
  const raw=Buffer.concat(Array.from({length:h},()=>row));return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const HAL=[]; const R=[]; let DBG=async()=>''; const T=async(n,f)=>{try{await f();R.push(['PASS',n]); console.log('[lulus] '+n.slice(0,60))}catch(e){ console.log('[GAGAL] '+n.slice(0,60)+' :: '+String(e&&e.stack||e).replace(/\n/g,' ~ ').slice(0,1500)); if(process.env.SHOTS) for(const [i,p] of HAL.entries()) if(!p.isClosed()) await p.screenshot({path:process.env.SHOTS+'/gagal-'+R.length+'-'+i+'.png',timeout:5000}).catch(()=>{}); R.push(['FAIL',n,String(e&&e.message||e).split('\n').slice(0,6).join(' ~ ').slice(0,900)+' || '+(await DBG().catch(x=>'dbg:'+x))])}};
const ok=(c,m)=>{if(!c)throw new Error(m||'assert')};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}
  const t={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream';s.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(s)}).listen(8088);
const cfgPatch=`;(function(){if(!window.firebase)return;window.RKB_CFG.apiUrl='';var C=window.RKB_CFG.firebase;C.projectId='${PROJ}';C.databaseURL='https://${NS}.firebaseio.com';C.authDomain='localhost';window.MYRIDERKU_FN_BASE='http://127.0.0.1:5001/${PROJ}/asia-southeast1/';
var o=firebase.initializeApp.bind(firebase);firebase.initializeApp=function(c,n){var a=o(c,n);try{a.auth().useEmulator('http://127.0.0.1:9099',{disableWarnings:true})}catch(e){}try{a.database().useEmulator('127.0.0.1',9000)}catch(e){}try{a.functions('asia-southeast1').useEmulator('127.0.0.1',5001)}catch(e){};return a}})();`;
const dbUrl=p=>`http://127.0.0.1:9000/${p}.json?ns=${NS}&access_token=owner`;
const dbGet=async p=>(await fetch(dbUrl(p))).json();
const dbPut=async(p,v)=>fetch(dbUrl(p),{method:'PUT',body:JSON.stringify(v)});
/* Imej Cloudinary (stub) dilayan kepada pelayar dengan CORS seperti res.cloudinary.com sebenar (kad kongsi perlu kanvas tidak tercemar). */
const cldRoute=c=>c.route('https://res.cloudinary.com/**',r=>{const m=/\/v\d+\/(.+)\.(\w+)$/.exec(new URL(r.request().url()).pathname),x=m&&CLD.store[m[1]];x?r.fulfill({body:x.data,contentType:'image/'+(x.format==='jpg'?'jpeg':x.format),headers:{'access-control-allow-origin':'*'}}):r.fulfill({status:404,body:''})});
const authApi=(ep,b)=>fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${ep}?key=fake`,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify(b)}).then(r=>r.json());
async function mkUser(email,pw,verified){const r=await authApi('accounts:signUp',{email,password:pw});if(verified)await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJ}/accounts:update`,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer owner'},body:JSON.stringify({localId:r.localId,emailVerified:true})});return r.localId}
(async()=>{
  { const r=await fetch(`http://127.0.0.1:9000/.settings/rules.json?ns=${NS}`,{method:'PUT',headers:{authorization:'Bearer owner'},body:fs.readFileSync((process.env.RULES||ROOT+'/database.rules.json'),'utf8')}); if(!r.ok) throw new Error('rules load '+r.status+' '+await r.text()); }
  const br=await chromium.launch({channel:'chromium'}); // headless baharu: kebenaran notifikasi bermula 'default' seperti telefon sebenar
  async function ctx(){const c=await br.newContext({serviceWorkers:'block'}); // SW memintas route ujian (skrip SDK tempatan)
    await c.route('https://www.gstatic.com/firebasejs/**',r=>{const n=r.request().url().split('/').pop();const f=FB+n;fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.fulfill({status:404,body:''})});
    await c.addInitScript(()=>{ try{ sessionStorage.setItem('rkb_skip_install','1'); localStorage.setItem('mh-pop-'+new Date().toDateString(),'1')  /* pop-up promosi harian diuji dalam hidup-ui */ }catch(e){} });
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',r=>r.fulfill({path:ROOT+'/customer-app/vendor/leaflet/1.9.4/leaflet.js',contentType:'text/javascript'}));
    await c.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',r=>r.fulfill({path:ROOT+'/customer-app/vendor/leaflet/1.9.4/leaflet.css',contentType:'text/css'}));
    await c.route('**/firebase-config.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(ROOT+'/firebase-config.js','utf8')+cfgPatch}));
    await c.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>(r.request().url().startsWith('https://www.gstatic.com/firebasejs/')||/leaflet\.min\.(js|css)$/.test(r.request().url()))?r.fallback():r.abort());
    return c}
  const errs=[], alerts=[], ans=[]; const say=v=>ans.push(v);
  const watch=p=>{HAL.push(p); p.on('pageerror',e=>{ if(!/^Transition was /.test(e.message)) errs.push(p.url()+' :: '+(e.stack||e.message).split('\n').slice(0,3).join(' ')); }); p.on('dialog',d=>{ if(d.type()==='alert'){ alerts.push(d.message()); return d.accept(); } const v=ans.length?ans.shift():undefined; return d.type()==='prompt'?d.accept(v==null?'':v):d.accept(); })};
  // --- Pembimbing: mentor dapat kod; customer baharu tuntut melalui pautan ?ref= ---
  const cm=await ctx(), pm=await cm.newPage(); watch(pm); let code='';
  await T('Pembimbing (Customer A): halaman memaparkan kod & pautan kongsi sebenar dari backend', async()=>{
    await pm.goto('http://127.0.0.1:8088/pembimbing.html'); await pm.waitForFunction(()=>/^MR/.test(document.getElementById('code').textContent),null,{timeout:30000});
    code=await pm.textContent('#code'); const wa=await pm.getAttribute('#wa','href'); ok(/wa\.me\/\?text=/.test(wa)&&wa.includes(code),'pautan WA'); ok(!/kota bharu|kelantan/i.test(decodeURIComponent(wa)),'teks kongsi tanpa nama bandar: '+decodeURIComponent(wa)); ok((await pm.textContent('#url')).includes('?ref='+code),'url'); });
  await T('Pembimbing: 3 pautan jemputan ikut peranan (Pelanggan/Rider/Vendor) + WhatsApp; rider.html & vendor.html menyimpan ?ref=', async()=>{
    const links=await pm.$$eval('#roleLinks [data-cp]',bs=>bs.map(b=>b.getAttribute('data-cp')));
    const origin=new URL(await pm.textContent('#url')).origin;   // asal pautan rasmi dari backend (landing)
    ok(links.length===3&&['customer','rider','vendor'].every((r,i)=>links[i]===origin+'/'+r+'.html?ref='+code),JSON.stringify(links));
    for(const [i,r] of ['customer','rider','vendor'].entries()){ await pm.click('#roleLinks [data-sh="'+r+'"]'); await pm.waitForSelector('.mrp-soc a',{timeout:10000});
      const wa=await pm.$eval('.mrp-soc a',a=>a.href); ok(wa.startsWith('https://wa.me/?text=')&&decodeURIComponent(wa).includes(links[i]),'WA '+r); await pm.click('.mrp-x'); await pm.waitForFunction(()=>!document.querySelector('.mrp-soc'),null,{timeout:5000}); }
    const cx=await ctx(); for(const r of ['rider','vendor']){ const pg=await cx.newPage(); await pg.goto('http://127.0.0.1:8088/'+r+'.html?ref='+code); ok(await pg.evaluate(()=>localStorage.getItem('mrk_ref'))===code,r+' ref'); await pg.evaluate(()=>localStorage.removeItem('mrk_ref')); await pg.close(); } await cx.close(); });
  const cc=await ctx(), pc=await cc.newPage(); watch(pc);
  await T('Atribusi automatik: Customer B buka index.html?ref=KOD → log masuk → dituntut sekali', async()=>{
    await pc.goto('http://127.0.0.1:8088/index.html?ref='+code); ok(await pc.evaluate(()=>localStorage.getItem('mrk_ref'))===code,'ref disimpan');
    await pc.goto('http://127.0.0.1:8088/pembimbing.html'); await pc.waitForFunction(c=>document.getElementById('claimBox').textContent.includes(c),code,{timeout:30000});
    await pc.waitForFunction(()=>localStorage.getItem('mrk_ref')===null,null,{timeout:15000}).catch(()=>{ throw new Error('ref dibersihkan'); }); });
  await T('Dashboard mentor: Daftar = 1 selepas atribusi', async()=>{ await pm.reload(); await pm.waitForFunction(()=>document.getElementById('sSign').textContent==='1',null,{timeout:30000}); });
  await T('Rujukan sendiri ditolak (mentor masukkan kod sendiri)', async()=>{ await pm.fill('#cIn',code); await pm.click('#cBtn'); await pm.waitForFunction(()=>document.getElementById('cMsg').textContent.length>0,null,{timeout:20000}); ok(!/Berjaya/.test(await pm.textContent('#cMsg')),'mesti ditolak: '+await pm.textContent('#cMsg')); });
  // --- Rider: pengeluaran wallet ---
  const rUid=await mkUser('rider.ujian@example.test','Rahsia123!',true);
  await dbPut('riders/'+rUid,{approved:true,name:'Rider Ujian',wallet:100,walletReserved:0}); await dbPut('publicConfig/walletMinCash',10);
  await mkUser(ADMIN_EMAIL,'AdminRahsia1!',true);
  const cr=await ctx(), pr=await cr.newPage(); watch(pr); DBG=async()=>JSON.stringify(await pr.evaluate(()=>({msg:document.getElementById('msg').textContent,bal:document.getElementById('bal').textContent,res:document.getElementById('res').textContent,hist:document.getElementById('hist').textContent})));
  await T('Maklumat Bank: tiada bank → pengeluaran dikunci; Rider isi bank → menunggu; Admin sahkan (nama berdaftar dipaparkan) → pengeluaran dibuka', async()=>{
    const SH=process.env.SHOTS||null;
    await pr.goto('http://127.0.0.1:8088/pengeluaran.html?as=rider'); await pr.evaluate(()=>firebase.app('rider').auth().signInWithEmailAndPassword('rider.ujian@example.test','Rahsia123!'));
    await pr.waitForFunction(()=>/Belum ada maklumat bank/.test(document.getElementById('bankBox').textContent),null,{timeout:20000});
    ok(await pr.isDisabled('#go'),'butang pengeluaran mesti dikunci');
    await pr.click('#bankBox a'); await pr.waitForFunction(()=>/Belum ada maklumat bank/.test((document.getElementById('cur')||{}).textContent||''),null,{timeout:20000});
    await pr.selectOption('#bank','MBBEMYKL'); await pr.fill('#acc','5123 4567 8901'); await pr.fill('#nm','Rider Ujian'); await pr.click('#go');
    await pr.waitForFunction(()=>/tandakan pengesahan/.test(document.getElementById('res').textContent),null,{timeout:10000});
    await pr.check('#ok'); await pr.click('#go');
    await pr.waitForFunction(()=>/Sedang disemak oleh Pasukan Pengesahan/.test(document.getElementById('cur').textContent)&&/\*\*\*\*8901/.test(document.getElementById('cur').textContent),null,{timeout:20000});
    ok(!/512345678901/.test(await pr.textContent('body')),'nombor penuh tidak dipaparkan kepada pengguna');
    if(SH) await pr.screenshot({path:SH+'/bank-rider-menunggu.png'});
    ok((await dbGet('bankAccounts/'+rUid+'/status'))==='pending','backend pending');
    const cb=await ctx(), pb=await cb.newPage(); watch(pb);
    await dbPut('riders/'+rUid+'/phone','0123456789'); await dbPut('riders/'+rUid+'/plate','DAB 1234');
    await dbPut('fraudFlags/fxA',{type:'self-referral',uid:rUid,code:'MRUJI01',at:Date.now()-5000,status:'baru'}); await dbPut('fraudFlags/fxB',{type:'self-referral',uid:rUid,code:'MRUJI01',at:Date.now(),status:'baru'});
    await pb.goto('http://127.0.0.1:8088/admin-kewangan.html'); await pb.evaluate(e=>firebase.app('admin').auth().signInWithEmailAndPassword(e,'AdminRahsia1!'),ADMIN_EMAIL);
    await pb.waitForFunction(()=>/512345678901/.test(document.getElementById('bk').textContent)&&/Rider: Rider Ujian/i.test(document.getElementById('bk').textContent),null,{timeout:30000});
    if(SH) await pb.screenshot({path:SH+'/bank-admin-sahkan.png',fullPage:true});
    say(null); await pb.click('#bk button[data-b="verify"]');
    await pb.waitForFunction(()=>/Tiada rekod/.test(document.getElementById('bk').textContent),null,{timeout:20000});
    // Bendera anti-penipuan: identiti pengguna dipaparkan & rekod berulang dikumpulkan
    const card=pb.locator('#ff .ffc',{hasText:'MRUJI01'});
    await pb.waitForFunction(()=>{ const c=[...document.querySelectorAll('#ff .ffc')].find(x=>/MRUJI01/.test(x.textContent)); const t=c?c.textContent:''; return /Cuba guna kod jemputan sendiri/.test(t)&&/Rider Ujian/i.test(t)&&/0123456789/.test(t)&&/DAB 1234/.test(t)&&/×2/.test(t); },null,{timeout:30000});
    ok(await card.count()===1,'dikumpulkan jadi satu kad'); ok(/wa\.me\/60123456789/.test(await card.innerHTML()),'butang WhatsApp');
    if(SH) await card.screenshot({path:SH+'/fraud-identiti.png'});
    await card.locator('button[data-f="1"]').click(); await pb.waitForFunction(()=>!/MRUJI01/.test(document.getElementById('ff').textContent),null,{timeout:20000});
    ok((await dbGet('fraudFlags/fxA/status'))==='dilepaskan'&&(await dbGet('fraudFlags/fxB/status'))==='dilepaskan','kedua-dua dilepaskan');
    // Suis wallet: butang tunjuk keadaan semasa + mesej selepas ditukar (tukar & pulihkan semula)
    await pb.waitForFunction(()=>/Wallet Rider auto: HIDUP — tekan untuk MATIKAN/.test(document.getElementById('togR').textContent),null,{timeout:15000});
    ok(/autoApplyWallet\): (MATI|HIDUP) — tekan untuk/.test(await pb.textContent('#togA')),'label togA');
    await pb.click('#togR'); await pb.waitForFunction(()=>/Wallet Rider auto: MATI/.test(document.getElementById('togR').textContent)&&/Disimpan: Wallet Rider auto kini MATI/.test(document.getElementById('finMsg').textContent),null,{timeout:15000});
    ok((await dbGet('settings/finance/riderAutoApply'))===false,'riderAutoApply tidak disimpan');
    await pb.click('#togR'); await pb.waitForFunction(()=>/Wallet Rider auto: HIDUP/.test(document.getElementById('togR').textContent)&&/kini HIDUP/.test(document.getElementById('finMsg').textContent),null,{timeout:15000});
    ok((await dbGet('settings/finance/riderAutoApply'))===true,'riderAutoApply tidak dipulihkan');
    await cb.close();
    ok((await dbGet('bankAccounts/'+rUid+'/status'))==='verified','backend verified');
    await pr.reload(); await pr.waitForFunction(()=>/Disahkan/.test((document.getElementById('cur')||{}).textContent||''),null,{timeout:20000});
    if(SH) await pr.screenshot({path:SH+'/bank-rider-disahkan.png'});
    await pr.goto('http://127.0.0.1:8088/pengeluaran.html?as=rider');
    await pr.waitForFunction(()=>/Maybank \*\*\*\*8901/.test(document.getElementById('bankBox').textContent)&&/Disahkan/.test(document.getElementById('bankBox').textContent),null,{timeout:20000});
    ok(!(await pr.isDisabled('#go')),'pengeluaran dibuka selepas disahkan'); });
  await T('Rider: pengeluaran RM50 ke akaun bank disahkan → baki ditahan serta-merta (RM50), sejarah dipaparkan', async()=>{
    await pr.waitForFunction(()=>document.getElementById('bal').textContent==='RM100.00',null,{timeout:20000});
    await pr.fill('#amt','50'); say(null); await pr.click('#go');
    await pr.waitForFunction(()=>/Permohonan diterima/.test(document.getElementById('res').textContent),null,{timeout:20000});
    await pr.waitForFunction(()=>document.getElementById('bal').textContent==='RM50.00'&&/Menunggu/.test(document.getElementById('hist').textContent),null,{timeout:20000});
    ok((await dbGet('riders/'+rUid+'/wallet'))===50,'wallet backend'); });
  await T('Rider: pengeluaran melebihi baki (simpan minimum RM10) ditolak oleh backend', async()=>{
    await pr.fill('#amt','45'); say(null); await pr.click('#go'); await pr.waitForFunction(()=>/Baki boleh dikeluarkan RM40\.00/.test(document.getElementById('res').textContent),null,{timeout:20000}); });
  // --- Marketplace gaya food app ---
  const info2=[]; const SHOTS=process.env.SHOTS||null;
  const testImg=await (await br.newPage()).evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=450;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,800,450);gr.addColorStop(0,'#5b3a1e');gr.addColorStop(1,'#c98a4b');g.fillStyle=gr;g.fillRect(0,0,800,450);g.fillStyle='rgba(255,255,255,.85)';g.font='bold 54px sans-serif';g.fillText('GAMBAR UJIAN',190,240);return c.toDataURL('image/jpeg',.8)});
  await dbPut('vcover/venA',{d:testImg,at:111});
  await dbPut('vshops',{venA:{name:'Nasi Kerabu Kak Yah',cat:'Makanan & Minuman',open:true,approved:true,promo:'Diskaun 10% hari ini',desc:'Nasi kerabu, solok lada',lat:6.125,lng:102.238,coverV:111,rating:{sum:47,count:10,avg:4.7},reviews:[{n:'Siti A.',s:5,c:'Sedap dan cepat sampai',at:1}]},venB:{name:'Mini Mart Pak Mat',cat:'Runcit & Mini Mart',open:true,approved:true,lat:6.13,lng:102.25},venC:{name:'Kedai Tutup',cat:'Makanan & Minuman',open:false,approved:true,lat:6.1,lng:102.2}});
  const ps=await cc.newPage(); ps.on('pageerror',e=>info2.push('kedai: '+e.message));
  await T('Marketplace: kad kedai, promosi, kategori ikon, carian & susunan berfungsi', async()=>{
    await ps.setViewportSize({width:390,height:844});
    await ps.goto('http://127.0.0.1:8088/customer-shop.html'); await ps.waitForSelector('.mk-card',{timeout:30000});
    ok(await ps.locator('.mk-card').count()===3,'3 kad'); ok(/Diskaun 10%/.test(await ps.textContent('.mk-promos')),'promosi');
    ok(/Tutup sekarang/.test(await ps.textContent('#v')),'kumpulan tutup');
    if(SHOTS) await ps.screenshot({path:SHOTS+'/marketplace.png',fullPage:true});
    await ps.click('[data-cat="Runcit & Mini Mart"]'); ok(await ps.locator('.mk-card').count()===1,'tapis kategori');
    await ps.click('[data-cat="Semua"]'); await ps.fill('#bizSearch','kerabu'); ok(await ps.locator('.mk-card').count()===1,'carian');
    await ps.fill('#bizSearch',''); await ps.click('[data-sort="az"]'); ok((await ps.locator('.mk-card .mk-nm').first().textContent())==='MINI MART PAK MAT','susunan A–Z');
    await ps.click('[data-sort="rec"]');
    ok(/4\.7/.test(await ps.textContent('.mk-card[data-u="venA"] .mk-rt'))&&/\(10\)/.test(await ps.textContent('.mk-card[data-u="venA"] .mk-rt')),'bintang venA');
    ok(/Baharu/.test(await ps.textContent('.mk-card[data-u="venB"] .mk-rt')),'venB baharu');
    await ps.waitForFunction(()=>{const i=document.querySelector('.mk-card[data-u="venA"] img');return i&&i.complete&&i.naturalWidth>100},null,{timeout:20000});
    ok(await ps.locator('.mk-card[data-u="venB"] img').count()===0&&/MM/.test(await ps.textContent('.mk-card[data-u="venB"] .mk-mono')),'monogram venB');
    ok(await ps.locator('.mk-cat svg').count()>=10,'ikon garis');
    if(SHOTS) await ps.screenshot({path:SHOTS+'/marketplace.png',fullPage:true});
    await ps.click('.mk-card[data-u="venA"]'); await ps.waitForFunction(()=>document.getElementById('ttl').textContent.includes('Kerabu'),null,{timeout:15000});
    ok(/Sedap dan cepat sampai/.test(await ps.textContent('.sp-rv')),'ulasan dipaparkan');
    if(SHOTS) await ps.screenshot({path:SHOTS+'/kedai.png'}); });
  await T('Penilaian: pelanggan nilai pesanan selesai (5 bintang + ulasan) → purata kedai dikemas kini pelayan', async()=>{
    const cuid=await pc.evaluate(()=>firebase.auth().currentUser&&firebase.auth().currentUser.uid);
    await dbPut('vorders/venA/mkRATE0001',{ref:'RT1',status:'selesai',customerUid:cuid,name:'Aiman Hakim',total:10,pay:'cash',items:{i0:{n:'Nasi Kerabu',q:1,p:10}}});
    const pv=await cc.newPage(); await pv.setViewportSize({width:390,height:844}); DBG=async()=>{ if(SHOTS) await pv.screenshot({path:SHOTS+'/fail-rate.png',fullPage:true}); return await pv.evaluate(()=>{const b=document.querySelector('#rvGo');if(!b)return 'tiada';if(b.disabled)return 'disabled n='+document.querySelectorAll('#rvGo').length;const r=b.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return JSON.stringify(r)+' atas:'+(top&&(top.id||top.className||top.tagName))}); };
    await pv.goto('http://127.0.0.1:8088/customer-shop.html?v=venA&o=mkRATE0001'); await pv.waitForSelector('#stars .star',{timeout:30000});
    await pv.click('#stars .star[data-n="5"]'); await pv.fill('#rvTx','Layanan mesra, nasi masih panas'); await pv.click('#rvGo',{force:true});
    await pv.waitForFunction(()=>/Terima kasih atas penilaian/.test(document.body.textContent),null,{timeout:20000});
    let r=null; for(let i=0;i<20;i++){ r=await dbGet('vshops/venA/rating'); if(r&&r.count===11) break; await new Promise(z=>setTimeout(z,500)); } ok(r.count===11&&r.sum===52,'rating '+JSON.stringify(r));
    let rv0=null; for(let i=0;i<20;i++){ const x=await dbGet('vshops/venA/reviews'); if(x&&x[0]&&x[0].n==='Aiman H.'){rv0=x;break} await new Promise(z=>setTimeout(z,500)); }
    const rv=rv0||await dbGet('vshops/venA/reviews'); ok(rv[0].n==='Aiman H.'&&/nasi masih panas/.test(rv[0].c),'ulasan '+JSON.stringify(rv[0])); });
  await T('Kembali: Pesan semula (dari pesanan selesai & laman kedai), Kedai kegemaran, Kad kongsi kedai', async()=>{
    const cuid=await pc.evaluate(()=>firebase.auth().currentUser&&firebase.auth().currentUser.uid);
    await dbPut('vmenu/venA/roNK',{n:'Nasi Kerabu Ayam',p:8,on:true}); await dbPut('vmenu/venA/roTH',{n:'Teh O Ais',p:2,on:true,st:1});
    await dbPut('vorders/venA/mkRO0001',{ref:'RO1',status:'selesai',customerUid:cuid,name:'Aiman Hakim',total:12,pay:'cash',rating:{stars:5},items:{i0:{n:'Nasi Kerabu Ayam',q:2,p:8,id:'roNK'},i1:{n:'Teh O Ais',q:3,p:2,id:'roTH'},i2:{n:'Item Lama',q:1,p:3,id:'roGONE'}}});
    const pr=await cc.newPage(); pr.on('pageerror',e=>info2.push('kembali: '+e.message)); await pr.setViewportSize({width:390,height:844}); DBG=async()=>{ if(SHOTS) await pr.screenshot({path:SHOTS+'/fail-kembali.png',fullPage:true}); return (await pr.textContent('#v')).slice(0,300) };
    await pr.goto('http://127.0.0.1:8088/customer-shop.html?v=venA&o=mkRO0001'); await pr.evaluate(()=>{localStorage.removeItem('rkb-fav');localStorage.removeItem('rkb-reorder')});
    await pr.waitForSelector('#roB',{timeout:30000}); ok(await pr.locator('#shB2').count()===1,'butang kongsi');
    if(SHOTS) await pr.screenshot({path:SHOTS+'/kembali-selesai.png',fullPage:true});
    await pr.click('#favB2'); ok((await pr.evaluate(()=>localStorage.getItem('rkb-fav'))||'').includes('venA'),'kegemaran disimpan');
    await pr.click('#roB'); await pr.waitForFunction(()=>!document.getElementById('cartbar').classList.contains('hide'),null,{timeout:15000});
    const cb=await pr.textContent('#cartGo'); ok(/3 item/.test(cb),'troli: 2 nasi + 1 teh (stok 1), item hilang diabaikan: '+cb);
    ok(await pr.locator('#favB.on').count()===1,'hati aktif di laman kedai');
    await pr.click('#shB'); await pr.waitForSelector('#mrpk',{timeout:10000}); ok(/Nasi Kerabu Kak Yah/.test(await pr.textContent('#mrpk')),'kad kongsi kedai');
    if(SHOTS) await pr.screenshot({path:SHOTS+'/kembali-kongsi.png'});
    await pr.click('#mrpk .mrpk-x'); await pr.click('#bk'); await pr.waitForSelector('.mk-fav[data-u="venA"]',{timeout:15000});
    await pr.evaluate(()=>localStorage.setItem('rkb-reorder',JSON.stringify([{v:'venA',c:{roNK:1},t:'1× Nasi Kerabu Ayam',at:Date.now()}]))); await pr.goto('http://127.0.0.1:8088/customer-shop.html');
    await pr.waitForSelector('[data-ro="0"]',{timeout:30000}); if(SHOTS) await pr.screenshot({path:SHOTS+'/kembali-utama.png'});
    await pr.click('[data-ro="0"]'); await pr.waitForFunction(()=>/1 item/.test(document.getElementById('cartGo').textContent)&&!document.getElementById('cartbar').classList.contains('hide'),null,{timeout:15000});
    await pr.evaluate(()=>{localStorage.removeItem('rkb-fav');localStorage.removeItem('rkb-reorder')}); await pr.close();
    await dbPut('vmenu/venA/roNK',null); await dbPut('vmenu/venA/roTH',null); });
  // --- Chat Customer ↔ Rider ---
  await T('Chat: Customer hantar dari halaman jejak → Rider terima → balasan Rider muncul di Customer', async()=>{
    const cuid=await pc.evaluate(()=>firebase.auth().currentUser&&firebase.auth().currentUser.uid); ok(cuid,'uid customer');
    await dbPut('orders/ordCHAT0001',{ref:'CHAT1',status:'diterima',customerUid:cuid,riderUid:rUid,riderName:'Rider Ujian',service:'Hantar Barang',vehicle:'Motor',km:2,price:5,pay:'cash',createdAt:Date.now(),pick:{lat:6.12,lng:102.23,addr:'A'},drop:{lat:6.13,lng:102.24,addr:'B'}});
    const pt=await cc.newPage(); pt.on('pageerror',e=>info2.push('jejak: '+e.message)); await pt.setViewportSize({width:390,height:844});
    await pt.goto('http://127.0.0.1:8088/customer-track.html?id=ordCHAT0001'); await pt.waitForSelector('#mrc-fab',{state:'visible',timeout:30000});
    DBG=async()=>JSON.stringify(await pt.evaluate(()=>({mrc:(document.getElementById('mrc')||{}).textContent||'',st:window.MRChat&&{id:MRChat._state.id,me:MRChat._state.me},uid:firebase.auth().currentUser&&firebase.auth().currentUser.uid})));
    await pt.click('#mrc-fab'); await pt.waitForSelector('#mrc.on .qr button',{timeout:15000});
    await pt.fill('#mrc textarea','Salam, saya tunggu di pagar biru'); await pt.click('#mrc .sd');
    await pt.waitForSelector('#mrc .m.me',{timeout:15000});
    const got=await pr.evaluate(()=>MYRIDERKU_V81.chatFetch('ordCHAT0001').then(r=>r.data)); ok(got.me==='rider'&&got.messages.some(m=>/pagar biru/.test(m.text)&&m.role==='customer'),'rider terima: '+JSON.stringify(got));
    await pr.evaluate(()=>MYRIDERKU_V81.chatSend('ordCHAT0001','Baik, 5 minit lagi sampai 🛵'));
    await pt.waitForFunction(()=>[...document.querySelectorAll('#mrc .m.ot')].some(e=>/5 minit/.test(e.textContent)),null,{timeout:15000});
    if(SHOTS) await pt.screenshot({path:SHOTS+'/chat.png'});
    const outsider=await pm.evaluate(()=>MYRIDERKU_V81.chatFetch('ordCHAT0001').then(()=>'boleh',e=>e.code||e.message)); ok(/permission-denied/.test(outsider),'orang luar: '+outsider); });
  if(info2.length) console.log('INFO (ralat JS halaman lama, bukan kegagalan ujian): '+info2.slice(0,5).join(' | '));
  // --- Admin: panel kewangan ---
  const ca=await ctx(), pa=await ca.newPage(); watch(pa); DBG=async()=>JSON.stringify(await pa.evaluate(()=>({gate:document.getElementById('gate').textContent,fin:document.getElementById('fin').textContent,wd:document.getElementById('wd').textContent.slice(0,200),led:document.getElementById('led').textContent.slice(0,200)})))+' alerts:'+alerts.join('|');
  await T('Admin: panel memerlukan sesi Admin (tanpa log masuk → gate)', async()=>{ await pa.goto('http://127.0.0.1:8088/admin-kewangan.html'); await pa.waitForTimeout(1500); ok(await pa.isVisible('#gate')&&!(await pa.isVisible('#app'))); });
  await T('Admin: status formula (pesanan baharu sentiasa Formula B) dipaparkan; pengeluaran rider tersenarai', async()=>{
    await pa.evaluate(e=>firebase.app('admin').auth().signInWithEmailAndPassword(e,'AdminRahsia1!'),ADMIN_EMAIL);
    await pa.waitForFunction(()=>/pesanan baharu sahaja/.test(document.getElementById('fin').textContent)&&/RM50\.00/.test(document.getElementById('wd').textContent),null,{timeout:30000}); });
  await T('Admin: lulus → status manual (API Payment Order mati) → tanda dibayar dengan rujukan', async()=>{
    say(null); await pa.click('#wd button[data-w="approve"]'); await pa.waitForSelector('#wd button[data-w="mark-paid"]',{timeout:20000});
    ok(/manual/.test(await pa.textContent('#wd')),'manual'); say('FT-REF-001'); await pa.click('#wd button[data-w="mark-paid"]');
    await pa.waitForFunction(()=>/Dibayar/.test(document.getElementById('wd').textContent),null,{timeout:20000});
    const w=Object.values(await dbGet('withdrawals'))[0]; ok(w.status==='paid'&&w.reference==='FT-REF-001','rekod'); const l=await dbGet('ledger'); ok(Object.keys(l).some(k=>/__withdraw_paid$/.test(k)),'ledger withdraw_paid'); });
  await T('Admin: aktifkan formula memerlukan pengesahan bertaip "AKTIF" (salah taip = tiada perubahan)', async()=>{
    say('ya'); await pa.click('#actF'); await pa.waitForTimeout(800); ok(!(await dbGet('settings/finance/formulaStart')),'tidak berubah');
    say('AKTIF'); await pa.click('#actF'); await pa.waitForFunction(()=>/AKTIF sejak/.test(document.getElementById('fin').textContent),null,{timeout:20000}); ok((await dbGet('settings/finance/formulaStart'))>0); });
  // --- Bayar Dahulu (Transfer / QR): Admin tetapkan akaun → Customer bayar & muat naik resit → Admin lihat & sahkan ---
  await T('Bayar Dahulu: Admin simpan akaun bayaran rasmi + QR (QR ke Cloudinary, RTDB simpan URL sahaja)', async()=>{
    await pa.waitForSelector('#k1card',{timeout:20000}); await pa.fill('#pBank','Maybank'); await pa.fill('#pAcc','5123 4567 8901'); await pa.fill('#pName','MYRIDERKU ENTERPRISE');
    await pa.setInputFiles('#pQr',{name:'qr.png',mimeType:'image/png',buffer:makePng(300,300,[20,20,20])}); await pa.waitForFunction(()=>/^data:image/.test(document.getElementById('pQrP').src),null,{timeout:10000});
    say(null); await pa.click('#pSave'); await pa.waitForFunction(()=>/Disimpan/.test(document.getElementById('pMsg').textContent),null,{timeout:20000});
    const pub=await dbGet('publicConfig/payment'); ok(pub.bank==='Maybank'&&/^https:\/\/res\.cloudinary\.com\/myriderku-ujian\/image\/upload\//.test(pub.qr),'publicConfig '+JSON.stringify(pub)); ok(!/base64/.test(JSON.stringify(await dbGet('settings/pay'))),'Base64 dalam RTDB'); });
  let K1ID='ordK1UI0001', pk=null;
  await T('Bayar Dahulu: Customer tempah Transfer/QR → halaman jejak papar jumlah tepat, kiraan masa & akaun; Rider belum ditawarkan', async()=>{
    const cuid=await pc.evaluate(()=>firebase.auth().currentUser&&firebase.auth().currentUser.uid); ok(cuid,'uid');
    await fetch(dbUrl('customers/'+cuid),{method:'PATCH',body:JSON.stringify({phone:'60123456789',phoneVerified:true,profileComplete:true,name:'Pelanggan K1',address:'Jalan K1',status:'active'})});
    await pc.evaluate((async(em)=>{const u=firebase.auth().currentUser; if(u.isAnonymous) await u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(em,'Rahsia123!')); await u.getIdToken(true);}),'k1.pelanggan@example.test');   // anti-scam LIVE: pesanan perlu akaun sebenar (sesi tetamu dipautkan, UID kekal)
    const r=await pc.evaluate(id=>MYRIDERKU_V81.createOrder({orderId:id,contact:{phone:'0123456789',recv:'Penerima'},order:{km:3,vehicle:'Motor',service:'Bungkusan / Pos',pay:'online',itemEst:0,pick:{lat:6.1254,lng:102.2381,addr:'Ambil A'},drop:{lat:6.13,lng:102.25,addr:'Hantar B'}}}).then(x=>x.data),K1ID);
    ok(r.payment&&r.payment.status==='manual_pending','respon '+JSON.stringify(r)); ok(!(await dbGet('dispatch/'+K1ID)),'tidak sepatutnya ditawarkan');
    pk=await cc.newPage(); pk.on('pageerror',e=>errs.push('k1 jejak: '+e.message)); await pk.setViewportSize({width:390,height:844});
    DBG=async()=>JSON.stringify(await pk.evaluate(()=>({k1:(document.querySelector('#payc')||{}).textContent||'',h:document.getElementById('headline').textContent})));
    await pk.goto('http://127.0.0.1:8088/customer-track.html?id='+K1ID);
    await pk.waitForFunction(a=>{const e=document.querySelector('.k1p .amt');return e&&e.textContent==='RM'+a.toFixed(2)&&/\d+:\d\d/.test(document.querySelector('[data-cd]').textContent)},r.payment.amountDue,{timeout:30000});
    ok(/5123 4567 8901/.test(await pk.textContent('#payc'))&&await pk.isVisible('.k1p img.qr'),'akaun/QR'); ok(/bayar dahulu/i.test(await pk.textContent('#headline')),'tajuk');
    if(SHOTS) await pk.screenshot({path:SHOTS+'/k1-customer-bayar.png',fullPage:true}); });
  await T('Bayar Dahulu: Customer muat naik resit → "Menunggu pengesahan"; resit disimpan peribadi (authenticated), bukan dalam RTDB', async()=>{
    await pk.setInputFiles('.k1p [data-file]',{name:'resit.png',mimeType:'image/png',buffer:makePng(500,700,[240,240,240])});
    await pk.waitForFunction(()=>!document.querySelector('.k1p [data-send]').disabled,null,{timeout:15000});
    await pk.fill('.k1p [data-refin]','MBB778899001'); await pk.click('.k1p [data-send]');
    await pk.waitForFunction(()=>/Menunggu pengesahan bayaran/.test(document.getElementById('payc').textContent),null,{timeout:30000});
    const pr0=await dbGet('paymentProofs/'+K1ID); ok(pr0&&pr0.pid&&CLD.store[pr0.pid]&&CLD.store[pr0.pid].type==='authenticated','resit '+JSON.stringify(pr0));
    ok(!/base64/.test(JSON.stringify(await dbGet('orders/'+K1ID))),'Base64 dalam pesanan');
    if(SHOTS) await pk.screenshot({path:SHOTS+'/k1-customer-menunggu.png',fullPage:true}); });
  await T('Bayar Dahulu: Admin nampak resit (pautan bertandatangan), sahkan dengan rujukan bank → pesanan dibayar & ditawarkan kepada Rider', async()=>{
    DBG=async()=>JSON.stringify(await pa.evaluate(()=>({k1:document.getElementById('k1').textContent.slice(0,300)})))+' alerts:'+alerts.join('|');
    await pa.click('#k1r'); await pa.waitForFunction(id=>!!document.querySelector('#k1 button[data-k="img"][data-id="'+id+'"]'),K1ID,{timeout:20000});
    ok(/MBB778899001/.test(await pa.inputValue('#k1 input[data-ref="'+K1ID+'"]')),'rujukan diisi daripada resit');
    await pa.click('#k1 button[data-k="img"][data-id="'+K1ID+'"]');
    await pa.waitForFunction(id=>{const i=document.querySelector('[data-box="'+id+'"] img');return i&&i.complete&&i.naturalWidth===500},K1ID,{timeout:20000});
    if(SHOTS) await pa.screenshot({path:SHOTS+'/k1-admin-semak.png',fullPage:true});
    say(null); await pa.click('#k1 button[data-k="ok"][data-id="'+K1ID+'"]');
    await pa.waitForFunction(()=>/Tiada bayaran menunggu/.test(document.getElementById('k1').textContent),null,{timeout:20000});
    const o=await dbGet('orders/'+K1ID); ok(o.paymentStatus==='paid'&&!o.payHold&&o.payment.status==='verified_manual'&&o.payment.verifiedRef==='MBB778899001','pesanan '+JSON.stringify(o.payment));
    ok((await dbGet('ledger/'+K1ID+'__payment_in')).kind==='payment_in','ledger'); ok(!!(await dbGet('dispatch/'+K1ID)),'ditawarkan kepada Rider'); });
  await T('Bayar Dahulu: halaman jejak Customer memaparkan "Bayaran telah disahkan"', async()=>{
    await pk.reload(); await pk.waitForFunction(()=>/telah disahkan/.test(document.getElementById('payc').textContent),null,{timeout:30000});
    if(SHOTS) await pk.screenshot({path:SHOTS+'/k1-customer-disahkan.png',fullPage:true}); });
  await T('Bayar lewat: pesanan batal tetapi FPX diterima → pelanggan nampak "akan dipulangkan"; Admin rekod pemulangan → pelanggan nampak "telah dipulangkan"; halaman Billplz papar status jelas', async()=>{
    const LID='ordK1LATE01', pid='pay_uilate0001', pid2='pay_uiexp00001';
    await fetch(dbUrl('ratelimit'),{method:'DELETE'});   // had 30 saat antara tempahan (anti-spam) — bukan sebahagian ujian ini
    const r=await pc.evaluate(id=>MYRIDERKU_V81.createOrder({orderId:id,contact:{phone:'0123456789',recv:'Penerima'},order:{km:3,vehicle:'Motor',service:'Bungkusan / Pos',pay:'online',itemEst:0,pick:{lat:6.1254,lng:102.2381,addr:'Ambil A'},drop:{lat:6.13,lng:102.25,addr:'Hantar B'}}}).then(x=>x.data),LID);
    const cuid=await pc.evaluate(()=>firebase.auth().currentUser.uid), sen=Math.round(r.payment.amountDue*100), at=Date.now();
    /* Keadaan selepas backend mengesan bayaran lewat (logik backend diuji dalam v93-journey: BAYAR LEWAT). */
    await fetch(dbUrl('orders/'+LID),{method:'PATCH',body:JSON.stringify({status:'batal','payment/status':'expired_unpaid',lateRefund:{payId:pid,amount:sen/100,state:'needed',reason:'paid_after_cancel',at}})});
    await dbPut('payments/'+pid,{uid:cuid,customerUid:cuid,purpose:'order',orderId:LID,amountSen:sen,baseSen:sen,feeSen:0,status:'paid',provider:'billplz',billId:'billUI1',createdAt:at,refund:{state:'needed',reason:'paid_after_cancel',amountSen:sen,at}});
    await dbPut('refundQueue/'+pid,{state:'needed',reason:'paid_after_cancel',amountSen:sen,orderId:LID,ref:'RKB-LATE',uid:cuid,purpose:'order',at});
    await dbPut('payments/'+pid2,{uid:cuid,customerUid:cuid,purpose:'order',orderId:LID,amountSen:sen,status:'expired',provider:'billplz',billId:'billUI2',createdAt:at});
    const pl=await cc.newPage(); pl.on('pageerror',e=>errs.push('lewat: '+e.message)); await pl.setViewportSize({width:390,height:844});
    await pl.goto('http://127.0.0.1:8088/customer-track.html?id='+LID);
    await pl.waitForFunction(()=>/Bayaran akan dipulangkan/.test((document.getElementById('payc')||{}).textContent||''),null,{timeout:30000});
    ok(/telah dibatalkan sebelum bayaran anda diterima/.test(await pl.textContent('#payc'))&&(await pl.textContent('#payc')).includes('RM'+(sen/100).toFixed(2)),'teks pelanggan');
    if(SHOTS) await pl.screenshot({path:SHOTS+'/lewat-pelanggan-perlu.png',fullPage:true});
    await pl.goto('http://127.0.0.1:8088/bayaran.html?p='+pid); await pl.waitForFunction(()=>/Bayaran akan dipulangkan/.test(document.getElementById('t').textContent),null,{timeout:20000});
    if(SHOTS) await pl.screenshot({path:SHOTS+'/lewat-bayaran-html.png'});
    await pl.goto('http://127.0.0.1:8088/bayaran.html?p='+pid2); await pl.waitForFunction(()=>/Bil telah ditutup/.test(document.getElementById('t').textContent),null,{timeout:20000});
    await pa.reload(); await pa.waitForFunction(id=>!!document.querySelector('#rf button[data-rf="'+id+'"]'),pid,{timeout:30000});
    ok(/PERLU DIPULANGKAN/.test(await pa.textContent('#rf'))&&/Dibayar selepas pesanan dibatalkan/.test(await pa.textContent('#rf'))&&/perlu tindakan/.test(await pa.textContent('#rfN')),'senarai Admin');
    if(SHOTS) await pa.screenshot({path:SHOTS+'/lewat-admin-senarai.png',fullPage:true});
    say((sen/100).toFixed(2)); say('MBB PULANG 4455'); await pa.click('#rf button[data-rf="'+pid+'"]');
    await pa.waitForFunction(()=>/Dipulangkan RM/.test(document.getElementById('rf').textContent)&&/MBB PULANG 4455/.test(document.getElementById('rf').textContent),null,{timeout:20000});
    const p=await dbGet('payments/'+pid); ok(p.status==='refunded'&&p.refund.state==='done'&&p.refund.reference==='MBB PULANG 4455','backend '+JSON.stringify(p.refund));
    ok((await dbGet('ledger/'+pid+'__payment_refund')).amountSen===-sen,'ledger payment_refund');
    await pl.goto('http://127.0.0.1:8088/customer-track.html?id='+LID);
    await pl.waitForFunction(()=>/Wang telah dipulangkan/.test((document.getElementById('payc')||{}).textContent||''),null,{timeout:30000});
    if(SHOTS) await pl.screenshot({path:SHOTS+'/lewat-pelanggan-dipulangkan.png',fullPage:true});
    await pl.close(); });
  // Pengasingan ujian: pesanan K1 yang kini terbuka kepada Rider ditutup supaya pop-up tawaran tidak menghalang ujian Rider seterusnya.
  await fetch(dbUrl('orders/'+K1ID),{method:'PATCH',body:JSON.stringify({status:'batal'})}); await fetch(dbUrl('dispatch/'+K1ID),{method:'DELETE'});
  await T('Admin: ringkasan ledger 30 hari dimuatkan dari backend', async()=>{ await pa.reload(); await pa.waitForFunction(()=>/withdraw_hold/.test(document.getElementById('led').textContent),null,{timeout:30000}); });
  await T('Bukan admin (rider) tidak boleh buka panel kewangan', async()=>{ const p2=await cr.newPage(); await p2.goto('http://127.0.0.1:8088/admin-kewangan.html'); await p2.evaluate(()=>firebase.app('admin').auth().signInWithEmailAndPassword('rider.ujian@example.test','Rahsia123!')); await p2.waitForTimeout(1500); ok(!(await p2.isVisible('#app'))); });
  await T('Admin Tetapan: Simpan tidak memadam nod lain (features/finance/walletMinCash); caj FPX disahkan & disimpan', async()=>{
    await dbPut('settings/features/ujianKekal',{on:true,by:'ujian'}); await dbPut('settings/finance/ujianKekal',7); await dbPut('publicConfig/walletMinCash',10); await dbPut('settings/payments/withdrawFee',0.37); /* tanda tetapan sudah dimuat */
    const p3=await cr.newPage(); watch(p3); await p3.goto('http://127.0.0.1:8088/admin.html');
    await p3.waitForSelector('#em',{timeout:30000}); await p3.fill('#em',ADMIN_EMAIL); await p3.fill('#pw','AdminRahsia1!'); await p3.click('#go');
    await p3.waitForFunction(()=>!document.getElementById('app').classList.contains('hide')&&document.getElementById('sFeeWd').value==='0.37',null,{timeout:30000});
    const setv=(id,v)=>p3.evaluate(([i,x])=>{const e=document.getElementById(i);e.value=x;e.dispatchEvent(new Event('input'))},[id,v]);
    await setv('sFeeRm','11'); await p3.evaluate(()=>document.getElementById('sSave').click()); await p3.waitForTimeout(800);
    ok((await dbGet('settings/payments/onlineFeeRm'))==null,'kadar di luar had tidak disimpan');
    await setv('sFeeRm','1'); await setv('sFeePct','1.5');
    ok(/bayar RM20\.00.*MYRIDERKU RM1\.30/.test(await p3.textContent('#sFeeEx')),'contoh caj: '+await p3.textContent('#sFeeEx'));
    await p3.evaluate(()=>document.getElementById('sSave').click());
    await p3.waitForFunction(()=>/Disimpan/.test(document.getElementById('sInfo').textContent),null,{timeout:20000});
    ok((await dbGet('settings/payments/onlineFeeRm'))===1&&(await dbGet('settings/payments/onlineFeePct'))===1.5,'kadar disimpan');
    ok((await dbGet('settings/features/ujianKekal'))!=null&&(await dbGet('settings/finance/ujianKekal'))===7,'nod settings lain terpadam');
    ok((await dbGet('publicConfig/walletMinCash'))===10&&(await dbGet('publicConfig/pricing'))!=null&&(await dbGet('settings/pricing'))!=null,'publicConfig lain terpadam / harga tidak disimpan');
    await dbPut('settings/payments/onlineFeeRm',0); await dbPut('settings/payments/onlineFeePct',0); await dbPut('settings/payments/withdrawFee',null); await dbPut('settings/features/ujianKekal',null); await dbPut('settings/finance/ujianKekal',null);
    await p3.close(); });
  // --- PRO V2: Admin AI, grid Rider/Pelanggan, Wallet dikunci, Prestasi, AI fail-closed, Kongsi ---
  const proErr=[]; const proWatch=p=>{ HAL.push(p); p.on('dialog',d=>d.accept()); return p.on('pageerror',e=>{ const t=String(e.stack||e.message); if(/myriderku-pro|MRPro/.test(t)) proErr.push(t.slice(0,200)); else info2.push('portal: '+e.message); }); };
  /* Dis 2026: halaman utama ada 4 menu; selebihnya dalam menu laci */
  const menu=async(p,label)=>{ await p.waitForSelector('.lc-btn',{timeout:30000}); await p.click('.lc-btn'); await p.waitForSelector('.lc-p.on'); await p.waitForTimeout(350); await p.locator('.lc-p .lc-i',{hasText:label}).first().click(); };
  await T('Admin AI: lalai DIMATIKAN; aktif (taip AKTIF) tanpa kunci → BELUM AKTIF (fail-closed); kunci tidak didedahkan', async()=>{
    await pa.goto('http://127.0.0.1:8088/admin-ai.html'); await pa.waitForFunction(()=>/DIMATIKAN/.test(document.getElementById('st').textContent),null,{timeout:30000});
    ok(/Belum ditetapkan/.test(await pa.textContent('#st')),'status kunci');
    say('ya'); await pa.click('#onB'); await pa.waitForTimeout(800); ok(!(await dbGet('settings/ai/enabled')),'salah taip = tiada perubahan');
    say('AKTIF'); await pa.click('#onB'); await pa.waitForFunction(()=>/kunci API belum ditetapkan/.test(document.getElementById('st').textContent),null,{timeout:20000});
    ok((await dbGet('settings/ai/enabled'))===true,'enabled');
    ok(!/BELUM_DITETAPKAN/.test(await pa.content()),'nilai rahsia tidak sampai ke pelayar');
    await pa.evaluate(()=>{ location.hash='#prestasi' }); await pa.waitForFunction(()=>/Dikira/.test(document.getElementById('pMsg').textContent),null,{timeout:30000});
    if(SHOTS) await pa.screenshot({path:SHOTS+'/admin-ai.png',fullPage:true}); });
  await T('Admin Kunci Ciri: senarai suis; ciri belum dibina & Bayaran Online (tiada kunci) tidak boleh diaktifkan; HENTI/AKTIF Prestasi dilog', async()=>{
    await pa.goto('http://127.0.0.1:8088/admin-ciri.html'); await pa.waitForSelector('[data-row="prestasi"]',{timeout:30000});
    ok(/aktif/.test(await pa.textContent('#ciSum'))&&(await pa.$$('.ci-h')).length>=2,'ringkasan & kumpulan');
    await pa.click('[data-tab="akan"]'); ok(!(await pa.$('[data-row="prestasi"]'))&&!!(await pa.$('[data-row="modalPusingan"]')),'tab Akan datang menapis');
    await pa.fill('#ciQ','prestasi'); await pa.click('[data-tab="semua"]'); { const rw=await pa.$$eval('[data-row]',e=>e.map(x=>x.dataset.row+' '+x.textContent)); ok(rw.some(x=>x.startsWith('prestasi '))&&rw.every(x=>/prestasi/i.test(x)),'carian: '+rw.map(x=>x.slice(0,60)).join('|')); }
    await pa.fill('#ciQ',''); await pa.dispatchEvent('#ciQ','input');
    ok(await pa.isDisabled('[data-row="topup"] button')&&await pa.isDisabled('[data-row="ridePenumpang"] button'),'belum dibina = terkunci');
    ok(/AKAN DATANG/.test(await pa.textContent('[data-row="modalPusingan"]')),'label AKAN DATANG');
    ok(await pa.isDisabled('[data-row="bayaranOnline"] button')&&/BELUM SEDIA/.test(await pa.textContent('[data-row="bayaranOnline"]')),'bayaran online belum sedia');
    say('ya'); await pa.click('[data-row="prestasi"] button'); await pa.waitForTimeout(800); ok((await dbGet('settings/features/prestasi'))===null,'salah taip = tiada perubahan');
    say('HENTI'); await pa.click('[data-row="prestasi"] button'); await pa.waitForFunction(()=>/DIMATIKAN/.test(document.querySelector('[data-row="prestasi"]').textContent),null,{timeout:20000});
    ok((await dbGet('settings/features/prestasi/on'))===false,'disimpan');
    if(SHOTS) await pa.screenshot({path:SHOTS+'/admin-ciri.png',fullPage:true});
    say('AKTIF'); await pa.click('[data-row="prestasi"] button'); await pa.waitForFunction(()=>/AKTIF/.test(document.querySelector('[data-row="prestasi"] .pill').textContent),null,{timeout:20000});
    ok((await dbGet('settings/features/prestasi/on'))===true,'aktif semula');
    ok(/Ditetapkan|Belum ditetapkan/.test(await pa.textContent('#ai')),'status AI dipaparkan'); });
  const prp=await cr.newPage(); proWatch(prp); await prp.setViewportSize({width:390,height:844});
  await prp.addInitScript(()=>{ try{ Object.defineProperty(navigator,'standalone',{get:()=>true}) }catch(e){} });   // emulasi app Rider yang dipasang (PWA)
  await T('Rider PRO V2: grid 8 menu; Wallet papar baki sebenar & 4 fungsi DIKUNCI (AKAN DATANG) tanpa transaksi', async()=>{
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForFunction(()=>document.querySelectorAll('#proGrid .mrp-t').length===4&&!document.getElementById('app').classList.contains('hide'),null,{timeout:30000});
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-pro.png'});
    const wBefore=JSON.stringify(await dbGet('withdrawals'));
    await prp.click('#proGrid .mrp-t:has-text("Wallet")'); await prp.waitForSelector('.mrp-bal');
    ok(/RM 50\.00/.test(await prp.textContent('.mrp-bal')),'baki: '+await prp.textContent('.mrp-bal'));
    ok(await prp.$eval('a.mrp-row[href="bank.html?as=rider"]',a=>/Maklumat Bank/.test(a.textContent)).catch(()=>false),'pautan Maklumat Bank dalam Wallet');
    const soon=await prp.$$eval('.mrp-row.soon',e=>e.map(x=>x.textContent)); ok(soon.every(t=>/AKAN DATANG/.test(t))&&['Top Up','Pindah','Modal Pusingan'].every(x=>soon.some(t=>t.includes(x))),JSON.stringify(soon));
    for(const b of await prp.$$('.mrp-row.soon')) await b.click();
    await prp.waitForTimeout(500); ok(JSON.stringify(await dbGet('withdrawals'))===wBefore,'tiada transaksi');
    // Top Up: kekal DIKUNCI selagi suis Admin MATI; aktif hanya bila 'topup' & 'bayaranOnline' dihidupkan
    ok(!(await prp.$('[data-topup]')),'Top Up terkunci bila suis MATI');
    await dbPut('settings/features/topup',{on:true,at:1}); await dbPut('settings/features/bayaranOnline',{on:true,at:1});
    await prp.keyboard.press('Escape').catch(()=>{}); await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForFunction(()=>document.querySelectorAll('#proGrid .mrp-t').length===4&&!document.getElementById('app').classList.contains('hide'),null,{timeout:30000});
    await prp.click('#proGrid .mrp-t:has-text("Wallet")'); await prp.waitForSelector('[data-topup]',{timeout:15000});
    { const sn=await prp.$$eval('.mrp-row.soon',e=>e.map(x=>x.textContent).join('|')); ok(/Pindah/.test(sn)&&/Modal Pusingan/.test(sn)&&!/Top Up/.test(sn),'fungsi belum dibuka kekal AKAN DATANG: '+sn); }
    if(SHOTS) await prp.screenshot({path:SHOTS+'/wallet-topup-on.png'});
    await dbPut('settings/features/topup',null); await dbPut('settings/features/bayaranOnline',null);
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForFunction(()=>document.querySelectorAll('#proGrid .mrp-t').length===4&&!document.getElementById('app').classList.contains('hide'),null,{timeout:30000});
    await prp.click('#proGrid .mrp-t:has-text("Wallet")'); await prp.waitForSelector('.mrp-bal');
    await prp.waitForTimeout(3400); if(SHOTS) await prp.screenshot({path:SHOTS+'/wallet.png'});
    // Sejarah Transaksi: skrin penuh, baki sebenar, tab Wallet & Pendapatan order, tiada tulisan ke DB
    await prp.click('.mrp-row[data-hist]'); await prp.waitForSelector('#whSheet .wh-bal');
    ok(/RM50\.00/.test(await prp.textContent('#whSheet .wh-bal')),'sejarah: baki '+await prp.textContent('#whSheet .wh-bal'));
    await prp.waitForFunction(()=>!/Memuatkan/.test(document.getElementById('whBody').textContent),null,{timeout:15000});
    await prp.click('#whSheet [data-m="e"]'); ok(await prp.$eval('#whSheet [data-m="e"]',b=>b.classList.contains('on')),'tab pendapatan');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/wallet-history.png'});
    await prp.click('#whSheet .wh-back'); await prp.waitForFunction(()=>!document.getElementById('whSheet'),null,{timeout:5000});
    ok(JSON.stringify(await dbGet('withdrawals'))===wBefore,'sejarah tidak menulis'); });
  await T('Rider PRO V2: Prestasi & Ranking dimuat dari backend (peringkat, formula telus)', async()=>{
    await menu(prp,'Prestasi'); await prp.waitForSelector('.mrp-tier',{timeout:30000});
    ok(/Gangsa/.test(await prp.textContent('.mrp-tier')),'peringkat'); await prp.waitForFunction(()=>!/Memuatkan/.test(document.getElementById('mrpLb').textContent),null,{timeout:20000});
    await prp.click('details.mrp-c summary'); ok(/10 × pesanan selesai/.test(await prp.textContent('details.mrp-c')),'formula');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/prestasi.png'}); await prp.click('.mrp-x'); });
  await T('Rider PRO V2: MYRIDERKU AI papar BELUM AKTIF (tiada kunci) — input dikunci, tiada jawapan simulasi', async()=>{
    await menu(prp,'MYRIDERKU AI'); await prp.waitForFunction(()=>/BELUM AKTIF/.test((document.getElementById('mrpAi')||{}).textContent||''),null,{timeout:30000});
    ok(/konfigurasi penyedia belum lengkap/.test(await prp.textContent('#mrpAi')),'mesej'); ok(await prp.isDisabled('#mrpQ')&&await prp.isDisabled('#mrpGo'),'input dikunci');
    await prp.waitForFunction(()=>{const v=document.querySelector('#mrpAi .mrp-pf svg');if(v)return v.getBoundingClientRect().height>40;const i=document.querySelector('#mrpAi img');return i&&i.complete&&i.naturalWidth>0},null,{timeout:10000});
    if(SHOTS) await prp.screenshot({path:SHOTS+'/ai.png'}); await prp.click('.mrp-x'); });
  await T('Rider PRO V2: Jemput Rakan → pautan rujukan SEBENAR ke WhatsApp/Facebook/Telegram/X/TikTok/IG/YouTube', async()=>{
    await menu(prp,'Affiliate'); await prp.waitForURL(/pembimbing\.html\?as=rider/,{timeout:15000});
    await prp.waitForFunction(()=>/^MR/.test(document.getElementById('code').textContent),null,{timeout:30000});
    ok(!/\d+\s*%/.test(await prp.evaluate(()=>document.body.innerText)),'kadar komisen tidak dipaparkan kepada Rider');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/jemput-promosi-rider.png'});
    await prp.click('#shareMain'); await prp.waitForSelector('.mrp-soc a',{timeout:30000});
    const hrefs=await prp.$$eval('.mrp-soc a',e=>e.map(a=>a.href)); ok(hrefs.length===7,'7 platform');
    ok(/^https:\/\/wa\.me\/\?text=.*ref%3D[A-Z0-9]+/.test(hrefs[0]),'WhatsApp: '+hrefs[0]); ok(/facebook\.com\/sharer/.test(hrefs[1])&&/t\.me\/share/.test(hrefs[2])&&/twitter\.com\/intent/.test(hrefs[3]),'platform');
    await prp.waitForTimeout(600); if(SHOTS) await prp.screenshot({path:SHOTS+'/kongsi.png'}); await prp.click('.mrp-x');
    await prp.click('#tabs [data-t="liga"]'); await prp.waitForFunction(()=>/Kedudukan anda/.test(document.getElementById('lgMe').textContent),null,{timeout:30000});
    ok(/Misi|klik unik/i.test(await prp.textContent('#lgMs'))&&/Klik unik pada pautan/.test(await prp.textContent('#lgPts')),'Liga Duta dipaparkan');
    ok(!/\d+\s*%/.test(await prp.evaluate(()=>document.getElementById('p-liga').innerText)),'Liga: tiada kadar komisen');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/liga-duta.png'});
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForFunction(()=>document.querySelectorAll('#proGrid .mrp-t').length===4&&!document.getElementById('app').classList.contains('hide'),null,{timeout:30000}); });
  await T('Pelanggan PRO V2: grid 8 menu; Ride penumpang (D5) dikunci; Ganjaran ikut suis', async()=>{
    const pcu=await cc.newPage(); proWatch(pcu); await pcu.setViewportSize({width:390,height:844});
    await pcu.goto('http://127.0.0.1:8088/customer.html'); await pcu.waitForFunction(()=>document.querySelectorAll('#proGrid .mrp-t').length===4,null,{timeout:30000});
    await pcu.click('.lc-btn'); await pcu.waitForSelector('.lc-p.on .lc-i'); ok(await pcu.$$eval('.lc-p .lc-i.soon',e=>e.some(x=>/Ride/.test(x.textContent))),'Ride (prototaip) dikunci'); await pcu.click('.lc-p .lc-x'); await pcu.waitForTimeout(400);
    // Ganjaran & VIP: suis ganjaranVip MATI → tekan papar "akan datang" (tiada navigasi ke vip.html)
    await menu(pcu,'Ganjaran');
    await pcu.waitForFunction(()=>/akan datang/.test(document.body.innerText),null,{timeout:15000}); ok(!/vip\.html/.test(pcu.url()),'suis MATI: kekal di halaman');
    if(SHOTS) await pcu.screenshot({path:SHOTS+'/customer-pro.png'}); });
  let kPid=null;
  await T('Komuniti (Rider): kad aktiviti di laman utama; siar teks + gambar sebenar; suka; komen; profil & lencana; pasukan; notifikasi', async()=>{
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForSelector('#proKom .mrp-kom',{timeout:30000});
    await prp.goto('http://127.0.0.1:8088/komuniti.html?as=rider'); await prp.waitForFunction(()=>!document.getElementById('v-feed').classList.contains('hide')&&document.querySelectorAll('#cKind .chip').length>0,null,{timeout:30000});
    ok(/· Rider$/.test(await prp.textContent('#who')),'identiti: '+await prp.textContent('#who'));
    // Keputusan Pengasas: gambar Komuniti MATI secara lalai → butang gambar diganti notis; teks masih boleh dihantar
    ok(!!(await prp.$('[data-imgoff]'))&&!(await prp.$('#cImg')),'suis gambar MATI: pemilih gambar disorok');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-gambar-mati.png'});
    await dbPut('settings/features/gambarKomuniti',{on:true,by:'ujian',at:Date.now()}); await cldRoute(prp.context());
    await prp.reload(); await prp.waitForFunction(()=>!document.getElementById('v-feed').classList.contains('hide')&&document.querySelectorAll('#cKind .chip').length>0&&document.getElementById('cImg'),null,{timeout:30000});
    await prp.fill('#cText','Tips rider: isi minyak sebelum jam 5 petang, stesen sesak waktu puncak.');
    await prp.setInputFiles('#cImg',{name:'jalan.jpg',mimeType:'image/jpeg',buffer:Buffer.from(testImg.split(',')[1],'base64')});
    await prp.waitForSelector('#cPrev:not(.hide)'); await prp.click('#cKind [data-k="tips"]'); await prp.click('#cPost');
    await prp.waitForFunction(()=>{const a=document.querySelector('#feed .post');return a&&/isi minyak/.test(a.textContent)},null,{timeout:30000});
    kPid=await prp.getAttribute('#feed .post','data-id');
    ok((await dbGet('social/media/'+kPid))===null&&/^https:\/\/res\.cloudinary\.com\//.test(((await dbGet('social/mediaCld/'+kPid))||{}).url||''),'gambar siaran → Cloudinary, tiada Base64 RTDB');
    const post=await dbGet('social/posts/'+kPid); ok(post&&post.kind==='tips'&&post.img===true&&post.r==='rider'&&post.uid===rUid,'siaran backend '+JSON.stringify(post));
    await prp.waitForFunction(()=>{const i=document.querySelector('#feed .post img.pimg');return i&&i.complete&&i.naturalWidth>0},null,{timeout:20000});
    await prp.click('#feed .post [data-like]'); await prp.waitForSelector('#feed .post [data-like].on');
    ok((await dbGet('social/posts/'+kPid+'/likes'))===1,'suka direkod');
    await prp.click('#feed .post [data-cm]'); await prp.waitForSelector('#feed .post .cin input'); await prp.fill('#feed .post .cin input','Betul tu, pengalaman saya pun sama.');
    await prp.click('#feed .post .cin button'); await prp.waitForSelector('#feed .post .cm',{timeout:20000});
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-suapan.png'});
    await prp.click('#nav [data-v="prof"]'); await prp.waitForFunction(()=>/Lencana pencapaian/.test(document.getElementById('prof').textContent),null,{timeout:30000});
    ok(/Penyumbang Komuniti/.test(await prp.textContent('#prof')),'lencana komuniti');
    await prp.fill('#pBio','Rider sepenuh masa'); await prp.click('#pSave'); await prp.waitForTimeout(800);
    ok((await dbGet('social/profiles/'+rUid+'/bio'))==='Rider sepenuh masa','bio disimpan');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-profil.png'});
    await prp.click('#nav [data-v="team"]'); await prp.waitForFunction(()=>/Pasukan Affiliate saya/.test(document.getElementById('team').textContent),null,{timeout:30000});
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-pasukan.png'});
    await prp.click('#nav [data-v="notif"]'); await prp.waitForFunction(()=>!/Memuatkan/.test(document.getElementById('notifs').textContent),null,{timeout:20000}); });
  await T('Ikuti Kedai (Pelanggan): butang Ikuti di halaman kedai → disimpan pelayan; tab Komuniti dalam navigasi utama', async()=>{
    await dbPut('vendors/venA',{approved:true,shop:'Nasi Kerabu Kak Yah'});
    await ps.goto('http://127.0.0.1:8088/customer-shop.html'); await ps.waitForSelector('.mk-card[data-u="venA"]',{timeout:30000}); await ps.click('.mk-card[data-u="venA"]'); await ps.waitForSelector('.sp-in',{timeout:30000});
    const fs0=await ps.evaluate(()=>window.MYRIDERKU_V81.social('followState',{shop:'venA'}).then(r=>JSON.stringify(r.data),e=>'ERR '+e.code+' '+e.message));
    await ps.waitForSelector('#folB',{timeout:15000}).catch(()=>{ throw new Error('tiada #folB; followState='+fs0); });
    await ps.click('#folB'); await ps.waitForFunction(()=>/Diikuti/.test(document.getElementById('folB').textContent),null,{timeout:20000});
    ok(Object.keys((await dbGet('social/followers/venA'))||{}).length===1,'pengikut direkod');
    if(SHOTS) await ps.screenshot({path:SHOTS+'/ikuti-kedai.png'});
    const pk=await cc.newPage(); proWatch(pk); await pk.setViewportSize({width:390,height:844});
    await pk.goto('http://127.0.0.1:8088/customer.html'); await pk.waitForSelector('#rkTabs a[href="komuniti.html"]',{timeout:30000});
    await pk.goto('http://127.0.0.1:8088/komuniti.html'); await pk.waitForFunction(()=>!document.getElementById('v-feed').classList.contains('hide'),null,{timeout:30000});
    await pk.waitForFunction(()=>/isi minyak/.test(document.getElementById('feed').textContent),null,{timeout:20000});
    await pk.click('#feedTabs [data-t="ikuti"]'); await pk.waitForFunction(()=>!/Memuatkan/.test(document.getElementById('feed').textContent),null,{timeout:20000}); });
  await T('Admin Komuniti: siaran tersenarai; sembunyi → hilang dari suapan; pengumuman disiarkan', async()=>{
    await pa.goto('http://127.0.0.1:8088/admin-komuniti.html'); await pa.waitForFunction(()=>/isi minyak/.test(document.getElementById('posts').textContent),null,{timeout:30000});
    // Panel Gambar Komuniti → Cloudinary: status sebenar; Base64 lama TIDAK dipadam; semakan dryRun tidak memuat naik
    await pa.waitForFunction(()=>/Sudah dipindah/.test(document.getElementById('mSt').textContent),null,{timeout:20000});
    { const up0=CLD.uploads; await pa.click('#mDry'); await pa.waitForFunction(()=>/Akan dipindah/.test(document.getElementById('mOut').textContent),null,{timeout:20000}); ok(CLD.uploads===up0,'semakan tidak memuat naik'); }
    if(SHOTS) await pa.locator('#cldCard').screenshot({path:SHOTS+'/admin-gambar-komuniti.png'});
    // Tempoh Simpan Gambar: lalai MATI; Semak hanya menyenaraikan (tiada pemadaman)
    await pa.waitForFunction(()=>/MATI/.test(document.getElementById('rOn').textContent)&&document.getElementById('rSi').value==='30',null,{timeout:20000});
    { const before=JSON.stringify(await dbGet('social/media')); await pa.click('#rDry'); await pa.waitForFunction(()=>/Akan dibuang/.test(document.getElementById('rOut').textContent),null,{timeout:20000});
      ok(JSON.stringify(await dbGet('social/media'))===before,'Semak tidak memadam'); }
    if(SHOTS) await pa.locator('#retCard').screenshot({path:SHOTS+'/admin-tempoh-gambar.png'});
    await pa.fill('#aText','Selamat datang ke Komuniti MYRIDERKU! Kongsi tips dan pengalaman anda.'); await pa.click('#aBtn'); await pa.waitForFunction(()=>/Disiarkan/.test(document.getElementById('aMsg').textContent),null,{timeout:20000});
    await pa.click('#posts .it:has-text("isi minyak") button[data-h="1"]'); await pa.waitForFunction(()=>/disembunyi/.test(document.querySelector('#posts').textContent),null,{timeout:20000});
    ok((await dbGet('social/posts/'+kPid+'/hidden'))===true,'disembunyi');
    if(SHOTS) await pa.screenshot({path:SHOTS+'/admin-komuniti.png',fullPage:true});
    await pa.click('#posts .it:has-text("isi minyak") button[data-h="0"]'); await pa.waitForTimeout(800); });
  await T('Komuniti Fasa 1: balas komen (pelanggan); Pasukan Pengesahan menyemak rekod lencana bertarikh → tarik balik → pulihkan', async()=>{
    const pc=await cc.newPage(); proWatch(pc); await pc.setViewportSize({width:390,height:844});
    await pc.goto('http://127.0.0.1:8088/komuniti.html'); await pc.waitForFunction(()=>/isi minyak/.test(document.getElementById('feed').textContent),null,{timeout:30000});
    const cu=await pc.evaluate(()=>{const a=firebase.apps.find(x=>x.auth().currentUser);return a&&a.auth().currentUser.uid});
    const cp=await dbGet('customers/'+cu); if(!(cp&&cp.name)){ await dbPut('customers/'+cu+'/name','Siti Pelanggan'); await pc.reload(); await pc.waitForFunction(()=>/isi minyak/.test(document.getElementById('feed').textContent),null,{timeout:30000}); }
    const art='#feed .post[data-id="'+kPid+'"]';
    await pc.click(art+' [data-cm]'); await pc.waitForSelector(art+' .cm [data-crep]',{timeout:20000});
    await pc.click(art+' .cm [data-crep]'); await pc.waitForFunction(a=>{const r=document.querySelector(a+' .reto');return r&&!r.classList.contains('hide')&&/Membalas/.test(r.textContent)},art);
    await pc.fill(art+' .cin input','Terima kasih atas tips, sangat membantu!'); await pc.click(art+' .cin button');
    await pc.waitForSelector(art+' .cm.rp',{timeout:20000});
    const cs=Object.values((await dbGet('social/comments/'+kPid))||{}); const rp=cs.find(c=>c.re);
    ok(rp&&/membantu/.test(rp.text)&&rp.reN,'balasan direkod dengan pautan komen asal: '+JSON.stringify(rp));
    if(SHOTS) await pc.screenshot({path:SHOTS+'/komuniti-balas.png'});
    await pc.close();
    await pa.goto('http://127.0.0.1:8088/admin-komuniti.html'); await pa.waitForFunction(()=>/Penyumbang Komuniti/.test(document.getElementById('bRecent').textContent),null,{timeout:30000});
    await pa.click('#bRecent [data-bu="'+rUid+'"]'); await pa.waitForSelector('#bUser [data-bk="s1"][data-bon="1"]',{timeout:20000});
    say('Semakan ujian'); await pa.click('#bUser [data-bk="s1"]'); await pa.waitForSelector('#bUser [data-bk="s1"][data-bon="0"]',{timeout:20000});
    const b=await dbGet('social/badges/'+rUid+'/s1'); ok(b&&b.revoked===true&&b.why==='Semakan ujian'&&b.at>0,'ditarik balik, rekod kekal: '+JSON.stringify(b));
    if(SHOTS) await pa.screenshot({path:SHOTS+'/admin-lencana.png',fullPage:true});
    await pa.click('#bUser [data-bk="s1"]'); await pa.waitForSelector('#bUser [data-bk="s1"][data-bon="1"]',{timeout:20000});
    ok(!(await dbGet('social/badges/'+rUid+'/s1/revoked')),'dipulihkan'); });
  await T('Fasa A: stori 24 jam (siar & tonton), undian, ulasan pesanan bergambar dari pesanan selesai, cabaran mingguan, kad kongsi bergambar', async()=>{
    await prp.goto('http://127.0.0.1:8088/komuniti.html?as=rider'); await prp.waitForSelector('#stBar [data-sadd]',{timeout:30000});
    await prp.click('#stBar [data-sadd]'); await prp.waitForSelector('#sTx'); await prp.fill('#sTx','Jalan Kota Bharu lancar pagi ini'); await prp.click('.bgs [data-bg="1"]'); await prp.click('#sGo');
    await prp.waitForSelector('#stBar [data-sg]',{timeout:20000});
    const sts=await dbGet('social/stories'); const st=Object.values(sts||{})[0]; ok(st&&st.uid===rUid&&st.bg===1&&st.exp-st.at===864e5,'stori backend: '+JSON.stringify(st));
    await prp.click('#stBar [data-sg]'); await prp.waitForSelector('#stV .tx',{timeout:10000}); ok(/lancar pagi/.test(await prp.textContent('#stV .tx')),'penonton stori');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-stori.png'});
    await prp.click('#stV [data-sx]'); await prp.waitForSelector('#stV',{state:'detached'});
    await prp.click('#cPollB'); await prp.fill('#cText','Waktu paling sibuk penghantaran di kawasan anda?');
    const pin=await prp.$$('#cPoll input'); await pin[0].fill('Pagi'); await pin[1].fill('Tengah hari'); await pin[2].fill('Malam');
    const toasts=[]; prp.on('console',()=>{}); await prp.exposeFunction('__tlog',t=>toasts.push(t)).catch(()=>{});
    await prp.evaluate(()=>{ new MutationObserver(m=>m.forEach(r=>r.addedNodes.forEach(n=>{ if(n.className==='mrp-toast') window.__tlog(n.textContent); }))).observe(document.body,{childList:true}); });
    await dbPut('social/rl',null);   // had jarak 20 saat antara siaran (dibuktikan dalam ujian backend)
    await prp.click('#cPost'); await prp.waitForFunction(()=>{const a=document.querySelector('#feed .post');return a&&a.querySelector('[data-poll]')},null,{timeout:20000}).catch(()=>{ throw new Error('undian tidak muncul; toast: '+toasts.join(' | ')); });
    const pollPid=await prp.getAttribute('#feed .post','data-id');
    const pc=await cc.newPage(); proWatch(pc); await pc.setViewportSize({width:390,height:844});
    await pc.goto('http://127.0.0.1:8088/komuniti.html'); await pc.waitForSelector('#feed .post[data-id="'+pollPid+'"] [data-pv="2"]',{timeout:30000});
    await pc.click('#feed .post[data-id="'+pollPid+'"] [data-pv="2"]'); await pc.waitForSelector('#feed .post[data-id="'+pollPid+'"] [data-pv="2"].my',{timeout:20000});
    ok(/100%/.test(await pc.textContent('#feed .post[data-id="'+pollPid+'"] [data-poll]')),'keputusan undian dipaparkan');
    const cu=await pc.evaluate(()=>{const a=firebase.apps.find(x=>x.auth().currentUser);return a&&a.auth().currentUser.uid});
    await dbPut('orders/ordUlasanUI01',{status:'selesai',customerUid:cu,riderUid:rUid,riderName:'Rider Ujian',service:'Penghantaran',ref:'MRK-UI01',t:{selesai:Date.now()-60000},createdAt:Date.now()-3600000});
    await cldRoute(pc.context());
    await pc.click('#cRevB'); await pc.waitForSelector('[data-ro]',{timeout:20000}); await pc.click('[data-ro]');
    await pc.waitForSelector('#rS'); await pc.click('#rS [data-st="5"]'); await pc.fill('#rTx','Rider sangat sopan dan cepat sampai, terima kasih!');
    await pc.setInputFiles('#rIm',{name:'pesanan.jpg',mimeType:'image/jpeg',buffer:Buffer.from(testImg.split(',')[1],'base64')}); await pc.waitForSelector('#rPv:not(.hide)');
    await pc.click('#rGo'); await pc.waitForFunction(()=>{const a=document.querySelector('#feed .post .rev');return a&&/Pesanan sebenar/.test(a.textContent)},null,{timeout:30000});
    const rv=await dbGet('social/reviewed/ordUlasanUI01'); ok(rv&&rv.pid,'ulasan direkod');
    const rp=await dbGet('social/posts/'+rv.pid); ok(rp.kind==='ulasan'&&rp.img===true&&rp.rev.stars===5&&rp.rev.kind==='servis','siaran ulasan: '+JSON.stringify(rp.rev));
    ok(!(await dbGet('orders/ordUlasanUI01/rating')),'rating pesanan tidak disentuh');
    if(SHOTS) await pc.screenshot({path:SHOTS+'/komuniti-ulasan.png'});
    await pc.click('#feed .post[data-id="'+rv.pid+'"] [data-sh]'); await pc.waitForSelector('.mrp-bd img[alt="Kad kongsi"]',{timeout:20000});
    const cw=await pc.evaluate(()=>{const i=document.querySelector('.mrp-bd img[alt="Kad kongsi"]');return i.naturalWidth+'x'+i.naturalHeight});
    ok(cw==='1080x1350','kad kongsi dijana: '+cw);
    if(SHOTS) await pc.screenshot({path:SHOTS+'/komuniti-kad-kongsi.png'});
    await pc.close();
    await prp.goto('http://127.0.0.1:8088/komuniti.html?as=rider&v=cab'); await prp.waitForFunction(()=>/Cabaran Minggu Ini/.test(document.getElementById('cab').textContent)&&document.querySelectorAll('#cab .board').length===4,null,{timeout:30000});
    ok(/Bintang Komuniti/.test(await prp.textContent('#cab'))&&/Rider Paling Rajin/.test(await prp.textContent('#cab')),'papan cabaran');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-cabaran.png',fullPage:true}); });
  await T('Push telefon: lalai BELUM AKTIF (pengguna & Admin); kunci disimpan Admin → suis Kunci Ciri → butang Hidupkan dipaparkan kepada pengguna', async()=>{
    await prp.goto('http://127.0.0.1:8088/komuniti.html?as=rider&v=notif'); await prp.waitForFunction(()=>!/Menyemak/.test(document.getElementById('pushMsg').textContent),null,{timeout:30000});
    ok(/belum diaktifkan oleh Pasukan MYRIDERKU/.test(await prp.textContent('#pushMsg'))&&await prp.isHidden('#pushOn'),'pengguna: belum aktif — '+await prp.textContent('#pushMsg'));
    await pa.goto('http://127.0.0.1:8088/admin-komuniti.html'); await pa.waitForFunction(()=>/BELUM AKTIF/.test(document.getElementById('pSt').textContent),null,{timeout:30000});
    await pa.fill('#vk','salah'); await pa.click('#vkSave'); await pa.waitForFunction(()=>/tidak sah/.test(document.getElementById('pMsg').textContent),null,{timeout:20000});
    await pa.fill('#vk','B'+'A'.repeat(86)); await pa.click('#vkSave'); await pa.waitForFunction(()=>/DIMATIKAN/.test(document.getElementById('pSt').textContent),null,{timeout:20000});
    await pa.click('#pTest'); await pa.waitForFunction(()=>/Tidak dihantar/.test(document.getElementById('pMsg').textContent),null,{timeout:20000});
    if(SHOTS) await pa.screenshot({path:SHOTS+'/admin-push.png'});
    await pa.goto('http://127.0.0.1:8088/admin-ciri.html'); await pa.waitForSelector('[data-row="pushTelefon"] button:not([disabled])',{timeout:30000});
    say('AKTIF'); await pa.click('[data-row="pushTelefon"] button'); await pa.waitForFunction(()=>/AKTIF/.test(document.querySelector('[data-row="pushTelefon"] .pill').textContent),null,{timeout:20000});
    ok((await dbGet('settings/features/pushTelefon/on'))===true,'suis aktif');
    await cr.grantPermissions(['notifications'],{origin:'http://127.0.0.1:8088'}); // pengguna membenarkan notifikasi
    await prp.reload(); await prp.waitForFunction(()=>!/Menyemak/.test(document.getElementById('pushMsg').textContent),null,{timeout:30000});
    const txt=await prp.textContent('#pushMsg'); ok(await prp.isVisible('#pushOn')&&/walaupun app ditutup/.test(txt),'butang hidupkan: '+txt);
    if(SHOTS) await prp.screenshot({path:SHOTS+'/komuniti-push.png'});
    await pa.goto('http://127.0.0.1:8088/admin-ciri.html'); await pa.waitForSelector('[data-row="pushTelefon"] button');
    say('HENTI'); await pa.click('[data-row="pushTelefon"] button'); await pa.waitForTimeout(800); });
  await T('Aliran Marketplace: kedai sahkan item satu persatu (kad kekal terbuka) → Rider dikunci sehingga Siap → selepas Rider ambil, kedai tiada butang Batal', async()=>{
    const vUid=await mkUser('vendor.ujian@example.test','Rahsia123!',true), FID='mkFLOW0001', now=Date.now();
    await dbPut('vendors/'+vUid,{approved:true,name:'Vendor Ujian',shop:'Kedai Ujian',email:'vendor.ujian@example.test'});
    await dbPut('vshops/'+vUid,{name:'Kedai Ujian',cat:'Makanan & Minuman',open:true,approved:true,lat:6.125,lng:102.238});
    await dbPut('vorders/'+vUid+'/'+FID,{status:'diterima',delivery:true,ref:'F1',createdAt:now,customerUid:'custX',name:'Aiman',phone:'0123456789',addr:'Rumah Aiman',pay:'cash',sub:10,total:10,items:{i0:{n:'Nasi Ayam',q:1,p:8},i1:{n:'Teh Ais',q:1,p:2}},riderUid:rUid,riderName:'Rider Ujian',riderStatus:'diterima',t:{diterima:now}});
    await dbPut('orders/'+FID,{status:'diterima',riderUid:rUid,ref:'F1',createdAt:now,service:'Marketplace',vehicle:'Motosikal',km:2,price:5,pay:'cash',need:15,pick:{lat:6.125,lng:102.238,addr:'Kedai Ujian'},drop:{lat:6.13,lng:102.25,addr:'Rumah Aiman'},marketplace:{vendorUid:vUid,ref:'F1'},vendorStatus:'diterima',vendorCheck:{done:0,total:2},pickPhoto:'data:image/gif;base64,R0lGODlhAQABAAAAACw=',t:{diterima:now}});
    const cv=await ctx(), pvd=await cv.newPage(); watch(pvd); await pvd.setViewportSize({width:390,height:844});
    await pvd.goto('http://127.0.0.1:8088/vendor.html'); await pvd.waitForFunction(()=>window.RKB&&RKB.auth,null,{timeout:30000});
    await pvd.evaluate(()=>RKB.auth.signInWithEmailAndPassword('vendor.ujian@example.test','Rahsia123!'));
    const card='#olist details.oc[data-oid="'+FID+'"]';
    await pvd.waitForSelector(card+' [data-chk="i0"]',{state:'attached',timeout:30000});
    await pvd.evaluate(()=>{ try{ go('order') }catch(e){} });
    ok(await pvd.$eval(card,d=>d.open),'kad pesanan disediakan terbuka');
    ok(await pvd.$eval(card,d=>{const b=d.querySelector('.order-details [data-a="rdy"]');return !!b&&b.disabled}),'"Dah siap" dalam kad & dikunci sebelum semua item disahkan');
    ok(await pvd.$eval(card,d=>!!d.querySelector('.order-details .rider-assigned-card')&&!!d.querySelector('.order-details .acts [data-a="can"]')),'butang kekal dalam kad walaupun Rider ditugaskan');
    // Rider: butang ambil barang dikunci selagi kedai belum Siap
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForSelector('#tabs [data-t="aktif"]',{timeout:30000}); await prp.click('#tabs [data-t="aktif"]'); await prp.waitForFunction(id=>/Menunggu kedai sahkan item \(0\/2\)/.test((document.querySelector('[data-k="'+id+'"][data-a="lock"]')||{}).textContent||''),FID,{timeout:30000});
    // V97: 'Lihat info' Rider dibuka sebagai popup yang kekal terbuka walaupun senarai dikemas kini (7 s)
    await prp.click('details[data-k="'+FID+'"] summary.order-summary');
    await prp.waitForSelector('#ocPop:not([hidden]) #ocpB [data-a="lock"]',{timeout:5000});
    await prp.waitForTimeout(8000);
    ok(await prp.$eval('#ocPop',p=>!p.hidden&&/Menunggu kedai/.test(p.textContent)),'Rider: popup Lihat info kekal terbuka selepas kemas kini senarai');
    await prp.click('#ocPop .ocp-x'); ok(await prp.$eval('#ocPop',p=>p.hidden),'Rider: popup ditutup dengan ✕');
    await pvd.$eval(card+' [data-chk="i0"]',c=>c.click());
    for(let i=0;i<20&&!(await dbGet('vorders/'+vUid+'/'+FID+'/chk/i0'));i++) await pvd.waitForTimeout(300);
    await pvd.waitForFunction(s=>{const d=document.querySelector(s);return d&&d.querySelector('[data-chk="i0"]').checked},card,{timeout:15000});
    ok(await pvd.$eval(card,d=>d.open),'kad kekal terbuka selepas item disahkan (kemas kini masa nyata)');
    ok(await pvd.$eval(card+' [data-a="rdy"]',b=>b.disabled),'masih dikunci (1/2)');
    ok((await dbGet('orders/'+FID+'/vendorCheck/done'))===1,'kemajuan dicerminkan kepada Rider');
    await pvd.$eval(card+' [data-chk="i1"]',c=>c.click());
    await pvd.waitForFunction(s=>{const b=document.querySelector(s+' [data-a="rdy"]');return b&&!b.disabled},card,{timeout:15000});
    await pvd.click(card+' [data-a="rdy"]');
    for(let i=0;i<20&&(await dbGet('vorders/'+vUid+'/'+FID+'/status'))!=='siap';i++) await pvd.waitForTimeout(300);
    ok((await dbGet('orders/'+FID+'/vendorStatus'))==='siap','status Siap dicerminkan');
    await pvd.waitForFunction(s=>/Rider dalam perjalanan/.test((document.querySelector(s)||{}).textContent||''),card,{timeout:15000});
    if(SHOTS) await pvd.screenshot({path:SHOTS+'/kedai-sahkan-item.png'});
    // Rider kini boleh ambil barang
    await prp.reload(); await prp.waitForSelector('#tabs [data-t="aktif"]',{timeout:30000}); await prp.click('#tabs [data-t="aktif"]'); await prp.waitForSelector('[data-k="'+FID+'"][data-a="diambil"]',{state:'attached',timeout:30000});
    await prp.$eval('[data-k="'+FID+'"][data-a="diambil"]',b=>b.click());
    for(let i=0;i<30&&(await dbGet('orders/'+FID+'/status'))!=='diambil';i++) await prp.waitForTimeout(300);
    ok((await dbGet('orders/'+FID+'/status'))==='diambil','Rider ambil barang selepas Siap');
    await pvd.waitForFunction(s=>{const d=document.querySelector(s);return d&&d.querySelector('[data-a="fin"]')&&!d.querySelector('[data-a="can"]')},card,{timeout:20000});
    ok(/tidak boleh dibatalkan|Sahkan diserah kepada Rider/.test(await pvd.textContent(card)),'tiada Batal selepas diambil');
    if(SHOTS) await pvd.screenshot({path:SHOTS+'/kedai-selepas-diambil.png'});
    await cv.close();
  });
  await T('Gambar produk (Cloudinary Free, signed): pilih → semak 5MB & format → muat naik 3 gambar dengan kemajuan → internet putus & cuba semula tanpa berganda → edit/tukar/padam → muat semula & log masuk semula → pelanggan nampak', async()=>{
    const gUid=await mkUser('vendor.gambar@example.test','Rahsia123!',true);
    await dbPut('vendors/'+gUid,{approved:true,name:'Vendor Gambar',shop:'Kedai Gambar',email:'vendor.gambar@example.test'});
    await dbPut('vshops/'+gUid,{name:'Kedai Gambar',cat:'Makanan & Minuman',open:true,approved:true,lat:6.125,lng:102.238});
    const cg=await ctx(); await cg.route('https://res.cloudinary.com/**',r=>{const m=/\/v\d+\/(.+)\.(\w+)$/.exec(new URL(r.request().url()).pathname),x=m&&CLD.store[m[1]];x?r.fulfill({body:x.data,contentType:'image/'+(x.format==='jpg'?'jpeg':x.format)}):r.fulfill({status:404,body:''})});
    const pg=await cg.newPage(); watch(pg); pg.setDefaultTimeout(30000); await pg.setViewportSize({width:390,height:844}); const step=t=>console.log('[gambar] '+t);
    const login=async()=>{ await pg.goto('http://127.0.0.1:8088/vendor.html'); await pg.waitForFunction(()=>window.RKB&&RKB.auth,null,{timeout:30000}); await pg.evaluate(()=>RKB.auth.signInWithEmailAndPassword('vendor.gambar@example.test','Rahsia123!')); await pg.waitForSelector('#addI',{state:'attached',timeout:30000}); await pg.waitForFunction(()=>!document.getElementById('app').classList.contains('hide'),null,{timeout:30000}); await pg.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'}); await pg.click('.nav button[data-n="menu"]'); };   // animasi berterusan menghalang klik 'stabil' Playwright
    await login(); step('log masuk'); try{ await pg.click('#addI',{timeout:15000}); }catch(e){ if(SHOTS) await pg.screenshot({path:SHOTS+'/gambar-debug.png'}); throw new Error('addI: '+e.message.split('\n').slice(0,6).join(' / ')); } await pg.waitForSelector('.modal #mi',{state:'attached'});
    await pg.setInputFiles('#mi',{name:'besar.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(26*1024*1024,1)});
    ok(/melebihi 25MB/.test(await pg.textContent('#merr')),'25MB: '+await pg.textContent('#merr'));
    await pg.setInputFiles('#mi',{name:'anim.gif',mimeType:'image/gif',buffer:Buffer.from('GIF89a')});
    ok(/Format tidak disokong/.test(await pg.textContent('#merr')),'format: '+await pg.textContent('#merr'));
    await pg.fill('#mn','Burger Ujian'); await pg.fill('#mp','7');
    await pg.setInputFiles('#mi',[1,2,3].map(i=>({name:'g'+i+'.png',mimeType:'image/png',buffer:makePng(600+i*10,400,[200,40*i,30])})));
    ok(/3 gambar berjaya dipilih/.test(await pg.textContent('#imgStat')),'dipilih');
    ok(await pg.locator('#imgPreview img').count()===3,'pratonton 3');
    await pg.setInputFiles('#mi',[{name:'g4.png',mimeType:'image/png',buffer:makePng(300,300,[1,2,3])}]);
    ok(/Maksimum 3/.test(await pg.textContent('#merr')),'had 3');
    // Internet terputus semasa muat naik → mesej jelas + Cuba semula; butiran produk sudah disimpan sekali
    step('pilih ok'); CLD.failNext=1; await pg.click('#msv');
    await pg.waitForFunction(()=>/Muat naik gambar gagal/.test(document.getElementById('merr').textContent)&&document.getElementById('msv').textContent==='Cuba muat naik semula',null,{timeout:60000});
    ok(/Internet terputus|Cuba muat naik semula/.test(await pg.textContent('#merr'))&&/Produk sudah disimpan/.test(await pg.textContent('#imgStat')),'sebab: '+await pg.textContent('#merr'));
    const items1=Object.entries((await dbGet('vmenu/'+gUid))||{}).filter(([k,v])=>/^burger ujian$/i.test(v.n));
    ok(items1.length===1&&!items1[0][1].img,'butiran disimpan sekali, tiada gambar separa');
    if(SHOTS) await pg.screenshot({path:SHOTS+'/gambar-gagal-cuba-semula.png'});
    step('cuba semula'); await pg.click('#msv'); await pg.waitForSelector('.modal',{state:'detached',timeout:60000});
    const all=Object.entries((await dbGet('vmenu/'+gUid))||{}).filter(([k,v])=>/^burger ujian$/i.test(v.n));
    ok(all.length===1,'produk berganda: '+all.length);
    const [iid,it]=all[0];
    ok(it.imageCount===3&&it.imageUrls.length===3&&it.cloudinaryPublicIds.length===3&&it.productId===iid&&it.updatedAt>0,'rekod: '+JSON.stringify(it));
    ok(it.imageUrls.every(u=>u.startsWith('https://res.cloudinary.com/'+CLD_NAME+'/'))&&!JSON.stringify(it).includes('base64'),'URL HTTPS, tiada Base64');
    ok(CLD.uploads===3&&Object.values(CLD.store).filter(x=>x.public_id.includes(iid)).every(x=>x.format==='webp'),'3 muat naik WebP (tiada muat naik semula yang berganda): '+CLD.uploads);
    await pg.waitForSelector('#mlist img[src^="https://res.cloudinary.com/"], img[src^="https://res.cloudinary.com/"]',{timeout:20000});
    step('simpan ok');
    // Edit: buang gambar pertama, tambah satu baharu → gambar lain kekal, lama dipadam
    await pg.click('[data-m="edit"][data-id="'+iid+'"]'); await pg.waitForSelector('.modal [data-rmkeep="0"]');
    ok(await pg.locator('.modal [data-rmkeep]').count()===3,'3 gambar sedia ada dimuatkan');
    await pg.click('.modal [data-rmkeep="0"]');
    await pg.setInputFiles('#mi',[{name:'baru.png',mimeType:'image/png',buffer:makePng(500,500,[10,180,90])}]);
    await pg.click('#msv'); await pg.waitForSelector('.modal',{state:'detached',timeout:60000});
    const it2=await dbGet('vmenu/'+gUid+'/'+iid);
    ok(it2.imageCount===3&&it2.imageUrls[0]===it.imageUrls[1]&&it2.imageUrls[1]===it.imageUrls[2]&&!it2.imageUrls.includes(it.imageUrls[0]),'edit/tukar: '+JSON.stringify(it2.imageUrls));
    ok(CLD.destroyed.includes(it.cloudinaryPublicIds[0]),'gambar dibuang dipadam dari Cloudinary');
    // Padam semua gambar → rekod dikemas kini
    await pg.click('[data-m="edit"][data-id="'+iid+'"]'); await pg.waitForSelector('.modal [data-rmkeep="0"]');
    await pg.click('.modal #imgClear'); await pg.click('#msv'); await pg.waitForSelector('.modal',{state:'detached',timeout:60000});
    const it3=await dbGet('vmenu/'+gUid+'/'+iid); ok(it3.imageCount===0&&!it3.img&&/^burger ujian$/i.test(it3.n),'padam gambar: '+JSON.stringify(it3));
    // Tambah semula satu gambar, kemudian muat semula + log masuk semula → gambar muncul semula
    await pg.click('[data-m="edit"][data-id="'+iid+'"]'); await pg.waitForSelector('.modal #mi',{state:'attached'});
    await pg.setInputFiles('#mi',[{name:'akhir.png',mimeType:'image/png',buffer:makePng(640,480,[220,120,20])}]);
    await pg.click('#msv'); await pg.waitForSelector('.modal',{state:'detached',timeout:60000});
    const url=(await dbGet('vmenu/'+gUid+'/'+iid)).img[0];
    await pg.reload(); await pg.waitForFunction(()=>window.RKB&&RKB.auth&&!document.getElementById('app').classList.contains('hide'),null,{timeout:30000}); await pg.click('.nav button[data-n="menu"]');
    await pg.waitForSelector('img[src="'+url+'"]',{timeout:20000});
    await pg.evaluate(()=>RKB.auth.signOut()); await login();
    await pg.waitForSelector('img[src="'+url+'"]',{timeout:20000});
    ok(await pg.$eval('img[src="'+url+'"]',i=>i.complete&&i.naturalWidth>0),'gambar dipaparkan selepas log masuk semula');
    if(SHOTS) await pg.screenshot({path:SHOTS+'/gambar-menu-vendor.png'});
    step('relogin ok');
    // Pelanggan melihat gambar produk
    await ps.goto('http://127.0.0.1:8088/customer-shop.html?kedai='+gUid);
    await ps.waitForSelector('img[src="'+url+'"]',{state:'attached',timeout:30000});
    if(SHOTS) await ps.screenshot({path:SHOTS+'/gambar-pelanggan.png'});
    await cg.close();
  });
  await T('Komuniti: Pelanggan baharu tanpa profil → isi nama/telefon/alamat terus dalam Komuniti → disimpan untuk semua (tanpa OTP) → boleh berkongsi', async()=>{
    const cn=await ctx(), pn=await cn.newPage(); watch(pn); await pn.setViewportSize({width:390,height:844});
    await pn.goto('http://127.0.0.1:8088/customer.html'); await pn.waitForFunction(()=>window.RKB&&RKB.ensureGuestAuth,null,{timeout:30000});
    const uid=await pn.evaluate(async()=>{ const u=await RKB.ensureGuestAuth(); return u.uid; });
    await pn.goto('http://127.0.0.1:8088/komuniti.html'); await pn.waitForSelector('#cmp .cpf .cpN',{timeout:30000});
    ok(/Lengkapkan maklumat Pelanggan/.test(await pn.textContent('#cmp')),'suapan: borang maklumat Pelanggan terus dalam Komuniti');
    await pn.click('#nav [data-v="prof"]'); await pn.waitForSelector('#prof .cpf',{timeout:10000});
    ok(!/Profil tidak ditemui/.test(await pn.textContent('#prof')),'tab Profil: tiada "Profil tidak ditemui"');
    await pn.click('#prof [data-cps]'); ok(/nama penuh/i.test(await pn.textContent('#prof .cpM')),'semakan: nama kosong ditolak dengan mesej jelas');
    await pn.fill('#prof .cpN','Siti Ujian Komuniti'); await pn.fill('#prof .cpP','019-876 5432'); await pn.fill('#prof .cpA','No 5, Jalan Hamzah, 15050 Kota Bharu');
    if(SHOTS) await pn.screenshot({path:SHOTS+'/komuniti-borang-pelanggan.png'});
    await Promise.all([pn.waitForNavigation({timeout:30000}), pn.click('#prof [data-cps]')]);
    await pn.waitForFunction(()=>/Siti U\. · Pelanggan/.test(document.getElementById('who').textContent),null,{timeout:30000});
    ok(!(await pn.$('#cmp .cpf')),'selepas simpan: borang hilang, penyusun siaran dibuka');
    const c=await dbGet('customers/'+uid);
    ok(c&&c.name==='Siti Ujian Komuniti'&&c.phone==='60198765432'&&c.profileComplete===true&&c.phoneVerified!==true,'disimpan di customers/{uid}; telefon dinormalkan; TIDAK ditanda disahkan OTP');
    await pn.goto('http://127.0.0.1:8088/customer.html'); await pn.waitForFunction(()=>document.querySelector('#customerAddress').value.indexOf('Jalan Hamzah')>=0,null,{timeout:30000});
    ok(/^siti ujian komuniti$/i.test(await pn.inputValue('#name')),'app Pelanggan: maklumat yang sama dimuatkan (simpan sekali untuk semua)');
    if(SHOTS) await pn.screenshot({path:SHOTS+'/komuniti-selepas-simpan.png'});
    await pn.evaluate((async(em)=>{const u=firebase.auth().currentUser; if(u.isAnonymous) await u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(em,'Rahsia123!')); await u.getIdToken(true);}),'komuniti.pelanggan@example.test');   // anti-scam LIVE: daftar akaun sebelum menempah (UID kekal)
    const od=await pn.evaluate(async()=>{ try{ const r=await MYRIDERKU_V81.createOrder({orderId:'KOMTEST'+Date.now(),contact:{phone:'0198765432'},order:{km:2,vehicle:'Motor',service:'Hantar barang',pay:'cash',pick:{lat:6.12,lng:102.24,addr:'Pasar Siti Khadijah'},drop:{lat:6.13,lng:102.25,addr:'Jalan Hamzah'}}}); return {ok:true,d:r.data}; }catch(e){ return {ok:false,m:e.message}; } });
    ok(od.ok&&od.d&&od.d.orderId,'tempahan Rider berjaya tanpa OTP selepas profil disimpan: '+JSON.stringify(od));
    const oc=await dbGet('orderContacts/'+od.d.orderId); ok(oc&&oc.phone==='60198765432'&&oc.phoneVerified===false,'kontak pesanan: telefon profil + ditanda belum disahkan OTP');
    const od2=await pn.evaluate(async()=>{ try{ await MYRIDERKU_V81.createOrder({orderId:'KOMTESTX'+Date.now(),contact:{phone:'0123456780'},order:{km:2,vehicle:'Motor',service:'Hantar barang',pay:'online',pick:{lat:6.12,lng:102.24,addr:'A1'},drop:{lat:6.13,lng:102.25,addr:'B1'}}}); return 'lulus'; }catch(e){ return e.code+' '+e.message; } });
    ok(/failed-precondition/.test(od2),'telefon berbeza daripada profil ditolak: '+od2);
    await dbPut('orders/'+od.d.orderId,null); await dbPut('orderContacts/'+od.d.orderId,null);   // jangan ganggu ujian Rider seterusnya
    await cn.close(); });
  await T('Rider OS (FASA 1): pilihan Rider → pintu besi → ONLINE dengan GPS sebenar → radar → Sasaran Dikesan → leret terima → tugas aktif; pesanan diambil Rider lain → amaran ditutup; kembali Classic', async()=>{
    await cr.grantPermissions(['geolocation'],{origin:'http://127.0.0.1:8088'}); await cr.setGeolocation({latitude:6.1200,longitude:102.2400,accuracy:8});
    await dbPut('settings/features/riderOS',{on:true,by:'ujian',at:Date.now()});
    await dbPut('settings/features/riderAktif',{on:true,by:'ujian',at:Date.now()});
    // kosongkan tugas aktif Rider daripada ujian terdahulu supaya Rider boleh menerima pesanan baharu (data ujian sahaja)
    const all=(await dbGet('orders'))||{}; for(const [k,o] of Object.entries(all)) if(o&&o.riderUid===rUid&&['diterima','diambil'].includes(o.status)) await dbPut('orders/'+k+'/status','selesai');
    await dbPut('riders/'+rUid+'/walletReserved',0);
    await prp.goto('http://127.0.0.1:8088/rider.html'); await prp.waitForSelector('#rosTry',{timeout:40000});
    ok(!(await prp.evaluate(()=>document.body.classList.contains('ros-on'))),'lalai Classic');
    for(let i=0;i<5&&await prp.isVisible('#job');i++){ await prp.evaluate(()=>document.getElementById('jSkip').click()); await prp.waitForTimeout(400); }   // tawaran order sebenar daripada ujian terdahulu
    await prp.click('#rosTry'); await prp.waitForSelector('#rosGateOn, #rosRadar',{timeout:20000});
    if(await prp.$('#rosRadar')){ await prp.click('#rosClose'); await prp.waitForSelector('#rosGate',{timeout:20000}); ok((await dbGet('riders/'+rUid+'/online'))!==true,'TUTUP PINTU → OFFLINE → pintu besi tertutup semula'); await prp.waitForFunction(()=>{const g=document.querySelector('#rosGate');return g&&!g.classList.contains('shut')},{timeout:5000}); }
    // Skrin pembuka: pintu besi penuh skrin, butang ON sebenar di atas bulatan ON dalam gambar
    const gt=await prp.evaluate(()=>{const g=document.querySelector('#rosGate'),on=document.querySelector('#rosGateOn'),ir=document.querySelector('#rosGate .ros-iris');if(!g||!on||!ir)return null;const b=on.getBoundingClientRect(),st=document.querySelector('#rosGate .ros-gst').getBoundingClientRect();
      return {full:g.getBoundingClientRect().height>=innerHeight-1,img:/rider-os-gate\.jpg/.test(getComputedStyle(ir).backgroundImage),onVis:b.top>0&&b.bottom<innerHeight&&b.width>100,cx:Math.round(b.left+b.width/2-(st.left+st.width/2)),cyPct:Math.round((b.top+b.height/2-st.top)/st.height*1000)/10,tabsCovered:document.elementFromPoint(innerWidth/2,innerHeight-30).closest('#rosGate')!=null}});
    ok(gt&&gt.full&&gt.img&&gt.onVis&&Math.abs(gt.cx)<=1&&gt.cyPct>74&&gt.cyPct<77&&gt.tabsCovered,'pintu besi: gambar penuh skrin, butang ON pada bulatan ON: '+JSON.stringify(gt));
    const imgOk=await prp.evaluate(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r(null);i.src='rider-os-gate.jpg'}));
    ok(imgOk==='770x1488','gambar pintu dimuatkan: '+imgOk);
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-gate.png'});
    await prp.click('#rosGateSkip'); await prp.waitForSelector('#rosGate',{state:'detached',timeout:5000});
    ok(await prp.isVisible('#rosOpen')&&(await dbGet('riders/'+rUid+'/online'))!==true,'Kekal OFFLINE: skrin pintu ditutup, Rider kekal OFFLINE');
    await prp.evaluate(()=>{RiderOS.gate.skip=false}); await prp.click('#rosTabs button[data-v="cmd"]'); await prp.waitForSelector('#rosGateOn',{timeout:5000});
    ok((await dbGet('riderPrefs/'+rUid+'/ui'))==='os','pilihan disimpan pelayan');
    ok(await prp.isHidden('#app')&&await prp.isVisible('#rosTabs'),'Command Centre menggantikan paparan Classic');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-pintu.png'});
    const hit=await prp.evaluate(()=>{const b=document.querySelector('#rosGateOn'),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {dis:b.disabled,top:e?(e.id||e.className||e.tagName)+'':null,cls:document.querySelector('#rosGate').className,r:[r.left,r.top,r.width,r.height].map(Math.round)}});
    ok(hit.top==='rosGateOn'&&!hit.dis,'butang ON boleh ditekan: '+JSON.stringify(hit));
    try{ await prp.click('#rosGateOn',{timeout:15000}); }catch(e){ const vv=await prp.evaluate(()=>{const b=document.querySelector('#rosGateOn').getBoundingClientRect(),g=document.querySelector('#rosGate .ros-gst').getBoundingClientRect();return {b:[b.x,b.y,b.width,b.height].map(Math.round),gst:[g.x,g.y,g.width,g.height].map(Math.round),sx:scrollX,sy:scrollY,iw:innerWidth,ih:innerHeight,dw:document.documentElement.scrollWidth,vv:visualViewport?[visualViewport.offsetLeft,visualViewport.offsetTop,visualViewport.scale,visualViewport.width]:null}}).catch(x=>String(x)); throw new Error('klik ON: '+JSON.stringify(vv)+' '+String(e.message).replace(/\n/g,' ¶ ').replace(/\x1b\[\d+m/g,'').slice(0,500)); }
    await prp.waitForSelector('#rosGate.open',{timeout:30000});
    await prp.waitForTimeout(800); const mid=await prp.evaluate(()=>{const ir=document.querySelector('#rosGate .ros-iris');if(!ir)return null;const cs=getComputedStyle(ir),m=new DOMMatrix(cs.transform);return {hole:Math.round(parseFloat(cs.getPropertyValue('--hole'))),deg:Math.round(Math.atan2(m.b,m.a)*180/Math.PI),scale:Math.round(Math.hypot(m.a,m.b)*100)/100}});
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-gate-buka.png'});
    ok(mid&&mid.hole>0&&mid.deg!==0&&mid.scale>1,'tekan ON → pusaran: berpusing, membesar, lubang terbuka dari tengah: '+JSON.stringify(mid));
    await prp.waitForSelector('#rosGate',{state:'detached',timeout:5000}); await prp.waitForSelector('#rosRadar',{timeout:30000});
    for(let i=0;i<25&&(await dbGet('riders/'+rUid+'/online'))!==true;i++) await prp.waitForTimeout(200);
    ok((await dbGet('riders/'+rUid+'/online'))===true,'ONLINE selepas GPS sebenar (melalui fungsi Classic) → COMMAND CENTRE');
    ok(await prp.evaluate(()=>{const s=document.querySelector('#rosSwT');return !!s&&s.classList.contains('on')&&/ONLINE/.test(s.textContent)}),'suis ONLINE/OFFLINE di kepala Command Centre (hijau, ONLINE)');
    await prp.evaluate(()=>{ if(window.MRK_AKTIF){ MRK_AKTIF.lastPing=0; } });
    await prp.waitForFunction(()=>{const e=document.querySelector('.ros-akt');return e&&!e.hidden&&/ONLINE hari ini/.test(e.textContent)&&/Streak/.test(e.textContent)},null,{timeout:45000});
    const ak=await dbGet('riderOn/'+rUid); ok(ak&&ak.last>0&&ak.d,'Rider Aktif: ping sebenar direkod di pelayan '+JSON.stringify(ak&&{last:!!ak.last}));
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-aktif.png'});
    const now=Date.now(), O=(id,lat,ref)=>({status:'baru',ref,service:'Penghantaran',vehicle:'Motosikal',km:2.1,price:6,pay:'online',need:0,customerUid:'custROS',createdAt:now,pick:{lat,lng:102.245,addr:'Kedai Radar '+ref},drop:{lat:6.13,lng:102.25,addr:'Rumah Pelanggan'}});
    await dbPut('orders/ordROS00001',O('ordROS00001',6.1215,'ROS1'));
    await prp.waitForSelector('#rosRadar .ros-blip',{timeout:30000});
    ok(/PESANAN · 0\.\d km/.test(await prp.textContent('#rosRadar .ros-mlab')),'peta: jarak sebenar dari GPS');
    const geo=await prp.evaluate(()=>{const c=document.querySelector('#rosRadar .leaflet-container'),me=document.querySelector('#rosRadar .ros-mei'),bl=document.querySelector('#rosRadar .ros-mblip');if(!c||!me||!bl)return null;const a=me.getBoundingClientRect(),b=bl.getBoundingClientRect();return {tiles:!!document.querySelector('#rosRadar .leaflet-tile-pane'),rings:document.querySelectorAll('#rosRadar .ros-rgl').length,dx:(b.left+b.width/2)-(a.left+a.width/2),dy:(b.top+b.height/2)-(a.top+a.height/2),attr:/OpenStreetMap/.test(c.textContent),size:[c.offsetWidth,c.offsetHeight],dbg:(()=>{try{const S=RiderOS.state,m=S.map,k=Object.keys(S.mk||{})[0];return {me:S.meM&&S.meM.getLatLng(),o:k&&S.mk[k].getLatLng(),pme:S.meM&&m.latLngToContainerPoint(S.meM.getLatLng()),po:k&&m.latLngToContainerPoint(S.mk[k].getLatLng()),z:m.getZoom(),sz:m.getSize()}}catch(e){return String(e)}})()}});
    ok(geo&&geo.tiles&&geo.attr&&geo.rings===3,'peta sebenar Leaflet/OpenStreetMap + 3 gelang jarak: '+JSON.stringify(geo));
    ok(geo.dx>0&&geo.dy<0,'penanda pesanan di lokasi pengambilan sebenar (timur laut Rider): '+JSON.stringify(geo));
    const sw=await prp.evaluate(()=>{const S=RiderOS.state,m=S.map,me=S.meM.getLatLng(),sw=document.getElementById('rosSw'),r=sw.getBoundingClientRect(),c=m.getContainer().getBoundingClientRect(),p=m.latLngToContainerPoint(me),q=m.latLngToContainerPoint([me.lat+S.range*1000/111320,me.lng]);
      return {vis:getComputedStyle(sw).display!=='none',cx:r.left+r.width/2-c.left-p.x,cy:r.top+r.height/2-c.top-p.y,w:sw.offsetWidth,ring:2*(p.y-q.y),fs:!!document.querySelector('#rosRadar .myr-map-fs-exit'),inView:p.y-(p.y-q.y)>=-2&&p.y+(p.y-q.y)<=c.height+2}});
    ok(sw.vis&&Math.abs(sw.cx)<4&&Math.abs(sw.cy)<4&&Math.abs(sw.w-sw.ring)<3&&sw.w>150,'sapuan radar berpusat pada Rider, saiz = bulatan jejari: '+JSON.stringify(sw));
    ok(sw.inView&&!sw.fs,'bulatan jejari penuh kelihatan; tiada butang skrin penuh bertindih: '+JSON.stringify(sw));
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-radar.png'});
    await prp.waitForSelector('#rosAlert:not(.hide) #rosSl',{timeout:30000});
    ok(await prp.isHidden('#job'),'modal Classic digantikan');
    ok(/Kedai Radar ROS1/i.test(await prp.textContent('#rosAlert'))&&/UPAH ANDA/.test(await prp.textContent('#rosAlert')),'butiran pesanan sebenar');
    ok(!/%|komisen/i.test(await prp.textContent('#rosAlert')),'tiada kadar komisen dipaparkan');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-sasaran.png'});
    const kb=await prp.$('#rosKn').then(e=>e.boundingBox()), sb=await prp.$('#rosSl').then(e=>e.boundingBox());
    await prp.mouse.move(kb.x+kb.width/2,kb.y+kb.height/2); await prp.mouse.down(); await prp.mouse.move(kb.x+60,kb.y+kb.height/2,{steps:4}); await prp.mouse.up();
    await prp.waitForTimeout(500); ok((await dbGet('orders/ordROS00001/status'))==='baru','leret separuh tidak menerima');
    await prp.mouse.move(kb.x+kb.width/2,kb.y+kb.height/2); await prp.mouse.down(); await prp.mouse.move(sb.x+sb.width-6,kb.y+kb.height/2,{steps:8}); await prp.mouse.up();
    await prp.waitForFunction(()=>document.getElementById('rosAlert').classList.contains('hide')&&!document.body.classList.contains('ros-cmd'),null,{timeout:20000});
    const acc=await dbGet('orders/ordROS00001'); ok(acc.status==='diterima'&&acc.riderUid===rUid,'diterima melalui acceptOrder sebenar: '+JSON.stringify([acc.status,acc.riderUid]));
    ok(await prp.waitForFunction(()=>{const l=document.getElementById('list');return l&&l.offsetParent&&/ROS1/.test(l.textContent)},null,{timeout:15000}).then(()=>true,()=>false),'tab PESANAN: tugas aktif (aliran Classic) | '+(await prp.textContent('#list')).slice(0,200));
    // pesanan kedua diambil Rider lain semasa amaran → amaran ditutup sendiri
    await dbPut('orders/ordROS00001/status','selesai');
    await prp.click('#rosTabs [data-v="cmd"]'); await dbPut('orders/ordROS00002',O('ordROS00002',6.1222,'ROS2'));
    await prp.waitForSelector('#rosAlert:not(.hide) #rosSl',{timeout:30000});
    await dbPut('orders/ordROS00002/riderUid','riderLain'); await dbPut('orders/ordROS00002/status','diterima');
    await prp.waitForFunction(()=>document.getElementById('rosAlert').classList.contains('hide'),null,{timeout:25000});
    ok((await dbGet('orders/ordROS00002/riderUid'))==='riderLain','tiada perubahan pada pesanan Rider lain');
    // Profil: tetapan audio & kembali Classic
    await prp.click('#rosTabs [data-v="prf"]'); await prp.waitForSelector('#rosMain [data-act="snd"]');
    ok(!/Suara Robot/.test(await prp.textContent('#rosMain')),'suara robot dibuang');
    await prp.click('#rosMain [data-a="mech"]'); ok(await prp.evaluate(()=>JSON.parse(localStorage.getItem('rosAudio')).mech===true),'tetapan audio disimpan');
    if(SHOTS) await prp.screenshot({path:SHOTS+'/rider-os-profil.png'});
    await prp.click('#rosTabs [data-v="arn"]'); await prp.waitForFunction(()=>/Mata Prestasi/.test(document.getElementById('rosMain').textContent),null,{timeout:20000});
    await prp.click('#rosTabs [data-v="prf"]'); await prp.click('#rosMain [data-act="classic"]');
    await prp.waitForFunction(()=>!document.body.classList.contains('ros-on')&&!document.getElementById('app').classList.contains('hide'),null,{timeout:20000});
    ok((await dbGet('riderPrefs/'+rUid+'/ui'))==='classic','kembali Classic disimpan');
    try{ await prp.evaluate(()=>{ if(window.online) {} }); }catch(e){}
  });
  await T('Tiada ralat JavaScript daripada modul PRO V2', async()=>{ ok(proErr.length===0,proErr.join(' | ')); });
  await T('Tiada ralat JavaScript pada halaman yang diuji', async()=>{ ok(errs.length===0,errs.join(' | ')); ok(alerts.length===0,'alert: '+alerts.join(' | ')); });
  await br.close(); srv.close();
  let pass=0; for(const r of R){ if(r[0]==='PASS')pass++; console.log(r.join(' | ')); } console.log(`\nJUMLAH UI: ${pass}/${R.length} PASS`); process.exit(pass===R.length?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
