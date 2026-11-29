# 26.99 (Andrew, 2026-11-29): "ensure assets do not spawn on roads, ensure grass does not peer through the road" and "in dev test can
# you also fully connect the road to the bridge and in all other maps make sure bridges connect to roads properly".
#  * ROADE: a 1 m raster of how far every point is from the nearest road's DRAWN edge (since 26.48 the asphalt is 6.2 m wide, a
#    highway 12.4 m, a dirt track 4.6 m, but the placement checks still used the old 2.6 m road width). Terrain props a road ended
#    up running over (rocks, ruins, wrecks, bunkers with their gabions) are taken away, in the sim too, the way the city blocks and
#    town houses under a railway already were (the roads are laid the same on every screen, before the battle starts); the
#    countryside farms and harbour pieces, the suburb houses, trees, scanned rocks and the ground cover keep off the asphalt.
#  * Bridges: a road that crosses a bridge now runs straight down its middle from 12 m before the deck to 12 m past it (it used to
#    cross wherever the path search put it and meet the deck's end at an angle, a few metres off to one side), its asphalt runs right
#    up to the deck (it stopped 2 m short); the low bridge's deck is one continuous tilted surface riding just over the causeway
#    (flat 2 m boxes at their middle height let the ground show through in wedges on the ramps), its end blocks sit under the deck
#    instead of standing proud of it, and troops and vehicles stand on the deck; the high bridges' ramp slabs overlap at their joints.
#   python3 roadclear_patch.py <base site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Open Lanes', date='2026-11-29', changes=[
    'Nothing stands on the roads any more: rocks, ruins, wrecks and bunkers that a road runs over are cleared away, and farms, harbour pieces, suburb houses, trees and rocks keep off the full width of the asphalt (they were checked against the old, narrower roads). Grass and ground cover no longer poke up through the road.',
    'Bridges join their roads properly on every map: a road that crosses a bridge now runs straight down the middle of the deck and meets both ends head-on, with the asphalt running right up to the deck. The Devtest bridge\'s deck is one smooth surface over its causeway, with no gaps where the ground showed through and no lip at the ends.',
])
S.changed.add('js/menus.js')
k = 'js/battle.js'
def r(a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120])
    S.f[k] = s.replace(a, b); S.changed.add(k)

# ---- bridges: a crossing road runs down the middle of the deck and meets both ends straight on
r("  for(const [a,b] of (G.edMap?[]:plan(G.zones,true))){",
  "  // (v%s, Andrew) a road that crosses a bridge runs straight down its middle, from APP m before the deck to APP m past it, so it meets\n"
  "  // each end of the deck head-on (the path search put it anywhere across the causeway, and it met the deck's end at an angle, off to\n"
  "  // one side). A road that starts or ends on the approach keeps its own end.\n"
  "  const BRX=(G.bridges||[]).filter(n=>n.s0!=null).map(n=>{const [ax,az]=n.a,[bx,bz]=n.b,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;\n"
  "    return {ax,az,ux,uz,nx:-uz,nz:ux,e0:n.high?n.r0:Math.max(0,n.s0-6),e1:n.high?n.r1:Math.min(L,n.s1+6),w0:n.s0,w1:n.s1};});\n"
  "  const alignBridges=pts=>{const APP=12;\n"
  "    for(const B of BRX){const Q=pts.map(p=>{const dx=p[0]-B.ax,dz=p[1]-B.az;return [dx*B.ux+dz*B.uz,dx*B.nx+dz*B.nz];});\n"
  "      let c=-1;for(let i=0;i<Q.length;i++)if(Q[i][0]>B.w0&&Q[i][0]<B.w1&&Math.abs(Q[i][1])<12){c=i;break;}if(c<0)continue;   // it crosses this bridge\n"
  "      const inside=i=>Q[i][0]>B.e0-APP-3&&Q[i][0]<B.e1+APP+3&&Math.abs(Q[i][1])<22;\n"
  "      let i0=c,i1=c;while(i0>0&&inside(i0-1))i0--;while(i1<Q.length-1&&inside(i1+1))i1++;\n"
  "      const fwd=Q[i1][0]>=Q[i0][0],tS=fwd?B.e0-APP:B.e1+APP,tE=fwd?B.e1+APP:B.e0-APP,sg=fwd?1:-1,n=Math.max(2,Math.ceil(Math.abs(tE-tS)/3));\n"
  "      let mid=[];for(let q=0;q<=n;q++){const t=tS+(tE-tS)*q/n;mid.push([B.ax+B.ux*t,B.az+B.uz*t,t]);}\n"
  "      const head=pts.slice(0,i0),tail=pts.slice(i1+1);\n"
  "      if(!head.length){head.push(pts[0]);mid=mid.filter(m=>(m[2]-Q[0][0])*sg>1.5);}   // the road starts on the approach: from its own start\n"
  "      if(!tail.length){tail.push(pts[pts.length-1]);const tq=Q[Q.length-1][0];mid=mid.filter(m=>(tq-m[2])*sg>1.5);}\n"
  "      pts=head.concat(mid.map(m=>[m[0],m[1]]),tail);}\n"
  "    return pts;};\n"
  "  for(const [a,b] of (G.edMap?[]:plan(G.zones,true))){" % nv)
