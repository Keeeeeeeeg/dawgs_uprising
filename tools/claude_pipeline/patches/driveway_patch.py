# 27.5 (Andrew, 2026-11-29): "when buildings are built next across from a road have it so the road rails do not cross on top of the
# road and instead there are driveways, one from the base to the road and then one from the road to the building; clear the rail
# between the driveway and road".
#  * infBuild (battle.js, the base infrastructure): the building pads and the driveways back to the base are no longer paved where
#    they lie on a map road (roadEdgeL < INF.roadM, a bilinear read of the 27.0 ROADE raster). A driveway that crosses a road is
#    cut in two: base to the road's edge, the road's edge to the building. The slab's edge along the road is placed where the road
#    edge actually runs (marching squares interpolates on those cell edges instead of cutting at the midpoint) and no kerb, white
#    line or kerb light runs along it (segments whose both ends border road ground are "open"; the kerb ends get a cap and the
#    corner mitres use the closed side only). The base's own ground (walls, courtyard, forecourt) and city blocks are unchanged.
#  * The road's own kerb (and its reflector posts) opens where a driveway meets it: the roads' kerb pieces are kept in RKERB and
#    redrawn by rkerbRefresh() whenever a base's open edges (INF.gaps) change, clipped 0.45 m clear of them.
#  * The driveway's route prefers the L-shape that crosses less road; the chevrons, zebra and building number stay off the asphalt.
#  * test hooks: game._inf() (INF; INF.z[id].stat = {rd: road corners left unpaved, open: open kerb segments}).
#   python3 driveway_patch.py <base site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Driveways', date='2026-11-29', changes=[
    'Buildings across a road from their base get proper driveways: the base\'s paving and kerbs no longer run over the road. One driveway runs from the base to the edge of the road and another from the road on to the building, open to the road with no kerb between them, and the painted chevrons and building numbers stay off the asphalt.',
])
S.changed.add('js/menus.js')
k = 'js/battle.js'
def r(a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120])
    S.f[k] = s.replace(a, b); S.changed.add(k)

# a smooth (bilinear) distance from the nearest road's edge, for the base paving's cut along a road
r("""function roadEdgeD(x,z){if(!ROADE)return 99;""",
  """// (v27.5) the same, read bilinearly between the raster's cell centres (smooth to a few cm): the base paving's cut along a road
function roadEdgeL(x,z){if(!ROADE)return 99;const fx=x-X0-.5,fz=z-Z0-.5,i=Math.floor(fx),j=Math.floor(fz),tx=fx-i,tz=fz-j,H=ROADE.length/OVW;let s=0;
  for(let q=0;q<4;q++){const ii=i+(q&1),jj=j+(q>>1),w=(q&1?tx:1-tx)*(q>>1?tz:1-tz);if(!w)continue;const v=ii<0||jj<0||ii>=OVW||jj>=H?255:ROADE[jj*OVW+ii];s+=w*(v===255?7:(v-40)/4);}
  return s;}
function roadEdgeD(x,z){if(!ROADE)return 99;""")

r("""const INF={lift:.06,rimH:.16,z:{},dirty:new Set(),t:0,last:0,rail:null,mk:{}};""",
  """const INF={lift:.06,rimH:.16,z:{},dirty:new Set(),t:0,last:0,rail:null,mk:{},roadM:-.15};   // roadM: (v27.5) pads and driveways stop this far onto a road's edge""")

# route: the L-shape that crosses less road
r("""          const [x,zz]=toW(a,b);for(const o of plots)if(o!==q&&footIn(x,zz,o.p,.6))sc+=2;}}""",
  """          const [x,zz]=toW(a,b);for(const o of plots)if(o!==q&&footIn(x,zz,o.p,.6))sc+=2;if(roadEdgeL(x,zz)<.5)sc+=1;}}   // (v27.5) cross a road the short way""")

