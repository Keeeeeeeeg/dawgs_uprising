# 27.18 (Andrew, 2026-11-30): GitHub Keeeeeeeeg/dawgs_uprising commit 34e6d3e "new stuff": web/live/js/battle.js (blob 8c3e8ebe,
# stamp 100a878e: 27.17 with Antigravity's road and railway polish merged in), index.html (blob d07b07a4), farmstead-data.js unchanged
# (LFS 0ae43e57, already live). Road polish: one world-space asphalt shader for roads and hubs (roadSurfMat, road_pad_c.jpg +
# road_asph_n.jpg, (x/6,z/6) UVs, terrain normals roadNorm), vertex-colour lane darkening fading to 1.0 over 3.8 m into hubs instead of
# tyre-stripe textures, one welded white edge-line ribbon (edgeLineMat, leftE/rightE); rkerbRefresh() with smooth normals and
# front-facing winding (addTri); level crossings lifted to the road/hub top (xingRoadTop + unitGround), polygonOffset order Road -5.5 <
# Ramps -6.2 < Road stripes -7.0 < Deck -8.5 < Hazard stripes & stop bars -9.5 < Steel rails -10.5, skewExtra and a 4-corner >= 1.32 m
# track check for crossing stop bars, shared weathered stop-line texture (stopLineTex). KEEP THESE in later builds (Andrew).
# Added here: window.__stopLineTex (set by every battle's road build) is let go in LETGO() with the other battle hooks.
#   python3 ag2718_build.py <27.17 site> <battle.js from 34e6d3e> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, bj, dst = sys.argv[1:4]
copy_site(src, dst)
shutil.copy(bj, os.path.join(dst, 'js/battle.js'))
S = Site(dst)
a = "'__abMesh','__roadShldMat','__asphPadMat'])"
assert S.f['js/battle.js'].count(a) == 1
S.f['js/battle.js'] = S.f['js/battle.js'].replace(a, "'__abMesh','__roadShldMat','__asphPadMat','__stopLineTex'])"); S.changed.add('js/battle.js')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Smooth Asphalt', date='2026-11-30', changes=[
    'Roads blend seamlessly into junctions: roads and junctions share one asphalt surface, the darker wheel tracks fade out smoothly into each junction, and the white edge lines run as one continuous line round every corner.',
    'Gravel shoulders: no more vertical seams or black triangles on tight junction corners.',
    'Railway level crossings never sink under sloping roads or vanish when you zoom out, road lines no longer show through the crossing deck, and the crossing stop bars keep clear of the rails, even where the road crosses at an angle. Stop bars now have a weathered road-paint look.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
