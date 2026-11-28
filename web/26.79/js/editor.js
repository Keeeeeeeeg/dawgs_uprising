// ================= (26.76) MAP EDITOR =================
// Build a battle map by hand: a flat medium plain to start from, terrain brushes (raise, lower, smooth, flatten, dig water, fill
// back to ground), biome spray (grass, desert, snow), the bases (HQ start points, towns, cities, fortresses, airbases, ports),
// every scenery asset the battles use (rocks, ruins, wrecks, outposts, the desert oil field and adobe houses, winter homes,
// forests), roads and railways drawn as curves (a road over water becomes a high bridge in the battle), and map edges you drag
// to resize. Maps are saved to the team's shared library (the artifact's database: everyone sees them, and Claude can read one
// to add it to the game) or, where that is not available, to this browser and a file. Test play runs a real skirmish on it.
// The map data is the sim's editor format (SIM.edMapDef / edPack / edUnpack).
const MapEditor=(()=>{'use strict';
const CELL=2.5,BS=5,H0=1.6,MINW=300,MINH=200,MAXW=1600,MAXH=1000;
const $=s=>document.querySelector(s);
let root=null,cv=null,R=null,scene=null,cam=null,open=false,raf=0,lastT=0;
let M=null;            // the map being edited
let terr=null,water=null,border=null,brushRing=null,handles=[],objRoot=null,lineRoot=null,ghost=null,preview=null;
const V={tx:0,tz:0,d:520,yaw:-.6,pitch:.95};
const ST={tab:'terrain',tool:'raise',size:24,str:.5,paint:1,asset:null,rot:0,forestR:30,line:'road',curve:'curved',sel:null,dirty:false,libId:null,libName:null};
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
  {cat:'Countryside',items:[['hab','Hab module'],['cottage','Cottage'],['barn','Hydro barn'],['silo','Silo'],['reclaim','Water reclaimer'],['fuel','Fuel station'],['shelter','Shelter'],['pylon','Power pylon'],['wtower','Water tower'],['mast','Radio mast'],['sensor','Sensor post'],['relay','Sensor relay (landmark)']].map(([s,n])=>({id:s,n,k:'site',site:s}))},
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
function snap(){return {W:M.W,H:M.H,name:M.name,hgt:M.hgt.slice(),bio:M.bio.slice(),o:JSON.stringify({zones:M.zones,props:M.props,forests:M.forests,roads:M.roads,rails:M.rails})};}
function restore(s){const o=JSON.parse(s.o);Object.assign(M,{W:s.W,H:s.H,name:s.name,hgt:s.hgt.slice(),bio:s.bio.slice()},o);ST.sel=null;buildTerrain();rebuildObjects();rebuildLines();panel();top();}
function push(){undoS.push(snap());if(undoS.length>30)undoS.shift();redoS.length=0;ST.dirty=true;top();}
function undo(){if(!undoS.length)return;redoS.push(snap());restore(undoS.pop());ST.dirty=true;}
function redo(){if(!redoS.length)return;undoS.push(snap());restore(redoS.pop());ST.dirty=true;}
// ---------- terrain mesh ----------
const C_GRASS=[.36,.47,.23],C_DES=[.79,.66,.45],C_SNOW=[.9,.92,.95],C_ROCK=[.47,.44,.4],C_SAND=[.72,.66,.5],C_BED=[.3,.36,.34];
// the paint blended between the 5 m cells (the game blurs it further), as weights of grass / desert / snow
function bioMix(x,z){const bx=bxOf(M.W),bz=bxOf(M.H),gx=Math.max(0,Math.min(bx-1.001,(x+M.W/2)/BS)),gz=Math.max(0,Math.min(bz-1.001,(z+M.H/2)/BS)),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,w=[0,0,0];
  w[M.bio[j*bx+i]]+=(1-fx)*(1-fz);w[M.bio[j*bx+i+1]]+=fx*(1-fz);w[M.bio[(j+1)*bx+i]]+=(1-fx)*fz;w[M.bio[(j+1)*bx+i+1]]+=fx*fz;return w;}
function tcol(x,z,h,sl,out,o){const w=bioMix(x,z),b=w[2]>.5?2:w[1]>.5?1:0,base=[0,1,2].map(k=>C_GRASS[k]*w[0]+C_DES[k]*w[1]+C_SNOW[k]*w[2]);let c=base;
  if(h<.55&&b!==2){const k=Math.max(0,Math.min(1,(.55-h)/.6));c=[base[0]+(C_SAND[0]-base[0])*k,base[1]+(C_SAND[1]-base[1])*k,base[2]+(C_SAND[2]-base[2])*k];}
  if(h<0){const k=Math.min(1,-h/3);c=[c[0]+(C_BED[0]-c[0])*k,c[1]+(C_BED[1]-c[1])*k,c[2]+(C_BED[2]-c[2])*k];}
  if(sl>.55&&b!==2){const k=Math.min(1,(sl-.55)*1.4);c=[c[0]+(C_ROCK[0]-c[0])*k,c[1]+(C_ROCK[1]-c[1])*k,c[2]+(C_ROCK[2]-c[2])*k];}
  const n=.93+.07*Math.sin(x*.37+z*.21)*Math.cos(z*.29-x*.13);out[o]=c[0]*n;out[o+1]=c[1]*n;out[o+2]=c[2]*n;}
function buildTerrain(){
  if(terr){scene.remove(terr);terr.geometry.dispose();}
  const nx=nxOf(M.W),nz=nxOf(M.H),N=nx*nz,P=new Float32Array(N*3),Nn=new Float32Array(N*3),C=new Float32Array(N*3),I=new Uint32Array((nx-1)*(nz-1)*6);
  let t=0;for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;I[t++]=a;I[t++]=a+nx;I[t++]=a+1;I[t++]=a+1;I[t++]=a+nx;I[t++]=a+nx+1;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));
  terr=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));terr.frustumCulled=false;scene.add(terr);
  updTerrain(0,0,nx-1,nz-1);DIRTY[0]=1e9;DIRTY[1]=-1;g.computeBoundingSphere();
  if(water){scene.remove(water);water.geometry.dispose();}
  water=new THREE.Mesh(new THREE.PlaneGeometry(M.W,M.H).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x2c6f8c,transparent:true,opacity:.72,shininess:80,specular:0x335566,depthWrite:false}));water.position.y=0;water.renderOrder=2;scene.add(water);
  if(border)scene.remove(border);border=new THREE.Group();scene.add(border);
  const bl=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>new THREE.Vector3(a*M.W/2,.2,b*M.H/2));border.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bl),new THREE.LineBasicMaterial({color:0xffd25a})));
  handles=[];for(const [hx,hz] of [[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]){const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xffd25a}));
    m.userData={hx,hz};m.position.set(hx*M.W/2,3,hz*M.H/2);border.add(m);handles.push(m);}
  top();}
