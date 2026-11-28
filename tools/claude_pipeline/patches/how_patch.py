# The Howitzer rebuilt in Blender from Andrew's half-track sheet (aa2/how2.py), the way the AA vehicles and the Construction Rover
# were: modelled geometry, small detail baked from the high model into the game model's normal map, weathered like the Pillbox.
# It becomes a baked kit vehicle (VKX.how, drawn by vkMesh): the turret slews, the gun elevates on its trunnion (to its lobbing angle
# while it has a target: rig.lobEl) and recoils, the front wheels spring and roll, the track loops scroll the Light Tank's tread strip
# (rig.trkTex). Its unit picture joins the others.
#   python3 how_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
KEYS = ('how',)
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Long Arm', date='2026-11-28', changes=[
    'The Howitzer is rebuilt in Blender from Andrew\'s half-track concept, modelled properly rather than with its detail painted on: an armoured cab on two big off-road wheels (a wedge nose with a louvred grille, lamps and a toothed skid plate, fender flares and coil springs, a glazed cockpit on its left side, the commander\'s hatch, periscopes and vents on its right), a waist joint, and a tracked rear hull with five road wheels a side, an idler and a sprocket, armoured sponsons and a deck box.',
    'Its turret stands on a toothed ring: a pedestal, tall trunnion cheeks, a gun shield and the ammunition bustle behind; the long gun has its cradle, breech, recuperator, fume extractor and muzzle brake. It slews to its target, raises the gun to its firing angle and recoils with each shot; its tracks run and its front wheels roll and spring as it drives.',
    'Weathered like the other rebuilt vehicles. Same strength, speed, range and gun as before.',
])
S.changed.add('js/menus.js')
B = S.f['js/battle.js']
def rep(a, b):
    global B
    assert B.count(a) == 1, a[:80]; B = B.replace(a, b)
rep("function vkTrkMat(t){const x=VKX[t].tex+'_t',",
    "function vkTrkMat(t){const x=(VKX[t].rig&&VKX[t].rig.trkTex||VKX[t].tex)+'_t',   /* (v26.84) trkTex: another vehicle's tread strip */")
rep("const VK_ROLL={flak:1,qaa:1,sam:1,rover:1};", "const VK_ROLL={flak:1,qaa:1,sam:1,rover:1,how:1};")
rep("if(tg){const d=Math.hypot(tg.x-u.x,tg.z-u.z)||1;we=Math.atan2(G.unitY(tg)-G.unitY(u)-R.trun[1]*UNIT_SCALE,d);}",
    "if(tg){const d=Math.hypot(tg.x-u.x,tg.z-u.z)||1;we=Math.atan2(G.unitY(tg)-G.unitY(u)-R.trun[1]*UNIT_SCALE,d);}\n"
    "    else if(R.lobEl&&u.target&&u.target.alive)we=R.lobEl;   // (v26.84) a howitzer raises its gun to lob at a ground target")
rep("'tech','rover','flak','sam','qaa'],", "'tech','rover','flak','sam','qaa','how'],")
S.f['js/battle.js'] = B; S.changed.add('js/battle.js'); S.save()
# the textures: the site's tex is a link to a shared folder; make its veh/ and thumbs/ real folders so the new files land here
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
for f in ('ltank_t_c.jpg', 'ltank_t_n.jpg'):
    p = os.path.join(t, 'veh', f)
    if not os.path.exists(p): os.symlink('/home/claude/q/site/tex/veh/' + f, p)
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
