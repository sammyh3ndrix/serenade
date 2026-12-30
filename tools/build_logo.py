"""Draw the flat Serenade logos (SVG) into logo/, and the two the site uses into public/logo/. The steel one is public/forge.js.

Run: python tools/build_logo.py [output folder]"""
import math,random,shutil,sys
from pathlib import Path
OUT=sys.argv[1] if len(sys.argv)>1 else Path(__file__).parent.parent/'logo'
LIGHT,NIGHT='#fff1dc','#070919'
# The colors steel turns as it gets further from the heat
BURN=((0,'#d9dbe0'),(26,'#d9dbe0'),(46,'#e8b768'),(58,'#b0622b'),(68,'#7a2338'),(82,'#1f56a8'),(125,'#7db6c9'),(215,'#dcc48f'),(330,'#d3d5da'))
BURN_DARK=((0,'#4b4f59'),(26,'#4b4f59'),(46,'#a87524'),(58,'#8a4214'),(68,'#64152b'),(82,'#143f86'),(125,'#2f7288'),(215,'#8a6c30'),(330,'#3c404a'))
SHADE='rgba(4,6,14,.46)'
def burn(id,stops,cx=0,cy=0,k=1): return f'<radialGradient id="{id}" gradientUnits="userSpaceOnUse" cx="{cx}" cy="{cy}" r="{330*k:.0f}">'+''.join(f'<stop offset="{r/330:.3f}" stop-color="{c}"/>' for r,c in stops)+'</radialGradient>'
q=lambda p:f'{p[0]:.1f} {p[1]:.1f}'
poly=lambda pts:'M'+'L'.join(map(q,pts))+'Z'
def path(d,fill,extra=''): return f'<path d="{d}" fill="{fill}"{extra}/>'
def blade(pt,a,b,w,n=90):
    """A curved blade: returns outline, and one face of it for the forged edge."""
    L,R,C=[],[],[]
    for i in range(n+1):
        u=a+(b-a)*i/n;x,y=pt(u);x1,y1=pt(u-1e-3);x2,y2=pt(u+1e-3);dx,dy=x2-x1,y2-y1;k=math.hypot(dx,dy) or 1;t=w(u)/2
        L.append((x-dy/k*t,y+dx/k*t));R.append((x+dy/k*t,y-dx/k*t));C.append((x,y))
    return poly(L+R[::-1]),poly(L+C[::-1])
def quad(p0,p1,p2): return lambda t:tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c for a,b,c in zip(p0,p1,p2))
def needle(x0,x1,y,w): return poly([(x0,y),(x0+(x1-x0)*.22,y-w/2),(x1,y),(x0+(x1-x0)*.22,y+w/2)])
def grunge(id,x0,y0,x1,y1,chips,cuts,seed,size=1):
    r=random.Random(seed);o=''
    for _ in range(chips):
        x,y=r.uniform(x0,x1),r.uniform(y0,y1);s=size*r.random()**9*4.2+.2*size
        o+=poly([(x+math.cos(k/7*6.283)*s*r.uniform(.3,1.3)*1.5,y+math.sin(k/7*6.283)*s*r.uniform(.3,1.2)) for k in range(7)])
    for _ in range(cuts):
        x,y=r.uniform(x0,x1),r.uniform(y0,y1);l=size*r.uniform(5,34);a=math.radians(r.gauss(-24,5));w=size*r.uniform(.12,.55)
        dx,dy=math.cos(a)*l,math.sin(a)*l;o+=poly([(x,y),(x+dx*.5-dy/l*w,y+dy*.5+dx/l*w),(x+dx,y+dy),(x+dx*.5,y+dy*.5)])
    p=60
    return f'<mask id="{id}" maskUnits="userSpaceOnUse" x="{x0-p}" y="{y0-p}" width="{x1-x0+2*p}" height="{y1-y0+2*p}"><path d="M{x0-p} {y0-p}H{x1+p}V{y1+p}H{x0-p}Z" fill="#fff"/><path d="{o}" fill="#000"/></mask>'
def mark(c,rough=True,id='g',small=False,flat=False):
    ink,face,acc=c;o='';f=1.42 if small else 1;melt=''
    # The eclipse's corona is a sound visualizer: every ray is one bar of a waveform
    R0=39;N=36 if small else 96
    for k in range(0 if small else N):
        a=k/N*2*math.pi;v=abs(math.sin(a*3+.6)*math.sin(a*7+1.1)*.7+math.sin(a*13+.4)*.35);l=(4+17*v)*(.75 if small else 1);h=(.055 if small else .021)
        P=lambda r,b:(r*math.cos(b),r*math.sin(b))
        o+=path(poly([P(R0,a-h),P(R0+l,a),P(R0,a+h)]),acc)
    t=2.2 if small else 0
    o+=path(f'M{-R0-.6} 0a{R0+.6} {R0+.6} 0 1 0 {2*R0+1.2} 0a{R0+.6} {R0+.6} 0 1 0 {-2*R0-1.2} 0ZM{-R0+1.3+t} 0a{R0-1.3-t} {R0-1.3-t} 0 1 1 {2*R0-2.6-2*t} 0a{R0-1.3-t} {R0-1.3-t} 0 1 1 {-2*R0+2.6+2*t} 0Z',acc)
    A,H,k=33,31,.10
    pt=lambda u:(A*math.sin(math.pi*u)*(1+.55*max(0,abs(u)-1)),H*(u-k*math.sin(2*math.pi*u))*(1+.10*max(0,abs(u)-1)))
    END=1.46;w=lambda u:max(.05,f*16.5*(1-(abs(u)/END)**3.2)*(.86+.14*math.cos(math.pi*u)))
    # Strings cross each open side of the S and end in points beyond the eclipse
    for g in(1,-1):
        for n,u in enumerate((-.5,) if small else(-.70,-.57,-.44,-.31)):
            x,y=pt(u*g);o+=path(needle(x,g*(50,57,53,46)[n],y,4.5 if small else 2.1),acc)
    full,half=blade(pt,-END,END,w);horns=[]
    for g in(1,-1):
        for u,p1,p2,t in((-.80,(-40,-36),(-46,-55),11),(-.42,(-45,-10),(-56,3),9),(-1.12,(20,-50),(37,-57),8))[:2 if small else 3]:
            p0=pt(u);b=quad(*[(g*x,g*y) for x,y in(p0,p1,p2)]);horns.append(blade(b,0,1,lambda t_,t=t:max(.05,f*t*(1-t_)**.8),24))
    body=''.join(path(a,ink)+('' if flat else path(b,face)) for a,b in horns)+path(full,ink)+('' if flat else path(half,face))
    # Cut a gap round the blade so it stands clear of the light, on any background
    cut=f'<path d="{full}{"".join(a for a,_ in horns)}" fill="#000" stroke="#000" stroke-width="{4 if small else 3}"/>'
    if not rough: return melt+f'<mask id="{id}" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160"><path d="M-80 -80H80V80H-80Z" fill="#fff"/>{cut}</mask><g mask="url(#{id})">{o}</g>{body}'
    m=grunge(id,-64,-60,64,60,700,190,5,.55)
    return melt+m+f'<mask id="{id}c" maskUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240"><path d="M-120 -120H120V120H-120Z" fill="#fff"/>{cut}</mask><g mask="url(#{id})"><g mask="url(#{id}c)">{o}</g>{body}</g>'