// rewrite the vertices (positions, normals, colours) of grid rows/cols i0..i1, j0..j1
function updTerrain(i0,j0,i1,j1){const nx=nxOf(M.W),nz=nxOf(M.H),g=terr.geometry,P=g.attributes.position.array,Nn=g.attributes.normal.array,C=g.attributes.color.array,h=M.hgt;
  i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(nx-1,i1);j1=Math.min(nz-1,j1);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*nx+i,x=-M.W/2+i*CELL,z=-M.H/2+j*CELL,y=h[k];P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;
    const hl=h[j*nx+Math.max(0,i-1)],hr=h[j*nx+Math.min(nx-1,i+1)],hu=h[Math.max(0,j-1)*nx+i],hd=h[Math.min(nz-1,j+1)*nx+i];
    const dx=(hr-hl)/(2*CELL),dz=(hd-hu)/(2*CELL),l=Math.hypot(dx,1,dz);Nn[k*3]=-dx/l;Nn[k*3+1]=1/l;Nn[k*3+2]=-dz/l;tcol(x,z,y,Math.hypot(dx,dz),C,k*3);}
  DIRTY[0]=Math.min(DIRTY[0],j0);DIRTY[1]=Math.max(DIRTY[1],j1);}
// the rows rewritten since the last frame go to the GPU in one range
const DIRTY=[1e9,-1];
function flushTerrain(){if(!terr||DIRTY[1]<0)return;const nx=nxOf(M.W),g=terr.geometry;for(const a of [g.attributes.position,g.attributes.normal,g.attributes.color]){a.updateRange.offset=DIRTY[0]*nx*3;a.updateRange.count=(DIRTY[1]-DIRTY[0]+1)*nx*3;a.needsUpdate=true;}DIRTY[0]=1e9;DIRTY[1]=-1;}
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
function propMesh(q,a){const g=new THREE.Group(),K=q.k==='site'?SITEK()[q.site]||{w:6,d:6,h:3}:null;
  let geo=null;if(q.k==='ruin'){const des=RUIN_D[Math.floor((q.v||0)*997)%10];geo=pakGeo('ruins',des);}else if(a&&a.design)geo=pakGeo('homes',a.design);
  if(geo){const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));g.add(m);return g;}
  const L=c=>new THREE.MeshLambertMaterial({color:c});
  if(q.k==='rocks'||q.k==='boulders'){for(let i=0;i<(q.k==='rocks'?5:3);i++){const r=1.4+((i*37)%10)/10*1.6,m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),L(0x8a8478));m.position.set(Math.cos(i*2.1)*(i?2:0),r*.5,Math.sin(i*2.1)*(i?2:0));g.add(m);}return g;}
  if(q.k==='wreck'){const m=new THREE.Mesh(new THREE.BoxGeometry(5.5,1.8,3),L(0x3a3632));m.position.y=.9;g.add(m);return g;}
  if(q.k==='bunker'){const m=new THREE.Mesh(new THREE.BoxGeometry(5,2.2,5),L(0x8e8a82));m.position.y=1.1;g.add(m);return g;}
  const w=K.w,d=K.d,h=Math.min(K.h,K.topple?K.h:K.h),col=/wall|hedge/.test(q.site)?(q.site==='hedge'?0x3e5a2a:0x9a9384):K.oil?0x6a4c2e:K.gar?0x7a8c6a:0x8a8e86;
  if(K.topple){for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const m=new THREE.Mesh(new THREE.BoxGeometry(.4,h,.4),L(0x5a5c5a));m.position.set(sx*w*.25,h/2,sz*d*.25);g.add(m);}const t=new THREE.Mesh(new THREE.BoxGeometry(w*.6,1,d*.6),L(col));t.position.y=h;g.add(t);return g;}
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),L(col));m.position.y=h/2;g.add(m);return g;}
function rebuildObjects(){if(!scene)return;if(objRoot){scene.remove(objRoot);objRoot.traverse(o=>{if(o.geometry&&!Object.values(PGEO).includes(o.geometry))o.geometry.dispose();});}
  objRoot=new THREE.Group();scene.add(objRoot);for(const l of LBL)l.el.remove();LBL.length=0;
  for(const z of M.zones){const g=new THREE.Group(),r=ZR(z.type),c=BASE_COL[z.type]||0xffffff,y=Math.max(0,hAt(z.x,z.z));g.position.set(z.x,y,z.z);
    const ring=new THREE.Mesh(new THREE.RingGeometry(r-1.2,r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9,depthTest:false}));ring.position.y=.4;ring.renderOrder=5;g.add(ring);
    const pad=new THREE.Mesh(new THREE.CircleGeometry(r,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.18,depthWrite:false}));pad.position.y=.3;g.add(pad);
    const hq=z.type==='hq',hgt=hq?9:z.type==='fortress'?6:z.type==='airbase'?3:5;const b=new THREE.Mesh(new THREE.CylinderGeometry(hq?3:2.4,hq?4:3,hgt,z.type==='fortress'?8:6),new THREE.MeshLambertMaterial({color:c}));b.position.y=hgt/2;g.add(b);
    if(z.type==='airbase'){const rw=new THREE.Mesh(new THREE.BoxGeometry(r*1.8,.3,5),new THREE.MeshLambertMaterial({color:0x3a3c3e}));rw.position.y=.4;g.add(rw);}
    if(ST.sel&&ST.sel.o===z){const s=new THREE.Mesh(new THREE.RingGeometry(r+1,r+2.4,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=.5;s.renderOrder=6;g.add(s);}
    objRoot.add(g);label(z.name+(z.type==='hq'?' · HQ':z.city?' · City':'')+(z.port?' · Port':''),z.x,y+12,z.z,'b_'+z.type);}
  for(const f of M.forests){const g=new THREE.Group();g.position.set(f.x,0,f.z);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(f.r,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2f6a2a,transparent:true,opacity:.35,depthWrite:false}));disc.position.y=Math.max(0,hAt(f.x,f.z))+.5;g.add(disc);
    const n=Math.min(40,Math.round(f.r*f.r/40));for(let i=0;i<n;i++){const a=i*2.39996,rr=f.r*.92*Math.sqrt((i+.5)/n),x=Math.cos(a)*rr,z=Math.sin(a)*rr,t=new THREE.Mesh(new THREE.ConeGeometry(1.6,5.5,6),new THREE.MeshLambertMaterial({color:0x2d4f22}));
      t.position.set(x,hAt(f.x+x,f.z+z)+2.75,z);g.add(t);}
    if(ST.sel&&ST.sel.o===f){const s=new THREE.Mesh(new THREE.RingGeometry(f.r,f.r+1.6,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=disc.position.y+.2;s.renderOrder=6;g.add(s);}
    objRoot.add(g);}
  for(const q of M.props){const a=q.aid?ASSET(q.aid):null,g=propMesh(q,a);g.position.set(q.x,hAt(q.x,q.z)-.05,q.z);g.rotation.y=-(q.rot||0);
    if(ST.sel&&ST.sel.o===q){const r=propR(q)+1.5,s=new THREE.Mesh(new THREE.RingGeometry(r,r+1.2,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));s.position.y=.6;s.renderOrder=6;g.add(s);}
    objRoot.add(g);}}