r("""  for(const r of roads)for(let l=1;l<r.pts.length;l++)leg(r.pts[l-1],r.pts[l],1.7);
""", """  for(const r of roads)for(let l=1;l<r.pts.length;l++)leg(r.pts[l-1],r.pts[l],1.7);
  for(const s of SH)s.cut=1;   // (v27.5) pads and driveways stop at a map road (see RD below); the base's own ground and city blocks don't
""")

# the paving: road corners of a pad or driveway stay unpaved (RD)
r("""  const rows=[];for(let j=0;j<=N;j++)rows.push([]);for(const q of SH)for(let j=Math.max(1,Math.floor(q.b0+R));j<=Math.min(N-1,Math.ceil(q.b1+R));j++)rows[j].push(q);
  for(let j=1;j<N;j++){const RS=rows[j];for(let i=1;i<N;i++){const k=j*V+i,mk=MK[k];if(mk===1)continue;const a=i-R,b=j-R;
    if(core(a,b)){if(!(mk>=2&&mk-2<z.id))IN[k]=1;continue;}if(mk>=2||!RS.length)continue;
    for(const q of RS){if(a<q.a0||a>q.a1)continue;
      if(q.o){const da=Math.abs(a-q.a),db=Math.abs(b-q.b);if(da<=q.h&&db<=q.h&&da+db<=2*q.h-q.c){IN[k]=1;break;}}
      else if(segIn(a,b,q.A,q.B,q.r)){IN[k]=1;break;}}}}""",
  """  const rows=[];for(let j=0;j<=N;j++)rows.push([]);for(const q of SH)for(let j=Math.max(1,Math.floor(q.b0+R));j<=Math.min(N-1,Math.ceil(q.b1+R));j++)rows[j].push(q);
  // (v27.5, Andrew: "the road rails do not cross on top of the road and instead there are driveways, one from the base to the road
  // and then one from the road to the building ... clear the rail between the driveway and road") a pad or driveway corner on a map
  // road stays unpaved and is marked RD: the slab's edge there follows the road's edge and carries no kerb (see the open segments)
  const RD=new Uint8Array(V*V),RV=new Float32Array(V*V).fill(NaN),rv=(i,j)=>{const k=j*V+i;let d=RV[k];if(d!==d){const [x,zz]=toW(i-R,j-R);d=RV[k]=roadEdgeL(x,zz);}return d;};let nRD=0,nOpen=0;
  for(let j=1;j<N;j++){const RS=rows[j];for(let i=1;i<N;i++){const k=j*V+i,mk=MK[k];if(mk===1)continue;const a=i-R,b=j-R;
    if(core(a,b)){if(!(mk>=2&&mk-2<z.id))IN[k]=1;continue;}if(mk>=2||!RS.length)continue;
    for(const q of RS){if(a<q.a0||a>q.a1)continue;let hit;
      if(q.o){const da=Math.abs(a-q.a),db=Math.abs(b-q.b);hit=da<=q.h&&db<=q.h&&da+db<=2*q.h-q.c;}
      else hit=segIn(a,b,q.A,q.B,q.r);
      if(!hit)continue;if(q.cut&&rv(i,j)<INF.roadM){if(!RD[k]){RD[k]=1;nRD++;}continue;}IN[k]=1;break;}}}""")

# marching squares: interpolate the cut on edges into road ground, key the chains by the cell edge, flag open segments
r("""      if(c[e]!==c[e2]){const [i0,j0]=ci[e],[i1,j1]=ci[e2];poly.push([(i0+i1)/2-R,(j0+j1)/2-R,(hv(i0,j0)+hv(i1,j1))/2,1]);}}""",
  """      if(c[e]!==c[e2]){const [i0,j0]=ci[e],[i1,j1]=ci[e2],ro=RD[c[e]?j1*V+i1:j0*V+i0];let t=.5;   // (v27.5) on road ground: cut where the road's edge runs
        if(ro){const dI=c[e]?rv(i0,j0):rv(i1,j1),dO=c[e]?rv(i1,j1):rv(i0,j0);let f=(dI-INF.roadM)/((dI-dO)||1);f=f<.04?.04:f>.96?.96:f;t=c[e]?f:1-f;}
        poly.push([i0+(i1-i0)*t-R,j0+(j1-j0)*t-R,hv(i0,j0)*(1-t)+hv(i1,j1)*t,1,(i0+i1)/2-R,(j0+j1)/2-R,ro]);}}""")
