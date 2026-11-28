# 26.63: big maps load in a fraction of the time (Great Isthmus kicked players back to the menu while loading: the page sat
# frozen for so long building the ground that it was given up on). Same picture, same game: every change below gives exactly the
# result it did before, it just stops checking things that are too far away to matter.
#  1. the ground colours: each of the ~560 000 ground points checked every rock, ruin and wreck on the map (500+ on the big map,
#     two or three times per point): now only those in its own 20 m square
#  2. the ground colours: base pads, checked only near the base
#  3. the territory map: each of 2.25 million pixels measured itself against every base (45): now against the few bases that can
#     be nearest in its 16x16 block
#  5. (sim) props and pads in buildMap: the rocks placement skips the check against far bases (same result)
import sys, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
# ---- 1. props by 20 m square
S.rep("  const c2=new THREE.Color(),bioA=BIOMES.length?new Float32Array(n*2):null;\n",
      "  const c2=new THREE.Color(),bioA=BIOMES.length?new Float32Array(n*2):null;\n"
      "  // (vNEW) every prop circle filed under each 20 m square it can reach (r+2.5): a ground point checks only its own square's\n"
      "  const PB=20,PBW=Math.ceil(WORLD_W/PB)+1,PBH=Math.ceil(WORLD_H/PB)+1,PBK=Array.from({length:PBW*PBH},()=>[]);\n"
      "  for(const p of map.props)for(const cc of p.circles){const R=cc.r+2.5;\n"
      "    for(let bj=Math.max(0,Math.floor((cc.z-R-Z0)/PB));bj<=Math.min(PBH-1,Math.floor((cc.z+R-Z0)/PB));bj++)for(let bi=Math.max(0,Math.floor((cc.x-R-X0)/PB));bi<=Math.min(PBW-1,Math.floor((cc.x+R-X0)/PB));bi++)PBK[bj*PBW+bi].push(cc);}\n")
S.rep("    const beach=.85+(snoise(x/7+11,z/7)-.5)*.6;   // ragged edge where sand gives way to grass\n",
      "    const beach=.85+(snoise(x/7+11,z/7)-.5)*.6;   // ragged edge where sand gives way to grass\n"
      "    const PBC=PBK[Math.min(PBH-1,Math.max(0,Math.floor((z-Z0)/PB)))*PBW+Math.min(PBW-1,Math.max(0,Math.floor((x-X0)/PB)))];   // (vNEW) the props near this point\n")
S.rep("    for(const p of map.props)for(const cc of p.circles){const d=Math.hypot(x-cc.x,z-cc.z);if(d<cc.r+2.5)c.lerp(C.dry,.35);}\n",
      "    for(const cc of PBC){const d=Math.hypot(x-cc.x,z-cc.z);if(d<cc.r+2.5)c.lerp(C.dry,.35);}\n")
# ---- 2. pads: only near the base
S.rep("    for(const zz of zdef){const d=Math.hypot(x-zz.x,z-zz.z);\n      if(d<zz.r+2){c.lerp(C.pad,Math.min(.9,(zz.r+2-d)/2.5));}}\n",
      "    for(const zz of zdef){if(Math.abs(x-zz.x)>=zz.r+2||Math.abs(z-zz.z)>=zz.r+2)continue;const d=Math.hypot(x-zz.x,z-zz.z);   // ((vNEW) far bases skipped)\n      if(d<zz.r+2){c.lerp(C.pad,Math.min(.9,(zz.r+2-d)/2.5));}}\n")
S.rep("let wD=cl((patch-.62)*4)*.7;for(const zz of zdef){const d=Math.hypot(x-zz.x,z-zz.z);if(d<zz.r+2)wD=",
      "let wD=cl((patch-.62)*4)*.7;for(const zz of zdef){if(Math.abs(x-zz.x)>=zz.r+2||Math.abs(z-zz.z)>=zz.r+2)continue;const d=Math.hypot(x-zz.x,z-zz.z);if(d<zz.r+2)wD=")
