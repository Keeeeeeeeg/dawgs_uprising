# Applies the fortification change to a copy of the live game page: python3 game_patch.py in.html out.html
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:100])
    s = s.replace(old, new)

# ---------------------------------------------------------------- the baked modules load with the page
rep("""<script>window.VTEX=window.VTEX||{};</script>""",
"""<script src="tex/fort/ftex.js"></script>
<script>window.VTEX=window.VTEX||{};window.FTEX=window.FTEX||{};</script>""")

# ---------------------------------------------------------------- BALANCE: the fortification numbers
rep("""  manning:{climb:.7, autoEvery:1,""", """  // (v25.63) the fortifications that replaced the sandbags: gabion baskets (Towns, Airbases, the map's old bunkers) and precast
  // blast walls (HQs, Fortresses), laid round each base: per = pieces per base (a firing nest, then a straight run, ...), dist = the range
  // of distances outside the base's ring tried, nearest first. They block movement: every cell a module touches is closed, and a piece only goes where it stands
  // alone in open ground (margin cells of clear ground all round, no units, plots, roads, rails or runway near), so it never shuts
  // a way through. mods = [half length, half depth] of each module (game units); nestR / nestN / lineN: the shapes
  forts:{mods:{gab:[.3,.33],blast:[.375,.27],blastB:[.375,.27],blastS:[.375,.27]},per:{hq:3,fortress:4,town:2,airbase:2},dist:[3,34],
    margin:2,clearUnit:3,clearPlot:5,slope:.7,nestR:{gab:1.3,blast:1.45},nestN:{gab:5,blast:5},nestSpan:2.6,lineN:{gab:6,blast:5}},
  manning:{climb:.7, autoEvery:1,""")

# ---------------------------------------------------------------- sim: the map's abandoned bunkers keep a gabion line in front (solid)
rep("""    else p.circles.push({x,z,r:3.8});
    for(const c of p.circles)cells(c.x,c.z,c.r);""", """    else{p.circles.push({x,z,r:3.8});
      if(type==='bunker'){const c=Math.cos(rot),sn=Math.sin(rot);for(const lx of [-1.2,0,1.2])p.circles.push({x:x+lx*c+4.6*sn,z:z+lx*sn-4.6*c,r:.9});}}   // (v25.63) its gabion line (drawn at local z -4.6)
    for(const c of p.circles)cells(c.x,c.z,c.r);""")

