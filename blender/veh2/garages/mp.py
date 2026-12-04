# MOTOR POOL (27.34, Andrew's concept "Bunker Bay"): a concrete bunker with chamfered top edges, battered steel armour and three
# buttress fins down each side, a deep vehicle bay under a dark steel visor, chevron-striped jambs, a roll-up door (part 'shutter'),
# a warm-lit workshop inside, and on the roof a vent unit, a lattice mast with a beacon and a yellow hydraulic crane holding an
# ammo crate. Blender: x across, front -Y, z up; origin = the build hatch's centre. Fits the hatch: |x|<=3.05, |y|<=2.35.
import sys;sys.path.insert(0,'/home/claude/garage')
from gklib import *
def build():
    C=mat('conc','concrete',(.36,.36,.35),bw=1.55,rh=.95)
    C2=mat('conc2','concrete',(.25,.25,.245),bw=1.2,rh=.6)
    SD=mat('steelD','steel',(.05,.055,.06),rust=.74,streak=.12,edgecol=(.22,.22,.21,1),bw=.8,rh=.5)
    SM=mat('steelM','steel',(.17,.18,.19),rust=.7,streak=.2,edgecol=(.34,.34,.33,1),bw=.5,rh=.3,riv=22)
    OL=mat('olive','paint',(.11,.13,.06),team=1.0,edgecol=(.18,.18,.16,1))
    YE=mat('yellow','paint',(.62,.40,.02),edgecol=(.18,.17,.15,1))
    HZ=mat('haz','hazard',freq=5.6)
    WH=mat('stencil','paint',(.72,.72,.69))
    RD=mat('cable','paint',(.32,.03,.02))
    IN=mat('interior','plain',(.62,.40,.22),glow=.42,lo=.8)
    INP=mat('intpipe','plain',(.42,.27,.15),glow=.28,lo=.75)
    LW=mat('lampW','plain',(1,.86,.62),glow=1.0)
    LA=mat('lampA','plain',(1,.6,.12),glow=1.0)
    LG=mat('lampG','plain',(.25,.95,.55),glow=1.0)
    GL=mat('glass','plain',(.06,.08,.1),glow=.0,lo=.95)
    BK=mat('black','plain',(.02,.02,.022))
    # base and hull ------------------------------------------------------------------------------------------
    box('plinth',(5.6,4.55,.12),(0,.25,.06),C2,bevel=.015)
    yf,yb,zb,zm,zt=-1.7,2.25,.12,1.95,2.42
    v=[(-2.4,yf,zb),(2.4,yf,zb),(2.4,yb,zb),(-2.4,yb,zb),(-2.4,yf,zm),(2.4,yf,zm),(2.4,yb,zm),(-2.4,yb,zm),(-2.0,yf+.42,zt),(2.0,yf+.42,zt),(2.0,yb-.32,zt),(-2.0,yb-.32,zt)]
    f=[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,10,11)]
    hull=mesh_obj('hull',v,f,C,bevel=.025)
    cav=box('cav',(2.7,2.6,1.74),(0,-.5-.0,zb-.02+.87),None,bevel=0);cut(hull,cav)
    # the bay: lined, lit, with a workshop at the back
    box('floor',(2.66,2.5,.04),(0,-.48,zb+.02),SM,bevel=.005)
    for sx in (-1,1):box('liner',(.04,2.5,1.68),(sx*1.32,-.45,zb+.86),IN,bevel=0)
    box('ceil',(2.62,2.5,.04),(0,-.45,zb+1.69),IN,bevel=0);box('backw',(2.62,.04,1.68),(0,.78,zb+.86),IN,bevel=0)
    for x in (-.7,.7):box('ceilLamp',(.12,1.9,.03),(x,-.55,zb+1.665),LW,bevel=0)
    for k,x in enumerate((-.9,-.3,.3)):cyl('ipipe',.06,2.3,(x,-.55,zb+1.55-k*.02),INP,rot=(R(90),0,0),verts=10)
    tube('ipipeV',[(1.15,.7,zb+.1),(1.15,.7,zb+1.5),(1.15,-.2,zb+1.5)],.05,INP)
    box('machine',(.8,.5,.9),(-.75,.5,zb+.45),INP,bevel=.02);box('mpanel',(.4,.02,.25),(-.75,.24,zb+.7),LA,bevel=0)
    box('rack',(.5,.35,1.3),(.9,.55,zb+.65),INP,bevel=.01)
    for k in range(3):box('shelf',(.5,.36,.03),(.9,.55,zb+.25+k*.4),SM,bevel=0)
    box('bench',(.6,.35,.5),(.15,.58,zb+.25),SM,bevel=.01)
    # jambs, visor, lights, signs
    for sx in (-1,1):box('jamb',(.32,.3,1.86),(sx*1.5,yf-.12,zb+.93),HZ,bevel=.02)
    prism('visor',[(yf+.05,1.74),(-2.32,1.9),(-2.32,2.1),(yf+.05,2.36)],3.7,SD,bevel=.02)
    box('visorTop1',(1.15,.62,.03),(-1.2,-2.0,2.235),SD,bevel=.01,rot=(R(-27),0,0));box('visorTop2',(1.15,.62,.03),(0,-2.0,2.235),SD,bevel=.01,rot=(R(-27),0,0));box('visorTop3',(1.15,.62,.03),(1.2,-2.0,2.235),SD,bevel=.01,rot=(R(-27),0,0))
    box('visorBand',(3.72,.03,.075),(0,-2.335,1.985),OL,bevel=0)
    box('display',(.55,.02,.11),(.35,-2.335,2.06),LG,bevel=0);box('dispFrame',(.62,.025,.16),(.35,-2.33,2.06),BK,bevel=0)
    for x in (-1.5,1.5):box('visorLamp',(.22,.06,.04),(x,-2.15,1.86),LW,bevel=0)
    tube('vcable',[(-1.85,-1.75,2.37),(-1.0,-2.28,2.12),(.6,-2.3,2.08),(1.1,-2.0,2.25),(1.6,-1.75,2.36)],.022,RD)
    tube('vcable2',[(-1.7,-1.75,2.37),(-.9,-2.24,2.16),(.2,-2.27,2.12)],.018,RD)
    box('wallLampB',(.12,.1,.08),(-1.92,yf-.04,1.62),SD,bevel=.01);box('wallLamp',(.22,.14,.22),(-1.92,yf-.12,1.5),LW,bevel=.015)
    for k in range(3):box('wlGrill',(.24,.02,.02),(-1.92,yf-.2,1.42+k*.08),SD,bevel=0)
    cyl('camArm',.02,.25,(1.88,yf-.12,1.72),SD,rot=(R(90),0,0),verts=6);box('camBody',(.12,.24,.1),(1.88,yf-.27,1.7),WH,bevel=.01);box('camLens',(.07,.02,.07),(1.88,yf-.4,1.69),BK,bevel=0)
    for x,z in ((-1.85,.9),(1.9,1.15)):
        box('sign',(.2,.015,.26),(x,yf-.008,z),YE,bevel=0);box('signB',(.08,.017,.1),(x,yf-.01,z-.02),BK,bevel=0)
    text('mp02','MP-02',(-2.03,yf-.004,1.12),(R(90),0,0),.27,WH)
    # sides: battered armour, three buttress fins, rails, the army band
    for sx in (-1,1):
        prism('batter',[(sx*2.4,zb),(sx*2.86,zb),(sx*2.4,1.62)],3.4,SD,axis='y',loc=(0,.3,0),bevel=.015)
        for yy in (-1.25,.3,1.85):prism('fin',[(sx*2.37,zb),(sx*3.02,zb),(sx*3.02,.34),(sx*2.37,1.88)],.2,SD,axis='y',loc=(0,yy,0),bevel=.02)
        for z0 in (.55,1.05):
            xb=2.4+.46*(1-(z0-zb)/1.5)+.03
            for y0,y1 in ((-1.15,.2),(.4,1.75)):cyl('rail',.028,y1-y0,(sx*xb,(y0+y1)/2,z0),SM,rot=(R(90),0,0),verts=8)
        box('sideBand',(.02,3.9,.17),(sx*2.41,.27,1.76),OL,bevel=0)
        box('sideBox',(.18,.4,.34),(sx*2.55,1.1,.3),SM,bevel=.015)
    # roof: vent unit, mast, crane with an ammo crate, conduits
    box('vent',(1.35,.78,.26),(-1.05,1.0,zt+.13),SD,bevel=.02)
    for k in range(6):box('ventFin',(1.25,.04,.08),(-1.05,.72+k*.11,zt+.29),SM,bevel=0)
    for x in (-1.5,-.6):tube('ventPipe',[(x,.6,zt+.15),(x,.45,zt+.15),(x,.45,zt+.02)],.04,SM)
    tube('roofPipe',[(-1.7,1.42,zt+.06),(-1.7,1.72,zt+.06),(1.6,1.72,zt+.06)],.045,SM)
    tube('roofCable',[(-.4,1.0,zt+.03),(.5,.4,zt+.03),(1.3,-.6,zt+.03),(1.55,-1.25,zt+.03)],.022,RD)
    mx,my,mh=.25,1.45,1.55
    for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):cyl('mastLeg',.018,mh,(mx+a*.11,my+b*.11,zt+mh/2),SM,verts=6)
    for k in range(5):
        z0=zt+.1+k*.3;z1=z0+.3
        for (a0,b0,a1,b1) in ((-1,-1,1,-1),(1,-1,1,1),(1,1,-1,1),(-1,1,-1,-1)):
            tube('mastBr',[(mx+a0*.11,my+b0*.11,z0),(mx+a1*.11,my+b1*.11,z1)],.008,SM,verts=4)
    box('mastTop',(.28,.28,.04),(mx,my,zt+mh),SM,bevel=0);cyl('beacon',.06,.1,(mx,my,zt+mh+.07),LA,verts=10);cyl('ant',.008,.5,(mx+.1,my,zt+mh+.25),SM,verts=4)
    cyl('craneBase',.22,.14,(.95,1.1,zt+.07),SD,verts=16);box('craneCol',(.18,.18,.62),(.95,1.1,zt+.45),YE,bevel=.015)
    boom0=Vector((.95,1.05,zt+.72));boom1=Vector((1.62,-.15,zt+.98));d=boom1-boom0
    bo=box('craneBoom',(.13,d.length,.13),tuple((boom0+boom1)/2),YE,bevel=.015);bo.rotation_mode='QUATERNION';bo.rotation_quaternion=d.to_track_quat('Y','Z')
    tube('craneRam',[(.95,.95,zt+.3),(1.25,.45,zt+.82)],.035,SM)
    cyl('sheave',.06,.05,tuple(boom1),SD,rot=(0,R(90),0),verts=10)
    tube('craneCable',[tuple(boom1),(1.62,-.15,zt+.48)],.008,BK,verts=4)
    box('cratePed',(.46,.42,.12),(1.62,-.15,zt+.06),SD,bevel=.01)
    box('crate',(.5,.36,.3),(1.62,-.15,zt+.3),OL,bevel=.02);[box('strap',(.52,.04,.32),(1.62,-.15+o,zt+.3),BK,bevel=0) for o in (-.1,.1)]
    box('crateLid',(.3,.2,.03),(1.62,-.15,zt+.465),SM,bevel=0)
    # the roll-up door (closed): slats under the visor, hazard bottom bar; pivot at its top
    for k in range(9):box('slat',(2.68,.06,.175),(0,yf+.12,zb+.1+k*.19),SM,bevel=.01,part='shutter')
    box('slatBar',(2.7,.08,.1),(0,yf+.11,zb+.05),HZ,bevel=.01,part='shutter')
    return {'shutter':(0,yf+.12,zb+1.74)},{'door':{'x':0,'z':-(yf+.12),'w':2.7,'h':1.74,'y':zb},'zt':zt}
if __name__=='__main__':
    reset();pv,rig=build();print('built',len(D.objects))
