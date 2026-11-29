# (Andrew) Units drove and walked through the bases' deploy hatches (a raised octagonal deck, about .35 high) and crouching
# infantry sank into roads at their edges (the road surface is rasterised into 1 m cells and a unit read only its own cell). Units
# now stand on what is under them: unitGround() takes the highest road / overlay surface of the four cells round the point, and on
# a base's deploy hatch the deck (easing down over its rim). Render only: the simulation is untouched.
#   python3 ground_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Solid Ground', date='2026-11-28', changes=[
    'Units no longer sink through a base\'s deploy hatch or a Fortress\'s landing-pad blast hatch: vehicles drive and troops walk up over them. Units coming up out of a hatch still ride the lift.',
    'Troops (crouching ones most of all) no longer sink into the edges of roads: they stand on the road surface wherever any part of them is over it.',
])
S.changed.add('js/menus.js')
S.rep("window.ovlMesh=ovlMesh;window.groundY=groundY;",
"""// (v26.88+1, Andrew) where a unit stands: the highest road / overlay surface of the four cells round the point (groundY reads one 1 m
// cell, so at a road's edge a soldier read the bare ground while the road covered his legs), and the deck of a base's deploy hatch
function unitGround(x,z){const h0=G.heightAt(x,z),fx=x-X0-.5,fz=z-Z0-.5,i0=Math.floor(fx),j0=Math.floor(fz);let h=h0;
  for(let dj=0;dj<2;dj++)for(let di=0;di<2;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=OVW)continue;const o=OVL[j*OVW+i];if(o>h0&&o<h0+.6&&o>h)h=o;}
  if(PADB.size)h=padTop(x,z,h);
  let HS=null;try{HS=HATCHES;}catch(e){}   // (declared further down: not there yet while the battle is first built)
  if(HS)for(const id in HS){const H=HS[id],p=H.g.position,dx=x-p.x,dz=z-p.z;if(dx>3.1||dx<-3.1||dz>3.1||dz<-3.1)continue;
    const r=Math.hypot(dx,dz);if(r<3.05){const top=H.gy+(r<2.2?.34:.34-(r-2.2)/.85*.1);if(top>h)h=top;}}
  let FD=null;try{FD=FORT_DOORS;}catch(e){}   // a Fortress's landing-pad blast hatch (4.6 m square, its leaves .14 above the courtyard)
  if(FD)for(const id in FD){const D=FD[id],zn=G.zones[id];if(!zn)continue;const w=D.padW||(D.padW=G.fortW(zn,G.FORT_LAYOUT.pad.x,G.FORT_LAYOUT.pad.z)),dx=x-w.x,dz=z-w.z;if(dx>3.4||dx<-3.4||dz>3.4||dz<-3.4)continue;
    const r=Math.hypot(dx,dz);if(r<3.3){const top=zn.y+(r<2.4?.17:.17-(r-2.4)/.9*.11);if(top>h)h=top;}}
  return h;}
window.ovlMesh=ovlMesh;window.groundY=groundY;window.unitGround=unitGround;""")
S.rep("m.position.set(u.x,(u.emerge||u.man||u.mountY!=null?G.unitY(u):groundY(u.x,u.z))+(DEF_LIFT[u.type]||0),u.z);",
      "m.position.set(u.x,(u.emerge||u.man||u.mountY!=null?G.unitY(u):unitGround(u.x,u.z))+(DEF_LIFT[u.type]||0),u.z);")
S.rep("let gy=wall||u.emerge||u.mountY!=null?null:groundY(M.x,M.z);",
      "let gy=wall||u.emerge||u.mountY!=null?null:(window.unitGround||groundY)(M.x,M.z);")
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