# Letters on a 100-high grid, all blades and points
E=lambda r=0:[[(6,0),(92,0),(68,18),(0,18)],[(2,41),(74+r,41+ (4 if r else 0)),(56,58),(-3,58)],[(-4,82),(80,82),(98,100),(-10,100)]]
G={'S':(92,[[(108,-8),(84,17),(27,17),(19,24),(19,35),(26,42),(70,42),(86,56),(84,84),(68,100),(4,100),(-22,118),(-2,83),(58,83),(65,77),(66,65),(60,59),(15,59),(0,45),(1,16),(18,0),(76,0)]]),
'E':(90,E()),'R':(94,[[(0,0),(70,0),(86,15),(85,43),(70,59),(62,59),(108,126),(38,59),(18,59),(17,100),(-6,134),(-1,59)]]),
'N':(98,[[(0,-2),(20,0),(70,66),(72,14),(92,-34),(89,100),(72,100),(19,33),(17,100),(-2,100)]]),
'A':(98,[[(52,-10),(62,-10),(106,100),(82,100),(54,24),(24,100),(-14,122)]]),'D':(96,[[(0,0),(62,0),(88,26),(86,76),(60,100),(-4,100),(-2,30),(17,46),(15,82),(53,82),(67,68),(69,33),(54,18),(0,18)]]),
'Z':(90,E(66))}
HOLE={'R':[(18,18),(17,42),(61,42),(67,36),(67,23),(61,18)]}
def word(ink,acc,rough=True,id='w'):
    x=0;o=''
    for i,ch in enumerate('ERENADZ'):
        adv,ps=G[ch];d=''.join(poly([(a+x-b*.14,b) for a,b in p]) for p in ps)
        if ch in HOLE:d+=poly([(a+x-b*.14,b) for a,b in HOLE[ch]])
        o+=path(d,ink,' fill-rule="evenodd"')
        if ch=='A':orb=f'<circle cx="{x+44}" cy="80" r="9.5" fill="{acc}"/>'
        x+=adv+13
    # One string runs through the whole word: cut out of the letters, lit past the ends
    cut=''.join(path(needle(-60,x+70,y,1.5),'#000') for y in(29.5,70.5))
    m=grunge(id,-30,-36,x+60,136,850,420,23,1.05).replace('</mask>',cut+'</mask>')
    return f'{m if rough else ""}<g{f" mask=\"url(#{id})\"" if rough else ""}>{o}</g>{orb}',x
def svg(n,box,b): open(f'{OUT}/{n}.svg','w',encoding='utf-8',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}" role="img" aria-label="Serenade">{b}</svg>\n')
def logo(n,c,flat=False,stops=None):
    if stops: c=('url(#burn)',SHADE,c[2])
    w,x=word('url(#cool)' if stops else c[0],c[2]);d=burn('burn',stops,k=1/1.62)+burn('cool',stops,-86,50) if stops else ''
    svg('logo'+n,f'-206 -72 {x+298:.0f} 244',f'{d}<g transform="translate(-86 50) scale(1.62)">{mark(c,flat=flat)}</g>{w}')
    svg('mark'+n,'-68 -76 136 152',d+mark(c,flat=flat))
if __name__=='__main__':
    logo('',(None,None,LIGHT),stops=BURN)
    logo('-on-light',(None,None,NIGHT),stops=BURN_DARK)
    logo('-one-color',('currentColor',)*3,True)
    # The small S drops the rays, the wear and half the strings, so it still reads at 16 pixels
    small=burn('burn',BURN,k=1/1.62)+f'<g transform="scale(1.02)">{mark(("url(#burn)",SHADE,LIGHT),rough=False,small=True)}</g>'
    svg('s','-64 -64 128 128',small)
    svg('icon','-64 -64 128 128','<path d="M-36-64H36A28 28 0 0 1 64-36V36A28 28 0 0 1 36 64H-36A28 28 0 0 1-64 36V-36A28 28 0 0 1-36-64Z" fill="#030406"/>'+small)
    if len(sys.argv)<2:
        for n in('s','icon'): shutil.copy(OUT/f'{n}.svg',OUT.parent/'public/logo')
