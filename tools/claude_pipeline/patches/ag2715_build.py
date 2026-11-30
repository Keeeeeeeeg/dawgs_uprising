# 27.15 (Andrew, 2026-11-30): road intersection fixes from GitHub Keeeeeeeeg/dawgs_uprising commit 52f85c6 "roadstuff"
# (web/live/js/battle.js, blob 30ff4fbd, built on 27.14): roadsMeetNear() in flush() drops short internal branches
# (!rStart && !rEnd && run.length < 42) when the two trunk roads already meet within 38 m; a tighter orphan-stub guard in
# emitSeg(); hubs merged iteratively at mw*2.15 with < 2-arm hubs dropped before trimming, free ends snap to a hub within 7.5 m,
# hubs recentred on their arm centroid with arms sorted by CCW polar angle (and a CCW vertex-order guard per arm), and
# strictly monotonic polar angles on the Bezier corner fillets. KEEP THESE INTERSECTION GUARDS in later builds (Andrew).
#   python3 ag2715_build.py <27.14 site> <battle.js from 52f85c6> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, bj, dst = sys.argv[1:4]
copy_site(src, dst)
shutil.copy(bj, os.path.join(dst, 'js/battle.js'))
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Clean Junctions', date='2026-11-30', changes=[
    'Road junctions cleaned up: no more redundant cut-corner slip roads, triangular islands where two roads already meet, or short roads that lead nowhere (on Great Clench: Rimewatch\'s east gate, south of Fort Sleet, north-east of Hollin).',
    'Crossroads no longer twist into bowties or lose their paving: each junction is rebuilt around the roads that actually meet there, in order round it, loose road ends join a junction within 7.5 m, and the curved corners stay smooth. Checked on 2, 4, 6 and 8-player Great Clench.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