function propR(q){if(q.k==='site'){const K=SITEK()[q.site];return K?Math.max(K.w,K.d)/2:4;}return q.k==='rocks'?5:q.k==='ruin'?5:4;}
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
function rebuildLines(){if(lineRoot){scene.remove(lineRoot);lineRoot.traverse(o=>{if(o.geometry)o.geometry.dispose();});}lineRoot=new THREE.Group();scene.add(lineRoot);
  for(const r of M.roads){const m=ribbon(r.pts,5.2,ST.sel&&ST.sel.o===r?0x9a8a40:0x3c3d3f,.12);if(m)lineRoot.add(m);const c=ribbon(r.pts,.25,0xd9c88a,.16);if(c)lineRoot.add(c);}
  for(const r of M.rails){const m=ribbon(r.pts,3.4,ST.sel&&ST.sel.o===r?0x9a8a40:0x6a5a48,.14);if(m)lineRoot.add(m);for(const o of [-.75,.75]){const off=r.pts.map((p,i)=>{const a=r.pts[Math.max(0,i-1)],b=r.pts[Math.min(r.pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [p[0]-(b[1]-a[1])/l*o,p[1]+(b[0]-a[0])/l*o];});const s=ribbon(off,.2,0xb8bcc0,.2);if(s)lineRoot.add(s);}}}
function updPreview(){if(preview){scene.remove(preview);preview.geometry.dispose();preview=null;}if(!draw)return;const ctl=draw.ctl.concat(mouse.hit?[[snapPt(mouse.hit).x,snapPt(mouse.hit).z]]:[]);if(ctl.length<1)return;
  const pts=linePts(ctl,ST.curve),v=pts.map(p=>new THREE.Vector3(p[0],Math.max(.2,hAt(p[0],p[1]))+.6,p[1]));if(v.length<2)v.push(v[0].clone());
  preview=new THREE.Line(new THREE.BufferGeometry().setFromPoints(v),new THREE.LineBasicMaterial({color:ST.line==='rail'?0xffb060:0xffe080,depthTest:false}));preview.renderOrder=9;scene.add(preview);}
// snap a line point to the ends and corners of lines already drawn, and to a base's edge
function snapPt(h){let best=null,bd=9;for(const L of M.roads.concat(M.rails))for(const p of [L.pts[0],L.pts[L.pts.length-1]].concat(L.ctl||[])){const d=Math.hypot(p[0]-h.x,p[1]-h.z);if(d<bd){bd=d;best={x:p[0],z:p[1],snap:1};}}
  return best||{x:h.x,z:h.z};}
// ---------- selection ----------
function nearest(h){let best=null,bd=1e9;
  for(const z of M.zones){const d=Math.hypot(z.x-h.x,z.z-h.z);if(d<ZR(z.type)&&d<bd){bd=d;best={kind:'zone',o:z};}}
  for(const q of M.props){const d=Math.hypot(q.x-h.x,q.z-h.z);if(d<propR(q)+2&&d<bd){bd=d;best={kind:'prop',o:q};}}
  if(!best)for(const f of M.forests){const d=Math.hypot(f.x-h.x,f.z-h.z);if(d<f.r&&d<bd){bd=d;best={kind:'forest',o:f};}}
  if(!best)for(const [kind,L] of [['road',M.roads],['rail',M.rails]])for(const r of L)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((h.x-a[0])*dx+(h.z-a[1])*dz)/l2)),d=Math.hypot(a[0]+dx*t-h.x,a[1]+dz*t-h.z);if(d<5&&d<bd){bd=d;best={kind,o:r};}}
  return best;}
