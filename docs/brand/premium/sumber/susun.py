import math,sys,os
import prem
from prem import *
from pathops import Path
from fontTools.ttLib import TTFont
from fontTools.pens.transformPen import TransformPen
def T(p,a=1,b=0,c=0,d=1,e=0,f=0):
    q=Path(); p.draw(TransformPen(q.getPen(),(a,b,c,d,e,f))); return q
F_=TTFont('montserrat-latin-800-italic.woff2');GS=F_.getGlyphSet();CM=F_.getBestCmap()
def huruf(t,x,y,h,jarak=0):
    s=h/F_['OS/2'].sCapHeight; r=Path()
    for ch in t:
        n=CM[ord(ch)]; q=Path(); GS[n].draw(TransformPen(q.getPen(),(s,0,0,-s,x,y))); r=U(r,q); x+=GS[n].width*s+jarak
    return r,x-jarak
bike=bina(); BIKE=lukis(); LUAR=svg(grow(bike,18)); GRIM=svg(grow(bike,27))
f=lambda p,c,x='':f'<path fill="{c}" d="{svg(p) if not isinstance(p,str) else p}" {x}/>'
G2='''
<radialGradient id="bg" cx=".5" cy=".42" r=".72"><stop offset="0" stop-color="#8C0711"/><stop offset=".42" stop-color="#4B0309"/><stop offset=".78" stop-color="#1A0205"/><stop offset="1" stop-color="#080102"/></radialGradient>
<radialGradient id="cahaya"><stop offset="0" stop-color="#FF2A2E" stop-opacity=".85"/><stop offset=".5" stop-color="#D90B18" stop-opacity=".32"/><stop offset="1" stop-color="#A00010" stop-opacity="0"/></radialGradient>
<radialGradient id="kilauan"><stop offset="0" stop-color="#FFFBE0"/><stop offset=".18" stop-color="#FFE48A" stop-opacity=".85"/><stop offset=".5" stop-color="#FFB01E" stop-opacity=".28"/><stop offset="1" stop-color="#FF8A00" stop-opacity="0"/></radialGradient>
<linearGradient id="bingkai" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset=".12" stop-color="#FFFBE2"/><stop offset=".26" stop-color="#E8A317"/><stop offset=".4" stop-color="#8F5604"/><stop offset=".52" stop-color="#FFD95E"/><stop offset=".62" stop-color="#FFF6CC"/><stop offset=".76" stop-color="#D08A0C"/><stop offset=".9" stop-color="#7A4702"/><stop offset="1" stop-color="#FFE08A"/></linearGradient>
<linearGradient id="bingkai2" x1=".9" y1="1" x2=".1" y2="0"><stop offset="0" stop-color="#FFF0B4"/><stop offset=".3" stop-color="#A66A08"/><stop offset=".55" stop-color="#FFE48A"/><stop offset=".8" stop-color="#7A4702"/><stop offset="1" stop-color="#FFF3C0"/></linearGradient>
<linearGradient id="lengkung" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#A86505" stop-opacity="0"/><stop offset=".22" stop-color="#E9A21A"/><stop offset=".5" stop-color="#FFF6CF"/><stop offset=".72" stop-color="#F3B32A"/><stop offset="1" stop-color="#B87408" stop-opacity="0"/></linearGradient>
<linearGradient id="ombak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B87408"/><stop offset=".2" stop-color="#FFCF45"/><stop offset=".42" stop-color="#FFFBE6"/><stop offset=".62" stop-color="#F6B62C"/><stop offset="1" stop-color="#A66204"/></linearGradient>
<linearGradient id="hurufg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff"/><stop offset=".52" stop-color="#CFC9D2"/><stop offset="1" stop-color="#FAF8FA"/></linearGradient>
<linearGradient id="dalamh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A0510"/><stop offset="1" stop-color="#3A0106"/></linearGradient>
<linearGradient id="kaca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
'''
def nama(cx,y,w,garis=True,tm=False):
    """nama jenama: M khas (sama seperti M pada kotak) + YRIDERKU"""
    h=200; k=1.42
    MX=lambda d:T(P(d),k,0,0,k,-312*k,-366*k-44)
    kiri=MX('M358 368H400L465 455L460 515L398 442L362 548L312 568Z'); kanan=MX('M465 455L585 366H627L575 540L530 560L570 435L460 515Z')
    t,x1=huruf('YRIDERKU',405,h,h,3)
    gl=[P(f'M{a} {yy+5}C{a+60} {yy-8} {b-50} {yy-9} {b-8} {yy-9}C{b+4} {yy-7} {b+4} {yy+7} {b-8} {yy+9}C{b-50} {yy+10} {a+60} {yy+9} {a} {yy+5}Z') for a,b,yy in((-70,118,20),(-150,96,72),(-96,72,124),(-128,46,176))] if garis else []
    x0=-150 if garis else 0; s=w/(x1-x0); X=cx-w/2-x0*s
    q=lambda p:T(p,s,0,0,s,X,y)
    semua=U(kiri,kanan,t); badan=U(semua,*gl)
    dal=U(*[T(semua,e=-i*.35,f=i*2) for i in range(0,9)])
    o=f(q(grow(U(dal,badan),20)),'#0a0203')+f(q(grow(dal,11)),'url(#bingkai)')+f(q(grow(dal,5)),'#1c0306')+f(q(dal),'url(#dalamh)')
    o+=f(q(U(t,kanan)),'url(#hurufg)')+f(q(kiri),'url(#merah)')+f(q(I(kiri,P('M0 -60H330L150 90L0 60Z'))),'url(#kilat)')
    o+=''.join(f(q(p),'url(#krom)') for p in gl)
    if tm: tt,_=huruf('TM',x1+16,36,36); o+=f(q(grow(tt,9)),'#0a0203')+f(q(tt),'#F4E3B0')
    return o,s*(h),(X,s)
