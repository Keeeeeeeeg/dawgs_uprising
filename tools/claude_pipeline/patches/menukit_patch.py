# 27.23 (Andrew, 2026-11-30): "check our main menu animations and update all assets with what we currently have: examples the water
# in the carrier battle, the dunes in the sand, the trees, etc."
# js/menu-backdrop.js (its five scenes: field, carrier battle, desert, burning city, ice) still drew the old stand-ins: cone trees,
# flat-shaded dodecahedron rocks, a flat desert, and a drifting normal-mapped plane for the sea under a painted dome. Now it uses the
# battle's current kit, COPIED FROM battle.js at build time (so the two stay the same; re-run this patch's extraction if they change):
#  - TT, the textured trees (v26.0): oak, olive, umbrella pine, cypress, larch, bushes on the field; snow-laden pines on the ice; the
#    wind sway on its own clock (MTW). Dead trees (the city, a quarter of the field's) stay the old shattered trunks.
#  - the scanned CC0 rocks (env/rocks, ENVRK's decoder and material per biome; the ice gets the snow-capped rock of 26.51) in place of
#    the dodecahedron boulders and rubble.
#  - the desert: the sim's dune trains (26.68: 27 m crests across the wind, gentle windward face, steep lee, broken into crescents,
#    on broad swells; lower through the battle lines), the dune ground map (env/terrain/dune) with wind ripples, the game's saguaro
#    and barrel cacti and dry scrub, and the Blender dune grass (env/wild dgrass1-3).
#  - the carrier battle's sea: the 27.7 water (eight Gerstner waves on a grid that follows the camera, three drifting normal maps,
#    deep-water colour, the sky reflected, whitecaps and crest foam), under one of the sky pack's day skies (env/sky cube maps).
#   python3 menukit_patch.py <battle.js> <menu-backdrop.js in> <menu-backdrop.js out>
import sys
bat, src, dst = sys.argv[1:4]
B = open(bat, encoding='utf-8').read(); M = open(src, encoding='utf-8').read()
def r(s, a, b, n=1):
    c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:140]); return s.replace(a, b)
def cut(s, a, b_end):
    i = s.index(a); j = s.index(b_end, i) + len(b_end); return s[i:j]

# ---- pieces of battle.js ----
TT = cut(B, 'const TT=(()=>{', '\n})();')
TT = r(TT, 'const TT=(()=>{', 'MTT=(()=>{')
TT = TT.replace('t.anisotropy=ANISO;', 't.anisotropy=8;')
TT = r(TT, 'sh.uniforms.uTW=window.__TW||(window.__TW={value:0});', 'sh.uniforms.uTW=MTW;')
assert 'ANISO' not in TT and '__TW' not in TT
WN = cut(B, 'const WATER_NOISE=`', '`;\n')
WAT = cut(B, '  const WAVES=(()=>{', "m.customProgramCacheKey=()=>hi?'water27h':'water27';return m;};")
WAT = r(WAT, 'const R=rng(7717+Math.round(Math.abs(WORLD_W*3+WORLD_H*7))),th=', 'let s9=7717;const R=()=>((s9=(s9*1103515245+12345)&0x7fffffff)/0x7fffffff),th=')
WAT = r(WAT, 't.anisotropy=ANISO;', 't.anisotropy=8;')
i = WAT.index('  // depth (R: -12..4 m)'); j = WAT.index('hTexW.needsUpdate=true;', i) + len('hTexW.needsUpdate=true;')
WAT = WAT[:i] + '  const hTexW=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);hTexW.needsUpdate=true;   // (menu) open sea: 12 m deep everywhere' + WAT[j:]
WAT = r(WAT, 'hMap:{value:new THREE.Vector4(X0,Z0,CELL,0)},hSize:{value:new THREE.Vector2(VWh,VHh)}', 'hMap:{value:new THREE.Vector4(0,0,1e6,0)},hSize:{value:new THREE.Vector2(1,1)}')
WAT = r(WAT, 'uFogM:{value:new THREE.Vector4(X0,Z0,WORLD_W,WORLD_H)}', 'uFogM:{value:new THREE.Vector4(0,0,1,1)}')
WAT = r(WAT, 'uShal:{value:new THREE.Color(ARCTIC?0x3b7486:DESERT?0x2c8f98:0x2b7a80)},uDeep:{value:new THREE.Color(ARCTIC?0x10303f:DESERT?0x0c3a4c:0x0f3448)},uNS:{value:1}',
               'uShal:{value:new THREE.Color(0x2b7a80)},uDeep:{value:new THREE.Color(0x0f3448)},uNS:{value:1},uAmpK:{value:.8}')
