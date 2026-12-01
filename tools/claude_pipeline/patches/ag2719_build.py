# 27.19 (Andrew, 2026-11-30): "there were a few changes added to github by me and keegan, can you add those as well to the artifact"
#  * Andrew: main @ b94a837 "more stuff" (battle.js blob 64db6ed5, sim.js 01673f79, index.html d3f9d46d, data/port-data.js LFS 9f99cc74):
#    the Blender port kit (drydock shipyard, breakwater, sliding sea-gate and crane), sea-gates that seal a held Port's cove against
#    enemy boats (two turrets beside it, breach it to sail in), boats counting toward taking a breached/neutral Port, the Dockyard
#    renamed Shipyard, the railway rebuilt (rounded ballast + embankment section, swept welded I-beam rails, sleepers along curves
#    and grades), read-only cards for other armies' units.
#  * Keegan: branch howitzer @ ad66626 "howitzer v5" (web/howitzer/v_how.json, tex/*, docs/howitzer-handoff.md): the H-175 half-track
#    baked at 4096. Integrated per his handoff: VTEX.how replaced in tex/veh/vtex2.js; the six how_v*/how_vL* textures replaced
#    (how_vL_m.png and the new tread strip how_t_c/n.jpg go to the upload store: the version is at the 511-file limit with
#    port-data.js); BALANCE.units.how gets deploy:1.4 (the SIM's SPG deploy/pack-up, so the howitzer stops and digs in before it
#    fires); vkMesh builds the gun in a cradle on trunnions (rig.gunPivot/cradle), the spades (spadePivot), the sliding bustle doors
#    and the case ejector; vkFrame drives spades, gun elevation by range (45..62 deg, howTheta), doors and the case; the shot rocks
#    the hull by rig.lurch, vents the muzzle brake sideways and throws the spent case (a pool of 32); the shell flies the parabola
#    that leaves the barrel at its elevation. Range stays the live 104 m (the handoff's 52 m line is only context for deploy).
#   python3 ag2719_build.py <27.18 site> <folder with Andrew's index.html, js/battle.js, js/sim.js, data/port-data.js> <Keegan's dl folder> <new site>
import os, sys, shutil, json, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, gh, kh, dst = sys.argv[1:5]
copy_site(src, dst)
for f in ['index.html', 'js/battle.js', 'js/sim.js', 'data/port-data.js']: shutil.copy(os.path.join(gh, f), os.path.join(dst, f))
assert open(os.path.join(gh, 'js/menus.js')).read() == open(os.path.join(src, 'js/menus.js')).read()   # the commit's menus.js is 27.18's
S = Site(dst)
def r(k, a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, (k, 'found %d, want %d' % (c, n), a[:110])
    S.f[k] = s.replace(a, b); S.changed.add(k)
sha8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
BLOB = {'tex/veh/how_t_c.jpg': 'ef006c4a0aa39637d74116c2ca2d0fc9', 'tex/veh/how_t_n.jpg': '943ac4919694c9842936c1bc4d73848a',
        'tex/veh/how_vL_m.png': 'd35b7971b9d731d18647336394ce57b7'}   # uploaded to the artifact's store 2026-11-30

# ---- SIM: the howitzer deploys like the SPG ----
r('js/sim.js', "weapon:'artillery', armor:'veh', build:40, arm:1},", "weapon:'artillery', armor:'veh', build:40, arm:1, deploy:1.4},   // (v27.19, Keegan's H-175) stops and digs its spades in before it fires, packs up before it drives")

# ---- the asset store map ----
a = 'window.DAWGS_ASSETS={'
r('js/assets.js', a, a + ''.join('"%s":"/_blob/%s",' % kv for kv in BLOB.items()))

B = 'js/battle.js'
# texture versions: the new bake; how_vL_m.png now comes from the store (no ?v=, so the store map catches it)
T = os.path.join(kh, 'tex')
for nm, old in [('how_v_c.jpg', '12173efc'), ('how_v_n.jpg', '3593a727'), ('how_v_m.png', '28cab1d4'), ('how_vL_c.jpg', 'a62907cf'), ('how_vL_n.jpg', '4b9ef4c4')]:
    r(B, "'%s':'%s'" % (nm, old), "'%s':'%s'" % (nm, sha8(os.path.join(T, nm))))
r(B, "'how_vL_m.png':'1e67cdd0',", "")

# vkMesh: the gun in its cradle, the spades, the doors, the case ejector
r(B, "  for(const [k,gn] of (R.guns||['gunL','gunR']).entries()){const g=new THREE.Group();gp.add(g);add(gn,g);const mz=new THREE.Object3D();mz.position.set(...R.muz[k]);g.add(mz);ud.muz.push(mz);ud.barrels.push(g);ud.bk.push(0);}",
"""  if(R.gunPivot&&R.cradle&&T.parts[R.cradle]){   // (v27.19, Keegan's H-175) the gun rides a cradle on trunnions at gunPivot: cradle and barrel elevate together, the barrel recoils inside the cradle along its own axis
    const gg=new THREE.Group();gg.position.set(...R.gunPivot);tb.add(gg);const cm=add(R.cradle,gg);cm.position.set(-R.gunPivot[0],-R.gunPivot[1],-R.gunPivot[2]);
    const bg=new THREE.Group();gg.add(bg);const bm=add(R.guns[0],bg);bm.position.set(-R.gunPivot[0],-R.gunPivot[1],-R.gunPivot[2]);
    const mz=new THREE.Object3D();mz.position.set(R.muz[0][0]-R.gunPivot[0],R.muz[0][1]-R.gunPivot[1],R.muz[0][2]-R.gunPivot[2]);bg.add(mz);
    ud.gunGroup=gg;ud.barrels=[bg];ud.muz=[mz];ud.bk=[0];ud.gEl=R.gunStowPitch||0;gg.rotation.z=ud.gEl;ud.xp=[cm];}
  else for(const [k,gn] of (R.guns||['gunL','gunR']).entries()){const g=new THREE.Group();gp.add(g);add(gn,g);const mz=new THREE.Object3D();mz.position.set(...R.muz[k]);g.add(mz);ud.muz.push(mz);ud.barrels.push(g);ud.bk.push(0);}
  if(R.spadePivot&&T.parts.spades){   // (v27.19) the spades fold up over the tail to drive and swing down to dig in when the gun deploys
    const sg=new THREE.Group();sg.position.set(...R.spadePivot);m.add(sg);const sm=add('spades',sg);sm.position.set(-R.spadePivot[0],-R.spadePivot[1],-R.spadePivot[2]);
    ud.spades=sg;ud.spadeProg=u.deployed?1:0;sg.rotation.z=-(R.spadeStowAng+(R.spadeDeployAng-R.spadeStowAng)*ud.spadeProg);(ud.xp=ud.xp||[]).push(sm);}
  if(R.doors){ud.doors=R.doors.filter(([dn])=>T.parts[dn]).map(([dn,dv])=>{const o=add(dn,tb);(ud.xp=ud.xp||[]).push(o);return {mesh:o,dv};});ud.doorOpen=0;ud.doorHold=0;ud.ejectT=-1;}   // (v27.19) the turret bustle's sliding doors
  if(R.ejectPos){ud.ejectObj=new THREE.Object3D();ud.ejectObj.position.set(...R.ejectPos);tb.add(ud.ejectObj);}""")

# vkFrame: spades, elevation by range, doors and the case
r(B, "  if(ud.radar)ud.radar.rotation.y+=dt*1.6;   // (v25.65) SAM site radar dish turns",
"""  if(ud.spades){   // (v27.19, Keegan's H-175) the spades follow the SIM's deploy / pack-up, taking as long as it does
    const D=Math.max(.2,R.deploy||1.4),dT=u.deployT||0,want=u.deployed?1-dT/D:dT/D,st=dt/D*1.15;
    ud.spadeProg+=Math.max(-st,Math.min(st,want-ud.spadeProg));ud.spades.rotation.z=-(R.spadeStowAng+(R.spadeDeployAng-R.spadeStowAng)*ud.spadeProg);}
  if(ud.gunGroup){   // the gun rises to its firing angle for the range once it digs in, and lies flat to drive
    const tg=u.target&&u.target.alive?u.target:null;let th=R.gunStowPitch||0;
    if(tg&&u.mode!=='move'&&(u.deployed?!(u.deployT>0):u.deployT>0))th=howTheta(Math.hypot(tg.x-u.x,tg.z-u.z),u.def);
    th=Math.max(R.gunPitchMin||0,Math.min(R.gunPitchMax||1.05,th));ud.gEl+=Math.max(-dt*.8,Math.min(dt*.8,th-ud.gEl));ud.gunGroup.rotation.z=ud.gEl;}
  if(ud.doors){   // a moment after each shot the bustle doors slide open, the spent case is thrown out the back, and they close
    if(ud.ejectT>=0){ud.ejectT-=dt;if(ud.ejectT<0){ud.doorHold=.55;if(ud.ejectObj&&!quiet&&fxNear(u.x,u.z))howCase(ud.ejectObj,R.ejectDir);}}
    if(ud.doorHold>0)ud.doorHold-=dt;const dw=ud.doorHold>0?1:0;ud.doorOpen+=Math.max(-dt*4,Math.min(dt*4,dw-ud.doorOpen));
    for(const d of ud.doors)d.mesh.position.set(d.dv[0]*ud.doorOpen,d.dv[1]*ud.doorOpen,d.dv[2]*ud.doorOpen);}
  if(ud.radar)ud.radar.rotation.y+=dt*1.6;   // (v25.65) SAM site radar dish turns""")
# far LOD hides the new parts too; scorch covers them
r(B, "for(const g of ud.barrels)g.visible=!far;", "for(const g of ud.barrels)g.visible=!far;if(ud.gunGroup)ud.gunGroup.visible=!far;if(ud.spades)ud.spades.visible=!far;if(ud.doors)for(const d of ud.doors)d.mesh.visible=!far;")
r(B, "...(ud.sam?[...ud.sam.g.children,...ud.sam.c.children]:[])])", "...(ud.sam?[...ud.sam.g.children,...ud.sam.c.children]:[]),...(ud.xp||[])])")
# the wreck keeps its cradle, doors and spades
r(B, "for(const p of ['turret',...(R.guns||['gunL','gunR'])]){", "if(R.spadePivot&&T.parts.spades){const o=new THREE.Mesh(vkGeo(t,'spades'),mt);o.castShadow=true;g.add(o);}   // (v27.19)\n  for(const p of ['turret',...(R.guns||['gunL','gunR']),...(R.cradle&&T.parts[R.cradle]?[R.cradle]:[]),...(R.doors||[]).map(d=>d[0]).filter(n=>T.parts[n])]){")

# helpers: the firing angle, the spent cases
r(B, "// a burnt-out wreck: hull and turret in the scorched material, the turret knocked round and lifted off its ring",
"""// (v27.19, Keegan's H-175) the howitzer's firing angle for a range: 45 deg at its longest, up to 62 deg at its shortest (the shell's arc uses it too)
function howTheta(d,D){const r=D&&D.range||104,mn=D&&D.minR||13;return (45+17*Math.max(0,Math.min(1,(r-d)/Math.max(1,r-mn))))*Math.PI/180;}
// its spent 175 mm cases: thrown out of the bustle backwards, they tumble, bounce up to three times and fade (a pool of 32)
const CAS_G=new THREE.CylinderGeometry(.088,.088,.72,10,1).rotateZ(Math.PI/2),CAS=[],HQ=new THREE.Quaternion(),HS=new THREE.Vector3();
function howCase(obj,dir){let c=CAS.find(q=>!q.on);
  if(!c){if(CAS.length<32){c={m:new THREE.Mesh(CAS_G,new THREE.MeshPhongMaterial({color:0xc9a040,shininess:60,specular:0x6a5020,transparent:true})),on:false,v:new THREE.Vector3(),w:new THREE.Vector3()};c.m.castShadow=true;scene.add(c.m);CAS.push(c);}
    else c=CAS.reduce((a,b)=>a.t>b.t?a:b);}
  obj.updateWorldMatrix(true,false);obj.getWorldPosition(c.m.position);obj.getWorldQuaternion(HQ);obj.getWorldScale(HS);c.m.quaternion.copy(HQ);c.m.scale.setScalar(HS.x);
  c.v.set(...(dir||[-1,.18,0])).normalize().applyQuaternion(HQ).multiplyScalar((3+Math.random()*1.2)*HS.x/UNIT_SCALE);c.v.y+=1.2+Math.random()*.8;
  c.w.set((Math.random()-.5)*6,(Math.random()-.5)*6,(Math.random()-.5)*10);c.t=0;c.b=0;c.life=3.5+Math.random()*.6;c.on=true;c.m.visible=true;c.m.material.opacity=1;}
function casingsStep(dt){for(const c of CAS){if(!c.on)continue;c.t+=dt;c.v.y-=14.5*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=c.w.x*dt;c.m.rotation.y+=c.w.y*dt;c.m.rotation.z+=c.w.z*dt;
  const gy=G.heightAt(c.m.position.x,c.m.position.z)+.06*c.m.scale.x;
  if(c.m.position.y<gy){c.m.position.y=gy;if(c.b<3&&c.v.y<-1){c.v.y*=-.35;c.v.x*=.6;c.v.z*=.6;c.w.multiplyScalar(.5);c.b++;}else{c.v.set(0,0,0);c.w.set(0,0,0);}}
  if(c.t>c.life-.6)c.m.material.opacity=Math.max(0,(c.life-c.t)/.6);if(c.t>=c.life){c.on=false;c.m.visible=false;}}}
// a burnt-out wreck: hull and turret in the scorched material, the turret knocked round and lifted off its ring""")
r(B, "  rocketsSweep(rocketFrame);\n", "  rocketsSweep(rocketFrame);casingsStep(dt);\n")
# the new rig marks two track runs (the rear pods), not four: the dust picks from what there is
r(B, "const q=TR[Rn()<.5?0:2],", "const q=TR[Rn()<.5?0:Math.min(2,TR.length-1)],")

# the shot: hull lurch, muzzle-brake side jets, the case
r(B, "if((u.def.weapon==='shell'||u.def.weapon==='apshell')&&!u.def.static&&!(p&&p.zm!=null)){const m=meshes.get(u.id);if(m)m.userData.rk=1;}",
     "if((u.def.weapon==='shell'||u.def.weapon==='apshell')&&!u.def.static&&!(p&&p.zm!=null)){const m=meshes.get(u.id);if(m)m.userData.rk=1;}\n"
     "    if(u.type==='how'&&VKX.how&&VKX.how.rig.lurch){const m=meshes.get(u.id);if(m&&m.userData.gunGroup){m.userData.rk=1;m.userData.rkK=VKX.how.rig.lurch/GA.rock;}}   // (v27.19, Keegan's H-175) the shot rocks the hull back, against the gun's bearing")
r(B, "rp=-Math.cos(rel)*GA.rock*e;rr=Math.sin(rel)*GA.rock*e;", "const rk=GA.rock*(ud.rkK||1);rp=-Math.cos(rel)*rk*e;rr=Math.sin(rel)*rk*e;")
r(B, "if(w!=='artillery'){fx(S0.x+ux*.6,S0.y+uy*.6,S0.z+uz*.6,0xfff0c8,1.3,.08,true);gunSnd(u.type==='mtank'?'auto75':'cannon',S0,60);}else gunSnd('arty',S0,120);}",
     "if(w!=='artillery'){fx(S0.x+ux*.6,S0.y+uy*.6,S0.z+uz*.6,0xfff0c8,1.3,.08,true);gunSnd(u.type==='mtank'?'auto75':'cannon',S0,60);}else gunSnd('arty',S0,120);\n"
     "      if(w==='artillery'&&u.type==='how'){const m=meshes.get(u.id),ud=m&&m.userData;   // (v27.19, Keegan's H-175) the muzzle brake vents to both sides; the case comes out the back a moment later\n"
     "        if(ud&&ud.gunGroup&&ud.muz[0]){if(fxNear(S0.x,S0.z)){ud.muz[0].getWorldQuaternion(HQ);HS.set(0,0,1).applyQuaternion(HQ);for(const sg of [1,-1])for(let i=0;i<5;i++){const sp=(7+Math.random()*6)*sg;\n"
     "          fxv(S0.x+HS.x*.4*sg,S0.y+HS.y*.4*sg,S0.z+HS.z*.4*sg,i%2?0xa49e92:0x8e8a80,.6+Math.random()*.5,1+Math.random()*.7,false,HS.x*sp,HS.y*sp+.6+Math.random()*.6,HS.z*sp,0,2.4);}}\n"
     "          if(ud.doors)ud.ejectT=.28;}}}")
# the shell's flight: the parabola that leaves the barrel at its elevation, an amber glow behind it
r(B, "p.wpn==='bullet'||p.wpn==='hmg'||p.wpn==='autocannon'||p.wpn==='spine'?0:.6;y+=Math.sin(k*Math.PI)*arc;",
     "p.wpn==='bullet'||p.wpn==='hmg'||p.wpn==='autocannon'||p.wpn==='spine'?0:.6;y+=Math.sin(k*Math.PI)*arc;\n"
     "    const howH=p.wpn==='artillery'&&p.src&&p.src.type==='how'&&VKX.how&&VKX.how.rig.gunPivot?Math.hypot(p.ex-sx,p.ez-sz)/4*Math.tan(howTheta(Math.hypot(p.ex-sx,p.ez-sz),p.src.def)):0;if(howH)y=sy+(p.ey-sy)*k+4*howH*k*(1-k);   // (v27.19) the H-175's shell leaves at the barrel's angle")
r(B, "y2=sy+(p.ey-sy)*k2+Math.sin(k2*Math.PI)*arc;", "y2=sy+(p.ey-sy)*k2+(howH?4*howH*k2*(1-k2):Math.sin(k2*Math.PI)*arc);")
r(B, "if(!quiet){fx(x-tmpDir.x*1.1,y-tmpDir.y*1.1,z-tmpDir.z*1.1,0xffb060,.38,.05,true);", "if(!quiet){if(howH)fx(x-tmpDir.x*.7,y-tmpDir.y*.7,z-tmpDir.z*.7,0xff9a40,.55,.07,true);fx(x-tmpDir.x*1.1,y-tmpDir.y*1.1,z-tmpDir.z*1.1,0xffb060,.38,.05,true);")

# ---- the model: VTEX.how in tex/veh/vtex2.js ----
vt = os.path.join(dst, 'tex/veh/vtex2.js'); vsrc = os.path.realpath(vt); s = open(vsrc, encoding='utf-8').read()
pre = 'window.VTEX=Object.assign(window.VTEX||{},'; i = s.index(pre) + len(pre)
obj, end = json.JSONDecoder().raw_decode(s[i:]); assert 'how' in obj
obj['how'] = json.load(open(os.path.join(kh, 'v_how.json')))
new = s[:i] + json.dumps(obj, separators=(',', ':')) + s[i + end:]
VT_OUT = os.path.join(dst, '_vtex2.js'); open(VT_OUT, 'w', encoding='utf-8').write(new)   # the new tex/veh/vtex2.js (tex/ is shared with other builds)
hv = hashlib.sha256(new.encode('utf-8')).hexdigest()[:8]; sz = len(new.encode('utf-8'))
import re
S.f['index.html'], n = re.subn(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', '["tex/veh/vtex2.js?v=%s", %d]' % (hv, sz), S.f['index.html']); assert n == 1; S.changed.add('index.html')

S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Sea-Gates', by='Andrew, Keegan', date='2026-11-30', changes=[
    'New Howitzer, built in Blender by Keegan: the H-175 half-track. It now stops and digs its spades in before it fires (1.4 s, and as long to pack up before it drives), raises its gun to the angle for the range, recoils in its cradle and rocks the hull, vents smoke sideways from the muzzle brake, and throws its spent case out of the turret\'s rear doors. The shell flies the arc the barrel points it on.',
    'Ports rebuilt in Blender: an armoured drydock shipyard, a breakwater sea wall, and a sliding sea-gate with a crane. A held Port\'s sea-gate keeps enemy boats out of its cove, with a turret on each side of it; knock it down to sail in. Boats inside a breached or unclaimed Port\'s cove count toward taking it, alongside troops on land. The Dockyard is now the Shipyard.',
    'Railways rebuilt: rounded gravel ballast and embankments, continuous welded steel rails with no jagged joints, sleepers that follow the curves and grades, and smooth rails over road crossings.',
    'Clicking another army\'s unit shows its card (read-only).',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
# vtex2.js is listed in FILES, not a script tag: put the new one in place for the test copy (see VT_OUT)
print('ok', nv, 'vtex2', hv, sz)
