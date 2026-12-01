# Port compound to the shoreline (Andrew 2026-11-30, finishing Antigravity's run that stopped at its rate limit):
#   "move the gate to the end of the quay and surround the area up to the shoreline ... have the walls follow the red lines.
#    the port can be bigger as needed. still have a road connect to the front gate of the port"
# On top of Antigravity's port-compound WIP (web/live js/sim.js + js/battle.js in Andrew's clone, 2026-11-30 ~19:50):
#  - the back (sea) wall and its sea-gate go to the shoreline: the shore is sampled across the whole width (not only 8 lines)
#    up to 110 m out, and the old 45 m cap is gone (cap 100 m), so the quays run all the way to the sea-gate at the coast;
#  - the compound is wider on its halfR side (36 -> 54 m: the red line), with a second Ops + Garage pair on the new yard
#    (and their blocks), the guard posts placed from the final front/back/sides, and more quay piers along the longer basin;
#  - the sea wall (Blender kit, 65.2 m) is continued to the new corner with a plain wall section of the same height.
# The front gate and its road are unchanged (the street from the front gate is laid from wall.front, which did not move).
#   python3 portshore_patch.py <in sim.js> <in battle.js> <out dir>
import sys, os
sim_in, bat_in, out = sys.argv[1:4]
S = open(sim_in, encoding='utf-8').read(); B = open(bat_in, encoding='utf-8').read()
def r(s, a, b, n=1):
    c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120]); return s.replace(a, b)

# ---- sim.js ----
S = r(S, "port:{shape:'rect',light:true,port:true,barrierH:3.2,half:36,halfL:26,halfR:36,front:18,back:-40,",
         "port:{shape:'rect',light:true,port:true,barrierH:3.2,half:54,halfL:26,halfR:54,front:18,back:-40,")
S = r(S, "blocks:[[-15,-5,-23,-14],[-1,8,-22,-13],[7.5,14.5,-11.5,-4],[-22,-14,19,29],[-6,2,19,29]],\n      towerH:4.2,towers:[[18,-4.6,0,-1,1],[18,4.6,0,1,1],[-39,-25,1,1,1],[17,-25,-1,1,1],[17,35,-1,-1,1]]}},",
         "blocks:[[-15,-5,-23,-14],[-1,8,-22,-13],[7.5,14.5,-11.5,-4],[-22,-14,19,29],[-6,2,19,29],[-23,-13,39,48],[-6.5,2.5,39,48]],\n"
         "      towerH:4.2,towers:[[18,-4.6,0,-1,1],[18,4.6,0,1,1],[-39,-25,1,1,1],[17,-25,-1,1,1],[17,53,-1,-1,1]]}},   // (towers re-placed per port from its back wall: z.portWall)")
S = r(S, "      for(const b of [-24,-18,-12,-6,18,24,30,34]){for(let a=10;a>=-54;a-=1){const wp=wallWorld(z,a,b);if(heightAt(wp.x,wp.z)<.05){if(a<-16){sSum+=a;sCnt++;}break;}}}\n"
         "      const coveL0=Math.hypot(z.cove.bx-z.cove.ax,z.cove.bz-z.cove.az);\n"
         "      const portBack=sCnt?Math.round(Math.max(-Math.min(45,coveL0-9),Math.min(-32,(sSum/sCnt)-1))):-38;\n"
         "      z.portWall=Object.assign({},PW,{back:portBack});",
         "      // (Andrew: the sea-gate at the end of the quay, the walls round to the shoreline) the shore across the whole width, up to 110 m out\n"
         "      const pHL=PW.halfL||PW.half,pHR=PW.halfR||PW.half;\n"
         "      for(let b=-pHL+3;b<=pHR-3;b+=4){if(Math.abs(b-PW.coveB)<PW.coveR+4)continue;for(let a=10;a>=-110;a-=1){const wp=wallWorld(z,a,b);if(heightAt(wp.x,wp.z)<.05){if(a<-16){sSum+=a;sCnt++;}break;}}}\n"
         "      const coveL0=Math.hypot(z.cove.bx-z.cove.ax,z.cove.bz-z.cove.az);\n"
         "      const portBack=sCnt?Math.round(Math.max(-100,Math.min(-32,(sSum/sCnt)-1))):-38;\n"
         "      z.portWall=Object.assign({},PW,{back:portBack,towers:[[PW.front,-4.6,0,-1,1],[PW.front,4.6,0,1,1],[portBack+1,-pHL+1,1,1,1],[PW.front-1,-pHL+1,-1,1,1],[PW.front-1,pHR-1,-1,-1,1]]});")

