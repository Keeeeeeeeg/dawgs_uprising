# 27.16 (Andrew, 2026-11-30): GitHub Keeeeeeeeg/dawgs_uprising commit 9262f37 "more" on top of 27.15: web/live/js/battle.js
# (blob eb81823f, stamp 2a055d3e), web/live/index.html (adds data/farmstead-data.js) and data/farmstead-data.js (LFS
# sha256 0ae43e57, 243152 bytes): the Blender farmhouse and lattice windmill (FARMSTEAD data replacing RUSTIC_GEO, MILL_GEO,
# FAN_GEO, hub), more road fixes (cleanRoad() after the wall push, adaptive local smoothing in smoothRun(), tangents for 2-3 point
# hub connectors, U-turn detour loops between adjacent hubs dropped in emitSeg(), a convex per-lane quadratic Bezier loft for bent
# 2-arm hubs) and solid railway ballast (bedTex without the alpha fade, opaque bed with depthWrite, embankment top ey=h+.05,
# toe gy=surfH-.08). KEEP these and the 27.15 intersection guards in later builds (Andrew).
#   python3 ag2716_build.py <27.15 site> <folder with index.html, js/battle.js, data/farmstead-data.js from 9262f37> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, gh, dst = sys.argv[1:4]
copy_site(src, dst)
for f in ['index.html', 'js/battle.js', 'data/farmstead-data.js']: shutil.copy(os.path.join(gh, f), os.path.join(dst, f))
assert open(os.path.join(gh, 'js/menus.js')).read() == open(os.path.join(src, 'js/menus.js')).read()   # the commit's menus.js is 27.15's
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Homestead', date='2026-11-30', changes=[
    'Farmsteads rebuilt in Blender: a tall weathered farmhouse with a steep gable, stacked four-pane windows, a sagging rust-red shingle roof, clapboard siding, a covered porch with a corrugated awning and a teal screen door, a crooked stovepipe chimney, a barrel, a wagon wheel and a cellar door, set firmly into slopes; and a four-legged steel lattice windmill with five spinning slate-blue blades.',
    'Roads: hairpin U-turn loops between neighbouring junctions are gone, sharp V-shaped kinks are smoothed out (short links into junctions too), and a junction where just two roads meet at an angle now curves smoothly lane by lane (Brackwater\'s south gate).',
    'Railways: the gravel ballast is solid and meets the gravel beside it edge to edge (no see-through fade), the embankment top sits flush with the ballast and its foot is planted in the ground.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