def pin(x,y,s):
    p=T(P('M0 0C-20 -62 -118 -150 -118 -238C-118 -305 -65 -356 0 -356C65 -356 118 -305 118 -238C118 -150 20 -62 0 0Z'),s,0,0,s,x,y); c=lambda r:C(x,y-238*s,r*s)
    e=lambda r:D(T(C(0,0,r),s,0,0,s*.3,x,y),T(C(0,0,r-11),s,0,0,s*.3,x,y))
    return f(e(70),'url(#emas)')+f(e(128),'url(#emas)','opacity=".8"')+f(e(190),'url(#emas)','opacity=".45"')+f(grow(p,16*s),'#0a0304')+f(grow(p,8*s),'url(#bingkai)')+f(p,'url(#merah)')+f(T(P('M-98 -238C-98 -300 -52 -338 4 -338C50 -338 86 -312 98 -270C40 -300 -50 -290 -98 -238Z'),s,0,0,s,x,y),'url(#kilat)')+f(c(58),'#5c0007')+f(c(52),'url(#krom2)')
def lengkung(cx,cy,R_):
    def cres(r1,dx,dy,r2): return D(C(cx,cy,r1),C(cx+dx,cy+dy,r2))
    pot=P(f'M{cx-R_*1.2} {cy-R_*1.2}H{cx+R_*1.2}V{cy-R_*.12}L{cx-R_*1.2} {cy+R_*.42}Z')
    return f(I(cres(R_,R_*.045,R_*.075,R_*.985),pot),'url(#lengkung)')+f(I(D(C(cx+R_*.03,cy+R_*.06,R_*.93),C(cx+R_*.06,cy+R_*.09,R_*.925)),pot),'url(#merah)','opacity=".75"')
def ombak(d=''):  # koordinat motosikal
    a='M-40 1210C60 1090 300 1070 620 1098C980 1130 1290 1170 1660 1090C1330 1240 960 1232 620 1186C330 1150 110 1150 -40 1210Z'
    b='M-40 1210C110 1150 330 1150 620 1186C960 1232 1330 1240 1660 1090C1340 1290 960 1280 610 1222C330 1180 110 1172 -40 1210Z'
    return f(grow(U(P(a),P(b)),12),'#0a0203')+f(P(a),'url(#ombak)')+f(P(b),'#8A4E02')+f(P('M60 1140C200 1092 420 1092 640 1112C960 1142 1200 1160 1420 1140C1180 1178 900 1160 640 1130C420 1106 220 1108 60 1140Z'),'#FFFDF0','opacity=".8"')
def motor(x,y,s,rim=True,omb=True,pn=False):
    r=f'<path fill="url(#bingkai)" d="{GRIM}"/>' if rim else ''
    return f'<g transform="translate({x} {y}) scale({s})">'+(pin(1610,610,1.0) if pn else '')+r+f'<path fill="#0a0304" d="{LUAR}"/>{BIKE}'+(ombak() if omb else '')+'</g>'
def cah(x,y,rx,ry,i='cahaya',o=1): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#{i})" opacity="{o}"/>'
def segi(x,y,w,r):
    k=r*.36  # sudut licin
    return P(f'M{x+r} {y}H{x+w-r}C{x+w-k} {y} {x+w} {y+k} {x+w} {y+r}V{y+w-r}C{x+w} {y+w-k} {x+w-k} {y+w} {x+w-r} {y+w}H{x+r}C{x+k} {y+w} {x} {y+w-k} {x} {y+w-r}V{y+r}C{x} {y+k} {x+k} {y} {x+r} {y}Z')