r("""    if(s0!==15)for(let t=0;t<poly.length;t++){const A=poly[t],B2=poly[(t+1)%poly.length];if(A[3]&&B2[3])segs.push([A,B2]);}}
  const key=p=>Math.round((p[0]+R)*2)*65536+Math.round((p[1]+R)*2),byStart=new Map();segs.forEach((g,ix)=>byStart.set(key(g[0]),ix));
  const used=new Uint8Array(segs.length),loops=[];
  for(let s1=0;s1<segs.length;s1++){if(used[s1])continue;const L=[];let ix=s1;while(ix!=null&&!used[ix]){used[ix]=1;L.push(segs[ix][0]);ix=byStart.get(key(segs[ix][1]));}if(L.length>2)loops.push(L);}""",
  """    if(s0!==15)for(let t=0;t<poly.length;t++){const A=poly[t],B2=poly[(t+1)%poly.length];if(A[3]&&B2[3]){const sg=[A,B2];sg.op=A[6]&&B2[6]?1:0;segs.push(sg);}}}   // op: along a road (no kerb)
  const key=p=>Math.round((p[4]+R)*2)*65536+Math.round((p[5]+R)*2),byStart=new Map();segs.forEach((g,ix)=>byStart.set(key(g[0]),ix));
  const used=new Uint8Array(segs.length),loops=[];
  for(let s1=0;s1<segs.length;s1++){if(used[s1])continue;const L=[],O=[];let ix=s1;while(ix!=null&&!used[ix]){used[ix]=1;L.push(segs[ix][0]);O.push(segs[ix].op);ix=byStart.get(key(segs[ix][1]));}if(L.length>2){L.op=O;loops.push(L);}}""")

# the kerb: none along the open segments, a cap at each kerb end, mitres from the closed side
r("""  for(const L of loops){const n=L.length,nr=[];let per=0;""",
  """  for(const L of loops){const n=L.length,nr=[],op=L.op;let per=0;""")
r("""    for(let t=0;t<n;t++){const n1=nr[(t-1+n)%n],n2=nr[t];let vx=n1[0]+n2[0],vy=n1[1]+n2[1];""",
  """    for(let t=0;t<n;t++){const pO=op[(t-1+n)%n],cO=op[t],n1=pO&&!cO?nr[t]:nr[(t-1+n)%n],n2=cO&&!pO?nr[(t-1+n)%n]:nr[t];let vx=n1[0]+n2[0],vy=n1[1]+n2[1];""")