# ---------------------------------------------------------------- sim: G.fortify checks pieces and closes their cells
rep("""  Object.assign(G,{hordeContinue,hordeBudget,hordePayOf,""", """  // ---- (v25.63) fortifications: the renderer proposes pieces at boot (the same on every screen: seeded by the base, checked only
  // against the map); each is checked here and, if it fits, every cell it touches is closed for good, so units path round it and
  // can't walk through. A piece = {fam:'gab'|'blast', mods:[[type, x, z, ang], ...]} (ang: the module's length direction)
  const fortCell=new Uint8Array(GW*GH);G.forts=[];G.fortCell=fortCell;
  function fortCells(mods,pad){const FB=BALANCE.forts,ks=new Set();
    for(const m of mods){const d=FB.mods[m[0]]||FB.mods.gab,c=Math.cos(m[3]),sn=Math.sin(m[3]),hl=d[0]+pad,hd=d[1]+pad;
      for(let u=-hl;u<=hl+1e-6;u+=.2)for(let v=-hd;v<=hd+1e-6;v+=.2){const k=cellOf(m[1]+c*u-sn*v,m[2]+sn*u+c*v);if(k>=0)ks.add(k);}
      for(const [u,v] of [[hl,hd],[hl,-hd],[-hl,hd],[-hl,-hd]]){const k=cellOf(m[1]+c*u-sn*v,m[2]+sn*u+c*v);if(k>=0)ks.add(k);}}
    return [...ks].sort((a,b)=>a-b);}
  function fortFits(P){const FB=BALANCE.forts,cs=fortCells(P.mods,.1);if(!cs.length)return null;
    for(const k of cs)if(!pass[k]||wallCell[k]||cellZone[k]||cityCell[k]||railMask[k]||fortCell[k])return null;
    const M=FB.margin;for(const k of cs){const i=k%GW,j=(k-i)/GW;for(let dj=-M;dj<=M;dj++)for(let di=-M;di<=M;di++){const ii=i+di,jj=j+dj;
      if(ii<0||jj<0||ii>=GW||jj>=GH)return null;const q=jj*GW+ii;if(!pass[q]||wallCell[q]||cellZone[q]||railMask[q])return null;}}   // stands alone in open ground
    for(const m of P.mods){const d=FB.mods[m[0]]||FB.mods.gab,c=Math.cos(m[3]),sn=Math.sin(m[3]);let lo=1e9,hi=-1e9;
      for(const [u,v] of [[d[0],d[1]],[d[0],-d[1]],[-d[0],d[1]],[-d[0],-d[1]]]){const h=heightAt(m[1]+c*u-sn*v,m[2]+sn*u+c*v);lo=Math.min(lo,h);hi=Math.max(hi,h);}
      if(lo<.2||hi-lo>FB.slope)return null;   // dry, level ground
      for(const z of G.zones)if(Math.hypot(z.x-m[1],z.z-m[2])<z.r+2)return null;   // outside every capture ring
      for(const p of allPlots)if(Math.hypot(p.x-m[1],p.z-m[2])<FB.clearPlot)return null;
      for(const u of G.units)if(u.alive&&!u.def.air&&Math.hypot(u.x-m[1],u.z-m[2])<FB.clearUnit)return null;}
    return cs;}
  G.fortify=list=>(list||[]).map(P=>{if(!P||!Array.isArray(P.mods)||!P.mods.length)return false;const cs=fortFits(P);if(!cs)return false;
    for(const k of cs){fortCell[k]=1;cityCell[k]=1;pass[k]=0;syncCell(k);}G.forts.push({fam:P.fam,mods:P.mods.map(m=>m.slice())});return true;});
  Object.assign(G,{hordeContinue,hordeBudget,hordePayOf,""")

# ---------------------------------------------------------------- renderer: decode the baked modules; the old sandbag helpers draw gabions
rep("""const bagGeo=new THREE.SphereGeometry(1,10,6).scale(.75,.32,.42);
function sandbagRing(g,r,y,gapAt,n){n=n||Math.round(r*2.2);
  for(let layer=0;layer<2;layer++)for(let k=0;k<n;k++){const a=(k+layer*.5)/n*6.283;
    if(gapAt!=null&&Math.abs(Math.atan2(Math.sin(a-gapAt),Math.cos(a-gapAt)))<.35)continue;
    add(g,bagGeo,M.sand,Math.cos(a)*r,y+.28+layer*.5,Math.sin(a)*r,0,-a+HALF,0);}}
function sandbagLine(g,x0,z0,x1,z1,y){const L=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.round(L/1.35)),a=Math.atan2(z1-z0,x1-x0);
  for(let layer=0;layer<2;layer++)for(let k=0;k<n;k++){const t=(k+.5+(layer?.5:0))/n;if(t>1)continue;add(g,bagGeo,M.sand,x0+(x1-x0)*t,y+.28+layer*.5,z0+(z1-z0)*t,0,-a,0);}}""",
"""// (v25.63) FORTIFICATION MODULES baked in Blender (fort_game.py): gabion baskets 'gab' and precast blast walls 'blast', 'blastB',
// 'blastS' (with an embrasure shield), one shared atlas (tex/fort/fort_c.jpg + fort_n.jpg). FTX.parts[t] = {p, uv, nm, n, fp}; module
// local x runs along the wall, its enemy face toward -z, standing on y 0. The sandbags they replace drew from the two helpers below.
const FTX=window.FTEX||{},FT_G={};let FT_M=null;
function ftGeo(t){if(FT_G[t])return FT_G[t];const d=FTX.parts[t],b=atob(d.p),uv=atob(d.uv),nm=atob(d.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
  const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
  for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return FT_G[t]=g;}
function ftMat(){if(FT_M)return FT_M;const ld=n=>{const t=new THREE.Texture();t.anisotropy=Math.min(8,ANISO);const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/fort/'+n;return t;};
  FT_M=new THREE.MeshPhongMaterial({map:ld('fort_c.jpg'),normalMap:ld('fort_n.jpg'),shininess:12,specular:new THREE.Color(0x1c1c1a)});FT_M.color.setScalar(1.15);return FT_M;}
const ftHas=t=>!!(FTX.parts&&FTX.parts[t]);
function ftMesh(t){const o=new THREE.Mesh(ftGeo(t),ftMat());o.castShadow=o.receiveShadow=true;return o;}
// a module at (x, y, z) in g, its length along ang (game angle), its enemy face to the right of ang
function ftPut(g,t,x,y,z,ang){if(!ftHas(t))return null;const o=ftMesh(t);o.position.set(x,y,z);o.rotation.y=-ang;g.add(o);return o;}
function sandbagRing(g,r,y,gapAt,n){   // (v25.63) a ring of gabion baskets facing out
  const N=Math.max(4,Math.round(r*Math.PI*2/.64));
  for(let k=0;k<N;k++){const a=(k+.5)/N*6.283;if(gapAt!=null&&Math.abs(Math.atan2(Math.sin(a-gapAt),Math.cos(a-gapAt)))<.45)continue;
    ftPut(g,'gab',Math.cos(a)*r,y,Math.sin(a)*r,a+HALF);}}
function sandbagLine(g,x0,z0,x1,z1,y){   // (v25.63) a run of gabion baskets, facing away from the group's centre
  const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/.6)),dx=(x1-x0)/(L||1),dz=(z1-z0)/(L||1),mx=(x0+x1)/2,mz=(z0+z1)/2;
  let a=Math.atan2(dz,dx);if(Math.sin(a)*mx-Math.cos(a)*mz<0)a+=Math.PI;   // the enemy face (sin a, -cos a) points away from the centre
  for(let k=0;k<n;k++){const t=(k+.5)/n;ftPut(g,'gab',x0+(x1-x0)*t,y,z0+(z1-z0)*t,a);}}""")

