# Garage concepts for the Motor Pool and Artillery Foundry: three directions, each a matched pair.
# python concepts.py <A|B|C> <motor|foundry> <out.png> [samples]
import sys, math
sys.path.insert(0,'/home/claude/concept')
from conlib import *
R=math.radians
which,kind,out=sys.argv[1],sys.argv[2],sys.argv[3];SPP=int(sys.argv[4]) if len(sys.argv)>4 else 48
s=reset();s.cycles.samples=SPP
# palette (linear): pale armour steel, mid panel, dark trim, hazard yellow, army colour (green), vehicle olive
WALL=mat('wall',(.42,.43,.44),rough=.55,metal=.15,grime=.42,scale=.45)
WALL2=mat('wall2',(.30,.31,.32),rough=.6,metal=.2,grime=.4,scale=.5)
WHITE=mat('white',(.8,.8,.76),rough=.5,grime=.1)
PANEL=mat('panel',(.17,.18,.19),rough=.6,metal=.3,grime=.25)
TRIM=mat('trim',(.035,.038,.042),rough=.5,metal=.5,grime=.15)
HAZ=mat('haz',(.70,.38,.02),rough=.5,grime=.3,stripes=((.03,.03,.03),3.2))
YEL=mat('yel',(.70,.38,.02),rough=.5,grime=.25)
TEAM=mat('team',(.06,.36,.06),rough=.45,grime=.2)
OLIVE=mat('olive',(.105,.11,.07),rough=.6,metal=.1,grime=.35,scale=1.2)
DARK=mat('dark',(.012,.013,.015),rough=.7,grime=0)
STEEL=mat('steel',(.22,.23,.24),rough=.35,metal=.85,grime=.2)
GLASS=mat('glass',(.02,.05,.08),rough=.08,metal=.0,grime=0,bump=0)
LAMPA=mat('lampa',(1,.6,.15),emit=(1,.55,.12),estr=14,grime=0)
LAMPB=mat('lampb',(.3,.65,1),emit=(.25,.6,1),estr=10,grime=0)
LAMPW=mat('lampw',(1,.95,.85),emit=(1,.93,.8),estr=12,grime=0)
GLOW=mat('glow',(1,.4,.08),emit=(1,.38,.06),estr=22,grime=0)
FRAME=mat('frame',(.33,.34,.35),rough=.6,grime=.25)
DECK=mat('deck',(.09,.095,.1),rough=.6,metal=.3,grime=.2)

def hatch(W,Dp):   # the build hatch the building stands on (frame, hazard band, deck, corner lamps)
    box('hf',(W+1.2,Dp+1.2,.06),(0,0,.03),FRAME,bevel=.02);box('hb',(W+.7,Dp+.7,.07),(0,0,.035),YEL,bevel=.01);box('hd',(W+.2,Dp+.2,.08),(0,0,.04),DECK,bevel=.01)
    for a in (-1,1):
        for b in (-1,1):box('hl',(.32,.32,.12),(a*(W/2+.45),b*(Dp/2+.45),.07),LAMPA,bevel=.02)
