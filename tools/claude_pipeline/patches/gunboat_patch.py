# 27.24 (Andrew, 2026-11-30): "Can you update the gunboat model to this in blender with detailed texture and geometry. Inside the
# Port's Shipyard have this model be inside and when one is completed being built have it sail out of the shipyard"
# The new Gunboat is a Blender-kit vehicle (blender/veh2/boat2.py -> VTEX.boat, tex/veh/boat_v_*). The page changes:
#  battle.js
#   - vkMesh: rig.xtur = extra turrets on the hull (the sponson turrets), each with its own slewing axis and firing arc; rig.gunTur
#     puts each barrel on its turret (0 = the main one); they follow the main turret's bearing within their arcs (xturAim), and a
#     shot comes from the next barrel whose turret can bear (xturPick); far away they hide with the rest (the far LOD has them);
#   - naval Blender-kit units run vkFrame (recoil, the far LOD, damage scorch); vkFrame skips tread dust with no tracks, rig.noFume
#     drops the exhaust smoke (fusion thrusters: an orange heat shimmer behind a moving boat instead);
#   - the Shipyard (walled ports' dockyard, PORT_KIT.shipyard): the gunboat sits in its slip while one is being built (or waits
#     there when the yard is idle); the old placeholder hull shows when it builds anything else; the welding glow and sparks only
#     run while it is building. When the gunboat is done the real one sails out of the slip to the basin (emerge 'sail') and the
#     next hull rises in the slip once it is clear.
#  sim.js
#   - exitSpot: a naval unit from a shipyard on the slip (p.portSy) appears inside it (recruitQ.syIn m in from the plot, on the line
#     to its water point) and sails out to the water point (kind 'sail', at recruitQ.sailK of its speed); elsewhere it floats up
#     at the water point as before; emergeTick moves it like a vehicle out of its bay (and gives it a speed, for the wake);
#     unitY keeps it on the water.
#  menu-backdrop.js: the carrier battle's gunboats are the new model.
#   python3 gunboat_patch.py <site>     (edits js/battle.js, js/sim.js, js/menu-backdrop.js in place)
import sys, os
site = sys.argv[1]
def rd(n): return open(os.path.join(site, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(site, n), 'w', encoding='utf-8').write(s)
def r(s, a, b, n=1):
    c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:140]); return s.replace(a, b)

B = rd('js/battle.js')
# ---- vkMesh: the extra turrets, and each barrel on its own turret
B = r(B, "  let gp=tb;if(R.trun){",
      "  // (27.24, Andrew's gunboat) rig.xtur: more turrets on the hull ([part, slewing axis, the middle of its arc, half the arc]); rig.gunTur[k]: barrel k's turret (0 = the main one)\n"
      "  if(R.xtur)ud.xtur=R.xtur.filter(([n])=>T.parts[n]).map(([n,c,mid,half])=>{const g=new THREE.Group();g.position.set(c[0],c[1],c[2]);m.add(g);const go=new THREE.Group();go.position.set(-c[0],-c[1],-c[2]);g.add(go);\n"
      "    const o=add(n,go);(ud.xp=ud.xp||[]).push(o);return {g,go,o,mid,half,d:-mid,ok:true};});\n"
      "  let gp=tb;if(R.trun){")
B = r(B, "else for(const [k,gn] of (R.guns||['gunL','gunR']).entries()){const g=new THREE.Group();gp.add(g);add(gn,g);",
         "else for(const [k,gn] of (R.guns||['gunL','gunR']).entries()){const g=new THREE.Group();(ud.xtur&&R.gunTur&&R.gunTur[k]&&ud.xtur[R.gunTur[k]-1]?ud.xtur[R.gunTur[k]-1].go:gp).add(g);add(gn,g);")
