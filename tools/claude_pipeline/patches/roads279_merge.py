# 27.9 (Andrew, 2026-11-29): "I've pushed the roads changes to github can you pull them and merge all changes together".
# Antigravity's road and railway rework (GitHub commit 4859b67 "roads": web/live/js/battle.js + index.html on top of 27.6, and three
# Blender-baked textures tex/road_asph_c.jpg, road_asph_n.jpg, road_pad_c.jpg) merged onto Chris's 27.7 Rough Seas / 27.8 Closed
# Cliffs with git merge-file (base = 27.6 battle.js, ours = live 27.8, theirs = the roads commit): no conflicts. menus.js gets the
# changelog entry (the roads commit had none); index.html is the live page, restamped.
#   python3 roads279_merge.py <live 27.8 site> <merged battle.js> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, merged, dst = sys.argv[1], sys.argv[2], sys.argv[3]
copy_site(src, dst)
shutil.copy(merged, os.path.join(dst, 'js', 'battle.js'))
S = Site(dst); S.changed.add('js/battle.js')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Road Works', date='2026-11-29', changes=[
    'Roads rebuilt: a weathered military asphalt surface baked in Blender (grit, tar seams, tyre wear and grimy kerbs), bends smoothed so wide roads no longer fold into dark triangles on tight turns, and every junction laid as one clean concrete pad whose corners curve round, with kerbs that sweep from one road into the next.',
    'Railways rebuilt: crushed-stone ballast on a packed-earth bed, oiled timber sleepers with bolted tie plates and steel rails, and the track bed and its embankments kept off the asphalt wherever they meet a road.',
    'Level crossings: where a railway crosses a road, an armoured concrete-and-steel deck carries the track across, with barriers and stop lines on the road and signal posts with twin flashing red lamps and a crossbuck.',
])
S.changed.add('js/menus.js')
S.save(); S.stamp(); S.save()
print('ok', nv)
