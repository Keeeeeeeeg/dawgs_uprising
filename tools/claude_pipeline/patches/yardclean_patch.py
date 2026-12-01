# 27.22 (Andrew, 2026-11-30): "inside the ports can you make it so outside assets do not spawn in the perimeter such as the grass,
# farm, farm buildings, rocks, etc. also remove all the piers on the left side" (screenshots: a crop field + farmstead and dune-grass
# tufts in Ashwick Docks' yard, boulders in Linden Docks' corner; the 5 piers along the quay on the walls' b<0 side of the basin).
# One test, inPortYard(x,z,m): inside a walled port's compound (its wall rectangle + m), used by everything scattered over the land:
#  - map props (rock outcrops, ruins, wrecks, bunkers...) inside it are dropped (G.dropProps, the sim too, as for props under roads);
#  - farms, fields and farm buildings (FLAV free()), dune grass, the procedural rocks and the rocks dressing landforms, herds (landOK),
#    beach palms, and every planted tree/cactus/shrub (plant()) keep out of it (the trees' scatter and ground cover already did).
# Piers: only the ones on the quay at b = coveB + coveR (the b>0 side) stay.
#   python3 yardclean_patch.py <in battle.js> <out battle.js>
import sys
src, dst = sys.argv[1:3]
B = open(src, encoding='utf-8').read()
def r(s, a, b, n=1):
    c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120]); return s.replace(a, b)
B = r(B, "if(ROADE&&G.dropProps){const gone=map.props.filter(p=>p.type!=='site'&&p.type!=='story'&&p.circles.some(c=>roadEdgeD(c.x,c.z)<c.r+1));if(gone.length)G.dropProps(gone);}\n",
"""// (27.22, Andrew) inside a walled port's compound (its wall rectangle, + m metres): nothing from the countryside goes in there
let PORTYARDS=null;
function inPortYard(x,z,m){if(!PORTYARDS)PORTYARDS=G.zones.filter(q=>q.wall&&q.wall.port).map(q=>{const W=q.wall,hL=W.halfL||W.half,hR=W.halfR||W.half;
    return {x:q.x,z:q.z,c:Math.cos(q.gate||0),s:Math.sin(q.gate||0),a0:W.back-W.thick,a1:W.front+W.thick,b0:-hL-W.thick,b1:hR+W.thick,R:Math.hypot(Math.max(W.front,-W.back),Math.max(hL,hR))+W.thick};});
  m=m||0;for(const p of PORTYARDS){const dx=x-p.x,dz=z-p.z;if(Math.abs(dx)>p.R+m||Math.abs(dz)>p.R+m)continue;const la=dx*p.c+dz*p.s,lb=dz*p.c-dx*p.s;if(la>p.a0-m&&la<p.a1+m&&lb>p.b0-m&&lb<p.b1+m)return true;}return false;}
if(G.dropProps){const gone=map.props.filter(p=>p.type!=='site'&&p.type!=='story'&&p.circles.some(c=>inPortYard(c.x,c.z,c.r+1)));if(gone.length)G.dropProps(gone);}   // rock outcrops, ruins, wrecks in a port: gone (the sim too)
if(ROADE&&G.dropProps){const gone=map.props.filter(p=>p.type!=='site'&&p.type!=='story'&&p.circles.some(c=>roadEdgeD(c.x,c.z)<c.r+1));if(gone.length)G.dropProps(gone);}
""")
B = r(B, "    if(cityNear(x,z,r+1))return false;", "    if(cityNear(x,z,r+1)||inPortYard(x,z,r+2))return false;   // (27.22) no farms, fields or farm buildings in a port")
B = r(B, "const h=G.heightAt(x,z);if(h<.4||nearTransit(x,z)||railEdgeD(x,z)<1.2||", "const h=G.heightAt(x,z);if(h<.4||inPortYard(x,z,2)||nearTransit(x,z)||railEdgeD(x,z)<1.2||")
B = r(B, "const put=(x,z,sx,sy,sz,lo,sd,dy,y0)=>{if(roadEdgeD(x,z)<Math.max(sx,sz)*.55+.3)return;", "const put=(x,z,sx,sy,sz,lo,sd,dy,y0)=>{if(roadEdgeD(x,z)<Math.max(sx,sz)*.55+.3||inPortYard(x,z,Math.max(sx,sz)))return;")
B = r(B, "let near=false;for(const zz of G.zones)if(Math.hypot(jx-zz.x,jz-zz.z)<zz.r+7){near=true;break;}if(near)continue;",
         "let near=false;for(const zz of G.zones)if(Math.hypot(jx-zz.x,jz-zz.z)<zz.r+7){near=true;break;}if(near||inPortYard(jx,jz,2))continue;")
B = r(B, "  const landOK=(x,z)=>inMap(x,z,12)&&H(x,z)>.9&&slopeOK(x,z)&&(!G.passable||G.passable(x,z))&&farZ(x,z,22);",
         "  const landOK=(x,z)=>inMap(x,z,12)&&H(x,z)>.9&&slopeOK(x,z)&&(!G.passable||G.passable(x,z))&&farZ(x,z,22)&&!inPortYard(x,z,8);")
B = r(B, "const plant=(list,geo,tint,hv,tt)=>{list=list.filter(p=>!cityNear(p[0],p[2],1.4))", "const plant=(list,geo,tint,hv,tt)=>{list=list.filter(p=>!cityNear(p[0],p[2],1.4)&&!inPortYard(p[0],p[2],2))")
B = r(B, "if(G.zones.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+G.BUILD.radius+2))continue;if(nearTransit(x,z))continue;",
         "if(G.zones.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+G.BUILD.radius+2)||inPortYard(x,z,2))continue;if(nearTransit(x,z))continue;")
B = r(B, "  if(FB&&G.fortify)for(const z of G.zones){const want=FB.per[z.type]|0;if(!want)continue;",
         "  if(FB&&G.fortify)for(const z of G.zones){const want=FB.per[z.type]|0;if(!want||(z.wall&&z.wall.port))continue;   // (27.22) a walled port's walls are its defences: no gabions in its yard")
# the piers: none on the b<0 quay
B = r(B, "      putPK('port_quay_pier',-6.0,y-1.15,bL+.3,-HALF,1);putPK('port_quay_pier',-15.5,y-1.15,bL+.3,-HALF,1);\n"
         "      for(let qa=-25.0;qa>=Bk+6;qa-=9.5)putPK('port_quay_pier',qa,y-1.15,bL+.3,-HALF,1);   // (the quays now run to the sea-gate at the shore)\n",
         "      // (27.22, Andrew) no piers on the quay at b = coveB - coveR any more: only the opposite quay's\n")
open(dst, 'w', encoding='utf-8').write(B)
print('ok')