B = r(B, "function vkFrame(u,m,dt){const ud=m.userData,R=VKX[ud.vk||u.type].rig;",
      "// (27.24) the sponson turrets follow the main turret's bearing as far as their arcs allow (slewing, never through the hull)\n"
      "function xturAim(ud,dt){const y=ud.tur.rotation.y-ud.yaw0;for(const X of ud.xtur){let d=Math.atan2(Math.sin(y-X.mid),Math.cos(y-X.mid));X.ok=Math.abs(d)<=X.half+.05;d=Math.max(-X.half,Math.min(X.half,d));\n"
      "  X.d+=Math.max(-dt*2.4,Math.min(dt*2.4,d-X.d));X.g.rotation.y=X.mid+X.d;}}\n"
      "// a shot comes from the next barrel whose turret bears on the target\n"
      "function xturPick(ud,mi){const R=VKX[ud.vk].rig,n=ud.muz.length;for(let k=0;k<n;k++){const i=(mi+k)%n,t=R.gunTur&&R.gunTur[i];if(!t||!ud.xtur[t-1]||ud.xtur[t-1].ok)return i;}return mi;}\n"
      "// (27.24, Andrew) the Shipyard's slip: the gunboat sits in it while one is being built (the placeholder hull for anything else),\n"
      "// hides while a finished one sails out (SY_OUT: the unit sailing out of each zone|plot) and the next hull rises once it is clear\n"
      "const SY_OUT={},SY_BOAT_Z=2.8;\n"
      "function syBoat(m,z,p){if(z.owner==null||!FACTIONS[z.owner])return;const d=new THREE.Group();d.userData.waterFx=.15;d.position.set(0,0,SY_BOAT_Z);\n"
      "  const vk=vkMesh({f:z.owner,type:'boat',id:-1,x:p.x,z:p.z,ang:0},'boat');vk.scale.setScalar(UNIT_SCALE/.95);vk.rotation.y=-HALF;vk.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});d.add(vk);\n"
      "  const D=d.userData;D.vk=vk;D.zid=z.id;D.ph=m.children.find(o=>o.userData.waterHull)||null;D.fx=m.children.filter(o=>o.userData.syFx);D.rise=1;D.out=false;\n"
      "  D.anim=(o,t,dt)=>syBoatAnim(o,t,dt);m.add(d);}\n"
      "function syBoatAnim(o,t,dt){const D=o.userData,z=G.zones[D.zid],p=D.plot,f=p&&p.fac;if(!z||!f)return;\n"
      "  let ty=null;if(z.rq)for(const q of z.rq)if(q.src==='p'+p.i){ty=q.type;break;}   // a unit queued here trains first; else the yard's own loop\n"
      "  const busy=ty!=null||f.pstate==='building';if(!ty)ty=f.next||'boat';\n"
      "  const u=SY_OUT[D.zid+'|'+p.i],out=!!(u&&u.alive&&u.emerge&&u.emerge.k==='sail');\n"
      "  if(out)D.out=true;else if(D.out){D.out=false;D.rise=0;}D.rise=Math.min(1,D.rise+dt/2.4);\n"
      "  const boat=ty==='boat'&&!out;D.vk.visible=boat;if(D.ph)D.ph.visible=!out&&ty!=='boat';for(const q of D.fx)q.visible=busy&&!out;\n"
      "  if(boat){const k=D.rise,e=k*k*(3-2*k);D.vk.position.y=(Math.sin(t*1.8+p.i)*.12-(1-e)*1.5)/.95;D.vk.rotation.z=Math.sin(t*1.3+p.i)*.02;}}\n"
      "function vkFrame(u,m,dt){const ud=m.userData,R=VKX[ud.vk||u.type].rig;")
B = r(B, "for(const q of ud.skirts)q.visible=!far&&!q.userData.lost;ud.lodH.visible=far;ud.lodT.visible=far;}",
         "for(const q of ud.skirts)q.visible=!far&&!q.userData.lost;if(ud.xtur)for(const X of ud.xtur)X.o.visible=!far;ud.lodH.visible=far;ud.lodT.visible=far;}")
B = r(B, "if(!R.electric&&!R.static)ud.fumeT+=dt*(.45+v*.5);", "if(!R.electric&&!R.static&&!R.noFume)ud.fumeT+=dt*(.45+v*.5);")
B = r(B, "  if(v>.4){const W=(a,b)=>[u.x+(a*c-b*sn)*K,u.z+(a*sn+b*c)*K],TR=R.tracks;",
         "  if(R.naval&&v>1&&Rn()<dt*6){ud.exhaust.getWorldPosition(VTV);fxv(VTV.x,VTV.y,VTV.z,Rn()<.5?0xffb060:0xffd8a0,.2+Rn()*.14,.28,true,-c*v*.3+(Rn()-.5)*.3,.2,-sn*v*.3+(Rn()-.5)*.3,0,.1);}   // (27.24) the gunboat's thrusters: a heat shimmer, no smoke\n"
         "  if(v>.4&&R.tracks&&R.tracks.length){const W=(a,b)=>[u.x+(a*c-b*sn)*K,u.z+(a*sn+b*c)*K],TR=R.tracks;")
