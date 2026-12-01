# 27.25 (Andrew, 2026-12-01), around the walled Port's Shipyard, from three screenshots:
#  1) "move the sides of the shipyard over so there is concrete space on both sides inside the shipyard": the Shipyard kit model
#     (data/port-data.js PORT_KIT.parts.shipyard, Antigravity's) is re-shaped: its side walls, ribs, wall panels and lights, the side
#     roof slabs and the crane move out SY_D (2 m) each side; the concrete deck strips and pontoons grow outward by as much (their
#     inner edge stays on the slip), so a concrete walkway opens up inside along both sides of the slip; the roof, the lintel and
#     the back wall stretch to meet the walls; the cradle arms and the crane's jib lengthen to reach them.
#  2) "Move the gate in the dock yard to the location shown": the walled Port's front gate moves along the front wall to b = +42
#     (12 m from the halfR corner, the side the basin is on): BALANCE.walls.port.gateB. Everything that put the gate at b = 0 takes
#     W.gateB: the sim's open gate lane through the wall ring, the gate's own unit (its hit points), when it opens, the gate posts,
#     the siege approach, the courtyard redirect in findPath, the street out of the gate (and the country road that joins it,
#     battle gateWay), the wall's gap, the gatehouse and its doors, the guard posts, the forecourt's paving, markings and props.
#  3) "replace this ship with the gunboat model inside the shipyard": the new gunboat is in the slip whatever the yard builds, and in
#     an unclaimed port too (neutral grey; it takes the owner's colours when the port changes hands); the old placeholder hull is
#     not shown; the welding glow and sparks run while the yard is building; it still empties while a boat sails out.
#   python3 sygate_patch.py <site>     (edits data/port-data.js, js/battle.js, js/sim.js in place)
import sys, os, json, base64, struct
site = sys.argv[1]
SY_D = 2.0
def rd(n): return open(os.path.join(site, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(site, n), 'w', encoding='utf-8').write(s)
def r(s, a, b, n=1):
    c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:140]); return s.replace(a, b)

