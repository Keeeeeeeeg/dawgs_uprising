# 27.25 (Andrew, 2026-12-01): the Shipyard widened (concrete walkways inside along the slip), the walled Port's front gate moved
# 42 m along the front wall (his screenshot), the new gunboat always in the slip (sygate_patch.py).
#   python3 sygate2725_build.py <27.24 site> <new site>
import os, sys, subprocess, re, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
copy_site(src, dst)
subprocess.check_call([sys.executable, os.path.join(HERE, 'sygate_patch.py'), dst])
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Shipyard Walkways', by='Andrew', date='2026-12-01', changes=[
    'The Shipyard is wider: its side walls stand further out, so there is a concrete walkway inside along both sides of the slip; the roof, the cradle arms and the crane reach out to the new walls.',
    'Walled Ports: the front gate is further along the front wall, toward the corner on the harbour side, and the road from the countryside now runs to it.',
    'The new gunboat sits in every Shipyard\'s slip (an unclaimed port\'s too) instead of the old placeholder hull.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