def light_tank(y0,z0=.12):
    g=[]
    g.append(prism('hull',[(-2.7,.75),(-2.2,.42),(2.3,.42),(2.6,.72),(2.6,1.22),(-1.5,1.32),(-2.7,1.0)],2.3,OLIVE))
    for sx in (-1,1):
        g.append(box('trk',(.6,5.3,.82),(sx*1.42,0,.46),DARK,bevel=.28,seg=4))
        g.append(box('fend',(.68,5.0,.08),(sx*1.42,.05,.92),OLIVE,bevel=.02))
        g.append(box('skirt',(.06,3.6,.38),(sx*1.75,.2,.66),OLIVE,bevel=.01))
    g.append(frustum('tur',[(-1,-1.15,1.32),(1,-1.15,1.32),(1,1.15,1.32),(-1,1.15,1.32)],[(-.75,-.85,1.98),(.75,-.85,1.98),(.8,.95,1.98),(-.8,.95,1.98)],OLIVE,loc=(0,.3,0)))
    g.append(cyl('gun',.09,3.0,(0,-2.3,1.66),STEEL,rot=(R(90),0,0),verts=16))
    g.append(cyl('mant',.22,.5,(0,-.75,1.66),OLIVE,rot=(R(90),0,0),verts=16))
    for sx in (-1,1):g.append(box('ts',(.03,.9,.18),(sx*.93,.45,1.7),TEAM,bevel=0))
    g.append(box('hatch',(.6,.6,.1),(.3,.6,2.02),OLIVE,bevel=.02));g.append(box('hl',(.18,.06,.1),(-.7,-2.68,1.05),LAMPW,bevel=0));g.append(box('hl',(.18,.06,.1),(.7,-2.68,1.05),LAMPW,bevel=0))
    return group(g,(0,y0,z0))
def howitzer(y0,z0=.12):
    g=[]
    g.append(prism('hull',[(-3.1,.8),(-2.6,.42),(2.7,.42),(3.0,.72),(3.0,1.3),(-1.9,1.38),(-3.1,1.05)],2.5,OLIVE))
    for sx in (-1,1):
        g.append(box('trk',(.62,6.0,.84),(sx*1.55,0,.46),DARK,bevel=.28,seg=4))
        g.append(box('fend',(.7,5.7,.08),(sx*1.55,.05,.93),OLIVE,bevel=.02))
    g.append(frustum('tur',[(-1.3,-1.4,1.38),(1.3,-1.4,1.38),(1.3,1.6,1.38),(-1.3,1.6,1.38)],[(-1.1,-1.1,2.45),(1.1,-1.1,2.45),(1.15,1.6,2.45),(-1.15,1.6,2.45)],OLIVE,loc=(0,1.0,0)))
    b=cyl('gun',.14,5.4,(0,-3.6,2.0),STEEL,rot=(R(86),0,0),verts=18);g.append(b)
    g.append(cyl('brake',.22,.6,(0,-6.15,2.19),STEEL,rot=(R(86),0,0),verts=8))
    g.append(cyl('mant',.32,.7,(0,-.55,1.95),OLIVE,rot=(R(86),0,0),verts=16))
    for sx in (-1,1):g.append(box('ts',(.03,1.2,.22),(sx*1.24,1.2,1.9),TEAM,bevel=0))
    g.append(box('hl',(.2,.06,.1),(-.8,-3.08,1.08),LAMPW,bevel=0));g.append(box('hl',(.2,.06,.1),(.8,-3.08,1.08),LAMPW,bevel=0))
    return group(g,(0,y0,z0))
def drums(x,y,n=3):
    for i in range(n):cyl('drum',.32,.95,(x,y+i*.7,.5),[TEAM,PANEL,YEL][i%3],verts=18)
def crates(x,y):
    box('cr',(.9,.9,.7),(x,y,.43),OLIVE,bevel=.03);box('cr',(.8,.8,.6),(x+.1,y+.1,1.08),PANEL,bevel=.03);box('cr',(.7,.9,.55),(x,y+1.0,.36),OLIVE,bevel=.03)

