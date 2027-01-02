/* v96-520: kemas paparan + alat Vendor/Rider ikut log masuk app sendiri. */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..');const rd=f=>fs.readFileSync(path.join(R,f),'utf8');
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
for(const f of ['vendor.html','rider.html']){const s=rd(f);
  ok(!/[^|]\bfirebase\.auth\(\)\.onAuthStateChanged/.test(s.replace(/\(\(window\.RKB&&RKB\.auth\)\|\|firebase\.auth\(\)\)/g,'OK')),f+': alat ikut RKB.auth, bukan log masuk Customer');
  ok(/main\.html\?as=(rider|vendor)/.test(s),f+': Main & Menang dibuka dengan akaun app ini');}
ok(/window\.MRK_APP_ROLE\|\|/.test(rd('common.js')),'common.js: halaman kecil boleh tetapkan peranan');
const pr=rd('peta-rider.html');ok(pr.indexOf("MRK_APP_ROLE=window.MYRIDERKU_ROLE='rider'")>0&&pr.indexOf('MRK_APP_ROLE')<pr.indexOf('src="common.js'),'peta-rider: guna log masuk Rider sebelum common.js');
const mm=rd('main.html');ok(mm.indexOf('MRK_APP_ROLE')>0&&mm.indexOf('MRK_APP_ROLE')<mm.indexOf('src="common.js'),'main.html: peranan ditetapkan sebelum common.js');
ok(/noOrd\('Pesanan ini belum dapat dibuka'\)/.test(rd('customer-track.html')),'jejak: pesanan yang tak dapat dibaca ada mesej + jalan keluar');
const vs=new Set();for(const f of fs.readdirSync(R).filter(x=>x.endsWith('.html')))for(const m of rd(f).matchAll(/common\.js\?v=([\w-]+)/g))vs.add(m[1]);
ok(vs.size===1,'semua halaman guna versi common.js yang sama: '+[...vs]);
ok(/myriderku-v96-\d+/.test(rd("sw.js")),"sw.js ada versi");
process.exit(bad?1:0);