WAT = r(WAT, "let vs='uniform float uT;", "let vs='uniform float uT,uAmpK;")
WAT = r(WAT, 'float amp=smoothstep(.25,4.5,depth)*', 'float amp=uAmpK*smoothstep(.25,4.5,depth)*')
WAT = r(WAT, "m.customProgramCacheKey=()=>hi?'water27h':'water27';", "m.customProgramCacheKey=()=>hi?'mwater27h':'mwater27';")
for bad in ['ANISO', 'WORLD_W', 'X0', 'map.', 'ARCTIC', 'DESERT', 'rng(']:
    assert bad not in WAT, bad
RG = cut(B, '  geo(nm,lo){const k=nm+(lo?\'L\':\'\');if(this.G[k])return this.G[k];', 'return this.G[k]=g;},')
SNOW = cut(B, "sh.vertexShader='varying vec3 vSnN;varying vec3 vSnP;\\n'", "vec3(.93,.95,.98)*(.92+nz*.08),sn);}');")

KIT = r"""
// ---- (27.23, Andrew: "update all assets with what we currently have") the menu on the battle's CURRENT kit ----
// The pieces below are copied from battle.js by tools/claude_pipeline/patches/menukit_patch.py: the textured trees (TT, v26.0), the
// scanned rocks (env/rocks), the 27.7 water and the 26.68 dunes. The trees' wind runs on the menu's own clock (MTW).
const MTW={value:0};let MTT=null;
function mtt(){if(!MTT){""" + TT + r"""}return MTT;}
// scanned CC0 rocks (env/rocks), each biome's tint; the ice's are snow-capped (26.51)
const MRK={G:{},M:{},ok:()=>!!(window.ENVROCKS&&window.ENVROCKS.boulder_01),names:()=>Object.keys(window.ENVROCKS),
""" + RG + r"""
  mat(bio){if(this.M[bio])return this.M[bio];if(!this.T){this.T=new THREE.TextureLoader().load('env/rocks/rocks_c.jpg');this.T.anisotropy=8;}
    const m=new THREE.MeshLambertMaterial({map:this.T});if(bio==='desert')m.color.setRGB(1.5,1.32,1.12);else if(bio==='arctic')m.color.setRGB(1.5,1.52,1.58);else m.color.setRGB(1.45,1.45,1.42);
    const ds=bio==='desert'?.15:.65,grey=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n  {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l),'+ds.toFixed(2)+');}');};
    m.onBeforeCompile=bio!=='arctic'?grey:sh=>{grey(sh);""" + SNOW + r"""};
    m.customProgramCacheKey=()=>'menvrock'+bio;return this.M[bio]=m;}};
// the Blender wild kit (env/wild): dune grass tufts and the like, decoded as the battle does
function mwildGeo(n,k){const d=window.WILD&&window.WILD[n];if(!d)return null;const b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u;};
  const I=new Uint16Array(b(d.i).buffer),C=b(d.c),F=new Int16Array(b(d.f).buffer),P=new Float32Array(I.length*3),Cc=new Float32Array(I.length*3);
  for(let t=0;t<I.length;t++){const v=I[t];for(let j=0;j<3;j++){P[t*3+j]=F[v*3+j]*d.q*(k||1);Cc[t*3+j]=C[v*3+j]/255;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));g.computeVertexNormals();g.computeBoundingSphere();return g;}
// trees, rocks and (in the desert) cacti, scrub and dune grass for a land scene: TTL [x,y,z,scale,r] live trees, RKL [x,z,size,lo] rocks
function menuFlora(scene,bio,TTL,RKL,K,hAt,rr,keep){const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3(),c=new THREE.Color(),ax=new THREE.Vector3(0,1,0);
  const inst=(list,geo,mat,tint,depth)=>{if(!list.length||!geo)return;const im=new THREE.InstancedMesh(geo,mat,list.length);if(depth)im.customDepthMaterial=depth;
    list.forEach((p,i)=>{M4.compose(V.set(p[0],p[1]-.15,p[2]),Q.setFromAxisAngle(ax,p[4]*40),S.set(p[3],p[3]*(.9+p[4]*.3),p[3]));im.setMatrixAt(i,M4);if(tint){tint(p,c);im.setColorAt(i,c);}});
    im.castShadow=im.receiveShadow=true;scene.add(keep(im));};
  const T=TTL.length?mtt():null;
  if(T){const wk=bio==='arctic'?.6:1,TTP=(list,k,tint)=>{for(const sd of [1,2])inst(list.filter((p,i)=>i%2===sd-1),T.geo(k,sd),T.mats(k,wk),tint,T.depth());};
    if(bio==='arctic')TTP(TTL,'snowpine',p=>c.setHSL(0,0,.85+Math.random()*.15));
    else{const tint=p=>c.setHSL(.15+(p[4]-.5)*.06,.12,.82+Math.random()*.18),by=(a,b)=>TTL.filter(p=>p[4]>=a&&p[4]<b);
      TTP(by(0,.3),'larch',tint);TTP(by(.3,.36),'cypress',tint);TTP(by(.36,.48),'umbrella',tint);TTP(by(.48,.7),'olive',tint);TTP(by(.7,1.01),'oak',tint);
      const sh=[];for(const p of TTL)if(Math.random()<.55){const a=Math.random()*6.28,d=1.8+Math.random()*2.5,x=p[0]+Math.cos(a)*d,z=p[2]+Math.sin(a)*d;sh.push([x,hAt(x,z),z,.5+Math.random()*.6,Math.random()]);}
      TTP(sh,'bush',tint);}}
  if(RKL.length&&MRK.ok()){const RN=MRK.names(),by=RN.map(()=>[]),byL=RN.map(()=>[]);
    for(const q of RKL){const k=Math.floor(Math.random()*RN.length),s=q[2],x=q[0],z=q[1];E.set((Math.random()-.5)*.4,Math.random()*6.283,(Math.random()-.5)*.4);Q.setFromEuler(E);
      M4.compose(V.set(x,hAt(x,z)-s*.28,z),Q,S.set(s,s*(.7+Math.random()*.45),s));(q[3]?byL:by)[k].push(M4.clone());}
    const mt=MRK.mat(bio);[[by,0],[byL,1]].forEach(([L,lo])=>L.forEach((list,k)=>{if(!list.length)return;const im=new THREE.InstancedMesh(MRK.geo(RN[k],lo),mt,list.length);list.forEach((m,j)=>im.setMatrixAt(j,m));im.castShadow=im.receiveShadow=true;scene.add(keep(im));}));}
  if(bio==='desert'){const {part,merge,Cy}=K,hx=h=>new THREE.Color(h),G1=hx(0x4f8a4a),G2=hx(0x5f9a52),flank=()=>{for(;;){const x=rr(-130,130),z=Math.random()<.5?-rr(26,95):rr(30,100);if(Math.abs(x)>24||Math.abs(z)>34)return [x,z];}};
    // the battle's saguaro and barrel cacti and dry scrub (vegDesert), sparse
    const sagG=merge([part(Cy(.32,3.4,8),G1,0,1.7,0),part(new THREE.SphereGeometry(.32,8,5),G1,0,3.4,0),part(Cy(.2,.9,7),G2,.55,1.5,0,0,0,1.571),part(Cy(.2,1.3,7),G2,.95,2.05,0),
      part(new THREE.SphereGeometry(.2,7,4),G2,.95,2.7,0),part(Cy(.2,.7,7),G2,-.45,2.1,0,0,0,1.571),part(Cy(.2,1,7),G2,-.75,2.5,0),part(new THREE.SphereGeometry(.2,7,4),G2,-.75,3,0)]);
    const barG=merge([part(new THREE.SphereGeometry(.6,9,6).scale(1,1.15,1),G1,0,.55,0),part(new THREE.SphereGeometry(.14,6,4),hx(0xe0607a),0,1.25,0),part(new THREE.SphereGeometry(.38,8,5),G2,.85,.35,.3),part(new THREE.SphereGeometry(.1,6,4),hx(0xf2c230),.85,.78,.3)]);
    const scrG=merge([part(new THREE.DodecahedronGeometry(.7,0).scale(1,.6,1),hx(0x9a8a52),0,.35,0),part(new THREE.DodecahedronGeometry(.5,0).scale(1,.6,1),hx(0x8a7a48),.6,.25,.3)]);
    keep(sagG);keep(barG);keep(scrG);const pm=keep(new THREE.MeshLambertMaterial({vertexColors:true})),pts=n=>{const L=[];for(let i=0;i<n;i++){const [x,z]=flank();L.push([x,hAt(x,z),z,.8+Math.random()*.6,Math.random()]);}return L;};
    inst(pts(26),sagG,pm,p=>c.setHSL(.3,.1,.8+Math.random()*.2));inst(pts(22),barG,pm,p=>c.setHSL(.3,.1,.8+Math.random()*.2));inst(pts(40),scrG,pm,p=>c.setHSL(.12,.2,.75+Math.random()*.2));
    // pale dune grass in clumps on the dunes (env/wild: Blender marram grass and sea oats)
    const GS=['dgrass1','dgrass2','dgrass3'].map(n=>mwildGeo(n)).filter(Boolean).map(keep);if(GS.length){const gm=keep(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})),L=[];
      for(let i=0;i<70;i++){const [x0,z0]=flank();for(let j=0;j<4+Math.floor(Math.random()*6);j++){const x=x0+rr(-3,3),z=z0+rr(-3,3);L.push([x,hAt(x,z)+.1,z,.9+Math.random()*.6,Math.random()]);}}
      GS.forEach((g,gi)=>inst(L.filter((p,i)=>i%GS.length===gi),g,gm,null));}}}
// the 27.7 sea for the carrier battle: a wave grid that follows the camera over a flat far sea with a hole under the grid
""" + WN + r"""function menuSea(scene,keep){
""" + WAT + r"""
  keep(WTX.a);keep(WTX.b);keep(WTX.c);keep(hTexW);
  const lo=new THREE.Mesh(keep(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2)),keep(mkWater(false)));lo.position.y=.05;scene.add(lo);
  const N=200,E=560,cell=E/N,hi=new THREE.Mesh(keep(new THREE.PlaneGeometry(E,E,N,N).rotateX(-Math.PI/2)),keep(mkWater(true)));hi.position.y=.05;hi.frustumCulled=false;scene.add(hi);
  const deep=new THREE.Mesh(keep(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2)),keep(new THREE.MeshBasicMaterial({color:0x08202c})));deep.position.y=-7;scene.add(deep);   // the depths under the clear water
  WU.uCell.value=cell;const F=new THREE.Vector3();
  return {sky(cube){WU.uSky.value=cube;WU.uSkyOn.value=1;},step(dt,cam){WU.uT.value+=dt;cam.getWorldDirection(F);
    const x=Math.round((cam.position.x+F.x*E*.3)/cell/2)*cell*2,z=Math.round((cam.position.z+F.z*E*.3)/cell/2)*cell*2,h=E/2-cell*.5;
    hi.position.set(x,.05,z);WU.uBox.value.set(x-E/2,z-E/2,x+E/2,z+E/2);WU.uHole.value.set(x-h,z-h,x+h,z+h);}};}
// the desert's dunes (the sim's 26.68 landform): trains of crests across the wind, gentle windward faces and steep lee faces, broken
// into crescents, on broad swells; lower through the battle lines so the armies stay in view
let DUNE=0;
function duneH(x,z){const u=x*.81+z*.59,v=-x*.59+z*.81,uw=u+9*Math.sin(v*.045+1.3)+5*Math.sin(v*.11+u*.02)+3*Math.sin(v*.23-u*.05),p=uw/27-Math.floor(uw/27);
  let s=p<.72?p/.72:(1-p)/.28;s=s*s*(3-2*s);const seg=Math.max(0,Math.min(1,(.5+.3*Math.sin(v*.07+Math.sin(u*.031)*2)+.2*Math.sin(v*.19-u*.04)-.32)*2.6));
  const sw=Math.sin(u*.011+v*.006)*.8+Math.sin(x*.02+7)*Math.cos(z*.02)*.8,mid=.35+.65*Math.min(1,Math.max(0,(Math.abs(x)-16)/26));return (s*2.6*seg+sw)*mid;}
const DUNE_RIPPLE="{vec2 wd=vec2(.81,.59);float al=dot(vGr,wd),ac=dot(vGr,vec2(-wd.y,wd.x));float rip=sin(al*9.5+sin(ac*.35+al*.05)*3.0)*.5+.5;diffuseColor.rgb*=1.0+(rip-.5)*.18*vSplat.x;}";
"""