r("if(pts){const L0=finish(snapShared(pts),2.6);", "if(pts){const L0=finish(alignBridges(snapShared(pts)),2.6);")
r("    all=snapShared(all);\n    const L=finish(all,2.6);", "    all=alignBridges(snapShared(all));\n    const L=finish(all,2.6);")
# a bridge no road crosses gets one: from the nearest road on each side, straight over the bridge
r("    all=alignBridges(snapShared(all));\n    const L=finish(all,2.6);L.za=a;L.zb=b;TRANSIT.roads.push(L);markShared(L);}\n",
  "    all=alignBridges(snapShared(all));\n    const L=finish(all,2.6);L.za=a;L.zb=b;TRANSIT.roads.push(L);markShared(L);}\n"
  "  // (v%s) a bridge no road crosses gets one, from the nearest road on each side (within 320 m) straight over the bridge: no bridge\n"
  "  // stands on its own with grass at both ends\n"
  "  if(!G.edMap)for(const B of BRX){const APP=12;\n"
  "    if(TRANSIT.roads.some(L=>L.pts.some(p=>{const dx=p[0]-B.ax,dz=p[1]-B.az,t=dx*B.ux+dz*B.uz;return t>B.w0&&t<B.w1&&Math.abs(dx*B.nx+dz*B.nz)<12;})))continue;\n"
  "    const tA=B.e0-APP,tB=B.e1+APP,pA=[B.ax+B.ux*tA,B.az+B.uz*tA],pB=[B.ax+B.ux*tB,B.az+B.uz*tB];\n"
  "    const near=(P,side)=>{let best=null,bd=320;for(const L of TRANSIT.roads)for(let s=0;s<=L.len;s+=3){const q=lineAt(L,s),t=(q.x-B.ax)*B.ux+(q.z-B.az)*B.uz;\n"
  "      if(side<0?t>tA:t<tB)continue;const d=Math.hypot(q.x-P[0],q.z-P[1]);if(d<bd){bd=d;best=[q.x,q.z];}}return best;};\n"
  "    const qA=near(pA,-1),qB=near(pB,1);if(!qA||!qB)continue;\n"
  "    const r1=Math.hypot(qA[0]-pA[0],qA[1]-pA[1])<6?[qA,pA]:route(qA[0],qA[1],pA[0],pA[1],3,true),r2=Math.hypot(qB[0]-pB[0],qB[1]-pB[1])<6?[pB,qB]:route(pB[0],pB[1],qB[0],qB[1],3,true);if(!r1||!r2)continue;\n"
  "    const mid=[],n=Math.ceil((tB-tA)/3);for(let q=1;q<n;q++){const t=tA+(tB-tA)*q/n;mid.push([B.ax+B.ux*t,B.az+B.uz*t]);}\n"
  "    const L=finish(r1.concat(mid,r2),2.6);TRANSIT.roads.push(L);markShared(L);}\n" % nv)
