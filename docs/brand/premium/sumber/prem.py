from mark import P,S,U,D,C,grow,svg
from pathops import PathOp,op
I=lambda a,b:op(a,b,PathOp.INTERSECTION)
R={}; L=[]   # lapisan (nama, path, isian)
def add(d,f): 
    p=P(d) if isinstance(d,str) else d; L.append((p,f)); return p
FW=(1418,985); BW=(425,985)
def roda(c):
    x,y=c
    add(C(x,y,186),'url(#tayar)'); add(D(C(x,y,186),C(x-6,y+7,184)),'url(#rimlight)')
    add(D(C(x,y,136),C(x,y,112)),'url(#emas)'); add(D(C(x,y,112),C(x,y,106)),'#5a3200')
    add(C(x,y,106),'url(#dalam)')
    import math
    for i in range(5):
        a=math.radians(72*i-90); s=lambda r,da:(x+r*math.cos(a+da),y+r*math.sin(a+da))
        q=[s(24,-.7),s(110,-.10),s(110,.10),s(24,.7)]
        add('M'+'L'.join('%.1f %.1f'%k for k in q)+'Z','url(#krom)' if i%5 in(0,1,4) else 'url(#kromg)')
    add(C(x,y,30),'url(#emas)'); add(C(x,y,15),'#1a0506')
