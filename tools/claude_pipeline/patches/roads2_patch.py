# Road overhaul (Andrew, 2026-11-29):
#  * Solid continuous amber centerlines between bases (replacing broken dashes) and short connector runs (>= 2 samples) preserved.
#  * Shared trunk roads: stronger A* road reuse (0.08 cost with a smooth 16 m inward attraction funnel), tighter string-pulling on
#    shared cells, parallel-corridor centerline snapping (18 m), and duplicate-run render culling so twin parallel roads merge cleanly
#    into one shared highway with T-junctions on all current and future maps (while keeping full base-to-base convoy paths intact).
#  * Clean intersections: spatial road-crossing/T-junction detection suppresses interior kerbs and reflector posts, terminates solid
#    centerlines at white stop bars, and places a unified two-ring INF_SURF concrete intersection pad (registered in ovlMesh).
#  * No wheel/foot sinking on roads: vehicle groundAlign() and infantry legIK() now sample unitGround() instead of raw terrain /
#    single-cell groundY(), and unitGround() accepts road chords up to +1.2 m above bare terrain.
#   python3 roads2_patch.py <base site> <new site>   (Antigravity's roads_patch.py, rebased onto 26.94 + 26.95 by Claude)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Highway Network', date='2026-11-29', changes=[
    'Roads between bases now merge into shared trunk highways instead of laying duplicate parallel roads side by side, across all current and future maps.',
    'Road markings now form solid continuous lines between bases, and overlapping roads / T-junctions form clean concrete intersections with stop bars and no curbs cutting across lanes.',
    'Vehicles and infantry standing or moving on roads now align to the raised road surface (groundAlign and legIK use unitGround), so wheels, treads and boots no longer sink into the road.',
])
S.changed.add('js/menus.js')

# 1. unitGround: allow road chords up to +1.2 m above bare terrain dips
S.rep(
"""function unitGround(x,z){const h0=G.heightAt(x,z),fx=x-X0-.5,fz=z-Z0-.5,i0=Math.floor(fx),j0=Math.floor(fz);let h=h0;
  for(let dj=0;dj<2;dj++)for(let di=0;di<2;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=OVW)continue;const o=OVL[j*OVW+i];if(o>h0&&o<h0+.6&&o>h)h=o;}""",
"""function unitGround(x,z){const h0=G.heightAt(x,z),fx=x-X0-.5,fz=z-Z0-.5,i0=Math.floor(fx),j0=Math.floor(fz);let h=h0;
  for(let dj=0;dj<2;dj++)for(let di=0;di<2;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=OVW)continue;const o=OVL[j*OVW+i];if(o>h0&&o<h0+1.2&&o>h)h=o;}"""
)

# 2. route(): lower A* heuristic and tighten string-pulling on shared roads so routes reuse existing trunks
S.rep(
"""        const ng=g[k]+step;if(ng<g[n]){g[n]=ng;from[n]=k;push(ng+Math.hypot(cx(n)-tx,cz(n)-tz)*.9,n);}}}
    if(from[t0]<0&&t0!==s0)return null;
    const cells=[];for(let k=t0;k>=0;k=from[k]){cells.push(k);if(k===s0)break;}cells.reverse();
    if(raw)return {cells,g:cells.map(k=>g[k]),cost:g[t0]};   // the bare cell path, for the railways (railPath)
    // cell centres, thinned and rounded off (Chaikin) into a drivable curve
    // (v25.23) string-pulled: from each kept cell, jump to the farthest later cell that a straight line reaches at no more than ~10%
    // over the A* cost (so the road stays terrain-aware but runs in long straight legs), then round the few corners off
    const lineCost=(k0,k1)=>{const x0=cx(k0),z0=cz(k0),x1=cx(k1),z1=cz(k1),L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(L/(CELL*.5)));let c=0;
      for(let q=1;q<=n;q++){const x=x0+(x1-x0)*q/n,z=z0+(z1-z0)*q/n,m=cellOf(x,z);if(pen[m]===Infinity&&m!==t0)return Infinity;c+=L/n*(1+slope[m]*slopeW+pen[m]*.1)*(useShared?shared[m]:1);}return c;};
    const keep=[0];for(let i=0;i<cells.length-1;){let jb=i+1;for(let j=cells.length-1;j>i+1;j--){if(lineCost(cells[i],cells[j])<=(g[cells[j]]-g[cells[i]])*1.1+CELL){jb=j;break;}}keep.push(jb);i=jb;}
    let pts=[[ax,az]];for(const i of keep.slice(1,-1))pts.push([cx(cells[i]),cz(cells[i])]);pts.push([bx,bz]);
    for(let r=0;r<3;r++){const o=[pts[0]];for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];o.push([x0*.75+x1*.25,z0*.75+z1*.25],[x0*.25+x1*.75,z0*.25+z1*.75]);}o.push(pts[pts.length-1]);pts=o;}
    if(useShared)for(const k of cells)shared[k]=.45;
    return pts;}""",
"""        const ng=g[k]+step;if(ng<g[n]){g[n]=ng;from[n]=k;push(ng+Math.hypot(cx(n)-tx,cz(n)-tz)*(useShared?.25:.9),n);}}}
    if(from[t0]<0&&t0!==s0)return null;
    const cells=[];for(let k=t0;k>=0;k=from[k]){cells.push(k);if(k===s0)break;}cells.reverse();
    if(raw)return {cells,g:cells.map(k=>g[k]),cost:g[t0]};   // the bare cell path, for the railways (railPath)
    // cell centres, thinned and rounded off (Chaikin) into a drivable curve
    // (v25.23) string-pulled: from each kept cell, jump to the farthest later cell that a straight line reaches at no more than ~10%
    // over the A* cost (so the road stays terrain-aware but runs in long straight legs), then round the few corners off
    const lineCost=(k0,k1)=>{const x0=cx(k0),z0=cz(k0),x1=cx(k1),z1=cz(k1),L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(L/(CELL*.5)));let c=0;
      for(let q=1;q<=n;q++){const x=x0+(x1-x0)*q/n,z=z0+(z1-z0)*q/n,m=cellOf(x,z);if(pen[m]===Infinity&&m!==t0)return Infinity;c+=L/n*(1+slope[m]*slopeW+pen[m]*.1)*(useShared?shared[m]:1);}return c;};
    const keep=[0];for(let i=0;i<cells.length-1;){let jb=i+1;for(let j=cells.length-1;j>i+1;j--){const onSh=useShared&&(shared[cells[i]]<.5||shared[cells[j]]<.5);if(lineCost(cells[i],cells[j])<=(g[cells[j]]-g[cells[i]])*(onSh?1.02:1.1)+(onSh?0:CELL)){jb=j;break;}}keep.push(jb);i=jb;}
    let pts=[[ax,az]];for(const i of keep.slice(1,-1))pts.push([cx(cells[i]),cz(cells[i])]);pts.push([bx,bz]);
    for(let r=0;r<3;r++){const o=[pts[0]];for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1];o.push([x0*.75+x1*.25,z0*.75+z1*.25],[x0*.25+x1*.75,z0*.25+z1*.75]);}o.push(pts[pts.length-1]);pts=o;}
    if(useShared)for(const k of cells)shared[k]=.08;
    return pts;}"""
)

