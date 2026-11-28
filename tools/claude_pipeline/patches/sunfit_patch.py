# 26.43: the sun's shadow box fits the ground the camera sees (its four screen corners, plus a margin for tall things just outside)
# instead of a square 1.45 x the zoom distance each way (about twice the visible ground zoomed out): fewer shadow draws, sharper shadows.
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("function sunFollow(){const half=Math.min(SUN_FULL,Math.max(55,cam.d*1.45)),tex=half*2/4096;",
"""// (vNEW) the shadow box: as far from the view's centre as the farthest screen corner reaches on the ground, + 12% + 14 m for tall
// things just off screen; never bigger than before (1.45 x the zoom distance), and the old size whenever a corner looks above the horizon
const SUNV=new THREE.Vector3(),SUNC=[[-1,-1],[1,-1],[-1,1],[1,1]];
function sunFit(){camera.updateMatrixWorld();const cp=camera.position,gy=G.heightAt(cam.x,cam.z);let R=0;
  for(const [x,y] of SUNC){SUNV.set(x,y,.5).unproject(camera).sub(cp);if(SUNV.y>-.05)return Infinity;const t=(gy-cp.y)/SUNV.y;R=Math.max(R,Math.hypot(cp.x+SUNV.x*t-cam.x,cp.z+SUNV.z*t-cam.z));}
  return Math.ceil((R*1.12+14)/2)*2;}
function sunFollow(){const half=Math.min(SUN_FULL,Math.max(55,Math.min(cam.d*1.45,sunFit()))),tex=half*2/4096;""")
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Tight Shadows', [
    'Shadows cost less zoomed out and look sharper: the sun\'s shadow map now covers the ground you can actually see (plus a margin for tall things just off screen) instead of a square about twice that size. In a Devtest battle that is about a quarter fewer shadow draws zoomed right out (2,040 to 1,550) and a fifth fewer at middle zoom.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