# the road's asphalt runs up to the deck (it stopped 2 m short of the low deck and 1 m short of the high bridges' ramps)
r("return n.high?t>n.r0-1&&t<n.r1+1", "return n.high?t>n.r0+.4&&t<n.r1-.4")
r("t>n.s0-8&&t<n.s1+8", "t>n.s0-5.6&&t<n.s1+5.6")
# high bridges: the ramp slabs (and every beam) a little longer, so tilted slabs overlap at their joints
r("p.push(part(B(l,h,w),col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,-Math.atan2(dz,dx),Math.atan2(dy,hl)));};",
  "p.push(part(B(l+.14,h,w),col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,-Math.atan2(dz,dx),Math.atan2(dy,hl)));};   // (v%s) +.14: tilted pieces overlap at their joints" % nv)
# the low bridge: one continuous deck over the highest ground across its width
s = S.f[k]
a0 = "  if(n.s0==null)continue;if(n.high){highBridge(n);continue;}const s0=Math.max(0,n.s0-6),s1=Math.min(L,n.s1+6);\n"
a1 = "  for(const s of [s0,s1]){const x=ax+ux*s,z=az+uz*s,y=yAt(s);p.push(part(B(1.2,2.2,DW+1.2),Cd,0,y-1.0,0,0,-ang,0).translate(x,0,z));}   // abutments\n"
assert s.count(a0) == 1 and s.count(a1) == 1
i = s.index(a0); j = s.index(a1, i) + len(a1)
old = s[i:j]
assert "const yAt=s=>{const x=ax+ux*s,z=az+uz*s;return Math.max(G.heightAt(x,z),.2)+.06;};" in old and old.count('\n') < 30, old[:200]
new = a0 + (
"  const Cc=hexC(0x9a968c),Cd=hexC(0x6e6a62),As=hexC(0x3c3d3e),Ry=hexC(0xd9ad2b),St=hexC(0x7a7e80),Lm=hexC(0xfff1c4),p=[],DW=7.6,SEG=2;\n"
"  // (v%s, Andrew) one continuous deck: every 2 m piece is tilted from its start height to its end height (they were flat boxes at their\n"
"  // middle height, so on the ramps the causeway's ground showed through between them in wedges), riding just over the highest ground\n"
"  // anywhere across its width; its top goes into the ground overlay, so troops and vehicles stand on the deck\n"
"  const W=(s,q,y)=>[ax+ux*s+nx*q,y,az+uz*s+nz*q],NS=Math.max(1,Math.ceil((s1-s0)/SEG)),st=k=>s0+(s1-s0)*k/NS,Y0=[];\n"
"  for(let k=0;k<=NS;k++){const s=st(k);let y=.2;for(const q of [-DW/2-.3,-DW/4,0,DW/4,DW/2+.3])for(const ds of [-1.2,0,1.2])y=Math.max(y,G.heightAt(ax+ux*(s+ds)+nx*q,az+uz*(s+ds)+nz*q));Y0.push(y+.1);}\n"
"  const Y=Y0.map((y,k)=>Math.max(y,((Y0[k-1]??y)+2*y+(Y0[k+1]??y))/4)),yAt=s=>{const f=Math.max(0,Math.min(NS,(s-s0)/(s1-s0)*NS)),i=Math.min(NS-1,Math.floor(f)),t=f-i;return Y[i]*(1-t)+Y[i+1]*t;};\n"
"  const beam=(a,b,w,h,col)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],hl=Math.hypot(dx,dz),l=Math.hypot(hl,dy);if(l<.05)return;\n"
"    p.push(part(B(l+.06,h,w),col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,-Math.atan2(dz,dx),Math.atan2(dy,hl)));};\n"
"  for(let k=0;k<NS;k++){const sa=st(k),sb=st(k+1),ya=Y[k],yb=Y[k+1];\n"
"    beam(W(sa,0,ya-.15),W(sb,0,yb-.15),DW,.3,As);   // asphalt deck\n"
"    beam(W(sa,0,ya-.85),W(sb,0,yb-.85),DW+.2,1.2,Cc);   // deck girders and fascia\n"
"    beam(W(sa+(sb-sa)*.3,0,ya+(yb-ya)*.3+.01),W(sa+(sb-sa)*.7,0,ya+(yb-ya)*.7+.01),.12,.02,Ry);   // centre line (dashed)\n"
"    for(const sd of [-1,1]){const q=sd*(DW/2-.15);\n"
"      beam(W(sa,q,ya+.17),W(sb,q,yb+.17),.3,.35,Cd);   // kerb wall\n"
"      beam(W(sa,q,ya+.95),W(sb,q,yb+.95),.08,.08,St);beam(W(sa,q,ya+.62),W(sb,q,yb+.62),.08,.08,St);   // rails\n"
"      const o=W(sa,q,ya+.6);p.push(part(B(.1,.75,.1),St,o[0],o[1],o[2]));}   // post\n"
"    const A0=W(sa,-DW/2,ya),A1=W(sa,DW/2,ya),B0=W(sb,-DW/2,yb),B1=W(sb,DW/2,yb);ovlTri(...A0,...A1,...B1);ovlTri(...A0,...B1,...B0);}\n"
"  for(let s=s0+8;s<s1-4;s+=11){const x=ax+ux*s,z=az+uz*s,y=yAt(s);\n"
"    for(const sd of [-1,1])p.push(part(Cy(.55,y+3.1,10),Cd,x+nx*sd*2.4,(y-1.9-5)/2+.0,z+nz*sd*2.4));   // piers into the water\n"
"    p.push(part(B(1.4,.6,DW-.4),Cc,0,y-1.95,0,0,-ang,0).translate(x,0,z));}   // pier cap\n"
"  for(let s=s0+5,k=0;s<s1-3;s+=14,k++){const sd=k%%2?1:-1,x=ax+ux*s+nx*sd*(DW/2-.15),z=az+uz*s+nz*sd*(DW/2-.15),y=yAt(s);   // lamps\n"
"    p.push(part(Cy(.06,3.2,6),St,x,y+1.6,z),part(B(.5,.08,.16),St,x-nx*sd*.2,y+3.2,z-nz*sd*.2),part(B(.3,.06,.14),Lm,x-nx*sd*.35,y+3.15,z-nz*sd*.35));}\n"
"  for(const s of [s0,s1]){const x=ax+ux*s,z=az+uz*s,y=yAt(s);p.push(part(B(1.2,2.2,DW+1.2),Cd,0,y-1.5,0,0,-ang,0).translate(x,0,z));}   // abutments, under the deck (their top stood .1 m proud of it, a lip across the road)\n"
) % nv
S.f[k] = s[:i] + new + s[j:]