# 3. Road trunk attraction basin + parallel centerline snapping
S.rep(
"""  for(const [a,b] of (G.edMap?[]:plan(G.zones,true))){const A=gateWay(a),Bw=gateWay(b),pa=A[A.length-1],pb=Bw[Bw.length-1];
    let pts=route(pa[0],pa[1],pb[0],pb[1],3,true);
    if(!pts){const [x0,z0,x1,z1]=ends(a,b,2.5);pts=route(x0,z0,x1,z1,3,true);if(pts)TRANSIT.roads.push(finish(pts,2.6));continue;}
    let all=A.slice(0,-1).concat(pts,Bw.slice(0,-1).reverse());
    // (v25.23) no jack-knifes where a gate street meets the country road: drop points the road would double back through
    for(let pass=0;pass<4;pass++){const o=[all[0]];for(let i=1;i<all.length-1;i++){const p0=o[o.length-1],p1=all[i],p2=all[i+1],ax0=p1[0]-p0[0],az0=p1[1]-p0[1],bx0=p2[0]-p1[0],bz0=p2[1]-p1[1];
        const la=Math.hypot(ax0,az0),lb=Math.hypot(bx0,bz0);if(la<.3)continue;if(lb>.01&&(ax0*bx0+az0*bz0)/(la*lb)<-.2)continue;o.push(p1);}o.push(all[all.length-1]);all=o;}
    const L=finish(all,2.6);L.za=a;L.zb=b;TRANSIT.roads.push(L);}""",
"""  // mark laid roads as a smooth attraction basin so nearby routes funnel onto existing trunks instead of running parallel
  const markShared=L=>{const R1=5,R2=16;
    for(let s0=0;s0<=L.len;s0+=2.5){const p=lineAt(L,s0);
      const i0=Math.max(0,Math.floor((p.x-R2-X0)/CELL)),i1=Math.min(GW-1,Math.ceil((p.x+R2-X0)/CELL));
      const j0=Math.max(0,Math.floor((p.z-R2-Z0)/CELL)),j1=Math.min(GH-1,Math.ceil((p.z+R2-Z0)/CELL));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*GW+i,d=Math.hypot(cx(k)-p.x,cz(k)-p.z);
        if(d<=R1)shared[k]=Math.min(shared[k],.08);
        else if(d<=R2){const f=.08+(d-R1)/(R2-R1)*.72;if(f<shared[k])shared[k]=f;}}}};
  const snapShared=pts=>{if(!TRANSIT.roads.length)return pts;const out=[],snapped=[];
    for(let i=0;i<pts.length;i++){const p=pts[i],prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)],ang=Math.atan2(next[1]-prev[1],next[0]-prev[0]);
      let best=null,bd=18;
      if(i>1&&i<pts.length-2)for(const E of TRANSIT.roads){for(let s0=0;s0<=E.len;s0+=3){const q=lineAt(E,s0),d=Math.hypot(q.x-p[0],q.z-p[1]);
        if(d<bd&&Math.abs(Math.cos(ang-q.ang))>.78){bd=d;best=[q.x,q.z];}}}
      out.push(best||p);snapped.push(!!best);}
    // ease transition points just outside a snapped trunk run so branch merges form smooth curves
    for(let pass=0;pass<2;pass++)for(let i=1;i<out.length-1;i++){if(snapped[i])continue;
      if(snapped[i-1]||snapped[i+1])out[i]=[out[i][0]*.5+(out[i-1][0]+out[i+1][0])*.25,out[i][1]*.5+(out[i-1][1]+out[i+1][1])*.25];}
    return out;};
  for(const [a,b] of (G.edMap?[]:plan(G.zones,true))){const A=gateWay(a),Bw=gateWay(b),pa=A[A.length-1],pb=Bw[Bw.length-1];
    let pts=route(pa[0],pa[1],pb[0],pb[1],3,true);
    if(!pts){const [x0,z0,x1,z1]=ends(a,b,2.5);pts=route(x0,z0,x1,z1,3,true);if(pts){const L0=finish(snapShared(pts),2.6);TRANSIT.roads.push(L0);markShared(L0);}continue;}
    let all=A.slice(0,-1).concat(pts,Bw.slice(0,-1).reverse());
    // (v25.23) no jack-knifes where a gate street meets the country road: drop points the road would double back through
    for(let pass=0;pass<4;pass++){const o=[all[0]];for(let i=1;i<all.length-1;i++){const p0=o[o.length-1],p1=all[i],p2=all[i+1],ax0=p1[0]-p0[0],az0=p1[1]-p0[1],bx0=p2[0]-p1[0],bz0=p2[1]-p1[1];
        const la=Math.hypot(ax0,az0),lb=Math.hypot(bx0,bz0);if(la<.3)continue;if(lb>.01&&(ax0*bx0+az0*bz0)/(la*lb)<-.2)continue;o.push(p1);}o.push(all[all.length-1]);all=o;}
    all=snapShared(all);
    const L=finish(all,2.6);L.za=a;L.zb=b;TRANSIT.roads.push(L);markShared(L);}"""
)

