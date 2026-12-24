"""Builds every ECIC'27 logo file (SVG) from Inter outlines."""
import math,os,sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
HERE=os.path.dirname(os.path.abspath(__file__))
BLACK,NEON,BLUE,WHITE='#000000','#E6FF00','#1746FF','#FFFFFF'
f=TTFont(HERE+'/inter-logo.ttf'); gs=f.getGlyphSet(); cm=f.getBestCmap()
CAP=1490
def num(v): 
    s=f'{v:.1f}'.rstrip('0').rstrip('.'); return s if s not in('-0','') else '0'
def glyph(ch,x,y=0,s=1):
    p=SVGPathPen(gs,ntos=num); gs[cm[ord(ch)]].draw(TransformPen(p,(s,0,0,-s,x,y))); return p.getCommands()
def adv(ch): return gs[cm[ord(ch)]].width
# The Opening: the exact segment that would close Inter's C (same stroke, same cuts)
T,B=967.7,520.3; C0=744
def piece(x,y,s=1):
    """segment in C-glyph coords moved so C origin is at x and baseline y"""
    # outer/inner arcs approximated with one cubic each, bulge from C's ellipse
    X=lambda v:num(x+v*s); Y=lambda v:num(y-v*s)
    ox,ix=1424.7,1122.3; ob,ib=1476,1181     # terminals and bulge extremes
    def c(x0,xm):   # cubic whose midpoint reaches xm
        return x0+(xm-x0)*4/3
    h=(T-B)/3
    return (f'M{X(ix)} {Y(T)}H{X(ox)}C{X(c(ox,ob))} {Y(T-h)} {X(c(ox,ob))} {Y(B+h)} {X(ox)} {Y(B)}'
            f'H{X(ix)}C{X(c(ix,ib))} {Y(B+h)} {X(c(ix,ib))} {Y(T-h)} {X(ix)} {Y(T)}Z')
TR=-34      # tracking
def word(text,x,y,s=1):
    out=[];p=x
    for ch in text:
        out.append(glyph(ch,p,y,s)); last=p; p+=(adv(ch)+TR)*s
    return ''.join(out),p,last
def svg(w,h,body,title="ECIC'27"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {num(w)} {num(h)}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n'
def P(d,c): return f'<path fill="{c}" d="{d}"/>'
def primary_parts(x,y,s=1):
    a,e,last=word('ECIC',x,y,s)
    # lift: same x distance beyond the terminal as the C–numeral gap, top at cap line
    dx=(last-0)+ (375)*s; dy=y-(CAP-T)*s
    seg=piece(dx,dy,s)
    right=dx+1476*s
    b,e2,_=word('27',right+52*s,y,s)
    return a,seg,b,e2
def primary(ink,red,num_c=None):
    a,seg,b,e=primary_parts(-113.7,1514)
    w=e+TR*-1-64-0
    return w,1538,P(a+b,ink)+P(seg,red)
def stacked(ink,red):
    a,e,last=word('ECIC',-113.7,1514)
    W=last+1424.7
    # second row: same size, ranged right so the numerals sit under the opening
    y=1514+1490+300
    b,e2,_=word('27',0,y); wb=adv('2')+TR+1076.6
    x27=W-wb
    b,_,_=word('27',x27,y)
    seg=piece(x27+75-52-1476,y-(CAP-T))
    return W,y+24,P(a+b,ink)+P(seg,red)
def symbol(ink,red):
    # C with its piece lifted out to the upper right
    a=glyph('C',-64.8,1514+0)
    seg=piece(-64.8+390,1514-(CAP-T))
    return 1476+390-64.8+0,1538,P(a,ink)+P(seg,red)
def write(path,wh,pad=0,bg=None,title="ECIC'27"):
    w,h,b=wh
    if pad or bg:
        W,H=w+2*pad,h+2*pad
        b=(f'<path fill="{bg}" d="M0 0h{num(W)}v{num(H)}H0z"/>' if bg else '')+f'<g transform="translate({num(pad)} {num(pad)})">{b}</g>'; w,h=W,H
    open(path,'w',encoding='utf8').write(svg(w,h,b,title))
def square(parts,side,scale,bg,path):
    w,h,b=parts; s=side*scale/max(w,h)
    body=(f'<path fill="{bg}" d="M0 0h{side}v{side}H0z"/>' if bg else '')+f'<g transform="translate({num((side-w*s)/2)} {num((side-h*s)/2)}) scale({s:.5f})">{b}</g>'
    open(path,'w',encoding='utf8').write(svg(side,side,body))
if __name__=='__main__':
    o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    # neon yellow disappears on white, so the apostrophe turns blue on light grounds
    v={'on-black':(WHITE,NEON),'on-white':(BLACK,BLUE),'black':(BLACK,BLACK),'white':(WHITE,WHITE)}
    for n,(i,r) in v.items():
        write(f'{o}/ecic27-primary-{n}.svg',primary(i,r))
        write(f'{o}/ecic27-stacked-{n}.svg',stacked(i,r))
        write(f'{o}/ecic27-symbol-{n}.svg',symbol(i,r))
    square(stacked(WHITE,NEON),1000,.62,BLACK,f'{o}/ecic27-avatar.svg')
    square(symbol(WHITE,NEON),1000,.7,BLACK,f'{o}/ecic27-app-icon.svg')