def bina():
    L.clear()
    roda(BW); roda(FW)
    hitam='M640 600L700 330L852 290L930 370L1010 470L1130 480L1200 440L1330 560L1260 640L1250 740L1130 960L1150 1000L560 990L700 900L230 716L200 640Z'
    add(hitam,'url(#hitam)')
    add(U(P('M540 780L770 930L640 975L590 960Z'),P('M236 712L450 800L300 860Z'),P('M1230 540L1382 582L1360 660L1240 640Z')),'#0a0304')
    # gril belakang + lengan ayun
    add('M150 902C180 850 220 800 262 768L316 770C268 800 205 850 150 902Z','url(#merahg)')
    add('M425 965L640 900L760 960L730 1000L425 1006Z','url(#kromg)')
    add('M268 925C290 850 350 806 420 806C455 806 480 812 506 828C410 822 335 850 268 925Z','url(#merah)')
    # kotak
    add('M697 312L852 296L735 470L650 630L620 640Z','url(#sisi)')
    add('M245 306H697L632 610C627 634 614 644 590 644H180C158 644 149 628 154 608L228 326C231 314 236 306 245 306Z','url(#kotak)')
    add('M245 306H697L692 328H239C240 314 240 306 245 306Z','#7d0009')
    add('M168 560C300 600 480 590 646 545L632 610C627 634 614 644 590 644H180C158 644 149 628 154 608Z','url(#bayang)')
    add('M240 330H692L672 420C520 380 360 380 214 432Z','url(#kilat)')
    add('M232 306C250 268 290 232 335 228H762C805 234 832 264 854 299L828 312L700 306Z','url(#krom)')
    add('M262 294C278 268 302 250 335 246H718C702 258 690 274 683 294Z','url(#merah)')
    add('M300 262C312 252 322 248 335 247H712C704 252 698 257 694 262Z','url(#kilat)')
    add('M704 306C716 276 740 258 764 256C792 262 812 280 830 300L786 334Z','url(#merahg)')
    for y,x0,x1 in((389,96,312),(460,8,286),(519,100,264),(580,14,190)):
        add(f'M{x0} {y+6}C{x0+70} {y-10} {x1-60} {y-13} {x1-10} {y-13}C{x1+5} {y-10} {x1+5} {y+10} {x1-10} {y+13}C{x1-60} {y+14} {x0+70} {y+12} {x0} {y+6}Z','url(#krom)')
    add('M364 376H406L471 463L591 374H633L581 548L536 568L576 443L466 523L404 450L368 556L318 576Z','#5c0007')
    add('M358 368H400L465 455L585 366H627L575 540L530 560L570 435L460 515L398 442L362 548L312 568Z','url(#krom2)')
    # fairing belakang
    add('M212 706C330 688 560 686 712 706C790 722 870 770 914 805C906 840 892 880 888 914L880 944L720 927C660 870 520 770 212 706Z','url(#krom)')
    add('M365 714C480 706 620 700 700 712C790 728 868 772 906 808C900 842 888 880 884 908C820 888 762 868 710 846C600 788 490 744 365 714Z','url(#merah)')
    add('M470 716C570 706 640 706 700 716C780 734 850 772 898 810C790 775 640 745 470 716Z','url(#kilat)')
    add('M640 812C720 838 810 860 893 868L884 908C820 888 762 868 710 846Z','url(#bayang)')
    # lantai + perisai hadapan
    add('M540 988C750 962 950 972 1148 990L1115 945C1160 870 1232 800 1247 745C1260 690 1236 640 1182 594L1215 584C1330 620 1430 690 1490 750L1566 830C1510 792 1440 780 1370 800C1260 832 1184 940 1176 1062C1050 1034 900 1022 720 1020Z','url(#merah)')
    add('M540 988C750 962 950 972 1148 990L1176 1062C1050 1034 900 1022 720 1020Z','url(#merahg)')
    add('M540 988C600 946 680 922 780 928L880 942L1085 966L1148 992C950 974 750 966 540 988Z','url(#krom)')
    add('M1190 600C1262 650 1300 690 1300 720C1250 760 1215 830 1150 975L1122 945C1165 870 1238 800 1252 745C1264 690 1240 640 1190 600Z','url(#bayang)')
    add('M1225 604C1310 634 1370 676 1412 712C1350 706 1302 716 1272 752C1284 690 1268 640 1225 604Z','url(#kilat)')
    add('M1203 880C1222 800 1268 738 1342 720C1410 708 1470 752 1520 800C1450 754 1392 748 1330 768C1270 790 1236 830 1203 880Z','url(#krom)')
    add('M1215 584C1345 606 1470 700 1572 838C1510 776 1450 738 1412 712C1360 660 1290 616 1215 584Z','url(#krom)')
    add('M1310 872L1358 844L1444 992L1400 1000Z','url(#merah)'); add('M1310 872L1326 863L1408 998L1400 1000Z','url(#merahg)')
    # kepala skuter
    add('M1172 456C1200 436 1240 430 1268 450L1334 554L1236 528C1226 492 1206 470 1172 456Z','url(#merah)')
    add('M1198 438C1242 422 1292 438 1322 470C1354 504 1374 542 1382 582L1326 554C1300 508 1268 462 1198 438Z','url(#krom)')
    add('M1290 470C1330 494 1356 530 1368 566L1336 550C1326 520 1310 494 1290 470Z','url(#lampu)')
    # kaki
    add('M688 640C760 608 850 596 960 598C1050 600 1106 612 1106 656C1100 712 1050 800 1002 892L1088 968L878 942C898 862 940 770 990 702L1042 660C930 662 800 666 688 640Z','url(#seluar)')
    add('M1042 660C1062 655 1080 650 1098 650C1092 712 1045 800 1000 892L960 952L920 947C950 860 990 760 1042 660Z','url(#kilatg)')
    add('M804 602C880 576 1000 580 1060 590C1118 600 1142 626 1137 664C1126 712 1076 800 1024 888C1052 916 1102 952 1150 992L1086 968L1000 893C1040 812 1090 716 1098 666C1100 632 1076 613 1040 608C960 598 880 598 804 602Z','url(#krom)')
    # badan + lengan
    add('M766 440C808 348 868 288 940 288C1002 290 1032 324 1030 366L1022 455L1122 490L1112 514L1096 534L914 532C898 530 895 516 898 500L930 378C890 396 850 430 816 490L786 545L818 540C772 576 722 602 668 634C694 566 724 506 766 440Z','url(#krom)')
    add('M668 634C700 560 738 484 792 400C832 340 882 304 940 304C990 306 1016 324 1016 362L996 468L1112 513L1096 534L914 532C898 530 895 516 898 500L930 378C890 396 850 430 816 490L786 545L818 540C772 576 722 602 668 634Z','url(#merah)')
    add('M668 634C704 566 752 500 806 456L786 545L818 540C772 576 722 602 668 634Z','url(#merahg)')
    add('M898 500L930 378L946 366C938 420 936 470 940 500L1106 520L1096 534L914 532C898 530 895 516 898 500Z','url(#merahg)')
    add('M836 366C868 326 902 312 940 312C978 313 1004 326 1008 356C968 332 900 334 836 366Z','url(#kilat)')
    add('M1120 486C1140 476 1170 482 1176 500C1180 522 1164 538 1140 536C1118 534 1106 518 1110 502Z','url(#krom2)')
    # topi keledar
    add('M876 226C858 176 866 116 906 78C954 32 1040 18 1104 44C1172 72 1214 130 1214 200C1214 262 1200 322 1160 366C1112 330 1060 296 1000 264C958 244 916 234 876 226Z','url(#krom)')
    add('M880 218C868 170 880 122 917 88C962 48 1030 40 1085 62C1126 80 1152 112 1168 152C1130 132 1090 124 1060 127C1032 132 1026 160 1038 186C1064 236 1110 282 1168 320L1154 354C1082 300 980 246 880 218Z','url(#merah)')
    add('M880 218C872 180 878 150 890 126C900 190 990 230 1070 262C1110 282 1140 302 1168 320L1154 354C1082 300 980 246 880 218Z','url(#bayang)')
    add('M906 112C946 62 1016 50 1078 70C1112 84 1134 106 1148 130C1080 96 980 84 906 112Z','url(#kilat)')
    add('M1058 148C1100 136 1152 156 1190 186C1194 226 1186 272 1173 304C1120 272 1074 222 1058 182C1051 166 1050 152 1058 148Z','url(#visor)')
    add('M1150 168L1188 190C1191 226 1184 268 1173 298L1158 288C1168 250 1166 210 1150 168Z','url(#kilatg)')
    add('M1072 158C1100 152 1124 160 1140 168C1120 172 1096 176 1080 190C1072 178 1068 166 1072 158Z','url(#kilatv)')
    s=None
    from pathops import Path
    s=U(*[p for p,f in L]); return s