# ---- menu-backdrop.js ----
M = r(M, "const MGND={grass:['grass_photo',[.407,.406,.242]],soil:['dirt',[.411,.309,.212]],rock:['rock',[.392,.379,.322]],snow:['snow',[.836,.841,.844]],sand:['sand',[.579,.506,.395]]};\n",
         "const MGND={grass:['grass_photo',[.407,.406,.242]],soil:['dirt',[.411,.309,.212]],rock:['rock',[.392,.379,.322]],snow:['snow',[.836,.841,.844]],sand:['sand',[.579,.506,.395]],dunes:['dune',[.638,.52,.37]]};\n" + KIT)
M = r(M, "tex:['sand',[.74,.62,.45],1.3],trees:null", "tex:['dunes',[.638,.52,.37],1.15],trees:null")
M = r(M, "  const far=Math.min(55,Math.max(0,Math.hypot(x*.8,z)-85));return n+far*far*.012;}", "  const far=Math.min(55,Math.max(0,Math.hypot(x*.8,z)-85));return n+far*far*.012+(DUNE?duneH(x,z):0);}")
M = r(M, "  const K=UNITKIT;renderer.toneMappingExposure=TH.exposure;\n", "  const K=UNITKIT;renderer.toneMappingExposure=TH.exposure;DUNE=TH.sand?1:0;   // (27.23) the desert's dunes\n")
M = r(M, "diffuseColor.rgb*=clamp(det,0.0,2.2);');};", "diffuseColor.rgb*=clamp(det,0.0,2.2);'+(TH.sand?DUNE_RIPPLE:''));};")
# scenery: textured trees, scanned rocks, desert plants
M = r(M, "    const tree=(x,z,s,dead)=>{const y=hAt(x,z);", "    const TTL=[],RKL=[];   // (27.23) live trees and rocks go to menuFlora (the battle's own textured trees and scanned rocks)\n    const tree=(x,z,s,dead)=>{if(!dead){TTL.push([x,hAt(x,z),z,s,Math.random()]);return;}const y=hAt(x,z);")
M = r(M, "    else{const d1=new THREE.Color(0x9c7a52),d2=new THREE.Color(0x8a6a48);for(let i=0;i<40;i++){const x=rr(-110,110),z=rr(-80,-28),y=hAt(x,z),s=rr(.8,2.6);p.push(part(new THREE.DodecahedronGeometry(s,0),Math.random()<.5?d1:d2,x,y+s*.15,z,rr(0,3),rr(0,3),0));}}   // the desert: boulders and rock shelves\n"
         "    for(let i=0;i<60;i++){const x=rr(-40,40),z=rr(-34,34),y=hAt(x,z),s=rr(.12,.4);p.push(part(new THREE.DodecahedronGeometry(s,0),Math.random()<.5?st:cn,x,y+s*.3,z,rr(0,3),rr(0,3),0));}",
         "    else for(let i=0;i<40;i++)RKL.push([rr(-110,110),rr(-80,-28),rr(1.2,3.6),0]);   // the desert: boulders\n"
         "    if(TH.snow)for(let i=0;i<34;i++){const side=Math.random()<.5?-1:1;RKL.push([rr(-120,120),side<0?-rr(28,90):rr(50,100),rr(.8,2.2),0]);}   // frosted rocks among the pines\n"
         "    for(let i=0;i<60;i++)RKL.push([rr(-40,40),rr(-34,34),rr(.2,.7),1]);   // rubble across the field\n"
         "    if(!MRK.ok())for(const q of RKL.splice(0)){const y=hAt(q[0],q[1]),s=q[2]*.45;p.push(part(new THREE.DodecahedronGeometry(s,0),Math.random()<.5?st:cn,q[0],y+s*.2,q[1],rr(0,3),rr(0,3),0));}")