function select(s){ST.sel=s;rebuildObjects();rebuildLines();panel();}
function delSel(){const s=ST.sel;if(!s)return;push();const L=s.kind==='zone'?M.zones:s.kind==='prop'?M.props:s.kind==='forest'?M.forests:s.kind==='road'?M.roads:M.rails;const i=L.indexOf(s.o);if(i>=0)L.splice(i,1);ST.sel=null;rebuildObjects();rebuildLines();panel();}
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
  const mv=o=>{o.x+=sx;o.z+=sz;};for(const o of M.zones.concat(M.props,M.forests))mv(o);for(const L of M.roads.concat(M.rails)){L.pts=L.pts.map(p=>[p[0]+sx,p[1]+sz]);if(L.ctl)L.ctl=L.ctl.map(p=>[p[0]+sx,p[1]+sz]);}
  M.zones=M.zones.filter(z=>inside(z.x,z.z,4));M.props=M.props.filter(q=>inside(q.x,q.z,2));M.forests=M.forests.filter(f=>inside(f.x,f.z));
  for(const k of ['roads','rails'])M[k]=M[k].filter(L=>L.pts.every(p=>inside(p[0],p[1],-1)));
  V.tx+=sx;V.tz+=sz;buildTerrain();rebuildObjects();rebuildLines();return true;}
// ---------- input ----------
function onDown(e){if(e.button===2||e.button===1){drag={kind:e.button===2?'orbit':'pan',x:e.clientX,y:e.clientY,yaw:V.yaw,pitch:V.pitch,tx:V.tx,tz:V.tz,h:pick(e.clientX,e.clientY)};e.preventDefault();return;}
  if(e.button!==0)return;const h=pick(e.clientX,e.clientY);if(!h)return;cv.setPointerCapture(e.pointerId);
  // an edge handle
  const sp=v=>{const p=v.clone().project(cam),r=cv.getBoundingClientRect();return [(p.x+1)/2*r.width+r.left,(1-p.y)/2*r.height+r.top];};
  for(const m of handles){const [px,py]=sp(m.position);if(Math.hypot(px-e.clientX,py-e.clientY)<16){drag={kind:'edge',hx:m.userData.hx,hz:m.userData.hz,x0:h.x,z0:h.z,h};return;}}
  if(ST.tab==='terrain'&&h.in){push();stroke={target:h.y};return;}
  if(ST.tab==='paint'&&h.in){push();stroke={};brushPaint(h.x,h.z);return;}
  if(ST.tab==='roads'&&ST.lineTool!=='select'){if(!h.in)return;const p=snapPt(h),now=performance.now();
    if(!draw)draw={ctl:[]};const last=draw.ctl[draw.ctl.length-1];
    if(last&&Math.hypot(last[0]-p.x,last[1]-p.z)<3||now-lastClick<300&&draw.ctl.length>1){finishLine();return;}
    draw.ctl.push([p.x,p.z]);lastClick=now;updPreview();panel();return;}
  if(ST.tab==='assets'&&ST.asset){if(!h.in)return;const a=ASSET(ST.asset);push();
    if(a.k==='forest')M.forests.push({x:h.x,z:h.z,r:ST.forestR});else M.props.push({k:a.k,site:a.site,v:a.v!=null?a.v:Math.random(),x:Math.round(h.x*10)/10,z:Math.round(h.z*10)/10,rot:ST.rot,aid:a.id});
    rebuildObjects();panel();return;}
  if(ST.tab==='bases'&&ST.base!=null){if(!h.in)return;const B=BASES[ST.base];push();const n=M.zones.filter(z=>z.type===B.t).length+1;
    const z={name:baseName(B,n),type:B.t,x:Math.round(h.x),z:Math.round(h.z),port:!!B.port,city:!!B.city};M.zones.push(z);ST.base=null;select({kind:'zone',o:z});return;}
  // select / move
  const s=nearest(h);select(s);if(s&&s.kind!=='road'&&s.kind!=='rail'){push();drag={kind:'move',o:s.o,dx:s.o.x-h.x,dz:s.o.z-h.z,moved:false};}}
