# The Construction Rover rebuilt in Blender from Andrew's ECV-07 concept (rov2/rover2.py), the way the Heavy AA was: modelled
# geometry, the small detail baked from the high model into the game model's normal map, weathered like the Pillbox. Same rig
# (the crane house slews, the boom luffs, the outriggers slide out and jack down); the wheels are their own parts now.
#   python3 rov_patch.py <base site> <new site> <bake out dir>
import sys, os, re, shutil, subprocess, hashlib; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst, bake = sys.argv[1], sys.argv[2], sys.argv[3]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Heavy Lifting', date='2026-11-28', changes=[
    'The Construction Rover is rebuilt in Blender from Andrew\'s ECV-07 concept, modelled properly rather than boxes with the detail painted on: an armoured cab with a raked split windscreen in a heavy frame, a louvred grille between the lamp pods, a bull bar and a hazard bumper with tow hooks, a hand rail over the roof and down the pillar, an amber beacon and mirrors on arms; winch drums behind the cab, an equipment cabinet, side lockers and a fuel tank on a tread-plate deck; and eight chunky cross-country tyres.',
    'On the back, the crane: an operator\'s cab with big framed windows, the power pack, a counterweight with hazard chevrons, the boom foot and its hoist drum, the luffing ram, and the sand telescopic boom (three sections with wear-pad collars, a lattice window, hoses along the top) with its sheave head and the hook block hanging off it. Weathered like the Pillbox and the Heavy AA: chipped paint, rust at the edges, grime.',
    'Same as before in the field: the crane house swings and the boom lifts while it builds, the outriggers slide out and jack down when it stops. Same cost, speed and strength.',
])
S.changed.add('js/menus.js'); S.save()
t = os.path.join(dst, 'tex'); real = os.path.realpath(t); os.remove(t); os.makedirs(t)
for name in os.listdir(real):
    s = os.path.join(real, name)
    if name in ('veh', 'thumbs'):
        os.makedirs(os.path.join(t, name))
        for f in os.listdir(s):
            if f.startswith('rover_v') or f == 'vtex2.js' or f == 'rover.webp':
                if f == 'vtex2.js': shutil.copy(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
                continue
            os.symlink(os.path.realpath(os.path.join(s, f)), os.path.join(t, name, f))
    else: os.symlink(os.path.realpath(s), os.path.join(t, name))
subprocess.run(['python3', '/home/claude/veh2/pack/pack.py', bake, dst, 'rover'], check=True)
subprocess.run(['sh', '/home/claude/rov2/thumb.sh', os.path.abspath(dst), 'rover'], check=True)
h8 = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:8]
S = Site(dst); B = S.f['js/battle.js']
tv = {f: h8(os.path.join(dst, 'tex', 'veh', f)) for f in ('rover_v_c.jpg', 'rover_v_n.jpg', 'rover_v_m.png', 'rover_vL_c.jpg', 'rover_vL_n.jpg', 'rover_vL_m.png')}
for f, v in tv.items():
    B, n = re.subn(r"'%s':'[0-9a-f]+'," % re.escape(f), '', B); assert n <= 1
o = "const VK_TEXV={"; assert B.count(o) == 1
B = B.replace(o, o + ''.join("'%s':'%s'," % (f, v) for f, v in tv.items()))
B, n = re.subn(r"const BT_V=\{([^}]*)\}", lambda m: "const BT_V={%s}" % ','.join([x for x in m.group(1).split(',') if x and not x.startswith('rover:')] + ["rover:'%s'" % h8(os.path.join(dst, 'tex', 'thumbs', 'rover.webp'))]), B); assert n == 1
# the wheels are their own parts now (static on the rover: it has no springs), and the new model is drawn a touch smaller (it is longer)
o = "m=new THREE.Group();add('hull',m);const arm=new THREE.Group();arm.position.set(P[0],P[1],P[2]);"
assert B.count(o) == 1
B = B.replace(o, "m=new THREE.Group();add('hull',m);for(const [n] of R.wheels||[])add(n,m);   // (v%s) its wheels, their own parts in the bake\n    const arm=new THREE.Group();arm.position.set(P[0],P[1],P[2]);" % nv)
o = "m.userData.olegs=vkLegs('rover',m,add);m.scale.setScalar(1.2);"
assert B.count(o) == 1
B = B.replace(o, "m.userData.olegs=vkLegs('rover',m,add);m.scale.setScalar(1.1);")
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
H = S.f['index.html']; v2 = os.path.join(dst, 'tex', 'veh', 'vtex2.js')
m = re.search(r'\["tex/veh/vtex2\.js\?v=[0-9a-f]+", \d+\]', H); assert m
H = H.replace(m.group(0), '["tex/veh/vtex2.js?v=%s", %d]' % (h8(v2), os.path.getsize(v2))); S.f['index.html'] = H; S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
