# Dawgs Uprising: the Pillbox rebuilt from Andrew's concept sheet (2026-11-27); v2 weathered after his paint-over (olive paint, rust). A tiered eight-sided armoured tower: a concrete
# footing, three armoured tiers that step in as they rise, a roof platform with a parapet and a rotary cannon turret on it.
# Closed, ribbed blast shutters on four faces, a blue viewport on the front, the door (in a porch, at the back) with the
# army's own badge, a roof hatch, bolted armour panels, and its own sandbag ring and concrete barriers with razor wire.
# Real size, from the sheet: 10.5 m to the antenna tip, 6.2 m across the footing, a 4.5 m roof platform, a 2.1 m door.
# (The sheet's insignia and branding are not copied: the door carries the army's colour, and an emblem of our own.)
# Parts for the game: hull (tower, ring, barriers, wire), turret (traverses), gunL (the barrel cluster: it spins as it fires),
# glass (the viewport: the game draws it as a lit amber pane). The razor wire is built as its own object (wire) for the UV
# packing and the bake, and goes out with the hull. Blender axes, metres: X forward (the firing side), Y left, Z up.
from vk2lib import *
from vk2lib import _bev
import vk2lib as V
import random

# ---------------------------------------------------------------- extra paints (added before anything is built)
V.PAL['armour'] = ((.085, .1, .058), .55, .12, 0, 0, .9, 1)       # (v2) olive drab armour, as Andrew's paint-over
V.PAL['tarmour'] = ((.095, .1, .078), .5, .2, 0, 0, .9, 1)        # (v2) the turret: a greyer olive, more worn
V.PAL['rust'] = ((.17, .075, .03), .85, .25, 0, 0, 0, .6)         # (v2) rusted razor wire
V.PAL['concrete'] = ((.30, .29, .265), .93, 0, 0, 0, .35, 1)
V.PAL['bag'] = ((.25, .205, .125), .95, 0, 0, 0, 0, 1)            # sandbags (sand-coloured hessian)
V.PAL['viewport'] = ((1.0, .5, .1), .1, 0, 0, 1, 0, 0)            # (v2) the viewport glows amber (in the game: its own lit pane)
for n in ('armour', 'concrete', 'bag', 'viewport', 'tarmour', 'rust'):
    if n not in V.MI: V.MATS.append(n); V.MI[n] = len(V.MATS) - 1
V.TEXPACK['armour'] = dict(V._P, chips=.35, scr=.55)
V.TEXPACK['concrete'] = {'lum': 'Concrete034', 'lo': .423, 'hi': .533, 'k': .6}
V.TEXPACK['bag'] = dict(V._F, k=3.0)

# ---------------------------------------------------------------- (v2) weathering, after Andrew's paint-over: worn olive paint,
# bare steel chipped through it on the edges, rust round the edges and in the seams and running down the walls in streaks,
# grime low down. The pillbox gets its own weathered copies of the kit's paints (pbx_<name>), so the kit's vehicles keep theirs.
WEATHER = {'armour': dict(rust=1.0, chips=1.0), 'tarmour': dict(rust=.9, chips=1.25), 'dark': dict(rust=.8, chips=.8),
           'plate': dict(rust=.6, chips=1.0), 'team': dict(rust=.55, chips=.8), 'concrete': dict(rust=.7, chips=0, stain=True),
           'olive': dict(rust=.3, chips=.5), 'steel': dict(rust=.9, chips=0), 'hazard': dict(rust=.35, chips=1.1), 'mesh': dict(rust=.8, chips=0),
           'black': dict(rust=.35, chips=.3)}

