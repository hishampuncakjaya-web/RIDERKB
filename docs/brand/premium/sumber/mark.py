import math, pathops as po
from pathops import Path, PathOp, LineCap, LineJoin, op
from fontTools.svgLib.path import parse_path
from fontTools.pens.svgPathPen import SVGPathPen
def P(d):
    p=Path(); parse_path(d,p.getPen()); return p
def S(d,w,cap=LineCap.ROUND_CAP,join=LineJoin.ROUND_JOIN):
    p=P(d); p.stroke(w,cap,join,4); p.convertConicsToQuads(); return p
def U(*a):
    r=Path()
    for x in a: r=op(r,x,PathOp.UNION)
    return r
def D(a,*b):
    for x in b: a=op(a,x,PathOp.DIFFERENCE)
    return a
def C(x,y,r):
    k=.5522847*r
    return P(f'M{x-r} {y}C{x-r} {y-k} {x-k} {y-r} {x} {y-r}C{x+k} {y-r} {x+r} {y-k} {x+r} {y}C{x+r} {y+k} {x+k} {y+r} {x} {y+r}C{x-k} {y+r} {x-r} {y+k} {x-r} {y}Z')
def grow(p,w):
    q=Path(p); q.stroke(2*w,LineCap.ROUND_CAP,LineJoin.ROUND_JOIN,4); q.convertConicsToQuads(); return U(p,q)
def svg(p):
    pen=SVGPathPen(None,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.')); p.draw(pen); return pen.getCommands()
def build(kecil=False):
    g=20 if not kecil else 27
    B=(262,738);F=(792,738);R=100
    tyre=lambda c:D(C(*c,R),C(*c,60 if not kecil else 50))
    hub=lambda c:C(*c,17)
    wheels=U(tyre(F),tyre(B))
    body=P('M92 540C84 532 88 520 100 520H470C512 520 528 548 532 586C540 650 562 684 612 684H632C680 684 700 648 694 600L664 416C661 398 672 386 690 386H712C726 386 734 394 737 408C754 494 806 540 874 580C926 610 950 652 957 704C959 718 951 726 938 726L792 738L668 778H262L236 634C176 624 124 580 92 540Z')
    body=D(body,C(*F,R+g),C(*B,R+g))
    if not kecil:  # garis aliran pada badan
        body=D(body,P('M250 584H398C446 584 470 604 482 640L490 664C462 622 430 612 384 610L330 608C304 592 280 586 250 584Z'))
    lamp=P('M676 330C742 326 790 356 802 398C805 408 799 414 789 413L716 408C700 407 690 398 687 384Z')
    helm=P('M534 214C534 142 588 92 660 92C718 92 760 126 772 176C774 186 768 192 758 190L664 178C642 175 630 188 634 208C639 232 660 246 690 250L752 258C762 259 767 266 763 276C755 298 738 308 712 308H646C578 308 534 274 534 214Z')
    torso=P('M356 520C346 400 426 292 546 288C606 286 640 322 622 374L566 500L520 566H398C372 566 358 546 356 520Z')
    leg=P('M398 480H580C630 480 652 510 641 552L618 640H640C664 640 676 652 678 672H556C538 672 530 660 535 643L558 566H398Z')
    arm=P('M586 300C616 306 632 326 638 350L654 416L712 392C730 385 744 392 749 404C754 418 748 430 732 437L656 469C632 479 614 470 607 448L566 352Z')
    torso=D(torso,P('M572 396L604 474L566 500L520 482Z')) if False else torso
    rider=U(torso,arm,leg)
    body=D(body,grow(leg,g*.85),grow(arm,g*.7)); lamp=D(lamp,grow(arm,g*.7))
    box=P('M226 252H392C412 252 422 266 418 286L380 474C376 492 364 500 346 500H164C146 500 136 488 140 470L182 286C187 264 202 252 226 252Z')
    m=P('M190 444L222 296H262L278 366L322 296H362L330 444H290L307 364L268 424H256L244 364L227 444Z')
    box=D(box,m,grow(torso,g*.85))
    if not kecil:
        gold=U(box,S('M66 300H150',20),S('M24 372H134',20),S('M58 444H118',20))
    else: gold=box
    return dict(roda=wheels,badan=U(body,lamp),rider=rider,topi=helm,emas=gold)
if __name__=='__main__':
    import json,sys
    json.dump({('k' if k else 'b'):{n:svg(p) for n,p in build(k).items()} for k in(0,1)},open('mark.json','w'))
