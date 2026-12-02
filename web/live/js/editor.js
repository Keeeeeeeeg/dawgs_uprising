// ================= (26.76) MAP EDITOR =================
// Build a battle map by hand: a flat medium plain to start from, terrain brushes (raise, lower, smooth, flatten, dig water, fill
// back to ground), biome spray (grass, desert, snow), the bases (HQ start points, towns, cities, fortresses, airbases, ports),
// every scenery asset the battles use (rocks, ruins, wrecks, outposts, the desert oil field and adobe houses, winter homes,
// forests), roads and railways drawn as curves (a road over water becomes a high bridge in the battle), and map edges you drag
// to resize. Maps are saved to the team's shared library (the artifact's database: everyone sees them, and Claude can read one
// to add it to the game) or, where that is not available, to this browser and a file. Test play runs a real skirmish on it.
// The map data is the sim's editor format (SIM.edMapDef / edPack / edUnpack).
const MapEditor=(()=>{'use strict';
const CELL=2.5,BS=5,H0=1.6,MINW=300,MINH=200,MAXW=2400,MAXH=2000;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let root=null,cv=null,R=null,scene=null,cam=null,open=false,raf=0,lastT=0;
let M=null;            // the map being edited
let terr=null,water=null,border=null,brushRing=null,handles=[],objRoot=null,lineRoot=null,ghost=null,preview=null;
const V={tx:0,tz:0,d:520,yaw:-.6,pitch:.95};
const ST={lineTool:'draw',rtype:'road',el:0,attach:true,pt:null,stn:null,tab:'terrain',tool:'raise',size:24,str:.5,paint:1,asset:null,rot:0,forestR:30,line:'road',curve:'curved',sel:null,dirty:false,libId:null,libName:null};
const keys=new Set();let mouse={x:0,y:0,in:false,hit:null},drag=null,stroke=null,draw=null,lastClick=0;
const undoS=[],redoS=[];
const uid=()=>Math.random().toString(36).slice(2,9);
// ---------- assets ----------
const SITEK=()=>SIM.BALANCE.sites.kinds;
const RUIN_NAMES=['Farmhouse ruin','Barn ruin','Cottage ruin','Chapel ruin','Water tower ruin','Pillbox ruin','Outpost ruin','Checkpoint ruin','Gun pit','Watchtower ruin'];
const RUIN_D=['farmhouse','barn','cottage','chapel','watertower','bunker','outpost','checkpoint','gunpit','watchtower'];
const vFor=(i,n)=>(i+.5)/997;   /* the game picks a design by floor(v*997) % designs */
const ASSETS=[
  {cat:'Nature',items:[{id:'rocks',n:'Rock outcrop',k:'rocks',r:4.6},{id:'boulders',n:'Boulders',k:'boulders',r:4},{id:'forest',n:'Forest',k:'forest'}]},
  {cat:'Ruins and wrecks',items:RUIN_NAMES.map((n,i)=>({id:'ruin'+i,n,k:'ruin',v:vFor(i),design:RUIN_D[i],r:4.8})).concat([{id:'bunker',n:'Bunker',k:'bunker',r:3.8},{id:'wreck',n:'Tank wreck',k:'wreck',r:3}])},
  {cat:'Desert',items:[['adobe1','Adobe house (parapet)',0],['adobe2','Adobe house (wind tower)',1],['adobe3','Adobe house (domed)',2],['adobe4','Adobe courtyard',3]].map(([d,n,i])=>({id:d,n,k:'site',site:'adobe',v:vFor(i),design:d}))
    .concat([{id:'pumpjack',n:'Oil pumpjack',k:'site',site:'pumpjack',design:'pj'},{id:'derrick',n:'Oil derrick',k:'site',site:'derrick',design:'derrick'},{id:'oiltanks',n:'Oil tank farm',k:'site',site:'oiltanks',design:'oiltanks'},{id:'habD',n:'Sandcrete pod',k:'site',site:'habD'}])},
  {cat:'Winter',items:[['cabin','Log cabin',0],['nordic','Nordic house',1],['aframe','A-frame chalet',2],['colhut','Colony hut',3]].map(([d,n,i])=>({id:d,n,k:'site',site:'whome',v:vFor(i),design:d})).concat([{id:'habA',n:'Research hut',k:'site',site:'habA'}])},
  {cat:'Countryside',items:[{id:'farm',n:'Farm (farmhouse and fields)',k:'farm'}].concat([['hab','Hab module'],['cottage','Cottage'],['barn','Hydro barn'],['silo','Silo'],['reclaim','Water reclaimer'],['fuel','Fuel station'],['shelter','Shelter'],['pylon','Power pylon'],['wtower','Water tower'],['mast','Radio mast'],['sensor','Sensor post'],['relay','Sensor relay (landmark)']].map(([s,n])=>({id:s,n,k:'site',site:s})))},
  {cat:'Military',items:[['checkpoint','Checkpoint'],['nest','Sandbag nest'],['watch','Watchtower'],['truck','Truck'],['containers','Containers'],['hull','Dropship wreck']].map(([s,n])=>({id:s,n,k:'site',site:s}))},
  {cat:'Walls',items:[['wall','Field wall'],['hedge','Hedgerow']].map(([s,n])=>({id:s,n,k:'site',site:s}))}];
const ASSET=id=>{for(const c of ASSETS)for(const a of c.items)if(a.id===id)return a;return null;};
const BASES=[{t:'hq',n:'HQ (army start)',port:false},{t:'town',n:'Town'},{t:'town',n:'City',city:true},{t:'fortress',n:'Fortress'},{t:'airbase',n:'Airbase'},{t:'town',n:'Port town',port:true},{t:'fortress',n:'Port fortress',port:true}];
const BASE_COL={hq:0xd8463a,town:0x4f8fd8,fortress:0x9aa0a8,airbase:0x5ad0e8};
const ZR=t=>(SIM.ZTYPES[t]||{r:18}).r;
// a prop's look in the editor: the Blender meshes for ruins and the biome homes, a sized block for the rest
const MCOL={brick:0x8a6650,plaster:0x9e9484,conc:0x8e8a82,concdk:0x63605a,wood:0x6a5442,char:0x2a231e,tiles:0x8e5a44,metal:0x6a6e6a,rust:0x8a5636,corr:0x74767a,sand:0x9a8662,rubble:0x6a5442,
  adobe:0xb48a62,adobedk:0x8e6a4a,adobelt:0xcdb89c,log:0x7a5a3e,siding:0x8e2e22,sidingy:0xb88a42,trim:0xd6d4ca,shingle:0x6a625a,snow:0xe8eef4,stone:0x8a8680,paint:0xa8883a,oil:0x34322e,
  tankw:0xc4c0b4,panel:0xd8d8d2,orange:0xc05a1e,glass:0x1c2428,cloth:0x9e8c6a};
const PAKS={ruins:null,homes:null},PGEO={};
function loadPak(name){fetch('mdl/'+name+'.json').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const bs=atob(j.b),u=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u[i]=bs.charCodeAt(i);
  PAKS[name]={h:j.h,buf:u.buffer};if(open)rebuildObjects();}).catch(()=>{});}