# ---- 3. territory: candidates per 16x16 block
S.rep("  for(let j=0;j<THp;j++)for(let i=0;i<TWp;i++){\n"
      "    const x=X0+(i+.5)*WORLD_W/TWp,z=Z0+(j+.5)*WORLD_H/THp,k=j*TWp+i;\n"
      "    let best=-1,bd=1e9,raw=0;\n"
      "    for(const q of G.zones){const d=Math.hypot(q.x-x,q.z-z),w=d-q.r*1.6;if(w<bd){bd=w;best=q.id;raw=d;}}\n"
      "    tZone[k]=best;tDist[k]=raw;tLand[k]=G.heightAt(x,z)>.15?1:0;\n"
      "  }\n",
      "  // (vNEW) block by block: only the bases that can be the nearest anywhere in a 16x16 block are measured (same answer, a\n"
      "  // fraction of the work on a big map with many bases)\n"
      "  const TB=16;\n"
      "  for(let bj=0;bj<THp;bj+=TB)for(let bi=0;bi<TWp;bi+=TB){const j1=Math.min(THp,bj+TB),i1=Math.min(TWp,bi+TB);\n"
      "    const cx=X0+(bi+i1)/2*WORLD_W/TWp,cz=Z0+(bj+j1)/2*WORLD_H/THp,hh=Math.hypot((i1-bi)/2*WORLD_W/TWp,(j1-bj)/2*WORLD_H/THp)+1;\n"
      "    let mx=1e9;for(const q of G.zones)mx=Math.min(mx,Math.hypot(q.x-cx,q.z-cz)+hh-q.r*1.6);\n"
      "    const cand=G.zones.filter(q=>Math.max(0,Math.hypot(q.x-cx,q.z-cz)-hh)-q.r*1.6<=mx);\n"
      "  for(let j=bj;j<j1;j++)for(let i=bi;i<i1;i++){\n"
      "    const x=X0+(i+.5)*WORLD_W/TWp,z=Z0+(j+.5)*WORLD_H/THp,k=j*TWp+i;\n"
      "    let best=-1,bd=1e9,raw=0;\n"
      "    for(const q of cand){const d=Math.hypot(q.x-x,q.z-z),w=d-q.r*1.6;if(w<bd){bd=w;best=q.id;raw=d;}}\n"
      "    tZone[k]=best;tDist[k]=raw;tLand[k]=G.heightAt(x,z)>.15?1:0;\n"
      "  }}\n")
S.rep("    for(let r=1;r<=3&&tNb[k]<0;r++)for(const [di,dj] of [[r,0],[-r,0],[0,r],[0,-r]]){const ii=i+di,jj=j+dj;\n",
      "    for(let r=1;r<=3&&tNb[k]<0;r++)for(let q=0;q<4;q++){const ii=i+(q===0?r:q===1?-r:0),jj=j+(q===2?r:q===3?-r:0);   // ((vNEW) same four steps, no arrays made per pixel)\n")
# ---- 5. sim: rocks and ruins placement measures only near bases (same result)
S.rep("    if(ZONES_DEF.some(d=>Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+26))continue;\n",
      "    if(ZONES_DEF.some(d=>Math.abs(d[2]-x)<ZTYPES[d[1]].r+26&&Math.abs(d[3]-z)<ZTYPES[d[1]].r+26&&Math.hypot(d[2]-x,d[3]-z)<ZTYPES[d[1]].r+26))continue;   // ((vNEW) box first)\n")
# ---- changelog
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Quick Ground', [
    'Great Isthmus should now start instead of dropping you back at the main menu: building its ground froze the page for up to a minute (longest with many armies), long enough for the browser to give up on it.',
    'Big maps load much faster: painting the ground checked every rock and ruin on the map for each of its half a million points, and the territory map measured every pixel against every base. Both now look only at what is close enough to matter. The battlefield comes out exactly the same; every map loads quicker, Great Isthmus most of all.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