const NAMES=['Ashford','Brine','Calder','Dunmore','Elkhorn','Fallow','Garrick','Hollin','Ironbridge','Juniper','Kestrel','Larch','Marrow','Northgate','Orrin','Pike','Quarry','Redmoor','Saltash','Tarn','Umber','Vane','Wick','Yarrow'];
function baseName(B,n){const used=new Set(M.zones.map(z=>z.name));if(B.t==='hq')return 'Army HQ '+n;for(let k=0;k<NAMES.length;k++){const nm=NAMES[(M.zones.length*7+k)%NAMES.length]+(B.t==='fortress'?' Fort':B.t==='airbase'?' Airfield':'');if(!used.has(nm))return nm;}return B.n+' '+n;}
function finishLine(){if(draw&&draw.ctl.length>1){push();const L={ctl:draw.ctl,mode:ST.curve,pts:linePts(draw.ctl,ST.curve).map(p=>[Math.round(p[0]*10)/10,Math.round(p[1]*10)/10])};(ST.line==='rail'?M.rails:M.roads).push(L);}
  draw=null;updPreview();rebuildLines();panel();}
function onMove(e){mouse.x=e.clientX;mouse.y=e.clientY;
  if(drag&&(drag.kind==='orbit'||drag.kind==='pan')){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(drag.kind==='orbit'){V.yaw=drag.yaw-dx*.006;V.pitch=Math.max(.25,Math.min(1.45,drag.pitch+dy*.005));}
    else{const k=V.d*.0016,c=Math.cos(V.yaw),s=Math.sin(V.yaw);V.tx=drag.tx-(dx*c+dy*s)*k*1.2;V.tz=drag.tz-(-dx*s+dy*c)*k*1.2;}
    placeCam();return;}
  mouse.hit=pick(e.clientX,e.clientY);const h=mouse.hit;
  if(drag&&drag.kind==='edge'&&h){drag.h=h;edgePreview();}
  if(drag&&drag.kind==='move'&&h&&h.in){drag.o.x=Math.round((h.x+drag.dx)*10)/10;drag.o.z=Math.round((h.z+drag.dz)*10)/10;drag.moved=true;rebuildObjects();}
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
  if(drag&&drag.kind==='move'&&!drag.moved)undoS.pop();
  if(stroke){stroke=null;if(ST.tab==='terrain'||ST.tab==='paint'){rebuildObjects();rebuildLines();}}
  drag=null;}
function onWheel(e){e.preventDefault();if(e.shiftKey){rotSel(Math.sign(e.deltaY)*Math.PI/12);return;}V.d=Math.max(25,Math.min(1800,V.d*Math.pow(1.0015,e.deltaY)));placeCam();}
function onKey(e){if(!open)return;const tag=(e.target&&e.target.tagName)||'';if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'){if(e.key==='Escape')e.target.blur();return;}
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();redo();return;}
  if((e.ctrlKey||e.metaKey)&&k==='s'){e.preventDefault();libSave(false);return;}
  if(k==='escape'){if(draw){draw=null;updPreview();panel();}else if(ST.asset||ST.base!=null){ST.asset=null;ST.base=null;updGhost();panel();}else select(null);return;}
  if(k==='enter'&&draw){finishLine();return;}
  if(k==='backspace'&&draw){draw.ctl.pop();if(!draw.ctl.length)draw=null;updPreview();panel();e.preventDefault();return;}
  if(k==='delete'||k==='backspace'){delSel();e.preventDefault();return;}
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
  const hs=Math.max(2,V.d*.012);for(const m of handles)m.scale.setScalar(hs);
  flushTerrain();R.render(scene,cam);}