r("""    for(let t=0;t<n;t++){const P0=prof[t],P1=prof[(t+1)%n];quad(P0[0],P1[0],P1[1],P0[1],cIn);quad(P0[1],P1[1],P1[2],P0[2],cTop);quad(P0[2],P1[2],P1[3],P0[3],cSl);}
    if(per>14){for(let t=0;t<n;t++){const A=off[t](-.85,0),B2=off[(t+1)%n](-.85,0),la=B2[0]-A[0],lb=B2[1]-A[1],l=Math.hypot(la,lb);if(l>.05)mark((A[0]+B2[0])/2,(A[1]+B2[1])/2,la/l,lb/l,l+.05,.1,'white');}
      let acc=2.7;for(let t=0;t<n;t++){acc+=nr[t][2];""",
  """    for(let t=0;t<n;t++){if(op[t]){nOpen++;continue;}const P0=prof[t],P1=prof[(t+1)%n];quad(P0[0],P1[0],P1[1],P0[1],cIn);quad(P0[1],P1[1],P1[2],P0[2],cTop);quad(P0[2],P1[2],P1[3],P0[3],cSl);
      if(op[(t-1+n)%n])quad(P0[0],P0[1],P0[2],P0[3],cSl);if(op[(t+1)%n])quad(P1[0],P1[1],P1[2],P1[3],cSl);}   // (v27.5) the kerb's ends at a road
    if(per>14){for(let t=0;t<n;t++){if(op[t])continue;const A=off[t](-.85,0),B2=off[(t+1)%n](-.85,0),la=B2[0]-A[0],lb=B2[1]-A[1],l=Math.hypot(la,lb);if(l>.05)mark((A[0]+B2[0])/2,(A[1]+B2[1])/2,la/l,lb/l,l+.05,.1,'white');}
      let acc=2.7;for(let t=0;t<n;t++){if(op[t])continue;acc+=nr[t][2];""")

# markings stay off the asphalt
r("""  for(const r of roads){const P=r.pts,n=P.length,[a1,b1]=P[n-1],[a0,b0]=P[n-2],Ll=Math.hypot(a1-a0,b1-b0);
    if(Ll>4.5){const ua=(a1-a0)/Ll,ub=(b1-b0)/Ll;mark(a1-ua*3.4,b1-ub*3.4,ua,ub,1.5,2.1,'chev');}
    const [c0,d0]=P[0],[c1,d1]=P[1],Lf=Math.hypot(c1-c0,d1-d0);if(Lf>7.2){const ua=(c1-c0)/Lf,ub=(d1-d0)/Lf;mark(c0+ua*5.9,d0+ub*5.9,ua,ub,1.0,2.9,'zebra');
      if(Lf>10){""",
  """  const clr=(a,b)=>{const [x,zz]=toW(a,b);return roadEdgeL(x,zz)>1.8;};   // (v27.5) not on a road
  for(const r of roads){const P=r.pts,n=P.length,[a1,b1]=P[n-1],[a0,b0]=P[n-2],Ll=Math.hypot(a1-a0,b1-b0);
    if(Ll>4.5){const ua=(a1-a0)/Ll,ub=(b1-b0)/Ll;if(clr(a1-ua*3.4,b1-ub*3.4))mark(a1-ua*3.4,b1-ub*3.4,ua,ub,1.5,2.1,'chev');}
    const [c0,d0]=P[0],[c1,d1]=P[1],Lf=Math.hypot(c1-c0,d1-d0);if(Lf>7.2){const ua=(c1-c0)/Lf,ub=(d1-d0)/Lf;if(clr(c0+ua*5.9,d0+ub*5.9))mark(c0+ua*5.9,d0+ub*5.9,ua,ub,1.0,2.9,'zebra');
      if(Lf>10&&clr(c0+ua*7.9,d0+ub*7.9)){""")

r("""  scene.add(g);INF.z[z.id]={g,anim};}""", """  scene.add(g);INF.z[z.id]={g,anim,stat:{rd:nRD,open:nOpen}};}""")
r("""_A:()=>A,_transit:()=>TRANSIT}:{}),""", """_A:()=>A,_transit:()=>TRANSIT,_inf:()=>INF,_roadL:(x,z)=>roadEdgeL(x,z)}:{}),""")

# the ROAD's own kerb and reflector posts open up where a driveway meets it (the gaps follow the base infrastructure's open edges)
r("""        const KP=[],KC=[],kc=[.42,.43,.42],kt=[.62,.6,.55];const n=P.length/6;
        for(const sd of [0,1])for(let k=0;k<n-1;k++){""",
  """        const n=P.length/6;   // (v27.5) the kerb pieces go to RKERB, drawn (and opened at driveways) by rkerbRefresh
        for(const sd of [0,1])for(let k=0;k<n-1;k++){""")
