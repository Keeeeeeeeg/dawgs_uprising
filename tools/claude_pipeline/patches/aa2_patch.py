# The Medium and Light Anti-Air Vehicles rebuilt in Blender from Andrew's concepts (aa2/flak2.py, aa2/qaa2.py), the way the Heavy
# AA and the Construction Rover were: modelled geometry, the small detail baked from the high model into the game model's normal
# map, weathered like the Pillbox. Same rig (the turret slews, the cannon pods elevate on their trunnion, the Medium's radar turns);
# every wheel is its own part on its own spring now.
#   python3 aa2_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
KEYS = ('flak', 'qaa')
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Flak Season', date='2026-11-28', changes=[
    'The Medium Anti-Air Vehicle is rebuilt in Blender from Andrew\'s MAA-88 concept, modelled properly rather than with its detail painted on: an 8x8 armoured carrier with a wedge hull over the wheels, the driver\'s hatch and periscope on the glacis, lamp pods on the nose corners, a bull bar with tow shackles, a side door with its vision block, coil springs over every wheel, an engine grille and stowage box on the rear deck, and a rear door with two folded stabiliser arms. Its turret carries the four-missile block in its face, a cannon pod with two barrels on each side, and the radar panel turning on its mast at the back.',
    'The Light Anti-Air Vehicle is rebuilt the same way from Andrew\'s concept: a 4x4 armoured pickup with a faceted bonnet, a framed split windscreen, a bull bar with a winch, fender flares, a roof camera and light bar, and a roll cage back over the bed; in the armoured bed its turret stands on a pedestal, a cannon pod with two barrels on each side, with jerry cans and ammo boxes along the bed sides.',
    'Both are weathered like the Pillbox, the Heavy AA and the Construction Rover, and each of their wheels now rides its own spring over rough ground. Same strength, speed, range and guns as before.',
])
S.changed.add('js/menus.js'); S.save()
t = os.path.join(dst, 'tex'); real = os.path.realpath(t); os.remove(t); os.makedirs(t)
for name in os.listdir(real):
    s = os.path.join(real, name)
    if name in ('veh', 'thumbs'):
        os.makedirs(os.path.join(t, name))
        for f in os.listdir(s):
            if any(f.startswith(k + '_v') or f == k + '.webp' for k in KEYS) or f == 'vtex2.js':
                if f == 'vtex2.js': shutil.copy(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
                continue
            os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
    else: os.symlink(os.path.realpath(s), os.path.join(t, name))
subprocess.run(['python3', '/home/claude/veh2/pack/pack.py', bake, dst] + list(KEYS), check=True)
for k in KEYS: subprocess.run(['sh', '/home/claude/rov2/thumb.sh', os.path.abspath(dst), k], check=True)
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
tv = {'%s_%s' % (k, f): h8(os.path.join(dst, 'tex', 'veh', '%s_%s' % (k, f))) for k in KEYS for f in ('v_c.jpg', 'v_n.jpg', 'v_m.png', 'vL_c.jpg', 'vL_n.jpg', 'vL_m.png')}
for f in tv: B, n = re.subn(r"'%s':'[0-9a-f]+'," % re.escape(f), '', B)
o = "const VK_TEXV={"; assert B.count(o) == 1
B = B.replace(o, o + ''.join("'%s':'%s'," % (f, v) for f, v in tv.items()))
def btv(m):
    keep = [x for x in m.group(1).split(',') if x and x.split(':')[0] not in KEYS]
    return "const BT_V={%s}" % ','.join(keep + ["%s:'%s'" % (k, h8(os.path.join(dst, 'tex', 'thumbs', k + '.webp'))) for k in KEYS])
B, n = re.subn(r"const BT_V=\{([^}]*)\}", btv, B); assert n == 1
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
