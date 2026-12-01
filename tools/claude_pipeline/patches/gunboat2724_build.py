# 27.24 (Andrew, 2026-11-30): the new Gunboat (Blender kit: blender/veh2/boat2.py, baked + weathered in <bake out>) packed into
# tex/veh/boat_v_c.jpg, _v_n.jpg, _v_m.png and tex/veh/vtex2.js (VTEX.boat), + gunboat_patch.py (the sponson turrets, naval
# kit units, the Shipyard's slip and the sail-out, the menu's gunboats).
#   python3 gunboat2724_build.py <27.23 site> <bake out dir> <new site>
import os, sys, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, bake, dst = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__))
PACK = os.environ.get('PACK', os.path.join(HERE, '..', '..', '..', 'blender', 'veh2', 'pack', 'pack.py'))
copy_site(src, dst)
def own_dir(rel):   # a real folder in the new site (tex is linked to the shared copy), its files still linked
    cur = dst
    for name in rel.split('/'):
        nxt = os.path.join(cur, name)
        if os.path.islink(nxt):
            real = os.path.realpath(nxt); os.unlink(nxt); os.mkdir(nxt)
            for c in os.listdir(real): os.symlink(os.path.join(real, c), os.path.join(nxt, c))
        cur = nxt
own_dir('tex/veh')
v2 = os.path.join(dst, 'tex/veh/vtex2.js'); real = os.path.realpath(v2); os.unlink(v2); shutil.copy(real, v2)   # pack.py rewrites it: our own copy
subprocess.check_call([sys.executable, PACK, bake, dst, 'boat'])
for n in ('boat_vL_c.jpg', 'boat_vL_n.jpg', 'boat_vL_m.png'): os.unlink(os.path.join(dst, 'tex/veh', n))   # one texture set near and far (rig.oneTex)
subprocess.check_call([sys.executable, os.path.join(HERE, 'gunboat_patch.py'), dst])
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'New Gunboat', by='Andrew', date='2026-11-30', changes=[
    'New Gunboat, modelled in Blender with detailed textures: twin catamaran bows, an armoured hull with a sponson on each side, three twin-gun turrets (the centre one and one on each sponson; the sponson guns swing round to follow the target as far as their side allows), an octagonal command bridge with orange-lit windows and a radar and antenna mast, cargo hatches either side of a deck channel, and four fusion thrusters glowing at the stern. Worn olive and grey paint with rust, hazard stripes and orange marker lights.',
    'Shipyards: the gunboat being built sits in the Shipyard\'s slip, and when it is finished it sails out of the slip into the harbour basin (every boat built there sails out). The next hull rises into the slip once the last one is clear.',
    'The main menu\'s carrier battle has the new gunboats.',
])
import hashlib, re
vb = open(v2, 'rb').read()   # the loader's entry for vtex2.js: its fingerprint and size (the stamp only does the script tags)
S.f['index.html'], nrep = re.subn(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', '["tex/veh/vtex2.js?v=%s", %d]' % (hashlib.sha256(vb).hexdigest()[:8], len(vb)), S.f['index.html']); assert nrep == 1
S.changed.add('index.html')
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