B = r(B, "    else if(u.def.naval){m.position.set(u.x,G.unitY(u)+Math.sin(now*1.8+u.id)*.12,u.z);m.rotation.y=-u.ang;m.rotation.x=Math.sin(now*1.3+u.id)*.04;}",
         "    else if(u.def.naval){m.position.set(u.x,G.unitY(u)+Math.sin(now*1.8+u.id)*.12,u.z);m.rotation.y=-u.ang;m.rotation.x=Math.sin(now*1.3+u.id)*.04;if(m.userData.vt)vkFrame(u,m,dt);}   // (27.24) the Blender-kit gunboat: recoil, far LOD, scorch")
B = r(B, "    if(m.userData.tur)m.userData.tur.rotation.y=-((u.tang==null?u.ang:u.tang)-(m.userData.fixA!=null?m.userData.fixA:u.ang))+m.userData.yaw0;",
         "    if(m.userData.tur)m.userData.tur.rotation.y=-((u.tang==null?u.ang:u.tang)-(m.userData.fixA!=null?m.userData.fixA:u.ang))+m.userData.yaw0;\n"
         "    if(m.userData.xtur)xturAim(m.userData,dt);")
B = r(B, "/* (v25.56) a squad burst stays with one man */if((m.userData.ht||",
         "/* (v25.56) a squad burst stays with one man */if(m.userData.xtur)m.userData.mi=xturPick(m.userData,m.userData.mi);if((m.userData.ht||")
# ---- the shipyard: its glow and sparks tagged; the gunboat put in the slip of a finished yard; the sail-out
B = r(B, "wg.position.set(0,.85,2.2);wg.userData.waterFx=.85;", "wg.position.set(0,.85,2.2);wg.userData.waterFx=.85;wg.userData.syFx=1;")
B = r(B, "sp.position.set(0,.70,3.1);sp.userData.waterFx=.70;", "sp.position.set(0,.70,3.1);sp.userData.waterFx=.70;sp.userData.syFx=1;")
B = r(B, "m.rotation.y=ang;m.scale.set(.95,.95,.95);setWaterSy(m,py);}\n    else{m.position.set(p.x,p.y+FND_H,p.z);",
         "m.rotation.y=ang;m.scale.set(.95,.95,.95);if(VKX.boat)syBoat(m,z,p);setWaterSy(m,py);}   // (27.24) the gunboat in the slip\n    else{m.position.set(p.x,p.y+FND_H,p.z);")
B = r(B, "function startEmerge(u,z){const e=u.emerge;if(!e)return;\n",
         "function startEmerge(u,z){const e=u.emerge;if(!e)return;\n"
         "  if(e.k==='sail')SY_OUT[z.id+'|'+e.pi]=u;   // (27.24) the shipyard's slip empties while it sails out\n")
B = r(B, "  if(e.k==='float'){for(let i=0;i<8;i++)fx(e.fx+(Math.random()-.5)*3,.4,e.fz+(Math.random()-.5)*3,0xe8f2f6,1+Math.random(),.8,false);return;}\n",
         "  if(e.k==='float'){for(let i=0;i<8;i++)fx(e.fx+(Math.random()-.5)*3,.4,e.fz+(Math.random()-.5)*3,0xe8f2f6,1+Math.random(),.8,false);return;}\n"
         "  if(e.k==='sail'){const a=Math.atan2(e.tz-e.fz,e.tx-e.fx),c=Math.cos(a),s=Math.sin(a);for(let i=0;i<10;i++){const b=-2.6-Math.random()*1.2,l=(Math.random()-.5)*2;fx(e.fx+c*b-s*l,.35,e.fz+s*b+c*l,0xe8f2f6,.7+Math.random()*.8,1,false);}return;}   // (27.24) thrusters lit: the water churns at its stern\n")
wr('js/battle.js', B)

S = rd('js/sim.js')
S = r(S, "recruitQ:{k:.5, max:6, walk:1.9, drive:2.5, rise:3.2, lift:3.2, float:1, door:.6, exitSpeed:.9}",
         "recruitQ:{k:.5, max:6, walk:1.9, drive:2.5, rise:3.2, lift:3.2, float:1, door:.6, exitSpeed:.9, syIn:2.66, sailK:.42}")