r("""          const A=[P[a],P[a+1],P[a+2]],B=[P[b],P[b+1],P[b+2]],A2=[A[0]+ux,A[1],A[2]+uz],B2=[B[0]+ux,B[1],B[2]+uz],h=.13;
          const quad=(p1,p2,p3,p4,c)=>{KP.push(...p1,...p2,...p3,...p1,...p3,...p4);for(let t=0;t<6;t++)KC.push(...c);};
          quad([A[0],A[1]+h,A[2]],[B[0],B[1]+h,B[2]],[B2[0],B2[1]+h,B2[2]],[A2[0],A2[1]+h,A2[2]],kt);quad(A,B,[B[0],B[1]+h,B[2]],[A[0],A[1]+h,A[2]],kc);}
        if(KP.length){const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(KP,3));kg.setAttribute('color',new THREE.Float32BufferAttribute(KC,3));kg.computeVertexNormals();
          const km=new THREE.Mesh(kg,INF_KERB);km.castShadow=km.receiveShadow=true;scene.add(km);}});};""",
  """          const A=[P[a],P[a+1],P[a+2]],B=[P[b],P[b+1],P[b+2]];RKERB.P.push([A,B,[A[0]+ux,A[1],A[2]+uz],[B[0]+ux,B[1],B[2]+uz],mx,mz]);}});};""")
r("""      POSTS.forEach(([x,z,y],i)=>{m4.makeTranslation(x,(y!=null?y+.08:Math.max(G.heightAt(x,z),0))-.03,z);im.setMatrixAt(i,m4);});im.castShadow=true;im.userData.tile=1;scene.add(im);}}""",
  """      POSTS.forEach(([x,z,y],i)=>{m4.makeTranslation(x,(y!=null?y+.08:Math.max(G.heightAt(x,z),0))-.03,z);im.setMatrixAt(i,m4);});im.castShadow=true;im.userData.tile=1;scene.add(im);
      window.__rkPosts={im,list:POSTS,mats:im.instanceMatrix.array.slice()};}}   // (v27.5) hidden at driveway mouths (rkerbRefresh)""")