# ---- ROADE: distance from the nearest road's drawn edge; props the roads run over come down
r("function lineAt(L,s){",
  "// (v%s, Andrew: \"ensure assets do not spawn on roads, ensure grass does not peer through the road\") each road's DRAWN half-width (asphalt\n"
  "// 6.2 m wide, a highway 12.4 m, a dirt track 4.6 m: the placement checks still used the old 2.6 m road) and ROADE, a 1 m raster of\n"
  "// every point's distance from the nearest road's edge (up to 6 m out) that the scenery, trees, rocks, houses and ground cover check.\n"
  "// Terrain props a road ended up running over (rocks, ruins, wrecks, bunkers) are taken away, in the sim too: the roads are laid the\n"
  "// same on every screen before the battle starts, like the city blocks and town houses a railway runs through.\n"
  "const roadHalf=L=>L.rt==='highway'?6.2:L.rt==='dirt'?2.3:3.1;\n"
  "const ROADE=(()=>{if(MOON||!TRANSIT.roads.length)return null;const H=Math.ceil(WORLD_H+2),E=new Uint8Array(OVW*H).fill(255);\n"
  "  for(const L of TRANSIT.roads){const hw=L.hw=roadHalf(L),R=hw+6;\n"
  "    for(let s=0;;s=Math.min(L.len,s+1)){const p=lineAt(L,s),i0=Math.max(0,Math.floor(p.x-R-X0)),i1=Math.min(OVW-1,Math.ceil(p.x+R-X0)),j0=Math.max(0,Math.floor(p.z-R-Z0)),j1=Math.min(H-1,Math.ceil(p.z+R-Z0));\n"
  "      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X0+i+.5-p.x,Z0+j+.5-p.z)-hw;if(d>6)continue;const v=Math.max(0,Math.round(d*4)+40),q=j*OVW+i;if(v<E[q])E[q]=v;}\n"
  "      if(s>=L.len)break;}}\n"
  "  return E;})();\n"
  "function roadEdgeD(x,z){if(!ROADE)return 99;const i=Math.floor(x-X0),j=Math.floor(z-Z0);if(i<0||j<0||i>=OVW)return 99;const v=ROADE[j*OVW+i];return v==null||v===255?99:(v-40)/4;}   // m from the nearest road's edge (<0: on it)\n"
  "if(ROADE&&G.dropProps){const gone=map.props.filter(p=>p.type!=='site'&&p.type!=='story'&&p.circles.some(c=>roadEdgeD(c.x,c.z)<c.r+1));if(gone.length)G.dropProps(gone);}\n"
  "function lineAt(L,s){" % nv)