function onResize(){if(!R)return;const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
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
  else if(ST.tab==='roads'){h+=`<p class="edH">Draw</p><div class="edGrid">${[['road','Road'],['rail','Railway']].map(([k,n])=>`<button data-line="${k}" aria-pressed="${ST.line===k&&ST.lineTool!=='select'}">${n}</button>`).join('')}<button data-line="select" aria-pressed="${ST.lineTool==='select'}">Select</button></div>
      <div class="edGrid">${[['curved','Curved'],['straight','Straight']].map(([k,n])=>`<button data-curve="${k}" aria-pressed="${ST.curve===k}">${n}</button>`).join('')}</div>
      <p class="edTip">Click to lay points: the line bends smoothly through them (Curved) or runs straight between them. Double-click, click the last point again or press <kbd>Enter</kbd> to finish; <kbd>Backspace</kbd> takes back a point, <kbd>Esc</kbd> cancels. Ends snap to other roads. A road across water becomes a high bridge; a railway gets its own bridge.</p>
      ${draw?`<p class="edTip"><b>${draw.ctl.length} point${draw.ctl.length===1?'':'s'}</b> laid</p><button class="edWide" id="edFin">Finish line</button>`:''}
      <p class="edTip">${M.roads.length} road${M.roads.length===1?'':'s'}, ${M.rails.length} railway${M.rails.length===1?'':'s'}</p>`;}
  // the selected object
  const s=ST.sel;if(s){h+=`<div class="edSel"><p class="edH">Selected</p>`;
    if(s.kind==='zone'){const z=s.o;h+=`<label class="edRow"><span>Name</span><input id="edZn" value="${esc(z.name)}"></label>
        <label class="edRow"><span>Type</span><select id="edZt">${[['hq','HQ (start)'],['town','Town'],['fortress','Fortress'],['airbase','Airbase']].map(([k,n])=>`<option value="${k}" ${z.type===k?'selected':''}>${n}</option>`).join('')}</select></label>
        ${z.type!=='airbase'?`<label class="edChk"><input type="checkbox" id="edZp" ${z.port?'checked':''}> Port (on the water)</label>`:''}${z.type==='town'?`<label class="edChk"><input type="checkbox" id="edZc" ${z.city?'checked':''}> City</label>`:''}
        ${hAt(z.x,z.z)<.3?'<p class="edWarn">This base stands in water.</p>':''}`;}
    else if(s.kind==='prop'){const a=s.o.aid?ASSET(s.o.aid):null;h+=`<p>${esc(a?a.n:s.o.k)}</p><div class="edGrid"><button id="edRl">Turn left</button><button id="edRr">Turn right</button></div>`;}
    else if(s.kind==='forest')h+=sl('edFs','Forest radius',8,90,1,s.o.r,' m');
    else h+=`<p>${s.kind==='road'?'Road':'Railway'} · ${Math.round(lineLen(s.o.pts))} m</p>`;
    h+=`<button class="edWide danger" id="edDel">Delete</button></div>`;}
  P.innerHTML=h;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lineLen=p=>{let n=0;for(let i=1;i<p.length;i++)n+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return n;};
function onPanelClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset;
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
function onPanelChange(e){const t=e.target,s=ST.sel;if(!s||s.kind!=='zone')return;push();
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
function thumb(){const W=200,H=Math.round(200*M.H/M.W),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),o=[0,0,0];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const wx=-M.W/2+(i+.5)/W*M.W,wz=-M.H/2+(j+.5)/H*M.H,h=hAt(wx,wz);tcol(wx,wz,h,0,o,0);if(h<0){o[0]=o[0]*.4+.12;o[1]=o[1]*.5+.25;o[2]=o[2]*.4+.38;}
    const k=(j*W+i)*4;im.data[k]=o[0]*255;im.data[k+1]=o[1]*255;im.data[k+2]=o[2]*255;im.data[k+3]=255;}
  x.putImageData(im,0,0);for(const L of M.roads){x.strokeStyle='#333';x.lineWidth=1.5;x.beginPath();L.pts.forEach((p,i)=>{const px=(p[0]/M.W+.5)*W,py=(p[1]/M.H+.5)*H;i?x.lineTo(px,py):x.moveTo(px,py);});x.stroke();}
  for(const z of M.zones){x.fillStyle='#'+BASE_COL[z.type].toString(16).padStart(6,'0');x.beginPath();x.arc((z.x/M.W+.5)*W,(z.z/M.H+.5)*H,z.type==='hq'?4:3,0,7);x.fill();}
  return c.toDataURL('image/jpeg',.7);}
function meta(){return {name:M.name,W:M.W,H:M.H,hq:M.zones.filter(z=>z.type==='hq').length,bases:M.zones.length,at:Date.now(),thumb:thumb()};}
const LKEY='dawgs.edmaps';
function localIdx(){try{return JSON.parse(localStorage.getItem(LKEY)||'{}');}catch(e){return {};}}
async function libSave(asNew){M.name=($('#edName').value||'Untitled map').slice(0,48);const ok=await libInit();toast('Saving…');
  try{const id=!asNew&&ST.libId||('m'+Date.now().toString(36)+uid().slice(0,4)),d=await encode(),parts=[],PS=190000;for(let i=0;i<d.s.length;i+=PS)parts.push(d.s.slice(i,i+PS));
    const m=Object.assign(meta(),{enc:d.enc,parts:parts.length,by:LIB.me||null,v:1});
    if(ok){for(let k=0;k<parts.length;k++)await LIB.db.doc(`mapdata/${id}~${k}`).set({d:parts[k]});await LIB.db.doc(`maps/${id}`).set(m);}
    else{const I=localIdx();I[id]=m;localStorage.setItem(LKEY,JSON.stringify(I));localStorage.setItem(LKEY+'.'+id,JSON.stringify({enc:d.enc,s:d.s}));}
    ST.libId=id;ST.dirty=false;top();toast(ok?`Saved "${M.name}" to the team library`:`Saved "${M.name}" in this browser (the shared library isn't available here)`);}
  catch(e){console.error(e);toast('Could not save: '+(e&&e.message||e));}}
async function libList(){const ok=await libInit();if(ok){const s=await LIB.db.collection('maps').get();return s.docs.map(d=>Object.assign({id:d.id},d.data()));}
  const I=localIdx();return Object.keys(I).map(id=>Object.assign({id},I[id]));}