function pakGeo(pak,design){const key=pak+design;if(PGEO[key]!==undefined)return PGEO[key];const P=PAKS[pak];if(!P||!P.h.d[design]){return null;}
  const st=P.h.d[design][0],pos=[],col=[];
  for(const cls in st){const e=st[cls],nv=e[2],I=new Int16Array(P.buf,e[0],nv*3),A=new Uint8Array(P.buf,e[1],nv),c=new THREE.Color(MCOL[cls]||0x888888);
    for(let i=0;i<nv;i++){pos.push(I[i*3]/1000,I[i*3+1]/1000,I[i*3+2]/1000);const a=Math.min(1.15,Math.pow(A[i]/255,.75)*1.22);col.push(c.r*a,c.g*a,c.b*a);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  return PGEO[key]=g;}
// ---------- the map ----------
const nxOf=W=>Math.round(W/CELL)+1,bxOf=W=>Math.round(W/BS)+1;
function blank(W,H){return {name:'Untitled map',W,H,hgt:new Float32Array(nxOf(W)*nxOf(H)).fill(H0),bio:new Uint8Array(bxOf(W)*bxOf(H)),zones:[],props:[],forests:[],roads:[],rails:[]};}
function hAt(x,z){const nx=nxOf(M.W),nz=nxOf(M.H),gx=Math.max(0,Math.min(nx-1.001,(x+M.W/2)/CELL)),gz=Math.max(0,Math.min(nz-1.001,(z+M.H/2)/CELL)),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,h=M.hgt;
  return (h[j*nx+i]*(1-fx)+h[j*nx+i+1]*fx)*(1-fz)+(h[(j+1)*nx+i]*(1-fx)+h[(j+1)*nx+i+1]*fx)*fz;}
function bioAt(x,z){const bx=bxOf(M.W),bz=bxOf(M.H),i=Math.max(0,Math.min(bx-1,Math.round((x+M.W/2)/BS))),j=Math.max(0,Math.min(bz-1,Math.round((z+M.H/2)/BS)));return M.bio[j*bx+i];}
const inside=(x,z,pad)=>Math.abs(x)<=M.W/2-(pad||0)&&Math.abs(z)<=M.H/2-(pad||0);
// ---------- undo ----------
function snap(){return {W:M.W,H:M.H,name:M.name,hgt:M.hgt.slice(),bio:M.bio.slice(),o:JSON.stringify({zones:M.zones,props:M.props,forests:M.forests,roads:M.roads,rails:M.rails,trenches:M.trenches,crush:M.crush,spans:M.spans,landforms:M.landforms,extra:M.extra})};}
function restore(s){const o=JSON.parse(s.o);Object.assign(M,{W:s.W,H:s.H,name:s.name,hgt:s.hgt.slice(),bio:s.bio.slice()},o);ST.sel=null;buildTerrain();rebuildObjects();rebuildLines();panel();top();}
function push(){undoS.push(snap());if(undoS.length>30)undoS.shift();redoS.length=0;ST.dirty=true;top();}
function undo(){if(!undoS.length)return;redoS.push(snap());restore(undoS.pop());ST.dirty=true;}
function redo(){if(!redoS.length)return;undoS.push(snap());restore(redoS.pop());ST.dirty=true;}
// ---------- terrain mesh ----------
const C_GRASS=[.36,.47,.23],C_DES=[.79,.66,.45],C_SNOW=[.9,.92,.95],C_ROCK=[.47,.44,.4],C_SAND=[.72,.66,.5],C_BED=[.3,.36,.34];
// the paint blended between the 5 m cells (the game blurs it further), as weights of grass / desert / snow
function bioMix(x,z){const bx=bxOf(M.W),bz=bxOf(M.H),gx=Math.max(0,Math.min(bx-1.001,(x+M.W/2)/BS)),gz=Math.max(0,Math.min(bz-1.001,(z+M.H/2)/BS)),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,w=[0,0,0];
  w[M.bio[j*bx+i]]+=(1-fx)*(1-fz);w[M.bio[j*bx+i+1]]+=fx*(1-fz);w[M.bio[(j+1)*bx+i]]+=(1-fx)*fz;w[M.bio[(j+1)*bx+i+1]]+=fx*fz;return w;}
// the ground colour the battle uses (its pcol, per biome by height), blended by the paint; the photo detail goes on in the shader
function pcol(t,h){if(t===1){if(h<0){const k=Math.min(1,-h/4);return [60-30*k,150-55*k,150-40*k];}if(h>5)return [190,140,96];return [222-h*3,192-h*4,128-h*3];}
  if(t===2){if(h<0){const k=Math.min(1,-h/4);return [70-34*k,118-48*k,138-40*k];}if(h<.75)return [160,170,176];if(h>5)return [246,250,253];return [228-h*3,236-h*3,242-h*2];}
  if(h<0){const k=Math.min(1,-h/4);return [52-20*k,120-40*k,138-30*k];}if(h<.75)return [196,174,120];if(h>5){const k=Math.min(1,(h-5)/4);return [130+40*k,122+38*k,110+40*k];}return [96+h*4,134+h*3,58];}
function tcol(x,z,h,sl,out,o,w){w=w||bioMix(x,z);let r=0,g=0,b=0;for(let t=0;t<3;t++){if(!w[t])continue;const c=pcol(t,h);r+=c[0]*w[t];g+=c[1]*w[t];b+=c[2]*w[t];}
  out[o]=r/255;out[o+1]=g/255;out[o+2]=b/255;}
const TT={};function ttex(f,mean){if(TT[f])return TT[f];const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle=`rgb(${mean.map(v=>Math.round(v*255)).join(',')})`;x.fillRect(0,0,2,2);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;const im=new Image();im.onload=()=>{t.image=im;t.anisotropy=8;t.needsUpdate=true;};im.src='env/terrain/'+f+'_c.jpg';return TT[f]=t;}
let TMAT=null;const TLOOK={value:0};
function terrMat(){if(TMAT)return TMAT;const m=new THREE.MeshLambertMaterial({vertexColors:true});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uLook:TLOOK,tG:{value:ttex('grass_photo',[.407,.406,.242])},tD:{value:ttex('dune',[.638,.52,.37])},tS:{value:ttex('snow',[.836,.841,.844])},tR:{value:ttex('rock',[.392,.379,.322])},tB:{value:ttex('sand',[.579,.506,.395])}});
    sh.vertexShader='attribute vec3 bw;varying vec3 vBw;varying vec3 vEW;varying vec3 vEN;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n  vBw=bw;vEW=(modelMatrix*vec4(transformed,1.0)).xyz;vEN=normalize(objectNormal);');
    sh.fragmentShader='uniform float uLook;uniform sampler2D tG;uniform sampler2D tD;uniform sampler2D tS;uniform sampler2D tR;uniform sampler2D tB;varying vec3 vBw;varying vec3 vEW;varying vec3 vEN;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 uv=vEW.xz/10.0;vec3 g=texture2D(tG,uv).rgb/vec3(.407,.406,.242),dd=texture2D(tD,uv*.55).rgb/vec3(.638,.52,.37),sn=texture2D(tS,uv*.6).rgb/vec3(.836,.841,.844),
     rk=texture2D(tR,uv*.7).rgb/vec3(.392,.379,.322),bs=texture2D(tB,uv*.8).rgb/vec3(.579,.506,.395);
   vec3 d=g*vBw.x+dd*vBw.y+sn*vBw.z;float beach=(1.0-smoothstep(.2,.75,vEW.y))*step(-.4,vEW.y)*(1.0-vBw.z);d=mix(d,bs,beach);
   float sl=1.0-vEN.y;d=mix(d,rk,smoothstep(.12,.32,sl)*(1.0-vBw.z*.6));
   diffuseColor.rgb*=clamp(1.0+(d-1.0)*.95,.35,1.9);
   float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(lu),diffuseColor.rgb,.62)*vec3(1.04,1.0,.84)*.94,uLook);}`);};
  m.customProgramCacheKey=()=>'edTerr';return TMAT=m;}
function buildTerrain(){
  if(terr){scene.remove(terr);terr.geometry.dispose();}
  const nx=nxOf(M.W),nz=nxOf(M.H),N=nx*nz,P=new Float32Array(N*3),Nn=new Float32Array(N*3),C=new Float32Array(N*3),BW=new Float32Array(N*3),I=new Uint32Array((nx-1)*(nz-1)*6);
  let t=0;for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;I[t++]=a;I[t++]=a+nx;I[t++]=a+1;I[t++]=a+1;I[t++]=a+nx;I[t++]=a+nx+1;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('bw',new THREE.BufferAttribute(BW,3));g.setIndex(new THREE.BufferAttribute(I,1));
  terr=new THREE.Mesh(g,terrMat());terr.frustumCulled=false;scene.add(terr);
  updTerrain(0,0,nx-1,nz-1);DIRTY[0]=1e9;DIRTY[1]=-1;g.computeBoundingSphere();
  if(water){scene.remove(water);water.geometry.dispose();}
  water=new THREE.Mesh(new THREE.PlaneGeometry(M.W,M.H).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x2c6f8c,transparent:true,opacity:.72,shininess:80,specular:0x335566,depthWrite:false}));water.position.y=0;water.renderOrder=2;scene.add(water);
  if(border)scene.remove(border);border=new THREE.Group();scene.add(border);
  const bl=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>new THREE.Vector3(a*M.W/2,.2,b*M.H/2));border.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bl),new THREE.LineBasicMaterial({color:0xffd25a})));
  handles=[];for(const [hx,hz] of [[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]){const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xffd25a}));
    m.userData={hx,hz};m.position.set(hx*M.W/2,3,hz*M.H/2);border.add(m);handles.push(m);}
  applyLook();top();}
// rewrite the vertices (positions, normals, colours) of grid rows/cols i0..i1, j0..j1
function updTerrain(i0,j0,i1,j1){const nx=nxOf(M.W),nz=nxOf(M.H),g=terr.geometry,P=g.attributes.position.array,Nn=g.attributes.normal.array,C=g.attributes.color.array,BW=g.attributes.bw.array,h=HG&&HG.length===M.hgt.length?HG:M.hgt;
  i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(nx-1,i1);j1=Math.min(nz-1,j1);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*nx+i,x=-M.W/2+i*CELL,z=-M.H/2+j*CELL,y=h[k];P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;
    const hl=h[j*nx+Math.max(0,i-1)],hr=h[j*nx+Math.min(nx-1,i+1)],hu=h[Math.max(0,j-1)*nx+i],hd=h[Math.min(nz-1,j+1)*nx+i];
    const dx=(hr-hl)/(2*CELL),dz=(hd-hu)/(2*CELL),l=Math.hypot(dx,1,dz);Nn[k*3]=-dx/l;Nn[k*3+1]=1/l;Nn[k*3+2]=-dz/l;const w=bioMix(x,z);BW[k*3]=w[0];BW[k*3+1]=w[1];BW[k*3+2]=w[2];tcol(x,z,y,0,C,k*3,w);}
  DIRTY[0]=Math.min(DIRTY[0],j0);DIRTY[1]=Math.max(DIRTY[1],j1);}
// the rows rewritten since the last frame go to the GPU in one range
const DIRTY=[1e9,-1];
function flushTerrain(){if(!terr||DIRTY[1]<0)return;const nx=nxOf(M.W),g=terr.geometry;for(const a of [g.attributes.position,g.attributes.normal,g.attributes.color,g.attributes.bw]){a.updateRange.offset=DIRTY[0]*nx*3;a.updateRange.count=(DIRTY[1]-DIRTY[0]+1)*nx*3;a.needsUpdate=true;}DIRTY[0]=1e9;DIRTY[1]=-1;}
// ---------- brushes ----------
function brushTerrain(x,z,dt){const r=ST.size,nx=nxOf(M.W),nz=nxOf(M.H),h=M.hgt,i0=Math.floor((x-r+M.W/2)/CELL),i1=Math.ceil((x+r+M.W/2)/CELL),j0=Math.floor((z-r+M.H/2)/CELL),j1=Math.ceil((z+r+M.H/2)/CELL);
  const rate=ST.str*dt,tool=ST.tool,cp=tool==='smooth'?h.slice():null;
  for(let j=Math.max(0,j0);j<=Math.min(nz-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(nx-1,i1);i++){const px=-M.W/2+i*CELL,pz=-M.H/2+j*CELL,d=Math.hypot(px-x,pz-z);if(d>r)continue;
    const f=.5+.5*Math.cos(Math.PI*d/r),k=j*nx+i;let v=h[k];
    if(tool==='raise')v+=8*rate*f;else if(tool==='lower')v-=8*rate*f;
    else if(tool==='smooth'){let s=0,c=0;for(let q=-2;q<=2;q++)for(let p=-2;p<=2;p++){const ii=i+p,jj=j+q;if(ii<0||jj<0||ii>=nx||jj>=nz)continue;s+=cp[jj*nx+ii];c++;}v+=(s/c-v)*Math.min(1,6*rate*f);}
    else{const T=tool==='flatten'?stroke.target:tool==='water'?-3:H0;v+=(T-v)*Math.min(1,5*rate*f);}
    h[k]=Math.max(-8,Math.min(40,v));}
  updTerrain(i0-1,j0-1,i1+1,j1+1);}
function brushPaint(x,z){const r=ST.size,bx=bxOf(M.W),bz=bxOf(M.H);let any=false;
  for(let j=Math.max(0,Math.floor((z-r+M.H/2)/BS));j<=Math.min(bz-1,Math.ceil((z+r+M.H/2)/BS));j++)for(let i=Math.max(0,Math.floor((x-r+M.W/2)/BS));i<=Math.min(bx-1,Math.ceil((x+r+M.W/2)/BS));i++){
    const px=-M.W/2+i*BS,pz=-M.H/2+j*BS,d=Math.hypot(px-x,pz-z);if(d>r)continue;M.bio[j*bx+i]=ST.paint;any=true;}
  if(any)updTerrain(Math.floor((x-r+M.W/2)/CELL)-2,Math.floor((z-r+M.H/2)/CELL)-2,Math.ceil((x+r+M.W/2)/CELL)+2,Math.ceil((z+r+M.H/2)/CELL)+2);}
// ---------- the camera, picking ----------
function placeCam(){const cp=Math.cos(V.pitch),sp=Math.sin(V.pitch);const gy=Math.max(0,inside(V.tx,V.tz)?hAt(V.tx,V.tz):0);
  cam.position.set(V.tx+Math.sin(V.yaw)*cp*V.d,gy+sp*V.d,V.tz+Math.cos(V.yaw)*cp*V.d);cam.lookAt(V.tx,gy,V.tz);}
const RC=new THREE.Raycaster(),NDC=new THREE.Vector2();
function pick(mx,my){const r=cv.getBoundingClientRect();NDC.set((mx-r.left)/r.width*2-1,-(my-r.top)/r.height*2+1);RC.setFromCamera(NDC,cam);const o=RC.ray.origin,d=RC.ray.direction;
  let prev=0,hit=null;for(let t=1;t<6000;t+=t<200?1.5:t<800?3:6){const x=o.x+d.x*t,z=o.z+d.z*t,y=o.y+d.y*t;if(!inside(x,z)){if(y<-10)break;prev=t;continue;}if(y<=hAt(x,z)){hit=[prev,t];break;}prev=t;}
  if(hit){let [a,b]=hit;for(let k=0;k<10;k++){const m=(a+b)/2,x=o.x+d.x*m,z=o.z+d.z*m;if(o.y+d.y*m<=hAt(x,z))b=m;else a=m;}const x=o.x+d.x*b,z=o.z+d.z*b;return {x,z,y:hAt(x,z),in:true};}
  if(d.y<0){const t=-o.y/d.y;return {x:o.x+d.x*t,z:o.z+d.z*t,y:0,in:false};}return null;}
// ---------- objects ----------
const LBL=[];
function label(txt,x,y,z,cls){const el=document.createElement('div');el.className='edTag '+(cls||'');el.textContent=txt;$('#edTags').appendChild(el);LBL.push({el,x,y,z});}
const HOME_D={adobe:['adobe1','adobe2','adobe3','adobe4'],whome:['cabin','nordic','aframe','colhut']},HOME_ONE={pumpjack:'pj',derrick:'derrick',oiltanks:'oiltanks'};
const homeDesign=q=>q.k!=='site'?null:HOME_D[q.site]?HOME_D[q.site][Math.floor((q.v||0)*997)%4]:HOME_ONE[q.site]||null;
// what a prop is called on the panel
function propName(q){const a=q.aid&&ASSET(q.aid);if(a)return a.n;if(q.k==='ruin')return RUIN_NAMES[Math.floor((q.v||0)*997)%10];if(q.k==='story')return 'Starfall scenery ('+q.site+')';
  const d=homeDesign(q);for(const c of ASSETS)for(const x of c.items)if(q.k==='site'?(x.site===q.site&&(!x.design||x.design===d)):x.k===q.k)return x.n;return q.site||q.k;}
const GEOC={};const gc=(k,f)=>GEOC[k]||(GEOC[k]=f());
function propMesh(q,a){const g=new THREE.Group(),K=q.k==='site'?SITEK()[q.site]||{w:6,d:6,h:3}:q.k==='story'?{w:Math.max(2,(q.r||1.5)*2),d:Math.max(2,(q.r||1.5)*2),h:2.2}:null;
  let geo=null;if(q.k==='ruin'){const des=RUIN_D[Math.floor((q.v||0)*997)%10];geo=pakGeo('ruins',des);}else{const des=a&&a.design||homeDesign(q);if(des)geo=pakGeo('homes',des);}
  if(geo){const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));g.add(m);return g;}
  const L=c=>new THREE.MeshLambertMaterial({color:c});
  if(q.k==='rocks'||q.k==='boulders'){for(let i=0;i<(q.k==='rocks'?5:3);i++){const r=1.4+((i*37)%10)/10*1.6,m=new THREE.Mesh(gc('rk'+i,()=>new THREE.DodecahedronGeometry(r,0)),L(0x8a8478));m.position.set(Math.cos(i*2.1)*(i?2:0),r*.5,Math.sin(i*2.1)*(i?2:0));g.add(m);}return g;}
  if(q.k==='farm'){const cols=(q.v!=null?q.v:.5)<.5?2:3,pw=12,pd=9.5,gap=1.5,BW=cols*pw+(cols-1)*gap,FC=[0x6f8a3a,0xa8a04a,0x5c7a30,0x8a6a40,0x9a9a52];
    for(let ci=0;ci<cols;ci++)for(let ri=0;ri<2;ri++){const f=new THREE.Mesh(gc('fld',()=>new THREE.BoxGeometry(pw,.25,pd)),L(FC[(ci*2+ri+Math.round((q.v||0)*10))%5]));f.position.set(-BW/2+pw/2+ci*(pw+gap),.15,7+pd/2+ri*(pd+gap));g.add(f);}
    for(const [lx,lz,w,h,d,c] of [[-1.6,-1.2,2.4,2,2,0xb07040],[2,.2,2.6,2.2,3,0xa0261e],[3.6,-2.6,1.2,3.4,1.2,0x969ca0],[-4.4,2.2,.8,4,.8,0x7c8084]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),L(c));m.position.set(lx,h/2,lz);g.add(m);}
    return g;}
  if(q.k==='wreck'){const m=new THREE.Mesh(new THREE.BoxGeometry(5.5,1.8,3),L(0x3a3632));m.position.y=.9;g.add(m);return g;}
  if(q.k==='bunker'){const m=new THREE.Mesh(new THREE.BoxGeometry(5,2.2,5),L(0x8e8a82));m.position.y=1.1;g.add(m);return g;}
  const w=K.w,d=K.d,h=Math.min(K.h,K.topple?K.h:K.h),col=/wall|hedge/.test(q.site)?(q.site==='hedge'?0x3e5a2a:0x9a9384):K.oil?0x6a4c2e:K.gar?0x7a8c6a:0x8a8e86;
  if(K.topple){for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const m=new THREE.Mesh(new THREE.BoxGeometry(.4,h,.4),L(0x5a5c5a));m.position.set(sx*w*.25,h/2,sz*d*.25);g.add(m);}const t=new THREE.Mesh(new THREE.BoxGeometry(w*.6,1,d*.6),L(col));t.position.y=h;g.add(t);return g;}
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),L(col));m.position.y=h/2;g.add(m);return g;}
let OG=new WeakMap();
function rebuildObjects(){if(!scene)return;OG=new WeakMap();if(objRoot){scene.remove(objRoot);const keep=new Set(Object.values(PGEO).concat(Object.values(GEOC)));objRoot.traverse(o=>{if(o.geometry&&!keep.has(o.geometry))o.geometry.dispose();});}
  objRoot=new THREE.Group();scene.add(objRoot);for(const l of LBL)l.el.remove();LBL.length=0;
  for(const z of M.zones){const g=new THREE.Group(),r=ZR(z.type),c=BASE_COL[z.type]||0xffffff,y=Math.max(0,hAt(z.x,z.z));g.position.set(z.x,y,z.z);
    if(LOOK.on){zoneGame(z,g,y);if(ST.sel&&ST.sel.o===z)selRing(g,r+6,.5);objRoot.add(g);OG.set(z,{g});continue;}
    const ring=new THREE.Mesh(new THREE.RingGeometry(r-1.2,r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9,depthTest:false}));ring.position.y=.4;ring.renderOrder=5;g.add(ring);
    const pad=new THREE.Mesh(new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.18,depthWrite:false}));pad.position.y=.3;g.add(pad);
    const hq=z.type==='hq',hgt=hq?9:z.type==='fortress'?6:z.type==='airbase'?3:5;const b=new THREE.Mesh(new THREE.CylinderGeometry(hq?3:2.4,hq?4:3,hgt,z.type==='fortress'?8:6),new THREE.MeshLambertMaterial({color:c}));b.position.y=hgt/2;g.add(b);
    if(z.type==='airbase'){const rw=new THREE.Mesh(new THREE.BoxGeometry(r*1.8,.3,5),new THREE.MeshLambertMaterial({color:0x3a3c3e}));rw.position.y=.4;g.add(rw);}
    if(ST.sel&&ST.sel.o===z){const s=new THREE.Mesh(new THREE.RingGeometry(r+1,r+2.4,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=.5;s.renderOrder=6;g.add(s);}
    objRoot.add(g);label(z.name+(z.type==='hq'?' · HQ':z.city?' · City':'')+(z.port?' · Port':''),z.x,y+12,z.z,'b_'+z.type);OG.set(z,{g,l:LBL[LBL.length-1]});}
  for(const f of M.forests){const g=new THREE.Group();g.position.set(f.x,0,f.z);
    if(LOOK.on){forestGame(f,g);if(ST.sel&&ST.sel.o===f)selRing(g,f.r,Math.max(0,hAt(f.x,f.z))+.7);objRoot.add(g);OG.set(f,{g});continue;}
    const disc=new THREE.Mesh(new THREE.CircleGeometry(f.r,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2f6a2a,transparent:true,opacity:.35,depthWrite:false}));disc.position.y=Math.max(0,hAt(f.x,f.z))+.5;g.add(disc);
    const n=Math.min(40,Math.round(f.r*f.r/40));for(let i=0;i<n;i++){const a=i*2.39996,rr=f.r*.92*Math.sqrt((i+.5)/n),x=Math.cos(a)*rr,z=Math.sin(a)*rr,t=new THREE.Mesh(new THREE.ConeGeometry(1.6,5.5,6),new THREE.MeshLambertMaterial({color:0x2d4f22}));
      t.position.set(x,hAt(f.x+x,f.z+z)+2.75,z);g.add(t);}
    if(ST.sel&&ST.sel.o===f){const s=new THREE.Mesh(new THREE.RingGeometry(f.r,f.r+1.6,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=disc.position.y+.2;s.renderOrder=6;g.add(s);}
    objRoot.add(g);OG.set(f,{g});}
  for(const q of M.props){const a=q.aid?ASSET(q.aid):null,g=propMesh(q,a);g.position.set(q.x,hAt(q.x,q.z)-.05,q.z);g.rotation.y=-(q.rot||0);
    if(ST.sel&&ST.sel.o===q){const r=propR(q)+1.5,s=new THREE.Mesh(new THREE.RingGeometry(r,r+1.2,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=.6;s.renderOrder=6;g.add(s);}
    objRoot.add(g);OG.set(q,{g});}
  // a frozen map's trenches
  for(const t of M.trenches||[]){const m=ribbon([t.a,t.b],t.w||3,0x4a3a2a,.1);if(m)objRoot.add(m);}
  if(LOOK.on)objRoot.add(rocksGame());}
function selRing(g,r,y){const s=new THREE.Mesh(new THREE.RingGeometry(r,r+1.4,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=y;s.renderOrder=6;g.add(s);}
function propR(q){if(q.k==='farm')return 14;if(q.k==='site'){const K=SITEK()[q.site];return K?Math.max(K.w,K.d)/2:4;}return q.k==='rocks'?5:q.k==='ruin'?5:4;}
// ---------- roads and railways ----------
function crPts(P,closed){if(P.length<2)return P.slice();const out=[],n=P.length,get=i=>P[Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<n-1;i++){const p0=i===0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:get(i-1),p1=get(i),p2=get(i+1),p3=i+2<n?get(i+2):[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]];
    const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),m=Math.max(2,Math.ceil(L/4));
    const t01=Math.pow(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),.5)||1,t12=Math.pow(L,.5)||1,t23=Math.pow(Math.hypot(p3[0]-p2[0],p3[1]-p2[1]),.5)||1;
    const m1=[0,1].map(c=>(p2[c]-p1[c]+t12*((p1[c]-p0[c])/t01-(p2[c]-p0[c])/(t01+t12)))),m2=[0,1].map(c=>(p2[c]-p1[c]+t12*((p3[c]-p2[c])/t23-(p3[c]-p1[c])/(t12+t23))));
    for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,c=-2*t3+3*t2,d=t3-t2;out.push([a*p1[0]+b*m1[0]+c*p2[0]+d*m2[0],a*p1[1]+b*m1[1]+c*p2[1]+d*m2[1]]);}}
  out.push(P[n-1].slice());return out;}
function straightPts(P){const out=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(L/4));for(let k=0;k<m;k++)out.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]);}
  if(P.length)out.push(P[P.length-1].slice());return out;}
const linePts=(ctl,mode)=>mode==='straight'?straightPts(ctl):crPts(ctl);
function ribbon(pts,w,col,lift){if(pts.length<2)return null;const P=[],I=[];
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2,[x,z]=pts[i];
    for(const s of [-1,1]){const px=x+nx*s,pz=z+nz*s;P.push(px,Math.max(.15,hAt(px,pz))+lift,pz);}if(i)I.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.renderOrder=3;return m;}
// ---------- (26.86) ROADS AND RAILWAYS, drawn exactly as the battle draws them ----------
// A line is {ctl (its control points), mode (curved / straight), el (each point's height above the ground there: + an overpass,
// - a tunnel, 0 on the ground), type (road: dirt / road / highway), att (the base each end is attached to, by zone key), st (a
// railway's stations: x, z, side), pts and py (worked out here: the points along it and their heights, null on the ground)}.
// Roads are the battle's highway kit (cast-concrete carriageway, steel kerbs, amber dashes, reflector posts), the highway twice as
// wide with lane lines, the dirt track packed earth; railways ballast, sleepers and rails. A line high enough to pass under becomes
// an overpass (a deck on piers), one deep enough a tunnel (a concrete portal at each mouth; the tunnel itself is shown as a ghost);
// in between the battle grades the ground to it (embankments, cuttings), which Game look shows.
const RHW={dirt:2.3,road:3.1,highway:6.2,rail:1.3};
const RTYPES=[['dirt','Dirt track'],['road','Road'],['highway','Highway']];
const LMETA=new WeakMap();
const isRail=r=>M.rails.includes(r);
function crPtsM(P){const out=[],si=[],tt=[],n=P.length,get=i=>P[Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<n-1;i++){const p0=i===0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:get(i-1),p1=get(i),p2=get(i+1),p3=i+2<n?get(i+2):[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]];
    const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),m=Math.max(2,Math.ceil(L/4));
    const t01=Math.pow(Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),.5)||1,t12=Math.pow(L,.5)||1,t23=Math.pow(Math.hypot(p3[0]-p2[0],p3[1]-p2[1]),.5)||1;
    const m1=[0,1].map(c=>(p2[c]-p1[c]+t12*((p1[c]-p0[c])/t01-(p2[c]-p0[c])/(t01+t12)))),m2=[0,1].map(c=>(p2[c]-p1[c]+t12*((p3[c]-p2[c])/t23-(p3[c]-p1[c])/(t12+t23))));
    for(let k=0;k<m;k++){const t=k/m,t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,c=-2*t3+3*t2,d=t3-t2;out.push([a*p1[0]+b*m1[0]+c*p2[0]+d*m2[0],a*p1[1]+b*m1[1]+c*p2[1]+d*m2[1]]);si.push(i);tt.push(t);}}
  out.push(P[n-1].slice());si.push(Math.max(0,n-2));tt.push(1);return {out,si,tt};}
function stPtsM(P){const out=[],si=[],tt=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(L/4));
    for(let k=0;k<m;k++){out.push([a[0]+(b[0]-a[0])*k/m,a[1]+(b[1]-a[1])*k/m]);si.push(i);tt.push(k/m);}}out.push(P[P.length-1].slice());si.push(Math.max(0,P.length-2));tt.push(1);return {out,si,tt};}
// the points along a line and their heights (anchors: the ground at a 0 point, ground + el elsewhere; straight between anchors)
function lineBuild(r){const ctl=r.ctl;if(!ctl||ctl.length<2)return;if(!r.el||r.el.length!==ctl.length)r.el=ctl.map((_,i)=>r.el&&r.el[i]||0);
  const R=r.mode==='straight'?stPtsM(ctl):crPtsM(ctl),el=r.el,anchor=i=>Math.max(0,hAt(ctl[i][0],ctl[i][1]))+el[i];
  r.pts=R.out.map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10]);
  r.py=el.some(v=>v)?R.out.map((p,k)=>{const i=R.si[k];if(!el[i]&&!el[i+1])return null;return Math.round((anchor(i)+(anchor(i+1)-anchor(i))*R.tt[k])*100)/100;}):null;
  LMETA.set(r,{si:R.si,tt:R.tt});
  if(r.st){const c=lineCum(r.pts);r.st=r.st.filter(q=>q).map(q=>{const pr=projLine(r.pts,c,q.x,q.z);return {x:Math.round(pr.x*10)/10,z:Math.round(pr.z*10)/10,side:q.side||1,s:Math.round(pr.s*10)/10};});}}
function lineCum(P){const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return c;}
function projLine(P,c,x,z){let bd=1e9,b=null;for(let i=1;i<P.length;i++){const a=P[i-1],q=P[i],dx=q[0]-a[0],dz=q[1]-a[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(px-x,pz-z);
    if(d<bd){bd=d;b={x:px,z:pz,d,s:c[i-1]+Math.sqrt(l2)*t,i:i-1,t,ang:Math.atan2(dz,dx)};}}return b;}
// a frozen game map's line is a dense chain of points: a few control points carry the same curve (Douglas-Peucker, 1.5 m)
function rdp(P,tol){if(P.length<3)return P.map(p=>p.slice());const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const st=[[0,P.length-1]];
  const sd=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2));return Math.hypot(a[0]+dx*t-p[0],a[1]+dz*t-p[1]);};
  while(st.length){const [a,b]=st.pop();let md=0,mi=-1;for(let i=a+1;i<b;i++){const d=sd(P[i],P[a],P[b]);if(d>md){md=d;mi=i;}}if(md>tol&&mi>0){keep[mi]=1;st.push([a,mi],[mi,b]);}}
  return P.filter((_,i)=>keep[i]).map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10]);}
function lineNormalize(r){if(!r.pts&&!r.ctl)return;if(!r.ctl||r.ctl.length<2||(r.pts&&r.ctl.length>8&&r.ctl.length>=r.pts.length*.5)){r.ctl=rdp(r.pts,1.5);r.mode='curved';r.el=null;}
  if(!r.att)r.att=[null,null];lineBuild(r);}
// the shown ground: the editor's own, or (Game look) graded the way the battle grades it
let HG=null;
function hD(x,z){if(!HG)return hAt(x,z);const nx=nxOf(M.W),nz=nxOf(M.H),gx=Math.max(0,Math.min(nx-1.001,(x+M.W/2)/CELL)),gz=Math.max(0,Math.min(nz-1.001,(z+M.H/2)/CELL)),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,h=HG;
  return (h[j*nx+i]*(1-fx)+h[j*nx+i+1]*fx)*(1-fz)+(h[(j+1)*nx+i]*(1-fx)+h[(j+1)*nx+i+1]*fx)*fz;}
const drape=(x,z)=>Math.max(hD(x,z),hD(x+.7,z),hD(x-.7,z),hD(x,z+.7),hD(x,z-.7),0)+.08;
// samples every 1.5 m: x, z, heading, height (drawn), tunnel / deck flags
function lineSamples(r){const P=r.pts,Y=r.py,c=lineCum(P),L=c[c.length-1],out=[];
  for(let s=0;;s=Math.min(L,s+1.5)){let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=s)lo=m;else hi=m;}const a=P[lo],b=P[hi],t=(s-c[lo])/((c[hi]-c[lo])||1),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
    let y=null;if(Y&&(Y[lo]!=null||Y[hi]!=null)){const ya=Y[lo]!=null?Y[lo]:Math.max(0,hAt(a[0],a[1])),yb=Y[hi]!=null?Y[hi]:Math.max(0,hAt(b[0],b[1]));y=ya+(yb-ya)*t;}
    const g=hAt(x,z),deck=y!=null&&y-g>SIM.EDS_CLR,tun=y!=null&&y-g< -SIM.EDS_TUN;out.push({x,z,ang,s,y,deck,tun,g});if(s>=L)break;}
  // a stretch on the ground that crosses water: the battle's high bridge (deck at highBridge.deck, ramps over highBridge.ramp m)
  if(out.some(q=>q.y==null&&q.g<.05)){const HB=SIM.BALANCE.highBridge,n=out.length,dw=new Float32Array(n).fill(1e9);
    for(let k=0;k<n;k++)if(out[k].y==null&&out[k].g<.05)dw[k]=0;for(let k=1;k<n;k++)dw[k]=Math.min(dw[k],dw[k-1]+1.5);for(let k=n-2;k>=0;k--)dw[k]=Math.min(dw[k],dw[k+1]+1.5);
    for(let k=0;k<n;k++){const q=out[k];if(q.y!=null||dw[k]>HB.ramp)continue;const gg=Math.max(0,q.g);q.y=gg+(HB.deck-gg)*(1-dw[k]/HB.ramp);q.deck=q.y-q.g>2.5;}}
  return out;}
// ---- materials ----
const LT={};function lineTex(){if(LT.ok)return LT;LT.ok=1;const TL=new THREE.TextureLoader();
  const ld=f=>{const t=TL.load(f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
  LT.conc=new THREE.MeshPhongMaterial({color:0xffffff,map:ld('env/apron/apron_c.jpg'),shininess:6,specular:0x111111,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
  LT.concFallback=new THREE.MeshLambertMaterial({color:0x8a8882,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
  LT.kerb=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const cvT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  LT.dirt=new THREE.MeshLambertMaterial({map:cvT(64,128,(c,w,h)=>{c.fillStyle='#7a6648';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=r();c.fillStyle=`rgba(${v<.5?30:200},${v<.5?24:180},${v<.5?16:140},${.05+r()*.1})`;c.fillRect(r()*w,r()*h,1+r()*2.5,1+r()*2.5);}
    for(const x of [w*.3,w*.7]){c.fillStyle='rgba(20,14,8,.16)';c.fillRect(x-4,0,8,h);}c.fillStyle='rgba(96,120,60,.22)';c.fillRect(w*.46,0,w*.08,h);
    const img=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,w-1-x)/(w*.2);img.data[(y*w+x)*4+3]=Math.max(0,Math.min(1,e+(r()-.5)*.4))*255|0;}c.putImageData(img,0,0);}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4});
  LT.bed=new THREE.MeshLambertMaterial({map:cvT(64,64,(c,w,h)=>{c.fillStyle='#7c766c';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const g=80+r()*110|0;c.fillStyle=`rgb(${g},${g-4},${g-10})`;c.beginPath();c.ellipse(r()*w,r()*h,.8+r()*1.6,.6+r()*1.1,r()*3,0,6.3);c.fill();}
    const img=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,w-1-x)/(w*.12);img.data[(y*w+x)*4+3]=Math.max(0,Math.min(1,e+(r()-.5)*.4))*255|0;}c.putImageData(img,0,0);}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2.5,polygonOffsetUnits:-4});
  LT.amber=new THREE.MeshLambertMaterial({color:0xd9ad2b,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10});LT.white=new THREE.MeshLambertMaterial({color:0xe8e6de,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10});
  LT.sleeper=new THREE.MeshLambertMaterial({color:0x4a3a2c});LT.steel=new THREE.MeshLambertMaterial({color:0x9aa0a6});LT.post=new THREE.MeshLambertMaterial({vertexColors:true});
  LT.slab=new THREE.MeshLambertMaterial({color:0x8e8b84,side:THREE.DoubleSide});LT.dark=new THREE.MeshBasicMaterial({color:0x07080a,side:THREE.DoubleSide});
  LT.ghost=new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:.32,depthTest:false,side:THREE.DoubleSide});
  LT.sel=new THREE.MeshBasicMaterial({color:0xffe060,transparent:true,opacity:.3,depthTest:false,side:THREE.DoubleSide});
  LT.plat=new THREE.MeshLambertMaterial({color:0xa8a49a});LT.earth=new THREE.MeshLambertMaterial({color:0x7a6a50,side:THREE.DoubleSide});LT.canopy=new THREE.MeshLambertMaterial({color:0x5a6066});
  return LT;}
function stripGeo(S,w,yf,off,uvK){const P=[],U=[],I=[];let acc=0;
  for(let k=0;k<S.length;k++){const q=S[k];if(k)acc+=Math.hypot(q.x-S[k-1].x,q.z-S[k-1].z);const nx=-Math.sin(q.ang),nz=Math.cos(q.ang),y=yf(q);
    for(const sd of [-1,1]){const o=(off||0)+sd*w/2,x=q.x+nx*o,z=q.z+nz*o;P.push(x,y,z);U.push(uvK?x/uvK:(sd<0?0:1),uvK?z/uvK:acc/6);}if(k){const a=(k-1)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
const IG={};const ig=(k,f)=>IG[k]||(IG[k]=f());
function instM(geo,mat,list){if(!list.length)return null;const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((M4,i)=>m.setMatrixAt(i,M4));m.instanceMatrix.needsUpdate=true;return m;}
const _m4=(x,y,z,ry,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(sx,sy,sz));
// runs of samples of one kind: 'g' on or near the ground, 'd' deck, 't' tunnel
function runsOf(S){const out=[];let cur=null;for(const q of S){const k=q.tun?'t':q.deck?'d':'g';if(!cur||cur.k!==k){const prev=cur?cur.S[cur.S.length-1]:null;cur={k,S:prev?[prev]:[]};out.push(cur);}cur.S.push(q);}return out;}
function lineGroup(r){const T=lineTex(),g=new THREE.Group(),rail=isRail(r),type=rail?'rail':(r.type||'road'),hw=RHW[type],S=lineSamples(r),sel=ST.sel&&ST.sel.o===r;
  const dashes=[],lanes=[],posts=[],sleepers=[],piers=[],KP=[],KC=[];
  for(const run of runsOf(S)){const R=run.S;if(R.length<2)continue;
    if(run.k==='t'){const m=new THREE.Mesh(stripGeo(R,hw*2,q=>(q.y!=null?q.y:q.g)+.1),T.ghost);m.renderOrder=8;g.add(m);continue;}
    const yfl=q=>q.y!=null?q.y+.08:drape(q.x,q.z);
    // the editor's own ground is not graded: an embankment shows as earth sides down to it (Game look grades it like the battle)
    if(!HG&&run.k==='g'&&R.some(q=>q.y!=null&&q.y-q.g>.3)){const SK=[],W=(rail?2.6:type==='highway'?12.4:type==='dirt'?4.6:6.2)/2+.3;
      for(let k=1;k<R.length;k++){const a=R[k-1],b=R[k];if(a.y==null||b.y==null||a.y-a.g<.3&&b.y-b.g<.3)continue;
        for(const sd of [-1,1]){const na=[-Math.sin(a.ang)*sd*W,Math.cos(a.ang)*sd*W],nb=[-Math.sin(b.ang)*sd*W,Math.cos(b.ang)*sd*W],ax=a.x+na[0],az=a.z+na[1],bx=b.x+nb[0],bz=b.z+nb[1],ga=hAt(ax,az),gb=hAt(bx,bz);
          SK.push(ax,a.y,az,bx,b.y,bz,bx,gb,bz,ax,a.y,az,bx,gb,bz,ax,ga,az);}}
      if(SK.length){const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(SK,3));sg.computeVertexNormals();g.add(new THREE.Mesh(sg,T.earth));}}
    if(rail){const bed=new THREE.Mesh(stripGeo(R,2.6,q=>yfl(q)+.02),T.bed);bed.renderOrder=-3;g.add(bed);
      let acc=0;for(let k=1;k<R.length;k++){acc+=1.5;const q=R[k];sleepers.push(_m4(q.x,yfl(q)+.12,q.z,-q.ang+Math.PI/2,2.4,.14,.26));}
      for(const o of [-.72,.72]){const m=new THREE.Mesh(stripGeo(R,.1,q=>yfl(q)+.27,o),T.steel);g.add(m);}}
    else if(type==='dirt'){const m=new THREE.Mesh(stripGeo(R,4.6,q=>yfl(q)-.03),T.dirt);m.renderOrder=-3;g.add(m);}
    else{const W=type==='highway'?12.4:6.2,m=new THREE.Mesh(stripGeo(R,W,yfl,0,6),T.conc);m.receiveShadow=true;g.add(m);
      // kerbs: a low steel lip on both edges
      for(const sd of [-1,1])for(let k=1;k<R.length;k++){const a=R[k-1],b=R[k],na=[-Math.sin(a.ang),Math.cos(a.ang)],nb=[-Math.sin(b.ang),Math.cos(b.ang)],ya=yfl(a),yb=yfl(b),o1=sd*W/2,o2=sd*(W/2+.28),h=.13;
        const A1=[a.x+na[0]*o1,ya,a.z+na[1]*o1],B1=[b.x+nb[0]*o1,yb,b.z+nb[1]*o1],A2=[a.x+na[0]*o2,ya,a.z+na[1]*o2],B2=[b.x+nb[0]*o2,yb,b.z+nb[1]*o2],up=p=>[p[0],p[1]+h,p[2]];
        const quad=(p1,p2,p3,p4,c)=>{KP.push(...p1,...p2,...p3,...p1,...p3,...p4);for(let t=0;t<6;t++)KC.push(...c);};quad(up(A1),up(B1),up(B2),up(A2),[.62,.6,.55]);quad(A1,B1,up(B1),up(A1),[.42,.43,.42]);quad(A2,B2,up(B2),up(A2),[.42,.43,.42]);}
      for(let k=2;k<R.length;k+=4){const q=R[k],y=yfl(q)+.1,nx=-Math.sin(q.ang),nz=Math.cos(q.ang);
        if(type==='highway'){for(const o of [-.22,.22])dashes.push(_m4(q.x+nx*o,y,q.z+nz*o,-q.ang+Math.PI/2,1,1,1));for(const o of [-3.1,3.1])lanes.push(_m4(q.x+nx*o,y,q.z+nz*o,-q.ang+Math.PI/2,1,1,1));}
        else dashes.push(_m4(q.x,y,q.z,-q.ang+Math.PI/2,1,1,1));
        for(const sd of [-1,1])posts.push(_m4(q.x+nx*sd*(W/2+.25),yfl(q)-.03,q.z+nz*sd*(W/2+.25),0,1,1,1));}}
    if(sel){const m=new THREE.Mesh(stripGeo(R,(rail?2.6:type==='highway'?12.4:type==='dirt'?4.6:6.2)+1.4,q=>yfl(q)+.2),T.sel);m.renderOrder=9;g.add(m);}
    // a deck: slab sides, parapets, underside, piers
    if(run.k==='d'){const W=(rail?2.4:type==='highway'?6.2:type==='dirt'?2.6:3.1)+.5,PC=[],side=(off,y0,y1)=>{for(let k=1;k<R.length;k++){const a=R[k-1],b=R[k],na=[-Math.sin(a.ang),Math.cos(a.ang)],nb=[-Math.sin(b.ang),Math.cos(b.ang)];
          const A=[a.x+na[0]*off,0,a.z+na[1]*off],Bq=[b.x+nb[0]*off,0,b.z+nb[1]*off];PC.push(A[0],y0(a),A[2],Bq[0],y0(b),Bq[2],Bq[0],y1(b),Bq[2],A[0],y0(a),A[2],Bq[0],y1(b),Bq[2],A[0],y1(a),A[2]);}};
      for(const sd of [-1,1]){side(sd*W,q=>q.y-1.1,q=>q.y+.02);side(sd*W,q=>q.y+.02,q=>q.y+.95);side(sd*(W-.3),q=>q.y+.02,q=>q.y+.95);}
      for(let k=1;k<R.length;k++){const a=R[k-1],b=R[k],na=[-Math.sin(a.ang),Math.cos(a.ang)],nb=[-Math.sin(b.ang),Math.cos(b.ang)],ya=a.y-1.1,yb=b.y-1.1;
        PC.push(a.x-na[0]*W,ya,a.z-na[1]*W,a.x+na[0]*W,ya,a.z+na[1]*W,b.x+nb[0]*W,yb,b.z+nb[1]*W,a.x-na[0]*W,ya,a.z-na[1]*W,b.x+nb[0]*W,yb,b.z+nb[1]*W,b.x-nb[0]*W,yb,b.z-nb[1]*W);}
      const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(PC,3));gg.computeVertexNormals();g.add(new THREE.Mesh(gg,T.slab));
      let acc=7;for(let k=1;k<R.length;k++){acc+=1.5;if(acc<14)continue;acc=0;const q=R[k],gr=Math.max(-3,hD(q.x,q.z));if(q.y-1.1-gr<1)continue;const nx=-Math.sin(q.ang),nz=Math.cos(q.ang);
        for(const o of (W>5?[-W*.55,W*.55]:[0]))piers.push(_m4(q.x+nx*o,gr-.5,q.z+nz*o,0,1,q.y-1.1-gr+.5,1));}}}
  // tunnel mouths
  for(let k=1;k<S.length;k++)if(S[k].tun!==S[k-1].tun){const inq=S[k].tun?S[k]:S[k-1],out=S[k].tun?S[k-1]:S[k],ang=Math.atan2(out.z-inq.z,out.x-inq.x);g.add(portal(inq.x,inq.y,inq.z,ang,hw+.6));}
  const add=m=>{if(m)g.add(m);};
  const dg=ig('dash',()=>new THREE.PlaneGeometry(.16,2.2).rotateX(-Math.PI/2));add(instM(dg,T.amber,dashes));add(instM(dg,T.white,lanes));
  add(instM(ig('post',()=>{const a=new THREE.CylinderGeometry(.05,.05,.75,6).translate(0,.375,0),c=new THREE.BoxGeometry(.11,.12,.11).translate(0,.62,0),n=a.attributes.position.count+c.attributes.position.count;
    const gm=new THREE.BufferGeometry(),P=[],C=[];for(const [geo,col] of [[a,[.13,.13,.14]],[c,[.91,.9,.87]]]){const q=geo.toNonIndexed().attributes.position.array;for(let i=0;i<q.length;i++)P.push(q[i]);for(let i=0;i<q.length/3;i++)C.push(...col);}void n;
    gm.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gm.setAttribute('color',new THREE.Float32BufferAttribute(C,3));gm.computeVertexNormals();return gm;}),T.post,posts));
  add(instM(ig('slp',()=>new THREE.BoxGeometry(1,1,1)),T.sleeper,sleepers));add(instM(ig('pier',()=>new THREE.CylinderGeometry(.75,.9,1,10).translate(0,.5,0)),T.slab,piers));
  if(KP.length){const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(KP,3));kg.setAttribute('color',new THREE.Float32BufferAttribute(KC,3));kg.computeVertexNormals();g.add(new THREE.Mesh(kg,T.kerb));}
  // stations
  for(const [i,q] of (r.st||[]).entries()){const pr=projLine(r.pts,lineCum(r.pts),q.x,q.z);if(!pr)continue;const y=Math.max(0,hD(q.x,q.z)),sg=new THREE.Group();sg.position.set(pr.x,y,pr.z);sg.rotation.y=-pr.ang;
    const pl=new THREE.Mesh(ig('plat',()=>new THREE.BoxGeometry(18,1,3.4).translate(0,.5,0)),T.plat);pl.position.z=(q.side||1)*3.4;sg.add(pl);
    const cn=new THREE.Mesh(ig('can',()=>new THREE.BoxGeometry(12,.3,3.8).translate(0,4,0)),T.canopy);cn.position.z=(q.side||1)*3.6;sg.add(cn);
    for(const x of [-5,0,5]){const p=new THREE.Mesh(ig('cpost',()=>new THREE.BoxGeometry(.25,3,.25).translate(0,2.5,0)),T.canopy);p.position.set(x,0,(q.side||1)*4.8);sg.add(p);}
    if(sel&&ST.stn===i){const s=new THREE.Mesh(new THREE.RingGeometry(10,11.2,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=.6;s.renderOrder=9;sg.add(s);}
    g.add(sg);}
  // control points of the selected line
  if(sel&&!draw){const hs=new THREE.SphereGeometry(1,12,8);r.ctl.forEach((p,i)=>{const y=(r.el[i]?Math.max(0,hAt(p[0],p[1]))+r.el[i]:Math.max(0,hD(p[0],p[1])))+1.4,att=r.att&&((i===0&&r.att[0])||(i===r.ctl.length-1&&r.att[1]));
      const m=new THREE.Mesh(hs,new THREE.MeshBasicMaterial({color:ST.pt===i?0xff9a30:att?0x5ab0ff:0xffffff,depthTest:false}));m.position.set(p[0],y,p[1]);m.renderOrder=10;m.userData.hp=i;g.add(m);HANDLES.push(m);
      if(r.el[i])lineTag((r.el[i]>0?'+':'')+r.el[i]+' m',p[0],y+2.2,p[1]);});}
  return g;}
function portal(x,y,z,ang,hw){const T=lineTex(),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=-ang;const H=5.4,box=(cx,cy,cz,sx,sy,sz)=>{const m=new THREE.Mesh(ig('pbox',()=>new THREE.BoxGeometry(1,1,1)),T.slab);m.position.set(cx,cy,cz);m.scale.set(sx,sy,sz);g.add(m);};
  for(const sd of [-1,1])box(0,H/2+1,sd*(hw+1.2),1.6,H+2,2.4);box(0,H+1,0,1.6,2.2,(hw+2.4)*2);box(-.9,H+2.6,0,3.2,1.6,(hw+2.4)*2+3);
  const hole=new THREE.Mesh(ig('phole',()=>new THREE.PlaneGeometry(1,1)),T.dark);hole.scale.set(hw*2,H,1);hole.position.set(-.85,H/2,0);hole.rotation.y=Math.PI/2;g.add(hole);return g;}
const LBL2=[];function lineTag(t,x,y,z){const el=document.createElement('div');el.className='edTag elv';el.textContent=t;$('#edTags').appendChild(el);LBL2.push({el,x,y,z});}
let HANDLES=[];const LGRP=new Map();
function rebuildLines(){if(!scene)return;if(lineRoot)scene.remove(lineRoot);for(const g of LGRP.values())disposeG(g);LGRP.clear();lineRoot=new THREE.Group();scene.add(lineRoot);HANDLES=[];for(const l of LBL2)l.el.remove();LBL2.length=0;
  for(const r of M.roads.concat(M.rails))lineBuild(r);
  // Game look: the ground graded the way the battle grades it
  const hadHG=!!HG;HG=null;if(LOOK.on&&M.roads.concat(M.rails).some(r=>r.py)){try{HG=SIM.edStruct({W:M.W,H:M.H,hgt:M.hgt,roads:M.roads,rails:M.rails}).hgt;}catch(e){HG=null;}}
  if(terr&&(HG||hadHG))updTerrain(0,0,nxOf(M.W),nxOf(M.H));
  for(const r of M.roads.concat(M.rails)){if(!r.pts||r.pts.length<2)continue;const g=lineGroup(r);LGRP.set(r,g);lineRoot.add(g);}}
function rebuildLine(r){const old=LGRP.get(r);if(old){lineRoot.remove(old);disposeG(old);}HANDLES=HANDLES.filter(h=>h.parent&&h.parent!==old);for(let i=LBL2.length-1;i>=0;i--){LBL2[i].el.remove();LBL2.splice(i,1);}
  lineBuild(r);const g=lineGroup(r);LGRP.set(r,g);lineRoot.add(g);}
function disposeG(g){const keep=new Set(Object.values(IG).concat(Object.values(GEOC)));g.traverse(o=>{if(o.geometry&&!keep.has(o.geometry))o.geometry.dispose();});}
// ---- drawing ----
function snapPt(h,ctx){ctx=ctx||{};let best=null,bd=9;const kind=ctx.kind||(ST.line==='rail'?'rail':'road');
  for(const L of (kind==='rail'?M.rails:M.roads)){if(L===ctx.skip)continue;for(const e of [0,1]){const p=e?L.ctl[L.ctl.length-1]:L.ctl[0],d=Math.hypot(p[0]-h.x,p[1]-h.z);if(d<bd){bd=d;best={x:p[0],z:p[1],snap:'end',line:L,end:e};}}}
  if(!best&&ST.attach!==false)for(const z of M.zones){const R=ZR(z.type),d=Math.hypot(z.x-h.x,z.z-h.z);if(d<R+14){const fr=ctx.from||[h.x,h.z],ax=fr[0]-z.x,az=fr[1]-z.z,al=Math.hypot(ax,az)>R?Math.hypot(ax,az):0,
      dx=al?ax/al:(h.x-z.x)/(d||1),dz=al?az/al:(h.z-z.z)/(d||1);best={x:Math.round((z.x+dx*(R+3))*10)/10,z:Math.round((z.z+dz*(R+3))*10)/10,snap:'base',zk:z.k};break;}}
  return best||{x:h.x,z:h.z};}
function lineFrom(d){return {ctl:d.ctl.slice(),mode:ST.curve,el:d.el.slice(),att:d.att.slice(),type:d.kind==='rail'?undefined:ST.rtype};}
function updPreview(){if(preview){scene.remove(preview);preview.geometry.dispose();preview=null;}if(!draw)return;
  const s=mouse.hit?snapPt(mouse.hit,{kind:draw.kind,from:draw.ctl[draw.ctl.length-1],skip:draw.ext&&draw.ext.line}):null,ctl=draw.ctl.concat(s?[[s.x,s.z]]:[]);if(ctl.length<1)return;
  const tmp={ctl:ctl.length>1?ctl:[ctl[0],ctl[0]],mode:ST.curve,el:draw.el.concat(s?[ST.el]:[]).slice(0,Math.max(2,ctl.length))};if(tmp.el.length<tmp.ctl.length)tmp.el.push(ST.el);lineBuild(tmp);
  const v=tmp.pts.map((p,i)=>new THREE.Vector3(p[0],(tmp.py&&tmp.py[i]!=null?tmp.py[i]:Math.max(.2,hAt(p[0],p[1])))+.6,p[1]));if(v.length<2)v.push(v[0].clone());
  preview=new THREE.Line(new THREE.BufferGeometry().setFromPoints(v),new THREE.LineBasicMaterial({color:draw.kind==='rail'?0xffb060:0xffe080,depthTest:false}));preview.renderOrder=9;scene.add(preview);}
function linesDown(e,h,editOnly){const now=performance.now();
  if(!editOnly&&ST.lineTool==='station'){const r=ST.sel&&ST.sel.o;if(!r||!isRail(r)||!h.in)return true;const pr=projLine(r.pts,lineCum(r.pts),h.x,h.z);if(!pr||pr.d>20){toast('Click on the railway to put the station there');return true;}
    push();const side=((h.x-pr.x)*-Math.sin(pr.ang)+(h.z-pr.z)*Math.cos(pr.ang))>=0?1:-1;(r.st=r.st||[]).push({x:pr.x,z:pr.z,side});ST.lineTool='edit';rebuildLine(r);panel();return true;}
  if(!editOnly&&ST.lineTool==='draw'){if(!h.in)return true;
    const s=snapPt(h,{kind:ST.line,from:draw&&draw.ctl[draw.ctl.length-1],skip:draw&&draw.ext&&draw.ext.line});
    if(!draw){draw={kind:ST.line,ctl:[],el:[],att:[null,null],ext:null};if(s.snap==='end'){draw.ext={line:s.line,end:s.end};draw.el.push(s.line.el[s.end?s.line.el.length-1:0]||0);draw.ctl.push([s.x,s.z]);lastClick=now;updPreview();panel();return true;}
      if(s.snap==='base')draw.att[0]=s.zk;}
    const last=draw.ctl[draw.ctl.length-1];
    if(last&&Math.hypot(last[0]-s.x,last[1]-s.z)<3||now-lastClick<300&&draw.ctl.length>1){finishLine();return true;}
    draw.ctl.push([s.x,s.z]);draw.el.push(ST.el);lastClick=now;
    if(draw.ctl.length>1&&(s.snap==='end'||s.snap==='base')){draw.endSnap=s;finishLine();return true;}
    updPreview();panel();return true;}
  // edit: a control point of the selected line, a station, or another line
  const r=ST.sel&&(ST.sel.kind==='road'||ST.sel.kind==='rail')?ST.sel.o:null;
  if(r){const sp=v=>{const p=v.clone().project(cam),rc=cv.getBoundingClientRect();return [(p.x+1)/2*rc.width+rc.left,(1-p.y)/2*rc.height+rc.top];};
    for(const m of HANDLES){const [px,py]=sp(m.getWorldPosition(new THREE.Vector3()));if(Math.hypot(px-e.clientX,py-e.clientY)<14){ST.pt=m.userData.hp;ST.stn=null;push();drag={kind:'cpt',line:r,i:ST.pt,moved:false};rebuildLine(r);panel();return true;}}
    for(const [i,q] of (r.st||[]).entries())if(Math.hypot(q.x-h.x,q.z-h.z)<9){ST.stn=i;ST.pt=null;rebuildLine(r);panel();return true;}
    // double-click on the line: a new control point there
    const pr=projLine(r.pts,lineCum(r.pts),h.x,h.z);if(pr&&pr.d<8&&now-lastClick<320){const meta=LMETA.get(r),si=meta?meta.si[pr.i]:0;push();r.ctl.splice(si+1,0,[Math.round(pr.x*10)/10,Math.round(pr.z*10)/10]);
      r.el.splice(si+1,0,Math.round(((r.el[si]||0)+(r.el[si+1]||0))/2));ST.pt=si+1;rebuildLine(r);panel();lastClick=0;return true;}
    if(pr&&pr.d<8){lastClick=now;return true;}}
  if(editOnly)return false;lastClick=now;const s=nearest(h);ST.pt=null;ST.stn=null;
  if(s&&(s.kind==='road'||s.kind==='rail')){select(s);return true;}
  return false;}
function linesDrag(h){const d=drag,r=d.line;if(!h||!h.in)return;const end=d.i===0?0:d.i===r.ctl.length-1?1:-1;
  const s=end>=0?snapPt(h,{kind:isRail(r)?'rail':'road',from:r.ctl[end?r.ctl.length-2:1],skip:r}):{x:h.x,z:h.z};r.ctl[d.i]=[Math.round(s.x*10)/10,Math.round(s.z*10)/10];d.snap=s;d.moved=true;
  if(end>=0)r.att[end]=s.snap==='base'?s.zk:null;rebuildLine(r);}
function linesUp(){const d=drag;if(!d.moved){undoS.pop();return;}const r=d.line,s=d.snap;
  if(s&&s.snap==='end'&&s.line!==r){joinLines(r,d.i===0?0:1,s.line,s.end);}rebuildLines();panel();}
// join line a (at its end ea) to line b (at its end eb): b is absorbed into a
function joinLines(a,ea,b,eb){const L=isRail(a)?M.rails:M.roads;if(!L.includes(b))return;
  const rev=x=>x.slice().reverse();let ac=a.ctl,ae=a.el,aa=a.att;if(ea===0){ac=rev(ac);ae=rev(ae);aa=[aa[1],aa[0]];}
  let bc=b.ctl,be=b.el,ba=b.att||[null,null];if(eb===1){bc=rev(bc);be=rev(be);ba=[ba[1],ba[0]];}
  a.ctl=ac.concat(bc.slice(1));a.el=ae.concat(be.slice(1));a.att=[aa[0],ba[1]];if(b.st)a.st=(a.st||[]).concat(b.st);L.splice(L.indexOf(b),1);ST.pt=null;}
function finishLine(){if(draw&&draw.ctl.length>1){push();const d=draw,L=d.kind==='rail'?M.rails:M.roads;let r;
    if(d.ext&&L.includes(d.ext.line)){r=d.ext.line;const add=d.ctl.slice(1),ae=d.el.slice(1);
      if(d.ext.end===1){r.ctl=r.ctl.concat(add);r.el=r.el.concat(ae);r.att[1]=d.endSnap&&d.endSnap.snap==='base'?d.endSnap.zk:null;}
      else{r.ctl=add.slice().reverse().concat(r.ctl);r.el=ae.slice().reverse().concat(r.el);r.att[0]=d.endSnap&&d.endSnap.snap==='base'?d.endSnap.zk:null;}
      if(d.endSnap&&d.endSnap.snap==='end'&&d.endSnap.line!==r)joinLines(r,d.ext.end,d.endSnap.line,d.endSnap.end);}
    else{r=lineFrom(d);if(d.endSnap&&d.endSnap.snap==='base')r.att[1]=d.endSnap.zk;L.push(r);if(d.endSnap&&d.endSnap.snap==='end')joinLines(r,1,d.endSnap.line,d.endSnap.end);}
    ST.sel={kind:d.kind==='rail'?'rail':'road',o:r};}
  draw=null;updPreview();rebuildLines();panel();}
function splitLine(r,i){if(i<=0||i>=r.ctl.length-1)return;push();const L=isRail(r)?M.rails:M.roads,b={ctl:r.ctl.slice(i),el:r.el.slice(i),mode:r.mode,type:r.type,att:[null,r.att[1]]};
  r.ctl=r.ctl.slice(0,i+1);r.el=r.el.slice(0,i+1);r.att=[r.att[0],null];if(r.st){const all=r.st;lineBuild(r);lineBuild(b);r.st=[];b.st=[];for(const q of all){const pa=projLine(r.pts,lineCum(r.pts),q.x,q.z),pb=projLine(b.pts,lineCum(b.pts),q.x,q.z);(pa.d<=pb.d?r.st:b.st).push(q);}if(!b.st.length)delete b.st;}
  if(b.type===undefined)delete b.type;L.push(b);ST.pt=null;rebuildLines();panel();}
// a base moved: the ends attached to it follow (to its edge, toward the next point along the line)
function reattach(z){for(const r of M.roads.concat(M.rails)){if(!r.att)continue;let ch=false;for(const e of [0,1]){if(r.att[e]!==z.k)continue;const nb=r.ctl[e?r.ctl.length-2:1],R=ZR(z.type)+3,ax=nb[0]-z.x,az=nb[1]-z.z,al=Math.hypot(ax,az)||1;
      r.ctl[e?r.ctl.length-1:0]=[Math.round((z.x+ax/al*R)*10)/10,Math.round((z.z+az/al*R)*10)/10];ch=true;}if(ch)lineBuild(r);}}
function elStep(dv){if(draw){ST.el=Math.max(-30,Math.min(30,ST.el+dv));updPreview();panel();return;}
  const r=ST.sel&&(ST.sel.kind==='road'||ST.sel.kind==='rail')?ST.sel.o:null;if(!r){ST.el=Math.max(-30,Math.min(30,ST.el+dv));panel();return;}push();
  if(ST.pt!=null)r.el[ST.pt]=Math.max(-30,Math.min(30,(r.el[ST.pt]||0)+dv));else r.el=r.el.map(v=>Math.max(-30,Math.min(30,v+dv)));rebuildLines();panel();}
// ---- connect every base by road, the way the battle does on its own maps: the shortest links that join them all (a spanning
// tree, by distance), plus a few shortcuts where that tree goes the long way round; each routed over the ground (round steep
// slopes, water and other bases where it can), simplified to a few control points and attached to both bases' edges
function connectBases(){const Z=M.zones;if(Z.length<2){toast('Place at least two bases first');return;}
  const has=(a,b)=>M.roads.some(r=>r.att&&((r.att[0]===a.k&&r.att[1]===b.k)||(r.att[0]===b.k&&r.att[1]===a.k)));
  const pairs=[];for(let i=0;i<Z.length;i++)for(let j=i+1;j<Z.length;j++)pairs.push([Math.hypot(Z[i].x-Z[j].x,Z[i].z-Z[j].z),i,j]);pairs.sort((p,q)=>p[0]-q[0]);
  const par=Z.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i])),tree=[],adj=Z.map(()=>[]);
  for(const [d,i,j] of pairs)if(f(i)!==f(j)){par[f(i)]=f(j);tree.push([i,j]);adj[i].push([j,d]);adj[j].push([i,d]);}
  const graphD=(a,b)=>{const D=Z.map(()=>1e9);D[a]=0;const q=[a];while(q.length){const u=q.shift();for(const [v,w] of adj[u])if(D[u]+w<D[v]){D[v]=D[u]+w;q.push(v);}}return D[b];};
  let extra=0;for(const [d,i,j] of pairs){if(extra>=4||d>520)continue;if(tree.some(t=>(t[0]===i&&t[1]===j)||(t[0]===j&&t[1]===i)))continue;if(graphD(i,j)>d*1.7){tree.push([i,j]);adj[i].push([j,d]);adj[j].push([i,d]);extra++;}}
  const todo=tree.filter(([i,j])=>!has(Z[i],Z[j]));if(!todo.length){toast('Every base is already connected');return;}
  push();for(const z of Z)if(!z.k)z.k=uid();let n=0;
  const CG=costGrid();for(const [i,j] of todo){const a=Z[i],b=Z[j],path=routeRoad(a,b,CG);if(!path)continue;const ctl=rdp(path,5);if(ctl.length<2)continue;M.roads.push({ctl,mode:'curved',el:ctl.map(()=>0),att:[a.k,b.k],type:'road'});n++;}
  rebuildLines();panel();toast(n?`Laid ${n} road${n>1?'s':''} between the bases`:'No route found between the bases');}
function costGrid(){const C=8,gw=Math.ceil(M.W/C)+1,gh=Math.ceil(M.H/C)+1,c=new Float32Array(gw*gh),hh=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=-M.W/2+i*C,z=-M.H/2+j*C,h=hAt(x,z);let v=1;if(h<.3)v+=7;if(h>7)v+=4;for(const o of M.zones)if(Math.abs(o.x-x)<60&&Math.abs(o.z-z)<60&&Math.hypot(o.x-x,o.z-z)<ZR(o.type)+2)v+=30;c[j*gw+i]=v;hh[j*gw+i]=h;}
  return {C,gw,gh,c,hh};}
function routeRoad(a,b,CG){const {C,gw,gh}=CG,X=i=>-M.W/2+i*C,Zc=j=>-M.H/2+j*C,cell=(x,z)=>[Math.max(0,Math.min(gw-1,Math.round((x+M.W/2)/C))),Math.max(0,Math.min(gh-1,Math.round((z+M.H/2)/C)))];
  const ra=ZR(a.type)+3,rb=ZR(b.type)+3,dx=b.x-a.x,dz=b.z-a.z,dl=Math.hypot(dx,dz)||1,A=[a.x+dx/dl*ra,a.z+dz/dl*ra],Bp=[b.x-dx/dl*rb,b.z-dz/dl*rb];
  const [si,sj]=cell(A[0],A[1]),[ti,tj]=cell(Bp[0],Bp[1]),N=gw*gh,G=new Float32Array(N).fill(1e18),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[];
  const push2=(k,f)=>{H.push([f,k]);let i=H.length-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p;}};
  const pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){const a2=2*i+1,b2=a2+1;let m=i;if(a2<H.length&&H[a2][0]<H[m][0])m=a2;if(b2<H.length&&H[b2][0]<H[m][0])m=b2;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m;}}return t;};
  const s0=sj*gw+si,t0=tj*gw+ti;G[s0]=0;push2(s0,0);let it=0;
  while(H.length&&it++<600000){const [,k]=pop();if(done[k])continue;done[k]=1;if(k===t0)break;const i=k%gw,j=(k-i)/gw,h0=CG.hh[k];
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=gw||nj>=gh)continue;const nk=nj*gw+ni;if(done[nk])continue;
      const L=C*Math.hypot(di,dj),sl=Math.abs(CG.hh[nk]-h0)/L,g2=G[k]+L*(CG.c[nk]+sl*14);
      if(g2<G[nk]){G[nk]=g2;from[nk]=k;push2(nk,g2+Math.hypot(ni-ti,nj-tj)*C);}}}
  if(from[t0]<0&&t0!==s0)return null;const out=[];for(let k=t0;k>=0;k=from[k]){const i=k%gw,j=(k-i)/gw;out.push([X(i),Zc(j)]);if(k===s0)break;}out.reverse();out[0]=A;out[out.length-1]=Bp;return out;}
// ---- the Roads tab ----
function roadsPanel(){const lt=ST.lineTool||'draw';
  let h=`<p class="edH">Tool</p><div class="edGrid">${[['road','Road'],['rail','Railway'],['edit','Edit']].map(([k,n])=>`<button data-lt="${k}" aria-pressed="${k==='edit'?lt==='edit'||lt==='station':lt==='draw'&&ST.line===k}">${n}</button>`).join('')}</div>`;
  if(lt==='draw'&&ST.line==='road')h+=`<p class="edH">Road type</p><div class="edGrid">${RTYPES.map(([k,n])=>`<button data-rt="${k}" aria-pressed="${ST.rtype===k}">${n}</button>`).join('')}</div>`;
  if(lt==='draw')h+=`<div class="edGrid edG2">${[['curved','Curved'],['straight','Straight']].map(([k,n])=>`<button data-curve="${k}" aria-pressed="${ST.curve===k}">${n}</button>`).join('')}</div>
    <div class="edRow edElv"><span>Height</span><span class="edStep"><button id="edElDn" title="Page Down">▼</button><b>${ST.el>0?'+':''}${ST.el} m</b><button id="edElUp" title="Page Up">▲</button></span></div>
    <label class="edChk"><input type="checkbox" id="edAttach" ${ST.attach!==false?'checked':''}> Attach ends to bases</label>
    <p class="edTip">Click to lay points; double-click, click the last point again or <kbd>Enter</kbd> to finish. <kbd>PgUp</kbd> <kbd>PgDn</kbd> raise or lower the next point (<kbd>Shift</kbd>: 5 m): ${SIM.EDS_CLR} m up makes an overpass, ${SIM.EDS_TUN} m down a tunnel, in between an embankment or a cutting. Start on the end of a line to extend it; finish on another end to join them; near a base the end attaches to its edge.</p>
    ${draw?`<p class="edTip"><b>${draw.ctl.length} point${draw.ctl.length===1?'':'s'}</b> laid${draw.ext?' (extending a line)':''}</p><button class="edWide" id="edFin">Finish line</button>`:''}`;
  else h+=`<p class="edTip">Click a road or railway to select it. Drag its points to move them (an end snaps to a base or another line's end, which joins them); double-click the line to add a point; <kbd>Delete</kbd> removes the selected point; <kbd>PgUp</kbd> <kbd>PgDn</kbd> raise or lower it (or the whole line when no point is picked).</p>`;
  h+=`<p class="edH">Bases</p><button class="edWide" id="edConnect" title="Lay roads between all the bases the way the game does on its own maps">Connect all bases by road</button>
    <p class="edTip">${M.roads.length} road${M.roads.length===1?'':'s'}, ${M.rails.length} railway${M.rails.length===1?'':'s'}</p>`;
  return h;}