# ---------------------------------------------------------------- A: BUNKER BAY
def concept_A(kind):
    W,Dp=8.0,6.8;hatch(W+1.2,Dp+.2)
    box('plinth',(W+.9,Dp+.2,.3),(0,0,.2),PANEL,bevel=.04)
    hull=prism('hull',[(-3.4,.35),(3.4,.35),(3.4,3.3),(2.7,3.9),(-2.5,3.9),(-3.4,3.25)],W,WALL)
    cav=box('cav',(4.5,4.3,2.75),(0,-1.45,.35+1.375),None,bevel=0);cut(hull,cav)
    light_area((0,-1.0,3.0),3.2,180,rot=(0,0,0));box('ceil',(3.6,.15,.05),(0,-1.8,3.08),LAMPW,bevel=0);box('ceil',(3.6,.15,.05),(0,.0,3.08),LAMPW,bevel=0)
    box('back',(4.4,.1,2.7),(0,.78,1.7),WALL2,bevel=0)
    for sx in (-1,1):   # battered armour and buttresses down each side
        prism('batter',[(sx*4.0,.35),(sx*4.75,.35),(sx*4.0,2.85)],6.4,WALL2,axis='y',loc=(0,0,0))
        for yy in (-2.4,-.2,2.0):prism('fin',[(sx*4.0,.35),(sx*5.05,.35),(sx*5.05,.8),(sx*4.0,3.1)],.45,TRIM,axis='y',loc=(0,yy,0))
        box('jamb',(.42,.55,2.85),(sx*2.46,-3.55,1.77),HAZ,bevel=.03)
        box('tstripe',(.06,4.6,.32),(sx*4.02,.2,2.95),TEAM,bevel=0)
        box('lampb',(.05,3.0,.06),(sx*4.03,.2,2.55),LAMPB,bevel=0)
        box('lamp',(.28,.2,.28),(sx*2.95,-3.7,3.0),LAMPA,bevel=.03)
    prism('visor',[(-3.3,3.1),(-4.6,3.3),(-4.6,3.62),(-3.3,4.0)],5.8,TRIM)
    box('lightbar',(4.8,.16,.07),(0,-4.25,3.25),LAMPW,bevel=0)
    box('tstripeF',(5.82,.05,.14),(0,-4.62,3.47),TEAM,bevel=0)
    text('MP-02' if kind=='motor' else 'AF-04',(-3.25,-3.415,2.2),(R(90),0,0),.38,WHITE)
    for k in range(3):box('slat',(4.42,.1,.2),(0,-3.32,2.6+k*.22),WALL2,bevel=.02)   # roll-up door, nearly up
    box('sill',(4.6,.5,.06),(0,-3.6,.38),YEL,bevel=.01)
    box('vent',(2.6,1.6,.35),(-2.0,1.4,4.08),PANEL);[box('slt',(2.4,.08,.1),(-2.0,.8+i*.3,4.28),TRIM,bevel=0) for i in range(5)]
    cyl('mast',.06,2.4,(3.2,2.6,5.0),STEEL,verts=10);box('ant',(.5,.05,.05),(3.2,2.6,6.0),STEEL,bevel=0);box('beacon',(.14,.14,.14),(3.2,2.6,6.25),LAMPA,bevel=.02)
    if kind=='motor':
        cyl('cranep',.2,1.4,(2.4,.9,4.6),YEL,verts=16);box('boom',(.28,3.4,.3),(2.4,-.6,5.35),YEL,bevel=.04,rot=(R(-8),0,0))
        cyl('cable',.02,1.2,(2.4,-2.15,4.85),TRIM,verts=6);box('hook',(.3,.3,.25),(2.4,-2.15,4.2),TRIM,bevel=.03)
        box('engine',(1.0,.8,.7),(2.4,-2.15,3.85),OLIVE,bevel=.06)   # a powerpack on the hook
        drums(4.25,1.2);crates(-4.35,1.6)
        light_tank(-4.4)
    else:
        prism('forge',[(.2,3.6),(3.4,3.6),(3.4,6.4),(2.8,6.9),(.9,6.9),(.2,6.2)],5.2,WALL2)
        for sx in (-1,1):
            cyl('stack',.48,3.4,(sx*1.5,2.4,8.4),PANEL,verts=20);cyl('rim',.56,.3,(sx*1.5,2.4,10.1),TRIM,verts=20);cyl('heat',.4,.1,(sx*1.5,2.4,10.26),GLOW,verts=20,bevel=0)
        box('forgewin',(3.0,.06,.5),(0,.17,5.4),GLOW,bevel=0);box('forgehood',(3.4,.6,.2),(0,-.05,5.78),TRIM)
        for sx in (-1,1):box('gpost',(.32,.32,4.9),(sx*3.6,-4.75,2.45),YEL,bevel=.04)
        box('gbeam',(7.6,.42,.46),(0,-4.75,5.0),YEL,bevel=.05)
        for xx in (-.8,1.6):cyl('gcab',.025,1.1,(xx,-4.75,4.25),TRIM,verts=6)
        cyl('bar',.2,3.8,(.4,-4.75,3.6),STEEL,rot=(0,R(90),0),verts=18)   # a gun barrel hung from the gantry
        for i in range(3):cyl('rack',.16,3.4,(-2.0,-1.9+i*.42,4.08+(i%2)*.22),STEEL,rot=(0,R(90),0),verts=14)   # barrels racked on the roof
        for xx in (-3.3,-.7):box('rackf',(.2,1.4,.3),(xx,-1.48,4.0),TRIM)
        howitzer(-4.0)
    return W,Dp