# ---------------------------------------------------------------- renderer: the map's old bunkers get their gabion line (matches the sim's circles)
rep("""      addBox(g,M.dark,2.2,.35,.3,0,3.3,y+1.3);sandbagLine(g,-3,-4,3,-4.5,y);""",
"""      addBox(g,M.dark,2.2,.35,.3,0,3.3,y+1.3);
      {const c=Math.cos(p.rot),sn=Math.sin(p.rot);for(let k=0;k<6;k++){const lx=-1.5+k*.6,wx=p.x+lx*c+4.6*sn,wz=p.z+lx*sn-4.6*c;ftPut(g,'gab',lx,G.heightAt(wx,wz)-.03,-4.6,0);}}   // (v25.63) a gabion line in front (solid in the sim)""")

# ---------------------------------------------------------------- renderer: the sandbag nests and HESCO set pieces leave the bank (fortifications replace them)
rep("""    wall:[['k2_flood',5],['k2_gen',4],['k2_fuel',2],['k2_comms',1],['k2_supply',5],['k2_ammo',5],['k2_work',3],['k2_kitchen',1],['k2_hesco',2],['k2_nest',2]],
    outer:[['k2_hesco',5],['k2_nest',4],['k2_traps',5],['k2_wreck',2],['k2_flood',2],['k2_fuel',1],['k2_supply',2]]};""",
"""    wall:[['k2_flood',5],['k2_gen',4],['k2_fuel',2],['k2_comms',1],['k2_supply',5],['k2_ammo',5],['k2_work',3],['k2_kitchen',1]],
    outer:[['k2_traps',5],['k2_wreck',2],['k2_flood',2],['k2_fuel',1],['k2_supply',2]]};   // (v25.63) sandbag nests and HESCO lines: replaced by the fortifications""")