function linePanel(s){const r=s.o,rail=s.kind==='rail',n=r.ctl.length,i=ST.pt;let h=`<p>${rail?'Railway':(RTYPES.find(t=>t[0]===(r.type||'road'))||[0,'Road'])[1]} · ${Math.round(lineLen(r.pts))} m · ${n} points</p>`;
  if(!rail)h+=`<div class="edGrid">${RTYPES.map(([k,nm])=>`<button data-srt="${k}" aria-pressed="${(r.type||'road')===k}">${nm}</button>`).join('')}</div>`;
  h+=`<div class="edRow edElv"><span>${i!=null?'Point '+(i+1):'Whole line'}</span><span class="edStep"><button id="edElDn">▼</button><b>${i!=null?((r.el[i]>0?'+':'')+r.el[i]+' m'):'height'}</b><button id="edElUp">▲</button></span></div>`;
  if(i!=null)h+=`<div class="edGrid edG2"><button id="edPtDel" ${n<=2?'disabled':''}>Delete point</button><button id="edSplit" ${i===0||i===n-1?'disabled':''}>Split here</button></div>`;
  h+=`<div class="edGrid edG2"><button id="edExtA">Extend start</button><button id="edExtB">Extend end</button></div>`;
  if(rail)h+=`<button class="edWide" id="edStation" aria-pressed="${ST.lineTool==='station'}">${ST.lineTool==='station'?'Click the railway…':'Add a station'}</button>${ST.stn!=null&&r.st&&r.st[ST.stn]?'<button class="edWide danger" id="edStDel">Delete this station</button>':''}<p class="edTip">${(r.st||[]).length} station${(r.st||[]).length===1?'':'s'}</p>`;
  const at=(r.att||[]).map(k=>k&&M.zones.find(z=>z.k===k)).map(z=>z?esc(z.name):'—');h+=`<p class="edTip">Ends: ${at[0]} · ${at[1]}</p>`;return h;}
