# The Heavy AA rebaked with no holes (Andrew, 2026-11-28: "some of the spots on the heavy anti air are see-thru"): the bake's
# hidden-face stripping had deleted faces you can see (panels of the cab's sides and roof, the radar panels' rims). Stripping is
# off now (sam_bake.py); the model is rebaked, rewound, repacked (tex/veh/sam_v_*, vtex2.js 'sam') and its picture redrawn.
#   python3 sam78_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Patched Up', date='2026-11-28', changes=[
    'Heavy Anti-Air Vehicle: no more see-through spots. The cab roof, the tops of the cab sides by the windows and the rims of the radar panels had holes you could see the ground through; the model is whole again.',
])
S.changed.add('js/menus.js'); S.save()
t = os.path.join(dst, 'tex'); real = os.path.realpath(t); os.remove(t); os.makedirs(t)
for name in os.listdir(real):
    s = os.path.join(real, name)
    if name in ('veh', 'thumbs'):
        os.makedirs(os.path.join(t, name))
        for f in os.listdir(s):
            if f.startswith('sam_v') or f == 'vtex2.js' or f == 'sam.webp':
                if f == 'vtex2.js': shutil.copy(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
                continue
            os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
    else: os.symlink(os.path.realpath(s), os.path.join(t, name))
subprocess.run(['python3', '/home/claude/veh2/pack/pack.py', bake, dst, 'sam'], check=True)
subprocess.run(['sh', '/home/claude/sam2/thumb.sh', os.path.abspath(dst)], check=True)
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
for f in ('sam_v_c.jpg', 'sam_v_n.jpg', 'sam_v_m.png', 'sam_vL_c.jpg', 'sam_vL_n.jpg', 'sam_vL_m.png'):
    B, n = re.subn(r"'%s':'[0-9a-f]+'" % re.escape(f), "'%s':'%s'" % (f, h8(os.path.join(dst, 'tex', 'veh', f))), B); assert n == 1, f
B, n = re.subn(r"const BT_V=\{sam:'[0-9a-f]+'\}", "const BT_V={sam:'%s'}" % h8(os.path.join(dst, 'tex', 'thumbs', 'sam.webp')), B); assert n == 1
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