def latar(bentuk,id,penuh=False):
    """bentuk(inset) -> path"""
    b=[bentuk(i) for i in(0,14,58,70)]
    o='' if penuh else f(b[0],'url(#bingkai2)')+f(b[1],'url(#bingkai)')+f(b[2],'#3b1d00')
    d=b[3] if not penuh else P('M0 0H2048V2048H0Z')
    return o+f(d,'url(#bg)')+f'<clipPath id="{id}"><path d="{svg(d)}"/></clipPath><g clip-path="url(#{id})">'+cah(360,260,760,640)+cah(1780,1780,760,640,o=.9)+cah(1024,980,1050,560,o=.55)+f('M-50 1500C500 1420 900 1180 2100 180V420C1200 1300 600 1560 -50 1660Z','#FF2A2E','opacity=".07"')
IK=[ # troli, makanan, kotak, komuniti (ikon 100x100)
 lambda:U(S('M8 14H24L38 62H82L92 28H30',9),C(44,82,8),C(76,82,8)),
 lambda:U(S('M28 12V34M14 12V30C14 46 42 46 42 30V12M28 40V90',7),S('M72 90V12C56 22 54 46 58 56H72',8)),
 lambda:D(P('M50 6L92 26V74L50 94L8 74V26Z'),S('M50 50V94M8 26L50 48L92 26M30 15L71 36V52',5)),
 lambda:U(C(50,30,17),P('M20 88C20 62 32 53 50 53C68 53 80 62 80 88Z'),D(U(C(17,40,12),C(83,40,12),P('M-6 84C-6 64 4 57 17 57C30 57 40 64 40 84ZM60 84C60 64 70 57 83 57C96 57 106 64 106 84Z')),grow(P('M20 90C20 62 32 53 50 53C68 53 80 62 80 90Z'),6))) ]
def jalur(cx,y,s):
    o=''
    for i,g in enumerate(IK): o+=f(T(g(),s,0,0,s,cx+(i-1.5)*230*s-50*s,y),'url(#emas)')
    for i in(-1,0,1): o+=f(P(f'M{cx+i*230*s-1.5} {y+4*s}h3v{92*s}h-3Z'),'#C98A1A','opacity=".7"')
    return o
def fail(n,isi,vb='0 0 2048 2048'):
    open(n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><title>MYRIDERKU</title><defs>{GRAD}{G2}</defs>{isi}</svg>')
os.makedirs('out',exist_ok=True); os.chdir('out')
seg=lambda i:segi(24+i,24+i,2000-2*i,560-i); bul=lambda i:C(1024,1024,1000-i)
def isi_master(rim=True,strip=True):
    n,_,_=nama(1012,1405,1540,tm=True)
    return lengkung(1010,1010,840)+cah(760,300,240,60,'kilauan')+motor(306,290,.83,rim=rim,pn=True)+cah(760,1240,330,46,'kilauan',.9)+n+(cah(1024,1685,480,16,'kilauan')+jalur(1024,1735,.92) if strip else '')
fail('A-master-lencana',latar(seg,'a')+isi_master()+'</g>'+f(D(seg(14),T(seg(14),e=0,f=26)),'#FFFBE8','opacity=".5"'))
n,_,_=nama(1012,1375,1800,tm=True)
fail('A-master-telus',motor(196,40,.98,pn=True)+n,'0 0 2048 1760')
# B: profil sosial
def isi_sos(): 
    n,_,_=nama(1030,1428,1330,garis=False)
    return lengkung(1010,1030,850)+cah(740,255,240,60,'kilauan')+motor(308,308,.86,omb=True)+cah(780,1302,300,42,'kilauan',.8)+n
fail('B-sosial-bulat',latar(bul,'b')+isi_sos()+'</g>')
fail('B-sosial-segi',latar(lambda i:C(1024,1024,1000-i),'c',True)+'</g><g transform="translate(41 41) scale(.96)">'+cah(1024,1024,1130,1130,'cahaya',.5)+latar(bul,'b')+isi_sos()+'</g></g>')
# C: ikon app
def isi_app(): return lengkung(1010,1040,860)+cah(720,250,240,60,'kilauan')+motor(212,400,.985,omb=True)+cah(740,1530,340,46,'kilauan',.9)
fail('C-ikon-app',latar(seg,'d')+isi_app()+'</g>'+f(D(seg(14),T(seg(14),e=0,f=26)),'#FFFBE8','opacity=".5"'))
# favicon: M krom
def isi_m():
    k=4.55; MX=lambda d:T(P(d),k,0,0,k,1090-470*k,1010-467*k)
    a=MX('M358 368H400L465 455L460 515L398 442L362 548L312 568Z'); b=MX('M465 455L585 366H627L575 540L530 560L570 435L460 515Z'); s=U(a,b); dal=U(*[T(s,e=-i*2,f=i*9) for i in range(9)])
    return f(grow(dal,58),'#0a0203')+f(grow(dal,40),'url(#bingkai)')+f(grow(dal,12),'#1c0306')+f(dal,'url(#dalamh)')+f(b,'url(#hurufg)')+f(a,'url(#merah)')
fail('C-favicon',latar(seg,'e')+isi_m()+'</g>')
fail('simbol-skuter-telus',motor(60,30,1,omb=False),'0 0 1760 1270')