def weather(m, rust=1.0, chips=1.0, stain=False, plain=False):
    """the pillbox's copy of a kit paint, weathered: chips, rust, streaks, faded patches, grime.
       Stills of the HIGH model (mode 0) do it all in the shader, with AO nodes for the edges and corners. AO nodes don't bake
       (in a bake they came out fully occluded: every face rusted), so for the game the bake writes the CLEAN paint (mode 2)
       plus the ingredients, each baked on the game model itself: mode 4 how much of each (rust/2, chips/2, stain 1 or plain .5),
       mode 5 noises (blotch, fine, streak), mode 6 noises (fade, dirt, where streaks run), mode 7 the face normals; then
       pillbox_weather.py (numpy, in the cloud) finds the edges (UV island borders and creases), takes the corners from the
       baked AO, and mixes the same recipe into the colour map."""
    nt = m.node_tree; N = nt.nodes; L = nt.links
    bs = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); c = bs.inputs['Base Color'].links[0].from_socket
    ems = [n for n in N if n.type == 'EMISSION']
    ea = next(n for n in ems if n.inputs[0].is_linked and n.inputs[0].links[0].from_socket == c)
    P = next(n for n in N if n.type == 'TEX_COORD').outputs['Object']
    mg = next(n for n in N if n.type == 'GROUP' and n.node_tree and n.node_tree.name == V.MODE_NG).outputs[0]
    mo = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); last = mo.inputs['Surface'].links[0].from_socket
    for a in [n for n in N if n.type == 'AMBIENT_OCCLUSION']:   # the kit's own AO wear and grime off: the first mix each feeds
        todo = [a]; seen = set()
        while todo:
            x = todo.pop()
            for o in x.outputs:
                for l in o.links:
                    y = l.to_node
                    if y.name in seen: continue
                    seen.add(y.name)
                    if y.type == 'MIX':
                        for l2 in list(y.inputs[0].links): L.remove(l2)
                        y.inputs[0].default_value = 0.0
                    else: todo.append(y)
    def nd(t, **kw):
        n = N.new(t); n.location = (1600, -1600)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def link(x, sock):
        if isinstance(x, (int, float)): sock.default_value = x
        elif isinstance(x, tuple): sock.default_value = x if len(x) == 4 else (*x, 1)
        else: L.new(x, sock)
    def noise(scale, detail=6, rough=.6, sc3=None):
        n = nd('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        if sc3:
            mp = nd('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc3; L.new(P, mp.inputs['Vector']); L.new(mp.outputs[0], n.inputs['Vector'])
        else: L.new(P, n.inputs['Vector'])
        return n.outputs['Fac']
    def op(o, a, b=0.0, clamp=True):
        n = nd('ShaderNodeMath', operation=o, use_clamp=clamp); link(a, n.inputs[0]); link(b, n.inputs[1]); return n.outputs[0]
    def ss(x, a, b):
        n = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); n.inputs[1].default_value = a; n.inputs[2].default_value = b; link(x, n.inputs[0]); return n.outputs[0]
    def mix(f, a, b):
        n = nd('ShaderNodeMix', data_type='RGBA'); link(f, n.inputs[0]); link(a, n.inputs[6]); link(b, n.inputs[7]); return n.outputs[2]
    def rgb(r, g, b):
        n = nd('ShaderNodeCombineColor'); link(r, n.inputs[0]); link(g, n.inputs[1]); link(b, n.inputs[2]); return n.outputs[0]
    def ao(dist, inside):
        n = nd('ShaderNodeAmbientOcclusion', inside=inside, only_local=True, samples=16); n.inputs['Distance'].default_value = dist
        return op('SUBTRACT', 1.0, n.outputs['AO'])
    # ---- the ingredients (the same noises the stills use)
    nb = noise(2.2, 6, .62); nf = noise(17, 8, .7)
    geo = nd('ShaderNodeNewGeometry'); sz = nd('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sz.inputs[0])
    vert = op('SUBTRACT', 1.0, ss(op('ABSOLUTE', sz.outputs[2], 0, False), .3, .7))                             # walls, not tops
    nsN = noise(1.0, 4, .5, (20, 20, .6)); spN = noise(.9, 3, .5)                                           # streak noise, where streaks run
    streak = op('MULTIPLY', op('MULTIPLY', ss(nsN, .58, .7), ss(spN, .54, .7), False), vert)                     # a few runs, not rain
    fadeN = noise(1.1, 4, .55); dirtN = noise(1.7, 5, .6); rcN = noise(7, 5)
    tn = nd('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); L.new(geo.outputs['True Normal'], tn.inputs[0]); tn.inputs[1].default_value = (.5, .5, .5); tn.inputs[2].default_value = (.5, .5, .5)
    amounts = (0.0, 0.0, .5) if plain else (rust / 2, chips / 2, 1.0 if stain else 0.0)
    pick = (0.0, 0.0, 0.0)
    for k, col in ((4, amounts), (5, rgb(nb, nf, nsN)), (6, rgb(fadeN, dirtN, spN)), (7, tn.outputs[0])):   # (raw noises: the cloud spreads and thresholds them)
        pick = mix(op('COMPARE', mg, float(k)), pick, col)
    es = nd('ShaderNodeEmission'); L.new(pick, es.inputs[0])
    ms = nd('ShaderNodeMixShader'); L.new(op('GREATER_THAN', mg, 3.5), ms.inputs[0]); L.new(last, ms.inputs[1]); L.new(es.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], mo.inputs['Surface'])
    if plain: return m
    # ---- the stills (mode 0): the recipe in the shader
    e = ao(.05, True); cr = ao(.28, False)
    chipM = op('MULTIPLY', ss(op('MULTIPLY', e, op('ADD', nf, .15, False), False), .16, .3), chips)             # bare steel on the edges
    rustA = ss(op('MULTIPLY', op('ADD', op('MULTIPLY', e, 1.6, False), op('MULTIPLY', cr, 1.3, False), False), nb, False), .27, .55)
    rustM = op('MULTIPLY', op('MAXIMUM', rustA, op('MULTIPLY', streak, .8)), rust)
    fade = op('MULTIPLY', ss(fadeN, .48, .78), .55); dirt = op('MULTIPLY', ss(dirtN, .5, .8), .5)
    hs = nd('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = 1.45; hs.inputs['Saturation'].default_value = .8; L.new(c, hs.inputs['Color'])
    w = mix(dirt, mix(fade, c, hs.outputs[0]), (.045, .04, .03))
    w = mix(op('MULTIPLY', ss(cr, .15, .7), .55), w, (.03, .028, .022))
    rc = mix(rcN, (.05, .02, .009), (.2, .068, .018)) if not stain else mix(rcN, (.07, .066, .06), (.13, .1, .075))
    w = mix(chipM, w, (.16, .15, .135)); w = mix(rustM, w, rc)
    is2 = op('COMPARE', mg, 2.0)
    L.new(mix(is2, w, c), bs.inputs['Base Color']); L.new(c, ea.inputs[0])                                       # mode 2 bakes it clean
    rg = nd('ShaderNodeMapRange'); link(rustM, rg.inputs[0]); rg.inputs[3].default_value = bs.inputs['Roughness'].default_value; rg.inputs[4].default_value = .92
    L.new(rg.outputs[0], bs.inputs['Roughness'])
    return m

def prep_mats():
    """fresh pillbox paints: the ones whose colours changed rebuilt, the weathered copies made and added to the kit's slots"""
    for n in ('armour', 'tarmour', 'viewport', 'rust', 'concrete', 'bag'):
        m = bpy.data.materials.get('vk2_' + n)
        if m: bpy.data.materials.remove(m)
    for n in V.MATS:
        kw = WEATHER.get(n, {'plain': True})
        old = bpy.data.materials.get('pbx_' + n)
        if old: bpy.data.materials.remove(old)
        m = V.mat_get(n).copy(); m.name = 'pbx_' + n
        for r in [x for x in m.node_tree.nodes if x.type == 'RGB'][:1]: r.outputs[0].default_value = (*V.PAL[n][0], 1)   # the kit's own colour (key art may have changed the shared one)
        V.xmat('pbx_' + n, weather(m, **kw))

def remap(objs):
    """the pillbox's faces onto its own copies of the paints (weathered, or plain)"""
    tab = {V.MI[n]: V.MI['pbx_' + n] for n in V.MATS}
    for o in objs:
        for p in o.data.polygons: p.material_index = tab.get(p.material_index, p.material_index)

C8 = math.cos(math.pi / 8); T8 = math.tan(math.pi / 8)
def ang(k): return k * math.pi / 4          # face k's direction: 0 front (+X), counter-clockwise seen from above

def oct_stack(prof, top=False):
    """an eight-sided shell through rings (across-flats width, z), flats facing the axes; the faces point outward going up
       and inward coming back down, so a profile can run up the outside and back down the inside (a parapet)"""
    bm = bmesh.new()
    rings = [[bm.verts.new((w / 2 / C8 * math.cos(math.pi / 8 + i * math.pi / 4), w / 2 / C8 * math.sin(math.pi / 8 + i * math.pi / 4), z))
              for i in range(8)] for w, z in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(8):
            j = (i + 1) % 8; bm.faces.new([a[i], a[j], b[j], b[i]])
    if top: bm.faces.new(rings[-1])
    return bm

class Tier:
    """a battered eight-sided tier: across-flats w0 at z0 to w1 at z1"""
    def __init__(s, w0, z0, w1, z1): s.w0, s.z0, s.w1, s.z1 = w0, z0, w1, z1
    def half(s, z): return (s.w0 + (s.w1 - s.w0) * (z - s.z0) / (s.z1 - s.z0)) / 2
    def tilt(s): return math.atan2((s.w0 - s.w1) / 2, s.z1 - s.z0)
    def side(s, z): return 2 * s.half(z) * T8
    def fr(s, k, z):
        """a frame on face k's surface at height z: local X out of the wall, Y along it (counter-clockwise), Z up the slope"""
        a = ang(k); h = s.half(z)
        return Matrix.Translation((math.cos(a) * h, math.sin(a) * h, z)) @ Euler((0, -s.tilt(), a), 'XYZ').to_matrix().to_4x4()

def prism_x(poly, th):
    """a plate th thick (along X, from 0 out) with the outline poly [(y, z) ...] (counter-clockwise seen from +X)"""
    bm = bmesh.new(); a = [bm.verts.new((0, y, z)) for y, z in poly]; b = [bm.verts.new((th, y, z)) for y, z in poly]; n = len(poly)
    bm.faces.new(b); bm.faces.new(a[::-1])
    for i in range(n):
        j = (i + 1) % n; bm.faces.new([a[i], a[j], b[j], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

def arc_band(r0, r1, z0, z1, a0, a1, n, caps=True):
    """a curved wall: radii r0..r1, heights z0..z1, from angle a0 to a1 (no bottom face: it stands in the ground)"""
    bm = bmesh.new(); rows = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; c, s_ = math.cos(a), math.sin(a)
        rows.append([bm.verts.new((r * c, r * s_, z)) for r, z in ((r1, z0), (r1, z1), (r0, z1), (r0, z0))])
    for p, q in zip(rows, rows[1:]):
        for k in range(3): bm.faces.new([p[k], q[k], q[k + 1], p[k + 1]])
    if caps: bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

def jersey(L, hi):
    bm = bmesh.new(); prof = [(-.31, -.3), (.31, -.3), (.31, .1), (.18, .33), (.09, .81), (-.09, .81), (-.18, .33), (-.31, .1)]
    rows = [[bm.verts.new((x, y, z)) for y, z in prof] for x in (-L / 2, L / 2)]; n = len(prof)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new([rows[0][i], rows[0][j], rows[1][j], rows[1][i]])
    bm.faces.new(rows[0]); bm.faces.new(rows[1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if hi: _bev(bm, .02, 2)
    return bm

def coil(P, pts, R, pitch, r, hi, mat='rust'):
    """concertina razor wire: a helix of radius R round the polyline pts (on the ground), one turn every pitch"""
    pts = [Vector(p) for p in pts]; segs = list(zip(pts, pts[1:])); L = sum((b - a).length for a, b in segs)
    per = 14 if hi else 6; n = int(L / pitch * per); out = []
    for i in range(n + 1):
        s = L * i / n; acc = 0
        for a, b in segs:
            l = (b - a).length
            if s <= acc + l or (a, b) == segs[-1]:
                t = (s - acc) / l; c = a.lerp(b, min(1, t)); d = (b - a).normalized(); break
            acc += l
        side = Vector((-d.y, d.x, 0)); ph = 2 * math.pi * s / pitch
        out.append(c + side * math.cos(ph) * R + Vector((0, 0, R + .02 + math.sin(ph) * R)))
    for a, b in zip(out, out[1:]): tube(P, a, b, r, mat, 4 if hi else 3)

# ---------------------------------------------------------------- the sheet's sizes
T1 = Tier(5.8, .45, 5.3, 3.38)      # ground floor (the door's porch is on its back face)
T2 = Tier(5.0, 3.74, 4.62, 6.55)    # the shutter floor
T3 = Tier(4.3, 6.86, 4.12, 7.5)     # the set-back under the platform
WD = 4.5                            # the roof platform (across flats)
ZDECK = 7.86                        # its floor
PIV_Z = 7.98                        # the turret ring
GZ = 8.85                           # the gun's axis
GX0, GX1, GR = 1.25, 3.08, .13      # the barrel cluster: back, muzzles, the barrels' circle
RING_R, RING_A = 4.35, math.radians(142)   # the sandbag ring (its middle) and how far round it runs each side of the front
HATCH = (-1.45, .95)

def panel(P, T, k, z0, z1, hi, inset=.16, th=.07, mat='armour', y0=None, y1=None):
    """a bolted armour plate on face k of tier T, z0..z1 (measured upright), inset from the face's corners"""
    zc = (z0 + z1) / 2; L = (z1 - z0) / math.cos(T.tilt())
    if y0 is None: wd = T.side(zc) - 2 * inset; yc = 0
    else: wd = y1 - y0; yc = (y0 + y1) / 2
    F = T.fr(k, zc); P.merge(box((th, wd, L), .012 if hi else 0, 1), F @ M((th / 2, yc, 0)), mat)
    if hi:
        for zz in (-L / 2 + .08, L / 2 - .08):
            for f in (-1, -.34, .34, 1):
                P.merge(cyl(.024, .03, 6), F @ M((th + .008, yc + f * (wd / 2 - .08), zz), (0, math.pi / 2, 0)), 'metal')

def shutter(P, T, k, zc, hi):
    """a closed, reinforced blast shutter: frame, plate, horizontal ribs, hinges along the top, a hazard strip under it"""
    F = T.fr(k, zc); W, H = 1.36, 1.12
    for z in (H / 2 + .06, -H / 2 - .06): P.merge(box((.13, W + .26, .12), .01 if hi else 0), F @ M((.065, 0, z)), 'dark')
    for y in (W / 2 + .07, -W / 2 - .07): P.merge(box((.13, .12, H + .24), .01 if hi else 0), F @ M((.065, y, 0)), 'dark')
    P.merge(box((.1, W, H), .012 if hi else 0), F @ M((.05, 0, 0)), 'plate')
    for z in (-.39, -.13, .13, .39): P.merge(box((.07, W - .1, .075), .01 if hi else 0), F @ M((.13, 0, z)), 'plate')
    P.merge(box((.02, W - .06, .07), 0), F @ M((.105, 0, -H / 2 + .05)), 'hazard')
    if hi:
        for y in (-.45, .45): tube(P, F @ Vector((.15, y - .16, H / 2 - .02)), F @ Vector((.15, y + .16, H / 2 - .02)), .045, 'dark', 10)
        for y in (-W / 2 + .05, W / 2 - .05):
            P.merge(box((.08, .06, .22), .008), F @ M((.14, y, 0)), 'dark')
            bolts(P, [F @ Vector((.18, y, z)) for z in (-.07, .07)], F.to_3x3() @ Vector((1, 0, 0)))

def bag_ring(hull, hi, rnd):
    """the sandbag ring round the front and sides (open at the back by the door): the high model lays every bag, the game
       model is the courses' outer shape (the bake lays the bags' shapes onto it)"""
    zb = -.3; ch = .18; rows2 = (RING_R - .16, RING_R + .16); row1 = RING_R - .02
    if not hi:
        n = 44
        hull.merge(arc_band(RING_R - .31, RING_R + .31, zb, zb + 4 * ch, -RING_A, RING_A, n), M(), 'bag')
        hull.merge(arc_band(row1 - .155, row1 + .155, zb + 4 * ch, zb + 6 * ch, -RING_A, RING_A, n), M(), 'bag')
        return
    for c in range(6):
        z = zb + c * ch + ch / 2; rs = rows2 if c < 4 else (row1,)
        for r in rs:
            n = max(4, round(r * 2 * RING_A / .6)); da = 2 * RING_A / n; off = .5 * da if (c % 2) else 0
            for i in range(n + (1 if c % 2 else 0)):
                a = -RING_A + da * (i + .5) - off
                if a < -RING_A + da * .3 or a > RING_A - da * .3: continue
                b = box((.58, .3, .2), .075, 2)
                for v in b.verts:   # a filled bag bulges in the middle and is pinched at the tied ends
                    t = abs(v.co.x) / .29; v.co.y *= 1.06 - .2 * t * t; v.co.z *= 1.0 - .22 * t * t
                hull.merge(b, M((math.cos(a) * r, math.sin(a) * r, z + rnd.uniform(-.008, .008)), (rnd.uniform(-.03, .03), 0, a + math.pi / 2 + rnd.uniform(-.06, .06)),
                                (rnd.uniform(.94, 1.0), rnd.uniform(.93, 1.0), rnd.uniform(.88, 1.0))), 'bag')

def pillbox(lvl):
    hi = lvl == 'hi'; rnd = random.Random(11)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gun = Part('gunL', lvl); gl = Part('glass', lvl)
    wire = Part('wire', lvl)   # (its own object while UV-packing and baking: it takes a tiny shared patch of the atlas; exported with the hull)
    def stack(prof, mat, top=False, bev=.03):
        bm = oct_stack(prof, top)
        if hi and bev: _bev(bm, bev, 2)
        hull.merge(bm, M(), mat)
    # ---------------------------------------------------------------- the tower
    stack([(6.35, -.5), (6.35, .2), (6.2, .45), (5.8, .45)], 'concrete', bev=.04)                      # footing (6.2 m)
    stack([(5.8, .45), (5.3, 3.38)], 'armour', bev=0)                                                  # ground floor
    stack([(5.3, 3.36), (5.78, 3.48), (5.78, 3.68), (5.0, 3.74)], 'dark')                              # ledge
    stack([(5.0, 3.74), (4.62, 6.55)], 'armour', bev=0)                                                # shutter floor
    stack([(4.62, 6.53), (4.86, 6.6), (4.86, 6.82), (4.3, 6.86)], 'team')                              # the army-colour band
    stack([(4.3, 6.86), (4.12, 7.5)], 'armour', bev=0)                                                 # set-back
    stack([(4.12, 7.48), (WD, 7.6), (WD, ZDECK - .02), (WD - .3, ZDECK)], 'dark')                      # platform rim
    hull.merge(oct_stack([(WD - .3, ZDECK)], True), M(), 'dark')                                           # platform floor
    stack([(WD, ZDECK - .02), (WD + .06, 8.24), (WD - .06, 8.29), (WD - .26, 8.26), (WD - .3, ZDECK)], 'armour', bev=.02)   # parapet (low: the turret shows over it)
    # armour panels: two to a face on the ground floor (not the back: the porch), one or two on the floors above
    for k in range(8):
        if k == 4: continue
        panel(hull, T1, k, .72, 1.98, hi); panel(hull, T1, k, 2.08, 3.2, hi)
    for k in (3, 5): panel(hull, T2, k, 3.98, 5.08, hi); panel(hull, T2, k, 5.18, 6.32, hi)
    panel(hull, T2, 4, 3.98, 5.4, hi)
    F = T2.fr(4, 5.95); hull.merge(box((.08, 1.0, .46), .01 if hi else 0), F @ M((.04, 0, 0)), 'mesh')   # vent grille
    if hi:
        for z in (-.15, -.05, .05, .15): hull.merge(box((.03, .96, .025), 0), F @ M((.09, 0, z)), 'dark')
    # rifle slits on the ground floor's front corners, vision slits on the set-back
    for k in (1, 7, 2, 6):
        F = T1.fr(k, 2.62); hull.merge(box((.1, .62, .13), 0), F @ M((.09, 0, 0)), 'black'); hull.merge(box((.2, .74, .06), .008 if hi else 0), F @ M((.16, 0, .12)), 'dark')
    for k in (1, 3, 5, 7):
        F = T3.fr(k, 7.15); hull.merge(box((.05, .62, .11), 0), F @ M((.02, 0, 0)), 'black'); hull.merge(box((.16, .72, .05), .008 if hi else 0), F @ M((.08, 0, .09)), 'dark')
    # ---------------------------------------------------------------- the shutters and the viewport (shutter floor)
    for k in (1, 7, 2, 6): shutter(hull, T2, k, 5.05, hi)
    # (v2) from the paint-over: a hazard band under the viewport, cables sagging from a shutter into a small control box, and a
    # junction box on the ground floor with its conduits running down the wall
    F = T2.fr(0, 4.38); hull.merge(box((.03, 1.4, .2), 0), F @ M((.015, .08, 0)), 'hazard')
    F = T2.fr(7, 5.05)
    hull.merge(box((.12, .22, .3), .01 if hi else 0), F @ M((.06, .88, -.74)), 'dark')
    if hi:
        for z in (-.66, -.76, -.84): hull.merge(box((.02, .14, .025), 0), F @ M((.125, .88, z)), 'black')
    hull.merge(box((.02, .05, .05), 0), F @ M((.125, .84, -.6)), 'lamp')
    for dy, dz, r, mat in ((0, 0, .02, 'red'), (.05, -.03, .018, 'black'), (-.04, .03, .016, 'red')):
        pts = [F @ Vector((.12 + .02 * math.sin(math.pi * t), -.5 + dy + 1.28 * t, -.66 + dz - .3 * math.sin(math.pi * t))) for t in [i / 8 for i in range(9)]]
        for a, b in zip(pts, pts[1:]): tube(hull, a, b, r, mat, 6 if hi else 4)
    F = T1.fr(0, 2.62)
    hull.merge(box((.16, .42, .52), .012 if hi else 0), F @ M((.15, .5, 0)), 'plate')
    hull.merge(box((.02, .3, .38), 0), F @ M((.235, .5, 0)), 'dark')
    for dy, mat, r in ((.38, 'steel', .028), (.5, 'red', .02), (.62, 'steel', .028)):
        tube(hull, F @ Vector((.13, dy, -.26)), F @ Vector((.13, dy, -2.12)), r, mat, 8 if hi else 5)
        if hi:
            for z in (-.7, -1.4): hull.merge(box((.05, .06, .05), 0), F @ M((.13, dy, z)), 'dark')
    F = T2.fr(0, 5.12)
    hull.merge(box((.05, 1.72, .68), 0), F @ M((.02, 0, 0)), 'black')                                  # dark inside the viewport
    gl.merge(box((.03, 1.6, .56), 0), F @ M((.075, 0, 0)), 'viewport')
    hull.merge(box((.44, 1.96, .14), .015 if hi else 0), F @ M((.2, 0, .41), (0, .3, 0)), 'dark')       # visor hood
    hull.merge(box((.3, 1.9, .12), .015 if hi else 0), F @ M((.13, 0, -.37), (0, -.25, 0)), 'dark')    # sill
    for y in (.9, -.9): hull.merge(box((.36, .16, .84), .015 if hi else 0), F @ M((.16, y, 0)), 'dark')
    if hi: bolts(hull, [F @ Vector((.34, y, .5)) for y in (-.8, -.4, 0, .4, .8)], F.to_3x3() @ Vector((.3, 0, 1)))
    # ---------------------------------------------------------------- the porch and door (back), with the army's badge
    hull.merge(box((1.2, 2.25, .9), .02 if hi else 0), M((-3.1, 0, 0)), 'concrete')                    # its plinth
    hull.merge(box((.5, 1.6, .5), .015 if hi else 0), M((-3.95, 0, -.05)), 'concrete')                  # step
    hull.merge(slab(-3.6, -2.5, -1.02, 1.02, .45, 2.96, 0, 0, 0, .02 if hi else 0, 2), M(), 'armour')   # porch walls
    hull.merge(slab(-3.75, -2.5, -1.12, 1.12, 2.96, 3.16, .1, 0, .05, .015 if hi else 0, 2), M(), 'dark')   # its roof
    DX = -3.6
    for y in (.69, -.69): hull.merge(box((.2, .18, 2.32), .01 if hi else 0), M((DX - .08, y, .45 + 1.16)), 'dark')   # jambs
    for y in (.81, -.81): hull.merge(box((.02, .06, 2.2), 0), M((DX - .19, y, .45 + 1.1)), 'hazard')
    hull.merge(box((.2, 1.56, .22), .01 if hi else 0), M((DX - .08, 0, 2.66)), 'dark')                  # lintel
    hull.merge(box((.06, 1.2, 2.1), .008 if hi else 0), M((DX - .03, 0, .45 + 1.05)), 'plate')          # door leaf (2.1 m)
    for z in ((.85, 1.45, 2.2) if hi else (.85, 2.2)): hull.merge(box((.04, 1.1, .08), .005 if hi else 0), M((DX - .08, 0, z)), 'plate')
    shield = [(-.24, .3), (.24, .3), (.24, .02), (0, -.3), (-.24, .02)]
    hull.merge(prism_x([(-y, z) for y, z in shield], .035), M((DX - .1, 0, 1.62), (0, 0, math.pi)), 'team')   # the army's badge
    for s in (1, -1):                                                                                    # its chevron
        hull.merge(box((.02, .26, .06), 0), M((DX - .143, s * .08, 1.6), (s * .7, 0, 0)), 'dark')
    hull.merge(box((.02, .14, .14), 0), M((DX - .143, 0, 1.8), (math.pi / 4, 0, 0)), 'dark')            # a star-point over it
    tube(hull, (DX - .1, -.42, 1.3), (DX - .16, -.42, 1.3), .03, 'steel', 8)                             # handle
    if hi:
        tube(hull, (DX - .16, -.42, 1.24), (DX - .16, -.42, 1.36), .02, 'steel', 8)
        for z in (.75, 2.25): hull.merge(cyl(.045, .2, 10), M((DX - .06, .62, z)), 'dark')               # hinges
    hull.merge(box((.18, .3, .14), .01 if hi else 0), M((DX - .1, 0, 2.86)), 'dark'); hull.merge(box((.02, .22, .08), 0), M((DX - .2, 0, 2.85)), 'lamp')
    for y in (1.75, 2.15): hull.merge(box((.6, .4, .42), .02 if hi else 0), M((-3.55, y, -.05 + .21 + (.0 if y < 2 else 0)), (0, 0, .2 * (y - 1.9))), 'olive')
    # ---------------------------------------------------------------- the roof: ring, hatch, searchlight, a vent
    hull.merge(cyl(1.1, .14, 40 if hi else 18), M((0, 0, ZDECK + .06)), 'dark')
    hx, hy = HATCH
    hull.merge(cyl(.47, .02, 28 if hi else 14), M((hx, hy, ZDECK + .01)), 'hazard')
    hull.merge(cyl(.42, .16, 28 if hi else 14), M((hx, hy, ZDECK + .08)), 'dark')
    hull.merge(cyl(.41, .07, 28 if hi else 14, bev=.015 if hi else 0, segs=2), M((hx, hy, ZDECK + .195)), 'armour')
    hull.merge(box((.18, .5, .12), .01 if hi else 0), M((hx - .46, hy, ZDECK + .19)), 'dark')            # hinge
    tube(hull, (hx + .2, hy - .1, ZDECK + .24), (hx + .2, hy + .1, ZDECK + .24), .02, 'steel', 6)          # handle
    sx, sy = -1.55, -1.5
    tube(hull, (sx, sy, 8.27), (sx, sy, 8.95), .045, 'dark', 8)
    hull.merge(cyl(.17, .32, 18 if hi else 10), M((sx + .05, sy - .05, 9.05), (0, math.pi / 2, -math.pi / 4)), 'dark')
    hull.merge(cyl(.14, .02, 18 if hi else 10), M((sx + .17, sy - .17, 9.05), (0, math.pi / 2, -math.pi / 4)), 'lamp')
    hull.merge(cyl(.12, .3, 12 if hi else 8), M((-1.5, .1, ZDECK + .15)), 'dark'); hull.merge(cyl(.18, .06, 12 if hi else 8), M((-1.5, .1, ZDECK + .33)), 'dark')
    hull.merge(box((.6, .4, .35), .02 if hi else 0), M((.3, 1.75, ZDECK + .175), (0, 0, .4)), 'olive')
    # ---------------------------------------------------------------- the sandbag ring, the barriers, the wire
    bag_ring(hull, hi, rnd)
    for a in (math.radians(156), -math.radians(156)):                                                    # barriers closing the ring's ends
        hull.merge(jersey(2.2, hi), M((math.cos(a) * 4.6, math.sin(a) * 4.6, 0), (0, 0, a + math.pi / 2)), 'concrete')
    hull.merge(jersey(2.6, hi), M((-5.25, 0, 0), (0, 0, math.pi / 2)), 'concrete')                       # blast wall before the door
    for a in (math.radians(156), -math.radians(156)):
        c, s_ = math.cos(a), math.sin(a); t = Vector((-s_, c, 0))
        p = Vector((c * 4.6, s_ * 4.6, .81)); coil(wire, [p - t * 1.05, p + t * 1.05], .2, .2, .012 if hi else .024, hi)
    arc = [Vector((math.cos(a) * 5.05, math.sin(a) * 5.05, 0)) for a in [math.radians(-62 + 124 * i / 10) for i in range(11)]]
    coil(wire, arc, .3, .24, .012 if hi else .024, hi)
    for i in range(6):                                                                                   # pickets
        a = math.radians(-60 + 24 * i); p = (math.cos(a) * 5.05, math.sin(a) * 5.05)
        hull.merge(box((.05, .05, 1.05), 0), M((p[0], p[1], .3), (0, 0, a)), 'dark')
    # ---------------------------------------------------------------- the turret (traverses) and the rotary cannon (spins)
    tur.merge(cyl(1.0, .12, 40 if hi else 18), M((0, 0, PIV_Z + .06)), 'steel')
    tur.merge(slab(-1.05, 1.0, -.86, .86, 8.1, 9.3, .15, .5, .2, .03 if hi else 0, 2), M(), 'tarmour')
    tur.merge(cyl(.34, .86, 24 if hi else 12), M((.74, 0, GZ), (math.pi / 2, 0, 0)), 'dark')            # mantlet
    tur.merge(box((.52, .44, .38), .02 if hi else 0), M((1.02, 0, GZ)), 'dark')                          # the gun's cradle
    tur.merge(box((1.25, .08, .62), .015 if hi else 0), M((-.1, -.94, 8.55), (-.18, 0, 0)), 'tarmour')    # side skirt
    tur.merge(cyl(.36, .46, 24 if hi else 12), M((-.25, 1.08, 8.62), (math.pi / 2, 0, 0)), 'olive')     # ammunition drum
    for y in (.84, 1.32): tur.merge(cyl(.38, .05, 24 if hi else 12), M((-.25, y, 8.62), (math.pi / 2, 0, 0)), 'dark')
    for a, b in (((-.05, .92, 8.78), (.35, .74, 8.86)), ((.35, .74, 8.86), (.82, .28, 8.88))): tube(tur, a, b, .075, 'dark', 8 if hi else 6)   # feed chute
    tur.merge(box((.55, .44, .32), .02 if hi else 0), M((.12, -.32, 9.45)), 'dark')                       # sensor head
    for y, r in ((-.24, .08), (-.4, .05)): tur.merge(cyl(r, .06, 14 if hi else 8), M((.41, y, 9.47), (0, math.pi / 2, 0)), 'taillamp')
    tur.merge(cyl(.22, .08, 18 if hi else 10), M((-.1, .36, 9.33)), 'dark')                               # periscope hatch
    tur.merge(box((.55, 1.05, .03), 0), M((-.6, 0, 9.31)), 'team')                                       # army colour on the roof
    tur.merge(cyl(.06, .1, 8), M((-.82, .5, 9.34)), 'dark'); tube(tur, (-.82, .5, 9.35), (-.82, .5, 10.46), .018, 'black', 6)   # antenna (10.5 m)
    tur.merge(sphere(.035, 8, 6), M((-.82, .5, 10.47)), 'black')
    if hi:
        bolts(tur, [(x, .86 - .2 * .1, 8.25) for x in (-.8, -.4, 0, .4)], (0, 1, 0)); bolts(tur, [(x, -.99, 8.75) for x in (-.6, -.2, .2)], (0, -1, 0))
    gun.merge(cyl(.2, .26, 20 if hi else 10), M((GX0 + .12, 0, GZ), (0, math.pi / 2, 0)), 'dark')
    for i in range(6):
        p = math.pi / 3 * i; y, z = math.cos(p) * GR, GZ + math.sin(p) * GR
        tube(gun, (GX0 + .2, y, z), (GX1, y, z), .042, 'black', 8 if hi else 6)
    for x in (2.1, 2.92): gun.merge(cyl(.2, .07, 20 if hi else 10), M((x, 0, GZ), (0, math.pi / 2, 0)), 'dark')
    tube(gun, (GX0 + .2, 0, GZ), (2.98, 0, GZ), .045, 'steel', 8 if hi else 6)
    return [hull, tur, gun, gl, wire]

def pillbox_rig():
    k = 1.0
    muz = [gpos((GX1 + .02, math.cos(math.pi / 3 * i) * GR, GZ + math.sin(math.pi / 3 * i) * GR), k) for i in range(6)]
    return {'pivot': gpos((0, 0, PIV_Z), k), 'muz': muz, 'spin': [gpos((GX0, 0, GZ), k), [1.0, 0.0, 0.0]], 'guns': ['gunL'],
            'exhaust': gpos((-1.5, .1, ZDECK + .4), k), 'skirts': [], 'tracks': [], 'pods': [], 'recoil': .05, 'oneTex': True,
            'fixHull': 1, 'glass': 'glass', 'static': 1, 'scK': .8333}   # static: a building (no exhaust, building-sized damage smoke); drawn at half its real size (UNIT_SCALE x .8333) so its sandbag ring fits the plot

# ---------------------------------------------------------------- build, bake and export (through the Blender connection)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
def run():
    """build HI and LO, UV-pack the game model (the razor wire on a tiny shared patch of its own), bake the 2048 atlas
       (colour, mask, normal, AO), then write out/pillbox.json: hull (with the wire), turret, gunL, glass, hullL, turretL, rig"""
    for n in ('pillbox_c', 'pillbox_m', 'pillbox_n', 'pillbox_ao'):
        im = bpy.data.images.get(n)
        if im: bpy.data.images.remove(im)
    prep_mats()
    out = build('pillbox', pillbox); hi, lo = out['hi'], out['lo']; by = {o['grp']: o for o in lo}
    remap(hi + lo)
    vl = bpy.data.scenes[V.SCN].view_layers[0]
    main = [o for o in lo if o['grp'] != 'wire']; wire = by['wire']
    uv_pack(main, margin=.0025)   # (v2) tighter: ~1000 small islands, so the margin was costing most of the atlas
    for o in main:
        for l in o.data.uv_layers.active.data: l.uv = (l.uv[0] * .985, l.uv[1] * .985)
    if not wire.data.uv_layers: wire.data.uv_layers.new(name='UVMap')
    uvw = wire.data.uv_layers.active.data; c4 = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for p in wire.data.polygons:
        for i, li in enumerate(p.loop_indices):
            u, v = c4[i % 4]; uvw[li].uv = (.989 + u * .009, .002 + v * .009)
    steps, run_, save, imgs = bake_queue('pillbox', lo, hi, res=2048, outdir=OUT)
    # (v2) the weathering's ingredients, baked on the game model itself (see weather): pillbox_w / _z / _z2 / _on.png
    sc = bpy.data.scenes[V.SCN]; ing = {k: new_img('pillbox_' + k, 2048, False) for k in ('w', 'z', 'z2', 'on')}
    k = max(i for i, st in enumerate(steps) if st[0] == 'c') + 1
    steps[k:k] = [('ing', key, mode, o, i == 0) for key, mode in (('w', 4), ('z', 5), ('z2', 6), ('on', 7)) for i, o in enumerate(lo)]
    def run2(st):
        if st[0] != 'ing': return run_(st)
        _, key, mode, o, first = st
        for x in sc.objects:
            if x.type == 'MESH': x.hide_render = x is not o
        set_mode(mode); set_target(ing[key]); sc.cycles.samples = 4; select([o], o); w, a, r = view3d()
        with bpy.context.temp_override(window=w, area=a, region=r, active_object=o, selected_objects=[o], object=o):
            bpy.ops.object.bake(type='EMIT', use_selected_to_active=False, use_clear=first, margin=10, target='IMAGE_TEXTURES')
    def after():
        set_mode(0)
        for key, im in ing.items(): im.filepath_raw = os.path.join(OUT, 'pillbox_' + key + '.png'); im.file_format = 'PNG'; im.save()
        save(); preview_baked('pillbox', lo, imgs)
        lod = coll('PILLBOX_LOD', coll('PILLBOX'), clear=True)
        hx = join([by['hull'], wire], 'hullX', lod)
        hL = join([by['hull']], 'hullL', lod, ratio=.4); tL = join([by['turret'], by['gunL']], 'turretL', lod, ratio=.6)
        parts = {'hull': export_part(hx)}
        for n in ('turret', 'gunL', 'glass'): parts[n] = export_part(by[n])
        parts['hullL'] = export_part(hL); parts['turretL'] = export_part(tL)
        json.dump({'tex': 'pillbox', 'parts': parts, 'rig': pillbox_rig()}, open(os.path.join(OUT, 'pillbox.json'), 'w'), separators=(',', ':'))
        for o in (hx, hL, tL): o.hide_set(True, view_layer=vl); o.hide_render = True
        log('pillbox exported', {k: v['n'] for k, v in parts.items()})
    start_queue('pillbox', steps, run2, after)
    return out

def look(which, name, az, el=16, dist=22, target=(0, 0, 4.6), samples=64):
    """a still of the HI model or the baked game model (LO) in the studio, the viewport lit amber"""
    vl = bpy.data.scenes[V.SCN].view_layers[0]; hi = list(bpy.data.collections['PILLBOX_HI'].objects); lo = list(bpy.data.collections['PILLBOX_LO'].objects)
    show_, hide_ = (hi, lo) if which == 'hi' else (lo, hi)
    t = bpy.data.materials.get('pbx_team')   # (stills only: the army band in a Dawgs olive; the bake keeps the kit's grey, the game tints it)
    if t and which == 'hi': [x for x in t.node_tree.nodes if x.type == 'RGB'][0].outputs[0].default_value = (.075, .1, .035, 1)
    for o in hide_: o.hide_render = True; o.hide_set(True, view_layer=vl)
    for o in show_: o.hide_render = False; o.hide_set(False, view_layer=vl)
    m = bpy.data.materials.get('pbx_glass_preview') or bpy.data.materials.new('pbx_glass_preview'); m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (1, .42, .06, 1); bs.inputs['Roughness'].default_value = .2
    bs.inputs['Transmission Weight'].default_value = 0; bs.inputs['Emission Color'].default_value = (1, .4, .05, 1); bs.inputs['Emission Strength'].default_value = 2.2
    g = [o for o in show_ if o['grp'] == 'glass'][0]; g.data.materials.clear(); g.data.materials.append(m)
    cam = studio(target, dist); aim(cam, target, dist, az, el)
    render_live(os.path.join(OUT, name + '.png'), res=(1400, 1400), samples=samples)
