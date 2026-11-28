# 26.83: the wheels roll. The Blender-built wheels (pure tyre-and-rim parts, one per wheel in the bake) on the Light, Medium and Heavy
# AA and the Construction Rover now turn about their axles with the distance their side of the hull covers; the rover's wheels also
# get the springs the AA vehicles' have (they were fixed to the hull). (Written by another chat as 26.82; that number went to "Way Out".)
#   python3 wheels_patch.py <base site> <new site>
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'On a Roll', date='2026-11-28', changes=[
    'The wheels on the Light, Medium and Heavy Anti-Air Vehicles and the Construction Rover now turn as they drive: forward and in reverse, faster on the outside of a bend, and the two sides against each other when one turns on the spot.',
    'The Construction Rover\'s wheels ride their own springs over rough ground now, like the AA vehicles\' (they were fixed to the hull).',
])
S.changed.add('js/menus.js')

# shared: build the wheels (spring group at the wheel's centre, spin group inside it) and run them each frame
S.rep("function vkMesh(u,key){",
"""// (v26.83) WHEELS THAT ROLL (Andrew): each wheel hangs in its spring group at its centre (rig.wheels) and turns in a spin group inside it,
// about its axle (the model's z), through the distance its side of the hull covered (forward travel plus the turn times its offset)
// over its radius. Only the Blender-built wheels, which are pure tyre-and-rim parts: the AA vehicles and the Construction Rover.
const VK_ROLL={flak:1,qaa:1,sam:1,rover:1};
function vkWheels(t,m,add){return (VKX[t].rig.wheels||[]).map(([n,c],i)=>{const g=new THREE.Group();g.position.set(c[0],c[1],c[2]);m.add(g);const s=new THREE.Group();g.add(s);const o=add(n,s);
  const gm=o.geometry;if(!gm.boundingBox)gm.computeBoundingBox();const B=gm.boundingBox,cx=(B.min.x+B.max.x)/2,cy=(B.min.y+B.max.y)/2;   // it turns about the tyre's own centre
  s.position.set(cx-c[0],cy-c[1],0);o.position.set(-cx,-cy,-c[2]);g.userData={c,o,s:0,v:0,ph:i*1.7,sp:s,r:Math.max(.05,(B.max.y-B.min.y)/2),roll:!!VK_ROLL[t]};return g;});}
function vkWheelsFrame(u,m,W,dt,far){const ud=m.userData,K=m.scale.x||UNIT_SCALE,P=ud.whP||(ud.whP={x:m.position.x,z:m.position.z,a:m.rotation.y});
  let da=m.rotation.y-P.a;da=Math.atan2(Math.sin(da),Math.cos(da));let fw=((m.position.x-P.x)*Math.cos(m.rotation.y)-(m.position.z-P.z)*Math.sin(m.rotation.y))/K;
  P.x=m.position.x;P.z=m.position.z;P.a=m.rotation.y;if(Math.abs(fw)>4||Math.abs(da)>1)fw=da=0;   // a jump (just made, put down somewhere else) doesn't spin them
  if(far)return;const c=Math.cos(u.ang),sn=Math.sin(u.ang),v=Math.hypot(u.vx||0,u.vz||0),Hh=(x,z)=>Math.max(G.heightAt(x,z),0),h0=Hh(u.x,u.z),tt=performance.now()*.001;
  // (v25.63) live suspension: each station rides its own spring toward the ground under it (minus the hull's own pitch), plus a
  // speed-scaled washboard; clamped to the arm's travel
  for(const g of W){const q=g.userData,cc=q.c,wx=u.x+(cc[0]*c-cc[2]*sn)*K,wz=u.z+(cc[0]*sn+cc[2]*c)*K;
    let tg=(Hh(wx,wz)-h0)/K-Math.sin(ud.gp||0)*cc[0]+Math.sin(tt*(6+v*1.2)+q.ph+cc[0]*2.3)*.022*Math.min(1,v/3);tg=Math.max(-.06,Math.min(.1,tg));
    q.v+=((tg-q.s)*180-q.v*16)*dt;q.s+=q.v*dt;q.s=Math.max(-.07,Math.min(.11,q.s));g.position.y=cc[1]+q.s;
    if(q.roll)q.sp.rotation.z=(q.sp.rotation.z-(fw+cc[2]*da)/q.r)%6.2832;}}   // rolling forward along +x turns a wheel the -z way
function vkMesh(u,key){""")

# vkMesh: its wheels through vkWheels
S.rep("  ud.wheels=(R.wheels||[]).map(([n,c],i)=>{const g=new THREE.Group();g.position.set(c[0],c[1],c[2]);m.add(g);const o=add(n,g);o.position.set(-c[0],-c[1],-c[2]);g.userData={c,o,s:0,v:0,ph:i*1.7};return g;});",
      "  ud.wheels=vkWheels(t,m,add);   // (v26.83) and they roll")

# vkFrame: the spring loop moves into vkWheelsFrame (same maths), which also turns them
S.rep("""  if(ud.wheels.length&&!far){const c=Math.cos(u.ang),sn=Math.sin(u.ang),K=UNIT_SCALE,v=Math.hypot(u.vx||0,u.vz||0),Hh=(x,z)=>Math.max(G.heightAt(x,z),0),h0=Hh(u.x,u.z),tt=performance.now()*.001;
    // (v25.63) live suspension: each station rides its own spring toward the ground under it (minus the hull's own pitch), plus a
    // speed-scaled washboard; clamped to the arm's travel
    for(const g of ud.wheels){const q=g.userData,cc=q.c,wx=u.x+(cc[0]*c-cc[2]*sn)*K,wz=u.z+(cc[0]*sn+cc[2]*c)*K;
      let tg=(Hh(wx,wz)-h0)/K-Math.sin(ud.gp||0)*cc[0]+Math.sin(tt*(6+v*1.2)+q.ph+cc[0]*2.3)*.022*Math.min(1,v/3);tg=Math.max(-.06,Math.min(.1,tg));
      q.v+=((tg-q.s)*180-q.v*16)*dt;q.s+=q.v*dt;q.s=Math.max(-.07,Math.min(.11,q.s));g.position.y=cc[1]+q.s;}}""",
"""  if(ud.wheels.length)vkWheelsFrame(u,m,ud.wheels,dt,far);   // (v26.83) springs, and the wheels roll""")

# the rover: its wheels were fixed to the hull; now on springs, rolling
S.rep("m=new THREE.Group();add('hull',m);for(const [n] of R.wheels||[])add(n,m);   // (v26.79) its wheels, their own parts in the bake",
      "m=new THREE.Group();add('hull',m);m.userData.rwh=vkWheels('rover',m,add);   // (v26.79) its wheels, their own parts in the bake; (v26.83) on springs, and they roll")
S.rep("      if(m.userData.olegs&&m.userData.olegs.length)legsFrame(u,m.userData,dt);   // (v25.95) outriggers (userData.legs is the tripods')",
      "      if(m.userData.olegs&&m.userData.olegs.length)legsFrame(u,m.userData,dt);   // (v25.95) outriggers (userData.legs is the tripods')\n"
      "      if(m.userData.rwh&&m.userData.rwh.length)vkWheelsFrame(u,m,m.userData.rwh,dt,camera.position.distanceToSquared(m.position)>VK_LOD_D*VK_LOD_D);   // (v26.83) the rover's wheels: springs, rolling")
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
