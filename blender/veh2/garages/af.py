# ARTILLERY FOUNDRY (27.34, Andrew's concept "Arch Hangar"): a faceted arched hangar of riveted, rust-streaked steel panels with
# dark external ribs, skylights along the ridge and the army colour along its flanks; a heavy portal under a yellow gantry with a
# light bar, two swing doors (parts 'doorL'/'doorR', hazard-striped edges); pipes along its base, a riveted silo with a domed top piped
# into a concrete furnace tower with two glowing louvred vents and a stack (the game adds its smoke). Front -Y; fits the hatch.
import sys;sys.path.insert(0,'/home/claude/garage')
from gklib import *
def build():
    C=mat('conc','concrete',(.3,.3,.295),bw=1.1,rh=.9)
    C2=mat('conc2','concrete',(.24,.24,.235),bw=1.2,rh=.6)
    SR=mat('steelR','steel',(.23,.235,.24),rust=.6,streak=.5,edgecol=(.36,.35,.33,1),bw=.62,rh=.5,riv=20,rs=2.0)
    SD=mat('steelD','steel',(.045,.05,.055),rust=.7,streak=.2,edgecol=(.2,.2,.19,1),bw=.8,rh=.5)
    SM=mat('steelM','steel',(.16,.17,.18),rust=.66,streak=.3,edgecol=(.32,.32,.31,1),bw=.5,rh=.3,riv=22)
    TM=mat('teamP','paint',(.1,.14,.06),team=1.0,edgecol=(.16,.16,.14,1))
    YE=mat('yellow','paint',(.62,.40,.02),edgecol=(.18,.17,.15,1))
    HZ=mat('haz','hazard',freq=5.0,across='Y')
    WH=mat('stencil','paint',(.72,.72,.69))
    IN=mat('interior','plain',(.62,.42,.24),glow=.4,lo=.8)
    INP=mat('intpipe','plain',(.42,.28,.16),glow=.26,lo=.75)
    LW=mat('lampW','plain',(1,.92,.75),glow=1.0)
    LO=mat('lampO','plain',(1,.45,.1),glow=1.0)
    GL=mat('glass','plain',(.2,.13,.065),glow=.55,lo=.45,ns=11)
    BK=mat('black','plain',(.02,.02,.022))
    box('plinth',(5.3,4.6,.12),(0,.2,.06),C2,bevel=.015)
    P=[(-2.35,.12),(2.35,.12),(2.35,1.15),(1.85,2.0),(.85,2.5),(-.85,2.5),(-1.85,2.0),(-2.35,1.15)]
    PO=[(x*1.07,(z-.12)*1.06+.12) for x,z in P]
    yf=-1.55
    shell=prism('shell',P,3.55,SR,axis='y',loc=(0,yf+1.775,0),bevel=.015)
    portal=prism('portal',PO,.36,SD,axis='y',loc=(0,yf-.1,0),bevel=.02)
    cav=box('cav',(2.6,2.9,1.86),(0,yf+.95-1.4+.4,.08+.93),None,bevel=0)
    cut(shell,cav);cut(portal,cav)
    arc=lambda Q:[Q[0]]+Q[7:0:-1]+[Q[1]] if False else [Q[0],Q[7],Q[6],Q[5],Q[4],Q[3],Q[2],Q[1]]   # the arch, left foot to right foot
    for yy in (-.45,.65,1.7):ring('rib',[(x*.995,z) for x,z in arc(P)],arc(PO),.16,SD,loc=(0,yy,0),bevel=.012)
    prism('rearCap',PO,.16,SD,axis='y',loc=(0,2.05,0),bevel=.015)
    # bay interior
    box('floor',(2.56,2.8,.04),(0,yf+1.3,.14),SM,bevel=0)
    for sx in (-1,1):box('liner',(.04,2.8,1.76),(sx*1.28,yf+1.3,.12+.88),IN,bevel=0)
    box('ceil',(2.52,2.8,.04),(0,yf+1.3,1.9),IN,bevel=0);box('backw',(2.52,.04,1.76),(0,yf+2.68,1.0),IN,bevel=0)
    box('forge',(1.2,.4,.8),(-.4,yf+2.45,.55),INP,bevel=.02);box('forgeMouth',(.7,.02,.35),(-.4,yf+2.24,.5),LO,bevel=0)
    for x in (-.8,0,.8):box('ceilLamp',(.1,2.2,.03),(x,yf+1.3,1.875),LW,bevel=0)
    for k,x in enumerate((-.95,.95)):cyl('ipipe',.06,2.6,(x,yf+1.3,1.75),INP,rot=(R(90),0,0),verts=10)
    box('rack',(.4,.6,1.2),(.9,yf+2.2,.72),INP,bevel=.01)
    # roof: skylights between the ribs, army bands on the flanks, base skirt, pipes along the left
    for yc in (.1,1.18):
        box('skyF',(1.5,.82,.05),(0,yc,2.52),SD,bevel=.01);box('sky',(1.38,.72,.03),(0,yc,2.55),GL,bevel=0)
        for xm in (-.46,0,.46):box('mullion',(.035,.74,.02),(xm,yc,2.57),SD,bevel=0)
        for sx in (-1,1):
            g=box('skyS',(.62,.82,.03),(sx*1.38,yc,2.27),GL,bevel=0,rot=(0,sx*R(26.6),0))
    for sx in (-1,1):
        for (y0,y1) in ((yf+.05,-.53),(-.37,.57),(.73,1.62)):
            box('band',(.02,y1-y0,.15),(sx*2.36,(y0+y1)/2,.62),TM,bevel=0)
            box('panelSeamL',(.015,y1-y0-.05,.03),(sx*2.358,(y0+y1)/2,.35),SD,bevel=0)
        box('skirt',(.05,3.9,.2),(sx*2.37,.22,.22),SD,bevel=.01)
    for z,r_ in ((.3,.08),(.48,.065)):
        cyl('basePipe',r_,3.5,(-2.52,.25,z),SM,rot=(R(90),0,0),verts=12)
        for y in (-1.3,0.1,1.5):cyl('flange',r_+.03,.06,(-2.52,y,z),SD,rot=(R(90),0,0),verts=12)
    tube('pipeRise',[(-2.52,1.95,.48),(-2.52,2.15,.48),(-2.52,2.15,1.0)],.06,SM)
    # silo, tower, stack
    sx_,sy_=-1.5,1.55
    cyl('silo',.62,3.3,(sx_,sy_,.12+1.65),SR,verts=24);dome('siloTop',.62,(sx_,sy_,3.42),SR)
    for z in (1.0,1.95,2.8):cyl('siloBand',.65,.07,(sx_,sy_,z),SD,verts=24)
    cyl('siloCap',.12,.1,(sx_,sy_,4.06),SD,verts=10)
    tx,ty=.85,1.5
    box('tower',(1.1,1.1,3.8),(tx,ty,.12+1.9),C,bevel=.02);box('towerCap',(1.26,1.26,.12),(tx,ty,4.08),SD,bevel=.015)
    for vx in (tx-.27,tx+.27):
        box('ventFrame',(.36,.05,.42),(vx,ty-.565,3.15),SD,bevel=.01);box('ventGlow',(.3,.02,.36),(vx,ty-.585,3.15),LO,bevel=0)
        for k in range(6):box('louvre',(.3,.04,.025),(vx,ty-.6,2.99+k*.064),SD,bevel=0,rot=(R(-30),0,0))
    tube('siloPipe',[(sx_+.55,sy_,2.95),(tx-.55,sy_,2.95)],.07,SM)
    cyl('stack',.2,1.3,(tx,ty,4.14+.65),SM,verts=16);cyl('stackRim',.24,.1,(tx,ty,5.42),SD,verts=16);cyl('stackGlow',.17,.02,(tx,ty,5.47),LO,verts=16)
    cyl('stackBand',.225,.06,(tx,ty,4.6),SD,verts=16)
    # front: portal, gantry with its light bar, stencil, lamps
    box('gantry',(2.95,.22,.18),(0,yf-.36,2.0),YE,bevel=.02);box('gLight',(2.55,.05,.035),(0,yf-.43,1.9),LW,bevel=0)
    for sx in (-1,1):box('gPost',(.12,.12,.25),(sx*1.38,yf-.33,1.86),YE,bevel=.01)
    text('af04','AF-04',(-1.78,yf-.285,1.25),(R(90),0,0),.26,WH)
    for sx in (-1,1):box('jambHz',(.08,.06,1.8),(sx*1.34,yf-.29,1.02),HZ,bevel=0)
    # the doors (closed): plated leaves with a hazard stripe on the meeting edges and hydraulic arms on the right one; pivots at the hinges
    for side,pn in ((-1,'doorL'),(1,'doorR')):
        hx=side*1.3
        box('leaf',(1.28,.08,1.78),(side*.65,yf-.24,1.02),SM,bevel=.01,part=pn)
        for z in (.45,1.0,1.55):box('leafRib',(1.22,.03,.06),(side*.65,yf-.29,z),SD,bevel=0,part=pn)
        box('leafHz',(.1,.085,1.78),(side*.06,yf-.24,1.02),HZ,bevel=0,part=pn)
        box('leafHinge',(.06,.1,1.7),(side*1.27,yf-.24,1.02),SD,bevel=0,part=pn)
        if side>0:
            tube('ram',[(.3,yf-.2,1.5),(.95,yf-.2,1.05)],.03,SM,part=pn);tube('ram2',[(.3,yf-.2,.6),(.95,yf-.2,1.0)],.03,SM,part=pn)
            box('ramBox',(.2,.06,.2),(.97,yf-.2,1.02),SD,bevel=0,part=pn)
    return {'doorL':(-1.3,yf-.24,0),'doorR':(1.3,yf-.24,0)},{'door':{'x':0,'z':-(yf-.24),'w':2.6,'h':1.8,'y':.12},'stack':[.85,5.5,-1.5],'zt':2.5}
if __name__=='__main__':
    reset();pv,rig=build();print('built',len(D.objects))
