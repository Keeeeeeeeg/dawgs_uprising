# 27.14 (Andrew, 2026-11-30): Antigravity's road, railway-crossing, SUV, airbase and Relay Spire work from the clone's web/live,
# published on top of 27.13 "Clean Slate". The clone's index.html, js/battle.js, js/models.js, js/sim.js, data/spire-data.js,
# data/airbase-data.js and tex/road_shld_*, tex/rwy_asph_* are taken as they are; menus.js gets the version and the changelog.
#   python3 ag2714_build.py <27.13 site> <clone web/live copy> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, clone, dst = sys.argv[1:4]
copy_site(src, dst)
for f in ['index.html', 'js/battle.js', 'js/models.js', 'js/sim.js', 'data/spire-data.js', 'data/airbase-data.js']:
    shutil.copy(os.path.join(clone, f), os.path.join(dst, f))
tex = os.path.realpath(os.path.join(dst, 'tex'))   # shared asset folder (symlink)
for f in ['road_shld_c.png', 'road_shld_n.jpg', 'rwy_asph_c.jpg', 'rwy_asph_n.jpg']:
    shutil.copy(os.path.join(clone, 'tex', f), os.path.join(tex, f))
S = Site(dst)
assert open(os.path.join(dst, 'js/menus.js')).read() == open(os.path.join(src, 'js/menus.js')).read()
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Crossroads', date='2026-11-30', changes=[
    'Roads and intersections overhaul: Blender-baked weathered asphalt and curb-free feathered gravel shoulders, a 5-vertex cross-section (no ground poking through on hills), 3D vertex-welded intersections with curved outer white edge lines and stop bars on the right lane only, smoothed bends (no jack-knifes or city-wall overlaps), and self-loop and orphan stub cleanup.',
    'Railroad crossings: grounded, with weathered-asphalt sloped approach ramps, solid double-sided ramp walls, right-lane stop bars, flush ballast joins, and height registration so trucks, cars and units drive smoothly up and over crossings instead of clipping through.',
    'Remodeled the civilian crossover SUVs in Blender (body and trim locked at 1:1 scale, no floating parts, flush tinted glass, roof rack, fender flares, alloy wheels).',
    'Enlarged Airbases: a 54 x 7 m runway with a Blender-baked slab and tire-skid texture, plus new Blender-modeled armored hangars and an air traffic control tower.',
    'Added the Monumental Relay Spire landmark (modeled in Blender) outside Crossway on Great Clench, with a glowing cyan energy beam.',
])
S.changed.add('js/menus.js')
# the airbase code's window.__abMesh (a function made inside the battle) held the last battle after it ended (tests/retainers.js);
# the road materials it publishes go too. __abCache and __rwyMat are kept: caches shared by every battle, with no closures in them.
a = "'__fol','__kerbTex'])"
assert S.f['js/battle.js'].count(a) == 1
S.f['js/battle.js'] = S.f['js/battle.js'].replace(a, "'__fol','__kerbTex','__abMesh','__roadShldMat','__asphPadMat'])"); S.changed.add('js/battle.js')
# 508 published files + 6 new is over the 511 a version may hold: the four new textures go to the artifact's upload store
# (uploaded 2026-11-30) and DAWGS_ASSETS maps their paths there, as js/assets.js asks for new assets
BLOB = {'tex/road_shld_c.png': '1b019bd2a6ef3ee71eb30624b456530b', 'tex/road_shld_n.jpg': '4894e61cc3241f004cb18a392527f331',
        'tex/rwy_asph_c.jpg': 'c8b18894c85c9498f52144bc2c7ea6b5', 'tex/rwy_asph_n.jpg': '7ec8a3001b0aead4e6467aef5d21a30e'}
a = 'window.DAWGS_ASSETS={'
S.f['js/assets.js'] = open(os.path.join(dst, 'js/assets.js')).read() if 'js/assets.js' not in S.f else S.f['js/assets.js']
assert S.f['js/assets.js'].count(a) == 1
S.f['js/assets.js'] = S.f['js/assets.js'].replace(a, a + ''.join('"%s":"/_blob/%s",' % kv for kv in BLOB.items())); S.changed.add('js/assets.js')
blob = os.path.realpath(os.path.join(dst, '_blob'))
for k, v in BLOB.items(): shutil.copy(os.path.join(clone, k), os.path.join(blob, v))
S.save(); S.stamp(); S.save()
print('ok', nv)