# ---------------------------------------------------------------- renderer: lay the fortifications round the bases, before the courtyard props
rep("""const COURT={props:[],drones:[],arms:[],carts:[],crew:[]};""", """// ---------- (v25.63) FORTIFICATIONS round the bases, in place of the sandbag nests: precast blast walls at HQs and Fortresses, gabion
// baskets at Towns and Airbases. Each base gets BALANCE.forts.per[type] pieces (a firing nest facing out, then a straight run, ...) a
// few metres outside its ring, never in front of the gate. Laid at boot, the same on every screen: seeded by the base, checked only
// against the map (roads and rails, city blocks, the runway) and by the sim (G.fortify), which closes their cells for good.
const FORT={mods:[]};
function fortMods(fam,shape,x,z,th,r){const FB=G.BALANCE.forts,out=[],pick=i=>fam==='gab'?'gab':i%3===1?'blastS':r()<.5?'blast':'blastB';
  if(shape==='nest'){const R=FB.nestR[fam],n=FB.nestN[fam],sp=FB.nestSpan;for(let i=0;i<n;i++){const a=th-sp/2+sp*(i+.5)/n;out.push([pick(i),x+Math.cos(a)*R,z+Math.sin(a)*R,a+HALF]);}}
  else{const n=FB.lineN[fam],L=FB.mods[fam==='gab'?'gab':'blast'][0]*2,tx=-Math.sin(th),tz=Math.cos(th);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*L;out.push([pick(i),x+tx*u,z+tz*u,th+HALF]);}}
  return out;}
{const FB=G.BALANCE.forts;
  const nearRunway=(z,x,zz)=>{const A=z.air;if(!A||!A.a)return false;const L=A.L||0,ux=A.ux||0,uz=A.uz||0,t=Math.max(0,Math.min(L,(x-A.a.x)*ux+(zz-A.a.z)*uz));
    if(Math.hypot(A.a.x+ux*t-x,A.a.z+uz*t-zz)<10)return true;return (A.terms||[]).some(q=>Math.hypot(q.x-x,q.z-zz)<7);};
  if(FB&&G.fortify)for(const z of G.zones){const want=FB.per[z.type]|0;if(!want)continue;
    const fam=z.type==='hq'||z.type==='fortress'?'blast':'gab',r=rng(z.id*7919+101),gate=z.gate||0,cands=[],used=[];
    for(let k=0;k<24;k++)cands.push(gate+.13+k/24*Math.PI*2);
    for(let i=cands.length-1;i>0;i--){const j=Math.floor(r()*(i+1)),t=cands[i];cands[i]=cands[j];cands[j]=t;}   // seeded shuffle
    let placed=0;
    for(const th of cands){if(placed>=want)break;
      if(Math.abs(Math.atan2(Math.sin(th-gate),Math.cos(th-gate)))<.8)continue;   // the gate apron stays clear
      if(used.some(u=>Math.abs(Math.atan2(Math.sin(th-u),Math.cos(th-u)))<.75))continue;   // spread round the base
      for(let d=z.r+FB.dist[0];d<=z.r+FB.dist[1];d+=2.5){const x=z.x+Math.cos(th)*d,zz=z.z+Math.sin(th)*d;   // the nearest spot out from the wall where it fits
        const mods=fortMods(fam,placed%2?'line':'nest',x,zz,th,r);
        if(mods.some(m=>nearTransit(m[1],m[2])||cityNear(m[1],m[2],1.2)||nearRunway(z,m[1],m[2])))continue;
        if(G.fortify([{fam,mods}])[0]){FORT.mods.push(...mods);placed++;used.push(th);break;}}}}
  // drawn: one instanced mesh per module type for the whole map, each module sunk to the lowest ground under it
  const by={};for(const m of FORT.mods)if(ftHas(m[0]))(by[m[0]]=by[m[0]]||[]).push(m);
  const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),Yx=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1),v3=new THREE.Vector3();
  for(const t in by){const L=by[t],d=FB.mods[t],im=new THREE.InstancedMesh(ftGeo(t),ftMat(),L.length);
    L.forEach((m,i)=>{const c=Math.cos(m[3]),sn=Math.sin(m[3]);let lo=1e9;for(const [u,v] of [[d[0],d[1]],[d[0],-d[1]],[-d[0],d[1]],[-d[0],-d[1]]])lo=Math.min(lo,G.heightAt(m[1]+c*u-sn*v,m[2]+sn*u+c*v));
      q4.setFromAxisAngle(Yx,-m[3]);m4.compose(v3.set(m[1],lo-.03,m[2]),q4,one);im.setMatrixAt(i,m4);});
    im.castShadow=im.receiveShadow=true;im.userData.tile=1;scene.add(im);}}
const COURT={props:[],drones:[],arms:[],carts:[],crew:[]};""")