async function libLoad(id){const ok=await libInit();let d;
  if(ok){const m=(await LIB.db.doc(`maps/${id}`).get()).data();let s='';for(let k=0;k<m.parts;k++)s+=(await LIB.db.doc(`mapdata/${id}~${k}`).get()).data().d;d=await decode(m.enc,s);}
  else{const o=JSON.parse(localStorage.getItem(LKEY+'.'+id)||'null');if(!o)throw new Error('missing');d=await decode(o.enc,o.s);}
  return d;}
async function libDel(id){const ok=await libInit();if(ok){const m=(await LIB.db.doc(`maps/${id}`).get()).data();await LIB.db.doc(`maps/${id}`).delete();for(let k=0;k<(m&&m.parts||0);k++)await LIB.db.doc(`mapdata/${id}~${k}`).delete();}
  else{const I=localIdx();delete I[id];localStorage.setItem(LKEY,JSON.stringify(I));localStorage.removeItem(LKEY+'.'+id);}}
async function showLib(){const box=$('#edLib');box.hidden=false;const L=$('#edLibList');L.innerHTML='<p class="edTip">Loading the library…</p>';
  try{const ok=await libInit(),list=(await libList()).sort((a,b)=>(b.at||0)-(a.at||0));let names={};
    if(ok&&LIB.user){try{const ps=await LIB.user.profiles([...new Set(list.map(m=>m.by).filter(Boolean))]);for(const k in ps)names[k]=ps[k].name||'';}catch(e){}}
    $('#edLibWhere').textContent=ok?'Team library: everyone working on the game sees these maps.':'This browser only (the shared library is not available here). Export a map to a file to share it.';
    L.innerHTML=list.length?list.map(m=>`<div class="edLm"><img src="${m.thumb||''}" alt=""><div><b>${esc(m.name)}</b><small>${m.W} × ${m.H} m · ${m.hq||0} HQ · ${m.bases||0} bases${m.by&&names[m.by]?' · '+esc(names[m.by]):''} · ${new Date(m.at||0).toLocaleString()}</small>
      <span><button data-open="${m.id}">Open</button><button class="ghost" data-del="${m.id}">Delete</button></span></div></div>`).join(''):'<p class="edTip">No maps saved yet.</p>';}
  catch(e){L.innerHTML=`<p class="edWarn">Could not read the library: ${esc(e&&e.message||e)}</p>`;}}
async function onLibClick(e){const b=e.target.closest('button');if(!b)return;
  if(b.id==='edLibClose'){$('#edLib').hidden=true;return;}
  if(b.id==='edExport'){const js=JSON.stringify(SIM.edPack(M)),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([js],{type:'application/json'}));a.download=(M.name||'map').replace(/[^\w-]+/g,'_')+'.dawgsmap.json';a.click();return;}
  if(b.id==='edImport'){$('#edFile').click();return;}
  if(b.dataset.open){if(ST.dirty&&!await ask('Open another map? Changes you have not saved will be lost.','Open it'))return;try{const d=await libLoad(b.dataset.open);load(d);ST.libId=b.dataset.open;ST.dirty=false;top();$('#edLib').hidden=true;toast(`Opened "${M.name}"`);}catch(err){toast('Could not open it: '+(err&&err.message||err));}return;}
  if(b.dataset.del){if(!await ask('Delete this map from the library? It goes for everyone.','Delete'))return;await libDel(b.dataset.del);if(ST.libId===b.dataset.del)ST.libId=null;showLib();return;}}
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
// ---------- open / close ----------
function load(d){M=Object.assign(blank(d.W,d.H),d);if(!(M.hgt instanceof Float32Array))M.hgt=new Float32Array(M.hgt);if(!M.bio)M.bio=new Uint8Array(bxOf(M.W)*bxOf(M.H));
  for(const k of ['zones','props','forests','roads','rails'])M[k]=M[k]||[];undoS.length=0;redoS.length=0;ST.sel=null;draw=null;
  V.tx=0;V.tz=0;V.d=Math.max(M.W,M.H)*1.08;V.pitch=1.0;if(scene){buildTerrain();rebuildObjects();rebuildLines();updPreview();panel();top();}}