r("""const INF={lift:.06,rimH:.16,z:{},dirty:new Set(),t:0,last:0,rail:null,mk:{},roadM:-.15};""",
  """const INF={lift:.06,rimH:.16,z:{},dirty:new Set(),t:0,last:0,rail:null,mk:{},roadM:-.15,gaps:{}};
// (v27.5) the roads' kerbs: every 1.5 m piece (inner edge A-B, outer edge A2-B2) is kept so the kerb can open where a base's
// driveway meets the road (INF.gaps: each base's open edges along a road, in world metres); its reflector posts hide there too
const RKERB={P:[],mesh:null,sig:null};
function rkerbRefresh(){const K=RKERB;if(!K.P.length)return;
  const GS=[];for(const id in INF.gaps)for(const run of INF.gaps[id])for(let k=1;k<run.length;k++){const [ax,az]=run[k-1],[bx,bz]=run[k];GS.push([ax,az,bx,bz,Math.min(ax,bx),Math.max(ax,bx),Math.min(az,bz),Math.max(az,bz)]);}
  const sig=GS.map(g=>g[0].toFixed(1)+','+g[1].toFixed(1)+','+g[2].toFixed(1)+','+g[3].toFixed(1)).join(';');if(K.mesh&&sig===K.sig)return;K.sig=sig;
  const dist=(x,z,m)=>{let best=1e9;for(const g of GS){if(x<g[4]-m||x>g[5]+m||z<g[6]-m||z>g[7]+m)continue;const dx=g[2]-g[0],dz=g[3]-g[1];let t=((x-g[0])*dx+(z-g[1])*dz)/(dx*dx+dz*dz||1);t=t<0?0:t>1?1:t;const d=Math.hypot(g[0]+dx*t-x,g[1]+dz*t-z);if(d<best)best=d;}return best;};
  const KP=[],KC=[],kc=[.42,.43,.42],kt=[.62,.6,.55],h=.13,lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const quad=(p1,p2,p3,p4,c)=>{KP.push(...p1,...p2,...p3,...p1,...p3,...p4);for(let t=0;t<6;t++)KC.push(...c);};
  const piece=(A,B,A2,B2)=>{quad([A[0],A[1]+h,A[2]],[B[0],B[1]+h,B[2]],[B2[0],B2[1]+h,B2[2]],[A2[0],A2[1]+h,A2[2]],kt);quad(A,B,[B[0],B[1]+h,B[2]],[A[0],A[1]+h,A[2]],kc);};
  const NS=6,ok=new Array(NS+1);
  for(const [A,B,A2,B2,mx,mz] of K.P){if(!GS.length||dist(mx,mz,1.6)>1.6){piece(A,B,A2,B2);continue;}
    for(let k=0;k<=NS;k++){const p=lp(A,B,k/NS);ok[k]=dist(p[0],p[2],.6)>.45;}   // the kerb stops at the driveway's edges
    let t0=-1;for(let k=1;k<=NS+1;k++){const keep=k<=NS&&ok[k-1]&&ok[k];if(keep&&t0<0)t0=k-1;if(!keep&&t0>=0){const a=t0/NS,b=(k-1)/NS;piece(lp(A,B,a),lp(A,B,b),lp(A2,B2,a),lp(A2,B2,b));t0=-1;}}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(KP,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(KC,3));geo.computeVertexNormals();
  if(!K.mesh){K.mesh=new THREE.Mesh(geo,INF_KERB);K.mesh.castShadow=K.mesh.receiveShadow=true;scene.add(K.mesh);}else{K.mesh.geometry.dispose();K.mesh.geometry=geo;}
  const PS=window.__rkPosts;if(PS){const arr=PS.im.instanceMatrix.array;arr.set(PS.mats);if(GS.length)PS.list.forEach(([x,z],i)=>{if(dist(x,z,1)<.95)for(let q=0;q<16;q++)arr[i*16+q]=q===15?1:0;});PS.im.instanceMatrix.needsUpdate=true;}}""")
r("""for(const f of window.__apronJobs||[])f();window.__apronJobs=[];   // (v25.25) the gate aprons, on the base pad surface""",
  """for(const f of window.__apronJobs||[])f();window.__apronJobs=[];rkerbRefresh();   // (v25.25) the gate aprons, on the base pad surface""")
# each base hands its open edges along a road to INF.gaps
r("""  if(!z||!z.wall)return;if(!INF.rail)INF.rail=infRailMask();""",
  """  if(INF.gaps[z.id]){delete INF.gaps[z.id];if(!z.wall)rkerbRefresh();}   // (v27.5)
  if(!z||!z.wall)return;if(!INF.rail)INF.rail=infRailMask();""")
r("""  const g=new THREE.Group(),anim=[],CP=[],CC=[],MP=[],MU=[],LT=[],PR=[];""",
  """  {const GP=[];for(const L of loops){const n=L.length,op=L.op;let s0=op.indexOf(0);if(s0<0){if(op.length)GP.push(L.concat([L[0]]).map(p=>toW(p[0],p[1])));continue;}   // (v27.5) the open edges, for the road's kerb
    let cur=null;for(let c=1;c<=n;c++){const t=(s0+c)%n;if(op[t]){if(!cur)cur=[L[t]];cur.push(L[(t+1)%n]);}else if(cur){GP.push(cur.map(p=>toW(p[0],p[1])));cur=null;}}}
    if(GP.length)INF.gaps[z.id]=GP;rkerbRefresh();}
  const g=new THREE.Group(),anim=[],CP=[],CC=[],MP=[],MU=[],LT=[],PR=[];""")

S.save(); S.stamp(); S.save()
print('ok', nv)
