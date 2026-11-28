# 26.42: SMALL-DETAIL CULL (#4). Static scenery pieces only a few pixels across at the current zoom skip the draw (layer 2), and
# ones under ~9 px skip the shadow pass (layer 1: the main camera sees it, the sun's shadow camera does not). Units, instanced
# batches and transparent effects are never touched; 'visible' stays the game's own; nothing that is picked by a ray is affected.
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("function frame(now){\n  if(!alive)return;", """// (vNEW) SMALL-DETAIL CULL: the static pieces (r <= 3 m, opaque, not part of a unit) are rescanned every 3 s; each zoom step
// sorts them by their size on screen at the focus distance: under 2.5 px they are not drawn, under 9 px they cast no shadow.
const DC={t:0,key:-1,list:[],mod:new Set()};camera.layers.enable(1);
function dcScan(){const roots=new Set(meshes.values()),keep=new Set();DC.list=[];
  scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry||roots.has(o))return;const mt=o.material;if(!mt||Array.isArray(mt)?false:mt.transparent)return;
    for(let n=o.parent;n&&n!==scene;n=n.parent)if(roots.has(n))return;
    const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingSphere)return;const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
    if(r>0&&r<=3){DC.list.push({o,r});keep.add(o);}});
  for(const o of DC.mod)if(!keep.has(o)){o.layers.mask=1;DC.mod.delete(o);}   // no longer a small static piece: back to normal
  DC.key=-1;}
function dcTick(dt){if((DC.t-=dt)<=0){DC.t=3;dcScan();}
  const px=VH/(2*Math.tan(19*Math.PI/180)*Math.max(4,cam.d)),key=Math.round(Math.log(px)*24);if(key===DC.key)return;DC.key=key;
  for(const q of DC.list){const d=2*q.r*px,m=d<2.5?4:d<9?2:1;if(q.o.layers.mask!==m){q.o.layers.mask=m;if(m===1)DC.mod.delete(q.o);else DC.mod.add(q.o);}}}
window.__dc=()=>({pieces:DC.list.length,hidden:DC.list.filter(q=>q.o.layers.mask===4).length,noShadow:DC.list.filter(q=>q.o.layers.mask===2).length});
function frame(now){
  if(!alive)return;""")
S.rep("  frameNo++;sunFollow();waterFrame(dt);TREE_WIND.value+=dt;", "  frameNo++;sunFollow();waterFrame(dt);TREE_WIND.value+=dt;dcTick(dt);   /* (vNEW) small-detail cull */")
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Small Things', [
    'Zoomed out, the battlefield draws less it cannot show: small pieces of scenery (crates, barrels, fittings, lamp posts and the like) that are only a couple of pixels across at the current zoom are skipped, and ones under about 9 pixels no longer cast shadows. They come back as you zoom in. Units, trees and effects are not affected.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