function linesClick(b,d){const r=ST.sel&&(ST.sel.kind==='road'||ST.sel.kind==='rail')?ST.sel.o:null;
  if(d.lt){if(d.lt==='edit'){ST.lineTool='edit';}else{ST.lineTool='draw';ST.line=d.lt;}draw=null;updPreview();panel();return true;}
  if(d.rt){ST.rtype=d.rt;panel();return true;}
  if(d.srt&&r){push();r.type=d.srt;rebuildLine(r);panel();return true;}
  if(b.id==='edElUp'){elStep(1);return true;}if(b.id==='edElDn'){elStep(-1);return true;}
  if(b.id==='edPtDel'&&r&&ST.pt!=null&&r.ctl.length>2){push();r.ctl.splice(ST.pt,1);r.el.splice(ST.pt,1);if(ST.pt===0)r.att[0]=null;if(ST.pt===r.ctl.length)r.att[1]=null;ST.pt=null;rebuildLines();panel();return true;}
  if(b.id==='edSplit'&&r&&ST.pt!=null){splitLine(r,ST.pt);return true;}
  if((b.id==='edExtA'||b.id==='edExtB')&&r){const e=b.id==='edExtB'?1:0,p=e?r.ctl[r.ctl.length-1]:r.ctl[0];ST.lineTool='draw';ST.line=isRail(r)?'rail':'road';
    draw={kind:ST.line,ctl:[p.slice()],el:[r.el[e?r.el.length-1:0]||0],att:[null,null],ext:{line:r,end:e}};updPreview();panel();return true;}
  if(b.id==='edStation'&&r){ST.lineTool=ST.lineTool==='station'?'edit':'station';panel();return true;}
  if(b.id==='edStDel'&&r&&r.st&&ST.stn!=null){push();r.st.splice(ST.stn,1);ST.stn=null;rebuildLine(r);panel();return true;}
  if(b.id==='edConnect'){connectBases();return true;}
  return false;}