function build(){root=document.createElement('div');root.id='edRoot';root.hidden=true;
  root.innerHTML=`<canvas id="edCv"></canvas><div id="edTags"></div>
  <header id="edTop"><b class="edBrand">MAP EDITOR</b><input id="edName" maxlength="48" aria-label="Map name"><span id="edSize" class="num"></span>
    <button id="edNew" class="ghost">New</button><button id="edLibB" class="ghost">Library</button><button id="edSave">Save</button><button id="edSaveAs" class="ghost">Save as copy</button>
    <button id="edUndo" class="ghost" title="Undo (Ctrl Z)">Undo</button><button id="edRedo" class="ghost" title="Redo (Ctrl Y)">Redo</button><span id="edSaved"></span>
    <button id="edPlay" class="play">Test play</button><button id="edExit" class="ghost">Exit</button></header>
  <aside id="edSide"><nav id="edTabs"></nav><div id="edPanel"></div></aside>
  <div id="edHelp"><span id="edStat" class="num"></span><span>Left click: use the tool / select and drag · Right drag: turn the view · Middle drag: move · Wheel: zoom · WASD: move · Q E: turn · Drag the yellow dots on the border to resize the map</span></div>
  <div id="edToast" hidden></div><div id="edAsk" hidden></div><input type="file" id="edFile" accept=".json,application/json" hidden>
  <div id="edLib" hidden><div class="edLibBox"><header><b>Map library</b><button id="edLibClose" class="ghost">Close</button></header><p class="edTip" id="edLibWhere"></p><div id="edLibList"></div>
    <footer><button id="edExport" class="ghost">Export this map to a file</button><button id="edImport" class="ghost">Import a map file</button></footer></div></div>`;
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
#edPanel{flex:1;overflow-y:auto;padding:8px 12px 16px}.edH{font:600 11px var(--f-display,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:var(--dim,#a39c84);margin:12px 0 6px}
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
#edLib{position:absolute;inset:0;background:rgba(8,10,6,.7);display:grid;place-items:center}#edLib[hidden]{display:none}
.edLibBox{width:min(760px,calc(100vw - 32px));max-height:80vh;display:flex;flex-direction:column;background:#161b11;border:1px solid var(--line-hi,#56643f);padding:14px}
.edLibBox header,.edLibBox footer{display:flex;justify-content:space-between;align-items:center;gap:8px}.edLibBox header b{font-family:var(--f-display,sans-serif);font-size:18px;letter-spacing:.06em}
#edLibList{overflow-y:auto;flex:1;margin:8px 0}.edLm{display:flex;gap:12px;padding:8px;border:1px solid var(--line,#38422c);margin-bottom:6px;background:rgba(255,255,255,.02)}
.edLm img{width:150px;height:auto;max-height:100px;object-fit:cover;background:#222}.edLm div{display:flex;flex-direction:column;gap:4px;flex:1}.edLm small{color:var(--dim,#a39c84)}.edLm span{display:flex;gap:6px;margin-top:auto}`;
  document.head.appendChild(css);
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9fb4c4,1500,4200);cam=new THREE.PerspectiveCamera(45,1,1,8000);
  scene.add(new THREE.HemisphereLight(0xdfe8f0,0x4a4636,.75));const sun=new THREE.DirectionalLight(0xfff4e0,.85);sun.position.set(-300,500,200);scene.add(sun);
  brushRing=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:65},()=>new THREE.Vector3())),new THREE.LineBasicMaterial({color:0xffffff,depthTest:false}));brushRing.renderOrder=10;brushRing.frustumCulled=false;scene.add(brushRing);
  window.addEventListener('pointerup',onUp);
  window.addEventListener('keydown',onKey);window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());window.addEventListener('resize',onResize);
  $('#edSide').addEventListener('click',onPanelClick);$('#edSide').addEventListener('input',onPanelInput);$('#edSide').addEventListener('change',onPanelChange);$('#edLib').addEventListener('click',onLibClick);
  $('#edName').addEventListener('input',e=>{M.name=e.target.value;ST.dirty=true;top();});
  $('#edNew').onclick=async()=>{if(ST.dirty&&!await ask('Start a new map? Changes you have not saved will be lost.','New map'))return;load(blank(900,520));ST.libId=null;ST.dirty=false;top();};
  $('#edLibB').onclick=showLib;$('#edSave').onclick=()=>libSave(false);$('#edSaveAs').onclick=()=>libSave(true);$('#edUndo').onclick=undo;$('#edRedo').onclick=redo;$('#edPlay').onclick=testPlay;
  $('#edExit').onclick=async()=>{if(ST.dirty&&!await ask('Leave the editor? Changes you have not saved will be lost.','Leave'))return;close(true);if(MapEditor.hooks&&MapEditor.hooks.exit)MapEditor.hooks.exit();};
  $('#edFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const o=JSON.parse(await f.text());load(SIM.edUnpack(o));ST.libId=null;ST.dirty=true;top();$('#edLib').hidden=true;toast(`Imported "${M.name}"`);}catch(err){toast('That file is not a map: '+(err&&err.message||err));}e.target.value='';};
  loadPak('ruins');loadPak('homes');}
function makeCanvas(){const old=$('#edCv'),c=document.createElement('canvas');c.id='edCv';old.replaceWith(c);cv=c;
  R=new THREE.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));R.setClearColor(0x9fb4c4);
  cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('wheel',onWheel,{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('pointerleave',()=>{mouse.hit=null;updBrush();updGhost();});}
function openEd(){if(!root)build();if(!R)makeCanvas();if(!M)load(blank(900,520));root.hidden=false;open=true;onResize();buildTerrain();rebuildObjects();rebuildLines();panel();top();placeCam();
  cancelAnimationFrame(raf);lastT=0;raf=requestAnimationFrame(tick);libInit();}
function close(free){open=false;cancelAnimationFrame(raf);if(root)root.hidden=true;keys.clear();if(free&&R){R.dispose();R.forceContextLoss();R=null;}}
return {open:openEd,close,hooks:null,get map(){return M;},load,_st:ST,_pick:pick,_V:V,problems,
  _scr:(x,z)=>{const p=new THREE.Vector3(x,Math.max(0,hAt(x,z)),z).project(cam),r=cv.getBoundingClientRect();return [(p.x+1)/2*r.width+r.left,(1-p.y)/2*r.height+r.top];},_panel:()=>panel()};
})();
window.MapEditor=MapEditor;