GRAD='''
<linearGradient id="merah" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF4A3A"/><stop offset=".35" stop-color="#F2111D"/><stop offset=".75" stop-color="#C40512"/><stop offset="1" stop-color="#8F020C"/></linearGradient>
<linearGradient id="merahg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C70A16"/><stop offset="1" stop-color="#5E0007"/></linearGradient>
<linearGradient id="kotak" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#F3202A"/><stop offset=".5" stop-color="#CF0915"/><stop offset="1" stop-color="#96020D"/></linearGradient>
<linearGradient id="sisi" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6B0008"/><stop offset="1" stop-color="#160204"/></linearGradient>
<linearGradient id="bayang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a0008" stop-opacity="0"/><stop offset="1" stop-color="#4a0006" stop-opacity=".75"/></linearGradient>
<linearGradient id="kilat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3DC" stop-opacity=".85"/><stop offset="1" stop-color="#FF6A5A" stop-opacity=".08"/></linearGradient>
<linearGradient id="kilatg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa0aa" stop-opacity=".55"/><stop offset="1" stop-color="#3a3d44" stop-opacity=".1"/></linearGradient>
<linearGradient id="kilatv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="krom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#F6F3F5"/><stop offset="1" stop-color="#B9B3BB"/></linearGradient>
<linearGradient id="kromg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9B5BD"/><stop offset="1" stop-color="#4b464e"/></linearGradient>
<linearGradient id="krom2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".53" stop-color="#fff"/><stop offset=".55" stop-color="#D3CED5"/><stop offset="1" stop-color="#F4F1F4"/></linearGradient>
<linearGradient id="hitam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1114"/><stop offset="1" stop-color="#050203"/></linearGradient>
<linearGradient id="seluar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4c53"/><stop offset=".45" stop-color="#1f2024"/><stop offset="1" stop-color="#08080a"/></linearGradient>
<linearGradient id="visor" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#2c2d33"/><stop offset=".5" stop-color="#07070a"/><stop offset="1" stop-color="#000"/></linearGradient>
<radialGradient id="lampu"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#FFD25A"/></radialGradient>
<radialGradient id="tayar" cx=".45" cy=".35"><stop offset=".55" stop-color="#050304"/><stop offset=".85" stop-color="#2a2326"/><stop offset="1" stop-color="#0b0708"/></radialGradient>
<linearGradient id="rimlight" x1=".2" y1="0" x2=".6" y2=".8"><stop offset="0" stop-color="#ff8a70" stop-opacity=".9"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></linearGradient>
<radialGradient id="dalam"><stop offset="0" stop-color="#3a080c"/><stop offset="1" stop-color="#0a0203"/></radialGradient>
<linearGradient id="emas" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".22" stop-color="#FFD24A"/><stop offset=".45" stop-color="#C98208"/><stop offset=".58" stop-color="#FFF0AE"/><stop offset=".75" stop-color="#F0B021"/><stop offset="1" stop-color="#8A5200"/></linearGradient>
'''
def lukis(): return ''.join(f'<path fill="{f}" d="{svg(p)}"/>' for p,f in L)
if __name__=='__main__':
    s=bina(); luar=grow(s,16)
    open('b.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -40 1760 1280"><defs>{GRAD}</defs><path fill="#0a0304" d="{svg(luar)}"/>{lukis()}</svg>')
