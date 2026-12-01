// ================= MAIN MENU BACKDROP =================
// A battle that plays behind the menus: two armies built from the game's own unit models trade fire across a muddy
// field, with tracers, shell bursts, burning wrecks, helicopters, strafing runs and a slow cinematic camera.
// Visual only: nothing here touches the simulation. It runs only while a menu is open and no battle is loaded,
// pauses when the tab is hidden, and is torn down (GPU freed) before a battle boots.
const MenuBG=(()=>{'use strict';
const C={
  dpr:1.5, fov:34, unitScale:.6, shadowMap:2048, sceneTime:26,   // each scene plays sceneTime s, then the next fades in
  infScale:.7,                                        // soldiers beside vehicles, as in battle
  armies:[0x7cc94f,0xe0705f],                         // green against red
  front:7, depth:16, width:22, spawnBack:20,          // where the lines stand (x), how deep and wide (z)
  roster:['mtank','htank','ltank','mtank','spg','how','tech','qaa','flak','rifle','rifle','rifle','rifle','mg','mg','at','rifle','at','rifle','sniper','rifle','mg'],
  helis:['heli','lheli'], planes:['cas','bomb'],
  respawn:[5,9], planeEvery:[11,19], heliAlt:[9,13],
  camR:40, camH:[7.5,12.5], camSpin:.05, camSwing:.6, camDrift:7, camBob:.07, target:{x:0,y:1,z:-2},
  fog:{color:0x3b3a31,near:70,far:230}, exposure:.95,   // (the field scene's; THEMES below has each scene's look)
  maxParts:1100, maxTracers:140, maxCraters:80, lights:7, fires:14,
  nuke:{every:[55,150], chance:.45, back:[8,22], deep:[-48,-22], fall:2.6, size:42, kill:14},   // (v25.92) now and then a ballistic missile behind a line
};
// per-type behaviour (visual only): speed, range, reload, hit points, and what a shot looks like
const KIND={
  tank:{spd:2.4,rng:46,rl:[2.8,4.6],hp:150,shot:'shell',dmg:[35,55]},
  spg:{spd:2,rng:90,rl:[5,7],hp:110,shot:'arty',dmg:[40,70]},
  tech:{spd:4.2,rng:30,rl:[.12,.2],hp:70,shot:'mg',dmg:[1.5,3],burst:[8,16]},
  inf:{spd:1.5,rng:28,rl:[.18,.34],hp:24,shot:'rifle',dmg:[2,5],burst:[3,7]},
  at:{spd:1.4,rng:34,rl:[4,6],hp:24,shot:'rocket',dmg:[35,55]},
  heli:{spd:6,rng:50,rl:[1.6,2.8],hp:120,shot:'rocket',dmg:[25,45]},
  aa:{spd:2.6,rng:85,rl:[.1,.2],hp:80,shot:'flak',dmg:[4,8],burst:[6,12]},   // light and medium AA: flak at helicopters and the Zeppelin
};
// the game's own movement: speeds scaled as in battle (BALANCE.speedScale) and turrets that traverse at the game's rates
{const k=(typeof BALANCE!=='undefined'&&BALANCE.speedScale)||1;for(const q in KIND)KIND[q].spd*=k;}
const turnRate=t=>(typeof UTYPES!=='undefined'&&UTYPES[t]&&UTYPES[t].turret)||2.5;
const kindOf=t=>t==='spg'||t==='how'?'spg':/tank/.test(t)?'tank':t==='tech'?'tech':t==='at'?'at':t==='heli'||t==='lheli'?'heli':t==='qaa'||t==='flak'||t==='sam'?'aa':'inf';
const rr=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
// the scenes' looks: the muddy field (green against red), the same war in the ice biome (blue against orange, in falling snow)
// and the carrier battle at sea. ground: [open ground, churned middle, scorched]; tex: the ground detail map, its mean, strength
// ground detail maps (and the sea's wave normals): a flat swatch of the map's mean colour until its image has loaded, so a
// scene never flashes a black ground, and each image is fetched once and shared by every scene that uses it
const IMG={};
function detailTex(n,mean){const c=document.createElement('canvas');c.width=c.height=2;const g=c.getContext('2d');g.fillStyle=`rgb(${mean.map(v=>Math.round(v*255)).join(',')})`;g.fillRect(0,0,2,2);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;const use=im=>{t.image=im;t.needsUpdate=true;};
  let im=IMG[n];if(!im){im=IMG[n]=new Image();im.src=MGND[n]?'env/terrain/'+MGND[n][0]+'_c.jpg':'tex/'+n+'.jpg';}
  if(im.complete&&im.naturalWidth)use(im);else im.addEventListener('load',()=>use(im),{once:true});return t;}
const THEMES={
  field:{exposure:.95,fog:{color:0x3b3a31,near:70,far:230},sky:[0x6a5a44,0x10130d],hemi:[0xc9d4dc,0x2e271e,.46],sun:[0xffc996,1.35],
    ground:[0x5f6a34,0x76664a,0x3a3226],tex:['grass',[.356,.418,.254],1.2],trees:[0x3b2e22,0x2f3f22,0x3a4a26],snow:false,armies:[0x7cc94f,0xe8705f],flags:['dawgs','legion'],zep:true,dust:0x7a6a50,dirt:0x6a5a44},
  ice:{exposure:.86,fog:{color:0x8d9aa5,near:55,far:215},sky:[0xc2ccd4,0x26313c],hemi:[0xe4edf5,0x58636c,.66],sun:[0xeef3ff,1.12],
    ground:[0xe4eaee,0x8e8a80,0x4c4741],tex:['snow',[.87,.922,.988],1.45],trees:[0x3d3128,0x22402e,0x2a4a35],snow:true,armies:[0x7cc94f,0x5a6ed0],flags:['dawgs','storm'],zep:true,dust:0xd6dce0,dirt:0xc4ccd2},
  desert:{exposure:.98,fog:{color:0xa2805a,near:55,far:220},sky:[0xd8a066,0x2a1c14],hemi:[0xffe2b8,0x5a4430,.55],sun:[0xffb878,1.45],
    ground:[0xc4a06a,0xa8875a,0x5e4632],tex:['dunes',[.638,.52,.37],1.15],trees:null,snow:false,sand:true,armies:[0x7cc94f,0xd9a640],flags:['dawgs','ash'],zep:true,dust:0xcfb088,dirt:0xb08a5c},
  city:{exposure:.95,fog:{color:0x241f26,near:60,far:240},sky:[0x4a2a26,0x05060b],hemi:[0x8a94b8,0x2a1c14,.36],sun:[0xa8b8ff,.62],
    ground:[0x4c4c46,0x3e3a34,0x24211d],tex:['soil',[.512,.437,.346],1.1],trees:[0x2a221c,0x262c1e,0x2a301e],dead:true,snow:false,city:true,armies:[0x7cc94f,0xb27be6],flags:['dawgs','covenant'],zep:true,dust:0x6a6258,dirt:0x4a4238},
  carrier:{exposure:.92,fog:{color:0x8b9ba6,near:170,far:1350},sky:[0xb6c4cc,0x22303c],armies:[0x7cc94f,0x5a6ed0],shipL:330,raidX:[380,950],camOff:34,
    planeSpan:5.6,planeGap:7.4,planeV:58,burstEvery:[3.2,4.6],boatLen:11},
};

// (v25.69) menu backdrop on the game's NEW kit: the baked tanks and SAM site (VTEX), the sky pack (env/sky cube maps) and the
// CC0 ground maps (env/terrain). The game's own vkMesh lives inside the battle code, so the menu decodes the same baked parts here.
const MVK={G:{},M:{},T:{}};
function mvkTex(n){if(MVK.T[n])return MVK.T[n];const t=new THREE.Texture();t.anisotropy=8;const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/veh/'+n;return MVK.T[n]=t;}
function mvkGeo(t,part){const k=t+part;if(MVK.G[k])return MVK.G[k];const d=window.VTEX[t].parts[part],b=atob(d.p),uv=atob(d.uv),nm=atob(d.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
  const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
  for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return MVK.G[k]=g;}
// the game's vehicle material (army-colour mask, glow, soot when burnt, faint army-colour rim) with the menu's army colours
function mvkMat(t,col,burn){const key=t+'|'+col+'|'+(burn||0);if(MVK.M[key])return MVK.M[key];const x=window.VTEX[t].tex+'_v',B=burn||0;
  const m=new THREE.MeshPhongMaterial({map:mvkTex(x+'_c.jpg'),normalMap:mvkTex(x+'_n.jpg'),shininess:18,specular:new THREE.Color(0x1e1e1c)});m.color.setScalar(1.35);
  const mk=mvkTex(x+'_m.png'),tc=new THREE.Color(col);
  m.onBeforeCompile=sh=>{sh.uniforms.tMask={value:mk};sh.uniforms.uTeam={value:tc};
    sh.fragmentShader='uniform sampler2D tMask;\nuniform vec3 uTeam;\n'+sh.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n  vec3 mkk=texture2D(tMask,vUv).rgb;float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTeam*(.35+lum*1.6),mkk.r);'
        +(B?'\n  {float sn=fract(sin(dot(floor(vUv*96.),vec2(12.9898,78.233)))*43758.5453);float soot=clamp('+B.toFixed(2)+'*1.25-.25+sn*.35,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.03,.026)+diffuseColor.rgb*.18,soot);}':''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n  totalEmissiveRadiance+=mkk.g*vec3(1.,.95,.8)*'+(B?'0.':'1.1')+';'+(B?'':'\n  {float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);totalEmissiveRadiance+=uTeam*rim*.3;}'));};
  m.customProgramCacheKey=()=>'mveh'+(B?'b':'');return MVK.M[key]=m;}
const mvkKey=t=>t==='sam'?'aa3':t;
const mvkHas=t=>!!(window.VTEX&&window.VTEX[mvkKey(t)]&&window.VTEX[mvkKey(t)].parts&&window.VTEX[mvkKey(t)].parts.hull);
function mvkMesh(type,col){const t=mvkKey(type),T=window.VTEX[t],R=T.rig||{},m=new THREE.Group(),ud=m.userData;
  const guns=R.guns||['gunL','gunR'],onTur=new Set(['turret','sam','samMast',...guns,...(R.chutes||[]).map(c=>c[0])]);
  const tur=new THREE.Group(),pv=R.pivot||[0,0,0];tur.position.set(pv[0],0,pv[2]);m.add(tur);const tb=new THREE.Group();tb.position.set(-pv[0],0,-pv[2]);tur.add(tb);
  let rad=null;if(R.radar&&T.parts.radar){rad=new THREE.Group();rad.position.set(...R.radar);m.add(rad);}
  for(const p in T.parts){if(p==='hullL'||p==='turretL')continue;   // (25.74.1) only the far-zoom LOD parts are skipped (the old /L$/ test also dropped podFL/podRL, gunL and chuteL)
   const o=new THREE.Mesh(mvkGeo(t,p),mvkMat(t,col));o.castShadow=true;o.receiveShadow=true;
    if(p==='radar'&&rad){o.position.set(-R.radar[0],-R.radar[1],-R.radar[2]);rad.add(o);}else (onTur.has(p)?tb:m).add(o);}
  ud.muz=(R.muz||[]).map(v=>{const o=new THREE.Object3D();o.position.set(...v);tb.add(o);return o;});
  ud.tur=tur;ud.yaw0=0;ud.vk=t;ud.radar=rad;if(t.startsWith('aa'))ud.scK=1.15;return m;}
// sky pack per scene: a cube-map sky, with fog and sun pulled toward the sky's own colours (the old dome stays until it loads)
const MSKY={carrier:['clear_day','cloudy_day','golden_hour','overcast'],field:['cloudy_day','golden_hour','overcast','clear_day','dusk'],ice:['snow'],desert:['desert_haze'],city:['night']};
const MSKY_C=n=>MSKYC[n][1];
const MSKYC={"clear_day":[[.757,.795,.831],[1,.97,.935]],"cloudy_day":[[.568,.59,.66],[.992,1,.908]],"overcast":[[.362,.386,.43],[1,.884,.75]],"desert_haze":[[.955,.9,.796],[1,.867,.536]],
  "golden_hour":[[.5,.459,.457],[1,.567,.224]],"dusk":[[.4,.315,.399],[1,.457,.358]],"snow":[[.458,.456,.44],[1,.74,.438]],"night":[[.289,.348,.414],[.797,.862,1]]};
function menuSky(scene,TH,dome,onl){const L=TH===THEMES.carrier?MSKY.carrier:TH===THEMES.field?MSKY.field:TH===THEMES.ice?MSKY.ice:TH===THEMES.desert?MSKY.desert:TH===THEMES.city?MSKY.city:null;if(!L)return null;
  const n=L[Math.floor(Math.random()*L.length)],cube=new THREE.CubeTextureLoader().setPath('env/sky/').load(['px','nx','py','ny','pz','nz'].map(f=>n+'_'+f+'.jpg'),()=>{scene.background=cube;dome.visible=false;if(onl)onl(cube);});
  scene.fog.color.lerp(new THREE.Color(...MSKYC[n][0]),.55);if(n==='night'||n==='dusk')scene.fog.color.multiplyScalar(.7);return {n,cube,sun:MSKYC[n][1]};}
// the new CC0 ground maps (graded, env/terrain) for the menu's detail names, with their own mean colours
const MGND={grass:['grass_photo',[.407,.406,.242]],soil:['dirt',[.411,.309,.212]],rock:['rock',[.392,.379,.322]],snow:['snow',[.836,.841,.844]],sand:['sand',[.579,.506,.395]],dunes:['dune',[.638,.52,.37]]};

// ---- (27.23, Andrew: "update all assets with what we currently have") the menu on the battle's CURRENT kit ----
// The pieces below are copied from battle.js by tools/claude_pipeline/patches/menukit_patch.py: the textured trees (TT, v26.0), the
// scanned rocks (env/rocks), the 27.7 water and the 26.68 dunes. The trees' wind runs on the menu's own clock (MTW).
const MTW={value:0};let MTT=null;
function mtt(){if(!MTT){MTT=(()=>{
  const TL=new THREE.TextureLoader(),tex=(f,rep)=>{const t=TL.load('env/trees/'+f);t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  const LEAF=tex('leaves.webp'),BARK={oak:tex('bark_oak.jpg',1),pine:tex('bark_pine.jpg',1),olive:tex('bark_olive.jpg',1)};
  // leaf atlas cells (col,row): broad 0,1 | olive 2,3 | light 4,5 | conifer 6,7 ; row 0 = top of the image
  const CELL={broad:[0,1],olive:[2,3],light:[4,5],conifer:[6,7]};
  const cellUV=i=>{const cx=i%4,cy=Math.floor(i/4);return [cx/4+.004,1-(cy+1)/2+.008,.25-.008,.5-.016];};
  const sway=`
      vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
      ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
      #endif
      float hk=max(0.,position.y-.7),ph=dot(ip.xz,vec2(.13,.17));
      float sw=(sin(uTW*1.25+ph)*.65+sin(uTW*2.7+ph*1.7)*.25+sin(uTW*5.3+ph*3.1+position.y)*.1)*hk*hk*.006*uWK;
      transformed.x+=sw;transformed.z+=sw*.55;`;
  const MATS={};
  function mats(bark,wk){const k=bark+wk;if(MATS[k])return MATS[k];
    const mk=(map,leaf)=>{const m=new THREE.MeshLambertMaterial({map,vertexColors:true,alphaTest:leaf?.42:0,side:leaf?THREE.DoubleSide:THREE.FrontSide});m.color.setScalar(leaf?1.55:1.25);   // the scans are rendered dark: lifted to sit with the sunlit grass
      m.onBeforeCompile=sh=>{sh.uniforms.uTW=MTW;sh.uniforms.uWK={value:wk};
        sh.vertexShader='uniform float uTW,uWK;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>'+sway);
        if(leaf)sh.fragmentShader=sh.fragmentShader.replace(/gl_FrontFacing/g,'true').replace('#include <color_fragment>','#include <color_fragment>\n{float sn=clamp((vColor.r-1.)*3.5,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.18,1.22,1.28),sn*.88);}');};   // (26.21) snow lying on the upper boughs   // both card faces lit by the crown normal
      m.customProgramCacheKey=()=>'ttree'+(leaf?'L':'B')+wk;return m;};
    return MATS[k]=[mk(BARK[bark],0),mk(LEAF,1)];}
  let DEPTH=null;
  function depth(){if(DEPTH)return DEPTH;const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:LEAF});
    d.onBeforeCompile=sh=>{sh.vertexShader='attribute float lf;\nvarying float vLf;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLf=lf;');
      sh.fragmentShader='varying float vLf;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','if(vLf>.5&&diffuseColor.a<.42)discard;');};
    d.customProgramCacheKey=()=>'ttreeD';return DEPTH=d;}
  // ---- geometry ----
  function build(spec,seed){
    let s=seed>>>0||1;const R=()=>((s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff);
    const P=[],N=[],U=[],C=[],F=[],bark=[],leaf=[];
    const push=(arr,p,n,u,c,lf)=>{arr.push({p,n,u,c,lf});};
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    // trunk + limbs: tapered 7-sided tubes, bark UVs wrap twice round and 1 repeat per 1.3 m
    const tube=(a,b,r0,r1,dark)=>{const ax=b.clone().sub(a),L=ax.length(),d=ax.clone().normalize(),t1=Math.abs(d.y)<.9?V(0,1,0):V(1,0,0),e1=t1.clone().cross(d).normalize(),e2=d.clone().cross(e1);
      const S=7;for(let i=0;i<S;i++)for(const [j,k] of [[i,i+1]]){const q=(m,t)=>{const an=m/S*Math.PI*2,r=t?r1:r0,o=e1.clone().multiplyScalar(Math.cos(an)).add(e2.clone().multiplyScalar(Math.sin(an)));
          return {p:(t?b:a).clone().add(o.clone().multiplyScalar(r)),n:o,u:[m/S*2,(t?L:0)/1.3]};};
        const A=q(j,0),B=q(k,0),Cc=q(k,1),D=q(j,1);for(const v of [A,B,Cc,A,Cc,D])push(bark,v.p,v.n,v.u,dark,0);}};
    // a card: centre c, facing normal f (rolled by rot), size w x h, atlas cell, crown centre for the normals
    const card=(c,f,rot,w,h,cell,cc,shade)=>{const t1=Math.abs(f.y)<.95?V(0,1,0):V(1,0,0),ex=t1.clone().cross(f).normalize(),ey=f.clone().cross(ex).normalize();
      const cr=Math.cos(rot),sr=Math.sin(rot),X=ex.clone().multiplyScalar(cr).add(ey.clone().multiplyScalar(sr)),Y=ey.clone().multiplyScalar(cr).sub(ex.clone().multiplyScalar(sr));
      const [u0,v0,uw,vh]=cellUV(cell),flip=R()<.5;
      const vert=(a,b)=>{const p=c.clone().add(X.clone().multiplyScalar(a*w/2)).add(Y.clone().multiplyScalar(b*h/2));
        const n=p.clone().sub(cc);n.y=n.y*.8;n.normalize().multiplyScalar(.75).add(V(0,.5,0)).normalize();
        const out=Math.min(1,p.clone().sub(cc).length()/(spec.cr||spec.rb*1.6||2)),   // (v26.10) cone trees have no cr: it went NaN and they drew black
          ao=(.66+.34*out)*(.84+.16*Math.max(0,n.y))*shade;
        return {p,n,u:[u0+((flip?-a:a)*.5+.5)*uw,v0+(b*.5+.5)*vh],c:ao};};
      const A=vert(-1,-1),B=vert(1,-1),Cc=vert(1,1),D=vert(-1,1);for(const v of [A,B,Cc,A,Cc,D])push(leaf,v.p,v.n,v.u,v.c,1);};
    const base=V(0,0,0),lean=V((R()-.5)*spec.lean,0,(R()-.5)*spec.lean);
    const top=V(0,spec.th,0).add(lean);tube(base.clone().add(V(0,-.3,0)),top,spec.tr,spec.tr*.62,.85);
    const cc=(spec.cc||V(0,0,0)).clone().add(lean),cells=CELL[spec.leaf];
    for(let i=0;i<spec.limbs;i++){const a=i/spec.limbs*6.283+R(),e=V(Math.cos(a)*spec.rx*.55,(R()*.5)*spec.ry,Math.sin(a)*spec.rz*.55).add(cc);tube(top,e,spec.tr*.55,spec.tr*.2,.8);}
    if(spec.cone){   // conifer: tiers of drooping branch cards round a cone, from y0 to the tip
      for(let i=0;i<spec.n;i++){const t=Math.pow(R(),.8),y=spec.y0+(spec.y1-spec.y0)*t,rr=spec.rb*(1-t)+.15,a=R()*6.283,c=V(Math.cos(a)*rr*.62,y,Math.sin(a)*rr*.62).add(V(lean.x*y/spec.th,0,lean.z*y/spec.th));
        const f=V(Math.cos(a),.55+R()*.4,Math.sin(a)).normalize(),sz=spec.cs*(1.25-t*.7);
        card(c,f,(R()-.5)*.6,sz*1.25,sz,cells[(R()*2)|0],V(lean.x*y/spec.th,y,lean.z*y/spec.th),.92+R()*.12);}
      // a few top-down cards so the crown reads from the RTS camera
      for(let i=0;i<spec.n*.25;i++){const t=R(),y=spec.y0+(spec.y1-spec.y0)*t,rr=(spec.rb*(1-t)+.1)*R()*.6,a=R()*6.283;
        card(V(Math.cos(a)*rr,y+.15,Math.sin(a)*rr),V((R()-.5)*.3,1,(R()-.5)*.3).normalize(),R()*6.28,spec.cs*(1.1-t*.6),spec.cs*(1.1-t*.6),cells[(R()*2)|0],V(0,y-.4,0),1);}
    }else for(let i=0;i<spec.n;i++){   // broadleaf: cards on an ellipsoid shell (biased outward), facing out with a random roll
      const u=R()*2-1,a=R()*6.283,rh=Math.sqrt(1-u*u),k=Math.pow(R(),.35),d=V(rh*Math.cos(a),u,rh*Math.sin(a));
      const c=V(d.x*spec.rx*k,d.y*spec.ry*k,d.z*spec.rz*k).add(cc),f=d.clone().add(V((R()-.5)*.7,.35,(R()-.5)*.7)).normalize(),sz=spec.cs*(.8+R()*.45);
      card(c,f,R()*6.283,sz,sz,cells[(R()*2)|0],cc,1);}
    const all=bark.concat(leaf),n=all.length,g=new THREE.BufferGeometry(),pa=new Float32Array(n*3),na=new Float32Array(n*3),ua=new Float32Array(n*2),ca=new Float32Array(n*3),la=new Float32Array(n);
    all.forEach((v,i)=>{pa.set([v.p.x,v.p.y,v.p.z],i*3);na.set([v.n.x,v.n.y,v.n.z],i*3);ua.set(v.u,i*2);
      let c=[v.c,v.c,v.c];if(spec.snow&&v.lf){const up=Math.max(0,v.n.y-.2)/.8;if(up>.05){const k=1.02+up*.3;c=[k,k,k];}}   // (26.21) >1 marks snow: the leaf shader turns it white
      ca.set(c,i*3);la[i]=v.lf;});
    g.setAttribute('position',new THREE.BufferAttribute(pa,3));g.setAttribute('normal',new THREE.BufferAttribute(na,3));g.setAttribute('uv',new THREE.BufferAttribute(ua,2));
    g.setAttribute('color',new THREE.BufferAttribute(ca,3));g.setAttribute('lf',new THREE.BufferAttribute(la,1));
    g.addGroup(0,bark.length,0);g.addGroup(bark.length,leaf.length,1);g.computeBoundingSphere();return g;}
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const SPEC={
    oak:   {leaf:'broad',bark:'oak',th:1.9,tr:.22,lean:.3,limbs:4,cc:V(0,2.9,0),rx:1.9,ry:1.35,rz:1.9,cr:1.9,n:46,cs:1.5},
    olive: {leaf:'olive',bark:'olive',th:1.25,tr:.21,lean:.5,limbs:4,cc:V(0,2.05,0),rx:1.45,ry:.85,rz:1.45,cr:1.45,n:34,cs:1.15},
    umbrella:{leaf:'conifer',bark:'pine',th:4.5,tr:.17,lean:.6,limbs:5,cc:V(0,4.95,0),rx:2.25,ry:.55,rz:2.25,cr:2.25,n:40,cs:1.45},
    cypress:{leaf:'conifer',bark:'pine',th:1.0,tr:.14,lean:.1,limbs:0,cone:1,y0:.6,y1:5.8,rb:.95,n:46,cs:1.0},
    larch: {leaf:'conifer',bark:'pine',th:6.6,tr:.2,lean:.2,limbs:0,cone:1,y0:1.3,y1:7.4,rb:2.0,n:56,cs:1.35},
    light: {leaf:'light',bark:'oak',th:2.6,tr:.16,lean:.4,limbs:3,cc:V(0,3.6,0),rx:1.5,ry:1.6,rz:1.5,cr:1.6,n:40,cs:1.3},
    bush:  {leaf:'broad',bark:'oak',th:.25,tr:.08,lean:.1,limbs:0,cc:V(0,.55,0),rx:.85,ry:.5,rz:.85,cr:.85,n:12,cs:.8},
    snowpine:{leaf:'conifer',bark:'pine',th:4.4,tr:.18,lean:.15,limbs:0,cone:1,y0:.9,y1:4.9,rb:1.45,n:44,cs:1.05,snow:1}};
  const GEO={};
  return {geo:(k,seed)=>GEO[k+(seed||1)]||(GEO[k+(seed||1)]=build(SPEC[k],seed||1)),mats:(k,wk)=>mats(SPEC[k].bark,wk),depth,SPEC};
})();}return MTT;}
// scanned CC0 rocks (env/rocks), each biome's tint; the ice's are snow-capped (26.51)
const MRK={G:{},M:{},ok:()=>!!(window.ENVROCKS&&window.ENVROCKS.boulder_01),names:()=>Object.keys(window.ENVROCKS),
  geo(nm,lo){const k=nm+(lo?'L':'');if(this.G[k])return this.G[k];const d=lo?window.ENVROCKS[nm].lo:window.ENVROCKS[nm],b=atob(d.p),uv=atob(d.uv),nmv=atob(d.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
    const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
    for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nmv.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return this.G[k]=g;},
  mat(bio){if(this.M[bio])return this.M[bio];if(!this.T){this.T=new THREE.TextureLoader().load('env/rocks/rocks_c.jpg');this.T.anisotropy=8;}
    const m=new THREE.MeshLambertMaterial({map:this.T});if(bio==='desert')m.color.setRGB(1.5,1.32,1.12);else if(bio==='arctic')m.color.setRGB(1.5,1.52,1.58);else m.color.setRGB(1.45,1.45,1.42);
    const ds=bio==='desert'?.15:.65,grey=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n  {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l),'+ds.toFixed(2)+');}');};
    m.onBeforeCompile=bio!=='arctic'?grey:sh=>{grey(sh);sh.vertexShader='varying vec3 vSnN;varying vec3 vSnP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vSnN=normal;vSnP=position;');
        sh.fragmentShader='varying vec3 vSnN;varying vec3 vSnP;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n  {float nz=fract(sin(dot(floor(vSnP*9.),vec3(12.9,78.2,37.7)))*43758.5);float sn=smoothstep(.35,.7,vSnN.y+(nz-.5)*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98)*(.92+nz*.08),sn);}');};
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
const WATER_NOISE=`float wHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wHash(i),wHash(i+vec2(1.0,0.0)),f.x),mix(wHash(i+vec2(0.0,1.0)),wHash(i+vec2(1.0,1.0)),f.x),f.y);}
float wFbm(vec2 p){return .55*wNoise(p)+.3*wNoise(p*2.13+7.1)+.15*wNoise(p*4.37-3.3);}
`;
function menuSea(scene,keep){
  const WAVES=(()=>{let s9=7717;const R=()=>((s9=(s9*1103515245+12345)&0x7fffffff)/0x7fffffff),th=R()*6.2832,LS=[54,38,27,19.5,14,10,7.2,5.1],n=LS.length,out=[];
    for(let i=0;i<n;i++){const an=th+(R()-.5)*(1+i*.3),L=LS[i],A=.3*Math.pow(L/54,.8)*(.7+R()*.6),k=6.2832/L,Q=.5+R()*.25;
      out.push({dx:Math.cos(an),dz:Math.sin(an),L,A,k,c:Math.sqrt(9.8/k)*.62,q:Math.min(1.1,Q/(k*A*n*.55)),g:i%2});}
    return out;})();
  const f4=v=>(+v).toFixed(5);
  const WAVE_GLSL=`void waveSum(vec2 p,float t,float amp,float cell,out vec3 D,out vec3 N,out float H){
  float g0=.3+1.3*wNoise(p*.0058+vec2(t*.010,-t*.006)),g1=.3+1.3*wNoise(p*.0083+vec2(-t*.008,t*.011)+17.);
  D=vec3(0.);vec3 T=vec3(1.,0.,0.),Bt=vec3(0.,0.,1.);H=0.;
  `+WAVES.map(w=>`{vec2 d=vec2(${f4(w.dx)},${f4(w.dz)});float f=${f4(w.k)}*(dot(d,p)-${f4(w.c)}*t);float a=${f4(w.A)}*amp*${w.g?'g1':'g0'}*smoothstep(2.4*cell,4.*cell,${f4(w.L)});float q=${f4(w.q)},k=${f4(w.k)},co=cos(f),si=sin(f);
    D+=vec3(d.x*q*a*co,a*si,d.y*q*a*co);T+=vec3(-d.x*d.x*q*k*a*si,d.x*k*a*co,-d.x*d.y*q*k*a*si);Bt+=vec3(-d.x*d.y*q*k*a*si,d.y*k*a*co,-d.y*d.y*q*k*a*si);H+=a*si;}`).join('\n  ')+`
  N=normalize(cross(Bt,T));}
`;
  const WTX=(()=>{const L=new THREE.TextureLoader(),f=u=>{const t=L.load(u);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
    return {a:f('env/water/water_swell_n.jpg'),b:f('tex/water_n.jpg'),c:f('env/water/water_ripple_n.jpg')};})();
  const hTexW=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);hTexW.needsUpdate=true;   // (menu) open sea: 12 m deep everywhere
  const WU={uT:{value:0},hTex:{value:hTexW},hMap:{value:new THREE.Vector4(0,0,1e6,0)},hSize:{value:new THREE.Vector2(1,1)},nA:{value:WTX.a},nB:{value:WTX.b},nC:{value:WTX.c},
    uHole:{value:new THREE.Vector4(0,0,0,0)},uBox:{value:new THREE.Vector4(-1,-1,1,1)},uCell:{value:2},uSky:{value:null},uSkyOn:{value:0},uSkyC:{value:new THREE.Color(0x9fb8c8)},
    uFogT:{value:null},uFogOn:{value:0},uFogM:{value:new THREE.Vector4(0,0,1,1)},uShal:{value:new THREE.Color(0x2b7a80)},uDeep:{value:new THREE.Color(0x0f3448)},uNS:{value:1},uAmpK:{value:.8}};
  const WDEPTH=`vec2 huv=((vWxz-hMap.xy)/hMap.z+.5)/hSize;float wd=8.0,wc=0.0;
    if(huv.x>0.0&&huv.x<1.0&&huv.y>0.0&&huv.y<1.0){vec4 hs=texture2D(hTex,huv);wd=.05-(hs.r*16.0-12.0);wc=hs.g;}`;
  const mkWater=hi=>{const m=new THREE.MeshPhongMaterial({color:0xffffff,transparent:true,opacity:.84,shininess:220,specular:0xd6ecf2});m.userData.uT=WU.uT;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,WU);
      let vs='uniform float uT,uAmpK;uniform sampler2D hTex;uniform vec4 hMap;uniform vec2 hSize;uniform vec4 uBox;uniform float uCell;varying vec2 vWxz;varying float vWaveH,vWy;\n'+WATER_NOISE+(hi?WAVE_GLSL:'')+sh.vertexShader;
      if(hi)vs=vs.replace('#include <beginnormal_vertex>',`vec3 gD;float gH;vec3 objectNormal;{vec2 wp=(modelMatrix*vec4(position,1.0)).xz;vWxz=wp;
  vec2 huv=((wp-hMap.xy)/hMap.z+.5)/hSize;float depth=8.0;if(huv.x>0.0&&huv.x<1.0&&huv.y>0.0&&huv.y<1.0)depth=.05-(texture2D(hTex,huv).r*16.0-12.0);
  float edge=min(min(wp.x-uBox.x,uBox.z-wp.x),min(wp.y-uBox.y,uBox.w-wp.y));
  float amp=uAmpK*smoothstep(.25,4.5,depth)*clamp(edge/((uBox.z-uBox.x)*.14),0.0,1.0);
  waveSum(wp,uT,amp,uCell,gD,objectNormal,gH);vWaveH=gH;
  gD.y=max(gD.y,.1-depth);vWy=.05+gD.y;}   // a trough never dips under the sea floor (the shallows used to show through as pale plates)`).replace('#include <begin_vertex>','#include <begin_vertex>\n  transformed+=gD;');
      else vs=vs.replace('#include <begin_vertex>','#include <begin_vertex>\n  vWxz=(modelMatrix*vec4(transformed,1.0)).xz;vWaveH=0.0;vWy=.05;');
      sh.vertexShader=vs;
      sh.fragmentShader=(hi?'':'#define WLO\n')+`varying vec2 vWxz;varying float vWaveH,vWy;uniform float uT,uSkyOn,uNS,uFogOn;uniform sampler2D hTex,nA,nB,nC,uFogT;uniform vec4 hMap,uHole,uFogM;uniform vec2 hSize;uniform samplerCube uSky;uniform vec3 uSkyC,uShal,uDeep;
`+WATER_NOISE+sh.fragmentShader
        .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  #ifdef WLO
  if(vWxz.x>uHole.x&&vWxz.x<uHole.z&&vWxz.y>uHole.y&&vWxz.y<uHole.w)discard;
  #endif
  `+WDEPTH)
        .replace('#include <color_fragment>','#include <color_fragment>\n  diffuseColor.rgb=mix(uShal,uDeep,smoothstep(.3,4.8,wd))*.82;')
        .replace('#include <normal_fragment_maps>',`{vec2 p=vWxz;float t=uT;float dist=length(vViewPosition);
    vec3 na=texture2D(nA,p/61.0+vec2(t*.011,t*.005)).xyz*2.0-1.0,nb=texture2D(nB,p/16.5+vec2(-t*.019,t*.014)).xyz*2.0-1.0,nc=texture2D(nC,p/6.3+vec2(t*.031,-t*.026)).xyz*2.0-1.0;
    float near=1.0/(1.0+dist/220.0),calm=smoothstep(.05,1.2,wd);
    vec2 s=(na.xy*.32+nb.xy*.42*(.5+.5*near)+nc.xy*.26*near)*min(uNS,1.0)*calm;
    vec3 gn=normalize(normal*mat3(viewMatrix));vec3 wn=normalize(gn+vec3(s.x,0.0,s.y));
    normal=normalize((viewMatrix*vec4(wn,0.0)).xyz);}`)
        .replace('#include <tonemapping_fragment>',`{vec2 p=vWxz;float t=uT,d=wd;
    // sky at a glancing angle
    vec3 I=normalize(-vViewPosition),Rv=reflect(I,normal);vec3 Rw=normalize((vec4(Rv,0.0)*viewMatrix).xyz);Rw.y=abs(Rw.y);
    vec3 sky=uSkyOn>.5?textureCube(uSky,vec3(-Rw.x,Rw.y,Rw.z)).rgb:uSkyC;
    float fr=.03+.97*pow(1.0-clamp(dot(normal,-I),0.0,1.0),5.0);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,sky*.8,clamp(fr,0.0,1.0)*.5);
    float clear=mix(.5,1.0,smoothstep(.0,2.2,d));   // (27.7) shallows stay tinted: no hard-edged pale shelves showing through
    float n=.5+.5*sin(p.x*.9+p.y*.7+t*.7)*sin(p.x*.31-p.y*1.1-t*.5);
    float lap=.5+.5*sin(t*1.2+p.x*.045+p.y*.03);
    float foam=(1.0-smoothstep(.04,.42+n*.25+lap*.28,d))*smoothstep(-.02,.06,d)*(1.0-wc*.6);   // surf at the waterline
    // breakers rolling in to the beaches (26.50)
    float ph=d*2.1+t*.32+wNoise(p*.035)*1.6+n*.35,wv=fract(ph);
    float set=smoothstep(.25,.65,wNoise(p*.06+vec2(t*.03,-t*.02)));
    float brk=(smoothstep(.0,.05,wv)*(1.0-smoothstep(.05,.5,wv)))*smoothstep(1.6,.35,d)*smoothstep(.02,.12,d)*set*(1.0-wc);
    brk*=(.55+.45*wNoise(p*.7+vec2(t*.4,0.)))*1.35;
    float surge=.5+.5*sin(t*1.0+wNoise(p*.03)*5.0);
    float run=(1.0-smoothstep(.02,.1+surge*.16,d))*smoothstep(-.02,.03,d)*(.4+.6*surge);
    foam=max(foam,max(brk,run*.8));
    // (27.7) white water against the cliffs: a churning band that surges out and falls back with each set of waves
    if(wc>.04){float nn=wFbm(p*.42+vec2(t*.34,-t*.27)),pul=.5+.5*sin(t*1.15+dot(p,vec2(.06,.045))+wNoise(p*.025)*6.0);
      float band=1.0-smoothstep(.0,1.6+3.0*pul*(.5+nn),d);float cf=wc*band*smoothstep(.32,.62,nn+.3*pul)*smoothstep(-.03,.05,d);
      foam=max(foam,cf*1.1);float lace=smoothstep(.6,.78,wFbm(p*2.3+vec2(-t*.5,t*.4)))*smoothstep(.45,.7,wNoise(p*.35+vec2(t*.2,0.)))*wc*(1.0-smoothstep(1.0,5.5,d));foam=max(foam,lace*.4);}
    // whitecaps where the wind is up, crests catching foam, rare glints
    float field=wFbm(p*.012+vec2(t*.01,-t*.007));
    float cap=smoothstep(.72,.9,wFbm(p*.09+vec2(t*.05,t*.03)))*smoothstep(.5,.75,field)*smoothstep(2.0,6.0,d);
    float crest=smoothstep(.35,.75,vWaveH)*smoothstep(.4,.8,wFbm(p*.11+vec2(t*.06,-t*.04)));
    foam=max(foam,max(cap*.3,crest*.35));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.93,.96,.97),min(1.0,foam)*.78);
    gl_FragColor.rgb+=vec3(.02,.06,.06)*smoothstep(.1,.6,vWaveH);                     // light through the crests
    float g=wNoise(p*.9+vec2(t*.7,-t*.5))*wNoise(p*.37-vec2(t*.3,t*.4));
    gl_FragColor.rgb+=vec3(1.0,.95,.85)*pow(smoothstep(.62,.95,g),3.0)*.12*smoothstep(.45,.8,field)*smoothstep(.5,2.0,d);
    gl_FragColor.a=min(1.0,gl_FragColor.a*max(clear,foam*.85)+fr*.12)*smoothstep(-.03,.3,d);
    if(uFogOn>.5){vec2 fu=vec2((p.x-uFogM.x)/uFogM.z,1.0-(p.y-uFogM.y)/uFogM.w);   // fog of war (27.7): wave crests rise through the fog's sheet
      if(fu.x>0.0&&fu.x<1.0&&fu.y>0.0&&fu.y<1.0){vec2 hc=hMap.z/hSize/hMap.z*hMap.z;float land=0.0;   // the land's fog sheet covers a cell of shore: not twice
        for(int q=0;q<4;q++){vec2 o=q==0?vec2(1.,0.):q==1?vec2(-1.,0.):q==2?vec2(0.,1.):vec2(0.,-1.);vec2 uv2=huv+o/hSize*1.2;land=max(land,step(.15,texture2D(hTex,uv2).r*16.0-12.0));}
        land=max(land,step(.15,.05-wd));
        float fa=texture2D(uFogT,fu).a*(1.0-land);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.031,.039,.027),fa);gl_FragColor.a=mix(gl_FragColor.a,1.0,fa*.85);}}
    if(uNS>5.0)gl_FragColor=vec4(clamp(d/6.0,0.,1.),clamp(vWaveH*.5+.5,0.,1.),wc,1.0);}
  #include <tonemapping_fragment>`);};
    m.customProgramCacheKey=()=>hi?'mwater27h':'mwater27';return m;};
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
let R=null,running=false,raf=0,last=0,wanted=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');