# ---------------------------------------------------------------- 1) the Shipyard, widened
PD = rd('data/port-data.js'); key = 'window.PORT_KIT='; i = PD.index(key) + len(key)
kit, end = json.JSONDecoder().raw_decode(PD[i:])
d = kit['parts']['shipyard']; raw = base64.b64decode(d['p'])
a = list(struct.unpack('<%dh' % (len(raw) // 2), raw)); V = [a[k:k + 3] for k in range(0, len(a), 3)]; nt = len(V) // 3
par = list(range(nt))
def find(x):
    while par[x] != x: par[x] = par[par[x]]; x = par[x]
    return x
seen = {}
for t in range(nt):
    for v in V[t * 3:t * 3 + 3]:
        v = tuple(v)
        if v in seen:
            ra, rb = find(seen[v]), find(t)
            if ra != rb: par[ra] = rb
        else: seen[v] = t
comps = {}
for t in range(nt): comps.setdefault(find(t), []).append(t)
D = int(SY_D * 1000); moved = {'floor': 0, 'span': 0, 'side': 0, 'stretch': 0, 'crane': 0, 'stay': 0}
for ts in comps.values():
    idx = [t * 3 + j for t in ts for j in range(3)]
    xs = [V[k][0] for k in idx]; ys = [V[k][1] for k in idx]; zs = [V[k][2] for k in idx]
    x0, x1, y0, y1, z0, z1 = min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)
    sg = 1 if x0 + x1 > 0 else -1; m, M = min(abs(x0), abs(x1)), max(abs(x0), abs(x1))
    def setx(f):
        for k in idx: V[k][0] = f(V[k][0])
    if y1 <= 500:                                     # the deck strips, pontoons and back slabs: their outer edges go out
        setx(lambda x: x + (D if x >= 4500 else -D if x <= -4500 else 0)); moved['floor'] += 1
    elif x0 < 0 < x1:                                 # spans the slip (roof, lintel, back wall): its ends go out to the walls
        setx(lambda x: x + (D if x > 3000 else -D if x < -3000 else 0)); moved['span'] += 1
    elif y1 <= 1000 and M < 4500:                     # bollards and hazard edging on the slip's edge: stay
        moved['stay'] += 1
    elif x0 > 1500 and z0 > 4000 and z1 < 5700 and x0 < 3000:   # the crane's jib: one stretch from its tip (x 1.73) to the crane
        k = (5580 + D - 1730) / (5580 - 1730); setx(lambda x: round(1730 + (x - 1730) * k)); moved['crane'] += 1
    elif m >= 3000:                                   # walls, ribs, wall panels and lights, side roof slabs, the crane's legs and head
        setx(lambda x: x + sg * D); moved['side'] += 1
    elif M > 3000 and M - m >= 1000:                  # the cradle arms: their outer end reaches the moved wall
        setx(lambda x: round(x + sg * D * (abs(x) - m) / (M - m))); moved['stretch'] += 1
    else: moved['stay'] += 1
flat = [c for v in V for c in v]; assert max(abs(c) for c in flat) < 32767
d['p'] = base64.b64encode(struct.pack('<%dh' % len(flat), *flat)).decode()
PD = PD[:i] + json.dumps(kit, separators=(',', ':')) + PD[i + end:]
wr('data/port-data.js', PD); print('shipyard pieces', moved)

# ---------------------------------------------------------------- battle.js
B = rd('js/battle.js')
# 3) the gunboat always in the slip
s0 = B.index("function syBoat(m,z,p){"); s1 = B.index("function vkFrame(u,m,dt){")
assert B.count("function syBoat(m,z,p){") == 1 and s0 < s1
B = B[:s0] + (
    "function syBoat(m,z,p){const own=z.owner!=null&&FACTIONS[z.owner]?z.owner:-1,d=new THREE.Group();d.userData.waterFx=.15;d.position.set(0,0,SY_BOAT_Z);   // (27.25) in every shipyard, unclaimed ones too (neutral grey)\n"
    "  const vk=vkMesh({f:own,type:'boat',id:-1,x:p.x,z:p.z,ang:0},'boat');vk.scale.setScalar(UNIT_SCALE/.95);vk.rotation.y=-HALF;vk.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});d.add(vk);\n"
    "  const D=d.userData;D.vk=vk;D.zid=z.id;D.f=own;D.ph=m.children.find(o=>o.userData.waterHull)||null;if(D.ph)D.ph.visible=false;D.fx=m.children.filter(o=>o.userData.syFx);D.rise=1;D.out=false;\n"
    "  D.anim=(o,t,dt)=>syBoatAnim(o,t,dt);m.add(d);}\n"
    "function syBoatAnim(o,t,dt){const D=o.userData,z=G.zones[D.zid],p=D.plot,f=p&&p.fac;if(!z||!f)return;\n"
    "  const busy=z.owner!=null&&(f.pstate==='building'||!!(z.rq&&z.rq.some(q=>q.src==='p'+p.i)));   // the welding glow and sparks: only while it builds\n"
    "  const u=SY_OUT[D.zid+'|'+p.i],out=!!(u&&u.alive&&u.emerge&&u.emerge.k==='sail');\n"
    "  if(out)D.out=true;else if(D.out){D.out=false;D.rise=0;}D.rise=Math.min(1,D.rise+dt/2.4);\n"
    "  const own=z.owner!=null&&FACTIONS[z.owner]?z.owner:-1;if(own!==D.f){D.f=own;const ud=D.vk.userData;D.vk.traverse(q=>{if(q.isMesh&&q.material!==VK_GLASS)q.material=vkMat('boat',q===ud.lodH||q===ud.lodT?'L':'',own);});}   // the port changed hands\n"
    "  D.vk.visible=!out;if(D.ph)D.ph.visible=false;for(const q of D.fx)q.visible=busy&&!out;\n"
    "  if(!out){const k=D.rise,e=k*k*(3-2*k);D.vk.position.y=(Math.sin(t*1.8+p.i)*.12-(1-e)*1.5)/.95;D.vk.rotation.z=Math.sin(t*1.3+p.i)*.02;}}\n"
) + B[s1:]
B = r(B, "const mk=vkTex(x+'_m.png'),tc=new THREE.Color(FACTIONS[f].color),B=burn||0;",
         "const mk=vkTex(x+'_m.png'),tc=new THREE.Color(FACTIONS[f]?FACTIONS[f].color:0x8c9184),B=burn||0;   /* (27.25) no owner: neutral grey */")
# 2) the gate: the wall's gap, the posts, the gatehouse and its doors, the effects, the forecourt, the road out
B = r(B, "    const F=W.front,Bk=W.back,hL=W.halfL||W.half,hR=W.halfR||W.half,T=W.thick,g0=W.gateHalf+1.0,cB=W.coveB||6.5,cR=W.coveR||9.0,cH=W.coveHead||3.5;\n"
         "    lwBarrier(st,F,-hL,F,-g0,1,0,H,T,y,LWM.wallC);lwBarrier(st,F,g0,F,hR,1,0,H,T,y,LWM.wallC);",
         "    const F=W.front,Bk=W.back,hL=W.halfL||W.half,hR=W.halfR||W.half,T=W.thick,g0=W.gateHalf+1.0,cB=W.coveB||6.5,cR=W.coveR||9.0,cH=W.coveHead||3.5,gB=W.gateB||0;   // (27.25) the gate at b = gB\n"
         "    lwBarrier(st,F,-hL,F,gB-g0,1,0,H,T,y,LWM.wallC);lwBarrier(st,F,gB+g0,F,hR,1,0,H,T,y,LWM.wallC);")
B = r(B, "    for(const [a0,b0,a1,b1,na,nb] of [[F,-hL,F,-g0,1,0],[F,g0,F,hR,1,0],[Bk,-hL,F+T,-hL,0,-1],[Bk,hR,F+T,hR,0,1]]){",
         "    for(const [a0,b0,a1,b1,na,nb] of [[F,-hL,F,gB-g0,1,0],[F,gB+g0,F,hR,1,0],[Bk,-hL,F+T,-hL,0,-1],[Bk,hR,F+T,hR,0,1]]){")
B = r(B, "[F+T/2,-5.2,4.2],[F+T/2,5.2,4.2],[(Bk+F)/2,-hL-T/2,H+1.0]", "[F+T/2,gB-5.2,4.2],[F+T/2,gB+5.2,4.2],[(Bk+F)/2,-hL-T/2,H+1.0]")
B = r(B, "      if(Math.abs(bz)<6)add(st,B(.14,1.6,.55),teamMat,bx+1.35,y+2.6,bz);", "      if(Math.abs(bz-gB)<6)add(st,B(.14,1.6,.55),teamMat,bx+1.35,y+2.6,bz);")
G0 = B.index("function lwGate(q,W,y,H,teamMat,leafLamp,leafL,leafR){"); G1 = B.index("function lightWalled(g,z)")
gt = B[G0:G1]
gt = r(gt, "const g=W.gateHalf,a=W.front+W.thick/2;", "const g=W.gateHalf,a=W.front+W.thick/2,gb=W.port?(W.gateB||0):0;   // (27.25) a Port's gate sits at b = gateB")
gt = r(gt, "s*(g+.55))", "gb+s*(g+.55))", 4)
gt = r(gt, ",y+3.25,0);", ",y+3.25,gb);")
gt = r(gt, "s*g*.6);", "gb+s*g*.6);")
gt = r(gt, "s*lw/2);", "gb+s*lw/2);", 2)
gt = r(gt, "s*(lw-.15));", "gb+s*(lw-.15));")
B = B[:G0] + gt + B[G1:]
B = r(B, "const p=G.wallWorld(z,z.wall.front,0);", "const p=G.wallWorld(z,z.wall.front,z.wall.gateB||0);")
B = r(B, "const p=G.wallWorld(z,z.wall.front+.8,0);", "const p=G.wallWorld(z,z.wall.front+.8,z.wall.gateB||0);")
B = r(B, "  const gate=(a,b)=>a>=gA0&&a<=gA1&&Math.abs(b)<=gH&&(a-gA0)+Math.abs(b)<=gA1-gA0+gH-2.6;",
         "  const gB=W.gateB||0,gate=(a,b)=>a>=gA0&&a<=gA1&&Math.abs(b-gB)<=gH&&(a-gA0)+Math.abs(b-gB)<=gA1-gA0+gH-2.6;   // (27.25) the forecourt at a Port's moved gate")
B = r(B, "  {const gA0=(W.front!=null?W.front:W.ap)+W.thick-1,gH=W.gateHalf;\n    for(const sd of [-1,1])mark(gA0+7.2,sd*(gH+1.5),1,0,2.6,.9,'ladder');\n"
         "    mark(gA0+2.7,0,-1,0,1.6,2.3,'chev');mark(gA0+9.6,0,1,0,1.0,2*gH+1.2,'zebra');\n"
         "    const num=(z.id%9+1)*10;[Math.floor(num/10),num%10].forEach((dg,k)=>mark(gA0+5.6,k?.5:-.5,0,1,.9,1.3,'d'+dg));}",
         "  {const gA0=(W.front!=null?W.front:W.ap)+W.thick-1,gH=W.gateHalf,gB=W.gateB||0;\n    for(const sd of [-1,1])mark(gA0+7.2,gB+sd*(gH+1.5),1,0,2.6,.9,'ladder');\n"
         "    mark(gA0+2.7,gB,-1,0,1.6,2.3,'chev');mark(gA0+9.6,gB,1,0,1.0,2*gH+1.2,'zebra');\n"
         "    const num=(z.id%9+1)*10;[Math.floor(num/10),num%10].forEach((dg,k)=>mark(gA0+5.6,gB+(k?.5:-.5),0,1,.9,1.3,'d'+dg));}")
P0 = B.index("    if(okAt(gA0+6.2,gH+2.2,.8))arm(gA0+6.2,gH+2.2,yawOf(0,-1));"); P1 = B.index("  const mesh=(P,U,C,mat,shadow)=>", P0)
pr = B[P0:P1]
pr = r(pr, "gH+2.2", "gB+gH+2.2", 2); pr = r(pr, "-(gH+2.3)", "gB-(gH+2.3)", 3); pr = r(pr, "-(gH+2.5)", "gB-(gH+2.5)", 2); pr = r(pr, "sd*(gH+2.3)", "gB+sd*(gH+2.3)", 2)
B = B[:P0] + pr + B[P1:]
B = r(B, "  {const gA0=(W.front!=null?W.front:W.ap)+W.thick-1,gH=W.gateHalf;\n    if(okAt(gA0+6.2,", "  {const gA0=(W.front!=null?W.front:W.ap)+W.thick-1,gH=W.gateHalf,gB=W.gateB||0;\n    if(okAt(gA0+6.2,")
B = r(B, "  function gateWay(z){const g=z.gate||0,ux=Math.cos(g),uz=Math.sin(g),e=faceExt(z,0);let best=null,bs=1e9;\n"
         "    for(const st of G.streets){if(st.zone!==z.id||st.quay||st.pts.length<2)continue;const q=st.pts[st.pts.length-1],a=Math.atan2(q[1]-z.z,q[0]-z.x),d=Math.abs(Math.atan2(Math.sin(a-g),Math.cos(a-g)));if(d<bs){bs=d;best=st;}}\n"
         "    let pts=[zw(z,e-(z.wall?.6:1.5),0)];",
         "  function gateWay(z){const g=z.gate||0,ux=Math.cos(g),uz=Math.sin(g),e=faceExt(z,0),gB=z.wall&&z.wall.port?(z.wall.gateB||0):0,o0=zw(z,0,gB);let best=null,bs=1e9;   // (27.25) a Port's gate sits at b = gateB\n"
         "    for(const st of G.streets){if(st.zone!==z.id||st.quay||st.pts.length<2)continue;const q=st.pts[st.pts.length-1],a=Math.atan2(q[1]-o0[1],q[0]-o0[0]),d=Math.abs(Math.atan2(Math.sin(a-g),Math.cos(a-g)));if(d<bs){bs=d;best=st;}}\n"
         "    let pts=[zw(z,e-(z.wall?.6:1.5),gB)];")
B = r(B, "    if(pts.length<2)pts.push(zw(z,Math.max(z.r+7,e+8),0));\n    return pts;}", "    if(pts.length<2)pts.push(zw(z,Math.max(z.r+7,e+8),gB));\n    return pts;}")
wr('js/battle.js', B)

# ---------------------------------------------------------------- sim.js
S = rd('js/sim.js')
S = r(S, "port:{shape:'rect',light:true,port:true,barrierH:3.2,half:54,halfL:26,halfR:54,front:18,back:-40,gateHalf:3.0,",
         "port:{shape:'rect',light:true,port:true,barrierH:3.2,half:54,halfL:26,halfR:54,front:18,back:-40,gateHalf:3.0,gateB:42,")   # (27.25) the front gate 42 m along the wall toward the halfR corner
S = r(S, "towers:[[PW.front,-4.6,0,-1,1],[PW.front,4.6,0,1,1],", "towers:[[PW.front,(PW.gateB||0)-4.6,0,-1,1],[PW.front,(PW.gateB||0)+4.6,0,1,1],")
S = r(S, "      const s=addStreet(z,z.gate,34,3.4,null,[z.x+Math.cos(z.gate)*(PW.front+PW.thick+.5),z.z+Math.sin(z.gate)*(PW.front+PW.thick+.5)]);\n"
         "      if(s){s.pts.unshift([z.x+Math.cos(z.gate)*8,z.z+Math.sin(z.gate)*8]);lineStreet(s,out,{start:2});}",
         "      const gw0=wallWorld(z,PW.front+PW.thick+.5,PW.gateB||0),gw1=wallWorld(z,8,PW.gateB||0);   // (27.25) the street out of the moved gate\n"
         "      const s=addStreet(z,z.gate,34,3.4,null,[gw0.x,gw0.z]);\n"
         "      if(s){s.pts.unshift([gw1.x,gw1.z]);lineStreet(s,out,{start:2});}")
S = r(S, "lane=ab<W.gateHalf&&a>0;", "lane=Math.abs(b-(W.gateB||0))<W.gateHalf&&a>0;")
S = r(S, "function makeGate(z){const WL=BALANCE.walls,p=wallWorld(z,z.wall.front+.4,0);", "function makeGate(z){const WL=BALANCE.walls,p=wallWorld(z,z.wall.front+.4,z.wall.gateB||0);")
S = r(S, "const g=wallWorld(z,z.wall.front,0);let near=false;", "const g=wallWorld(z,z.wall.front,z.wall.gateB||0);let near=false;")
S = r(S, "o=wallWorld(z,z.wall.front+z.wall.thick+2.6,0);", "o=wallWorld(z,z.wall.front+z.wall.thick+2.6,z.wall.gateB||0);")
S = r(S, "const off=((k%7)-3)*W.gateHalf/3.2;", "const off=((k%7)-3)*W.gateHalf/3.2+(W.gateB||0);")
S = r(S, "off=(rnd()-.5)*W.gateHalf*5,w=wallWorld(", "off=(rnd()-.5)*W.gateHalf*5+(W.gateB||0),w=wallWorld(")
wr('js/sim.js', S)
print('ok')
