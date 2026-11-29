# The Flamethrower Emplacement rebuilt in Blender (aa2/flamer2.py), as Andrew asked: "very similar to the pillbox look but the gun
# is a flamethrower on top". The Pillbox's own tower (pillbox.py, unchanged) with a flame projector turret on its roof: the turret
# slews to its target, the flame stream leaves the nozzle (rig.muz), the igniter's pilot light glows. It becomes a baked kit model
# (VKX.flamer, drawn by vkMesh like the Pillbox): the tower stands on its own footing (no revetment, no slab, no lift) and keeps its
# full model at any distance (one tower per base, like the Pillbox).
#   python3 flamer_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
KEYS = ('flamer',)
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Pilot Light', date='2026-11-28', changes=[
    'The Flamethrower Emplacement is rebuilt in Blender to match the Pillbox, as Andrew asked: the same tiered, eight-sided armoured tower with its footing, blast shutters, lit viewport, door, sandbag ring, barriers and razor wire, with a flame projector turret on the roof in place of the rotary cannon.',
    'The turret has a ball mount, a finned cooling jacket round the barrel, a flared nozzle with the igniter under it (its pilot light glows), two dark red fuel tanks with hazard bands standing on its back beside a pressure bottle, and armoured fuel hoses running along its flank. It swings round onto its target and the flame stream leaves the nozzle. The tower stays put, facing out from its base.',
    'Weathered like the Pillbox. The old plated revetment is gone. Same strength, range and flames as before.',
])
S.changed.add('js/menus.js')
B = S.f['js/battle.js']
def rep(a, b):
    global B
    assert B.count(a) == 1, a[:90]; B = B.replace(a, b)
rep("const DEF_LIFT={pillbox:.73,flamer:.73};if(VKX.pillbox)DEF_LIFT.pillbox=0;",
    "const DEF_LIFT={pillbox:.73,flamer:.73};if(VKX.pillbox)DEF_LIFT.pillbox=0;if(VKX.flamer)DEF_LIFT.flamer=0;   /* (v%s) and the baked Flamethrower Emplacement */" % nv)
rep("const vkp=f.type==='pillbox'&&VKX.pillbox,",
    "const vkp=f.type==='pillbox'&&VKX.pillbox||f.type==='flamer'&&VKX.flamer,   /* (v%s) the baked flame bunker too */" % nv)
rep("const far=ud.vk!=='pillbox'&&camera.position",
    "const far=ud.vk!=='pillbox'&&ud.vk!=='flamer'&&camera.position")
S.f['js/battle.js'] = B; S.changed.add('js/battle.js'); S.save()
# ---- pack the model: tex/veh/flamer_v_* and its vtex2.js entry, cache versions
t = os.path.join(dst, 'tex')
if os.path.islink(t):
    real = os.path.realpath(t); os.remove(t); os.makedirs(t)
    for name in os.listdir(real):
        s = os.path.join(real, name)
        if name in ('veh', 'thumbs'):
            os.makedirs(os.path.join(t, name))
            for f in os.listdir(s):
                if any(f.startswith(k + '_v') for k in KEYS) or f == 'vtex2.js':
                    if f == 'vtex2.js': shutil.copy(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
                    continue
                os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
        else: os.symlink(os.path.realpath(s), os.path.join(t, name))
else:   # (a site built by an earlier patch already has real tex/veh and tex/thumbs folders: copy what is linked from its base)
    v = os.path.join(t, 'veh', 'vtex2.js')
    if os.path.islink(v): r = os.path.realpath(v); os.remove(v); shutil.copy(r, v)
subprocess.run(['python3', '/home/claude/veh2/pack/pack.py', bake, dst] + list(KEYS), check=True, env=dict(os.environ, LUM=os.environ.get('LUM', '.2'), SAT=os.environ.get('SAT', '.8')))
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
tv = {'%s_%s' % (k, f): h8(os.path.join(dst, 'tex', 'veh', '%s_%s' % (k, f))) for k in KEYS for f in ('v_c.jpg', 'v_n.jpg', 'v_m.png')}
for f in tv: B, n = re.subn(r"'%s':'[0-9a-f]+'," % re.escape(f), '', B)
o = "const VK_TEXV={"; assert B.count(o) == 1
B = B.replace(o, o + ''.join("'%s':'%s'," % (f, v) for f, v in tv.items()))
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