# 4. Infantry legIK(): sample unitGround instead of single-cell groundY
S.rep(
"""  const g0=groundY(WP.x,WP.z);if(Math.abs(WP.y-g0)>.25){S.lock=null;S.ikDrop=0;return;}   // standing on something (a roof, a bunker, a vehicle): as animated
  m.updateWorldMatrix(true,true);const legs=[];
  for(const sd of ['R','L']){const F=by['foot.'+sd];F.getWorldPosition(L.F);legs.push({sd,T:by['thigh.'+sd],K:by['shin.'+sd],F,dg:Math.max(-.6,Math.min(.6,groundY(L.F.x,L.F.z)-g0))});}
  let dmin=0;for(const l of legs)dmin=Math.min(dmin,l.dg);
  S.ikDrop=(S.ikDrop||0)+(dmin-(S.ikDrop||0))*Math.min(1,dt*12);
  const ws=by.hips.parent.getWorldScale(L.a).y||1;by.hips.position.y+=S.ikDrop/ws;by.hips.updateMatrixWorld(true);
  S.lock=S.lock||{};
  for(const l of legs){const o=l.sd==='R'?0:Math.PI,cs=Math.cos(p+o),stance=mvK>.08&&cs<-.2&&!((S.locoW||0)>.02);
    l.T.getWorldPosition(L.T);l.K.getWorldPosition(L.K);l.F.getWorldPosition(L.F);
    const l1=L.T.distanceTo(L.K),l2=L.K.distanceTo(L.F);if(l1<1e-4||l2<1e-4)continue;
    let tx=L.F.x,ty=L.F.y+(l.dg-S.ikDrop),tz=L.F.z;
    let lk=S.lock[l.sd];if(stance&&!lk)lk=S.lock[l.sd]={x:tx,z:tz,w:0};else if(!stance&&lk)lk.rel=true;
    if(lk){if(Math.hypot(lk.x-tx,lk.z-tz)>.55*(l1+l2))lk.rel=true;lk.w=lk.rel?lk.w-dt*8:Math.min(1,lk.w+dt*14);if(lk.w<=0){delete S.lock[l.sd];lk=null;}
      else{tx+=(lk.x-tx)*lk.w;tz+=(lk.z-tz)*lk.w;ty+=(groundY(tx,tz)-groundY(L.F.x,L.F.z))*lk.w;}}
    L.A.set(tx,ty,tz);
    if(L.A.distanceToSquared(L.F)>1e-6){
      // two-bone IK: the knee stays in its own bend plane, on the side it already bends to
      L.a.subVectors(L.K,L.T);L.b.subVectors(L.F,L.T);L.n.crossVectors(L.a,L.b);
      if(L.n.lengthSq()<1e-8){m.getWorldQuaternion(L.qb);L.n.set(0,0,1).applyQuaternion(L.qb);}L.n.normalize();
      L.c.subVectors(L.A,L.T);let D=L.c.length();D=Math.max(Math.abs(l1-l2)+1e-3,Math.min(l1+l2-1e-3,D));L.c.normalize();
      const ang=Math.acos(Math.max(-1,Math.min(1,(l1*l1+D*D-l2*l2)/(2*l1*D))));
      L.k1.copy(L.c).applyAxisAngle(L.n,ang).multiplyScalar(l1).add(L.T);L.k2.copy(L.c).applyAxisAngle(L.n,-ang).multiplyScalar(l1).add(L.T);
      const Kn=L.k1.distanceToSquared(L.K)<=L.k2.distanceToSquared(L.K)?L.k1:L.k2;
      L.a.normalize();L.b.subVectors(Kn,L.T).normalize();rotBoneW(l.T,L.a,L.b);
      l.K.getWorldPosition(L.K);l.F.getWorldPosition(L.F);L.a.subVectors(L.F,L.K).normalize();L.b.subVectors(L.A,L.K).normalize();rotBoneW(l.K,L.a,L.b);}
    // ankle: tilt the boot onto the slope under it (fully while planted, partly in the swing), never more than ~30 degrees
    {const e=.35,x=L.A.x,z=L.A.z;L.N.set(groundY(x-e,z)-groundY(x+e,z),2*e,groundY(x,z-e)-groundY(x,z+e)).normalize();""",
"""  const g0=unitGround(WP.x,WP.z);if(Math.abs(WP.y-g0)>.25){S.lock=null;S.ikDrop=0;return;}   // standing on something (a roof, a bunker, a vehicle): as animated
  m.updateWorldMatrix(true,true);const legs=[];
  for(const sd of ['R','L']){const F=by['foot.'+sd];F.getWorldPosition(L.F);legs.push({sd,T:by['thigh.'+sd],K:by['shin.'+sd],F,dg:Math.max(-.6,Math.min(.6,unitGround(L.F.x,L.F.z)-g0))});}
  let dmin=0;for(const l of legs)dmin=Math.min(dmin,l.dg);
  S.ikDrop=(S.ikDrop||0)+(dmin-(S.ikDrop||0))*Math.min(1,dt*12);
  const ws=by.hips.parent.getWorldScale(L.a).y||1;by.hips.position.y+=S.ikDrop/ws;by.hips.updateMatrixWorld(true);
  S.lock=S.lock||{};
  for(const l of legs){const o=l.sd==='R'?0:Math.PI,cs=Math.cos(p+o),stance=mvK>.08&&cs<-.2&&!((S.locoW||0)>.02);
    l.T.getWorldPosition(L.T);l.K.getWorldPosition(L.K);l.F.getWorldPosition(L.F);
    const l1=L.T.distanceTo(L.K),l2=L.K.distanceTo(L.F);if(l1<1e-4||l2<1e-4)continue;
    let tx=L.F.x,ty=L.F.y+(l.dg-S.ikDrop),tz=L.F.z;
    let lk=S.lock[l.sd];if(stance&&!lk)lk=S.lock[l.sd]={x:tx,z:tz,w:0};else if(!stance&&lk)lk.rel=true;
    if(lk){if(Math.hypot(lk.x-tx,lk.z-tz)>.55*(l1+l2))lk.rel=true;lk.w=lk.rel?lk.w-dt*8:Math.min(1,lk.w+dt*14);if(lk.w<=0){delete S.lock[l.sd];lk=null;}
      else{tx+=(lk.x-tx)*lk.w;tz+=(lk.z-tz)*lk.w;ty+=(unitGround(tx,tz)-unitGround(L.F.x,L.F.z))*lk.w;}}
    L.A.set(tx,ty,tz);
    if(L.A.distanceToSquared(L.F)>1e-6){
      // two-bone IK: the knee stays in its own bend plane, on the side it already bends to
      L.a.subVectors(L.K,L.T);L.b.subVectors(L.F,L.T);L.n.crossVectors(L.a,L.b);
      if(L.n.lengthSq()<1e-8){m.getWorldQuaternion(L.qb);L.n.set(0,0,1).applyQuaternion(L.qb);}L.n.normalize();
      L.c.subVectors(L.A,L.T);let D=L.c.length();D=Math.max(Math.abs(l1-l2)+1e-3,Math.min(l1+l2-1e-3,D));L.c.normalize();
      const ang=Math.acos(Math.max(-1,Math.min(1,(l1*l1+D*D-l2*l2)/(2*l1*D))));
      L.k1.copy(L.c).applyAxisAngle(L.n,ang).multiplyScalar(l1).add(L.T);L.k2.copy(L.c).applyAxisAngle(L.n,-ang).multiplyScalar(l1).add(L.T);
      const Kn=L.k1.distanceToSquared(L.K)<=L.k2.distanceToSquared(L.K)?L.k1:L.k2;
      L.a.normalize();L.b.subVectors(Kn,L.T).normalize();rotBoneW(l.T,L.a,L.b);
      l.K.getWorldPosition(L.K);l.F.getWorldPosition(L.F);L.a.subVectors(L.F,L.K).normalize();L.b.subVectors(L.A,L.K).normalize();rotBoneW(l.K,L.a,L.b);}
    // ankle: tilt the boot onto the slope under it (fully while planted, partly in the swing), never more than ~30 degrees
    {const e=.35,x=L.A.x,z=L.A.z;L.N.set(unitGround(x-e,z)-unitGround(x+e,z),2*e,unitGround(x,z-e)-unitGround(x,z+e)).normalize();"""
)

