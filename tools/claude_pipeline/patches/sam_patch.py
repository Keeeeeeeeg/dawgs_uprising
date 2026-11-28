# 26.73: the Heavy Anti-Air Vehicle rebuilt in Blender as modelled geometry from Andrew's concept (blender/veh2/sam2.py), weathered
# like the Pillbox (sam_weather.py), baked like the kit vehicles (tex/veh/sam_v_*, vtex2.js 'sam'): each of its eight wheels is its
# own part on its own spring (rig.wheels), the launcher elevates on its trunnion, the radar turns, the legs fold up to drive.
# Page changes: the changelog, and versions on the new files (maps, unit picture, vtex2.js) so browsers fetch them again.
#   python3 sam_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Skywatch', date='2026-11-28', changes=[
    'The Heavy Anti-Air Vehicle is rebuilt in Blender from Andrew\'s concept, modelled properly this time rather than his drawings pressed onto boxes: a faceted armoured cab with a slit windscreen and framed side windows, raised door plates, a louvred grille, recessed lamps and mirrors on arms; an 8x8 chassis with its tanks, springs, exhaust and chunky cross-country tyres; a slewing mount on a toothed turntable; the four-tube launcher with the missiles\' noses in its tube mouths and big elevation gears on its trunnion; and the radar mast behind it, with a sensor head and two array panels.',
    'Weathered like the Pillbox: worn grey-olive paint chipped to bare steel along the edges, with rust creeping in from the edges and corners and running down the sides.',
    'Each of its eight wheels now rides its own spring over rough ground, and the stabiliser legs still fold up against the deck to drive. Same strength, speed, range and missiles as before.',
])
S.changed.add('js/menus.js'); S.save()
# ---- the model's data files: a tex folder of its own (links to the shared files, real files for what changes)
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
# ---- browsers must fetch the new files, not keep the old ones: the maps' versions (VK_TEXV), the unit picture's, and vtex2.js's
import hashlib
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
tv = {f: h8(os.path.join(dst, 'tex', 'veh', f)) for f in ('sam_v_c.jpg', 'sam_v_n.jpg', 'sam_v_m.png', 'sam_vL_c.jpg', 'sam_vL_n.jpg', 'sam_vL_m.png')}
for f in tv: assert "'%s':" % f not in B, f
o = "const VK_TEXV={"; assert B.count(o) == 1
B = B.replace(o, o + ''.join("'%s':'%s'," % (f, v) for f, v in tv.items()))
o = "    img('tex/thumbs/'+t+'.webp').then(b=>{"; assert B.count(o) == 1
B = B.replace(o, "    img('tex/thumbs/'+t+'.webp'+(BT_V[t]?'?v='+BT_V[t]:'')).then(b=>{")
o = "function loadBThumbs(){"; assert B.count(o) == 1
B = B.replace(o, "const BT_V={sam:'%s'};   // (v%s) a redrawn unit picture carries a version, so browsers don't keep the old one\n" % (h8(os.path.join(dst, 'tex', 'thumbs', 'sam.webp')), nv) + o)
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m, 'vtex2 entry'
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