# ---------------------------------------------------------------- B: ARCH HANGAR
def concept_B(kind):
    W,Dp=8.6,7.0;hatch(W+.8,Dp+.3)
    box('plinth',(W+.6,Dp+.3,.3),(0,0,.2),PANEL,bevel=.04)
    P=[(-4.3,.35),(4.3,.35),(4.3,2.1),(3.3,3.7),(1.5,4.6),(-1.5,4.6),(-3.3,3.7),(-4.3,2.1)]
    shell=prism('shell',P,Dp-.4,WALL,axis='y',loc=(0,.2,0))
    PO=[(x*1.06,(z-.35)*1.05+.35) for x,z in P]
    portal=prism('portal',PO,.7,TRIM,axis='y',loc=(0,-3.05,0))
    cav=box('cav',(4.8,4.6,3.36),(0,-1.4,.31+1.68),None,bevel=0)   # (its floor just under the shell's, so no face is coplanar);cut(shell,cav);cut(portal,cav)
    for yy in (-1.3,.6,2.5):cut(prism('rib',PO,.32,WALL2,axis='y',loc=(0,yy,0)),cav)
    prism('rear',PO,.5,TRIM,axis='y',loc=(0,3.45,0))
    light_area((0,-1.0,3.5),3.5,200);box('ceil',(.15,3.6,.05),(-1.2,-1.2,3.62),LAMPW,bevel=0);box('ceil',(.15,3.6,.05),(1.2,-1.2,3.62),LAMPW,bevel=0)
    box('back',(4.7,.1,3.3),(0,.85,2.0),WALL2,bevel=0)
    for sx in (-1,1):   # clamshell leaves swung open, hazard edges
        hz=box('leaf',(2.4,.22,3.25),(0,0,0),WALL2,bevel=.04);hz.location=(sx*(2.4+1.2*math.cos(R(62))),-3.45-1.2*math.sin(R(62)),1.98);hz.rotation_euler=(0,0,sx*R(-62))
        e=box('leafhz',(.2,.24,3.25),(0,0,0),HAZ,bevel=.02);e.location=(sx*(2.4+2.3*math.cos(R(62))),-3.45-2.3*math.sin(R(62)),1.98);e.rotation_euler=(0,0,sx*R(-62))
        box('jamb',(.25,.75,3.3),(sx*2.52,-3.05,2.0),HAZ,bevel=.02)
        box('lamp',(.25,.25,.25),(sx*2.6,-3.45,3.85),LAMPA,bevel=.03)
        box('tstripe',(.05,5.2,.35),(sx*4.33,.3,1.6),TEAM,bevel=0)
    box('gantry',(5.8,.5,.4),(0,-3.6,3.95),YEL,bevel=.05);box('lightbar',(4.6,.08,.08),(0,-3.88,3.78),LAMPW,bevel=0)
    text('MP-02' if kind=='motor' else 'AF-04',(-3.3,-3.43,2.6),(R(90),0,0),.42,WHITE)
    box('sky',(2.6,5.6,.08),(0,.2,4.62),GLASS,bevel=0);box('skyb',(2.4,.08,.05),(0,-2.6,4.67),LAMPB,bevel=0)
    box('sill',(4.8,.5,.06),(0,-3.4,.38),YEL,bevel=.01)
    if kind=='motor':
        box('annex',(2.2,4.2,2.3),(5.45,.9,1.5),WALL2);prism('annexroof',[(4.35,2.65),(6.6,2.65),(6.6,2.95),(4.35,3.3)],4.4,TRIM,axis='y',loc=(0,.9,0))
        box('annexdoor',(.06,1.0,1.8),(6.57,-.2,1.25),PANEL,bevel=.01);box('annexwin',(.05,1.4,.4),(6.57,1.6,2.0),GLASS,bevel=0)
        for i in range(2):cyl('tank',.55,3.4,(-5.0,-.4+i*1.4,.95),WALL2,rot=(R(90),0,0),verts=20);
        box('tankcr',(1.4,3.6,.3),(-5.0,.3,.45),TRIM)
        light_tank(-4.6)
    else:
        box('tower',(2.4,2.4,7.6),(2.9,2.6,3.9),WALL2);box('towercap',(2.7,2.7,.4),(2.9,2.6,7.8),TRIM)
        cyl('stack',.5,3.0,(2.9,2.6,9.4),PANEL,verts=20);cyl('rim',.58,.3,(2.9,2.6,10.9),TRIM,verts=20);cyl('heat',.44,.1,(2.9,2.6,11.06),GLOW,verts=20,bevel=0)
        box('forgewin',(.06,1.6,.9),(1.68,2.6,5.6),GLOW,bevel=0);box('forgewin2',(1.6,.06,.9),(2.9,1.38,5.6),GLOW,bevel=0)
        cyl('silo',1.0,4.2,(-3.0,2.6,4.9),WALL2,verts=24);sphere('silotop',1.0,(-3.0,2.6,7.0),WALL2,half=True)
        box('pipe',(3.0,.3,.3),(-.1,2.6,6.4),STEEL,bevel=.05)
        for i in range(3):cyl('rack',.17,5.0,(-5.0,-1.4+i*.62,.8+(i%2)*.32),STEEL,rot=(R(90),0,0),verts=14)
        box('rackf',(.3,3.6,.9),(-5.0,-.6,.45),TRIM)
        howitzer(-4.3)
    return W,Dp