# 5. Highway rendering: duplicate-segment culling, solid centerlines, intersection pads, kerb/post suppression, stop bars
#    (merged by Claude onto 26.94's road block: highway / dirt road types, editor overpass decks, per-point deck heights)
S.rep(
"""    const POSTS=[];
    const apron=(pts,w,fadeL)=>{const P=[],U=[],F=[],I=[];let acc=0;const tot=pts.reduce((a,p,k)=>a+(k?Math.hypot(p.x-pts[k-1].x,p.z-pts[k-1].z):0),0);
      for(let k=0;k<pts.length;k++){const p=pts[k];if(k)acc+=Math.hypot(p.x-pts[k-1].x,p.z-pts[k-1].z);const nx=-Math.sin(p.ang),nz=Math.cos(p.ang),f=Math.min(1,(tot-acc)/fadeL);
        for(const sd of [-1,1]){const x=p.x+nx*sd*w/2,z=p.z+nz*sd*w/2;P.push(x,(p.y!=null?p.y:Math.max(surfH(x,z),surfH(x+.7,z),surfH(x-.7,z),surfH(x,z+.7),surfH(x,z-.7)))+.08,z);U.push(sd<0?0:1,acc/7);F.push(f*f*(3-2*f));}
        if(k){const a=(k-1)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
        if(k%4===2&&f>.9)for(const sd of [-1,1])POSTS.push([p.x+nx*sd*(w/2+.25),p.z+nz*sd*(w/2+.25),p.y]);}
      ovlMesh(P,I);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aF',new THREE.Float32BufferAttribute(F,1));g.setIndex(I);g.computeVertexNormals();
      // (v25.25) built later on the base infrastructure's own concrete (INF_SURF) and kerb, so the apron and the base pads are one surface
      (window.__apronJobs=window.__apronJobs||[]).push(()=>{const U2=[];for(let q=0;q<P.length;q+=3)U2.push(P[q]/6,P[q+2]/6);g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));
        const m=new THREE.Mesh(g,INF_SURF);m.receiveShadow=true;scene.add(m);
        const KP=[],KC=[],kc=[.42,.43,.42],kt=[.62,.6,.55];const n=P.length/6;
        for(const sd of [0,1])for(let k=0;k<n-1;k++){const a=(k*2+sd)*3,b=((k+1)*2+sd)*3,o=(k*2+(1-sd))*3,ox=P[a]-P[o],oz=P[a+2]-P[o+2],ol=Math.hypot(ox,oz)||1,ux=ox/ol*.28,uz=oz/ol*.28;
          const A=[P[a],P[a+1],P[a+2]],B=[P[b],P[b+1],P[b+2]],A2=[A[0]+ux,A[1],A[2]+uz],B2=[B[0]+ux,B[1],B[2]+uz],h=.13;
          const quad=(p1,p2,p3,p4,c)=>{KP.push(...p1,...p2,...p3,...p1,...p3,...p4);for(let t=0;t<6;t++)KC.push(...c);};
          quad([A[0],A[1]+h,A[2]],[B[0],B[1]+h,B[2]],[B2[0],B2[1]+h,B2[2]],[A2[0],A2[1]+h,A2[2]],kt);quad(A,B,[B[0],B[1]+h,B[2]],[A[0],A[1]+h,A[2]],kc);}
        const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(KP,3));kg.setAttribute('color',new THREE.Float32BufferAttribute(KC,3));kg.computeVertexNormals();
        const km=new THREE.Mesh(kg,INF_KERB);km.castShadow=km.receiveShadow=true;scene.add(km);});};
    // (26.48) THE UNSC HIGHWAY: one kit for every road, gate to gate: cast-concrete carriageway (the base paving), steel kerbs with
    // hazard edging, reflector posts, amber lane dashes; it runs flat on the graded earthworks (ROADCF) and stops only at bridges
    const HWYW=6.2,DASH=[];
    // (26.86) Map Editor road types: the highway is the same kit twice as wide (double amber centre line, white lane lines), the dirt
    // track a packed earth ribbon with wheel ruts; roads on an editor overpass ride its deck
    const LANE=[],DIRT=[],hwyRun=(run,rt)=>{if(run.length<4)return;if(rt==='dirt'){DIRT.push(run);return;}apron(run,rt==='highway'?12.4:HWYW,.01);
      for(let k=2;k<run.length;k+=4){if(rt==='highway'){DASH.push(Object.assign({},run[k],{off:.22}),Object.assign({},run[k],{off:-.22}));LANE.push(Object.assign({},run[k],{off:3.1}),Object.assign({},run[k],{off:-3.1}));}else DASH.push(run[k]);}};
    for(const L of TRANSIT.roads){let run=[];const flush=()=>{hwyRun(run,L.rt);run=[];};
      for(let s0=0;;s0=Math.min(L.len,s0+1.5)){const q=lineAt(L,s0);if(onBridge(q))flush();else run.push(q);if(s0>=L.len)break;}flush();}
    for(const O of (G.edStruct?G.edStruct.overs:[]))if(O.kind!=='rail'){const run=[];for(let i=0;i<O.pts.length;i++){const a=O.pts[Math.max(0,i-1)],b=O.pts[Math.min(O.pts.length-1,i+1)];run.push({x:O.pts[i][0],z:O.pts[i][1],y:O.pts[i][2],ang:Math.atan2(b[1]-a[1],b[0]-a[0])});}hwyRun(run,O.kind);}
    if(DIRT.length){const dTex=canvasTex(64,128,(c,w,h)=>{const r=rng(14);c.fillStyle=DESERT?'#b8986e':ARCTIC?'#a8a49c':'#7a6648';c.fillRect(0,0,w,h);
        for(let i=0;i<900;i++){const v=r();c.fillStyle=`rgba(${v<.5?30:200},${v<.5?24:180},${v<.5?16:140},${.05+r()*.1})`;c.fillRect(r()*w,r()*h,1+r()*2.5,1+r()*2.5);}
        for(const x of [w*.3,w*.7]){c.fillStyle='rgba(20,14,8,.16)';c.fillRect(x-4,0,8,h);}c.fillStyle=ARCTIC?'rgba(230,236,240,.25)':'rgba(96,120,60,.22)';c.fillRect(w*.46,0,w*.08,h);
        const img=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,w-1-x)/(w*.2),a=Math.max(0,Math.min(1,e+(r()-.5)*.4));img.data[(y*w+x)*4+3]=a*255|0;}c.putImageData(img,0,0);},[1,1]);
      dTex.wrapS=dTex.wrapT=RepeatW();for(const run of DIRT)ribbonMesh(run,4.6,dTex,.05,6,1,(x,z)=>surfH(x,z));}
    if(DASH.length){const dg=new THREE.PlaneGeometry(.16,2.2);dg.rotateX(-Math.PI/2);const im=new THREE.InstancedMesh(dg,new THREE.MeshLambertMaterial({color:0xd9ad2b,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10}),DASH.length),m4=new THREE.Matrix4(),q4b=new THREE.Quaternion(),Yb=new THREE.Vector3(0,1,0),one3=new THREE.Vector3(1,1,1),v3b=new THREE.Vector3();
      DASH.forEach((p,i)=>{q4b.setFromAxisAngle(Yb,-p.ang+Math.PI/2);const o=p.off||0;v3b.set(p.x-Math.sin(p.ang)*o,(p.y!=null?p.y+.08:surfH(p.x,p.z))+.1,p.z+Math.cos(p.ang)*o);m4.compose(v3b,q4b,one3);im.setMatrixAt(i,m4);});im.receiveShadow=true;im.userData.tile=1;scene.add(im);}
    if(LANE.length){const dg=new THREE.PlaneGeometry(.16,2.2);dg.rotateX(-Math.PI/2);const im=new THREE.InstancedMesh(dg,new THREE.MeshLambertMaterial({color:0xe8e6de,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10}),LANE.length),m4=new THREE.Matrix4(),q4b=new THREE.Quaternion(),Yb=new THREE.Vector3(0,1,0),one3=new THREE.Vector3(1,1,1),v3b=new THREE.Vector3();
      LANE.forEach((p,i)=>{q4b.setFromAxisAngle(Yb,-p.ang+Math.PI/2);v3b.set(p.x-Math.sin(p.ang)*p.off,(p.y!=null?p.y+.08:surfH(p.x,p.z))+.1,p.z+Math.cos(p.ang)*p.off);m4.compose(v3b,q4b,one3);im.setMatrixAt(i,m4);});im.receiveShadow=true;im.userData.tile=1;scene.add(im);}
    if(POSTS.length){const pg=merge([part(Cy(.05,.75,6),hexC(0x202122),0,.375,0),part(B(.11,.12,.11),hexC(0xe8e6de),0,.62,0),part(B(.115,.05,.115),hexC(0xd9ad2b),0,.5,0)]);
      const im=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({vertexColors:true}),POSTS.length),m4=new THREE.Matrix4();
      POSTS.forEach(([x,z,y],i)=>{m4.makeTranslation(x,(y!=null?y+.08:Math.max(G.heightAt(x,z),0))-.03,z);im.setMatrixAt(i,m4);});im.castShadow=true;im.userData.tile=1;scene.add(im);}}""",
"""    // (vNEW, Antigravity's road overhaul merged onto 26.94's road types) one road kit, gate to gate: a road that runs along an earlier
    // one is not laid twice (its run ends where it joins), crossings and T-junctions get one concrete pad with no kerbs or posts across
    // the lanes, solid amber centre lines (double on a highway) that stop at white stop bars; dirt tracks and editor overpasses as in 26.94
    const POSTS=[],HWYW=6.2,RUNS=[],RGRID=new Map(),RGK=(i,j)=>i*100003+j,RCELL=12,rw=rt=>rt==='highway'?12.4:HWYW;
    const roadY=(x,z)=>Math.max(surfH(x,z),surfH(x+.7,z),surfH(x-.7,z),surfH(x,z+.7),surfH(x,z-.7))+.08;
    const pY=(p,x,z)=>p.y!=null?p.y+.08:roadY(x,z);   // an editor overpass rides its own deck height
    const segDist=(px,pz,s)=>{const dx=s.bx-s.ax,dz=s.bz-s.az;let t=((px-s.ax)*dx+(pz-s.az)*dz)/(dx*dx+dz*dz||1);t=Math.max(0,Math.min(1,t));return Math.hypot(px-(s.ax+dx*t),pz-(s.az+dz*t));};
    const addSegToGrid=s=>{const i0=Math.floor((Math.min(s.ax,s.bx)-s.w)/RCELL),i1=Math.floor((Math.max(s.ax,s.bx)+s.w)/RCELL);
      const j0=Math.floor((Math.min(s.az,s.bz)-s.w)/RCELL),j1=Math.floor((Math.max(s.az,s.bz)+s.w)/RCELL);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const key=RGK(i,j);if(!RGRID.has(key))RGRID.set(key,[]);RGRID.get(key).push(s);}};
    // the nearest stretch of another road within rad (+ half that road's extra width beyond a plain road's); earlierOnly: roads laid before this one
    const nearOther=(x,z,rid,rad,earlierOnly)=>{let best=null,bd=1e9;const ci=Math.floor(x/RCELL),cj=Math.floor(z/RCELL);
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const L=RGRID.get(RGK(ci+di,cj+dj));if(!L)continue;
        for(const s of L){if(s.rid===rid||(earlierOnly&&s.rid>=rid))continue;const d=segDist(x,z,s)-(s.w-HWYW)/2;if(d<rad&&d<bd){bd=d;best=s;}}}
      return best?{d:bd,ang:best.ang,rid:best.rid,w:best.w}:null;};
    const DIRT=[],LANE=[];
    // build non-duplicate road runs: skip the stretch that runs along an earlier road, keeping one overlap sample where it joins
    TRANSIT.roads.forEach((L,rid)=>{const pts=[];for(let s0=0;;s0=Math.min(L.len,s0+1.5)){pts.push(lineAt(L,s0));if(s0>=L.len)break;}
      if(L.rt==='dirt'){let run=[];const fl=()=>{if(run.length>=4)DIRT.push(run);run=[];};for(const q of pts){if(onBridge(q))fl();else run.push(q);}fl();return;}
      const w=rw(L.rt),dup=pts.map(q=>{if(onBridge(q))return true;const h=nearOther(q.x,q.z,rid,w*.55,true);return !!(h&&Math.abs(Math.cos(q.ang-h.ang))>.72);});
      let run=[];const flush=()=>{if(run.length>=2){RUNS.push({run,rid,rt:L.rt,w});for(let k=1;k<run.length;k++)addSegToGrid({ax:run[k-1].x,az:run[k-1].z,bx:run[k].x,bz:run[k].z,ang:run[k-1].ang,rid,w});}run=[];};
      for(let k=0;k<pts.length;k++){if(onBridge(pts[k])){flush();continue;}
        if(dup[k]){if(run.length){run.push(pts[k]);flush();}else if(k+1<pts.length&&!dup[k+1]&&!onBridge(pts[k+1]))run.push(pts[k]);}
        else run.push(pts[k]);}
      flush();});
    // cluster road crossings and T-junctions into intersection centres (c.w: the widest road there)
    const XINGS=[];
    for(const {run,rid,w} of RUNS)for(let k=0;k<run.length;k++){const p=run[k],hit=nearOther(p.x,p.z,rid,w*.6,false);
      if(!hit)continue;
      const isEnd=k===0||k===run.length-1;
      if(!isEnd&&Math.abs(Math.sin(p.ang-hit.ang))<=.22)continue;
      const cw=Math.max(w,hit.w);let cl=null;for(const c of XINGS)if(Math.hypot(c.x-p.x,c.z-p.z)<cw*1.45){cl=c;break;}
      if(cl){cl.sx+=p.x;cl.sz+=p.z;cl.n++;cl.x=cl.sx/cl.n;cl.z=cl.sz/cl.n;cl.w=Math.max(cl.w,cw);}else XINGS.push({x:p.x,z:p.z,sx:p.x,sz:p.z,n:1,w:cw});}
    const inXing=(x,z,k)=>XINGS.some(c=>Math.hypot(c.x-x,c.z-z)<c.w*k);
    const apron=(pts,w,fadeL,rid,elev)=>{const P=[],U=[],F=[],I=[];let acc=0;const tot=pts.reduce((a,p,k)=>a+(k?Math.hypot(p.x-pts[k-1].x,p.z-pts[k-1].z):0),0);
      const clear=(x,z,rad,xk)=>elev||(!nearOther(x,z,rid,rad,false)&&!inXing(x,z,xk));   // an overpass keeps its kerbs and posts over the road below
      for(let k=0;k<pts.length;k++){const p=pts[k];if(k)acc+=Math.hypot(p.x-pts[k-1].x,p.z-pts[k-1].z);const nx=-Math.sin(p.ang),nz=Math.cos(p.ang),f=Math.min(1,(tot-acc)/fadeL);
        for(const sd of [-1,1]){const x=p.x+nx*sd*w/2,z=p.z+nz*sd*w/2;P.push(x,pY(p,x,z),z);U.push(sd<0?0:1,acc/7);F.push(f*f*(3-2*f));}
        if(k){const a=(k-1)*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
        if(k%4===2&&f>.9)for(const sd of [-1,1]){const px=p.x+nx*sd*(w/2+.25),pz=p.z+nz*sd*(w/2+.25);if(clear(px,pz,HWYW*.5+1.1,1.15))POSTS.push([px,pz,p.y]);}}
      ovlMesh(P,I);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aF',new THREE.Float32BufferAttribute(F,1));g.setIndex(I);g.computeVertexNormals();
      // (v25.25) built later on the base infrastructure's own concrete (INF_SURF) and kerb, so the apron and the base pads are one surface
      (window.__apronJobs=window.__apronJobs||[]).push(()=>{const U2=[];for(let q=0;q<P.length;q+=3)U2.push(P[q]/6,P[q+2]/6);g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));
        const m=new THREE.Mesh(g,INF_SURF);m.receiveShadow=true;scene.add(m);
        const KP=[],KC=[],kc=[.42,.43,.42],kt=[.62,.6,.55];const n=P.length/6;
        for(const sd of [0,1])for(let k=0;k<n-1;k++){const a=(k*2+sd)*3,b=((k+1)*2+sd)*3,o=(k*2+(1-sd))*3,ox=P[a]-P[o],oz=P[a+2]-P[o+2],ol=Math.hypot(ox,oz)||1,ux=ox/ol*.28,uz=oz/ol*.28;
          const mx=(P[a]+P[b])*.5,mz=(P[a+2]+P[b+2])*.5;if(!clear(mx,mz,HWYW*.5+.45,.72))continue;
          const A=[P[a],P[a+1],P[a+2]],B=[P[b],P[b+1],P[b+2]],A2=[A[0]+ux,A[1],A[2]+uz],B2=[B[0]+ux,B[1],B[2]+uz],h=.13;
          const quad=(p1,p2,p3,p4,c)=>{KP.push(...p1,...p2,...p3,...p1,...p3,...p4);for(let t=0;t<6;t++)KC.push(...c);};
          quad([A[0],A[1]+h,A[2]],[B[0],B[1]+h,B[2]],[B2[0],B2[1]+h,B2[2]],[A2[0],A2[1]+h,A2[2]],kt);quad(A,B,[B[0],B[1]+h,B[2]],[A[0],A[1]+h,A[2]],kc);}
        if(KP.length){const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(KP,3));kg.setAttribute('color',new THREE.Float32BufferAttribute(KC,3));kg.computeVertexNormals();
          const km=new THREE.Mesh(kg,INF_KERB);km.castShadow=km.receiveShadow=true;scene.add(km);}});};
    // (26.48) THE UNSC HIGHWAY: one kit for every road; solid centre lines (a highway: two, with white lane dashes), stop bars at junctions
    const LINEP=[],LINEI=[],STOPS=[];
    const addLineRun=(seg,off)=>{if(seg.length<2)return;const base=LINEP.length/3,hw=.11;
      for(let k=0;k<seg.length;k++){const p=seg[k],nx=-Math.sin(p.ang),nz=Math.cos(p.ang);
        for(const sd of [-1,1]){const x=p.x+nx*(off+sd*hw),z=p.z+nz*(off+sd*hw);LINEP.push(x,pY(p,x,z)+.028,z);}
        if(k){const a=base+(k-1)*2;LINEI.push(a,a+1,a+2,a+1,a+3,a+2);}}};
    const centre=(seg,rt)=>{if(rt==='highway'){addLineRun(seg,.22);addLineRun(seg,-.22);for(let k=2;k<seg.length;k+=4)LANE.push(Object.assign({},seg[k],{off:3.1}),Object.assign({},seg[k],{off:-3.1}));}else addLineRun(seg,0);};
    for(const {run,rid,rt,w} of RUNS){apron(run,w,.01,rid,false);
      let seg=[],wasIn=false;
      for(let k=0;k<run.length;k++){const p=run[k],hit=nearOther(p.x,p.z,rid,w*.55,false),cross=inXing(p.x,p.z,.72)||(hit&&Math.abs(Math.sin(p.ang-hit.ang))>.22);
        if(cross){if(seg.length>=2){centre(seg,rt);STOPS.push(Object.assign({},seg[seg.length-1],{w}));}seg=[];wasIn=true;}
        else{if(wasIn)STOPS.push(Object.assign({},p,{w}));wasIn=false;seg.push(p);}}
      centre(seg,rt);}
    // editor overpasses ride their decks: the same kit, kept clear of the junction logic (they pass over the roads below)
    for(const O of (G.edStruct?G.edStruct.overs:[]))if(O.kind!=='rail'){const run=[];for(let i=0;i<O.pts.length;i++){const a=O.pts[Math.max(0,i-1)],b=O.pts[Math.min(O.pts.length-1,i+1)];run.push({x:O.pts[i][0],z:O.pts[i][1],y:O.pts[i][2],ang:Math.atan2(b[1]-a[1],b[0]-a[0])});}
      if(run.length<4)continue;if(O.kind==='dirt'){DIRT.push(run);continue;}apron(run,rw(O.kind),.01,-1,true);centre(run,O.kind);}
    if(DIRT.length){const dTex=canvasTex(64,128,(c,w,h)=>{const r=rng(14);c.fillStyle=DESERT?'#b8986e':ARCTIC?'#a8a49c':'#7a6648';c.fillRect(0,0,w,h);
        for(let i=0;i<900;i++){const v=r();c.fillStyle=`rgba(${v<.5?30:200},${v<.5?24:180},${v<.5?16:140},${.05+r()*.1})`;c.fillRect(r()*w,r()*h,1+r()*2.5,1+r()*2.5);}
        for(const x of [w*.3,w*.7]){c.fillStyle='rgba(20,14,8,.16)';c.fillRect(x-4,0,8,h);}c.fillStyle=ARCTIC?'rgba(230,236,240,.25)':'rgba(96,120,60,.22)';c.fillRect(w*.46,0,w*.08,h);
        const img=c.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,w-1-x)/(w*.2),a=Math.max(0,Math.min(1,e+(r()-.5)*.4));img.data[(y*w+x)*4+3]=a*255|0;}c.putImageData(img,0,0);},[1,1]);
      dTex.wrapS=dTex.wrapT=RepeatW();for(const run of DIRT)ribbonMesh(run,4.6,dTex,.05,6,1,(x,z)=>surfH(x,z));}
    if(LINEP.length){const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(LINEP,3));lg.setIndex(LINEI);lg.computeVertexNormals();
      const lm=new THREE.Mesh(lg,new THREE.MeshLambertMaterial({color:0xd9ad2b,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10}));lm.receiveShadow=true;scene.add(lm);}
    if(LANE.length){const dg=new THREE.PlaneGeometry(.16,2.2);dg.rotateX(-Math.PI/2);const im=new THREE.InstancedMesh(dg,new THREE.MeshLambertMaterial({color:0xe8e6de,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10}),LANE.length),m4=new THREE.Matrix4(),q4b=new THREE.Quaternion(),Yb=new THREE.Vector3(0,1,0),one3=new THREE.Vector3(1,1,1),v3b=new THREE.Vector3();
      LANE.forEach((p,i)=>{q4b.setFromAxisAngle(Yb,-p.ang+Math.PI/2);const x=p.x-Math.sin(p.ang)*p.off,z=p.z+Math.cos(p.ang)*p.off;v3b.set(x,pY(p,x,z)+.02,z);m4.compose(v3b,q4b,one3);im.setMatrixAt(i,m4);});im.receiveShadow=true;im.userData.tile=1;scene.add(im);}
    if(STOPS.length){const sg=new THREE.PlaneGeometry(.36,1);sg.rotateX(-Math.PI/2);
      const sm=new THREE.InstancedMesh(sg,new THREE.MeshLambertMaterial({color:0xecebe2,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-10}),STOPS.length),m4s=new THREE.Matrix4(),q4s=new THREE.Quaternion(),Ys=new THREE.Vector3(0,1,0),scS=new THREE.Vector3(),v3s=new THREE.Vector3();
      STOPS.forEach((p,i)=>{q4s.setFromAxisAngle(Ys,-p.ang);scS.set(1,1,p.w*.78);v3s.set(p.x,pY(p,p.x,p.z)+.03,p.z);m4s.compose(v3s,q4s,scS);sm.setMatrixAt(i,m4s);});sm.receiveShadow=true;sm.userData.tile=1;scene.add(sm);}
    if(XINGS.length){const XP=[],XI=[],S=16;
      for(const c of XINGS){const R=c.w*.68,base=XP.length/3,cy=roadY(c.x,c.z)+.024;XP.push(c.x,cy,c.z);
        for(const r of [R*.5,R])for(let k=0;k<S;k++){const a=k/S*Math.PI*2,x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;XP.push(x,roadY(x,z)+.024,z);}
        for(let k=0;k<S;k++){const k2=(k+1)%S,i0=base+1+k,i1=base+1+k2,o0=base+1+S+k,o1=base+1+S+k2;XI.push(base,i1,i0,i0,i1,o1,i0,o1,o0);}}
      ovlMesh(XP,XI);
      (window.__apronJobs=window.__apronJobs||[]).push(()=>{const XU=[];for(let q=0;q<XP.length;q+=3)XU.push(XP[q]/6,XP[q+2]/6);
        const xg=new THREE.BufferGeometry();xg.setAttribute('position',new THREE.Float32BufferAttribute(XP,3));xg.setAttribute('uv',new THREE.Float32BufferAttribute(XU,2));xg.setIndex(XI);xg.computeVertexNormals();
        const xm=new THREE.Mesh(xg,INF_SURF);xm.receiveShadow=true;scene.add(xm);});}
    if(POSTS.length){const pg=merge([part(Cy(.05,.75,6),hexC(0x202122),0,.375,0),part(B(.11,.12,.11),hexC(0xe8e6de),0,.62,0),part(B(.115,.05,.115),hexC(0xd9ad2b),0,.5,0)]);
      const im=new THREE.InstancedMesh(pg,new THREE.MeshLambertMaterial({vertexColors:true}),POSTS.length),m4=new THREE.Matrix4();
      POSTS.forEach(([x,z,y],i)=>{m4.makeTranslation(x,(y!=null?y+.08:Math.max(G.heightAt(x,z),0))-.03,z);im.setMatrixAt(i,m4);});im.castShadow=true;im.userData.tile=1;scene.add(im);}}"""
)

