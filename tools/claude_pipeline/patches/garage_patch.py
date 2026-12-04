# 27.34 GARAGES: the baked Motor Pool and Artillery Foundry (window.GARAGE_KIT, data/garage-data.js + tex/bld/<type>_c/_n/_m),
# their doors opening for the vehicles they make, and the sim sending those vehicles out of the garage door.
import sys
site=sys.argv[1]
def patch(f,reps):
    p=site+'/'+f;s=open(p).read()
    for a,b in reps:
        assert s.count(a)==1,(f,a[:80],s.count(a))
        s=s.replace(a,b,1)
    open(p,'w').write(s)
GK_JS=r"""
// ---- (27.34, Andrew) GARAGES: the Motor Pool and the Artillery Foundry, modelled and baked in Blender from Andrew's picks of the concepts
// (blender/veh2/garages: gklib.py, mp.py, af.py). window.GARAGE_KIT[type] = {tex, texv, parts {body, shutter | doorL, doorR}, pivots,
// rig {door {x,z,w,h,y}, stack, beacon}}: SHIPYARD_HQ-style parts (int16 mm positions, uint16 uv, int8 normals) in true metres, front
// = +z; colour, normal and mask maps (R army colour, G glow). The vehicles they make drive out of the garage (sim exitSpot,
// BALANCE.garage); its door rolls up / swings open while one comes out (GK_DOOR, set in startEmerge).
const GK_G={},GK_T={},GK_DOOR=new Map();
const gkHas=t=>!!(window.GARAGE_KIT&&window.GARAGE_KIT[t]&&window.GARAGE_KIT[t].parts&&window.GARAGE_KIT[t].parts.body);
function gkTex(type,k){const K=window.GARAGE_KIT[type],n=K.tex+'_'+k+(k==='m'?'.png':'.jpg');if(GK_T[n])return GK_T[n];const t=new THREE.Texture();t.anisotropy=Math.min(8,ANISO);
  const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/bld/'+n+(K.texv&&K.texv[k]?'?v='+K.texv[k]:'');return GK_T[n]=t;}
if(window.GARAGE_KIT)for(const t in window.GARAGE_KIT)for(const k of ['c','n','m'])gkTex(t,k);   // start loading the maps with the battle (the building cards render them early)
function gkGeo(type,part){const key=type+'|'+part;if(GK_G[key])return GK_G[key];const d=window.GARAGE_KIT[type].parts[part],b=atob(d.p),uv=atob(d.uv),nm=atob(d.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
  const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
  for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return GK_G[key]=g;}
function gkMat(type,tc){const m=new THREE.MeshPhongMaterial({map:gkTex(type,'c'),normalMap:gkTex(type,'n'),shininess:14,specular:new THREE.Color(0x1c1e1e)});m.color.setScalar(1.3);
  const mk=gkTex(type,'m');m.onBeforeCompile=sh=>{sh.uniforms.tMask={value:mk};sh.uniforms.uTeam={value:tc};
    sh.fragmentShader='uniform sampler2D tMask;\nuniform vec3 uTeam;\n'+sh.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n  vec3 mkk=texture2D(tMask,vUv).rgb;float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTeam*(.35+lum*1.6),mkk.r);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n  totalEmissiveRadiance+=mkk.g*(diffuseColor.rgb*1.5+.06);');};
  m.customProgramCacheKey=()=>'gkit';return m;}
function gkBuild(g,type,level,tm){const K=window.GARAGE_KIT[type],R=K.rig||{},q=new THREE.Group();q.scale.set(1/PLOT_SCALE,1/(PLOT_SCALE*STRUCT_KY),1/PLOT_SCALE);g.add(q);
  const mat=gkMat(type,tm.color),mk=part=>{const m=new THREE.Mesh(gkGeo(type,part),mat);m.castShadow=m.receiveShadow=true;return m;};
  q.add(mk('body'));const mov={};
  for(const pn in K.parts){if(pn==='body')continue;const pv=(K.pivots&&K.pivots[pn])||[0,0,0],h=new THREE.Group();h.position.set(pv[0],pv[1],pv[2]);const m=mk(pn);m.userData.dynamic=true;h.add(m);h.userData.dynamic=true;q.add(h);mov[pn]=h;}
  if(R.stack){const st=new THREE.Object3D();st.position.set(R.stack[0],R.stack[1],R.stack[2]);q.add(st);   // the furnace stack smokes
    st.userData.anim=(o,t,dt)=>{if(!dt||Math.random()>dt*2.2)return;o.getWorldPosition(_fv);if(fxNear(_fv.x,_fv.z))fx(_fv.x+(Math.random()-.5)*.3,_fv.y+.15,_fv.z+(Math.random()-.5)*.3,Math.random()<.5?0x6e6a63:0x8a857b,.9+Math.random()*.5,2.8,false);};}
  if(R.beacon)blinker(q,AMBER_LAMP,[R.beacon],1.1);
  if(level>1&&R.door){const d=R.door;blinker(q,AMBER_LAMP,[[-d.w/2-.3,d.y+d.h+.12,d.z+.12],[d.w/2+.3,d.y+d.h+.12,d.z+.12]],1.1,.5);}   // upgraded: warning lamps flank the door
  q.userData.gk={mov,o:0,v:0};q.userData.anim=(o,t,dt)=>gkAnim(o,dt);}
function gkAnim(o,dt){const S=o.userData.gk,p=o.userData.plot,until=p?GK_DOOR.get(p):null,want=until!=null&&until>G.time?1:0;
  if(until!=null&&!want)GK_DOOR.delete(p);
  const o0=S.o;if(want!==S.o)S.o=want>S.o?Math.min(1,S.o+dt/.55):Math.max(0,S.o-dt/.85);if(S.o===o0&&S.v)return;S.v=1;
  const e=S.o<.5?2*S.o*S.o:1-Math.pow(-2*S.o+2,2)/2,M=S.mov;
  if(M.shutter)M.shutter.scale.y=Math.max(.05,1-e);   // the roll-up door winds up into the visor
  if(M.doorL)M.doorL.rotation.y=-1.75*e;if(M.doorR)M.doorR.rotation.y=1.75*e;}   // the hangar doors swing out
"""
patch('js/battle.js',[
 ("function milMesh(g,type,level,tm){\n","function milMesh(g,type,level,tm){\n  if((type==='motorpool'||type==='foundry')&&gkHas(type)){gkBuild(g,type,level,tm);return;}   // (27.34) the baked garages\n"),
 ("// ---- military buildings in the plated base style (front = local +z, where units roll out: see BAY). Moving parts run through facAnims.\n",
  GK_JS.lstrip('\n')+"// ---- military buildings in the plated base style (front = local +z, where units roll out: see BAY). Moving parts run through facAnims.\n"),
 ("    else{const p=G.plotOf(z,e.pi),fc=p&&p.fac;b=fc&&BAY[fc.type];if(!b)return;",
  "    else{const p=G.plotOf(z,e.pi),fc=p&&p.fac;if(fc&&gkHas(fc.type)){GK_DOOR.set(p,G.time+e.T*.75+.5);return;}   // (27.34) a garage opens its own door\n      b=fc&&BAY[fc.type];if(!b)return;"),
])
patch('js/sim.js',[
 ("  recruitQ:{k:.5, max:6, walk:1.9, drive:2.5, rise:3.2, lift:3.2, float:1, door:.6, exitSpeed:.9, syIn:2.66, sailK:.42},",
  "  recruitQ:{k:.5, max:6, walk:1.9, drive:2.5, rise:3.2, lift:3.2, float:1, door:.6, exitSpeed:.9, syIn:2.66, sailK:.42},\n"
  "  // (27.34, Andrew) the Motor Pool and Artillery Foundry are garages: what they make drives out of their door. z = the door's distance in\n"
  "  // front of the building's centre (m, x.78 in a Town's compact slots), in = how far inside it starts, out = how far out it drives\n"
  "  garage:{motorpool:{z:1.58, in:1.45, out:4.4}, foundry:{z:1.79, in:1.6, out:4.8}},"),
 ("    if(z.type==='fortress'){\n      if(def.air){const c=fortW(z,FL.pad.x,FL.pad.z);",
  "    {const GA=bp&&bp.fac&&!bp.gone&&!def.air&&BALANCE.garage[bp.fac.type];   // (27.34) out of the garage that made it\n"
  "      if(GA){const k=bp.compact?.78:1,ux=-Math.cos(bp.ang),uz=-Math.sin(bp.ang),lx=-uz,lz=ux,o=(rnd()-.5)*1.8,din=(GA.z-GA.in)*k,dout=GA.z*k+GA.out;\n"
  "        const fx=bp.x+ux*din,fz=bp.z+uz*din,t=snapPassable(bp.x+ux*dout+lx*o,bp.z+uz*dout+lz*o,pass),dist=Math.hypot(t.x-fx,t.z-fz);\n"
  "        return {kind:ground,fx,fz,tx:t.x,tz:t.z,T:R.door+dist/Math.max(2,def.speed*R.exitSpeed),pi:bp.i};}}\n"
  "    if(z.type==='fortress'){\n      if(def.air){const c=fortW(z,FL.pad.x,FL.pad.z);"),
])
p=site+'/index.html';s=open(p).read();a='<script src="data/shipyard-data.js'
i=s.index(a);j=s.index('\n',i)
s=s[:j+1]+'<script src="data/garage-data.js" onerror="dawgsRetry(this)"></script>\n'+s[j+1:]
open(p,'w').write(s)
print('patched')