# ---------------------------------------------------------------- the main-menu backdrop: gabion lines in front of each army
rep("""    // sandbag lines in front of each army
    for(const s of [-1,1])for(let z=-C.width;z<=C.width;z+=.62){if(Math.abs(Math.sin(z*.4+s))>.85)continue;const x=s*(C.front+3.5)+Math.sin(z*.3)*1.2,y=hAt(x,z);
      p.push(part(B(.3,.24,.6),sb,x,y+.12,z,0,rr(-.1,.1),0),part(B(.3,.24,.6),sb,x+.03,y+.36,z+.3,0,rr(-.1,.1),0));}
    const g=merge(p);keep(g);const m=new THREE.Mesh(g,keep(new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;scene.add(m);}""",
"""    // (v25.63) gabion lines in front of each army (the baked fortification baskets; the old sandbag blocks if they haven't loaded)
    const FG=window.FTEX&&window.FTEX.parts&&window.FTEX.parts.gab,gabs=[];
    for(const s of [-1,1])for(let z=-C.width;z<=C.width;z+=.62){if(Math.abs(Math.sin(z*.4+s))>.85)continue;const x=s*(C.front+3.5)+Math.sin(z*.3)*1.2,y=hAt(x,z);
      if(FG){const tx=s<0?.36*Math.cos(z*.3):-.36*Math.cos(z*.3),tz=s<0?1:-1;gabs.push([x,y,z,Math.atan2(tz,tx)]);continue;}
      p.push(part(B(.3,.24,.6),sb,x,y+.12,z,0,rr(-.1,.1),0),part(B(.3,.24,.6),sb,x+.03,y+.36,z+.3,0,rr(-.1,.1),0));}
    const g=merge(p);keep(g);const m=new THREE.Mesh(g,keep(new THREE.MeshLambertMaterial({vertexColors:true})));m.castShadow=m.receiveShadow=true;scene.add(m);
    if(gabs.length){const b=atob(FG.p),uv=atob(FG.uv),nm=atob(FG.nm),n=b.length/6,P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Float32Array(n*3);
      const i16=(q,j)=>((q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2))<<16>>16),u16=(q,j)=>q.charCodeAt(j*2+1)<<8|q.charCodeAt(j*2);
      for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[i*3+c]=i16(b,i*3+c)/1000;N[i*3+c]=(nm.charCodeAt(i*3+c)<<24>>24)/127;}U[i*2]=u16(uv,i*2)/65535;U[i*2+1]=u16(uv,i*2+1)/65535;}
      const gg=keep(new THREE.BufferGeometry());gg.setAttribute('position',new THREE.BufferAttribute(P,3));gg.setAttribute('normal',new THREE.BufferAttribute(N,3));gg.setAttribute('uv',new THREE.BufferAttribute(U,2));
      const ld=f=>{const t=keep(new THREE.Texture());const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src='tex/fort/'+f;return t;};
      const gm=keep(new THREE.MeshPhongMaterial({map:ld('fort_c.jpg'),normalMap:ld('fort_n.jpg'),shininess:12,specular:new THREE.Color(0x1c1c1a)}));gm.color.setScalar(1.15);
      const im=new THREE.InstancedMesh(gg,gm,gabs.length),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Yv=new THREE.Vector3(0,1,0),O=new THREE.Vector3(1,1,1),V=new THREE.Vector3();
      gabs.forEach((q,i)=>{Q.setFromAxisAngle(Yv,-q[3]);M4.compose(V.set(q[0],q[1]-.03,q[2]),Q,O);im.setMatrixAt(i,M4);});im.castShadow=im.receiveShadow=true;scene.add(im);}}""")

open(dst, 'w', encoding='utf-8').write(s)
print('patched', dst)