// ---------- selection ----------
function nearest(h){let best=null,bd=1e9;
  for(const z of M.zones){const d=Math.hypot(z.x-h.x,z.z-h.z);if(d<ZR(z.type)&&d<bd){bd=d;best={kind:'zone',o:z};}}
  for(const q of M.props){const d=Math.hypot(q.x-h.x,q.z-h.z);if(d<propR(q)+2&&d<bd){bd=d;best={kind:'prop',o:q};}}
  if(!best)for(const f of M.forests){const d=Math.hypot(f.x-h.x,f.z-h.z);if(d<f.r&&d<bd){bd=d;best={kind:'forest',o:f};}}
  if(!best)for(const [kind,L] of [['road',M.roads],['rail',M.rails]])for(const r of L)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((h.x-a[0])*dx+(h.z-a[1])*dz)/l2)),d=Math.hypot(a[0]+dx*t-h.x,a[1]+dz*t-h.z);if(d<5&&d<bd){bd=d;best={kind,o:r};}}
  return best;}
function select(s){if(!s||!ST.sel||s.o!==ST.sel.o){ST.pt=null;ST.stn=null;if(ST.lineTool==='station')ST.lineTool='edit';}ST.sel=s;rebuildObjects();rebuildLines();panel();}
function delSel(){const s=ST.sel;if(!s)return;push();if(s.kind==='zone')for(const r of M.roads.concat(M.rails))if(r.att)r.att=r.att.map(k=>k===s.o.k?null:k);const L=s.kind==='zone'?M.zones:s.kind==='prop'?M.props:s.kind==='forest'?M.forests:s.kind==='road'?M.roads:M.rails;const i=L.indexOf(s.o);if(i>=0)L.splice(i,1);ST.sel=null;rebuildObjects();rebuildLines();panel();}
function rotSel(da){const s=ST.sel;if(s&&s.kind==='prop'){push();s.o.rot=((s.o.rot||0)+da)%(Math.PI*2);rebuildObjects();}else{ST.rot=(ST.rot+da)%(Math.PI*2);updGhost();}}
// ---------- the ghost of what the next click places ----------
function updGhost(){if(ghost){scene.remove(ghost);ghost=null;}if(!mouse.hit||draw)return;const h=mouse.hit;
  if(ST.tab==='assets'&&ST.asset){const a=ASSET(ST.asset);if(!a)return;
    if(a.k==='forest'){ghost=new THREE.Mesh(new THREE.CircleGeometry(ST.forestR,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4fa040,transparent:true,opacity:.4,depthTest:false}));ghost.position.set(h.x,h.y+.6,h.z);}
    else{ghost=propMesh({k:a.k,site:a.site,v:a.v},a);ghost.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.55;}});ghost.position.set(h.x,h.y,h.z);ghost.rotation.y=-ST.rot;}
    scene.add(ghost);}
  else if(ST.tab==='bases'&&ST.base!=null){const B=BASES[ST.base],r=ZR(B.t);ghost=new THREE.Mesh(new THREE.RingGeometry(r-1.5,r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:BASE_COL[B.t],transparent:true,opacity:.8,depthTest:false}));ghost.position.set(h.x,h.y+.6,h.z);ghost.renderOrder=7;scene.add(ghost);}}
function updBrush(){const show=mouse.hit&&mouse.hit.in&&(ST.tab==='terrain'||ST.tab==='paint');brushRing.visible=!!show;if(!show)return;const h=mouse.hit,P=brushRing.geometry.attributes.position;
  for(let i=0;i<P.count;i++){const a=i/(P.count-1)*Math.PI*2,x=h.x+Math.cos(a)*ST.size,z=h.z+Math.sin(a)*ST.size;P.setXYZ(i,x,Math.max(0,inside(x,z)?hAt(x,z):0)+.5,z);}P.needsUpdate=true;}
// ---------- resizing by the edges ----------
function resize(dl,dr,dt,db){const W2=M.W+dl+dr,H2=M.H+dt+db;if(W2<MINW||H2<MINH||W2>MAXW||H2>MAXH)return false;
  const nx=nxOf(M.W),nz=nxOf(M.H),nx2=nxOf(W2),nz2=nxOf(H2),oi=Math.round(dl/CELL),oj=Math.round(dt/CELL),h2=new Float32Array(nx2*nz2).fill(H0);
  for(let j=0;j<nz2;j++)for(let i=0;i<nx2;i++){const si=i-oi,sj=j-oj;if(si>=0&&sj>=0&&si<nx&&sj<nz)h2[j*nx2+i]=M.hgt[sj*nx+si];}
  const bx=bxOf(M.W),bz=bxOf(M.H),bx2=bxOf(W2),bz2=bxOf(H2),bi=Math.round(dl/BS),bj=Math.round(dt/BS),b2=new Uint8Array(bx2*bz2);
  for(let j=0;j<bz2;j++)for(let i=0;i<bx2;i++){const si=i-bi,sj=j-bj;if(si>=0&&sj>=0&&si<bx&&sj<bz)b2[j*bx2+i]=M.bio[sj*bx+si];}
  const sx=(dl-dr)/2,sz=(dt-db)/2;M.W=W2;M.H=H2;M.hgt=h2;M.bio=b2;
  const mv=o=>{o.x+=sx;o.z+=sz;},mp=p=>{p[0]+=sx;p[1]+=sz;};
  for(const t of M.trenches||[]){mp(t.a);mp(t.b);}for(const c of M.crush||[])mv(c);for(const n of M.spans||[]){mp(n.a);mp(n.b);}
  for(const f of M.landforms||[]){mv(f);for(const q of f.sub||[])mp(q);}const X=M.extra||{};for(const n of X.necks||[]){mp(n.a);mp(n.b);}
  if(X.horde){if(X.horde.star)mp(X.horde.star);for(const q of X.horde.pits||[])mp(q);for(const q of X.horde.scenery||[]){if(q.x!=null)q.x+=sx;if(q.x0!=null){q.x0+=sx;q.x1+=sx;}if(q.z!=null)q.z+=sz;}}for(const o of M.zones.concat(M.props,M.forests))mv(o);for(const L of M.roads.concat(M.rails)){L.pts=L.pts.map(p=>[p[0]+sx,p[1]+sz]);if(L.ctl)L.ctl=L.ctl.map(p=>[p[0]+sx,p[1]+sz]);for(const q of L.st||[])mv(q);}
  M.zones=M.zones.filter(z=>inside(z.x,z.z,4));M.props=M.props.filter(q=>inside(q.x,q.z,2));M.forests=M.forests.filter(f=>inside(f.x,f.z));
  for(const k of ['roads','rails'])M[k]=M[k].filter(L=>L.pts.every(p=>inside(p[0],p[1],-1)));
  V.tx+=sx;V.tz+=sz;buildTerrain();rebuildObjects();rebuildLines();return true;}
// ---------- input ----------
function onDown(e){if(e.button===2||e.button===1){drag={kind:e.button===2?'orbit':'pan',x:e.clientX,y:e.clientY,yaw:V.yaw,pitch:V.pitch,tx:V.tx,tz:V.tz,h:pick(e.clientX,e.clientY)};e.preventDefault();return;}
  if(e.button!==0)return;const h=pick(e.clientX,e.clientY);if(!h)return;cv.setPointerCapture(e.pointerId);
  // an edge handle
  const sp=v=>{const p=v.clone().project(cam),r=cv.getBoundingClientRect();return [(p.x+1)/2*r.width+r.left,(1-p.y)/2*r.height+r.top];};
  for(const m of LOOK.on?[]:handles){const [px,py]=sp(m.position);if(Math.hypot(px-e.clientX,py-e.clientY)<16){drag={kind:'edge',hx:m.userData.hx,hz:m.userData.hz,x0:h.x,z0:h.z,h};return;}}
  if(ST.tab==='terrain'&&h.in){push();stroke={target:h.y};if(HG){HG=null;}return;}
  if(ST.tab==='paint'&&h.in){push();stroke={};brushPaint(h.x,h.z);return;}
  if(ST.tab==='roads'){if(linesDown(e,h))return;}else if(ST.sel&&(ST.sel.kind==='road'||ST.sel.kind==='rail')&&linesDown(e,h,true))return;   // (26.86)
  if(ST.tab==='assets'&&ST.asset){if(!h.in)return;const a=ASSET(ST.asset);push();
    if(a.k==='forest')M.forests.push({x:h.x,z:h.z,r:ST.forestR});else M.props.push({k:a.k,site:a.site,v:a.v!=null?a.v:Math.round(Math.random()*1000)/1000,x:Math.round(h.x*10)/10,z:Math.round(h.z*10)/10,rot:ST.rot,aid:a.id});
    rebuildObjects();panel();return;}
  if(ST.tab==='bases'&&ST.base!=null){if(!h.in)return;const B=BASES[ST.base];push();const n=M.zones.filter(z=>z.type===B.t).length+1;
    const z={name:baseName(B,n),type:B.t,x:Math.round(h.x),z:Math.round(h.z),port:!!B.port,city:!!B.city,k:uid()};M.zones.push(z);ST.base=null;select({kind:'zone',o:z});return;}
  // select / move
  const s=nearest(h);select(s);if(s&&s.kind!=='road'&&s.kind!=='rail'){push();drag={kind:'move',o:s.o,dx:s.o.x-h.x,dz:s.o.z-h.z,moved:false};}}
const NAMES=['Ashford','Brine','Calder','Dunmore','Elkhorn','Fallow','Garrick','Hollin','Ironbridge','Juniper','Kestrel','Larch','Marrow','Northgate','Orrin','Pike','Quarry','Redmoor','Saltash','Tarn','Umber','Vane','Wick','Yarrow'];
function baseName(B,n){const used=new Set(M.zones.map(z=>z.name));if(B.t==='hq')return 'Army HQ '+n;for(let k=0;k<NAMES.length;k++){const nm=NAMES[(M.zones.length*7+k)%NAMES.length]+(B.t==='fortress'?' Fort':B.t==='airbase'?' Airfield':'');if(!used.has(nm))return nm;}return B.n+' '+n;}
function onMove(e){mouse.x=e.clientX;mouse.y=e.clientY;
  if(drag&&(drag.kind==='orbit'||drag.kind==='pan')){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.kind==='orbit'){V.yaw=drag.yaw-dx*.006;V.pitch=Math.max(.25,Math.min(1.45,drag.pitch+dy*.005));}
    else{const k=V.d*.0016,c=Math.cos(V.yaw),s=Math.sin(V.yaw);V.tx=drag.tx-(dx*c+dy*s)*k*1.2;V.tz=drag.tz-(-dx*s+dy*c)*k*1.2;}
    placeCam();return;}
  mouse.hit=pick(e.clientX,e.clientY);const h=mouse.hit;
  if(drag&&drag.kind==='edge'&&h){drag.h=h;edgePreview();}
  if(drag&&drag.kind==='cpt'){linesDrag(h);status();return;}
  if(drag&&drag.kind==='move'&&h&&h.in){drag.o.x=Math.round((h.x+drag.dx)*10)/10;drag.o.z=Math.round((h.z+drag.dz)*10)/10;drag.moved=true;const E=OG.get(drag.o);
    if(E){E.g.position.x=drag.o.x;E.g.position.z=drag.o.z;if(drag.o.r==null||drag.o.type)E.g.position.y=Math.max(0,hAt(drag.o.x,drag.o.z))-(drag.o.type?0:.05);if(E.l){E.l.x=drag.o.x;E.l.z=drag.o.z;}}else rebuildObjects();}
  updBrush();updGhost();if(draw)updPreview();status();}
function edgePreview(){const d=drag,h=d.h;const g=edgeDeltas(d,h);if(!preview){}const W2=M.W+g[0]+g[1],H2=M.H+g[2]+g[3],x0=-M.W/2-g[0],z0=-M.H/2-g[2];
  if(d.line){scene.remove(d.line);d.line.geometry.dispose();}d.line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([[0,0],[1,0],[1,1],[0,1],[0,0]].map(([a,b])=>new THREE.Vector3(x0+a*W2,.5,z0+b*H2))),new THREE.LineBasicMaterial({color:0xffffff}));scene.add(d.line);
  $('#edSize').textContent=`${W2} × ${H2} m`;}
function edgeDeltas(d,h){const s5=v=>Math.round(v/5)*5;let dl=0,dr=0,dt=0,db=0;
  if(d.hx>0)dr=s5(h.x-M.W/2);if(d.hx<0)dl=s5(-M.W/2-h.x);if(d.hz>0)db=s5(h.z-M.H/2);if(d.hz<0)dt=s5(-M.H/2-h.z);
  const cw=v=>v,W2=M.W+dl+dr,H2=M.H+dt+db;
  if(W2<MINW){const k=MINW-W2;if(d.hx>0)dr+=k;else dl+=k;}if(W2>MAXW){const k=W2-MAXW;if(d.hx>0)dr-=k;else dl-=k;}
  if(H2<MINH){const k=MINH-H2;if(d.hz>0)db+=k;else dt+=k;}if(H2>MAXH){const k=H2-MAXH;if(d.hz>0)db-=k;else dt-=k;}void cw;return [dl,dr,dt,db];}
function onUp(e){if(drag&&drag.kind==='edge'){const g=edgeDeltas(drag,drag.h);if(drag.line){scene.remove(drag.line);}if(g.some(v=>v)){push();resize(...g);}top();}
  if(drag&&drag.kind==='move'){if(!drag.moved)undoS.pop();else{rebuildObjects();if(drag.o.type){reattach(drag.o);rebuildLines();}}}
  if(drag&&drag.kind==='cpt')linesUp();
  if(stroke){stroke=null;if(ST.tab==='terrain'||ST.tab==='paint'){rebuildObjects();rebuildLines();}}
  drag=null;}
function onWheel(e){e.preventDefault();if(e.shiftKey){rotSel(Math.sign(e.deltaY)*Math.PI/12);return;}V.d=Math.max(25,Math.min(1800,V.d*Math.pow(1.0015,e.deltaY)));placeCam();}
function onKey(e){if(!open||HOME.on)return;const tag=(e.target&&e.target.tagName)||'';if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'){if(e.key==='Escape')e.target.blur();return;}
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();redo();return;}
  if((e.ctrlKey||e.metaKey)&&k==='s'){e.preventDefault();libSave(false);return;}
  if(k==='escape'){if(draw){draw=null;updPreview();panel();}else if(ST.asset||ST.base!=null){ST.asset=null;ST.base=null;updGhost();panel();}else select(null);return;}
  if(k==='enter'&&draw){finishLine();return;}
  if(k==='pageup'||k==='pagedown'){e.preventDefault();elStep((k==='pageup'?1:-1)*(e.shiftKey?5:1));return;}
  if((k==='delete'||k==='backspace')&&!draw&&ST.sel&&(ST.sel.kind==='road'||ST.sel.kind==='rail')){const r=ST.sel.o;
    if(ST.pt!=null&&r.ctl.length>2){linesClick({id:'edPtDel'},{});e.preventDefault();return;}if(ST.stn!=null&&r.st){linesClick({id:'edStDel'},{});e.preventDefault();return;}}
  if(k==='backspace'&&draw){draw.ctl.pop();if(draw.el)draw.el.pop();if(!draw.ctl.length)draw=null;updPreview();panel();e.preventDefault();return;}
  if(k==='delete'||k==='backspace'){delSel();e.preventDefault();return;}
  if(k==='g'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){setLook(!LOOK.on);return;}
  if(k==='r'){rotSel(e.shiftKey?-Math.PI/8:Math.PI/8);return;}
  if(k==='['){ST.size=Math.max(4,ST.size-4);panel();updBrush();return;}if(k===']'){ST.size=Math.min(120,ST.size+4);panel();updBrush();return;}
  keys.add(k);}
function tick(t){raf=requestAnimationFrame(tick);const dt=Math.min(.05,(t-(lastT||t))/1000);lastT=t;if(!open)return;
  let mx=0,mz=0;if(keys.has('w')||keys.has('arrowup'))mz-=1;if(keys.has('s')||keys.has('arrowdown'))mz+=1;if(keys.has('a')||keys.has('arrowleft'))mx-=1;if(keys.has('d')||keys.has('arrowright'))mx+=1;
  if(keys.has('q'))V.yaw+=dt*1.4;if(keys.has('e'))V.yaw-=dt*1.4;
  if(mx||mz){const c=Math.cos(V.yaw),s=Math.sin(V.yaw),sp=V.d*1.1*dt;V.tx+=(mx*c+mz*s)*sp;V.tz+=(-mx*s+mz*c)*sp;V.tx=Math.max(-M.W/2-100,Math.min(M.W/2+100,V.tx));V.tz=Math.max(-M.H/2-100,Math.min(M.H/2+100,V.tz));}
  placeCam();
  if(stroke&&mouse.hit&&mouse.hit.in){if(ST.tab==='terrain'){mouse.hit=pick(mouse.x,mouse.y)||mouse.hit;brushTerrain(mouse.hit.x,mouse.hit.z,dt);updBrush();}else if(ST.tab==='paint')brushPaint(mouse.hit.x,mouse.hit.z);}
  const r=cv.getBoundingClientRect();for(const l of LBL){const p=new THREE.Vector3(l.x,l.y,l.z).project(cam);const vis=p.z<1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1;l.el.style.display=vis?'':'none';if(vis)l.el.style.transform=`translate(${((p.x+1)/2*r.width).toFixed(0)}px,${((1-p.y)/2*r.height).toFixed(0)}px) translate(-50%,-100%)`;}
  for(const l of LBL2){const p=new THREE.Vector3(l.x,l.y,l.z).project(cam);const vis=p.z<1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1;l.el.style.display=vis?'':'none';if(vis)l.el.style.transform=`translate(${((p.x+1)/2*r.width).toFixed(0)}px,${((1-p.y)/2*r.height).toFixed(0)}px) translate(-50%,-100%)`;}
  const hs=Math.max(2,V.d*.012);for(const m of handles)m.scale.setScalar(hs);for(const m of HANDLES)m.scale.setScalar(hs*.8);
  flushTerrain();if(!HOME.on)R.render(scene,cam);}