S = r(S, "    if(def.naval){const d=dockyardOf(z);const w=d?d.water:{x:z.x,z:z.z};return {kind:'float',fx:w.x,fz:w.z,tx:w.x,tz:w.z,T:R.float,pi:d?d.i:-1};}",
         "    if(def.naval){const d=dockyardOf(z);const w=d?d.water:{x:z.x,z:z.z};\n"
         "      if(d&&d.portSy){const L=Math.hypot(w.x-d.x,w.z-d.z)||1,k=Math.min(.9,R.syIn/L),fx=d.x+(w.x-d.x)*k,fz=d.z+(w.z-d.z)*k;   // (27.24, Andrew) built in the Shipyard's slip: it sails out to the basin\n"
         "        return {kind:'sail',fx,fz,tx:w.x,tz:w.z,T:R.door+Math.hypot(w.x-fx,w.z-fz)/Math.max(1.5,def.speed*R.sailK),pi:d.i};}\n"
         "      return {kind:'float',fx:w.x,fz:w.z,tx:w.x,tz:w.z,T:R.float,pi:d?d.i:-1};}")
S = r(S, "  function emergeTick(u,dt){const e=u.emerge;e.t+=dt;const k=Math.min(1,e.t/e.T),D=BALANCE.recruitQ.door;let m=0;\n    if(e.k==='walk'||e.k==='drive')m=",
         "  function emergeTick(u,dt){const e=u.emerge;e.t+=dt;const k=Math.min(1,e.t/e.T),D=BALANCE.recruitQ.door;let m=0;const ox=u.x,oz=u.z;\n    if(e.k==='walk'||e.k==='drive'||e.k==='sail')m=")
S = r(S, "    u.x=e.fx+(e.tx-e.fx)*m;u.z=e.fz+(e.tz-e.fz)*m;u.lx=u.x;u.lz=u.z;\n    if(k>=1)u.emerge=null;}",
         "    u.x=e.fx+(e.tx-e.fx)*m;u.z=e.fz+(e.tz-e.fz)*m;u.lx=u.x;u.lz=u.z;\n"
         "    if(e.k==='sail'&&dt>0){const st=k>=1||Math.hypot(u.x-ox,u.z-oz)>u.def.speed*dt*2;u.vx=st?0:(u.x-ox)/dt;u.vz=st?0:(u.z-oz)/dt;}   // (27.24) under way: its wake shows\n"
         "    if(k>=1)u.emerge=null;}")
S = r(S, "if(u.emerge&&u.emerge.k!=='float')return emergeY(u);", "if(u.emerge&&u.emerge.k!=='float'&&u.emerge.k!=='sail')return emergeY(u);")
wr('js/sim.js', S)

MB = rd('js/menu-backdrop.js')
MB = r(MB, "  const boats=[];{const g=planeGeo('boat',0);if(g){g.userData.k=TH.boatLen/Math.max(.1,g.boundingBox.getSize(new THREE.Vector3()).x);\n"
           "    for(let i=0;i<3;i++){const m=new THREE.Mesh(g,unitMat);m.scale.setScalar(g.userData.k);m.castShadow=true;scene.add(m);boats.push({m,x:rr(-L*.5,L*.5),z:BM/2+rr(70,170),v:rr(9,14)*(Math.random()<.5?1:-1),ph:rr(0,6)});}}}",
           "  const boats=[];if(mvkHas('boat')){const bk=TH.boatLen/11.1;   // (27.24) the new gunboat (Blender kit, 11.1 m long)\n"
           "    for(let i=0;i<3;i++){const m=mvkMesh('boat',TH.armies[0]);m.scale.setScalar(bk);scene.add(m);boats.push({m,x:rr(-L*.5,L*.5),z:BM/2+rr(70,170),v:rr(9,14)*(Math.random()<.5?1:-1),ph:rr(0,6)});}}\n"
           "  else{const g=planeGeo('boat',0);if(g){g.userData.k=TH.boatLen/Math.max(.1,g.boundingBox.getSize(new THREE.Vector3()).x);\n"
           "    for(let i=0;i<3;i++){const m=new THREE.Mesh(g,unitMat);m.scale.setScalar(g.userData.k);m.castShadow=true;scene.add(m);boats.push({m,x:rr(-L*.5,L*.5),z:BM/2+rr(70,170),v:rr(9,14)*(Math.random()<.5?1:-1),ph:rr(0,6)});}}}")
wr('js/menu-backdrop.js', MB)
print('ok')