# ---- battle.js ----
B = r(B, "      putPK('port_quay_pier',-6.0,y-1.15,bL+.3,-HALF,1);putPK('port_quay_pier',-15.5,y-1.15,bL+.3,-HALF,1);\n"
         "      if(Bk<=-30)putPK('port_quay_pier',-25.0,y-1.15,bL+.3,-HALF,1);\n"
         "      putPK('port_quay_pier',-18.0,y-1.15,bR-.3,HALF,1);",
         "      putPK('port_quay_pier',-6.0,y-1.15,bL+.3,-HALF,1);putPK('port_quay_pier',-15.5,y-1.15,bL+.3,-HALF,1);\n"
         "      for(let qa=-25.0;qa>=Bk+6;qa-=9.5)putPK('port_quay_pier',qa,y-1.15,bL+.3,-HALF,1);   // (the quays now run to the sea-gate at the shore)\n"
         "      for(let qa=-18.0;qa>=Bk+6;qa-=19)putPK('port_quay_pier',qa,y-1.15,bR-.3,HALF,1);\n"
         "      if(hR>=bR+30){putPK('port_ops',-2.0,y+.15,bR+28,HALF,.95);putPK('port_garage',-18.0,y+.15,bR+28,0,.95);}   // the wider yard (sim blocks [-6.5,2.5,39,48], [-23,-13,39,48])")
B = r(B, "        const fr=new THREE.Mesh(t2Geo('port_seawall',1,pk),matSG);fr.position.x=5.0;fr.castShadow=fr.receiveShadow=true;root.add(fr);\n",
         "        const fr=new THREE.Mesh(t2Geo('port_seawall',1,pk),matSG);fr.position.x=5.0;fr.castShadow=fr.receiveShadow=true;root.add(fr);\n"
         "        {const e0=5.0+32.6,e1=(z.wall.halfR||z.wall.half)+z.wall.thick,e2=-(z.wall.halfL||z.wall.half)-z.wall.thick,s0=5.0-32.6;   // the kit wall is 65.2 m: a plain section of the same height carries it on to a wider compound's corners\n"
         "          for(const [x0,x1] of [[e0,e1],[e2,s0]]){if(x1-x0<.3)continue;const L=x1-x0,cx=(x0+x1)/2;\n"
         "            const w=new THREE.Mesh(B(L,9.45,4.9),new THREE.MeshLambertMaterial({color:0x474d3f}));w.position.set(cx,1.725,0);w.castShadow=w.receiveShadow=true;root.add(w);\n"
         "            const cap=new THREE.Mesh(B(L,.3,5.3),new THREE.MeshLambertMaterial({color:0x7d7f78}));cap.position.set(cx,6.6,0);cap.receiveShadow=true;root.add(cap);\n"
         "            const tmE=stnTeam(z);for(let sx=x0+6;sx<x1-2;sx+=12){const b1=new THREE.Mesh(B(1.6,.55,.2),tmE);b1.position.set(sx,3.2,2.55);root.add(b1);const b2=b1.clone();b2.position.z=-2.55;root.add(b2);}}}\n")
B = r(B, "    if(G.zones.some(q=>q.bigWall&&q.wall&&Math.hypot(q.x-x,q.z-z)<q.wall.ap+8))return false;   // (v26.95) nothing inside the great wall or through it\n",
         "    if(G.zones.some(q=>q.bigWall&&q.wall&&Math.hypot(q.x-x,q.z-z)<q.wall.ap+8))return false;   // (v26.95) nothing inside the great wall or through it\n"
         "    if(G.zones.some(q=>{if(!q.wall||!q.wall.port)return false;const W=q.wall,cg=Math.cos(q.gate||0),sg=Math.sin(q.gate||0),la=(x-q.x)*cg+(z-q.z)*sg,lb=(z-q.z)*cg-(x-q.x)*sg;return la>W.back-4&&la<W.front+4&&lb>-(W.halfL||W.half)-4&&lb<(W.halfR||W.half)+4;}))return false;   // nothing inside a walled port's compound\n")
B = r(B, "    if(G.zones.some(q=>q.bigWall&&q.wall&&Math.hypot(q.x-x,q.z-z)<q.wall.ap+8))continue;   // (v26.95) nothing inside the great wall or through it\n",
         "    if(G.zones.some(q=>q.bigWall&&q.wall&&Math.hypot(q.x-x,q.z-z)<q.wall.ap+8))continue;   // (v26.95) nothing inside the great wall or through it\n"
         "    if(G.zones.some(q=>{if(!q.wall||!q.wall.port)return false;const W=q.wall,cg=Math.cos(q.gate||0),sg=Math.sin(q.gate||0),la=(x-q.x)*cg+(z-q.z)*sg,lb=(z-q.z)*cg-(x-q.x)*sg;return la>W.back-4&&la<W.front+4&&lb>-(W.halfL||W.half)-4&&lb<(W.halfR||W.half)+4;}))continue;   // nor inside a walled port's compound\n")
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'sim.js'), 'w', encoding='utf-8').write(S); open(os.path.join(out, 'battle.js'), 'w', encoding='utf-8').write(B)
print('ok')