function onResize(){if(!R)return;const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
// ---------- (26.83) GAME LOOK: the map drawn close to how the battle shows it, while you keep editing ----------
// Bases with their walls, gates, towers and buildings (the battle's wall shapes, BALANCE.walls) and a spread of houses round towns and
// tower blocks in cities, all in the biome's building style; forests as trees of the biome; rocks on steep ground; roads as asphalt with
// centre dashes; railways on ballast and sleepers; high bridges where a line crosses water; the battle's water colour, sky and light
// for the time of day picked. Editor helpers (base discs and labels, the yellow border) are hidden. 'Open exact game view' is the
// real thing: the battle's renderer with the starting armies (menus.js edPreview).
const LOOK={on:false,tod:'auto'};
try{LOOK.on=localStorage.getItem('dawgs.edlook')==='1';LOOK.tod=localStorage.getItem('dawgs.edtod')||'auto';}catch(_){}
const TOD_LIST=[['auto','Map default'],['day','Day'],['cloudy','Cloudy'],['overcast','Overcast'],['golden','Golden hour'],['dusk','Dusk'],['night','Night'],['misty','Misty']];
// sky (clear colour + fog), sun colour/strength, sky light colour/strength per time of day
const TODL={auto:[0xa9bccb,0xfff4e0,.9,0xdfe8f0,.75],day:[0x9ec2e2,0xfff6e6,1.0,0xe4eef6,.78],cloudy:[0xb2bcc4,0xf4f0e8,.75,0xd8dee2,.82],overcast:[0x98a0a6,0xe0e0dc,.5,0xc4cacc,.85],
  golden:[0xe2b888,0xffc890,.95,0xf0d8b8,.62],dusk:[0x8a6e80,0xff9a70,.62,0xb8a0b0,.5],night:[0x1a2232,0x9eb4e0,.42,0x5a6a88,.42],misty:[0xc2c8ca,0xf0eee6,.6,0xdfe4e6,.85]};
const ED_SKY=[0x9fb4c4,0xfff4e0,.85,0xdfe8f0,.75];
let HEMI=null,SUN=null,glRoot=null;
function domBio(){const c=[0,0,0];for(let i=0;i<M.bio.length;i+=7)c[M.bio[i]]++;return c[1]>c[0]&&c[1]>=c[2]?1:c[2]>c[0]?2:0;}
function applyLook(){if(!scene)return;const L=LOOK.on?TODL[LOOK.tod]||TODL.auto:ED_SKY,bg=new THREE.Color(L[0]);
  if(LOOK.on&&LOOK.tod!=='night'){const b=domBio();if(b===1)bg.lerp(new THREE.Color(0xd6c4a0),.45);else if(b===2)bg.lerp(new THREE.Color(0xd4dce2),.4);}
  if(R)R.setClearColor(bg);scene.fog.color.copy(bg);scene.fog.near=LOOK.on&&LOOK.tod==='misty'?300:LOOK.on?900:1500;scene.fog.far=LOOK.on&&LOOK.tod==='misty'?1500:LOOK.on?3200:4200;
  if(SUN){SUN.color.set(L[1]);SUN.intensity=L[2];}if(HEMI){HEMI.color.set(L[3]);HEMI.intensity=L[4];HEMI.groundColor.set(LOOK.on&&LOOK.tod==='night'?0x14161c:0x4a4636);}
  if(water){water.material.color.set(LOOK.on?(LOOK.tod==='night'?0x0e2a38:0x1f5a72):0x2c6f8c);water.material.opacity=LOOK.on?.86:.72;}
  if(border)border.visible=!LOOK.on;TLOOK.value=LOOK.on?1:0;}
function setLook(on){LOOK.on=!!on;try{localStorage.setItem('dawgs.edlook',LOOK.on?'1':'');}catch(_){}applyLook();rebuildObjects();rebuildLines();viewPanel();}
function setTod(t){LOOK.tod=TODL[t]?t:'auto';try{localStorage.setItem('dawgs.edtod',LOOK.tod);}catch(_){}applyLook();}
// one InstancedMesh from a list of matrices
const LM=c=>new THREE.MeshLambertMaterial({color:c});
const LMC={};const lmc=c=>LMC[c]||(LMC[c]=LM(c));
function inst(geo,mat,list){if(!list.length)return null;const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((M4,i)=>m.setMatrixAt(i,M4));m.instanceMatrix.needsUpdate=true;return m;}
const _q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3();
const mat4=(x,y,z,ry,sx,sy,sz)=>new THREE.Matrix4().compose(_v.set(x,y,z),_q.setFromEuler(_e.set(0,ry||0,0)),_s.set(sx,sy==null?sx:sy,sz==null?sx:sz));
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
// building styles per biome: [wall, house body, roof, tower block, roof is pitched]
const BSTY=[[0x8e8a82,0xd2c8b4,0x8a4a36,0x9a978e,true],[0xbca482,0xc9a67c,0xb39066,0xc2a882,false],[0x8a8884,0x7a5a3e,0xeef2f6,0x8e8c88,true]];
function zoneGame(z,g,y0){const W0=SIM.BALANCE.walls,key=z.type==='town'?(z.city?'town':'townSmall'):z.type,W=W0[key];if(!W)return;
  const b=bioAt(z.x,z.z),S=BSTY[b],ga=Math.atan2(-z.z,-z.x),inner=new THREE.Group();inner.rotation.y=-ga;g.add(inner);
  const wallH=W.light?(W.barrierH||1.3):z.type==='hq'?11.4:z.type==='fortress'?13.5:7,th=W.thick||1.5,walls=[],wm=lmc(S[0]);
  const seg=(x0,z0,x1,z1,h)=>{const L=Math.hypot(x1-x0,z1-z0);if(L<.3)return;walls.push(mat4((x0+x1)/2,h/2,(z0+z1)/2,-Math.atan2(z1-z0,x1-x0),L,h,th));};
  if(W.shape==='poly'||W.shape==='oct'){const n=W.n||8,R=W.ap/Math.cos(Math.PI/n);
    for(let k=0;k<n;k++){const a0=(k-.5)/n*Math.PI*2,a1=(k+.5)/n*Math.PI*2,p0=[Math.cos(a0)*R,Math.sin(a0)*R],p1=[Math.cos(a1)*R,Math.sin(a1)*R];
      if(k===0){const gh=W.gateHalf||3;seg(p0[0],p0[1],W.ap,-gh,wallH);seg(W.ap,gh,p1[0],p1[1],wallH);}else seg(p0[0],p0[1],p1[0],p1[1],wallH);}}
  else{const f=W.front,bk=W.back,hf=W.half,gh=W.gateHalf||2.5;seg(bk,-hf,f,-hf,wallH);seg(bk,hf,f,hf,wallH);seg(bk,-hf,bk,hf,wallH);seg(f,-hf,f,-gh,wallH);seg(f,gh,f,hf,wallH);}
  const box=gc('glBox',()=>new THREE.BoxGeometry(1,1,1).translate(0,.5,0));
  {const m=inst(gc('glWall',()=>new THREE.BoxGeometry(1,1,1)),wm,walls);if(m)inner.add(m);}
  // towers, buildings inside, the HQ keep and silo
  const tw=[],bl=[];for(const t of W.towers||[])tw.push(mat4(t[0],0,t[1],0,3.2,W.towerH||wallH+2,3.2));
  for(const B of W.blocks||[]){const w=B[1]-B[0],d=B[3]-B[2];if(w<.5||d<.5)continue;const h=z.type==='airbase'?4.5:key==='town'?8:key==='townSmall'?4:z.type==='hq'?6:5;bl.push(mat4((B[0]+B[1])/2,0,(B[2]+B[3])/2,0,w,h,d));}
  if(W.keepTop)bl.push(mat4(W.keepA!=null?W.keepA*.4:0,0,0,0,!W.light?27:9,!W.light?W.keepTop*3.9:W.keepTop,!W.light?27:9));
  {const m=inst(box,lmc(S[0]),tw);if(m)inner.add(m);const m2=inst(box,lmc(z.type==='airbase'?0x7a7e80:S[3]),bl);if(m2)inner.add(m2);}
  if(W.silo){const s=new THREE.Mesh(gc('glSilo',()=>new THREE.CylinderGeometry(2.2,2.2,7,14).translate(0,3.5,0)),lmc(0x9ca0a4));s.position.set(W.silo[0],0,W.silo[1]);inner.add(s);}
  // the yard / runway
  if(z.type==='airbase'){const rw=new THREE.Mesh(gc('glRw',()=>new THREE.BoxGeometry(14,.12,2*W.half-4)),lmc(0x45474a));rw.position.set(-2,.06,0);inner.add(rw);}
  if(z.type==='hq'){const ring=new THREE.Mesh(new THREE.RingGeometry(ZR('hq')+3,ZR('hq')+4.2,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd8463a,transparent:true,opacity:.75,depthWrite:false}));ring.position.y=.35;g.add(ring);}
  // houses round towns, tower blocks in cities
  if(z.type==='town'){const hs=[],rf=[],tb=[],pads=[],r0=W.ap/Math.cos(Math.PI/(W.n||8))+4,n=z.city?34:18;
    for(let i=0;i<n;i++){const a=i*2.39996+hash(z.x,i)*.6,rr=r0+4+Math.sqrt((i+.5)/n)*(z.city?36:24),lx=Math.cos(a)*rr,lz=Math.sin(a)*rr,wx=z.x+lx,wz=z.z+lz;
      if(!inside(wx,wz,4)||hAt(wx,wz)<.35)continue;const y=hAt(wx,wz)-y0,w=3.6+hash(i,z.z)*2.4,d=3.2+hash(z.z,i)*2,h=2.6+hash(i,i+3)*1.4,ry=a+Math.PI/2;
      if(z.city){const ch=6+hash(i,z.x+1)*12;pads.push(mat4(wx-z.x,y,wz-z.z,ry,w*2.4,.25,d*2.6));hs.push(mat4(wx-z.x,y,wz-z.z,ry,w*1.3,ch,d*1.4));continue;}
      hs.push(mat4(wx-z.x,y,wz-z.z,ry,w,h,d));rf.push(mat4(wx-z.x,y+h,wz-z.z,ry+Math.PI/4,S[4]?w*.78:w*1.02,S[4]?1.8:.35,S[4]?d*.78:d*1.02));}
    if(z.city)for(let i=0;i<26;i++){const a=i*2.39996,rr=Math.sqrt((i+.5)/26)*(W.ap-6),lx=Math.cos(a)*rr,lz=Math.sin(a)*rr,h=14+hash(i,z.x)*36,w=4.5+hash(z.x,i)*3.5;tb.push(mat4(lx,0,lz,a,w,h,w));}
    const m=inst(box,lmc(z.city?0x9a9894:S[1]),hs);if(m)g.add(m);{const mp=inst(box,lmc(0x55575a),pads);if(mp)g.add(mp);}
    const m2=inst(S[4]?gc('glRoof',()=>new THREE.ConeGeometry(.72,1,4).translate(0,.5,0)):box,lmc(S[2]),rf);if(m2)g.add(m2);
    const m3=inst(box,lmc(0x6c7884),tb);if(m3)inner.add(m3);}
  // a port's piers, out to the nearest water
  if(z.port){let best=null;for(let k=0;k<24;k++){const a=k/24*Math.PI*2;for(let d=ZR(z.type);d<ZR(z.type)+70;d+=4){if(hAt(z.x+Math.cos(a)*d,z.z+Math.sin(a)*d)<0){if(!best||d<best.d)best={a,d};break;}}}
    if(best){const pl=[];for(const o of [-9,0,9]){const px=Math.cos(best.a)*(best.d+6)-Math.sin(best.a)*o,pz=Math.sin(best.a)*(best.d+6)+Math.cos(best.a)*o;pl.push(mat4(px,.6-y0,pz,-best.a,18,.5,3));}
      const m=inst(box,lmc(0x6a5a46),pl);if(m)g.add(m);}}}
// trees in a forest, by the biome under each tree
function forestGame(f,g){const n=Math.min(320,Math.max(6,Math.round(f.r*f.r/20))),T={trunk:[],crown:[],pine:[],cap:[],palm:[],frond:[],cact:[]};
  for(let i=0;i<n;i++){const a=i*2.39996,rr=f.r*.95*Math.sqrt((i+.5)/n)+(hash(f.x,i)-.5)*2.5,x=Math.cos(a)*rr,z=Math.sin(a)*rr,wx=f.x+x,wz=f.z+z;if(!inside(wx,wz)||hAt(wx,wz)<.4)continue;
    const y=hAt(wx,wz),b=bioAt(wx,wz),s=.8+hash(i,f.z)*.6,k=hash(wx,wz);
    if(b===1){if(k<.7){T.palm.push(mat4(x,y,z,k*6,s));T.frond.push(mat4(x,y+6.2*s,z,k*9,s));}else T.cact.push(mat4(x,y,z,k*6,s));}
    else if(b===2||k<.4){T.pine.push(mat4(x,y,z,k*6,s));if(b===2)T.cap.push(mat4(x,y+5.6*s,z,k*6,s));}
    else{T.trunk.push(mat4(x,y,z,0,s));T.crown.push(mat4(x,y+3.6*s,z,k*6,s*(.9+k*.3)));}}
  const add=(k,geo,col)=>{const m=inst(gc(k,geo),lmc(col),T[k.slice(2)]);if(m)g.add(m);};
  add('t_trunk',()=>new THREE.CylinderGeometry(.18,.28,3.8,5).translate(0,1.9,0),0x4a3a2a);
  add('t_crown',()=>new THREE.IcosahedronGeometry(2.4,0).scale(1,.85,1),0x3a5c2a);
  add('t_pine',()=>new THREE.ConeGeometry(1.7,7.2,7).translate(0,3.8,0),0x223c26);
  add('t_cap',()=>new THREE.ConeGeometry(.9,2.2,7),0xe8eef2);
  add('t_palm',()=>new THREE.CylinderGeometry(.16,.24,6.4,5).translate(0,3.2,0),0x7a6248);
  add('t_frond',()=>new THREE.ConeGeometry(2.8,1.1,7).rotateX(Math.PI),0x5c7e34);
  add('t_cact',()=>new THREE.CylinderGeometry(.32,.38,3,6).translate(0,1.5,0),0x4e7a3a);}
// rocks on steep ground (the battle scatters them by slope)
function rocksGame(){const out=[],cs=7.5,col=[0x837d72,0xa08a6c,0x8a8a8a];const lists=[[],[],[]];
  for(let z=-M.H/2+cs;z<M.H/2-cs;z+=cs)for(let x=-M.W/2+cs;x<M.W/2-cs;x+=cs){const jx=x+(hash(x,z)-.5)*cs,jz=z+(hash(z,x)-.5)*cs,h=hAt(jx,jz);if(h<.3)continue;
    const sl=Math.hypot(hAt(jx+2,jz)-hAt(jx-2,jz),hAt(jx,jz+2)-hAt(jx,jz-2))/4;if(sl<.32||hash(jx*.7,jz*1.3)>Math.min(.75,sl))continue;
    const s=.6+hash(jz,jx)*1.6;lists[bioAt(jx,jz)].push(mat4(jx,h-.2*s,jz,hash(jx,1)*6,s*1.3,s,s*1.1));if(lists[0].length+lists[1].length+lists[2].length>4000)break;}
  const g=new THREE.Group();lists.forEach((L,i)=>{const m=inst(gc('glRock',()=>new THREE.DodecahedronGeometry(1,0)),lmc(col[i]),L);if(m)g.add(m);});return g;}
// a line's surface: on the ground, or a deck over water (piers beneath)
const DECK=6;
function lineY(x,z){const h=hAt(x,z);return h<.35?DECK:Math.max(.15,h);}
function ribbonG(pts,w,col,lift,off){if(pts.length<2)return null;const P=[],I=[];
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,[x,z]=pts[i],y=lineY(x,z)+lift;
    for(const s of [-1,1]){const o=(off||0)+s*w/2;P.push(x+nx*o,y,z+nz*o);}if(i)I.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.renderOrder=3;return m;}
function along(pts,step,fn){let acc=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;
    while(acc<=L){const t=acc/L;fn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0]));acc+=step;}acc-=L;}}
function linesGame(root){const piers=[],dash=[],slp=[];
  const pier=(x,z)=>{if(hAt(x,z)<.35)piers.push(mat4(x,Math.min(0,hAt(x,z))-1,z,0,1.6,DECK+1-Math.min(0,hAt(x,z)),1.6));};
  for(const r of M.roads){for(const [w,c,l,o] of [[6.4,0x8a867c,.1,0],[5.4,0x46484b,.14,0],[.16,0xd8d4c4,.17,2.35],[.16,0xd8d4c4,.17,-2.35]]){const m=ribbonG(r.pts,w,ST.sel&&ST.sel.o===r&&w>5&&w<6?0x8a7a40:c,l,o);if(m)root.add(m);}
    along(r.pts,6,(x,z,a)=>dash.push(mat4(x,lineY(x,z)+.18,z,-a,2.6,.02,.2)));along(r.pts,14,pier);}
  for(const r of M.rails){for(const [w,c,l,o] of [[3.6,ST.sel&&ST.sel.o===r?0x9a8a40:0x7d7466,.12,0],[.12,0xa8aeb4,.36,.72],[.12,0xa8aeb4,.36,-.72]]){const m=ribbonG(r.pts,w,c,l,o);if(m)root.add(m);}
    along(r.pts,1.15,(x,z,a)=>slp.push(mat4(x,lineY(x,z)+.2,z,-a+Math.PI/2,2.5,.14,.28)));along(r.pts,14,pier);}
  const add=(L,geo,col)=>{const m=inst(geo,lmc(col),L);if(m)root.add(m);};
  add(dash,gc('glBox0',()=>new THREE.BoxGeometry(1,1,1)),0xd8c060);add(slp,gc('glBox0',()=>new THREE.BoxGeometry(1,1,1)),0x4a3a2c);
  add(piers,gc('glPier',()=>new THREE.BoxGeometry(1,1,1).translate(0,.5,0)),0x8e8a82);
  // bridge decks' sides: the deck slab under the surface where it is lifted
  for(const r of M.roads.concat(M.rails))if(r.pts.some(p=>hAt(p[0],p[1])<.35)){const m=ribbonG(r.pts,M.roads.includes(r)?6.8:4.2,0x6e6a62,-.6);if(m)root.add(m);}}
function viewPanel(){const el=$('#edView');if(!el)return;
  el.innerHTML=`<p class="edH">View</p><div class="edSeg"><button data-look="0" aria-pressed="${!LOOK.on}">Editor</button><button data-look="1" aria-pressed="${LOOK.on}">Game look</button></div>
    <label class="edRow"><span>Time of day</span><select id="edTod">${TOD_LIST.map(([k,n])=>`<option value="${k}" ${LOOK.tod===k?'selected':''}>${n}</option>`).join('')}</select></label>
    <button class="edWide" id="edExact" title="Build the map in the battle's own renderer, with the starting armies">Exact game view</button>
    <p class="edTip"><kbd>G</kbd> switches the look. Game look stays editable; Exact game view takes a few seconds to build and comes back here.</p>`;}
// ---------- the panels ----------
function status(){const h=mouse.hit;$('#edStat').textContent=h&&h.in?`x ${h.x.toFixed(0)}  z ${h.z.toFixed(0)}  ·  height ${h.y.toFixed(1)} m${h.y<0?' (water)':''}`:'';}
function top(){if(!root)return;$('#edName').value=M.name;$('#edSize').textContent=`${M.W} × ${M.H} m`;$('#edUndo').disabled=!undoS.length;$('#edRedo').disabled=!redoS.length;
  $('#edSaved').textContent=ST.libId?(ST.dirty?'Unsaved changes':'Saved to the library'):(ST.dirty?'Not saved yet':'');}
const TABS=[['terrain','Terrain'],['paint','Biomes'],['bases','Bases'],['assets','Assets'],['roads','Roads']];
function panel(){if(!root)return;const P=$('#edPanel');let h='';
  $('#edTabs').innerHTML=TABS.map(([k,n])=>`<button data-tab="${k}" aria-pressed="${ST.tab===k}">${n}</button>`).join('');
  const sl=(id,lbl,min,max,step,v,suf)=>`<label class="edRow"><span>${lbl}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${v}${suf||''}</output></label>`;
  if(ST.tab==='terrain'){h+=`<p class="edH">Brush</p><div class="edGrid">${[['raise','Raise'],['lower','Lower'],['smooth','Smooth'],['flatten','Flatten'],['water','Dig water'],['ground','Fill to ground']].map(([k,n])=>`<button data-tool="${k}" aria-pressed="${ST.tool===k}">${n}</button>`).join('')}</div>`
    +sl('edSz','Size',4,120,1,ST.size,' m')+sl('edStr','Strength',.05,1,.05,ST.str)
    +`<p class="edTip">Sea level is 0 m: lower the ground below it to make water. Boats need about 1 m of depth. Flatten keeps the height where the stroke starts. Base sites are levelled for you in battle.</p>
      <p class="edTip"><kbd>[</kbd> <kbd>]</kbd> brush size · <kbd>Ctrl Z</kbd> undo</p><button class="edWide ghost" id="edFlat">Reset all ground to flat</button>`;}
  else if(ST.tab==='paint'){h+=`<p class="edH">Spray</p><div class="edGrid">${[[0,'Grass'],[1,'Desert'],[2,'Snow']].map(([k,n])=>`<button data-paint="${k}" aria-pressed="${ST.paint===k}" class="bio${k}">${n}</button>`).join('')}</div>`
    +sl('edSz','Size',4,120,1,ST.size,' m')+`<p class="edTip">The ground, trees, buildings and effects follow the biome you paint: sand dunes, palms and adobe in the desert; snow, pines and snow on the roofs in the snow.</p>
      <p class="edH">Whole map</p><div class="edGrid">${[[0,'All grass'],[1,'All desert'],[2,'All snow']].map(([k,n])=>`<button data-fill="${k}">${n}</button>`).join('')}</div>`;}
  else if(ST.tab==='bases'){h+=`<p class="edH">Place</p><div class="edList">${BASES.map((b,i)=>`<button data-base="${i}" aria-pressed="${ST.base===i}"><i style="background:#${(BASE_COL[b.t]).toString(16).padStart(6,'0')}"></i>${b.n}</button>`).join('')}</div>
      <p class="edTip">Each HQ is a start point: a map needs at least two. Unused HQs become neutral fortresses. A port needs water close by; a city fills a town with high-rise blocks.</p>
      <p class="edH">On this map (${M.zones.length})</p><div class="edList sm">${M.zones.map((z,i)=>`<button data-zone="${i}" aria-pressed="${ST.sel&&ST.sel.o===z}"><i style="background:#${(BASE_COL[z.type]).toString(16).padStart(6,'0')}"></i>${esc(z.name)}</button>`).join('')||'<span class="edTip">None yet</span>'}</div>`;}
  else if(ST.tab==='assets'){const q=(ST.q||'').toLowerCase();h+=`<input class="edSearch" id="edQ" placeholder="Search assets" value="${esc(ST.q||'')}">`;
    for(const c of ASSETS){const it=c.items.filter(a=>!q||a.n.toLowerCase().includes(q)||c.cat.toLowerCase().includes(q));if(!it.length)continue;
      h+=`<p class="edH">${c.cat}</p><div class="edList">${it.map(a=>`<button data-asset="${a.id}" aria-pressed="${ST.asset===a.id}">${a.n}</button>`).join('')}</div>`;}
    if(ST.asset==='forest')h+=sl('edFr','Forest radius',8,90,1,ST.forestR,' m');
    h+=`<p class="edTip">Click to place, keep clicking to place more. <kbd>R</kbd> or <kbd>Shift</kbd>+wheel turns it. <kbd>Esc</kbd> stops placing.</p>`;}
  else if(ST.tab==='roads'){h+=roadsPanel();}
  // the selected object
  const s=ST.sel;if(s){h+=`<div class="edSel"><p class="edH">Selected</p>`;
    if(s.kind==='zone'){const z=s.o;h+=`<label class="edRow"><span>Name</span><input id="edZn" value="${esc(z.name)}"></label>
        <label class="edRow"><span>Type</span><select id="edZt">${[['hq','HQ (start)'],['town','Town'],['fortress','Fortress'],['airbase','Airbase']].map(([k,n])=>`<option value="${k}" ${z.type===k?'selected':''}>${n}</option>`).join('')}</select></label>
        ${z.type!=='airbase'?`<label class="edChk"><input type="checkbox" id="edZp" ${z.port?'checked':''}> Port (on the water)</label>`:''}${z.type==='town'?`<label class="edChk"><input type="checkbox" id="edZc" ${z.city?'checked':''}> City</label>`:''}
        ${hAt(z.x,z.z)<.3?'<p class="edWarn">This base stands in water.</p>':''}`;}
    else if(s.kind==='prop'){h+=`<p>${esc(propName(s.o))}</p><div class="edGrid"><button id="edRl">Turn left</button><button id="edRr">Turn right</button></div>`;}
    else if(s.kind==='forest')h+=sl('edFs','Forest radius',8,90,1,s.o.r,' m');
    else h+=linePanel(s);
    h+=`<button class="edWide danger" id="edDel">Delete</button></div>`;}
  P.innerHTML=h;viewPanel();}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lineLen=p=>{let n=0;for(let i=1;i<p.length;i++)n+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return n;};
function onPanelClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(linesClick(b,d))return;
  if(d.look!=null){setLook(d.look==='1');return;}if(b.id==='edExact'){exactView();return;}
  if(d.tab){ST.tab=d.tab;ST.asset=null;ST.base=null;if(draw){draw=null;updPreview();}updGhost();updBrush();panel();return;}
  if(d.tool){ST.tool=d.tool;panel();return;}if(d.paint){ST.paint=+d.paint;panel();return;}
  if(d.fill){push();M.bio.fill(+d.fill);updTerrain(0,0,nxOf(M.W),nxOf(M.H));panel();return;}
  if(d.base){const i=+d.base;ST.base=ST.base===i?null:i;ST.sel=null;panel();return;}
  if(d.zone){const z=M.zones[+d.zone];V.tx=z.x;V.tz=z.z;select({kind:'zone',o:z});return;}
  if(d.asset){ST.asset=ST.asset===d.asset?null:d.asset;ST.sel=null;updGhost();panel();return;}
  if(d.line){if(d.line==='select'){ST.lineTool='select';}else{ST.lineTool='draw';ST.line=d.line;}draw=null;updPreview();panel();return;}
  if(d.curve){ST.curve=d.curve;updPreview();panel();return;}
  if(b.id==='edFlat'){ask('Make all the ground flat again? Undo can bring it back.','Flatten').then(ok=>{if(!ok)return;push();M.hgt.fill(H0);updTerrain(0,0,nxOf(M.W),nxOf(M.H));rebuildObjects();rebuildLines();});return;}
  if(b.id==='edFin'){finishLine();return;}if(b.id==='edDel'){delSel();return;}
  if(b.id==='edRl'){rotSel(-Math.PI/8);return;}if(b.id==='edRr'){rotSel(Math.PI/8);return;}}
function onPanelInput(e){const t=e.target,v=t.value,out=t.parentElement&&t.parentElement.querySelector('output');
  if(t.id==='edSz'){ST.size=+v;if(out)out.textContent=v+' m';updBrush();}else if(t.id==='edStr'){ST.str=+v;if(out)out.textContent=v;}
  else if(t.id==='edFr'){ST.forestR=+v;if(out)out.textContent=v+' m';updGhost();}
  else if(t.id==='edFs'&&ST.sel){ST.sel.o.r=+v;if(out)out.textContent=v+' m';rebuildObjects();ST.dirty=true;}
  else if(t.id==='edQ'){ST.q=v;const pos=t.selectionStart;panel();const q=$('#edQ');q.focus();q.setSelectionRange(pos,pos);}
  else if(t.id==='edZn'&&ST.sel){ST.sel.o.name=v.slice(0,40);ST.dirty=true;}}
function onPanelChange(e){const t=e.target,s=ST.sel;if(t.id==='edAttach'){ST.attach=t.checked;return;}if(t.id==='edTod'){setTod(t.value);return;}if(!s||s.kind!=='zone')return;push();
  if(t.id==='edZt'){s.o.type=t.value;if(t.value==='airbase')s.o.port=false;if(t.value!=='town')s.o.city=false;}else if(t.id==='edZp')s.o.port=t.checked;else if(t.id==='edZc')s.o.city=t.checked;
  rebuildObjects();panel();}
// ---------- library ----------
// the shared library is the artifact's database: maps/{id} (name, size, bases, author, time, thumbnail, parts) and
// mapdata/{id}~{k} (the gzipped map in base64, split in parts under the document size limit). Without it: this browser + files.
const LIB={db:null,user:null,ok:null,me:null};
async function libInit(){if(LIB.ok!==null)return LIB.ok;try{if(window.claude&&claude.use){LIB.db=await claude.use('db');LIB.user=await claude.use('user');}}catch(e){LIB.db=null;}
  LIB.ok=!!LIB.db;if(LIB.user)try{LIB.me=await LIB.user.id();}catch(e){}return LIB.ok;}
async function gz(str,dir){if(typeof CompressionStream==='undefined')return null;const s=dir?new CompressionStream('gzip'):new DecompressionStream('gzip');
  const w=new Blob([str]).stream().pipeThrough(s);return dir?new Uint8Array(await new Response(w).arrayBuffer()):await new Response(w).text();}
const toB64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);};
const fromB64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
async function encode(){const js=JSON.stringify(SIM.edPack(M));const z=await gz(js,true);return z?{enc:'gz',s:toB64(z)}:{enc:'json',s:js};}
async function decode(enc,s){const js=enc==='gz'?await gz(fromB64(s),false):s;return SIM.edUnpack(JSON.parse(js));}
function thumbCanvas(d,TW){const keep=M;M=Object.assign({zones:[],roads:[]},d);try{return thumbC(TW);}finally{M=keep;}}
function thumb(){return thumbC(200).toDataURL('image/jpeg',.7);}
function thumbC(TW){const W=TW,H=Math.round(TW*M.H/M.W),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),o=[0,0,0];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const wx=-M.W/2+(i+.5)/W*M.W,wz=-M.H/2+(j+.5)/H*M.H,h=hAt(wx,wz);tcol(wx,wz,h,0,o,0);if(h<0){o[0]=o[0]*.4+.12;o[1]=o[1]*.5+.25;o[2]=o[2]*.4+.38;}
    const k=(j*W+i)*4;im.data[k]=o[0]*255;im.data[k+1]=o[1]*255;im.data[k+2]=o[2]*255;im.data[k+3]=255;}
  x.putImageData(im,0,0);for(const L of M.roads){x.strokeStyle='#333';x.lineWidth=1.5;x.beginPath();L.pts.forEach((p,i)=>{const px=(p[0]/M.W+.5)*W,py=(p[1]/M.H+.5)*H;i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();}
  for(const z of M.zones){x.fillStyle='#'+BASE_COL[z.type].toString(16).padStart(6,'0');x.beginPath();x.arc((z.x/M.W+.5)*W,(z.z/M.H+.5)*H,z.type==='hq'?4:3,0,7);x.fill();}
  return c;}
function meta(){return {name:M.name,W:M.W,H:M.H,hq:M.zones.filter(z=>z.type==='hq').length,bases:M.zones.length,at:Date.now(),thumb:thumb()};}
const LKEY='dawgs.edmaps';
function localIdx(){try{return JSON.parse(localStorage.getItem(LKEY)||'{}');}catch(e){return {};}}
async function libSave(asNew,quiet){if(!quiet)M.name=($('#edName').value||'Untitled map').slice(0,48);const ok=await libInit();toast('Saving…');
  try{const id=!asNew&&ST.libId||('m'+Date.now().toString(36)+uid().slice(0,4)),d=await encode(),parts=[],PS=190000;for(let i=0;i<d.s.length;i+=PS)parts.push(d.s.slice(i,i+PS));
    const m=Object.assign(meta(),{enc:d.enc,parts:parts.length,by:LIB.me||null,v:1,skirmish:!!ST.libSkirmish,desc:M.desc||''});
    if(ok){for(let k=0;k<parts.length;k++)await LIB.db.doc(`mapdata/${id}~${k}`).set({d:parts[k]});await LIB.db.doc(`maps/${id}`).set(m);}
    else{const I=localIdx();I[id]=m;localStorage.setItem(LKEY,JSON.stringify(I));localStorage.setItem(LKEY+'.'+id,JSON.stringify({enc:d.enc,s:d.s}));}
    ST.libId=id;ST.dirty=false;top();toast((ok?`Saved "${M.name}" to the team library`:`Saved "${M.name}" in this browser (the shared library isn't available here)`)+(ST.libSkirmish?' and the Skirmish list':''));
    if(ST.libSkirmish&&MapEditor.onSkirmish)MapEditor.onSkirmish();}
  catch(e){console.error(e);toast('Could not save: '+(e&&e.message||e));}}
async function libList(){const ok=await libInit();if(ok){const s=await LIB.db.collection('maps').get();return s.docs.map(d=>Object.assign({id:d.id},d.data()));}
  const I=localIdx();return Object.keys(I).map(id=>Object.assign({id},I[id]));}
async function libLoad(id){const ok=await libInit();let d;
  if(ok){const m=(await LIB.db.doc(`maps/${id}`).get()).data();let s='';for(let k=0;k<m.parts;k++)s+=(await LIB.db.doc(`mapdata/${id}~${k}`).get()).data().d;d=await decode(m.enc,s);}
  else{const o=JSON.parse(localStorage.getItem(LKEY+'.'+id)||'null');if(!o)throw new Error('missing');d=await decode(o.enc,o.s);}
  return d;}
async function libDel(id){const ok=await libInit();if(ok){const m=(await LIB.db.doc(`maps/${id}`).get()).data();await LIB.db.doc(`maps/${id}`).delete();for(let k=0;k<(m&&m.parts||0);k++)await LIB.db.doc(`mapdata/${id}~${k}`).delete();}
  else{const I=localIdx();delete I[id];localStorage.setItem(LKEY,JSON.stringify(I));localStorage.removeItem(LKEY+'.'+id);}}
// ---------- the start screen: every map as a card (the game's own maps and the team library), New map first; the column on the
// left shows the selected card and what you can do with it (Edit map, Add to Skirmish, Delete map) ----------
const HOME={items:[],sel:null,filter:'all',sort:'at',view:'grid',game:null,names:{}};
async function gameMaps(){if(HOME.game)return HOME.game;try{const r=await fetch('mdl/edmaps/index.json');HOME.game=r.ok?await r.json():[];}catch(e){HOME.game=[];}try{for(const g of HOME.game){const d=SIM.MAPS&&SIM.MAPS[g.id];if(d&&d.name)g.name=d.name;}}catch(e){}return HOME.game;}   /* (v26.88) names as the game has them */
async function gameLoad(id){const r=await fetch('mdl/edmaps/'+id+'.json');if(!r.ok)throw new Error('missing');const o=await r.json(),m=decode(o.enc,o.s);try{const d=SIM.MAPS&&SIM.MAPS[id];if(m&&d&&d.name)m.name=d.name;}catch(e){}return m;}
async function refreshHome(){const L=$('#hmGrid');L.innerHTML='<p class="edTip">Loading maps…</p>';
  let lib=[],err=null;try{lib=await libList();}catch(e){err=e;}const game=await gameMaps(),ok=LIB.ok;
  if(ok&&LIB.user){try{const ps=await LIB.user.profiles([...new Set(lib.map(m=>m.by).filter(Boolean))]);for(const k in ps)HOME.names[k]=ps[k].name||'';}catch(e){}}
  HOME.items=lib.map(m=>Object.assign({src:'lib'},m)).concat(game.map(m=>Object.assign({src:'game',at:0},m)));
  if(HOME.sel&&!HOME.items.some(i=>i.src===HOME.sel.src&&i.id===HOME.sel.id))HOME.sel=null;
  $('#hmWhere').textContent=ok?'Team library: everyone working on the game sees these maps.':'This browser only: the shared team library is not available here. Export a map to a file to share it.';
  if(err)$('#hmWhere').textContent='Could not read the team library: '+(err&&err.message||err);
  drawHome();}
function homeList(){let L=HOME.items.filter(i=>HOME.filter==='all'||i.src===HOME.filter);
  const by={at:(a,b)=>(b.at||0)-(a.at||0)||a.name.localeCompare(b.name),name:(a,b)=>a.name.localeCompare(b.name),size:(a,b)=>b.W*b.H-a.W*a.H};return L.sort(by[HOME.sort]);}
function cardSub(m){return `${m.W} × ${m.H} m · ${m.hq||0} HQ · ${m.bases||0} bases`;}
function cardWhen(m){return m.src==='game'?`Game map · ${m.mode}`:(m.at?new Date(m.at).toLocaleString([], {dateStyle:'short',timeStyle:'short'}):'');}
function drawHome(){const L=homeList(),sel=HOME.sel;
  $$('#hmFilter button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===HOME.filter)));$('#hmSort').value=HOME.sort;
  $$('#hmView button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===HOME.view)));
  const g=$('#hmGrid');g.className=HOME.view==='list'?'hmList':'hmCards';
  g.innerHTML=(HOME.filter!=='game'?`<button class="hmCard hmNew" data-new="1"><span class="hmPlus">+</span><b>New map</b><small>A flat 900 × 520 m plain</small></button>`:'')+
    L.map(m=>`<button class="hmCard${sel&&sel.src===m.src&&sel.id===m.id?' on':''}" data-src="${m.src}" data-id="${esc(m.id)}"><span class="hmImg">${m.thumb?`<img src="${m.thumb}" alt="">`:''}${m.skirmish?'<i class="hmChip">Skirmish</i>':''}</span>
      <b>${esc(m.name)}</b><small>${cardSub(m)}</small><small class="hmWhen">${esc(cardWhen(m))}${m.src==='lib'&&m.by&&HOME.names[m.by]?' · '+esc(HOME.names[m.by]):''}</small></button>`).join('')+
    (L.length?'':`<p class="edTip">${HOME.filter==='lib'?'No maps saved in the library yet.':'No maps.'}</p>`);
  // the details column
  const D=$('#hmDetail');
  if(!sel){D.innerHTML=`<p class="edTip">Pick a map to see it here, or start a <b>New map</b>.</p>`;}
  else{const m=sel;D.innerHTML=`${m.thumb?`<img class="hmBig" src="${m.thumb}" alt="">`:''}<h3>${esc(m.name)}</h3>
    <p class="edTip">${m.src==='game'?`One of the game's ${esc(m.mode)} maps. Editing it makes your own copy in the library; the game's map stays as it is.`:'In the team library.'}</p>
    <dl><dt>Size</dt><dd>${m.W} × ${m.H} m</dd><dt>Bases</dt><dd>${m.bases||0} (${m.hq||0} HQ)</dd>
      ${m.src==='lib'?`<dt>Saved</dt><dd>${m.at?new Date(m.at).toLocaleString():''}</dd>${m.by&&HOME.names[m.by]?`<dt>By</dt><dd>${esc(HOME.names[m.by])}</dd>`:''}`:''}
      <dt>Skirmish</dt><dd>${m.skirmish?'On the Skirmish list':'Not on the Skirmish list'}</dd></dl>${m.desc?`<p class="edTip">${esc(m.desc)}</p>`:''}`;}
  const ed=$('#hmEdit'),sk=$('#hmSkirm'),de=$('#hmDel'),ex=$('#hmExport');ed.disabled=!sel;ex.disabled=!sel;
  de.disabled=!sel||sel.src!=='lib';de.title=sel&&sel.src==='game'?"The game's own maps can't be deleted":'';
  if(!sel){sk.disabled=true;sk.textContent='Add to Skirmish';}
  else if(sel.src==='game'){sk.disabled=!!sel.skirmish||(sel.hq||0)<2;sk.textContent=sel.skirmish?'Already in Skirmish':'Add a copy to Skirmish';sk.title=(sel.hq||0)<2?'It needs at least two HQs':'';}
  else{sk.disabled=!sel.skirmish&&(sel.hq||0)<2;sk.textContent=sel.skirmish?'Remove from Skirmish':'Add to Skirmish';sk.title=!sel.skirmish&&(sel.hq||0)<2?'It needs at least two HQs':'';}}
function showHome(){$('#edHome').hidden=false;HOME.on=true;refreshHome();}
function hideHome(){$('#edHome').hidden=true;HOME.on=false;}
async function editItem(m){try{toast('Opening…');let d;
    if(m.src==='game'){d=await gameLoad(m.id);d.name=m.name+' (edited)';load(d);ST.libId=null;ST.libSkirmish=false;ST.dirty=true;}
    else{d=await libLoad(m.id);load(d);ST.libId=m.id;ST.libSkirmish=!!m.skirmish;ST.dirty=false;}
    hideHome();top();panel();toast(`Opened "${M.name}"`);}catch(e){toast('Could not open it: '+(e&&e.message||e));}}
async function setSkirmish(m,on){const ok=await libInit();
  if(ok)await LIB.db.doc(`maps/${m.id}`).update({skirmish:on});else{const I=localIdx();if(I[m.id]){I[m.id].skirmish=on;localStorage.setItem(LKEY,JSON.stringify(I));}}
  if(ST.libId===m.id)ST.libSkirmish=on;if(MapEditor.onSkirmish)MapEditor.onSkirmish();}
async function onHomeClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.new){if(ST.dirty&&!await ask('Start a new map? Changes you have not saved will be lost.','New map'))return;load(blank(900,520));ST.libId=null;ST.libSkirmish=false;ST.dirty=false;hideHome();top();return;}
  if(d.src){const m=HOME.items.find(i=>i.src===d.src&&i.id===d.id);if(e.detail>=2&&m){if(ST.dirty&&!await ask('Open another map? Changes you have not saved will be lost.','Open it'))return;editItem(m);return;}HOME.sel=m||null;drawHome();return;}
  if(d.f){HOME.filter=d.f;drawHome();return;}if(d.v){HOME.view=d.v;try{localStorage.setItem('dawgs.edview',d.v);}catch(_){}drawHome();return;}
  const m=HOME.sel;
  if(b.id==='hmEdit'&&m){if(ST.dirty&&!await ask('Open another map? Changes you have not saved will be lost.','Open it'))return;editItem(m);return;}
  if(b.id==='hmSkirm'&&m){
    if(m.src==='lib'){b.disabled=true;try{await setSkirmish(m,!m.skirmish);m.skirmish=!m.skirmish;toast(m.skirmish?`"${m.name}" is on the Skirmish list`:`"${m.name}" is off the Skirmish list`);}catch(err){toast('Could not change it: '+(err&&err.message||err));}drawHome();return;}
    b.disabled=true;try{const d0=await gameLoad(m.id);d0.name=m.name+' (copy)';const keep=M,kid=ST.libId,ks=ST.libSkirmish,kd=ST.dirty;M=Object.assign(blank(d0.W,d0.H),d0);
      ST.libId=null;ST.libSkirmish=true;await libSave(true,true);M=keep;ST.libId=kid;ST.libSkirmish=ks;ST.dirty=kd;await refreshHome();}catch(err){toast('Could not add it: '+(err&&err.message||err));drawHome();}return;}
  if(b.id==='hmDel'&&m&&m.src==='lib'){if(!await ask(`Delete "${esc(m.name)}" from the library? It goes for everyone${m.skirmish?', and comes off the Skirmish list':''}.`,'Delete'))return;
    try{await libDel(m.id);if(ST.libId===m.id)ST.libId=null;HOME.sel=null;if(m.skirmish&&MapEditor.onSkirmish)MapEditor.onSkirmish();}catch(err){toast('Could not delete it: '+(err&&err.message||err));}refreshHome();return;}
  if(b.id==='hmExport'&&m){try{const d0=m.src==='game'?await gameLoad(m.id):await libLoad(m.id);exportFile(d0);}catch(err){toast('Could not export it: '+(err&&err.message||err));}return;}
  if(b.id==='hmImport'){$('#edFile').click();return;}
  if(b.id==='hmBack'){toMenu();return;}
  if(b.id==='hmResume'){hideHome();return;}}
function exportFile(d){const js=JSON.stringify(SIM.edPack(d)),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([js],{type:'application/json'}));a.download=(d.name||'map').replace(/[^\w-]+/g,'_')+'.dawgsmap.json';a.click();}
// the library maps on the Skirmish list, ready to play (menus register them: SIM.edRegister)
async function skirmishMaps(){const ok=await libInit();let list;
  if(ok){const s=await LIB.db.collection('maps').get();list=s.docs.map(d=>Object.assign({id:d.id},d.data()));}else{const I=localIdx();list=Object.keys(I).map(id=>Object.assign({id},I[id]));}
  const out=[];for(const m of list.filter(m=>m.skirmish)){try{out.push({id:m.id,name:m.name,by:m.by,byName:HOME.names[m.by]||'',at:m.at,thumb:m.thumb,d:await libLoad(m.id)});}catch(e){console.warn('[Dawgs] library map',m.id,e);}}
  return out;}