# the countryside and harbour flavour: against the drawn road
r("if(sDist(x,z,a[0],a[1],b[0],b[1])<st.w/2+m)return true;", "if(sDist(x,z,a[0],a[1],b[0],b[1])<(st.hw||st.w/2)+m)return true;")
# scanned rocks
r("const put=(x,z,sx,sy,sz,lo,sd,dy,y0)=>{const hy=y0!=null?y0:G.heightAt(x,z),",
  "const put=(x,z,sx,sy,sz,lo,sd,dy,y0)=>{if(roadEdgeD(x,z)<Math.max(sx,sz)*.55+.3)return;const hy=y0!=null?y0:G.heightAt(x,z),")
r("t=at(jx,jz);if(t.h<.12||t.d>.3)continue;", "t=at(jx,jz);if(t.h<.12||t.d>.3||roadEdgeD(jx,jz)<1.2)continue;")
r("tc=at(cx,cz);if(tc.h<.12||tc.d>.3)continue;", "tc=at(cx,cz);if(tc.h<.12||tc.d>.3||roadEdgeD(cx,cz)<.4)continue;")
# trees, suburb houses, ground cover
r("    if(nearTransit(x,z))continue;\n    if(G.trenches", "    if(nearTransit(x,z)||roadEdgeD(x,z)<2.4)continue;   // (v%s) clear of the drawn road\n    if(G.trenches" % nv)
r("if(G.heightAt(hx,hz)<1)continue;if(nearTransit(hx,hz))continue;", "if(G.heightAt(hx,hz)<1)continue;if(nearTransit(hx,hz)||roadEdgeD(hx,hz)<3.4)continue;")
r("if(WALLZ.some(w=>(x-w[0])**2+(z-w[1])**2<w[2]))continue;   /* (v26.95) no ground cover in or by the great wall */",
  "if(WALLZ.some(w=>(x-w[0])**2+(z-w[1])**2<w[2]))continue;   /* (v26.95) no ground cover in or by the great wall */if(roadEdgeD(x,z)<FOLK.size*.6)continue;   /* (v%s) nor through the road */" % nv)
# sim: G.relays holds props by index, so a prop taken away before it shifted the relay off its prop (Rush crashed in relayHeld)
k = 'js/sim.js'
r("    for(const k of [...touched])if(plotSave.has(k))touched.delete(k);repass();};",
  "    for(const k of [...touched])if(plotSave.has(k))touched.delete(k);repass();\n"
  "    if(G.relays){G.relays.length=0;for(let i=0;i<map.props.length;i++){const q=map.props[i];if(q.type==='site'&&SITEK0(q).relay)G.relays.push(i);}}};   // (v%s) the sensor relays are kept by index: count them again" % nv)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