M = r(M, "    const g=merge(p);keep(g);const m=new THREE.Mesh(g,keep(new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;scene.add(m);\n",
         "    const g=merge(p);keep(g);const m=new THREE.Mesh(g,keep(new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;scene.add(m);\n"
         "    menuFlora(scene,BIO,TTL,RKL,K,hAt,rr,keep);\n")
M = r(M, "  function step(dt){time+=dt;const now=time;XF.update(dt);", "  function step(dt){time+=dt;MTW.value+=dt;const now=time;XF.update(dt);")
# the carrier battle: the sky pack and the 27.7 sea
M = r(M, "const MSKY={field:['cloudy_day','golden_hour','overcast','clear_day','dusk'],", "const MSKY={carrier:['clear_day','cloudy_day','golden_hour','overcast'],field:['cloudy_day','golden_hour','overcast','clear_day','dusk'],")
M = r(M, "function menuSky(scene,TH,dome){const L=TH===THEMES.field?MSKY.field:", "function menuSky(scene,TH,dome,onl){const L=TH===THEMES.carrier?MSKY.carrier:TH===THEMES.field?MSKY.field:")
M = r(M, "n+'_'+f+'.jpg'),()=>{scene.background=cube;dome.visible=false;});", "n+'_'+f+'.jpg'),()=>{scene.background=cube;dome.visible=false;if(onl)onl(cube);});")
M = r(M, "    g.setAttribute('color',new THREE.BufferAttribute(cc,3));scene.add(new THREE.Mesh(g,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}))));}\n",
         "    g.setAttribute('color',new THREE.BufferAttribute(cc,3));const dome=new THREE.Mesh(g,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})));scene.add(dome);\n"
         "    MSKC=menuSky(scene,TH,dome,c=>{if(SEA)SEA.sky(c);});if(MSKC)keep(MSKC.cube);}   // (27.23) the sky pack (the dome until it loads)\n")