// ground height: a gently rolling battlefield, hills rising beyond the flanks
function hAt(x,z){const n=Math.sin(x*.09)*Math.cos(z*.07)*.9+Math.sin(x*.023+z*.031)*1.4+Math.cos(x*.051-z*.043)*.6;
  const far=Math.min(55,Math.max(0,Math.hypot(x*.8,z)-85));return n+far*far*.012+(DUNE?duneH(x,z):0);}

function softTex(stops){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  for(const [o,col] of stops)gr.addColorStop(o,col);g.fillStyle=gr;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);return t;}

// ---- scene: the land battle (the field, or the ice biome) ----
function battle(renderer,TH){
  const K=UNITKIT;renderer.toneMappingExposure=TH.exposure;DUNE=TH.sand?1:0;   // (27.23) the desert's dunes
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(TH.fog.color,TH.fog.near,TH.fog.far);
  const camera=new THREE.PerspectiveCamera(C.fov,1,.5,900);
  const XF=XFXLIB.make(THREE,scene,camera,{max:24});   // (v25.75) the game's rendered explosions
  XF.setWind({x:1.1,z:.45});
  // (v25.92) the battle's explosion detail, shared through BLASTKIT; thin smoke and lights go through this scene's own sprites and lamps
  const BK=BLASTKIT.make(THREE,scene,camera,{heightAt:(x,z)=>hAt(x,z),wind:{x:1.1,z:.45},fireballs:10,
    puff:(x,y,z,col,s,life)=>emit({add:false,x,y,z,vy:rr(.4,.9),vx:.6,life,s0:s*.5,s1:s*1.8,a0:.4,col}),flash:(x,y,z,col,k,T,r)=>flashLight(x,y,z,k*2,T,col,r)});
  const SHK={a:0,ok:!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)};
  const BIO=TH.snow?'arctic':TH.sand?'desert':'earth';
  const disposables=[];const keep=o=>{disposables.push(o);return o;};

  // sky: a dome shading from warm battlefield haze at the horizon to near-black overhead
  {const g=keep(new THREE.SphereGeometry(600,32,16)),P=g.attributes.position,col=new Float32Array(P.count*3),lo=new THREE.Color(TH.sky[0]),mid=new THREE.Color(TH.fog.color),hi=new THREE.Color(TH.sky[1]),c=new THREE.Color();
    for(let i=0;i<P.count;i++){const y=P.getY(i)/600;if(y<.06)c.copy(lo).lerp(mid,Math.max(0,y+.1)/.16);else c.copy(mid).lerp(hi,Math.min(1,(y-.06)/.5));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    const dome=new THREE.Mesh(g,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})));scene.add(dome);var MSK=menuSky(scene,TH,dome);if(MSK)keep(MSK.cube);}
  scene.add(new THREE.HemisphereLight(...TH.hemi));
  const sun=new THREE.DirectionalLight(...TH.sun);sun.position.set(-70,55,-40);sun.castShadow=true;
  sun.shadow.mapSize.set(C.shadowMap,C.shadowMap);Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:260});sun.shadow.bias=-.0008;sun.shadow.normalBias=.3;
  if(MSK){sun.color.lerp(new THREE.Color(...MSK.sun),.5);if(MSK.n==='night'){sun.color.set(0x9fb2d8);sun.intensity*=.55;}else if(MSK.n==='dusk')sun.intensity*=.75;}
  scene.add(sun,sun.target);

  // ground: rolling mud and torn grass, darker where the shelling has been heaviest (the middle)
  {const g=keep(new THREE.PlaneGeometry(700,700,180,180).rotateX(-Math.PI/2)),P=g.attributes.position,col=new Float32Array(P.count*3),spl=new Float32Array(P.count*3);
    const grass=new THREE.Color(TH.ground[0]),mud=new THREE.Color(TH.ground[1]),dark=new THREE.Color(TH.ground[2]),c=new THREE.Color();   // the battlefield's own (graded) earth palette
    for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,hAt(x,z));
      const n=(Math.sin(x*.31+z*.17)*Math.sin(z*.27-x*.11)+Math.sin(x*1.3)*Math.cos(z*1.1)*.4)*.5+.5,mid=Math.exp(-(x*x)/(2*22*22));
      c.copy(grass).lerp(mud,Math.min(1,n*.7+mid*.6)).lerp(dark,mid*.35*n);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
       const wD=Math.min(1,n*.7+mid*.6),wR=Math.max(0,Math.min(1,(P.getY(i)-6)/5))*(1-wD*.5);spl[i*3]=Math.max(0,1-wD-wR);spl[i*3+1]=wD;spl[i*3+2]=wR;}
     g.setAttribute('splat',new THREE.BufferAttribute(spl,3));
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
    // the same ground detail the battlefield uses (tex/grass, soil, rock), each normalised by its mean colour, blended per vertex
     const gm=keep(new THREE.MeshLambertMaterial({vertexColors:true})),TX=[[TH.tex[0],MGND[TH.tex[0]]?MGND[TH.tex[0]][1]:TH.tex[1],TH.tex[2]],['soil',MGND.soil[1],1.2],['rock',MGND.rock[1],1.2]];
     const tl=n=>keep(detailTex(n,(TX.find(q=>q[0]===n)||TX[0])[1]));
     gm.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tG:{value:tl(TH.tex[0])},tD:{value:tl('soil')},tR:{value:tl('rock')},
         mG:{value:new THREE.Vector3(...TX[0][1])},mD:{value:new THREE.Vector3(...TX[1][1])},mR:{value:new THREE.Vector3(...TX[2][1])},kk:{value:new THREE.Vector3(TX[0][2],TX[1][2],TX[2][2])}});
       sh.vertexShader='attribute vec3 splat;\nvarying vec3 vSplat;\nvarying vec2 vGr;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSplat=splat;vGr=position.xz;');
       sh.fragmentShader='uniform sampler2D tG,tD,tR;uniform vec3 mG,mD,mR,kk;varying vec3 vSplat;varying vec2 vGr;\nvec3 dt(sampler2D t,vec3 m,float k,vec2 a,vec2 b){vec3 c=(texture2D(t,a).rgb*.62+texture2D(t,b).rgb*.38)/m;return 1.0+(c-1.0)*k;}\n'+
         sh.fragmentShader.replace('#include <map_fragment>','vec2 ua=vGr/11.0,ub=vGr/43.0+vec2(.37,.71);vec3 det=dt(tG,mG,kk.x,ua,ub)*vSplat.x+dt(tD,mD,kk.y,ua,ub)*vSplat.y+dt(tR,mR,kk.z,ua*.8,ub)*vSplat.z;diffuseColor.rgb*=clamp(det,0.0,2.2);'+(TH.sand?DUNE_RIPPLE:''));};
     const m=new THREE.Mesh(g,gm);m.receiveShadow=true;scene.add(m);}

  // scenery: shattered tree lines on the flanks, rubble, a ruined wall, sandbag lines and a few dead trees in no man's land
  {const p=[],{part,merge,B,Cy}=K,tr=new THREE.Color((TH.trees||[0x3b2e22])[0]),lf=new THREE.Color((TH.trees||[0,0x2f3f22])[1]),lf2=new THREE.Color((TH.trees||[0,0,0x3a4a26])[2]),sw=new THREE.Color(0xf1f5f8),st=new THREE.Color(0x77736a),sb=new THREE.Color(0x8a7a58),cn=new THREE.Color(0x8c877b);
    const TTL=[],RKL=[];   // (27.23) live trees and rocks go to menuFlora (the battle's own textured trees and scanned rocks)
    const tree=(x,z,s,dead)=>{if(!dead){TTL.push([x,hAt(x,z),z,s,Math.random()]);return;}const y=hAt(x,z);p.push(part(Cy(.22*s,3*s,6),tr,x,y+1.5*s,z));
      if(!dead){p.push(part(new THREE.ConeGeometry(1.7*s,3.6*s,7),Math.random()<.5?lf:lf2,x,y+4*s,z),part(new THREE.ConeGeometry(1.3*s,2.8*s,7),lf2,x,y+5.4*s,z));
        if(TH.snow)p.push(part(new THREE.ConeGeometry(1.36*s,1.1*s,7),sw,x,y+4.95*s,z),part(new THREE.ConeGeometry(1.0*s,1.0*s,7),sw,x,y+6.25*s,z));}   // snow-laden pines
      else p.push(part(Cy(.1*s,1.4*s,5),tr,x+.4*s,y+2.6*s,z,0,0,.9),part(Cy(.08*s,1*s,5),tr,x-.3*s,y+2.2*s,z,0,0,-1));};
    if(TH.trees){const nT=TH.city?50:140;for(let i=0;i<nT;i++){const side=Math.random()<.5?-1:1,z=side<0?-rr(30,90):rr(58,100),x=rr(-120,120);tree(x,z,rr(.8,1.4),TH.dead||Math.random()<.25);}
    for(let i=0;i<(TH.city?20:70);i++){const x=(Math.random()<.5?-1:1)*rr(70,140),z=rr(-60,60);tree(x,z,rr(.9,1.5),TH.dead||Math.random()<.2);}
    for(let i=0;i<9;i++)tree(rr(-6,6),rr(-20,20),rr(.45,.7),true);}
    else for(let i=0;i<40;i++)RKL.push([rr(-110,110),rr(-80,-28),rr(1.2,3.6),0]);   // the desert: boulders
    if(TH.snow)for(let i=0;i<34;i++){const side=Math.random()<.5?-1:1;RKL.push([rr(-120,120),side<0?-rr(28,90):rr(50,100),rr(.8,2.2),0]);}   // frosted rocks among the pines
    for(let i=0;i<60;i++)RKL.push([rr(-40,40),rr(-34,34),rr(.2,.7),1]);   // rubble across the field
    if(!MRK.ok())for(const q of RKL.splice(0)){const y=hAt(q[0],q[1]),s=q[2]*.45;p.push(part(new THREE.DodecahedronGeometry(s,0),Math.random()<.5?st:cn,q[0],y+s*.2,q[1],rr(0,3),rr(0,3),0));}
    // a ruined farmhouse wall, broken off at uneven heights
    {const x0=-2,z0=-14;for(let k=0;k<6;k++){const h=rr(.5,2.2);p.push(part(B(.8,h,.35),cn,x0+k*.82,hAt(x0+k*.82,z0)+h/2,z0));}
      for(let k=0;k<4;k++){const h=rr(.4,1.8);p.push(part(B(.35,h,.8),cn,x0,hAt(x0,z0+k*.82)+h/2,z0+.4+k*.82));}}
    // (v25.63) gabion lines in front of each army (the baked fortification baskets; the old sandbag blocks if they haven't loaded)
    const FG=window.FTEX&&window.FTEX.parts&&window.FTEX.parts.gab,gabs=[];
    for(const s of [-1,1])for(let z=-C.width;z<=C.width;z+=.62){if(Math.abs(Math.sin(z*.4+s))>.85)continue;const x=s*(C.front+3.5)+Math.sin(z*.3)*1.2,y=hAt(x,z);
      if(FG){const tx=s<0?.36*Math.cos(z*.3):-.36*Math.cos(z*.3),tz=s<0?1:-1;gabs.push([x,y,z,Math.atan2(tz,tx)]);continue;}
      p.push(part(B(.3,.24,.6),sb,x,y+.12,z,0,rr(-.1,.1),0),part(B(.3,.24,.6),sb,x+.03,y+.36,z+.3,0,rr(-.1,.1),0));}
    const g=merge(p);keep(g);const m=new THREE.Mesh(g,keep(new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;scene.add(m);
    menuFlora(scene,BIO,TTL,RKL,K,hAt,rr,keep);
    if(gabs.length){const b=atob(FG.p),uv=atob(FG.uv),nm=atob(FG.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
      const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
      for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
      const gg=keep(new THREE.BufferGeometry());gg.setAttribute('position',new THREE.BufferAttribute(P,3));gg.setAttribute('normal',new THREE.BufferAttribute(N,3));gg.setAttribute('uv',new THREE.BufferAttribute(U,2));
      const ld=f=>{const t=keep(new THREE.Texture());const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/fort/'+f;return t;};
      const gm=keep(new THREE.MeshPhongMaterial({map:ld('fort_c.jpg'),normalMap:ld('fort_n.jpg'),shininess:12,specular:new THREE.Color(0x1c1c1a)}));gm.color.setScalar(1.15);
      const im=new THREE.InstancedMesh(gg,gm,gabs.length),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Yv=new THREE.Vector3(0,1,0),O=new THREE.Vector3(1,1,1),V=new THREE.Vector3();
      gabs.forEach((q,i)=>{Q.setFromAxisAngle(Yv,-q[3]);M4.compose(V.set(q[0],q[1]-.03,q[2]),Q,O);im.setMatrixAt(i,M4);});im.castShadow=im.receiveShadow=true;scene.add(im);}}

  // unit models: one geometry per type and army, shared by every unit of that type
  const unitMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x2c2c28}));
  const infMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x141412}));
  // (v23.96) the soldiers run with the battle's own gait (legs swing from the hip, the forward foot lifts) instead of hopping.
  // The leg box is the game's, in the menu's model scale (unitGeo x1.3, then infScale)
  const gaitMat=()=>{const m=infMat.clone(),U={uWalk:{value:0},uAmp:{value:0},uS:{value:1.3*C.infScale}};
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader='uniform float uWalk;uniform float uAmp;uniform float uS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(position.y<.70*uS&&abs(position.z)>.022*uS&&abs(position.z)<.258*uS&&abs(position.x)<.495*uS){
        float side=sign(position.z),a=side*uAmp*sin(uWalk),c=cos(a),s=sin(a),low=1.0-clamp(position.y/(.70*uS),0.0,1.0);
        vec2 p=transformed.xy-vec2(0.0,.77*uS);transformed.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+vec2(0.0,.77*uS);
        transformed.y+=max(0.0,side*cos(uWalk))*uAmp*.16*uS*low;}`);};
    m.customProgramCacheKey=()=>'menuGait';m.userData.U=U;return keep(m);};
  // (v25.43) riflemen are the new textured marines (the one-piece far mesh), with the same gait and the army colour mask
  const MT={},mtex=n=>{if(MT[n])return MT[n];const t=keep(new THREE.Texture());const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/marine/'+n+'?v=2670m';   /* (26.70) back to the 26.66 marine maps; a new ?v so browsers drop the 26.67 bake */return MT[n]=t;};
  const MARGS={};
  const marG=(ty='rifle')=>{if(MARGS[ty])return MARGS[ty];const d=window.SKINT[ty].parts.allL,b=atob(d.p),uv=atob(d.uv),nm=atob(d.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3),k=1.3*C.infScale;
    const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
    for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000*k;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return MARGS[ty]=keep(g);};
  const marMenuMat=(f,ty='rifle')=>{const m=new THREE.MeshPhongMaterial({map:mtex(ty+'_allL_c.jpg'),shininess:12,specular:0x161616});m.color.setScalar(1.45);
    const U={uWalk:{value:0},uAmp:{value:0},uS:{value:1.3*C.infScale},tMask:{value:mtex(ty+'_allL_m.png')},uTeam:{value:new THREE.Color(TH.armies[f])}};
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader='uniform float uWalk;uniform float uAmp;uniform float uS;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      if(position.y<.70*uS&&abs(position.z)>.022*uS&&abs(position.z)<.258*uS&&abs(position.x)<.495*uS){
        float side=sign(position.z),a=side*uAmp*sin(uWalk),c=cos(a),s=sin(a),low=1.0-clamp(position.y/(.70*uS),0.0,1.0);
        vec2 p=transformed.xy-vec2(0.0,.77*uS);transformed.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+vec2(0.0,.77*uS);
        transformed.y+=max(0.0,side*cos(uWalk))*uAmp*.16*uS*low;}`);
      sh.fragmentShader='uniform sampler2D tMask;\nuniform vec3 uTeam;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n  vec3 mkk=texture2D(tMask,vUv).rgb;float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,uTeam*(.35+lum*1.6),mkk.r);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n  totalEmissiveRadiance+=mkk.g*vec3(.4,1.,.5)*1.3;');};
    m.customProgramCacheKey=()=>'menuMar';m.userData.U=U;return keep(m);};
  const wreckMat=keep(new THREE.MeshPhongMaterial({color:0x2a2521,shininess:12,specular:0x111111}));
  const GEO={},geo=(t,f)=>{const k=t+f;if(!GEO[k]){GEO[k]=keep(K.unitGeo(t,TH.armies[f]));if(kindOf(t)==='inf'||t==='at')GEO[k].scale(C.infScale,C.infScale,C.infScale);}return GEO[k];};
  const ROT=TH.armies.map(c=>keep(K.rotorGeo(c)));

  // effects: soft sprites (fire, flashes, smoke, dust), tracer streaks, craters, and a few flickering lights
  const fireTex=keep(softTex([[0,'rgba(255,255,255,1)'],[.25,'rgba(255,220,150,.9)'],[.6,'rgba(255,120,40,.35)'],[1,'rgba(255,80,20,0)']]));
  const smokeTex=keep(softTex([[0,'rgba(255,255,255,.75)'],[.5,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']]));
  const parts=[],partPool=[];
  function sprite(add){const m=new THREE.SpriteMaterial({map:add?fireTex:smokeTex,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,fog:true});
    const s=new THREE.Sprite(m);scene.add(s);return s;}
  function emit(o){if(parts.length>=C.maxParts)return;let s=partPool.find(q=>q.add===o.add&&!q.on);
    if(!s){s={sp:sprite(o.add),add:o.add,on:false};partPool.push(s);}
    s.on=true;s.sp.visible=true;Object.assign(s,{x:o.x,y:o.y,z:o.z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,t:0,life:o.life,s0:o.s0,s1:o.s1,a0:o.a0==null?1:o.a0,drag:o.drag||0,grav:o.grav||0});
    s.sp.material.color.setHex(o.col||0xffffff);s.sp.material.rotation=Math.random()*6.28;parts.push(s);}
  const tracerGeo=keep(new THREE.BoxGeometry(1,1,1)),tracers=[],tracerPool=[];
  const tracerMat=[0xffe1a0,0xfff0c8,0xffb070].map(c=>keep(new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})));
  const craterTex=keep(softTex([[0,'rgba(20,16,12,.95)'],[.55,'rgba(28,22,16,.7)'],[.8,'rgba(60,48,34,.35)'],[1,'rgba(60,48,34,0)']]));
  const craterMat=keep(new THREE.MeshBasicMaterial({map:craterTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  const craterGeo=keep(new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),craters=[];
  const rimGeo=keep((()=>{const pts=[[.7,0],[.86,.05],[1,.17],[1.14,.12],[1.32,.04],[1.55,0]].map(p=>new THREE.Vector2(p[0],p[1]));const g=new THREE.LatheGeometry(pts,22);
    const P=g.attributes.position,col=new Float32Array(P.count*3),c=new THREE.Color();
    for(let i=0;i<P.count;i++){const r=Math.hypot(P.getX(i),P.getZ(i)),j=1+.12*Math.sin(Math.atan2(P.getZ(i),P.getX(i))*3+1.7);P.setX(i,P.getX(i)*j);P.setZ(i,P.getZ(i)*j);
      c.set(r<1?0x4a3b2a:0x6c573e).lerp(new THREE.Color(TH.dirt||0x6a5a44),.35);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g;})());
  const rimMat=keep(new THREE.MeshLambertMaterial({vertexColors:true}));
  const lights=[];for(let i=0;i<C.lights;i++){const l=new THREE.PointLight(0xffa050,0,34,2);scene.add(l);lights.push({l,t:1,T:1,k:0});}
  function flashLight(x,y,z,k,T,col,r){let b=lights[0];for(const q of lights)if(q.t/q.T>b.t/b.T)b=q;b.l.position.set(x,y,z);b.l.color.setHex(col||0xffa050);b.l.distance=r||34;b.k=k;b.t=0;b.T=T;}
  // fire licks thrown along a direction (muzzle blasts, rocket back-blast)
  function flames(x,y,z,dx,dy,dz,n,s,len){for(let i=0;i<n;i++){const k=(i+1)/n*len;emit({add:true,x:x+dx*k,y:y+dy*k,z:z+dz*k,vx:dx*3,vy:dy*3+.5,vz:dz*3,drag:4,life:.08+i*.03,s0:s*(1-i/n*.4),s1:s*1.4,col:i%2?0xff8a30:0xffc860});}}
  // ground fires left burning after big explosions
  const fires=[];function fire(x,z,T,s){if(fires.length>=C.fires)fires.shift();fires.push({x,z,t:0,T,s});}
  // missiles: a white body with a dark nose and fins, flying along the tracer with a motor flame and a smoke trail
  const misGeo=keep(K.merge([K.part(K.Cy(.11,1.2,8),new THREE.Color(0xd8d6cc),0,0,0,0,0,Math.PI/2),K.part(new THREE.ConeGeometry(.11,.32,8),new THREE.Color(0x3a3c36),.76,0,0,0,0,-Math.PI/2),
    K.part(K.B(.26,.3,.03),new THREE.Color(0x4a5236),-.5,0,0),K.part(K.B(.26,.03,.3),new THREE.Color(0x4a5236),-.5,0,0)]));
  const misMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:40})),misPool=[];
  const ordMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:34,specular:0x202020})),ordPool={};   // (v25.92) bombs and shells as models
  function ordM(nm){const g=K.ordGeo&&K.ordGeo(nm);if(!g)return null;const P=ordPool[nm]||(ordPool[nm]=[]);let m=P.find(q=>!q.visible);if(!m){m=new THREE.Mesh(g,ordMat);m.castShadow=true;scene.add(m);P.push(m);}m.visible=true;return m;}
  function misMesh(){let m=misPool.find(q=>!q.visible);if(!m){m=new THREE.Mesh(misGeo,misMat);m.castShadow=true;scene.add(m);misPool.push(m);}m.visible=true;return m;}
  function crater(x,z,s){let m;if(craters.length<C.maxCraters){m=new THREE.Mesh(craterGeo,craterMat);scene.add(m);craters.push(m);}else{m=craters.shift();craters.push(m);}
    m.position.set(x,hAt(x,z)+.06,z);m.scale.setScalar(s);m.rotation.y=Math.random()*6;
    if(s>=2.4){let r=m.userData.rim;if(!r){r=new THREE.Mesh(rimGeo,rimMat);r.receiveShadow=true;scene.add(r);m.userData.rim=r;}r.visible=true;r.position.set(x,hAt(x,z)-.05,z);r.scale.set(s*.62,s*.5,s*.62);r.rotation.y=Math.random()*6;}
    else if(m.userData.rim)m.userData.rim.visible=false;}

  function explode(x,z,big,air){const y=air!=null?air:hAt(x,z)+.4;big*=1.15;   // drawn large and long for the cinematic backdrop
    const xk=big<1.1?'s':big<1.9?'m':'l',sheet=XF.spawn(xk,x,y-.4,z,XF.KINDS[xk].size*.62*Math.sqrt(big/({s:.8,m:1.4,l:2.2}[xk])),{slow:1.25});
    emit({add:true,x,y:y+.4,z,life:.22,s0:1.6*big,s1:6*big,col:0xffd9a8});   // the white-hot core and shock flash
    if(!sheet){emit({add:true,x,y:y+.8*big,z,life:.7,s0:2.4*big,s1:6*big,col:0xffa040});
    for(let i=0;i<7+5*big;i++)emit({add:true,x:x+rr(-.7,.7)*big,y:y+rr(0,1.2)*big,z:z+rr(-.7,.7)*big,vx:rr(-3.5,3.5),vy:rr(2,7)*big,vz:rr(-3.5,3.5),drag:2,life:rr(.45,.95),s0:1.3*big,s1:2.8*big,col:pick([0xe8742c,0xf09a40,0xd85a1c])});}
    BK.blast(x,y-.3,z,big,air==null,BIO);   // (v25.92) streak sparks, embers, dirt spray, fireball, shockwave
    if(big>=1.6&&SHK.ok)SHK.a=Math.max(SHK.a,Math.min(.35,.05*big));
    for(let i=0;i<(sheet?3+2*big:8+6*big);i++)emit({add:false,x:x+rr(-.9,.9),y:y+rr(.3,1.6)*big+(sheet?2*big:0),z:z+rr(-.9,.9),vx:rr(-1.2,1.2),vy:rr(1,3.2)*big,vz:rr(-1.2,1.2),drag:.8,life:rr(3.4,6.4),s0:1.8*big,s1:rr(6,10)*big,a0:sheet?.35:.6,col:pick([0x3a3631,0x4a443c,0x2e2b27])});   // (with a sheet: just the lingering smoke above it)
    if(air==null){for(let i=0;i<9*big;i++)emit({add:false,x,y:y+.2,z,vx:rr(-6,6),vy:rr(5,12),vz:rr(-6,6),grav:18,life:rr(.8,1.3),s0:.4,s1:.7,a0:.9,col:0x3b2e20});   // clods of earth
      emit({add:false,x,y:y+.2,z,life:1.4,s0:2*big,s1:9*big,a0:.5,col:TH.dust});   // a ring of dust
      crater(x,z,1.4+big*1.2);if(big>=1.4)BK.afterFire(x,hAt(x,z),z,big*1.15,big>=1.6);}
    flashLight(x,y+1.6*big,z,5+big*7,.45+big*.22,big>1.6?0xffb060:0xffa050,30+big*8);}
  function puff(x,y,z,col,s){emit({add:false,x,y,z,vy:rr(.3,.9),vx:rr(-.3,.3),vz:rr(-.3,.3),life:rr(.8,1.4),s0:s*.5,s1:s*1.6,a0:.45,col:col||0x8a8070,drag:1});}
  function muzzle(x,y,z,s){emit({add:true,x,y,z,life:.08,s0:s,s1:s*1.6,col:0xffe0a0});}
  // where a unit's shot leaves: its gun's muzzle (turret models) or a point ahead of the unit
  const MV=new THREE.Vector3();
  function muzzleAt(u){const mz=u.m.userData.muz;if(mz&&mz.length){u.mi=((u.mi||0)+1)%mz.length;u.m.updateMatrixWorld(true);mz[u.mi].getWorldPosition(MV);return {x:MV.x,y:MV.y,z:MV.z};}
    const d=u.k==='tank'?2.6:u.k==='spg'?1.8:.5;return {x:u.x+Math.cos(u.ang)*d,y:u.heli?u.y-.4:u.y+(u.k==='tank'?1.3:u.k==='spg'?1.6:u.k==='tech'?1.4:.85),z:u.z-Math.sin(u.ang)*d};}
  function tracer(x0,y0,z0,x1,y1,z1,T,len,thick,mat,onHit,arc,kind){let o=tracerPool.find(q=>!q.on);
    if(!o){o={m:new THREE.Mesh(tracerGeo,tracerMat[0])};scene.add(o.m);tracerPool.push(o);}
    if(tracers.length>=C.maxTracers)return;
    Object.assign(o,{on:true,x0,y0,z0,x1,y1,z1,t:0,T,len,thick,onHit,arc:arc||0,kind:kind||null,mis:kind==='missile'?misMesh():null,ord:kind==='bomb'?ordM('ord_bomb'):kind==='shell'&&arc?ordM('ord_shell'):null,roll:Math.random()*6.283});
    o.m.material=tracerMat[mat||0];o.m.visible=!o.mis&&!o.ord;tracers.push(o);}

  // ---- armies ----
  const units=[];
  function spawn(type,f,fresh){const k=kindOf(type),D=KIND[k],s=f?1:-1,heli=k==='heli';
    let m;if(heli){m=new THREE.Group();const b=new THREE.Mesh(geo(type,f),unitMat);b.castShadow=true;m.add(b);const r=new THREE.Mesh(ROT[f],unitMat);r.position.y=type==='lheli'?.95:1.22;if(type==='lheli')r.scale.setScalar(.75);m.add(r);m.userData.rotor=r;}
    else if(mvkHas(type)){m=mvkMesh(type,TH.armies[f]);}
    else{const g=geo(type,f),mt=k==='inf'||k==='at'?infMat:unitMat,TU=g.userData.turret;
      if(TU){const n=g.attributes.position.count,sub=(a,b)=>{const q=new THREE.BufferGeometry();for(const nm in g.attributes)q.setAttribute(nm,g.attributes[nm]);q.setDrawRange(a,b-a);q.boundingSphere=g.boundingSphere;return keep(q);};
        if(!g.userData.split)g.userData.split=[sub(0,TU.from),sub(TU.from,n)];
        m=new THREE.Group();const h=new THREE.Mesh(g.userData.split[0],mt);h.castShadow=true;m.add(h);
        const tur=new THREE.Group();tur.position.set(TU.px,0,TU.pz);tur.rotation.y=TU.yaw0||0;m.add(tur);const tm=new THREE.Mesh(g.userData.split[1],mt);tm.position.set(-TU.px,0,-TU.pz);tm.castShadow=true;tur.add(tm);
        m.userData.tur=tur;m.userData.yaw0=TU.yaw0||0;m.userData.muz=TU.mz.map(v=>{const o=new THREE.Object3D();o.position.set(v[0]-TU.px,v[1],v[2]-TU.pz);tur.add(o);return o;});}
      else if((type==='rifle'||type==='mg'||type==='at'||type==='sniper')&&window.SKINT&&window.SKINT[type]&&window.SKINT[type].parts&&window.SKINT[type].parts.allL){m=new THREE.Mesh(marG(type),marMenuMat(f,type));m.castShadow=true;m.userData.gu=m.material.userData.U;}
      else{m=new THREE.Mesh(g,k==='inf'||k==='at'?gaitMat():mt);m.castShadow=true;if(m.material.userData.U)m.userData.gu=m.material.userData.U;}}
    m.scale.multiplyScalar(C.unitScale*(m.userData.scK||1));scene.add(m);
    const z=rr(-C.width,C.width),post=s*(C.front+rr(2,C.depth)*(k==='spg'?1.6:k==='tank'?1:k==='tech'?.7:.55));
    const u={type,f,k,D,m,heli,hp:D.hp,alive:true,x:fresh?post+s*rr(0,6):s*(C.front+C.depth+C.spawnBack+rr(0,14)),z,post,pz:z,ang:f?Math.PI:0,cd:rr(.5,3),burst:0,
      alt:heli?rr(...C.heliAlt):0,phase:Math.random()*6.28,dead:0,tilt:0};
    if(type==='sam'){u.D={...D,spd:0,rng:95,rl:[.35,.6],burst:[2,4],shot:'rocket',dmg:[20,40]};u.hp=260;u.x=u.post=s*(C.front+C.depth+5);u.z=u.pz=rr(-C.width*.5,C.width*.5);}   // the SAM site: a set piece behind each line
    u.y=hAt(u.x,u.z);units.push(u);return u;}
  function populate(){for(let f=0;f<2;f++){for(const t of C.roster)spawn(t,f,true);for(const t of C.helis)spawn(t,f,true);if(mvkHas('sam'))spawn('sam',f,true);}}
  function aimPt(t){return {x:t.x,y:(t.heli?t.y:hAt(t.x,t.z))+(t.k==='inf'||t.k==='at'?.7:1.3),z:t.z};}
  function damage(t,d,boom){if(!t.alive)return;t.hp-=d;if(t.hp<=0){t.boom=!!boom;kill(t);}}
  function kill(u){u.alive=false;u.dead=0;
    if(u.k==='inf'||u.k==='at'){u.fall=pick([-1,1]);const y=hAt(u.x,u.z);if(GORE()){blood(u.x,y+.5,u.z,u.boom?10:4);if(u.boom){gibs(u);u.m.visible=false;}}return;}
    if(u.heli){u.falling=true;explode(u.x,u.z,.7,u.y);return;}
    explode(u.x,u.z,1.4);u.m.traverse(o=>{if(o.isMesh)o.material=u.m.userData.vk?mvkMat(u.m.userData.vk,TH.armies[u.f],1):wreckMat;});u.tilt=rr(-.12,.12);u.burn=rr(14,22);}
  function shoot(u,t){const D=u.D,a=aimPt(t),s=u.f?-1:1,sh=D.shot;
    const M0=muzzleAt(u),mx=M0.x,my=M0.y,mz=M0.z,dl=Math.hypot(a.x-mx,a.y-my,a.z-mz)||1,ux=(a.x-mx)/dl,uy=(a.y-my)/dl,uz=(a.z-mz)/dl;
    const miss=sh==='arty'?rr(0,7):sh==='shell'?rr(0,3.5):sh==='rocket'?rr(0,3):rr(0,2.2),ma=Math.random()*6.28,hx=a.x+Math.cos(ma)*miss,hz=a.z+Math.sin(ma)*miss,hit=miss<(sh==='arty'?3:1.4);
    const dmg=rr(...D.dmg);
    if(sh==='shell'){muzzle(mx,my,mz,3);flames(mx,my,mz,ux,uy,uz,5,1.3,2.8);puff(mx,my,mz,0x9a9080,2.8);puff(mx+ux,my+.3,mz+uz,0x9a9080,2.2);flashLight(mx,my,mz,4.5,.2,0xffb060,30);
      tracer(mx,my,mz,hx,hit?a.y:hAt(hx,hz),hz,.32,3.4,.26,2,()=>{explode(hx,hz,hit?1.1:.9,hit&&t.heli?a.y:null);if(hit)damage(t,dmg,true);for(const q of units)if(q!==t&&q.alive&&q.f!==u.f&&(q.k==='inf'||q.k==='at')&&Math.hypot(q.x-hx,q.z-hz)<2.6)damage(q,dmg*.6,true);},0,'shell');}
    else if(sh==='arty'){muzzle(mx,my,mz,4);flames(mx,my,mz,ux,uy+.3,uz,6,1.6,3.6);for(let i=0;i<5;i++)puff(mx+rr(-1,1),my+rr(0,1),mz+rr(-1,1),0x9a9080,3.6);flashLight(mx,my,mz,6,.3,0xffb060,36);
      tracer(mx,my,mz,hx,hAt(hx,hz),hz,2.2,1.4,.32,2,()=>{explode(hx,hz,1.7);for(const q of units)if(q.alive&&q.f!==u.f&&!q.heli&&Math.hypot(q.x-hx,q.z-hz)<5)damage(q,dmg*(1-Math.hypot(q.x-hx,q.z-hz)/5),true);},28,'shell');}
    else if(sh==='rocket'){muzzle(mx,my,mz,1.8);flames(mx,my,mz,-ux,-uy,-uz,4,.9,1.8);puff(mx-ux,my,mz-uz,0xb0a898,1.8);flashLight(mx,my,mz,2.4,.16,0xffd0a0,22);
      tracer(mx,my,mz,hx,hit?a.y:hAt(hx,hz),hz,1.1,1.4,.14,2,()=>{explode(hx,hz,hit?1:.75,hit&&t.heli?a.y:null);if(hit)damage(t,dmg,true);},0,'missile');}
    else if(sh==='flak'){muzzle(mx,my,mz,1.2);flashLight(mx,my,mz,1.6,.08,0xffd090,18);const tg=t.zepT?t:null,ax=tg?t.x+rr(-6,6):a.x+rr(-2.5,2.5),ay=tg?t.y+rr(-3,4):a.y+rr(-1.5,2.5),az=tg?t.z+rr(-6,6):a.z+rr(-2.5,2.5);   // flak: a fast streak that bursts into a black puff
      tracer(mx,my,mz,ax,ay,az,.35,2.2,.1,0,()=>{flakBurst(ax,ay,az);if(!tg&&Math.random()<.45)damage(t,dmg);});}
    else{muzzle(mx,my,mz,u.k==='tech'?1.1:.75);if(Math.random()<.12)flashLight(mx,my,mz,1.2,.06,0xffe0a0,14);
      tracer(mx,my,mz,hx,hit?a.y:hAt(hx,hz)+.1,hz,.2,2.3,.075,Math.random()<.5?0:1,()=>{if(hit){damage(t,dmg);if((t.k==='inf'||t.k==='at')&&GORE()&&Math.random()<.5)blood(a.x,a.y,a.z,2);}else if(Math.random()<.35)puff(hx,hAt(hx,hz)+.2,hz,TH.dirt,.9);});}}
  function nearestFoe(u){let best=null,bd=1e9;for(const q of units){if(!q.alive||q.f===u.f)continue;if(u.k==='aa'&&!q.heli)continue;if(q.heli&&u.k!=='inf'&&u.k!=='tech'&&u.k!=='at'&&u.k!=='aa')continue;
      const d=Math.hypot(q.x-u.x,q.z-u.z)+(q.heli?6:0)+Math.random()*10;if(d<bd){bd=d;best=q;}}return best&&bd<u.D.rng?best:null;}

  function stepUnit(u,dt,now){const s=u.f?-1:1;
    if(!u.alive){u.dead+=dt;
      if(u.k==='inf'||u.k==='at'){const k=Math.min(1,u.dead*2.5);u.m.rotation.set(0,-u.ang,0);u.m.rotateX(u.fall*k*1.45);u.m.position.y=u.y-Math.max(0,u.dead-5)*.4;}
      else if(u.heli&&u.falling){u.y-=dt*(6+u.dead*10);u.m.rotation.y+=dt*5;u.m.rotation.z=.4;if(u.dead%.15<dt)puff(u.x,u.y+1,u.z,0x2e2b27,2);
        if(u.y<=hAt(u.x,u.z)+.5){u.falling=false;explode(u.x,u.z,1.4);u.m.visible=false;}u.m.position.set(u.x,u.y,u.z);}
      else if(u.burn>0){u.burn-=dt;if(Math.random()<dt*9)emit({add:false,x:u.x+rr(-.6,.6),y:u.y+1.6,z:u.z+rr(-.6,.6),vy:rr(1.6,2.6),vx:.5,drag:.3,life:rr(3,5),s0:1.2,s1:6,a0:.5,col:pick([0x2a2724,0x35302b])});
        if(Math.random()<dt*14)emit({add:true,x:u.x+rr(-.5,.5),y:u.y+1.2,z:u.z+rr(-.5,.5),vy:rr(1,2),life:rr(.3,.6),s0:.8,s1:1.6,col:0xff7a30});}
      if(u.dead>(u.k==='inf'||u.k==='at'?8:u.heli?6:24)+rr(...C.respawn)*.1){scene.remove(u.m);units.splice(units.indexOf(u),1);spawn(u.type,u.f,false);}
      return;}
    const D=u.D;let tgt=null;u.cd-=dt;if(u.m.userData.radar)u.m.userData.radar.rotation.y+=dt*1.3;
    if(u.heli){u.phase+=dt*.25;const px=s*(C.front+16)+Math.cos(u.phase)*12,pz=u.pz*.6+Math.sin(u.phase*1.3)*14;
      const dx=px-u.x,dz=pz-u.z,d=Math.hypot(dx,dz);if(d>.5){u.x+=dx/d*Math.min(d,D.spd*dt);u.z+=dz/d*Math.min(d,D.spd*dt);}
      u.y=hAt(u.x,u.z)+u.alt+Math.sin(now*1.3+u.phase)*.4;tgt=nearestFoe(u);
      const face=tgt?Math.atan2(-(tgt.z-u.z),tgt.x-u.x):Math.atan2(-dz,dx);u.ang+=Math.atan2(Math.sin(face-u.ang),Math.cos(face-u.ang))*Math.min(1,dt*2);
      u.m.position.set(u.x,u.y,u.z);u.m.rotation.set(0,u.ang,0);u.m.rotateZ(-.12);u.m.userData.rotor.rotation.y+=dt*28;}
    else{const dx=u.post-u.x,dz=u.pz-u.z,d=Math.hypot(dx,dz),mv=d>.6;
      if(mv){const st=Math.min(d,D.spd*dt);u.x+=dx/d*st;u.z+=dz/d*st;
        if(u.k!=='inf'&&u.k!=='at'&&Math.random()<dt*6)puff(u.x-Math.cos(u.ang)*1.6,hAt(u.x,u.z)+.3,u.z+Math.sin(u.ang)*1.6,TH.dust,1.4);}
      else if(Math.random()<dt*.04){u.post=s*(C.front+rr(2,C.depth)*(u.k==='spg'?1.6:u.k==='tank'?1:.6));u.pz=Math.max(-C.width,Math.min(C.width,u.pz+rr(-8,8)));}
      tgt=nearestFoe(u);if(!tgt&&u.k==='aa'&&ZEP&&ZEP.f!==u.f&&Math.abs(ZEP.x-u.x)<110)tgt=ZEP;const tur=u.m.userData.tur;
      const face=tgt&&!mv&&!tur?Math.atan2(-(tgt.z-u.z),tgt.x-u.x):mv?Math.atan2(-dz,dx):(u.f?Math.PI:0);
      u.ang+=Math.atan2(Math.sin(face-u.ang),Math.cos(face-u.ang))*Math.min(1,dt*(u.k==='inf'||u.k==='at'?6:1.4));
      if(tur){const want=tgt?Math.atan2(-(tgt.z-u.z),tgt.x-u.x)-u.ang:0,e=Math.atan2(Math.sin(want-(u.tr||0)),Math.cos(want-(u.tr||0)));
        u.tr=(u.tr||0)+e*Math.min(1,dt*turnRate(u.type)*.6);tur.rotation.y=u.tr+u.m.userData.yaw0;u.aimed=Math.abs(e)<.3;}else u.aimed=true;
      const gu=u.m.userData.gu;if(gu){if(mv)gu.uWalk.value+=dt*D.spd*2.6;gu.uAmp.value+=((mv?.55:0)-gu.uAmp.value)*Math.min(1,dt*6);}   // the stride
      u.y=hAt(u.x,u.z);u.m.position.set(u.x,u.y+(gu?Math.abs(Math.cos(gu.uWalk.value))*gu.uAmp.value*.04:0),u.z);
      u.m.rotation.set(0,u.ang,0);}
    if(tgt&&u.cd<=0&&u.aimed!==false){if(D.burst){if(u.burst<=0)u.burst=Math.round(rr(...D.burst));shoot(u,tgt);u.burst--;u.cd=u.burst>0?rr(...D.rl):rr(1,2.6);}
      else{shoot(u,tgt);u.cd=rr(...D.rl);}}}

  // strafing runs: a plane crosses the field low, cannon or bombs walking across the enemy line
  let nextPlane=rr(3,6);const planes=[];
  function planeRun(){const f=Math.random()<.5?0:1,type=ZEP&&Math.random()<.35?'intc':pick(C.planes),ff=type==='intc'&&ZEP?1-ZEP.f:f,s=ff?-1:1,z0=rr(-25,25),m=new THREE.Mesh(geo(type,ff),unitMat);m.castShadow=true;m.scale.multiplyScalar(C.unitScale*1.6);m.rotation.order='YZX';scene.add(m);
    const dir=Math.random()<.5?1:-1;planes.push({m,type,f:ff,x:-s*140,z:type==='intc'?ZEP.z+rr(-8,8):z0,vx:s*(type==='intc'?52:type==='bomb'?30:40),vz:dir*rr(-6,6),y:type==='bomb'?(TH.city?62:44):type==='intc'?70:34,drops:0,cd:0,t:0});}
  // the height profile of a pass (s = distance into the run from the far side): CAS dives from 34 m to 8 m over the line and zooms back up;
  // bombers hold altitude; interceptors drop from 70 m onto the Zeppelin and pull up past it
  function planeAlt(p,over){if(p.type==='cas'){const a=over-(C.front-12);return a<0?34+a*.05:a<18?34-26*Math.sin(Math.min(1,a/18)*Math.PI/2):8+(a-18)*1.6;}
    if(p.type==='intc'&&ZEP){const d=p.x-ZEP.x,u=d*(p.vx>0?1:-1);return u<-60?70:u<0?ZEP.y+4+(70-ZEP.y-4)*(-u/60):ZEP.y+4+u*.9;}return p.y;}
  function stepPlanes(dt){nextPlane-=dt;if(nextPlane<=0){planeRun();nextPlane=rr(...C.planeEvery);}
    for(let i=planes.length-1;i>=0;i--){const p=planes[i],s=p.f?-1:1;p.x+=p.vx*dt;p.z+=p.vz*dt;p.cd-=dt;
      const over=-s*p.x,ny=planeAlt(p,over),vy=p.py!=null?(ny-p.py)/Math.max(dt,1e-3):0;p.py=ny;   // how far into the enemy side it is
      p.m.position.set(p.x,hAt(p.x,p.z)*.3+ny,p.z);p.m.rotation.set(0,Math.atan2(-p.vz,p.vx),Math.atan2(vy,Math.hypot(p.vx,p.vz)));p.m.rotateX(Math.sin(p.x*.05)*.12);   // nose follows the climb or dive
      if(p.type==='intc'&&ZEP&&p.cd<=0&&Math.abs(p.x-ZEP.x)<45&&Math.sign(ZEP.x-p.x)===Math.sign(p.vx)){p.cd=.07;tracer(p.x,p.m.position.y,p.z,ZEP.x+rr(-8,8),ZEP.y+rr(-2,3),ZEP.z+rr(-3,3),.3,2.4,.08,1,()=>{if(Math.random()<.4)emit({add:true,x:ZEP.x+rr(-8,8),y:ZEP.y+rr(-2,3),z:ZEP.z+rr(-3,3),life:.12,s0:.9,s1:1.6,col:0xffc070});});}
      if(p.type!=='intc'&&over>C.front-4&&over<C.front+C.depth+8&&p.cd<=0&&(p.type!=='cas'||planeAlt(p,over)<20)){
        if(p.type==='bomb'){p.cd=.35;const bx=p.x,bz=p.z;tracer(bx,p.m.position.y-1,bz,bx+p.vx*.9,hAt(bx+p.vx*.9,bz),bz+p.vz*.9,.9,.8,.3,2,()=>{explode(bx+p.vx*.9,bz+p.vz*.9,1.5);
            for(const q of units)if(q.alive&&q.f!==p.f&&!q.heli&&Math.hypot(q.x-bx-p.vx*.9,q.z-bz-p.vz*.9)<5)damage(q,50,true);},0,'bomb');}
        else{p.cd=.06;const hx=p.x+p.vx*.45+rr(-1.5,1.5),hz=p.z+rr(-1.5,1.5);tracer(p.x,p.m.position.y-.3,p.z,hx,hAt(hx,hz),hz,.25,2,.08,1,()=>{puff(hx,hAt(hx,hz)+.3,hz,0x6a5a44,1.4);
            if(Math.random()<.25)emit({add:true,x:hx,y:hAt(hx,hz)+.3,z:hz,life:.12,s0:.8,s1:1.4,col:0xffc070});for(const q of units)if(q.alive&&q.f!==p.f&&!q.heli&&Math.hypot(q.x-hx,q.z-hz)<1.6)damage(q,6,true);});}}
      if(Math.abs(p.x)>170){scene.remove(p.m);planes.splice(i,1);}}}

  // ---- v23.92: blood and gibs (when the game's Blood setting is on) ----
  const GORE=()=>!window.UI_PREFS||UI_PREFS.gore!==false;
  function blood(x,y,z,n){for(let i=0;i<n;i++)emit({add:false,x,y,z,vx:rr(-2.5,2.5),vy:rr(.5,3),vz:rr(-2.5,2.5),grav:9,drag:.6,life:rr(.4,.8),s0:.25,s1:.5,a0:.85,col:pick([0x5a0a08,0x7a120e])});
    if(n>3)emit({add:false,x,y:hAt(x,z)+.08,z,life:5,s0:.8,s1:1.4,a0:.7,col:0x3a0605});}
  const GIBG={},gibGeo=(n,f)=>GIBG[n+f]||(GIBG[n+f]=K.MODELS[n]?keep(K.packGeo(n,K.GIB_ROLES(TH.armies[f]))):null),gibsL=[];
  function gibs(u){for(const n of ['gibBody','gibHelmet',pick(['gibArm','gibLeg']),...(Math.random()<.4?[pick(['gibArm','gibLeg'])]:[])]){const g=gibGeo(n,u.f);if(!g)continue;
      const m=new THREE.Mesh(g,infMat);m.castShadow=true;m.scale.setScalar(C.unitScale*C.infScale*1.3);m.position.set(u.x,hAt(u.x,u.z)+.4,u.z);scene.add(m);
      const a=rr(0,6.28),sp=n==='gibBody'?rr(1,2.5):rr(3,7);gibsL.push({m,vx:Math.cos(a)*sp,vy:n==='gibBody'?rr(2,4):rr(4,9),vz:Math.sin(a)*sp,w:rr(-12,12),t:0,lie:false});}
    while(gibsL.length>40){const g=gibsL.shift();scene.remove(g.m);}}
  function stepGibs(dt){for(let i=gibsL.length-1;i>=0;i--){const g=gibsL[i],m=g.m;g.t+=dt;
      if(!g.lie){g.vy-=18*dt;m.position.x+=g.vx*dt;m.position.y+=g.vy*dt;m.position.z+=g.vz*dt;m.rotation.x+=g.w*dt;m.rotation.z+=g.w*.7*dt;if(GORE()&&Math.random()<dt*20)emit({add:false,x:m.position.x,y:m.position.y,z:m.position.z,life:.5,s0:.15,s1:.25,a0:.8,col:0x5a0a08});
        const gy=hAt(m.position.x,m.position.z);if(m.position.y<=gy+.05&&g.vy<0){g.lie=true;m.position.y=gy+.05;m.rotation.x=0;m.rotation.z=0;emit({add:false,x:m.position.x,y:gy+.08,z:m.position.z,life:6,s0:.5,s1:.9,a0:.65,col:0x3a0605});}}
      else if(g.t>14){m.position.y-=dt*.15;if(g.t>17){scene.remove(m);gibsL.splice(i,1);}}}}
  // flak: a black burst with a flash at its heart
  function flakBurst(x,y,z){emit({add:true,x,y,z,life:.12,s0:1.4,s1:2.6,col:0xffd090});for(let i=0;i<3;i++)emit({add:false,x:x+rr(-.6,.6),y:y+rr(-.6,.6),z:z+rr(-.6,.6),vx:rr(-.4,.4),vy:rr(-.1,.3),vz:rr(-.4,.4),drag:.6,life:rr(2.4,3.6),s0:1.2,s1:3.4,a0:.75,col:pick([0x1c1b1a,0x2a2826])});
    if(Math.random()<.3)flashLight(x,y,z,2.2,.1,0xffc070,26);}
  // ---- the armies' flags: a tall pole behind each line, its cloth waving in the wind ----
  const flagsL=[];if(TH.flags&&typeof FLAGS!=='undefined')TH.flags.forEach((key,f)=>{const s=f?1:-1,x=s*(C.front+C.depth+5),z=f?-16:-8,y=hAt(x,z);
    const pole=new THREE.Mesh(keep(new THREE.CylinderGeometry(.09,.12,11,8)),keep(new THREE.MeshPhongMaterial({color:0x6a6e70,shininess:40})));pole.position.set(x,y+5.5,z);pole.castShadow=true;scene.add(pole);
    const cg=keep(new THREE.PlaneGeometry(4.2,2.8,16,8).translate(2.1,0,0)),cm=new THREE.Mesh(cg,keep(new THREE.MeshLambertMaterial({map:FLAGS.tex(key,1),side:THREE.DoubleSide})));
    cm.position.set(x,y+9.4,z);cm.castShadow=true;scene.add(cm);flagsL.push({cm,P:cg.attributes.position,B:Float32Array.from(cg.attributes.position.array),ph:f*2});});
  function stepFlags(now){for(const F of flagsL){const P=F.P,B=F.B;for(let i=0;i<P.count;i++){const x=B[i*3],k=x/4.2;P.setZ(i,Math.sin(x*1.6-now*5.2+F.ph)*.42*k+Math.sin(B[i*3+1]*2.1-now*3.3)*.12*k);P.setY(i,B[i*3+1]-k*k*.25);}
      P.needsUpdate=true;F.cm.geometry.computeVertexNormals();F.cm.rotation.y=.4+Math.sin(now*.3+F.ph)*.25;}}
  // ---- the Zeppelin: the Dawgs' battleship of the sky crawls over the line, its chin MAC charging and firing, flak bursting round it ----
  let ZEP=null;
  if(TH.zep){try{const g=keep(K.unitGeo('airship',TH.armies[0])),m=new THREE.Mesh(g,unitMat),S=C.unitScale*3.5;m.scale.setScalar(S);m.castShadow=true;scene.add(m);
    if(typeof FLAGS!=='undefined'&&typeof DECALS_MENU!=='undefined'){}
    ZEP={m,S,f:0,zepT:true,x:-46,y:13,z:-62,cd:4,chg:0,ball:0,alive:true,heli:true};}catch(e){console.warn('menu zeppelin',e);ZEP=null;}}
  function stepZep(dt,now){if(!ZEP)return;const Z=ZEP;Z.x+=dt*2.2;if(Z.x>45)Z.x=-70;Z.y=13+Math.sin(now*.35)*.8;Z.m.position.set(Z.x,Z.y,Z.z);Z.m.rotation.set(Math.sin(now*.3)*.02,0,Math.sin(now*.22)*.015);
    const S=Z.S,nx=Z.x+8.75*S+2.6*S,ny=Z.y-1.78*S,nz=Z.z;   // the chin muzzle
    if(Math.random()<dt*3)emit({add:true,x:Z.x-9.6*S,y:Z.y+.6*S,z:Z.z+(Math.random()<.5?3.2:-3.2)*S,life:.3,s0:1.6,s1:.8,col:0x7ab4ff});   // engine jets
    Z.cd-=dt;
    if(Z.cd<=0&&!Z.chg){const foes=units.filter(q=>q.alive&&q.f!==Z.f&&!q.heli);if(foes.length){Z.tgt=pick(foes);Z.chg=3;}else Z.cd=2;}
    if(Z.chg){Z.chg-=dt;const k=1-Z.chg/3;emit({add:true,x:nx,y:ny,z:nz,life:.12,s0:.6+k*2.2,s1:.8+k*2.6,col:0x9ad4ff});
      if(Math.random()<dt*30*(.3+k)){const a=rr(0,6.28),b=rr(0,3.14),r=(1-k*.6)*5;emit({add:true,x:nx+Math.cos(a)*Math.sin(b)*r,y:ny+Math.cos(b)*r,z:nz+Math.sin(a)*Math.sin(b)*r,vx:-Math.cos(a)*Math.sin(b)*r*2.6,vy:-Math.cos(b)*r*2.6,vz:-Math.sin(a)*Math.sin(b)*r*2.6,life:.35,s0:.3,s1:.1,col:0xbfe4ff});}
      if(Math.random()<dt*6)flashLight(nx,ny,nz,1+k*3,.12,0x9ad4ff,40);
      if(Z.chg<=0){Z.chg=0;Z.cd=rr(5,7);const t=Z.tgt&&Z.tgt.alive?Z.tgt:pick(units.filter(q=>q.alive&&q.f!==Z.f&&!q.heli)||[]);if(t){const tx=t.x+rr(-1.5,1.5),tz=t.z+rr(-1.5,1.5);
          emit({add:true,x:nx,y:ny,z:nz,life:.16,s0:4,s1:9,col:0xffffff});flashLight(nx,ny,nz,9,.4,0xbfe4ff,70);
          tracer(nx,ny,nz,tx,hAt(tx,tz),tz,.18,9,.45,1,()=>{explode(tx,tz,1.9);for(let i=0;i<12;i++){const a=i/12*6.283;emit({add:false,x:tx,y:hAt(tx,tz)+.5,z:tz,vx:Math.cos(a)*10,vy:1,vz:Math.sin(a)*10,drag:1.2,life:1.4,s0:2,s1:4,a0:.5,col:TH.dust});}
            for(const q of units)if(q.alive&&q.f!==Z.f&&!q.heli&&Math.hypot(q.x-tx,q.z-tz)<7)damage(q,140*(1-Math.hypot(q.x-tx,q.z-tz)/9),true);},0,'shell');}}}
    // its quad flak cannons rake the enemy line
    Z.ball-=dt;if(Z.ball<=0){Z.ball=rr(.08,.16);const t=pick(units.filter(q=>q.alive&&q.f!==Z.f&&Math.abs(q.x-Z.x)<60)||[]);if(t){const sd=Math.random()<.5?1:-1,bx=Z.x+rr(-6,4)*S/3.5,by=Z.y-1.6*S,bz=Z.z+sd*3*S,a=aimPt(t);
        emit({add:true,x:bx,y:by,z:bz,life:.07,s0:.9,s1:1.4,col:0xffc060});tracer(bx,by,bz,a.x+rr(-2,2),a.y,a.z+rr(-2,2),.45,2.2,.09,2,()=>{puff(a.x,a.y,a.z,0x6a5a44,1.2);if(Math.random()<.3)damage(t,9,true);});}}}
  // ---- the burning city: a skyline of the battle's own Blender towers, lit windows, red beacons, searchlights and drones ----
  const cityL={beams:[],drones:[],fires:[]};
  if(TH.city&&K.MODELS.ctA){const names=Object.keys(K.MODELS).filter(n=>/^(ct|cm)[A-Z]$/.test(n)),FAC=new THREE.Color(0x23262c),PAL={};
    for(const r of ['FAC','PANEL','PANELLT','STEEL','STEELDK','TRIM','CONC','DARK','GLASS','HAZ'])PAL[r]=FAC.clone().multiplyScalar(r==='GLASS'?.6:r==='PANELLT'||r==='TRIM'?1.35:1);
    Object.assign(PAL,{GLOWW:new THREE.Color(0xffe2a8),GLOWC:new THREE.Color(0x6ad8ff),GLOWM:new THREE.Color(0xff6ad8),GLOWR:new THREE.Color(0xff3020),GLOWO:new THREE.Color(0xffa040),GLOWG:new THREE.Color(0x60ff80)});
    const cm=keep(new THREE.MeshBasicMaterial({vertexColors:true,fog:false})),CG={};
    for(let i=0;i<34;i++){const n=pick(names),g=CG[n]||(CG[n]=keep(K.packGeo(n,PAL))),m=new THREE.Mesh(g,cm),a=rr(-2.5,-.65),r=rr(120,210),x=Math.cos(a)*r*1.15,z=Math.sin(a)*r,sc=rr(.95,1.5);
      m.position.set(x,hAt(x,z)-1,z);m.rotation.y=rr(0,6.28);m.scale.set(sc,sc*rr(.9,1.25),sc);scene.add(m);
      if(Math.random()<.35)cityL.fires.push({x,y:hAt(x,z)+rr(8,40)*sc*.5,z,s:sc});
      if(i<6&&/^ct/.test(n)){const bm=new THREE.Mesh(keep(new THREE.ConeGeometry(6,90,16,1,true).translate(0,-45,0).rotateX(Math.PI)),keep(new THREE.MeshBasicMaterial({color:0xcfe0ff,transparent:true,opacity:.08,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})));
        const p=new THREE.Group();p.position.set(x,hAt(x,z)+31*sc,z);p.add(bm);scene.add(p);cityL.beams.push({p,a0:rr(0,6),w:rr(.2,.45)*(Math.random()<.5?-1:1)});}}
    if(K.MODELS.flyDrone){const dg=keep(K.packGeo('flyDrone',PAL));for(let i=0;i<7;i++){const m=new THREE.Mesh(dg,cm);m.scale.setScalar(1.1);scene.add(m);cityL.drones.push({m,a0:rr(0,6.28),r:rr(60,120),y:rr(28,55),w:rr(.08,.18)*(Math.random()<.5?-1:1),cz:-110});}}}
  function stepCity(dt,now){for(const b of cityL.beams){b.p.rotation.set(Math.sin(now*b.w+b.a0)*.5,now*b.w+b.a0,.55+Math.sin(now*.4+b.a0)*.2);}
    for(const d of cityL.drones){const a=d.a0+now*d.w;d.m.position.set(Math.cos(a)*d.r,d.y+Math.sin(now+d.a0)*1.5,d.cz+Math.sin(a)*d.r*.5);d.m.rotation.y=-a;if(Math.random()<dt*1.4)emit({add:true,x:d.m.position.x,y:d.m.position.y+.5,z:d.m.position.z,life:.08,s0:1.2,s1:.6,col:0xff3020});}
    for(const f of cityL.fires){if(Math.random()<dt*10)emit({add:true,x:f.x+rr(-3,3)*f.s,y:f.y+rr(0,2),z:f.z+rr(-3,3)*f.s,vy:rr(2,4),life:rr(.5,.9),s0:3*f.s,s1:6*f.s,col:pick([0xff7a20,0xffa040])});
      if(Math.random()<dt*4)emit({add:false,x:f.x,y:f.y+4,z:f.z,vy:rr(3,5),vx:1.5,life:rr(6,9),s0:5*f.s,s1:16*f.s,a0:.4,col:0x1e1c1a});}}
  // distant columns of smoke on the horizon
  const columns=[];for(let i=0;i<5;i++){const a=rr(0,6.28),r=rr(110,170);columns.push({x:Math.cos(a)*r,z:Math.sin(a)*r});}
  let snow=null;if(TH.snow||TH.sand){const N=2600,pos=new Float32Array(N*3);for(let i=0;i<N;i++){pos[i*3]=rr(-95,95);pos[i*3+1]=rr(0,38);pos[i*3+2]=rr(-75,75);}
    const g=keep(new THREE.BufferGeometry());g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    snow=new THREE.Points(g,keep(new THREE.PointsMaterial({map:smokeTex,color:TH.sand?0xd8b888:0xffffff,size:TH.sand?.32:.5,transparent:true,opacity:.95,depthWrite:false})));snow.frustumCulled=false;scene.add(snow);}

  let time=0;
  function step(dt){time+=dt;MTW.value+=dt;const now=time;XF.update(dt);BK.update(dt);stepNuke(dt);nukeEm(dt);
    for(const u of units.slice())stepUnit(u,dt,now);
    stepPlanes(dt);stepZep(dt,now);stepFlags(now);stepGibs(dt);if(TH.city)stepCity(dt,now);
    if(snow){const P=snow.geometry.attributes.position,a=P.array,sd=TH.sand;for(let i=0;i<a.length;i+=3){a[i+1]-=dt*(sd?.3+Math.sin(now+i)*.3:1.5+(i%7)*.12);a[i]+=dt*(sd?9+(i%5)*1.4:1.1+Math.sin(now*.6+i)*.5);a[i+2]+=dt*Math.cos(now*.5+i*.3)*.4;
        if(a[i+1]<0){a[i+1]+=38;a[i]=rr(-95,95);a[i+2]=rr(-75,75);}else if(a[i]>95)a[i]-=190;}P.needsUpdate=true;}
    for(const c of columns)if(Math.random()<dt*3)emit({add:false,x:c.x+rr(-2,2),y:hAt(c.x,c.z)+2,z:c.z+rr(-2,2),vy:rr(2.5,4),vx:1.2,life:rr(8,12),s0:5,s1:22,a0:.4,col:pick([0x2a2724,0x3a3530])});
    for(let i=tracers.length-1;i>=0;i--){const o=tracers[i];o.t+=dt;const k=Math.min(1,o.t/o.T);
      const fb=o.kind==='bomb',yk=q=>fb?.3*q+.7*q*q:q;   // a bomb falls away, faster and faster
      const x=o.x0+(o.x1-o.x0)*k,y=o.y0+(o.y1-o.y0)*yk(k)+(o.arc?Math.sin(k*Math.PI)*o.arc:0),z=o.z0+(o.z1-o.z0)*k;
      const k2=Math.max(0,k-.04),px=o.x0+(o.x1-o.x0)*k2,py=o.y0+(o.y1-o.y0)*yk(k2)+(o.arc?Math.sin(k2*Math.PI)*o.arc:0),pz=o.z0+(o.z1-o.z0)*k2;
      const dx=x-px,dy=y-py,dz=z-pz,L=Math.hypot(dx,dy,dz)||1;o.m.position.set(x-dx/L*o.len/2,y-dy/L*o.len/2,z-dz/L*o.len/2);
      o.m.scale.set(o.len,o.thick,o.thick);o.m.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(dx/L,dy/L,dz/L));
      if(o.ord){o.ord.position.set(x,y,z);o.ord.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(dx/L,dy/L,dz/L));o.ord.rotateX(fb?o.roll+o.t*.8:o.t*14);o.ord.scale.setScalar(fb?1.4:2.2);}
      if(o.kind==='shell'&&o.ord){emit({add:true,x:x-dx/L*1,y:y-dy/L*1,z:z-dz/L*1,life:.05,s0:.4,s1:.3,col:0xffb060});if(Math.random()<.5)emit({add:false,x,y,z,life:1.1,s0:.4,s1:1.3,a0:.3,col:0xb0a898});}
      else if(o.kind==='shell'){emit({add:true,x,y,z,life:.06,s0:.9,s1:.7,col:0xffe6b0});if(o.arc&&Math.random()<.7)emit({add:false,x,y,z,life:1.2,s0:.5,s1:1.6,a0:.35,col:0xb0a898});}
      if(o.mis){o.mis.position.set(x,y,z);o.mis.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(dx/L,dy/L,dz/L));o.mis.scale.setScalar(1.15);
        const tx=x-dx/L*.8,ty=y-dy/L*.8,tz=z-dz/L*.8;emit({add:true,x:tx,y:ty,z:tz,life:.07,s0:.7,s1:.4,col:0xffc070});emit({add:true,x:tx,y:ty,z:tz,life:.05,s0:.35,s1:.3,col:0xfff0d0});
        emit({add:false,x:tx,y:ty,z:tz,vy:rr(.2,.6),life:rr(1.6,2.4),s0:.45,s1:rr(1.8,2.6),a0:.5,col:pick([0xb8b4a8,0xa8a498])});}
      if(k>=1){o.on=false;o.m.visible=false;if(o.mis){o.mis.visible=false;o.mis=null;}if(o.ord){o.ord.visible=false;o.ord=null;}tracers.splice(i,1);if(o.onHit)o.onHit();}}
    for(let i=fires.length-1;i>=0;i--){const f=fires[i];f.t+=dt;if(f.t>=f.T){fires.splice(i,1);continue;}const k=1-f.t/f.T,y=hAt(f.x,f.z);   // ground fires burn down
      if(Math.random()<dt*18)emit({add:true,x:f.x+rr(-1,1)*f.s,y:y+.3,z:f.z+rr(-1,1)*f.s,vy:rr(1.2,2.4),life:rr(.35,.7),s0:(.8+rr(0,.6))*f.s*k,s1:1.6*f.s*k,col:pick([0xff7a20,0xffa040,0xffc860])});
      if(Math.random()<dt*5)emit({add:false,x:f.x,y:y+1,z:f.z,vy:rr(1.5,2.5),vx:.4,life:rr(2.5,4),s0:1,s1:4*f.s,a0:.4,col:0x2e2b27});
      if(Math.random()<dt*8)flashLight(f.x,y+1,f.z,1.2*k,.12,0xff7a30,14);}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt;const k=p.t/p.life;if(k>=1){p.on=false;p.sp.visible=false;parts.splice(i,1);continue;}
      const dg=Math.max(0,1-p.drag*dt);p.vx*=dg;p.vy=p.vy*dg-p.grav*dt;p.vz*=dg;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      p.sp.position.set(p.x,p.y,p.z);p.sp.scale.setScalar(p.s0+(p.s1-p.s0)*Math.sqrt(k));p.sp.material.opacity=p.a0*(p.add?1-k:Math.min(1,k*6)*(1-k));}
    for(const q of lights){q.t+=dt;const e=1-q.t/q.T;q.l.intensity=q.t<q.T?q.k*.6*e*e*(0.8+Math.random()*.4):0;}}

  // camera: a slow orbit low over the field, rising and falling a little
  // it swings slowly to and fro on one side of the line, so the two armies face each other across the screen
  function placeCam(){const a=Math.sin(time*C.camSpin)*C.camSwing,h=C.camH[0]+(C.camH[1]-C.camH[0])*(.5+.5*Math.sin(time*C.camBob)),tx=C.target.x+Math.sin(time*C.camSpin*.7+1)*C.camDrift;
    camera.position.set(tx+Math.sin(a)*C.camR,h,Math.cos(a)*C.camR);camera.lookAt(tx,C.target.y,C.target.z);
    if(SHK.a>.003){const t=performance.now()/1000;camera.position.x+=Math.sin(t*53)*SHK.a;camera.position.y+=Math.sin(t*61+1)*SHK.a*.6;camera.position.z+=Math.sin(t*47+2)*SHK.a;}}
  // (v25.92) a ballistic missile, now and then: a streak falling steeply out of the sky behind one line, a blinding flash, the shock ring
  // racing out, the rendered mushroom cloud rising (XFXLIB kind 'n'), fires, a deep crater, and anyone close underneath is gone
  let nukeT=rr(...C.nuke.every)*.6;const NK=[],NEMS=[];
  // (v25.93) embers pouring out of the menu's mushroom cloud while it burns (as in the battle)
  function nukeEm(dt){for(let i=NEMS.length-1;i>=0;i--){const e=NEMS[i];e.t+=dt;if(e.t>e.T){NEMS.splice(i,1);continue;}
      const k=e.t/e.T,g=1-Math.pow(1-Math.min(1,e.t/6.5),2.2),Hc=e.W*(.07+.42*g),Rc=e.W*(.04+.2*g);e.acc+=dt*70*(1-k*.7);
      while(e.acc>=1){e.acc-=1;const m=Math.random(),a=Math.random()*6.283;
        if(m<.5){const r=Rc*(.25+Math.random()*.85),sp=2+Math.random()*5;BK.streak('hot',e.x+Math.cos(a)*r,e.y+Hc+(Math.random()-.45)*Rc*.7,e.z+Math.sin(a)*r,Math.cos(a)*sp,(Math.random()-.3)*3,Math.sin(a)*sp,[1,.78,.35],.95,.07+.06*Math.random(),.06,2+Math.random()*2,2,.4,{hot:.8,flk:1});}
        else if(m<.8){const r=e.W*.025*Math.random();BK.streak('hot',e.x+Math.cos(a)*r,e.y+Math.random()*Hc*.75,e.z+Math.sin(a)*r,(Math.random()-.5)*2,6+Math.random()*9,(Math.random()-.5)*2,[1,.97,.85],1,.06+.04*Math.random(),.08,1+Math.random()*1.2,-1,.3,{hot:1,flk:1});}
        else{const r=Rc*(.85+Math.random()*.4);BK.streak('hot',e.x+Math.cos(a)*r,e.y+Hc-Rc*.25,e.z+Math.sin(a)*r,Math.cos(a)*2.5,-1-Math.random()*2,Math.sin(a)*2.5,[1,.78,.35],.9,.06+.04*Math.random(),.05,2.5+Math.random()*2,3,.6,{hot:.7,flk:1});}}}}
  function stepNuke(dt){if(SHK.a>.003)SHK.a*=Math.exp(-dt*5);if(TH.city)return;nukeT-=dt;
    if(nukeT<=0){nukeT=rr(...C.nuke.every);if(Math.random()<C.nuke.chance&&XF.KINDS.n&&XF.ready()){const s=1,x=C.front+rr(...C.nuke.back),z=rr(...C.nuke.deep);   // behind the right-hand line, out in the open the camera looks over
      NK.push({x,z,t:0,T:C.nuke.fall,m:misMesh(),sx:x-s*55,sy:150,sz:z+rr(-20,20)});}}
    for(let i=NK.length-1;i>=0;i--){const n=NK[i];n.t+=dt;const k=Math.min(1,n.t/n.T),e=k*k,y0=hAt(n.x,n.z),px=n.sx+(n.x-n.sx)*k,py=n.sy+(y0-n.sy)*e,pz=n.sz+(n.z-n.sz)*k;
      const vx=(n.x-n.sx),vy=(y0-n.sy)*2*k,vz=(n.z-n.sz),L=Math.hypot(vx,vy,vz)||1;n.m.position.set(px,py,pz);n.m.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),new THREE.Vector3(vx/L,vy/L,vz/L));n.m.scale.setScalar(2.2);
      emit({add:true,x:px-vx/L*1.4,y:py-vy/L*1.4,z:pz-vz/L*1.4,life:.08,s0:1.6,s1:.8,col:0xffd090});emit({add:false,x:px-vx/L*2,y:py-vy/L*2,z:pz-vz/L*2,life:rr(2.5,4),s0:.8,s1:3.4,a0:.45,col:0xc8c4ba});
      if(k>=1){n.m.visible=false;NK.splice(i,1);nukeHit(n.x,n.z);}}}
  function nukeHit(x,z){const y=hAt(x,z);
    XF.spawn('n',x,y,z,C.nuke.size,{slow:1,glow:1.5});NEMS.push({x,y,z,W:C.nuke.size,t:0,T:8,acc:0});
    emit({add:true,x,y:y+3,z,life:.5,s0:12,s1:60,col:0xfff2d8});flashLight(x,y+12,z,60,1.6,0xfff0d0,220);flashLight(x,y+6,z,30,2.4,0xffb060,140);
    BK.blast(x,y,z,5,true,BIO);BK.shockwave(x,y,z,46,1.5,false);BK.shockwave(x,y+8,z,34,1.1,true);
    for(let i=0;i<4;i++){const a=Math.random()*6.283,r=rr(3,9);BK.afterFire(x+Math.cos(a)*r,hAt(x+Math.cos(a)*r,z+Math.sin(a)*r),z+Math.sin(a)*r,3.6,i%2===0);}
    crater(x,z,9);if(SHK.ok)SHK.a=Math.max(SHK.a,.9);
    for(const u of units)if(u.alive&&!u.heli&&Math.hypot(u.x-x,u.z-z)<C.nuke.kill)damage(u,9999,true);
    for(let i=0;i<14;i++){const a=i/14*6.283;emit({add:false,x:x+Math.cos(a)*6,y:y+1,z:z+Math.sin(a)*6,vx:Math.cos(a)*16,vz:Math.sin(a)*16,drag:.9,life:rr(3,4.5),s0:5,s1:14,a0:.5,col:TH.dust});}}
  function resize(){const W=innerWidth,H=innerHeight;camera.aspect=W/H;
    // on wide screens the battle sits right of centre, leaving the menu column on the left clear
    if(W>760)camera.setViewOffset(W*1.24,H,0,0,W,H);else camera.clearViewOffset();camera.updateProjectionMatrix();}
  populate();resize();
  // warm up: a few seconds of battle so the first frame already has smoke in the air and wrecks on the field
  for(let i=0;i<120;i++)step(1/20);
  return {scene,camera,step,placeCam,resize,dispose(){
    for(const o of disposables)try{o.dispose();}catch(e){}
    for(const p of partPool)p.sp.material.dispose();}};
}
// ---- scene: a carrier battle. The camera dollies along the carrier's flank, past a hangar bay, as its planes roll out of
// the lit launch bay three abreast, bank away over the sea and climb toward an enemy raid on the horizon; gunboats patrol
// below, and the point-defence guns along the deck edge fire into the sky where the flak is bursting
function carrierScene(renderer){
  const K=UNITKIT,TH=THEMES.carrier,disposables=[],keep=o=>{disposables.push(o);return o;};
  renderer.toneMappingExposure=TH.exposure;
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(TH.fog.color,TH.fog.near,TH.fog.far);
  const camera=new THREE.PerspectiveCamera(C.fov+6,1,.5,3000);
  const col=h=>new THREE.Color(h);
  // sky: pale sea haze at the horizon to a deep blue overhead
  let SEA=null,MSKC=null;
  {const g=keep(new THREE.SphereGeometry(1400,32,16)),P=g.attributes.position,cc=new Float32Array(P.count*3),lo=col(TH.sky[0]),mid=col(TH.fog.color),hi=col(TH.sky[1]),c=new THREE.Color();
    for(let i=0;i<P.count;i++){const y=P.getY(i)/1400;if(y<.04)c.copy(mid).lerp(lo,Math.max(0,y+.06)/.1);else c.copy(lo).lerp(hi,Math.min(1,(y-.04)/.55));cc[i*3]=c.r;cc[i*3+1]=c.g;cc[i*3+2]=c.b;}
    g.setAttribute('color',new THREE.BufferAttribute(cc,3));const dome=new THREE.Mesh(g,keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})));scene.add(dome);
    MSKC=menuSky(scene,TH,dome,c=>{if(SEA)SEA.sky(c);});if(MSKC)keep(MSKC.cube);}   // (27.23) the sky pack (the dome until it loads)
  scene.add(new THREE.HemisphereLight(0xd6e4ee,0x34444e,.62));
  const sun=new THREE.DirectionalLight(0xffdcb4,1.25);if(MSKC)sun.color.lerp(new THREE.Color(...MSKY_C(MSKC.n)),.4);sun.position.set(-110,120,190);sun.castShadow=true;sun.shadow.mapSize.set(C.shadowMap,C.shadowMap);
  Object.assign(sun.shadow.camera,{left:-130,right:130,top:130,bottom:-130,near:10,far:600});sun.shadow.bias=-.0006;sun.shadow.normalBias=.4;sun.target.position.set(0,0,30);scene.add(sun,sun.target);
  // (27.23) the sea: the battle's 27.7 water (Gerstner wave grid following the camera, drifting normal maps, the sky reflected)
  SEA=menuSea(scene,keep);if(MSKC&&MSKC.cube.image&&MSKC.cube.image.length===6&&MSKC.cube.image.every(i=>i&&i.complete&&i.naturalWidth))SEA.sky(MSKC.cube);

  // ---- the carriers: the game's own Blender hull tiles and deck parts, in each army's colour ----
  const L=TH.shipL,BM=74,D=9,BOW=[[0,1],[.35,1],[.75,.62],[1,.3]];
  const hullMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x2a2c2e}));
  const GG={},cg=(n,f)=>{const k=n+f;if(GG[k])return GG[k];const T=col(TH.armies[f]);
    const FIX={HULL:col(0x5b6269),HULLDK:col(0x3b4146),DARK:col(0x1b1d20),STEEL:col(0x8a8f94),TEAM:T,TEAMDK:T.clone().multiplyScalar(.6),GLASS:col(0x2c5070),LAMP:col(0xffe2a0),
      YELLOW:col(0xd4a02a),OLIVE:col(0x56603e),WHITE:col(0xd8d6cc),RED:col(0xb02a1e),DECK:col(0x34373b),GLOW:col(0x8fe6ff),RUST:col(0x5a3426)};
    return GG[k]=keep(K.packGeo(n,FIX,K.MODELS[n].k||1));};
  const put=(g,n,f,x,y,z,sx)=>{const m=new THREE.Mesh(cg(n,f),hullMat);m.position.set(x,y,z);if(sx)m.scale.x=sx;m.castShadow=m.receiveShadow=true;g.add(m);return m;};
  const lampM=keep(new THREE.MeshBasicMaterial({color:0xffe2a0})),greenM=keep(new THREE.MeshBasicMaterial({color:0x6cff7a})),redM=keep(new THREE.MeshBasicMaterial({color:0xff3a24}));
  const box=(g,m,w,h,d,x,y,z)=>{const b=new THREE.Mesh(keep(new THREE.BoxGeometry(w,h,d)),m);b.position.set(x,y,z);g.add(b);return b;};
  // deck markings: dark plating, seams, a dashed centre line, yellow edge lines and launch lanes
  const deckTex=(()=>{const c=document.createElement('canvas');c.width=2048;c.height=512;const x=c.getContext('2d');x.fillStyle='#33363a';x.fillRect(0,0,2048,512);
    for(let i=0;i<260;i++){x.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},${Math.random()<.5?0:255},.025)`;x.fillRect(Math.random()*2048,Math.random()*512,60+Math.random()*140,20+Math.random()*60);}
    x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;for(let u=0;u<2048;u+=48){x.beginPath();x.moveTo(u,0);x.lineTo(u,512);x.stroke();}for(let v=0;v<512;v+=40){x.beginPath();x.moveTo(0,v);x.lineTo(2048,v);x.stroke();}
    x.fillStyle='rgba(230,226,210,.75)';for(let u=60;u<1900;u+=70)x.fillRect(u,253,38,6);
    x.fillStyle='rgba(212,160,42,.85)';x.fillRect(0,22,2048,5);x.fillRect(0,485,2048,5);
    for(const v of [120,392])for(let u=200;u<1800;u+=160){x.fillRect(u,v-2,90,4);}
    x.font='bold 90px sans-serif';x.fillStyle='rgba(230,226,210,.6)';x.fillText('07',1750,300);
    const t=new THREE.CanvasTexture(c);t.anisotropy=8;return keep(t);})();
  function carrier(f,x0,z0,ry,bays){const g=new THREE.Group();g.position.set(x0,0,z0);g.rotation.y=ry;scene.add(g);
    const b=L*.1,n=Math.max(1,Math.round((L-b)/40)),seg=(L-b)/n;
    for(let i=0;i<n;i++)put(g,'cvMid',f,-L/2+seg*(i+.5),0,0,seg/40);put(g,'cvBow',f,L/2-b,0,0,b/40);put(g,'cvStern',f,-L/2,0,0);
    const sh=new THREE.Shape(),s0=L/2-b;sh.moveTo(-L/2,-BM/2);for(const [t,h] of BOW)sh.lineTo(s0+b*t,-BM/2*h);for(const [t,h] of BOW.slice().reverse())sh.lineTo(s0+b*t,BM/2*h);sh.lineTo(-L/2,BM/2);sh.lineTo(-L/2,-BM/2);
    const dg=keep(new THREE.ShapeGeometry(sh,4)),P=dg.attributes.position,UV=dg.attributes.uv;for(let i=0;i<P.count;i++)UV.setXY(i,(P.getX(i)+L/2)/L,(P.getY(i)+BM/2)/BM);dg.rotateX(-Math.PI/2);
    const dk=new THREE.Mesh(dg,keep(new THREE.MeshPhongMaterial({map:deckTex,shininess:6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));dk.position.y=D+.02;dk.receiveShadow=true;g.add(dk);
    // foam where the hull meets the swell
    {const fs=new THREE.Shape();fs.moveTo(-L/2-5,-BM/2-4);fs.lineTo(L/2+6,-BM/2*.4);fs.lineTo(L/2+6,BM/2*.4);fs.lineTo(-L/2-5,BM/2+4);fs.lineTo(-L/2-5,-BM/2-4);
      const fg=keep(new THREE.ShapeGeometry(fs));fg.rotateX(-Math.PI/2);const fm=new THREE.Mesh(fg,keep(new THREE.MeshBasicMaterial({color:0xe8f2f4,transparent:true,opacity:.2,depthWrite:false})));fm.position.y=.2;g.add(fm);}
    // the island (bridge tower), a comms mast with a turning head, flak guns and point-defence mounts along the near edge
    put(g,'cvBridge',f,L*.16,D,-BM*.28);
    const cm=new THREE.Group();cm.position.set(-L*.22,D,-BM*.3);g.add(cm);put(cm,'cvComms',f,0,0,0);const head=new THREE.Group();head.position.y=20.6;cm.add(head);put(head,'cvCommsHead',f,0,0,0);
    const fl=new THREE.Group();fl.position.set(-L*.36,D,BM*.3);g.add(fl);put(fl,'cvFlak',f,0,0,0);const ft=new THREE.Group();ft.position.y=3.3;ft.rotation.y=-1.2;fl.add(ft);put(ft,'cvFlakTur',f,0,0,0);
    const fe=new THREE.Group();fe.position.set(1.6,2.4,0);fe.rotation.z=.75;ft.add(fe);put(fe,'cvFlakEl',f,0,0,0);
    const pds=[];for(const x of [-L*.3,-L*.12,L*.06,L*.26]){const m=new THREE.Group();m.position.set(x,D,BM/2-3.2);g.add(m);put(m,'cvPD',f,0,0,0);const t=new THREE.Group();t.position.y=1.7;m.add(t);put(t,'cvPDHead',f,0,0,0);
      t.rotation.y=rr(-.5,.5);pds.push({m,t,cd:rr(1,5),burst:0});}
    // hangar bays in the near side of the hull, lit inside, with green launch lights
    const bayL=[];for(const x of bays){put(g,'cvBay',f,x,D-4.5,BM/2-2.22);box(g,lampM,22,.3,.3,x,D-4.5+3.4,BM/2-7.72);box(g,lampM,22,.3,.3,x,D-4.5-3.2,BM/2-7.72);
      for(const s of [-12.2,12.2])bayL.push(box(g,greenM,.5,.5,.5,x+s,D-4.5+5.2,BM/2-.9));}
    const bl=new THREE.Mesh(keep(new THREE.SphereGeometry(.5,8,6)),redM);bl.position.set(L*.16-2,D+33.2,-BM*.28);g.add(bl);
    return {g,head,pds,bayL,blink:bl};}
  const HERO=0,BAYS=[-L*.27,L*.22];
  const me=carrier(0,0,0,0,BAYS);
  // the launch bay: an open, lit hangar mouth built out from the hull under the deck edge, planes waiting inside three abreast
  const BY={z0:BM/2,Z:10,W:26,y0:1.4,y1:8.4};
  {const {part,merge,B}=K,dk=col(0x2b2e33),st=col(0x5b6269),fl=col(0x3a3d42),yl=col(0xd4a02a),bk=col(0x1b1d20),{z0,Z,W,y0,y1}=BY,p=[];
    p.push(part(B(W+3,.7,Z+.6),fl,HERO,y0-.35,z0+Z/2),part(B(W+3,1.1,Z+1),st,HERO,y1+.55,z0+Z/2+.2),part(B(W,y1-y0,.4),dk,HERO,(y0+y1)/2,z0+1.7));
    for(const sd of [-1,1])p.push(part(B(1.4,y1-y0,Z+.6),st,HERO+sd*(W/2+.7),(y0+y1)/2,z0+Z/2),part(B(.08,y1-y0-.6,Z-1),yl,HERO+sd*(W/2-.05),(y0+y1)/2,z0+Z/2));
    for(let i=0;i<10;i++)p.push(part(B(1.45,.06,.5),i%2?bk:yl,HERO-W/2+1.3+i*2.6,y0+.03,z0+Z-.4),part(B(1.45,.5,.08),i%2?bk:yl,HERO-W/2+1.3+i*2.6,y1-.1,z0+Z+.25));
    for(const k of [-1,0,1])p.push(part(B(.16,.04,Z-1.2),yl,HERO+k*TH.planeGap,y0+.02,z0+Z/2));
    for(let j=0;j<3;j++)p.push(part(B(W,.22,.16),st,HERO,y1-.45-j*.3,z0+Z-.15));   // the rolled-up door
    const m=new THREE.Mesh(keep(merge(p)),hullMat);m.castShadow=m.receiveShadow=true;scene.add(m);
    for(const zz of [3,5.4,7.8])box(scene,lampM,W-2,.12,.35,HERO,y1-.08,z0+zz);
    for(const sd of [-1,1])me.bayL.push(box(scene,greenM,.6,.6,.6,HERO+sd*(W/2+1.2),y1+.4,z0+Z+.4));
    const l=new THREE.PointLight(0xffe0b0,1.7,34,2);l.position.set(HERO,y1-1.4,z0+4.5);scene.add(l);}

  // ---- effects: soft sprites (exhaust, flak, smoke, spray) and tracer streaks ----
  const fireTex=keep(softTex([[0,'rgba(255,255,255,1)'],[.25,'rgba(255,220,150,.9)'],[.6,'rgba(255,120,40,.35)'],[1,'rgba(255,80,20,0)']]));
  const smokeTex=keep(softTex([[0,'rgba(255,255,255,.75)'],[.5,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']]));
  const parts=[],pool=[];
  function emit(o){if(parts.length>=C.maxParts)return;let s=pool.find(q=>q.add===o.add&&!q.on);
    if(!s){const m=new THREE.SpriteMaterial({map:o.add?fireTex:smokeTex,transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,fog:true});s={sp:new THREE.Sprite(m),add:o.add,on:false};scene.add(s.sp);pool.push(s);}
    s.on=true;s.sp.visible=true;Object.assign(s,{x:o.x,y:o.y,z:o.z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,t:0,life:o.life,s0:o.s0,s1:o.s1,a0:o.a0==null?1:o.a0,drag:o.drag||0,grav:o.grav||0});
    s.sp.material.color.setHex(o.col||0xffffff);s.sp.material.rotation=Math.random()*6.28;parts.push(s);}
  const trGeo=keep(new THREE.BoxGeometry(1,1,1)),trMat=keep(new THREE.MeshBasicMaterial({color:0xffe1a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),tracers=[],trPool=[];
  function tracer(x0,y0,z0,x1,y1,z1,T){if(tracers.length>=C.maxTracers)return;let o=trPool.find(q=>!q.on);if(!o){o={m:new THREE.Mesh(trGeo,trMat)};scene.add(o.m);trPool.push(o);}
    Object.assign(o,{on:true,x0,y0,z0,x1,y1,z1,t:0,T});o.m.visible=true;tracers.push(o);}
  function flak(x,y,z,s){emit({add:true,x,y,z,life:.18,s0:2*s,s1:6*s,col:0xffe0b0});for(let i=0;i<5;i++)emit({add:false,x:x+rr(-1,1)*s,y:y+rr(-1,1)*s,z:z+rr(-1,1)*s,vx:rr(-.6,.6),vy:rr(-.2,.4),vz:rr(-.6,.6),drag:.6,life:rr(4,7),s0:2*s,s1:rr(5,8)*s,a0:.75,col:pick([0x1e1d1c,0x2a2826,0x34312e])});}
  function splash(x,z,s){for(let i=0;i<10;i++)emit({add:false,x:x+rr(-1,1)*s,y:.5,z:z+rr(-1,1)*s,vx:rr(-2,2),vy:rr(5,12)*s,vz:rr(-2,2),grav:14,life:rr(1,1.8),s0:1.2*s,s1:3*s,a0:.8,col:0xe6eef2});
    emit({add:false,x,y:.6,z,life:2.4,s0:3*s,s1:12*s,a0:.5,col:0xd8e4ea});}

  // ---- planes: three abreast out of the launch bay, banking away and climbing toward the raid ----
  const PLANE_T=['cas','intc','bomb','pbomb'],PG={};
  const planeGeo=(t,f)=>{const k=t+f;if(PG[k]!==undefined)return PG[k];let g=null;try{g=keep(K.unitGeo(t,TH.armies[f]));g.computeBoundingBox();const s=g.boundingBox.getSize(new THREE.Vector3());g.userData.k=TH.planeSpan/Math.max(s.x,s.z,.1);}catch(e){g=null;}return PG[k]=g;};
  const unitMat=keep(new THREE.MeshPhongMaterial({vertexColors:true,shininess:30,specular:0x2c2c28}));
  // the interceptor is the battle's own model (intcModel): camouflaged body, canopy and army-colour accents
  let IM=null;const IACC={};
  function planeMesh(t,f){if(t==='intc'&&typeof intcModel==='function'){
      if(!IM){IM=intcModel();for(const k of ['body','canopy','accent','camoMat','glass'])keep(IM[k]);keep(IM.camoMat.map);}
      const acc=IACC[f]||(IACC[f]=keep(new THREE.MeshPhongMaterial({color:TH.armies[f],shininess:60,specular:0x333333}))),g=new THREE.Group();
      for(const [geo,mat] of [[IM.body,IM.camoMat],[IM.canopy,IM.glass],[IM.accent,acc]]){const o=new THREE.Mesh(geo,mat);o.castShadow=true;g.add(o);}
      g.scale.setScalar(TH.planeSpan/5.2);return g;}
    const g=planeGeo(t,f)||planeGeo('cas',f);if(!g)return null;const m=new THREE.Mesh(g,unitMat);m.scale.setScalar(g.userData.k);m.castShadow=true;return m;}
  const planes=[];
  // a plane waits in the bay (lit, engine idling) until its turn, rolls out, then banks left toward the raid and climbs
  function launch(bx,f,delay){const m=planeMesh(pick(PLANE_T),f);if(!m)return;scene.add(m);
    const p={m,x:bx,y:BY.y0+.9,z:BY.z0+3.8,v:4,t:-delay,yaw:Math.PI/2,turn:-rr(.36,.5),head:rr(-.2,.12),climb:rr(.16,.24),pitch:0,bank:0,f,ex:null};
    m.position.set(p.x,p.y,p.z);m.rotation.set(0,-Math.PI/2,0);planes.push(p);}
  const enemies=[];   // the enemy's raid: planes crossing the sky beyond the ship, through the flak
  function enemyRun(){const m=planeMesh(pick(['cas','bomb','intc']),1);if(!m)return;scene.add(m);
    const dir=Math.random()<.5?1:-1;enemies.push({m,x:rr(...TH.raidX),z:-dir*700,y:rr(70,150),vx:rr(-8,8),vz:dir*rr(60,80),hp:Math.random()<.35,hz:rr(-150,250)});}
  let nextBurst=1.2,burstBay=0,nextEnemy=rr(2,5),nextFlak=.5,time=0;
  // gunboats patrolling off the near side, wakes trailing
  const boats=[];if(mvkHas('boat')){const bk=TH.boatLen/11.1;   // (27.24) the new gunboat (Blender kit, 11.1 m long)
    for(let i=0;i<3;i++){const m=mvkMesh('boat',TH.armies[0]);m.scale.setScalar(bk);scene.add(m);boats.push({m,x:rr(-L*.5,L*.5),z:BM/2+rr(70,170),v:rr(9,14)*(Math.random()<.5?1:-1),ph:rr(0,6)});}}
  else{const g=planeGeo('boat',0);if(g){g.userData.k=TH.boatLen/Math.max(.1,g.boundingBox.getSize(new THREE.Vector3()).x);
    for(let i=0;i<3;i++){const m=new THREE.Mesh(g,unitMat);m.scale.setScalar(g.userData.k);m.castShadow=true;scene.add(m);boats.push({m,x:rr(-L*.5,L*.5),z:BM/2+rr(70,170),v:rr(9,14)*(Math.random()<.5?1:-1),ph:rr(0,6)});}}}

  const V1=new THREE.Vector3(1,0,0),VD=new THREE.Vector3();
  function step(dt){time+=dt;
    SEA.step(dt,camera);
    me.head.rotation.y+=dt*.25;me.blink.visible=Math.floor(time*1.4)%2===0;
    for(const l of me.bayL)l.visible=Math.floor(time*2.2)%2===0;
    // launches: a burst of three out of the hero bay, now and then out of the others
    nextBurst-=dt;if(nextBurst<=0){burstBay++;for(let k=0;k<3;k++)launch(HERO+(k-1)*TH.planeGap,0,1.4+[.3,0,.6][k]);nextBurst=rr(...TH.burstEvery);}
    for(let i=planes.length-1;i>=0;i--){const p=planes[i];p.t+=dt;if(p.t<0){if(Math.random()<dt*6)emit({add:true,x:p.x-2.4,y:p.y+.2,z:p.z-.3,life:.06,s0:.5,s1:.3,col:0xffb060});continue;}
      const out=p.z>BY.z0+BY.Z;if(out&&p.ex==null)p.ex=p.t;p.v=Math.min(TH.planeV,p.v+dt*(out?17:22));
      // out of the bay: a moment straight on, then bank left round toward the raid, climbing
      if(out){const tn=p.t-p.ex>.5&&p.yaw>p.head?p.turn:0;p.yaw+=tn*dt;p.pitch+=((p.y<150?p.climb:.04)-p.pitch)*Math.min(1,dt*1.2);p.bank+=(tn*1.9-p.bank)*Math.min(1,dt*1.5);}
      const ch=Math.cos(p.pitch);   // yaw is measured from +x toward +z
      VD.set(Math.cos(p.yaw)*ch,Math.sin(p.pitch),Math.sin(p.yaw)*ch);p.x+=VD.x*p.v*dt;p.y+=VD.y*p.v*dt;p.z+=VD.z*p.v*dt;
      p.m.position.set(p.x,p.y,p.z);p.m.rotation.set(0,Math.atan2(-VD.z,VD.x),0);p.m.rotateZ(p.pitch);p.m.rotateX(p.bank);
      const bx=p.x-VD.x*2.4,by=p.y-VD.y*2.4+.2,bz=p.z-VD.z*2.4;emit({add:true,x:bx,y:by,z:bz,life:.08,s0:.9,s1:.5,col:0xffb060});
      if(out&&Math.random()<dt*14)emit({add:false,x:bx,y:by,z:bz,vy:.2,life:rr(1.2,2),s0:.4,s1:1.6,a0:.22,col:0xc8ccd0});
      if(!out&&Math.random()<dt*10)emit({add:false,x:bx,y:p.y-.8,z:bz,vy:.6,vz:2,life:.8,s0:.6,s1:2,a0:.25,col:0xb8b4ac});
      if(p.z>BM/2+3&&p.y<6&&Math.random()<dt*8)emit({add:false,x:p.x,y:.5,z:p.z,vy:rr(1,3),life:.9,s0:.6,s1:2.4,a0:.45,col:0xe6eef2});   // spray off the swell as they pass low
      if(Math.hypot(p.x,p.z)>1500||p.t>40){scene.remove(p.m);planes.splice(i,1);}}
    // the enemy's planes cross the far sky through the flak; some are hit and fall into the sea
    nextEnemy-=dt;if(nextEnemy<=0){enemyRun();nextEnemy=rr(3,7);}
    for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.fall){e.vy-=dt*9;e.y+=e.vy*dt;e.m.rotation.x+=dt*2;if(Math.random()<dt*20)emit({add:false,x:e.x,y:e.y,z:e.z,vy:.5,life:rr(3,5),s0:2,s1:7,a0:.6,col:0x2a2826});
        if(Math.random()<dt*14)emit({add:true,x:e.x,y:e.y,z:e.z,life:.25,s0:2,s1:3,col:0xff8a30});if(e.y<1){splash(e.x,e.z,2.2);scene.remove(e.m);enemies.splice(i,1);continue;}}
      else if(e.hp&&Math.abs(e.z-e.hz)<40){e.fall=true;e.vy=0;flak(e.x,e.y,e.z,2.4);}
      e.x+=e.vx*dt;e.z+=e.vz*dt;e.m.position.set(e.x,e.y,e.z);if(!e.fall)e.m.rotation.set(0,Math.atan2(-e.vz,e.vx),0);
      if(Math.abs(e.z)>800){scene.remove(e.m);enemies.splice(i,1);}}
    // flak bursting round the raid, out over the sea ahead of the ship
    nextFlak-=dt;if(nextFlak<=0){nextFlak=rr(.12,.45);flak(rr(...TH.raidX),rr(55,180),rr(-260,320),rr(1.4,2.6));}
    // point-defence mounts on the near edge: bursts of tracer up into the sky
    for(const q of me.pds){q.cd-=dt;q.t.rotation.y+=Math.sin(time*.7+q.cd)*dt*.2;if(q.cd>0)continue;
      if(q.burst<=0)q.burst=Math.round(rr(6,14));q.burst--;q.cd=q.burst>0?.07:rr(2,6);
      const w=q.m.getWorldPosition(VD),a=-q.t.rotation.y,x1=w.x+Math.cos(a)*180+rr(-20,20),z1=w.z+Math.sin(a)*180+rr(-20,20),y1=w.y+rr(90,150);
      tracer(w.x,w.y+2.1,w.z,x1,y1,z1,rr(.7,1));emit({add:true,x:w.x+Math.cos(a)*2,y:w.y+2.2,z:w.z+Math.sin(a)*2,life:.06,s0:1.1,s1:1.6,col:0xffe0a0});}
    for(const b of boats){b.x+=b.v*dt;b.ph+=dt;if(Math.abs(b.x)>L*.7)b.v=-b.v;const y=.15+Math.sin(b.ph*1.8)*.12;b.m.position.set(b.x,y,b.z);b.m.rotation.set(Math.sin(b.ph*1.3)*.03,b.v>0?0:Math.PI,Math.sin(b.ph*1.7)*.04);
      if(Math.random()<dt*12){const s=Math.sign(b.v);emit({add:false,x:b.x-s*TH.boatLen*.5,y:.4,z:b.z+rr(-1.2,1.2),vy:rr(.2,.8),life:rr(1.6,2.6),s0:.8,s1:3.4,a0:.5,col:0xe6eef2});}}
    for(let i=tracers.length-1;i>=0;i--){const o=tracers[i];o.t+=dt;const k=Math.min(1,o.t/o.T),k2=Math.max(0,k-.05);
      const x=o.x0+(o.x1-o.x0)*k,y=o.y0+(o.y1-o.y0)*k,z=o.z0+(o.z1-o.z0)*k,dx=(o.x1-o.x0)*(k-k2),dy=(o.y1-o.y0)*(k-k2),dz=(o.z1-o.z0)*(k-k2),Ln=Math.hypot(dx,dy,dz)||1;
      o.m.position.set(x,y,z);o.m.scale.set(4,.12,.12);o.m.quaternion.setFromUnitVectors(V1,VD.set(dx/Ln,dy/Ln,dz/Ln));
      if(k>=1){o.on=false;o.m.visible=false;tracers.splice(i,1);if(Math.random()<.3)flak(x,y,z,.9);}}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t+=dt;const k=p.t/p.life;if(k>=1){p.on=false;p.sp.visible=false;parts.splice(i,1);continue;}
      const dg=Math.max(0,1-p.drag*dt);p.vx*=dg;p.vy=p.vy*dg-p.grav*dt;p.vz*=dg;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      p.sp.position.set(p.x,p.y,p.z);p.sp.scale.setScalar(p.s0+(p.s1-p.s0)*Math.sqrt(k));p.sp.material.opacity=p.a0*(p.add?1-k:Math.min(1,k*6)*(1-k));}}
  // camera: a slow dolly along the carrier's flank, low over the water, toward the launch bay, then turning to follow the
  // planes out toward the raid
  function placeCam(){const k=Math.min(1.15,time/C.sceneTime),e=k*k*(3-2*Math.min(1,k));
    const px=HERO-72+k*48,pz=BM/2+TH.camOff+k*8,py=7+k*4.5+Math.sin(time*.4)*.3;
    camera.position.set(px,py,pz);camera.lookAt(HERO+8+e*52,6+e*9,BM/2+8+e*16);}
  function resize(){const W=innerWidth,H=innerHeight;camera.aspect=W/H;if(W>760)camera.setViewOffset(W*1.24,H,0,0,W,H);else camera.clearViewOffset();camera.updateProjectionMatrix();}
  // warm up: a launch already under way, flak already hanging in the sky
  for(let i=0;i<80;i++)step(1/20);time=0;
  return {scene,camera,step,placeCam,resize,dispose(){for(const o of disposables)try{o.dispose();}catch(e){}for(const p of pool)p.sp.material.dispose();}};
}

// ---- the backdrop: one renderer, the scenes in turn (field, carrier battle, ice), each faded in and out ----
const SCENES=[r=>battle(r,THEMES.field),carrierScene,r=>battle(r,THEMES.desert),r=>battle(r,THEMES.city),r=>battle(r,THEMES.ice)];   // v23.92: five scenes, every biome
function build(canvas){let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.debug.checkShaderErrors=!!window.__dawgsTest;/* (v26.36) no stop-and-report on each new shader */}catch(e){return null;}
  renderer.setPixelRatio(Math.min(C.dpr,window.devicePixelRatio||1));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
  let cur=null,idx=0,shown=0,swapT=null;
  const load=i=>{if(cur){cur.dispose();cur=null;}idx=i;try{cur=SCENES[i](renderer);}catch(e){console.warn('menu scene failed',e);if(i)return load(0);throw e;}shown=0;M.resize();};
  const M={
    resize(){const W=innerWidth,H=innerHeight;renderer.setSize(W,H,false);if(cur)cur.resize();},
    still(){cur.placeCam();renderer.render(cur.scene,cur.camera);},
    scene(i){load(i);},
    advance(s){for(let i=0;i<s*20;i++)cur.step(1/20);shown+=s;},   // (for tests: run the current scene on without drawing)
    frame(dt){shown+=dt;
      // after sceneTime: fade the canvas out, swap in the next scene while it is dark, fade back in
      if(swapT==null&&shown>C.sceneTime){swapT=0;canvas.style.transition='opacity .8s ease';canvas.style.opacity='0';}
      if(swapT!=null){swapT+=dt;if(swapT>=.85){swapT=null;load((idx+1)%SCENES.length);canvas.style.opacity='';setTimeout(()=>{canvas.style.transition='';},900);}}
      cur.step(dt);cur.placeCam();renderer.render(cur.scene,cur.camera);},
    dispose(){if(cur)cur.dispose();cur=null;renderer.dispose();if(renderer.forceContextLoss)renderer.forceContextLoss();}};
  load(0);return M;}

function frame(t){raf=0;if(!running||!R)return;const dt=Math.min(.05,last?(t-last)/1000:.016);last=t;
  R.frame(dt);raf=requestAnimationFrame(frame);}
function canvas(){let c=document.getElementById('menuBg');if(!c){c=document.createElement('canvas');c.id='menuBg';c.setAttribute('aria-hidden','true');
  const m=document.getElementById('modal');m.parentNode.insertBefore(c,m);}return c;}
function start(){if(running)return;const c=canvas();c.style.opacity='';c.style.transition='';
  if(!R){try{R=build(c);}catch(e){console.warn('menu backdrop unavailable',e);R=null;}if(!R)return;}
  running=true;document.body.classList.add('menubg');c.classList.add('on');
  if(reduce.matches){R.still();running=false;return;}   // a still frame when motion is reduced
  last=0;if(!raf)raf=requestAnimationFrame(frame);}
function stop(free){running=false;if(raf){cancelAnimationFrame(raf);raf=0;}
  if(free){const c=document.getElementById('menuBg');if(c)c.classList.remove('on');document.body.classList.remove('menubg');if(R){R.dispose();R=null;}
    if(c){const n=c.cloneNode(false);c.replaceWith(n);}}}   // a fresh canvas: the old one's WebGL context is spent
// sync(want): run the backdrop while a menu is open and no battle is loaded
function sync(want){wanted=!!want;if(wanted&&!document.hidden)start();else stop(!wanted);}
addEventListener('resize',()=>{if(R){R.resize();if(!running&&wanted)R.still();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(false);else if(wanted)start();});
return {sync,stop:()=>sync(false),scene:i=>{if(R)R.scene(i);},advance:s=>{if(R)R.advance(s);}};
})();{const s0=MenuBG.sync;let want=false,queued=false;MenuBG.sync=on=>{if(window.DAWGS_LOAD&&!DAWGS_LOAD.ready){want=on;if(!queued){queued=true;DAWGS_LOAD.when(()=>s0(want));}return;}s0(on);};}   /* (v26.39) the backdrop's units need the model data */if(window.__dawgsTest)MenuBG.sync=()=>{};   // (v26.35) tests skip the menu backdrop