# ---------------------------------------------------------------- C: WEDGE FABRICATOR
def concept_C(kind):
    W,Dp=8.8,7.2;hatch(W+.4,Dp+.2)
    box('plinth',(W+.4,Dp+.2,.3),(0,0,.2),PANEL,bevel=.04)
    wedge=frustum('wedge',[(-4.4,-3.6,.35),(4.4,-3.6,.35),(4.4,3.6,.35),(-4.4,3.6,.35)],[(-3.3,-2.9,3.4),(3.3,-2.9,3.4),(3.6,3.2,5.6),(-3.6,3.2,5.6)],WALL,bevel=.06)
    cav=box('cav',(4.6,4.8,2.9),(0,-1.6,.35+1.45),None,bevel=0);cut(wedge,cav)
    hood=prism('hood',[(-3.85,3.05),(-4.25,3.25),(-4.25,3.75),(-2.9,3.95),(-2.9,3.4)],6.2,TRIM)
    light_area((0,-1.4,3.0),3.4,190);box('ceil',(3.8,.14,.05),(0,-2.0,3.18),LAMPB,bevel=0);box('ceil',(3.8,.14,.05),(0,-.6,3.18),LAMPB,bevel=0)
    box('back',(4.5,.1,2.9),(0,.75,1.8),WALL2,bevel=0)
    rp=box('ramp',(4.4,1.7,.14),(0,-4.35,.22),HAZ,bevel=.02,rot=(R(-7),0,0))   # the lower leaf folded down as a ramp
    box('upleaf',(4.6,.3,.45),(0,-3.55,3.35),WALL2,bevel=.03)
    for sx in (-1,1):
        box('jamb',(.4,.7,3.0),(sx*2.5,-3.45,1.85),TRIM,bevel=.03)
        box('jl',(.06,.06,2.6),(sx*2.72,-3.82,1.8),LAMPB,bevel=0)
        for yy in (-1.5,.3,2.1):   # heat-sink fins standing off the sloped sides
            tx=3.3+.3*(yy+2.9)/6.1;tz=3.4+2.2*(yy+2.9)/6.1;wx=lambda z:4.4-(4.4-tx)*(z-.35)/(tz-.35)
            prism('fin',[(sx*(wx(.35)-.15),.35),(sx*(wx(.35)+.85),.35),(sx*(wx(2.5)+.4),2.5),(sx*(wx(3.1)-.15),3.1)],.2,PANEL,axis='y',loc=(0,yy,0))
            box('finlamp',(.06,.22,.06),(sx*(wx(2.5)+.38),yy,2.45),LAMPB,bevel=0)
        box('edge',(.06,6.4,.06),(sx*3.45,.15,4.48),LAMPB,bevel=0,rot=(R(19.8),0,0))
        box('lamp',(.26,.26,.26),(sx*2.95,-3.9,3.95),LAMPA,bevel=.03)
    box('lightbar',(4.8,.12,.07),(0,-4.15,3.08),LAMPW,bevel=0)
    box('tstripeF',(6.2,.06,.14),(0,-4.27,3.5),TEAM,bevel=0)
    text('MP-02' if kind=='motor' else 'AF-04',(-3.15,-3.215,2.15),(R(77),0,0),.3,WHITE)
    spine=prism('spine',[(-2.4,3.75),(2.6,5.95),(3.2,5.95),(3.2,5.6),(-2.6,3.4)],1.1,PANEL);[box('vent',(1.2,.1,.18),(0,-1.4+i*.9,4.45+i*.4),TRIM,bevel=0,rot=(R(24),0,0)) for i in range(5)]
    if kind=='motor':
        box('sensor',(1.2,.9,.6),(2.2,2.3,5.6),PANEL);cyl('dish',.5,.12,(2.2,2.3,6.05),STEEL,verts=24,rot=(R(25),0,0));cyl('mast',.05,1.6,(-2.4,2.6,6.2),STEEL,verts=8);box('beacon',(.14,.14,.14),(-2.4,2.6,7.05),LAMPA,bevel=.02)
        drums(4.6,1.4,2);crates(-4.75,1.4)
        light_tank(-4.4,z0=.15)
    else:
        cyl('dbase',1.9,.6,(0,1.9,5.2),TRIM,verts=32);sphere('dome',1.75,(0,1.9,5.45),WALL2,half=True)
        cyl('ring',1.8,.16,(0,1.9,5.55),GLOW,verts=32,bevel=0)
        for sx in (-1,1):
            cyl('stack',.36,2.8,(sx*2.6,2.8,6.6),PANEL,verts=16,rot=(0,sx*R(12),0));cyl('heat',.3,.08,(sx*2.89,2.8,7.95),GLOW,verts=16,bevel=0,rot=(0,sx*R(12),0))
        howitzer(-4.2,z0=.15)
    return W,Dp

W,Dp={'A':concept_A,'B':concept_B,'C':concept_C}[which](kind)
light_area((0,-3.2,2.2),3.0,160,col=(1,.85,.7),rot=(R(90),0,0))
light_point((0,-2.0,2.2),120)
stage((-12.5,-15.5,8.2) if kind=='motor' else (-17.0,-21.5,12.8),(0,-1.6,2.2) if kind=='motor' else (0,-.9,4.2),lens=40)
render(out)