M = r(M, "  // sky: pale sea haze at the horizon to a deep blue overhead\n", "  // sky: pale sea haze at the horizon to a deep blue overhead\n  let SEA=null,MSKC=null;\n")
M = r(M, "  scene.add(new THREE.HemisphereLight(0xd6e4ee,0x34444e,.62));\n  const sun=new THREE.DirectionalLight(0xffdcb4,1.25);",
         "  scene.add(new THREE.HemisphereLight(0xd6e4ee,0x34444e,.62));\n  const sun=new THREE.DirectionalLight(0xffdcb4,1.25);if(MSKC)sun.color.lerp(new THREE.Color(...MSKY_C(MSKC.n)),.4);")
M = r(M, "const MSKYC={", "const MSKY_C=n=>MSKYC[n][1];\nconst MSKYC={")
M = r(M, "  // the sea: a big plane with the battlefield's own wave normal map, drifting\n"
         "  const nrm=keep(detailTex('water_n',[.5,.5,1]));nrm.repeat.set(110,110);\n"
         "  const seaM=keep(new THREE.MeshPhongMaterial({color:0x1a3442,specular:0x9ab4c4,shininess:80,normalMap:nrm,normalScale:new THREE.Vector2(.75,.75)}));\n"
         "  {const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(5000,5000).rotateX(-Math.PI/2)),seaM);m.receiveShadow=true;scene.add(m);}\n",
         "  // (27.23) the sea: the battle's 27.7 water (Gerstner wave grid following the camera, drifting normal maps, the sky reflected)\n"
         "  SEA=menuSea(scene,keep);if(MSKC&&MSKC.cube.image&&MSKC.cube.image.length===6&&MSKC.cube.image.every(i=>i&&i.complete&&i.naturalWidth))SEA.sky(MSKC.cube);\n")
M = r(M, "    nrm.offset.x+=dt*.0035;nrm.offset.y+=dt*.0018;\n", "    SEA.step(dt,camera);\n")
assert 'nrm.' not in M.split('function carrierScene')[1].split('function build(')[0], 'nrm still used in the carrier scene'
open(dst, 'w', encoding='utf-8').write(M)
print('ok', len(M))