// a question in the editor's own dialog (native confirm/alert can be blocked where the game is published): resolves true / false
function ask(html,ok,info){const box=$('#edAsk');box.innerHTML=`<div class="edAskBox"><div>${html}</div><footer>${info?'':'<button class="ghost" data-a="0">Cancel</button>'}<button data-a="1">${ok||'OK'}</button></footer></div>`;box.hidden=false;
  return new Promise(res=>{const done=v=>{box.hidden=true;box.onclick=null;window.removeEventListener('keydown',kd,true);res(v);},kd=e=>{e.stopImmediatePropagation();if(e.key==='Escape')done(false);else if(e.key==='Enter')done(true);};
    window.addEventListener('keydown',kd,true);box.onclick=e=>{const b=e.target.closest('button');if(b)done(b.dataset.a==='1');else if(e.target===box)done(false);};});}
function toast(t){const el=$('#edToast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,3200);}
// ---------- test play ----------
function problems(){const p=[],hq=M.zones.filter(z=>z.type==='hq');if(hq.length<2)p.push('Place at least two HQs (army start points).');
  for(const z of M.zones)if(hAt(z.x,z.z)<.3)p.push(`${z.name} stands in water.`);
  for(let i=0;i<M.zones.length;i++)for(let j=i+1;j<M.zones.length;j++){const a=M.zones[i],b=M.zones[j];if(Math.hypot(a.x-b.x,a.z-b.z)<ZR(a.type)+ZR(b.type)+6)p.push(`${a.name} and ${b.name} are too close together.`);}
  for(const z of M.zones)if(!inside(z.x,z.z,ZR(z.type)+8))p.push(`${z.name} is too close to the edge of the map.`);
  return p;}
function testPlay(){M.name=$('#edName').value||M.name;const p=problems();if(p.length){ask('Before a test battle:<ul><li>'+p.slice(0,6).map(esc).join('</li><li>')+'</li></ul>',null,true);return;}
  if(!MapEditor.hooks||!MapEditor.hooks.play)return;close(true);MapEditor.hooks.play(M);}
// (26.83) the exact game view: the battle's renderer builds this map with the starting armies, held at the start (menus.js edPreview);
// it opens on the spot you are looking at and comes back to the spot you were looking at there
function exactView(){M.name=$('#edName').value||M.name;const p=problems();if(p.length){ask('Before the game view:<ul><li>'+p.slice(0,6).map(esc).join('</li><li>')+'</li></ul>',null,true);return;}
  if(!MapEditor.hooks||!MapEditor.hooks.preview)return;close(true);MapEditor.hooks.preview(M,{x:V.tx,z:V.tz,d:V.d,yaw:V.yaw,pitch:V.pitch},LOOK.tod);}
function setView(v){if(!v)return;Object.assign(V,{tx:v.x,tz:v.z,d:v.d,yaw:v.yaw,pitch:Math.max(.25,Math.min(1.45,v.pitch))});}
// ---------- open / close ----------
function load(d){M=Object.assign(blank(d.W,d.H),d);if(!(M.hgt instanceof Float32Array))M.hgt=new Float32Array(M.hgt);if(!M.bio)M.bio=new Uint8Array(bxOf(M.W)*bxOf(M.H));
  for(const k of ['zones','props','forests','roads','rails'])M[k]=M[k]||[];for(const z of M.zones)if(!z.k)z.k=uid();for(const r of M.roads.concat(M.rails))lineNormalize(r);undoS.length=0;redoS.length=0;ST.sel=null;draw=null;
  V.tx=0;V.tz=0;V.d=Math.max(M.W,M.H)*1.08;V.pitch=1.0;if(scene){buildTerrain();rebuildObjects();rebuildLines();updPreview();panel();top();}}
function build(){root=document.createElement('div');root.id='edRoot';root.hidden=true;
  root.innerHTML=`<canvas id="edCv"></canvas><div id="edTags"></div>
  <header id="edTop"><b class="edBrand">MAP EDITOR</b><input id="edName" maxlength="48" aria-label="Map name"><span id="edSize" class="num"></span>
    <button id="edNew" class="ghost">New</button><button id="edLibB" class="ghost" title="All maps: open, add to Skirmish, delete">Maps</button><button id="edSave">Save</button><button id="edSaveAs" class="ghost">Save as copy</button>
    <button id="edUndo" class="ghost" title="Undo (Ctrl Z)">Undo</button><button id="edRedo" class="ghost" title="Redo (Ctrl Y)">Redo</button><span id="edSaved"></span>
    <button id="edPlay" class="play">Test play</button><button id="edMenu" class="ghost" title="Leave the editor for the main menu">Main menu</button></header>
  <aside id="edSide"><nav id="edTabs"></nav><div id="edPanel"></div><div id="edView"></div></aside>
  <div id="edHelp"><span id="edStat" class="num"></span><span>Left click: use the tool / select and drag · Right drag: turn the view · Middle drag: move · Wheel: zoom · WASD: move · Q E: turn · Drag the yellow dots on the border to resize the map</span></div>
  <div id="edToast" hidden></div><div id="edAsk" hidden></div><input type="file" id="edFile" accept=".json,application/json" hidden>
  <section id="edHome" hidden><aside class="hmSide"><b class="edBrand">MAP EDITOR</b><div id="hmDetail"></div>
      <div class="hmActs"><button id="hmEdit" class="play">Edit map</button><button id="hmSkirm">Add to Skirmish</button><button id="hmDel" class="danger">Delete map</button><button id="hmExport" class="ghost">Export to file</button></div>
      <footer><button id="hmImport" class="ghost">Import a map file</button><button id="hmResume" class="ghost">Back to the open map</button><button id="hmBack" class="ghost">Main menu</button></footer></aside>
    <main class="hmMain"><header><h2>Maps</h2><nav id="hmFilter"><button data-f="all">All</button><button data-f="lib">Library</button><button data-f="game">Game maps</button></nav>
      <span class="hmSp"></span><label class="hmSortL">Sort by <select id="hmSort"><option value="at">Last saved</option><option value="name">Name</option><option value="size">Size</option></select></label>
      <nav id="hmView"><button data-v="grid" title="Cards">▦</button><button data-v="list" title="List">☰</button></nav></header><p class="edTip" id="hmWhere"></p><div id="hmGrid"></div></main></section>`;
  document.body.appendChild(root);
  const css=document.createElement('style');css.textContent=`
#edRoot{position:fixed;inset:0;z-index:80;background:#10140d;color:var(--text,#ece6d2);font-family:var(--f-body,sans-serif);user-select:none}
#edRoot[hidden]{display:none}#edCv{position:absolute;inset:0;width:100%;height:100%;display:block}#edTags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.edTag{position:absolute;left:0;top:0;font:600 11px var(--f-display,sans-serif);letter-spacing:.06em;padding:2px 7px;background:rgba(14,17,11,.82);border-left:3px solid #aaa;white-space:nowrap}
.edTag.b_hq{border-color:#d8463a}.edTag.b_town{border-color:#4f8fd8}.edTag.b_fortress{border-color:#9aa0a8}.edTag.b_airbase{border-color:#5ad0e8}
#edTop{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:8px 12px;background:rgba(20,24,16,.94);border-bottom:1px solid var(--line,#38422c);flex-wrap:wrap}
.edBrand{font-family:var(--f-display,sans-serif);letter-spacing:.14em;color:var(--militia,#7cc94f);margin-right:6px}
#edName{font:inherit;font-size:15px;padding:5px 8px;width:220px;background:rgba(0,0,0,.35);color:inherit;border:1px solid var(--line-hi,#56643f)}
#edSize{font-family:var(--f-mono,monospace);font-size:12px;color:var(--dim,#a39c84);margin:0 6px}#edSaved{font-size:12px;color:var(--warn,#ffd25a);margin:0 6px}
#edRoot button{font:600 12px var(--f-display,sans-serif);letter-spacing:.06em;text-transform:uppercase;padding:6px 10px;border:1px solid var(--line-hi,#56643f);background:rgba(124,201,79,.14);color:inherit;cursor:pointer}
#edRoot button.ghost{background:rgba(255,255,255,.03)}#edRoot button:hover{border-color:var(--militia,#7cc94f)}#edRoot button:disabled{opacity:.4;cursor:default}
#edRoot button[aria-pressed="true"]{background:var(--militia,#7cc94f);color:#12150e;border-color:var(--militia,#7cc94f)}
#edRoot button.play{background:#c96a1a;border-color:#e08a3a;margin-left:auto}#edRoot button.danger{background:rgba(255,90,64,.15);border-color:#a04030}
#edSide{position:absolute;left:0;top:50px;bottom:30px;width:290px;background:rgba(20,24,16,.94);border-right:1px solid var(--line,#38422c);display:flex;flex-direction:column}
#edTabs{display:flex;border-bottom:1px solid var(--line,#38422c)}#edTabs button{flex:1;padding:9px 2px;border:0;background:none;font-size:11px}
#edTabs button[aria-pressed="true"]{background:none;color:var(--militia,#7cc94f);box-shadow:inset 0 -2px 0 var(--militia,#7cc94f)}
#edPanel{flex:1;overflow-y:auto;padding:8px 12px 16px}
#edRoot .edTag.elv{background:rgba(255,154,48,.9);color:#1a1208;font-size:10px;padding:1px 5px}
.edG2{grid-template-columns:1fr 1fr!important}.edElv{grid-template-columns:80px 1fr!important}.edStep{display:flex;align-items:center;justify-content:flex-end;gap:6px}.edStep b{min-width:56px;text-align:center;font-family:var(--f-mono,monospace);font-size:12px}.edStep button{padding:3px 10px}
#edView{flex:none;border-top:1px solid var(--line,#38422c);padding:2px 12px 10px;background:rgba(12,15,10,.5)}#edView .edH{margin-top:8px}#edView .edTip{margin:6px 0 0;font-size:11.5px}#edView .edWide{margin-top:4px}
.edSeg{display:grid;grid-template-columns:1fr 1fr;gap:4px}.edSeg button{padding:7px 4px}.edH{font:600 11px var(--f-display,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:var(--dim,#a39c84);margin:12px 0 6px}
.edGrid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-bottom:6px}.edGrid button{padding:7px 4px}
.edList{display:flex;flex-direction:column;gap:3px}.edList button{text-align:left;text-transform:none;letter-spacing:0;font-family:var(--f-body,sans-serif);font-size:13px;display:flex;align-items:center;gap:8px}
.edList i{width:10px;height:10px;flex:none;border-radius:50%}.edList.sm button{font-size:12px;padding:4px 8px}
.edRow{display:grid;grid-template-columns:80px 1fr 46px;align-items:center;gap:6px;margin:6px 0;font-size:12.5px}.edRow input[type=range]{width:100%}.edRow output{font-family:var(--f-mono,monospace);font-size:11px;text-align:right}
.edRow input:not([type=range]),.edRow select{grid-column:2/4;font:inherit;padding:4px 6px;background:rgba(0,0,0,.35);color:inherit;border:1px solid var(--line-hi,#56643f)}
.edChk{display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0}.edTip{font-size:12px;color:var(--dim,#a39c84);line-height:1.45;margin:6px 0}.edTip kbd{font-family:var(--f-mono,monospace);font-size:10.5px;color:var(--militia,#7cc94f)}
.edWarn{color:#ff8a70;font-size:12.5px}.edWide{width:100%;margin-top:8px}.edSel{border-top:1px solid var(--line,#38422c);margin-top:12px;padding-top:2px}
.edSearch{width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;margin:8px 0 0;background:rgba(0,0,0,.35);color:inherit;border:1px solid var(--line-hi,#56643f)}
.bio0[aria-pressed="false"]{box-shadow:inset 0 -3px 0 #5c7a3a}.bio1[aria-pressed="false"]{box-shadow:inset 0 -3px 0 #c8a873}.bio2[aria-pressed="false"]{box-shadow:inset 0 -3px 0 #e8eef2}
#edHelp{position:absolute;left:290px;right:0;bottom:0;height:30px;display:flex;align-items:center;gap:18px;padding:0 12px;background:rgba(20,24,16,.9);font-size:11.5px;color:var(--dim,#a39c84);overflow:hidden;white-space:nowrap}
#edStat{color:var(--text,#ece6d2);min-width:230px}
#edToast{position:absolute;left:50%;top:62px;transform:translateX(-50%);background:rgba(20,24,16,.96);border:1px solid var(--militia,#7cc94f);padding:8px 14px;font-size:13px}
#edAsk{position:absolute;inset:0;z-index:5;background:rgba(8,10,6,.6);display:grid;place-items:center}#edAsk[hidden]{display:none}
.edAskBox{width:min(440px,calc(100vw - 32px));background:#161b11;border:1px solid var(--line-hi,#56643f);padding:16px;font-size:14px;line-height:1.45}.edAskBox ul{margin:8px 0;padding-left:18px}.edAskBox footer{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
#edHome{position:absolute;inset:0;z-index:4;display:flex;background:#3b4252;color:#e8e6df}#edHome[hidden]{display:none}
.hmSide{width:300px;flex:none;background:#2c313c;display:flex;flex-direction:column;padding:18px 16px 14px;gap:10px;border-right:1px solid #22262e}
.hmSide .edBrand{font-size:15px;margin-bottom:6px}#hmDetail{flex:1;overflow-y:auto}#hmDetail h3{font:600 18px var(--f-display,sans-serif);margin:10px 0 4px}
.hmBig{width:100%;border:1px solid #1d2128;display:block}#hmDetail dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px;margin:10px 0}#hmDetail dt{color:#9aa0ab}
.hmActs{display:flex;flex-direction:column;gap:6px}.hmActs button{padding:9px 10px!important;width:100%!important;margin:0!important;align-self:stretch!important;float:none!important}.hmSide footer{display:flex;flex-direction:column;gap:4px;border-top:1px solid #3d4350;padding-top:8px}
.hmSide footer button{background:none!important;border:0!important;text-align:left;color:#7fb2e8!important;padding:3px 0!important;text-transform:none!important;letter-spacing:0!important;font:13px var(--f-body,sans-serif)!important}
.hmMain{flex:1;display:flex;flex-direction:column;padding:22px 26px;min-width:0}.hmMain header{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.hmMain h2{font:500 22px var(--f-display,sans-serif);margin:0 10px 0 0}
#hmFilter,#hmView{display:flex;gap:2px}#hmFilter button,#hmView button{background:#2c313c!important;border-color:#4a5060!important}#hmFilter button[aria-pressed="true"],#hmView button[aria-pressed="true"]{background:#5a6a85!important;color:#fff!important}
.hmSp{flex:1}.hmSortL{font-size:13px;color:#b8bcc5;display:flex;gap:6px;align-items:center}#hmSort{font:inherit;background:#2c313c;color:#e8e6df;border:1px solid #4a5060;padding:4px 6px}
#hmGrid{flex:1;overflow-y:auto;margin-top:6px;align-content:start}.hmCards{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}.hmList{display:flex;flex-direction:column;gap:4px}
#edRoot .hmCard{display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:3px;padding:0 0 10px!important;background:#2f3440!important;border:1px solid #2f3440!important;text-transform:none!important;letter-spacing:0!important;font:13px var(--f-body,sans-serif)!important;overflow:hidden}
#edRoot .hmCard:hover{border-color:#7fb2e8!important}#edRoot .hmCard.on{border-color:#e8b04a!important;box-shadow:0 0 0 1px #e8b04a}
.hmCard b{font:600 14px var(--f-display,sans-serif);padding:6px 10px 0}.hmCard small{color:#a8adb7;padding:0 10px;font-size:12px}.hmWhen{color:#8a909c!important}
.hmImg{position:relative;display:block;aspect-ratio:16/10;background:#e9ecef;overflow:hidden}.hmImg img{width:100%;height:100%;object-fit:cover;display:block}
.hmChip{position:absolute;left:6px;top:6px;font:600 10px var(--f-display,sans-serif);letter-spacing:.08em;text-transform:uppercase;background:#c96a1a;color:#fff;padding:2px 6px;font-style:normal}
#edRoot .hmNew{justify-content:center;align-items:center;min-height:200px;background:#353b48!important;border:2px dashed #5a6170!important}.hmPlus{font-size:46px;line-height:1;color:#9fc3ea}.hmNew small{text-align:center}
.hmList .hmCard{flex-direction:row!important;align-items:center!important;padding:6px!important;gap:12px!important}.hmList .hmImg{width:96px;flex:none;aspect-ratio:16/10}.hmList .hmCard b{padding:0;min-width:200px}.hmList .hmNew{min-height:0;justify-content:flex-start}.hmList .hmPlus{font-size:26px;width:96px;text-align:center}
`;
  document.head.appendChild(css);
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9fb4c4,1500,4200);cam=new THREE.PerspectiveCamera(45,1,1,8000);
  HEMI=new THREE.HemisphereLight(0xdfe8f0,0x4a4636,.75);scene.add(HEMI);const sun=new THREE.DirectionalLight(0xfff4e0,.85);sun.position.set(-300,500,200);scene.add(sun);SUN=sun;
  brushRing=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:65},()=>new THREE.Vector3())),new THREE.LineBasicMaterial({color:0xffffff,depthTest:false}));brushRing.renderOrder=10;brushRing.frustumCulled=false;scene.add(brushRing);
  window.addEventListener('pointerup',onUp);
  window.addEventListener('keydown',onKey);window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());window.addEventListener('resize',onResize);
  $('#edSide').addEventListener('click',onPanelClick);$('#edSide').addEventListener('input',onPanelInput);$('#edSide').addEventListener('change',onPanelChange);$('#edHome').addEventListener('click',onHomeClick);$('#hmSort').addEventListener('change',e=>{HOME.sort=e.target.value;drawHome();});
  $('#edName').addEventListener('input',e=>{M.name=e.target.value;ST.dirty=true;top();});
  $('#edNew').onclick=async()=>{if(ST.dirty&&!await ask('Start a new map? Changes you have not saved will be lost.','New map'))return;load(blank(900,520));ST.libId=null;ST.dirty=false;top();};
  $('#edLibB').onclick=showHome;$('#edSave').onclick=()=>libSave(false);$('#edSaveAs').onclick=()=>libSave(true);$('#edUndo').onclick=undo;$('#edRedo').onclick=redo;$('#edPlay').onclick=testPlay;$('#edMenu').onclick=toMenu;
  $('#edFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());load(SIM.edUnpack(o));ST.libId=null;ST.libSkirmish=false;ST.dirty=true;hideHome();top();toast(`Imported "${M.name}"`);}catch(err){toast('That file is not a map: '+(err&&err.message||err));}e.target.value='';};
  loadPak('ruins');loadPak('homes');}
function makeCanvas(){const old=$('#edCv'),c=document.createElement('canvas');c.id='edCv';old.replaceWith(c);cv=c;
  R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));R.setClearColor(0x9fb4c4);
  cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('wheel',onWheel,{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerleave',()=>{mouse.hit=null;updBrush();updGhost();});}
// (26.82) back to the main menu (from the start screen or the editor's top bar); asks first if there are unsaved changes
async function toMenu(){if(ST.dirty&&!await ask('Leave the editor? Changes you have not saved will be lost.','Leave'))return;close(true);if(MapEditor.hooks&&MapEditor.hooks.exit)MapEditor.hooks.exit();}
function openEd(home){if(!root)build();if(!R)makeCanvas();const fresh=!M;if(!M)load(blank(900,520));root.hidden=false;open=true;onResize();buildTerrain();rebuildObjects();rebuildLines();panel();top();placeCam();
  cancelAnimationFrame(raf);lastT=0;raf=requestAnimationFrame(tick);libInit();try{HOME.view=localStorage.getItem('dawgs.edview')||'grid';}catch(_){}
  $('#hmResume').hidden=fresh;if(home!==false)showHome();}
function close(free){open=false;cancelAnimationFrame(raf);if(root)root.hidden=true;keys.clear();if(free&&R){R.dispose();R.forceContextLoss();R=null;}}
return {open:openEd,close,hooks:null,setView,look:()=>({on:LOOK.on,tod:LOOK.tod}),setLook,setTod,onSkirmish:null,skirmishMaps,thumbCanvas,get map(){return M;},load,_st:ST,_pick:pick,_V:V,problems,_home:HOME,_drawHome:()=>drawHome(),
  _scr:(x,z)=>{const p=new THREE.Vector3(x,Math.max(0,hAt(x,z)),z).project(cam),r=cv.getBoundingClientRect();return [(p.x+1)/2*r.width+r.left,(1-p.y)/2*r.height+r.top];},_panel:()=>panel()};
})();
window.MapEditor=MapEditor;