# 6. Vehicle groundAlign(): sample unitGround instead of bare terrain heightAt
S.rep(
"""function groundAlign(u,m,dt,now){const ud=m.userData,r=u.def.rad||1,hl=r*1.25,hw=r*.8,c=Math.cos(u.ang),s=Math.sin(u.ang),H=(x,z)=>Math.max(G.heightAt(x,z),0);
  const hF=H(u.x+c*hl,u.z+s*hl),hB=H(u.x-c*hl,u.z-s*hl),hL=H(u.x+s*hw,u.z-c*hw),hR=H(u.x-s*hw,u.z+c*hw),hC=H(u.x,u.z);
  const pitch=Math.max(-GA.maxTilt,Math.min(GA.maxTilt,Math.atan2(hF-hB,2*hl))),roll=Math.max(-GA.maxTilt,Math.min(GA.maxTilt,-Math.atan2(hR-hL,2*hw)));
  const y=Math.max((hF+hB+hL+hR)/4,hC-.05),k=Math.min(1,dt*(u.def.armor==='hvy'?GA.susp.hvy:GA.susp.veh));""",
"""function groundAlign(u,m,dt,now){const ud=m.userData,r=u.def.rad||1,hl=r*1.25,hw=r*.8,c=Math.cos(u.ang),s=Math.sin(u.ang),H=(x,z)=>Math.max(unitGround(x,z),0);
  const hF=H(u.x+c*hl,u.z+s*hl),hB=H(u.x-c*hl,u.z-s*hl),hL=H(u.x+s*hw,u.z-c*hw),hR=H(u.x-s*hw,u.z+c*hw),hC=H(u.x,u.z);
  const pitch=Math.max(-GA.maxTilt,Math.min(GA.maxTilt,Math.atan2(hF-hB,2*hl))),roll=Math.max(-GA.maxTilt,Math.min(GA.maxTilt,-Math.atan2(hR-hL,2*hw)));
  const y=Math.max((hF+hB+hL+hR)/4,hC),k=Math.min(1,dt*(u.def.armor==='hvy'?GA.susp.hvy:GA.susp.veh));"""
)

for k in list(S.f):
    if '(vNEW' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW', '(v%s' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
