# 27.22 (Andrew, 2026-11-30): yardclean_patch.py on 27.21's battle.js (no countryside scatter inside walled ports; no piers on one quay)
#   python3 yard2722_build.py <27.21 site> <new site>
import os, sys, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1:3]
copy_site(src, dst)
subprocess.check_call([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yardclean_patch.py'), os.path.join(dst, 'js/battle.js'), os.path.join(dst, 'js/battle.js')])
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Clear Yards', by='Andrew', date='2026-11-30', changes=[
    'Inside a Port\'s walls the yard stays clear: no more fields, farm buildings, rocks, ruins, beach grass, trees, grazing animals or loose gabion walls inside the compound.',
    'The Port basin keeps its piers along one quay only, leaving the other side clear.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
