# Dawgs Uprising: the Heavy Anti-Air Vehicle (unit 'sam'), v5 (2026-11-28): modelled from Andrew's concept (the 3/4 render and
# the front / rear / side / top sheet) as real geometry, not the sheet's outlines with its art projected on (v4 looked painted on
# and square). An 8x8 armoured truck: a faceted, chamfered cab (sloped brow, slit windscreen in a frame, framed side windows,
# raised door plates, louvred grille nose, recessed lamp clusters, mirrors on arms, a heavy bumper with tow shackles), the
# chassis (frame rails, axles, springs, tanks, exhaust stack), a slewing mount on a toothed turntable carrying the 4-tube
# launcher (chamfered box, raised side panels, recessed tube mouths with the missiles' noses in them, elevation gear discs on
# the trunnion) and the radar mast behind it (drum, sensor head with its camera, two array panels), and the four stabiliser legs.
# Parts for the game: hull, w0..w7 (each wheel on its own spring), turret (slews), gun (elevates on the trunnion), radar (turns
# on its mast), leg0..3 (fold up against the deck sides to drive); hullL / turretL for far away.
# Blender axes, metres: X forward, Y left, Z up. HIGH model: every bolt, louvre and tread block; GAME model: the same shapes with
# the small stuff left to the bake.
from vk2lib import *
from vk2lib import _bev
import vk2lib as V

# ---------------------------------------------------------------- layout (from the sheet: 6.85 m long, 2.5 m wide, 4.3 m high)
WX = (2.244, 1.131, -1.193, -2.342); WZ, WR, WY, WW = .5, .5, 1.05, .46      # axles (x), wheel centre height, radius, track, width
PIV = -1.7                                     # the mount's slewing axis (x)
TX, TZ = -1.45, 2.58                           # the launcher's trunnion
EL0 = math.radians(27)                         # the launcher is modelled raised this far
RX = -2.76                                     # the radar mast's axis (x)
LEGS = [(.53, 1), (.53, -1), (-3.18, 1), (-3.18, -1)]; HINGE = (.96, 1.37); PAD = (1.99, .07); FOLD = math.radians(125)
ZB, ZR, WB, ZS, KT = 1.28, 2.87, 1.22, 2.12, .14 / .75     # cab floor, roof, half width; the sides lean in above ZS (KT per metre)
TUBES = [(.26, .27), (-.26, .27), (.26, .63), (-.26, .63)]  # the launcher's tubes (y, v) in its own frame
LM = Matrix.Translation((TX, 0, TZ)) @ Matrix.Rotation(-EL0, 4, 'Y')   # launcher frame (x along the tubes, z up off them) -> model

# ---------------------------------------------------------------- helpers
def offset2(poly, d):
    """a 2D polygon grown outward by d (mitred corners); either winding"""
    A = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    sg = 1 if A > 0 else -1; out = []; n = len(poly)
    for i in range(n):
        p0, p1, p2 = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % n])
        e1 = (p1 - p0).normalized(); e2 = (p2 - p1).normalized()
        n1 = Vector((e1.y, -e1.x)) * sg; n2 = Vector((e2.y, -e2.x)) * sg; m = n1 + n2
        k = d / max(.3, (1 + n1.dot(n2))) ; out.append(tuple(p1 + m * k))
    return out

def rrect(w, h, r, k=3, cx=0.0, cy=0.0):
    """a rounded rectangle (w x h, corner radius r, k steps per corner) round (cx, cy)"""
    pts = []
    for qx, qy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        ox, oy = cx + qx * (w / 2 - r), cy + qy * (h / 2 - r)
        for i in range(k + 1):
            a = math.radians(a0 + 90 * i / k); pts.append((ox + math.cos(a) * r, oy + math.sin(a) * r))
    return pts

class Pl:
    """a plane in the model: point(a, b, d) = o + a*ea + b*eb + d*n (n its outward normal)"""
    def __init__(s, o, ea, eb, n): s.o, s.a, s.b, s.n = Vector(o), Vector(ea), Vector(eb), Vector(n).normalized()
    def p(s, a, b, d=0.0): return s.o + s.a * a + s.b * b + s.n * d

def _close(bm, A, B):
    bm.faces.new(A); bm.faces.new(B[::-1]); k = len(A)
    for i in range(k):
        j = (i + 1) % k; bm.faces.new([A[i], A[j], B[j], B[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

def slab2(P, pl, poly, d0, d1, mat, bev=0.0, S=1, Mx=None):
    """a plate: a 2D outline on a plane, from depth d0 to d1 off it"""
    bm = bmesh.new(); A = [bm.verts.new(pl.p(a, b, d0)) for a, b in poly]; B = [bm.verts.new(pl.p(a, b, d1)) for a, b in poly]
    _close(bm, A, B); _bev(bm, bev, S); P.merge(bm, Mx or M(), mat)

def ring2(P, pl, poly, w, d0, d1, mat, Mx=None):
    """a frame w wide round a 2D outline on a plane, from depth d0 to d1"""
    out = offset2(poly, w); bm = bmesh.new(); k = len(poly)
    Ai = [bm.verts.new(pl.p(a, b, d0)) for a, b in poly]; Bi = [bm.verts.new(pl.p(a, b, d1)) for a, b in poly]
    Ao = [bm.verts.new(pl.p(a, b, d0)) for a, b in out]; Bo = [bm.verts.new(pl.p(a, b, d1)) for a, b in out]
    for i in range(k):
        j = (i + 1) % k
        for f in ([Bi[i], Bi[j], Bo[j], Bo[i]], [Ai[i], Ao[i], Ao[j], Ai[j]], [Ao[i], Ao[j], Bo[j], Bo[i]], [Ai[i], Bi[i], Bi[j], Ai[j]]): bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); P.merge(bm, Mx or M(), mat)

def prism(poly, axis, a0, a1, bev=0.0, S=1):
    """a closed solid: a polygon across an axis ('x': (y, z) points, 'y': (x, z), 'z': (x, y)) extruded from a0 to a1"""
    def Q(p, t): return (t, p[0], p[1]) if axis == 'x' else (p[0], t, p[1]) if axis == 'y' else (p[0], p[1], t)
    bm = bmesh.new(); A = [bm.verts.new(Q(p, a0)) for p in poly]; B = [bm.verts.new(Q(p, a1)) for p in poly]
    _close(bm, A, B); _bev(bm, bev, S); return bm

def place(n, up=(0, 0, 1)):
    n = Vector(n).normalized(); up = Vector(up); v = (up - n * up.dot(n)).normalized(); u = v.cross(n)
    return Matrix((u, v, n)).transposed().to_4x4()

def stick(P, bm, p, n, mat, lift=0.0, up=(0, 0, 1), Mx=None):
    """a primitive built round the origin (z out of the surface) put on a surface at p facing n"""
    P.merge(bm, (Mx or Matrix()) @ Matrix.Translation(Vector(p)) @ place(n, up) @ Matrix.Translation((0, 0, lift)), mat)

def cylx(r, h, n, r2=None, bev=0.0, S=1):   # a cylinder along X / Y (cyl() is along Z)
    bm = cyl(r, h, n, r2, bev, S); bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y')); return bm
def cyly(r, h, n, r2=None, bev=0.0, S=1):
    bm = cyl(r, h, n, r2, bev, S); bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X')); return bm

def lathe_ax(profile, n, axis):
    """lathe() round Z turned onto X or Y (+h along the axis)"""
    bm = lathe(profile, n)
    if axis == 'x': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    elif axis == 'y': bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'))
    return bm

def ringpath(P, c, r, rt, n, mat, plane='xz', a0=0.0, a1=math.tau, k=6):
    """a ring (or arc) of tube, centre c, radius r, tube radius rt"""
    c = Vector(c); pts = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; ca, sa = math.cos(a) * r, math.sin(a) * r
        pts.append(c + (Vector((ca, 0, sa)) if plane == 'xz' else Vector((0, ca, sa)) if plane == 'yz' else Vector((ca, sa, 0))))
    for p, q in zip(pts, pts[1:]): tube(P, p, q, rt, mat, k)

def louvres(P, pl, a0, a1, b0, b1, k, mat='paint', deep='black', th=.02, tilt=.5, hi=True):
    """a louvred vent on a plane: a dark recess, k slats across it, a frame round it"""
    slab2(P, pl, [(a0, b0), (a1, b0), (a1, b1), (a0, b1)], -.002, .004, deep)
    pitch = (b1 - b0) / k
    for i in range(k):
        b = b0 + pitch * (i + .5)
        m = Matrix.Translation(pl.p((a0 + a1) / 2, b, .012)) @ Matrix((pl.a.normalized(), pl.b.normalized(), pl.n)).transposed().to_4x4() @ Matrix.Rotation(tilt, 4, 'X')
        P.merge(box((abs(a1 - a0) - .01, pitch * 1.05, th), .003 if hi else 0), m, mat)
    if hi: ring2(P, pl, [(a0, b0), (a1, b0), (a1, b1), (a0, b1)], .025, -.002, .02, mat)

def bolt_row(P, pl, pts, d=0.0, r=.013, mat='metal'):
    bolts(P, [pl.p(a, b, d) for a, b in pts], pl.n, mat, r, .012)

def edge_bolts(P, pl, a0, a1, b0, b1, step, d, inset=.035, r=.012, mat='metal'):
    pts = []
    na = max(1, int(abs(a1 - a0) / step)); nb = max(1, int(abs(b1 - b0) / step))
    for i in range(na + 1):
        a = a0 + (a1 - a0) * i / na
        pts += [(a + (inset if i == 0 else -inset if i == na else 0) * math.copysign(1, a1 - a0), b0 + inset * math.copysign(1, b1 - b0)),
                (a + (inset if i == 0 else -inset if i == na else 0) * math.copysign(1, a1 - a0), b1 - inset * math.copysign(1, b1 - b0))]
    for j in range(1, nb):
        b = b0 + (b1 - b0) * j / nb; pts += [(a0 + inset * math.copysign(1, a1 - a0), b), (a1 - inset * math.copysign(1, a1 - a0), b)]
    bolt_row(P, pl, pts, d, r, mat)

# ---------------------------------------------------------------- paints: the Heavy AA's own weathered copies of the kit's (sam_<name>)
# Andrew (2026-11-28): "add some rust on it, similar to the pillbox": the pillbox's weathering (chips to bare steel along the edges,
# rust eating in from the edges and corners and running down the walls, faded patches, grime), on the concept's grey olive.
# Stills do it in the shader; for the game the bake takes the clean paint plus the ingredients and sam_weather.py mixes it in.
SAMPAL = {'paint': (.092, .098, .07)}      # the concept's grey olive
WEATHER = {'paint': dict(rust=.75, chips=1.0), 'dark': dict(rust=.5, chips=.6), 'plate': dict(rust=.45, chips=.8), 'team': dict(rust=.45, chips=.8),
           'olive': dict(rust=.25, chips=.5), 'steel': dict(rust=.6, chips=0), 'hazard': dict(rust=.3, chips=1.0), 'mesh': dict(rust=.6, chips=0),
           'black': dict(rust=.25, chips=.3), 'red': dict(rust=.3, chips=.9), 'metal': dict(rust=.4, chips=0)}
EDGE_AO = .015
def weather(m, rust=1.0, chips=1.0, stain=False, plain=False):
    """(from pillbox.py) a copy of a kit paint, weathered: chips, rust, streaks, faded patches, grime.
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
    e = ao(EDGE_AO, True); cr = ao(.28, False)   # (Heavy AA: a shorter edge reach, its armour is thin plates on the body)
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
    """fresh copies of the kit's paints for the Heavy AA (sam_<name>), weathered (or plain), added to the kit's slots"""
    for n in V.MATS:
        old = bpy.data.materials.get('sam_' + n)
        if old: bpy.data.materials.remove(old)
        m = V.mat_get(n).copy(); m.name = 'sam_' + n
        for r in [x for x in m.node_tree.nodes if x.type == 'RGB'][:1]: r.outputs[0].default_value = (*SAMPAL.get(n, V.PAL[n][0]), 1)
        V.xmat('sam_' + n, weather(m, **WEATHER.get(n, {'plain': True})))

def remap(objs):
    tab = {V.MI[n]: V.MI['sam_' + n] for n in V.MATS}
    for o in objs:
        for p in o.data.polygons: p.material_index = tab.get(p.material_index, p.material_index)

# ---------------------------------------------------------------- the cab
def cab_sec(wb, zt):
    c = .08 if zt > ZS + .1 else .06
    zs = min(ZS, zt - c - .02); wt = wb - KT * max(0.0, zt - c - ZS)
    return [(-wb, ZB), (wb, ZB), (wb, zs), (wt, zt - c), (wt - c, zt), (-(wt - c), zt), (-wt, zt - c), (-wb, zs)]
CAB = [(3.30, .98, 2.06), (3.16, WB, 2.28), (3.05, WB, 2.45), (2.82, WB, 2.76), (2.64, WB, ZR), (.74, WB, ZR)]

def side_pl(s, upper):
    if upper: return Pl((0, s * (WB + KT * ZS), 0), (1, 0, 0), (0, -s * KT, 1), (0, s, KT))
    return Pl((0, s * WB, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))

def cab(hull, hi, S):
    loft(hull, [(x, cab_sec(wb, zt)) for x, wb, zt in CAB], 'paint', .035 if hi else .028, S)
    FR = Pl((3.30, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    ws = Vector((-.23, 0, .31)).normalized(); WS = Pl((3.05, 0, 2.45), (0, 1, 0), ws, (.31, 0, .23))
    RF = Pl((0, 0, ZR), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    # ---- the front: lower panel down to the bumper, the louvred grille nose, the lamp clusters
    hull.merge(box((.22, 1.9, .2), .02 if hi else .012, S), M((3.19, 0, 1.2)), 'paint')
    nose = [(-.40, 1.40), (.40, 1.40), (.47, 1.95), (.38, 2.04), (-.38, 2.04), (-.47, 1.95)]
    hull.merge(prism(nose, 'x', 3.27, 3.36, .016 if hi else .01, S), M(), 'paint')
    NS = Pl((3.36, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    louvres(hull, NS, -.33, .33, 1.50, 1.94, 7, 'paint', 'black', .022, -.55, hi)
    for s in (1, -1):
        lamp = [(s * .56, 1.78), (s * .93, 1.75), (s * .97, 1.93), (s * .62, 1.96)]
        slab2(hull, FR, lamp, -.005, .035, 'black', .006 if hi else 0)
        slab2(hull, FR, offset2(lamp, -.025), .03, .042, 'lamp')
        if hi:
            for i in range(4): hull.merge(box((.01, .06, .018), .002), M((3.345, s * (.63 + i * .075), 1.86 + i * .005)), 'glass')   # LED cells
            ring2(hull, FR, lamp, .02, -.005, .045, 'dark')
        slab2(hull, FR, [(s * .62, 1.68), (s * .86, 1.67), (s * .86, 1.71), (s * .62, 1.72)], 0, .025, 'beacon')   # marker / indicator
        # the brow's creases: from the nose's shoulders up and out (raised strips)
        a = Vector((3.30, s * .47, 2.05)); b = Vector((3.08, s * .9, 2.42))
        tube(hull, a, b, .014 if hi else .012, 'paint', 6 if hi else 4)
    # ---- the windscreen: a slit of glass in a heavy frame on the sloped face, the visor over it
    wsp = [(-.86, .05), (.86, .05), (.86, .31), (-.86, .31)]
    slab2(hull, WS, wsp, -.004, .006, 'glass')
    ring2(hull, WS, wsp, .055, -.004, .034, 'paint')
    if hi:
        for y in (-.42, .42):   # wipers
            tube(hull, WS.p(y, .06, .04), WS.p(y + .16, .27, .04), .007, 'black', 6); hull.merge(cyl(.018, .03, 8), M(WS.p(y, .06, .035)), 'dark')
    vs = Vector((-.18, 0, .11)).normalized(); vn = Vector((.11, 0, .18)).normalized()
    stick(hull, box((.30, 2.06, .028), .008 if hi else 0), Vector((2.76, 0, 2.83)) + vs * -.02, vn, 'paint', .012, up=(0, 1, 0))
    # ---- the sides: raised door plates (the seams between them read as door shuts), framed windows, the sill, handles, mirrors
    for s in (1, -1):
        LO = side_pl(s, False); UP = side_pl(s, True)
        doors = [[(2.96, 1.38), (1.86, 1.38), (1.86, 2.08), (2.96, 2.08)], [(1.80, 1.38), (.84, 1.38), (.84, 2.08), (1.80, 2.08)]]
        for dp in doors:
            slab2(hull, LO, dp, -.004, .024, 'paint', .008 if hi else 0, S)
            if hi: edge_bolts(hull, LO, dp[0][0], dp[1][0], 1.38, 2.08, .16, .024, .03, .011)
        updoors = [[(2.62, 2.15), (1.86, 2.15), (1.86, 2.70), (2.62, 2.70)], [(1.80, 2.15), (.84, 2.15), (.84, 2.70), (1.80, 2.70)]]
        for dp in updoors: slab2(hull, UP, dp, -.004, .016, 'paint', .006 if hi else 0, S)
        wins = [[(2.60, 2.52), (2.56, 2.56), (1.98, 2.56), (1.98, 2.21), (2.60, 2.21)], [(1.62, 2.56), (.98, 2.56), (.98, 2.36), (1.62, 2.28)]]
        for wp in wins:
            slab2(hull, UP, wp, .012, .02, 'glass')
            ring2(hull, UP, wp, .045, .012, .046, 'paint')
        hull.merge(box((2.3, .05, .06), .012 if hi else 0, S), M((1.93, s * (WB + .02), 1.33)), 'paint')                 # sill / rub rail
        hull.merge(box((2.3, .04, .03), .006 if hi else 0), M((1.93, s * (WB + .02), 2.105)), 'paint')                  # belt crease
        # grab bar between the doors, door handles, hinges
        for z in (1.66, 2.02): tube(hull, (1.83, s * WB, z), (1.83, s * (WB + .07), z), .012, 'dark', 6 if hi else 4)
        tube(hull, (1.83, s * (WB + .07), 1.66), (1.83, s * (WB + .07), 2.02), .016, 'dark', 8 if hi else 5)
        for x in (2.08, 1.02):
            hull.merge(box((.16, .03, .045), .008 if hi else 0), M((x, s * (WB + .035), 1.9)), 'dark')
            if hi: hull.merge(box((.12, .006, .03), .003), M((x, s * (WB + .052), 1.9)), 'black')
        if hi:
            for x0 in (2.95, 1.79):
                for z in (1.52, 1.95): hull.merge(cyl(.022, .14, 10), M((x0, s * (WB + .035), z)), 'dark')
            edge_bolts(hull, UP, 2.62, 1.86, 2.15, 2.70, .2, .016, .03, .01); edge_bolts(hull, UP, 1.80, .84, 2.15, 2.70, .2, .016, .03, .01)
        # mirrors: two arms off the A-pillar, a big head and a small one under it, glass to the rear
        a0 = Vector((2.94, s * 1.12, 2.30)); a1 = Vector((2.96, s * 1.48, 2.36)); b0 = Vector((2.96, s * 1.15, 2.0)); b1 = Vector((2.96, s * 1.48, 2.1))
        tube(hull, a0, a1, .016, 'black', 8 if hi else 5); tube(hull, b0, b1, .014, 'black', 8 if hi else 5); tube(hull, a1, b1, .016, 'black', 8 if hi else 5)
        hull.merge(box((.09, .17, .40), .02 if hi else .01, S), M((2.96, s * 1.555, 2.33)), 'paint')
        hull.merge(box((.01, .13, .34), .003 if hi else 0), M((2.912, s * 1.555, 2.33)), 'glass')
        hull.merge(box((.08, .15, .12), .015 if hi else .008, S), M((2.96, s * 1.555, 2.06)), 'paint')
        hull.merge(box((.01, .11, .08), .002 if hi else 0), M((2.917, s * 1.555, 2.06)), 'glass')
    # ---- the roof: army-colour plate, hatch, vent, the air-con unit at the back, antennas, rails
    hull.merge(box((1.02, 1.6, .02), .004), M((1.97, 0, ZR + .01)), 'team')
    hx, hy = 1.2, -.05
    hull.merge(lathe([(0, ZR), (.29, ZR), (.29, ZR + .05), (.26, ZR + .07), (0, ZR + .07)], 32 if hi else 14), M((hx, hy, 0)), 'paint')
    hull.merge(lathe([(0, ZR + .07), (.24, ZR + .07), (.24, ZR + .10), (.21, ZR + .125), (0, ZR + .125)], 32 if hi else 14), M((hx, hy, 0)), 'paint')
    hull.merge(box((.08, .16, .05), .01 if hi else 0), M((hx - .27, hy, ZR + .1)), 'dark')                                # hinge
    tube(hull, (hx + .12, hy - .08, ZR + .13), (hx + .12, hy + .08, ZR + .13), .012, 'dark', 6 if hi else 4)
    if hi: bolts(hull, [(hx + .265 * math.cos(a), hy + .265 * math.sin(a), ZR + .06) for a in [i * math.tau / 14 for i in range(14)]], (0, 0, 1), 'metal', .01, .01)
    hull.merge(lathe([(0, ZR), (.15, ZR), (.15, ZR + .05), (.12, ZR + .1), (0, ZR + .11)], 20 if hi else 10), M((1.5, .58, 0)), 'paint')   # vent mushroom
    hull.merge(box((.54, 1.76, .09), .025 if hi else .015, S), M((1.03, 0, ZR + .045)), 'paint')                   # air-con unit
    AC = Pl((1.03, 0, ZR + .09), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    for y0 in (-.78, .12): louvres(hull, AC, -.2, .2, y0, y0 + .66, 6, 'paint', 'black', .014, .45, hi)
    for s in (1, -1):
        hull.merge(cyl(.04, .07, 12 if hi else 8), M((.84, s * .96, ZR + .125)), 'dark')                         # antenna bases
        hull.merge(cyl(.012, 1.25, 6 if hi else 4, r2=.006), M((.84, s * .96, ZR + .78)), 'black')               # whips
        if hi:
            for x0, x1 in ((2.5, 1.62),):   # roof rails
                for x in (x0, x1): tube(hull, (x, s * .86, ZR), (x, s * .86, ZR + .06), .012, 'dark', 6)
                tube(hull, (x0, s * .86, ZR + .06), (x1, s * .86, ZR + .06), .014, 'dark', 8)
    # ---- the rear wall of the cab
    BK = Pl((.74, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(hull, BK, [(-.8, 1.5), (.8, 1.5), (.8, 2.62), (-.8, 2.62)], -.002, .018, 'paint', .006 if hi else 0, S)
    slab2(hull, BK, [(-.42, 2.2), (.42, 2.2), (.42, 2.5), (-.42, 2.5)], .016, .022, 'glass')
    ring2(hull, BK, [(-.42, 2.2), (.42, 2.2), (.42, 2.5), (-.42, 2.5)], .04, .016, .04, 'paint')
    hull.merge(cyl(.075, .46, 16 if hi else 8), M((.64, .62, 1.78)), 'red'); hull.merge(cyl(.03, .06, 8), M((.64, .62, 2.04)), 'black')   # extinguisher
    for z in (1.6, 1.95): hull.merge(box((.06, .2, .03), .006 if hi else 0), M((.7, .62, z)), 'dark')
    for s in (1, -1):   # work lights at the back of the roof
        hull.merge(box((.1, .16, .1), .012 if hi else 0), M((.7, s * .75, ZR - .1)), 'dark'); hull.merge(box((.01, .13, .07), .002 if hi else 0), M((.645, s * .75, ZR - .1)), 'lamp')
    if hi:   # armour bolts round the front face and the brow
        bolt_row(hull, FR, [(y, z) for y in [-.86 + i * .1075 for i in range(17)] for z in (1.33,)] + [(y, 1.36) for y in ()], 0, .012)
        for s in (1, -1): bolt_row(hull, FR, [(s * .9, z) for z in (1.42, 1.55, 1.68, 1.82)], 0, .012)
    return FR

# ---------------------------------------------------------------- front bumper, steps, chassis, axles, tanks, deck, rear
def front_end(hull, hi, S):
    bp = [(3.22, .86), (3.42, .86), (3.47, .91), (3.47, 1.07), (3.43, 1.12), (3.22, 1.12)]
    hull.merge(prism(bp, 'y', -1.2, 1.2, .012 if hi else .008, S), M(), 'paint')
    for s in (1, -1):
        hull.merge(prism([(3.22, .86), (3.40, .86), (3.44, .95), (3.40, 1.12), (3.22, 1.12)], 'y', s * 1.2, s * 1.27, .01 if hi else 0, S), M(), 'paint')  # end caps
        hull.merge(box((.07, .1, .07), .01 if hi else 0), M((3.48, s * .42, .89)), 'dark')                                     # shackle lugs
        ringpath(hull, (3.50, s * .42, .80), .065, .018 if hi else .02, 14 if hi else 8, 'steel', 'yz', math.radians(-250), math.radians(70), 8 if hi else 5)
        tube(hull, (3.50, s * .42 - .07, .855), (3.50, s * .42 + .07, .855), .012, 'steel', 6 if hi else 4)                  # shackle pin
        for y, mt in ((.95, 'lamp'), (.80, 'beacon')):
            hull.merge(cylx(.045, .03, 16 if hi else 10), M((3.475, s * y, .99)), 'black')
            hull.merge(cylx(.034, .012, 16 if hi else 10), M((3.492, s * y, .99)), mt)
    hull.merge(box((.012, .34, .05), .003 if hi else 0), M((3.474, 0, .99)), 'black')                                      # fairlead slot
    sk = Vector((-.4, 0, -.2)); skL = sk.length                                                                              # skid plate under the bumper
    slab2(hull, Pl((3.40, 0, .86), (0, 1, 0), sk.normalized(), (.2, 0, -.4)), [(-.85, 0), (.85, 0), (.85, skL), (-.85, skL)], -.035, 0, 'dark')
    if hi: edge_bolts(hull, Pl((3.47, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0)), -1.14, 1.14, .91, 1.07, .19, 0, .025, .012)
    # the steps under the front doors (ahead of the front wheels)
    for s in (1, -1):
        for z in (.72, 1.0):
            hull.merge(box((.24, .2, .03), .006 if hi else 0), M((2.86, s * 1.08, z)), 'dark')
            if hi:
                for i in range(4): hull.merge(box((.2, .012, .012), 0), M((2.86, s * (1.0 + i * .05), z + .02)), 'steel')   # tread bars
        for x in (2.75, 2.97): hull.merge(box((.03, .05, .4), .005 if hi else 0), M((x, s * 1.08, .9)), 'dark')

def chassis(hull, hi, S):
    for s in (1, -1):
        hull.merge(box((6.6, .12, .3), .012 if hi else 0, S), M((-.05, s * .48, .96)), 'dark')                              # frame rails
        if hi: bolt_row(hull, Pl((0, s * .54, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(x, z) for x in [3.1 - i * .25 for i in range(26)] for z in (.86, 1.06)], 0, .011, 'dark')
    for x in (3.05, 1.7, .05, -1.75, -3.15): hull.merge(box((.12, .84, .2), .01 if hi else 0), M((x, 0, .96)), 'dark')     # cross members
    hull.merge(box((2.15, 1.9, .2), .02 if hi else 0, S), M((1.88, 0, 1.18)), 'dark')                                        # under the cab
    for i, x in enumerate(WX):
        hull.merge(cyly(.085, 1.56, 12 if hi else 8), M((x, 0, WZ)), 'dark')                                                 # axle
        hull.merge(lathe([(0, -.2), (.13, -.2), (.2, -.1), (.2, .1), (.13, .2), (0, .2)], 20 if hi else 10), M((x - .05, 0, WZ), (0, math.pi / 2, 0)), 'dark')  # diff
        tube(hull, (x - .05, 0, WZ), (x + (-.5 if i < 2 else .45), 0, WZ + .1), .045, 'dark', 8 if hi else 5)               # prop shaft stub
        for s in (1, -1):
            hull.merge(cyly(.16, .12, 16 if hi else 10), M((x, s * .74, WZ)), 'dark')                                       # hub reduction
            if hi:   # leaf spring pack, its U-bolts, a shock absorber
                for k in range(5): hull.merge(box((1.0 - k * .14, .08, .022), .004), M((x, s * .48, WZ + .11 + k * .024)), 'dark')
                for dx in (-.08, .08): tube(hull, (x + dx, s * .44, WZ + .06), (x + dx, s * .44, WZ + .24), .01, 'steel', 6); tube(hull, (x + dx, s * .52, WZ + .06), (x + dx, s * .52, WZ + .24), .01, 'steel', 6)
                tube(hull, (x + .22, s * .62, WZ + .02), (x + .32, s * .55, WZ + .38), .035, 'black', 8); tube(hull, (x + .27, s * .585, WZ + .2), (x + .33, s * .55, WZ + .42), .022, 'steel', 8)
            else: hull.merge(box((.9, .08, .1), 0), M((x, s * .48, WZ + .16)), 'dark')
    # mud flaps behind the last wheels
    for s in (1, -1): hull.merge(box((.02, .44, .48), .004 if hi else 0), M((-2.92, s * 1.05, .56)), 'rubber')

def wheel(P, c, hi):
    """a cross-country tyre (chunky staggered lugs) on a dished olive rim with a hub cap and 10 lug nuts, outer face away from the body"""
    n = 40 if hi else 16; r, w = WR, WW; so = 1 if c[1] >= 0 else -1
    T = Matrix.Translation(Vector(c)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    d = lambda r_, h: (r_, -so * h)     # h > 0 toward the outer face
    tyre = [d(r * .6, -w / 2 + .01), d(r * .82, -w / 2), d(r * .95, -w * .43), d(r * .985 if hi else r, -w * .32), d(r * .985 if hi else r, w * .32), d(r * .95, w * .43), d(r * .82, w / 2), d(r * .6, w / 2 - .01)]
    if hi: tyre = tyre[:3] + [d(r * .99, -w * .36), d(r * .985, -w * .2), d(r * .985, w * .2), d(r * .99, w * .36)] + tyre[-3:]
    P.merge(lathe(tyre, n, closed=True), T, 'rubber')
    ri = r * .6 * .995
    hub = [d(0, -w * .25), d(ri, -w * .25), d(ri, w * .38), d(ri * .93, w * .44), d(ri * .84, w * .36), d(ri * .52, w * .34), d(ri * .46, w * .42),
           d(ri * .36, w * .46), d(ri * .22, w * .48), d(0, w * .5)]
    P.merge(lathe(hub, n), T, 'paint')
    if hi:
        # tread: staggered chevron lugs round the crown, each wrapping onto the shoulder
        k = 30
        for i in range(k):
            a = i / k * math.tau
            for side in (-1, 1):
                off = (i % 2) * .5 / k * math.tau * 0 + (.5 / k * math.tau if side < 0 else 0)
                m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(a + off, 4, 'Y')
                P.merge(box((.075, w * .36, .028), .006, 2), m @ Matrix.Translation((0, side * w * .2, r - .002)) @ Matrix.Rotation(side * .32, 4, 'X') @ Matrix.Rotation(side * .35, 4, 'Z'), 'rubber')
                P.merge(box((.06, .05, .03), .006, 2), m @ Matrix.Translation((0, side * w * .44, r * .955)) @ Matrix.Rotation(side * .6, 4, 'X'), 'rubber')
        for i in range(10):   # lug nuts and the hub cap's bolts
            a = (i + .5) / 10 * math.tau; p = Vector(c) + Vector((math.cos(a) * ri * .69, so * w * .345, math.sin(a) * ri * .69))
            bolts(P, [p], (0, so, 0), 'metal', .02, .025)
        for i in range(6):
            a = i / 6 * math.tau; p = Vector(c) + Vector((math.cos(a) * ri * .28, so * w * .47, math.sin(a) * ri * .28))
            bolts(P, [p], (0, so, 0), 'metal', .011, .012)
        P.merge(cyly(.04, .05, 12), M((c[0], c[1] + so * w * .5, c[2])), 'steel')     # the tyre-inflation valve on the hub
        # sidewall: a raised ring of small blocks (the tyre's lettering band)
        for i in range(36):
            a = i / 36 * math.tau
            P.merge(box((.03, .006, .012), .002), Matrix.Translation(Vector(c) + Vector((math.cos(a) * r * .78, so * (w / 2 + .002), math.sin(a) * r * .78))) @ Matrix.Rotation(-a, 4, 'Y'), 'rubber')

def tanks(hull, hi, S):
    nn = 20 if hi else 12
    # left: a box fuel tank with an air tank over it
    hull.merge(box((.8, .46, .52), .035 if hi else .02, S), M((-.1, .88, .81)), 'paint')
    for x in (-.4, .2): hull.merge(box((.05, .48, .54), .006 if hi else 0), M((x, .88, .81)), 'dark')
    hull.merge(cyl(.06, .04, 12 if hi else 8), M((.05, .88, 1.09)), 'dark')
    hull.merge(lathe([(0, -.42), (.1, -.42), (.14, -.36), (.14, .36), (.1, .42), (0, .42)], nn), M((-.1, 1.0, 1.24), (0, math.pi / 2, 0)), 'paint')
    for x in (-.35, .15): hull.merge(lathe([(0, -.025), (.15, -.025), (.15, .025), (0, .025)], nn), M((x, 1.0, 1.24), (0, math.pi / 2, 0)), 'dark')
    # right: a round fuel tank and a battery box
    hull.merge(lathe([(0, -.44), (.17, -.44), (.25, -.38), (.25, .38), (.17, .44), (0, .44)], 24 if hi else 12), M((-.08, -.88, .84), (0, math.pi / 2, 0)), 'paint')
    for x in (-.36, .2): hull.merge(lathe([(0, -.025), (.26, -.025), (.26, .025), (0, .025)], 24 if hi else 12), M((x, -.88, .84), (0, math.pi / 2, 0)), 'dark')
    hull.merge(cyl(.05, .06, 12 if hi else 8), M((.1, -.88, 1.1)), 'dark')
    hull.merge(box((.56, .4, .22), .025 if hi else .012, S), M((-.12, -.9, 1.25)), 'paint')
    if hi:
        for x in (-.3, .06): hull.merge(box((.05, .03, .04), .005), M((x, -1.105, 1.28)), 'dark')   # latches
    # exhaust stack behind the cab (right), its heat shield and rain cap
    hull.merge(cyl(.065, 1.0, 16 if hi else 8), M((.6, -.55, 1.8)), 'dark')
    hull.merge(cyl(.09, .5, 20 if hi else 10, bev=.005 if hi else 0), M((.6, -.55, 1.9)), 'mesh' if hi else 'dark')
    hull.merge(cyl(.075, .08, 16 if hi else 8, r2=.06), M((.62, -.55, 2.31)), 'black')
    for z in (1.7, 2.15): tube(hull, (.6, -.55, z), (.74, -.55, z), .018, 'dark', 6 if hi else 4)
    # a stowage box on the front deck (left)
    hull.merge(box((.42, .38, .24), .02 if hi else .01, S), M((.36, .45, 1.42)), 'paint')
    if hi: hull.merge(box((.2, .02, .04), .005), M((.36, .65, 1.46)), 'dark')

def deck(hull, hi, S):
    hull.merge(box((2.78, 2.16, .16), .02 if hi else .012, S), M((-1.93, 0, 1.38)), 'paint')                     # rear deck (turntable base)
    hull.merge(box((1.3, 1.84, .06), .01 if hi else 0), M((.09, 0, 1.27)), 'dark')                                # walkway between cab and mount
    if hi:
        for i in range(12):
            for j in range(16): hull.merge(box((.05, .016, .008), 0), M((.7 - i * .105, -.84 + j * .112, 1.303), (0, 0, .7 if (i + j) % 2 else -.7)), 'dark')   # tread plate
    for s in (1, -1):
        hull.merge(prism([(-.5, 1.3), (-.72, .9), (-2.96, .9), (-3.1, 1.04), (-3.1, 1.3)], 'y', s * .7, s * .8, .01 if hi else 0, S), M(), 'dark')   # side frames
        hull.merge(box((.36, .28, .28), .02 if hi else .01, S), M((.53, s * .84, 1.38)), 'dark')                     # front leg brackets
        hull.merge(box((.36, .28, .28), .02 if hi else .01, S), M((-3.18, s * .84, 1.38)), 'dark')                   # rear leg brackets
        for x in (-.75, -2.0, -2.9):   # tie-down rings on the deck edge
            hull.merge(box((.06, .04, .05), .008 if hi else 0), M((x, s * 1.09, 1.4)), 'dark')
            if hi: ringpath(hull, (x, s * 1.11, 1.34), .035, .007, 10, 'steel', 'xz', math.radians(200), math.radians(340), 6)
        if hi: bolt_row(hull, Pl((0, s * 1.08, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(x, 1.38) for x in [-.65 - i * .2 for i in range(14)]], 0, .011)
    # the fixed toothed ring of the turntable
    hull.merge(lathe([(.98, 1.46), (1.12, 1.46), (1.12, 1.54), (.98, 1.54)], 48 if hi else 24, closed=True), M((PIV, 0, 0)), 'dark')
    if hi:
        for i in range(84):
            a = i / 84 * math.tau; hull.merge(box((.05, .028, .07), .004), Matrix.Translation((PIV + math.cos(a) * 1.13, math.sin(a) * 1.13, 1.5)) @ Matrix.Rotation(a, 4, 'Z'), 'steel')
    # rear: end plate, bumper, lamp clusters, hitch
    hull.merge(prism([(-.98, 1.12), (.98, 1.12), (1.1, 1.24), (1.1, 1.44), (1.0, 1.5), (-1.0, 1.5), (-1.1, 1.44), (-1.1, 1.24)], 'x', -3.42, -3.3, .02 if hi else .012, S), M(), 'paint')
    RP = Pl((-3.42, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    for y0, y1 in ((-.9, -.12), (.12, .9)): slab2(hull, RP, [(y0, 1.2), (y1, 1.2), (y1, 1.42), (y0, 1.42)], -.004, .02, 'paint', .006 if hi else 0, S)
    for s in (1, -1):   # work lights
        hull.merge(box((.06, .14, .09), .01 if hi else 0), M((-3.44, s * .98, 1.36)), 'dark'); hull.merge(box((.01, .11, .06), .002 if hi else 0), M((-3.475, s * .98, 1.36)), 'lamp')
    if hi: edge_bolts(hull, RP, -1.05, 1.05, 1.15, 1.47, .2, 0, .03, .011)
    hull.merge(box((.12, 2.24, .18), .015 if hi else .01, S), M((-3.4, 0, 1.01)), 'paint')
    for s in (1, -1):
        hull.merge(box((.02, .28, .12), .006 if hi else 0), M((-3.468, s * .7, 1.01)), 'black')
        for y, mt in ((.61, 'taillamp'), (.7, 'beacon'), (.79, 'lamp')): hull.merge(box((.012, .07, .07), .003 if hi else 0), M((-3.48, s * y, 1.01)), mt)
    hull.merge(box((.16, .3, .14), .015 if hi else 0), M((-3.48, 0, .86)), 'dark')
    hull.merge(lathe([(0, 0), (.05, 0), (.05, .1), (0, .1)], 12 if hi else 8), M((-3.6, 0, .8)), 'steel')
    if hi: ringpath(hull, (-3.62, 0, .93), .05, .015, 10, 'steel', 'xz', math.radians(-60), math.radians(200), 6)

# ---------------------------------------------------------------- the slewing mount (turret)
def mount(tur, hi, S):
    tur.merge(lathe([(.94, 1.54), (1.06, 1.54), (1.06, 1.6), (.94, 1.6)], 48 if hi else 24, closed=True), M((PIV, 0, 0)), 'steel')
    base = [(-.62, 1.60), (-.62, 1.84), (-.78, 2.02), (-3.04, 2.02), (-3.10, 1.96), (-3.10, 1.60)]
    tur.merge(prism(base, 'y', -.98, .98, .03 if hi else .02, S), M(), 'paint')
    for s in (1, -1):
        SP = Pl((0, s * .98, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        for a0, a1 in ((-.9, -1.9), (-2.0, -2.86)):
            pp = [(a0, 1.67), (a1, 1.67), (a1, 1.95), (a0, 1.95)]
            slab2(tur, SP, pp, -.004, .022, 'paint', .007 if hi else 0, S)
            tur.merge(box((.12, .03, .03), .006 if hi else 0), M(((a0 + a1) / 2, s * 1.015, 1.81)), 'dark')
            if hi: edge_bolts(tur, SP, a0, a1, 1.67, 1.95, .16, .022, .028, .01)
        slab2(tur, SP, [(-2.92, 1.64), (-3.06, 1.64), (-3.06, 1.98), (-2.92, 1.98)], -.004, .012, 'hazard')
        # the cradle cheeks round the trunnion, and their elevation drives
        ch = [(-.86, 2.02), (-.86, 2.45)] + [(TX + .6 * math.cos(math.radians(a)), TZ + .6 * math.sin(math.radians(a))) for a in range(25, 160, 13)] + [(-2.06, 2.45), (-2.06, 2.02)]
        tur.merge(prism(ch, 'y', s * .66, s * .8, .02 if hi else .012, S), M(), 'paint')
        tur.merge(cyly(.11, .14, 16 if hi else 10), M((-.98, s * .86, 2.16)), 'dark')                             # drive motor
        tur.merge(cyly(.08, .06, 16 if hi else 10), M((-.98, s * .955, 2.16)), 'steel')
        tur.merge(box((.3, .1, .14), .015 if hi else 0, S), M((-1.1, s * .85, 2.07)), 'dark')
        if hi:
            bolt_row(tur, Pl((0, s * .8, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(TX + .54 * math.cos(math.radians(a)), TZ + .54 * math.sin(math.radians(a))) for a in range(30, 160, 16)], 0, .011)
            tube(tur, (-1.95, s * .82, 2.06), (-1.95, s * .82, 2.4), .02, 'black', 6); tube(tur, (-1.95, s * .82, 2.4), (-1.75, s * .82, 2.55), .02, 'black', 6)   # cable
    # the radar pedestal behind the launcher, its vents and the equipment box at the back
    ped = [(-2.40, 2.02), (-2.40, 2.80), (-2.56, 3.00), (-3.04, 3.04), (-3.10, 2.98), (-3.10, 2.02)]
    tur.merge(prism(ped, 'y', -.56, .56, .03 if hi else .02, S), M(), 'paint')
    for s in (1, -1):
        PP = Pl((0, s * .56, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        louvres(tur, PP, -2.52, -2.98, 2.42, 2.86, 6, 'paint', 'black', .016, .5, hi)
        if hi: edge_bolts(tur, PP, -2.46, -3.04, 2.1, 2.34, .16, 0, .02, .01)
    tur.merge(box((.24, 1.68, .42), .025 if hi else .015, S), M((-3.08, 0, 2.23)), 'paint')
    BKp = Pl((-3.2, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    for y0, y1 in ((-.78, -.06), (.06, .78)):
        slab2(tur, BKp, [(y0, 2.08), (y1, 2.08), (y1, 2.38), (y0, 2.38)], -.004, .016, 'paint', .006 if hi else 0, S)
        tur.merge(box((.03, .14, .03), .006 if hi else 0), M((-3.22, (y0 + y1) / 2, 2.3)), 'dark')
    if hi:
        for z in (2.5, 2.65, 2.8): tube(tur, (-3.12, -.3, z), (-3.12, .3, z), .012, 'dark', 6)   # rungs on the pedestal's back
    tur.merge(lathe([(0, 3.04), (.26, 3.04), (.26, 3.1), (0, 3.1)], 32 if hi else 14), M((RX, 0, 0)), 'dark')   # radar turntable
    # satcom dish on the pedestal's front-right shoulder
    dn = Vector((.8, 0, .6)).normalized(); dp = Vector((-2.47, -.36, 2.98))
    tube(tur, dp - dn * .02, dp + dn * .12, .025, 'dark', 8 if hi else 5)
    stick(tur, lathe([(0, 0), (.15, .07), (.16, .085), (.15, .09), (0, .02)], 24 if hi else 12), dp + dn * .1, dn, 'paint', up=(0, 0, 1))
    stick(tur, cyl(.012, .14, 6), dp + dn * .2, dn, 'dark'); stick(tur, cyl(.025, .04, 8), dp + dn * .27, dn, 'dark')
    # army colour: stripes along the base's top edges
    for s in (1, -1): tur.merge(box((1.3, .12, .012), .003), M((-1.48, s * .88, 2.026)), 'team')

# ---------------------------------------------------------------- the launcher (gun): built in its own frame, then raised by EL0
def launcher(g, hi, S):
    L = lambda m: LM @ m
    octo = [(-.64, .10), (-.58, .04), (.58, .04), (.64, .10), (.64, .74), (.52, .86), (-.52, .86), (-.64, .74)]
    g.merge(prism(octo, 'x', -.30, 2.18, .016 if hi else .01, S), LM, 'paint')
    g.merge(prism([(-.25, -.28), (.95, -.28), (1.2, .06), (-.25, .06)], 'y', -.52, .52, .02 if hi else .012, S), LM, 'paint')   # cradle / belly
    g.merge(box((.12, 1.12, .7), .02 if hi else .01, S), L(M((-.36, 0, .45))), 'paint')                                   # rear cap
    if hi:
        for y in (-.4, 0, .4): g.merge(cylx(.025, .14, 10), L(M((-.36, y, .82))), 'dark')                                # its hinges
    # the front: a raised rim round the face, four tube mouths, the missiles' noses in them
    FC = Pl((2.18, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    ring2(g, FC, [(-.5, .1), (.5, .1), (.5, .8), (-.5, .8)], .1, -.01, .04, 'paint', Mx=LM)
    slab2(g, FC, [(-.5, .1), (.5, .1), (.5, .8), (-.5, .8)], -.01, .004, 'dark', Mx=LM)
    for y, v in TUBES:
        g.merge(lathe_ax([(.13, -.02), (.165, -.02), (.175, .035), (.16, .055), (.13, .055)], 32 if hi else 14, 'x'), L(M((2.18, y, v))), 'dark')
        g.merge(cylx(.131, .01, 24 if hi else 12), L(M((2.172, y, v))), 'black')
        g.merge(lathe_ax([(0, -.01), (.115, -.01), (.115, .03), (.08, .1), (.035, .17), (0, .2)], 32 if hi else 12, 'x'), L(M((2.18, y, v))), 'plate')
        if hi:
            g.merge(lathe_ax([(0, -.005), (.118, -.005), (.118, .006), (0, .006)], 32, 'x'), L(M((2.19, y, v))), 'red')        # the noses' band
            for k in range(4):   # the tube's frangible cover clips
                a = k * math.pi / 2 + math.pi / 4; g.merge(box((.03, .02, .02), .003), L(M((2.235, y + math.cos(a) * .15, v + math.sin(a) * .15))), 'steel')
    # the sides: two raised armour panels each, a cable duct under them; the top: army plate, hazard band, lifting eyes
    for s in (1, -1):
        SP = Pl((0, s * .64, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        for a0, a1 in ((.1, 1.04), (1.1, 2.06)):
            pp = [(a0, .16), (a1, .16), (a1, .68), (a0, .68)]
            slab2(g, SP, pp, -.004, .024, 'paint', .007 if hi else 0, S, Mx=LM)
        g.merge(box((1.9, .05, .06), .01 if hi else 0, S), L(M((1.05, s * .665, .11))), 'dark')
        if hi:
            for a0, a1 in ((.1, 1.04), (1.1, 2.06)):
                pts = [(a, b) for a in (a0 + .04, (a0 + a1) / 2, a1 - .04) for b in (.2, .64)]
                bolts(g, [LM @ SP.p(a, b, .024) for a, b in pts], (LM.to_3x3() @ SP.n), 'metal', .012, .012)
            g.merge(box((.3, .012, .1), .003), L(M((.55, s * .672, .5))), 'black')   # stencil plate
    TP = Pl((0, 0, .86), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    slab2(g, TP, [(.25, -.4), (1.95, -.4), (1.95, .4), (.25, .4)], -.002, .012, 'team', Mx=LM)
    slab2(g, TP, [(1.99, -.5), (2.14, -.5), (2.14, .5), (1.99, .5)], -.002, .01, 'hazard', Mx=LM)
    for u in (.15, 1.95):
        for y in (-.45, .45):
            g.merge(box((.06, .04, .05), .008 if hi else 0), L(M((u, y, .885))), 'dark')
            if hi: ringpath(g, LM @ Vector((u, y, .93)), .035, .008, 10, 'steel', 'xz', 0, math.pi, 6)
    # the trunnion shaft and the elevation gear discs on it (outside the cheeks)
    g.merge(cyly(.09, 1.68, 16 if hi else 10), LM, 'steel')
    for s in (1, -1):
        nT = 64 if hi else 28
        g.merge(lathe([(0, -.03), (.5, -.03), (.52, -.015), (.52, .015), (.5, .03), (0, .03)], nT), L(M((0, s * .85, 0), (math.pi / 2, 0, 0))), 'paint')
        g.merge(lathe([(0, 0), (.2, 0), (.19, .04), (.14, .08), (0, .09)], 24 if hi else 12), L(M((0, s * .88, 0), (-s * math.pi / 2, 0, 0))), 'dark')
        if hi:
            for i in range(56):   # teeth
                a = i / 56 * math.tau; g.merge(box((.036, .06, .03), .004), L(Matrix.Translation((math.cos(a) * .535, s * .85, math.sin(a) * .535)) @ Matrix.Rotation(-a, 4, 'Y')), 'steel')
            for i in range(6):    # ribs
                a = i / 6 * math.tau + .26; m_, ln = M_along(Vector((math.cos(a) * .2, s * .885, math.sin(a) * .2)), Vector((math.cos(a) * .45, s * .885, math.sin(a) * .45)))
                g.merge(box((.04, .03, ln), .006), LM @ m_, 'paint')
            bolts(g, [LM @ Vector((math.cos(a) * .3, s * .883, math.sin(a) * .3)) for a in [i * math.tau / 12 for i in range(12)]], (LM.to_3x3() @ Vector((0, s, 0))), 'metal', .012, .012)

# ---------------------------------------------------------------- the radar
def radar(r, hi, S):
    n = 24 if hi else 12
    r.merge(cyl(.15, .08, n), M((RX, 0, 3.14)), 'dark')
    r.merge(cyl(.1, .36, n), M((RX, 0, 3.3)), 'paint')
    r.merge(box((.34, .66, .06), .012 if hi else 0, S), M((RX, 0, 3.47)), 'paint')                                       # yoke
    for s in (1, -1): r.merge(box((.2, .06, .3), .012 if hi else 0, S), M((RX, s * .3, 3.62)), 'paint')
    r.merge(cyly(.19, .46, 28 if hi else 14), M((RX, 0, 3.64)), 'paint')                                                   # the drum
    for s in (1, -1):
        r.merge(cyly(.14, .03, 24 if hi else 12), M((RX, s * .245, 3.64)), 'dark')
        if hi: bolts(r, [(RX + math.cos(a) * .165, s * .232, 3.64 + math.sin(a) * .165) for a in [i * math.tau / 10 for i in range(10)]], (0, s, 0), 'metal', .01, .01)
        # IFF panels on stalks off the drum's ends
        tube(r, (RX, s * .26, 3.64), (RX, s * .36, 3.55), .02, 'dark', 6 if hi else 4)
        r.merge(box((.05, .28, .17), .012 if hi else 0, S), M((RX - .02, s * .48, 3.52)), 'plate')
    # the sensor head: a box with its camera window to the front, a dome on top
    r.merge(box((.36, .40, .36), .03 if hi else .02, S), M((RX + .02, 0, 3.99)), 'paint')
    HF = Pl((RX + .2, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    slab2(r, HF, rrect(.26, .16, .03, 2, 0, 4.06), -.004, .02, 'dark', .004 if hi else 0)
    for y, rr in ((-.05, .055), (.07, .035)):
        r.merge(cylx(rr + .012, .03, 20 if hi else 10), M((RX + .225, y, 4.06)), 'black')
        r.merge(cylx(rr, .012, 20 if hi else 10), M((RX + .243, y, 4.06)), 'glass')
    r.merge(lathe([(0, 0), (.11, 0), (.105, .04), (.08, .08), (.04, .105), (0, .11)], n), M((RX - .02, 0, 4.17)), 'paint')
    if hi:
        for s in (1, -1): louvres(r, Pl((0, s * .2, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), RX - .1, RX + .1, 3.88, 4.08, 4, 'paint', 'black', .01, .5, hi)
    # the two array panels ("ears"): rounded slabs swept back a little, on arms off the head's sides
    for s in (1, -1):
        c = Vector((RX - .1, s * .61, 4.11)); rot = Matrix.Rotation(-s * math.radians(14), 4, 'Z')
        mk = Matrix.Translation(c) @ rot
        r.merge(prism(rrect(.58, .37, .07, 3 if hi else 2), 'x', -.04, .04, .012 if hi else 0, S), mk, 'paint')
        r.merge(prism(rrect(.5, .29, .05, 3 if hi else 2), 'x', .03, .048, 0), mk, 'dark')               # the array face (front)
        if hi:
            for i in range(8):
                for j in range(5): r.merge(box((.006, .05, .046), .002), mk @ Matrix.Translation((.05, -.21 + i * .06, -.12 + j * .06)), 'plate')
            bolts(r, [mk @ Vector((-.04, a, b)) for a, b in rrect(.5, .29, .05, 1)], (rot.to_3x3() @ Vector((-1, 0, 0))), 'metal', .01, .01)
        tube(r, Vector((RX + .02, s * .2, 4.06)), c + rot.to_3x3() @ Vector((-.04, -s * .18, -.05)), .028, 'dark', 8 if hi else 5)
        tube(r, Vector((RX + .02, s * .2, 3.92)), c + rot.to_3x3() @ Vector((-.04, -s * .05, -.15)), .02, 'dark', 8 if hi else 5)

# ---------------------------------------------------------------- the stabiliser legs (each its own part: folds on its hinge)
def leg(P, x, s, hi, S):
    h = Vector((x, s * HINGE[0], HINGE[1])); p = Vector((x, s * PAD[0], PAD[1] + .14)); d = (p - h); Ln = d.length; d.normalize()
    up = Vector((0, -d.z * s, d.y * s)) * s   # perpendicular to the strut, upward
    if up.z < 0: up = -up
    P.merge(cylx(.1, .3, 16 if hi else 10), M(h), 'dark')                                                           # knuckle
    def beam(a, b, w, mat, bev):
        m_, ln = M_along(h + d * a, h + d * b); P.merge(box((w, w, ln), bev, S), m_, mat)
    beam(.08, Ln * .64, .2, 'paint', .018 if hi else .01)
    beam(Ln * .54, Ln * .62, .215, 'hazard', .006 if hi else 0)
    beam(Ln * .6, Ln * .93, .14, 'steel', .01 if hi else 0)
    tube(P, h + d * .2 + up * .15, h + d * (Ln * .5) + up * .13, .055, 'dark', 12 if hi else 8)                         # ram barrel
    tube(P, h + d * (Ln * .48) + up * .13, h + d * (Ln * .7) + up * .09, .03, 'steel', 10 if hi else 6)               # rod
    P.merge(box((.08, .08, .08), .01 if hi else 0), M(h + d * (Ln * .7) + up * .07), 'dark')
    P.merge(box((.08, .1, .1), .01 if hi else 0), M(h + d * .2 + up * .1), 'dark')
    P.merge(sphere(.075, 12 if hi else 8, 8 if hi else 6), M(p), 'dark')                                            # ball joint
    pc = Vector((x, s * PAD[0], 0))
    P.merge(lathe([(0, 0), (.23, 0), (.23, .04), (.19, .07), (.08, .1), (0, .1)], 28 if hi else 14), M(pc), 'dark')     # pad
    if hi:
        P.merge(lathe([(.17, .066), (.2, .066), (.2, .072), (.17, .072)], 28, closed=True), M(pc), 'hazard')
        for i in range(6):
            a = i / 6 * math.tau; P.merge(box((.12, .02, .05), .004), Matrix.Translation(pc + Vector((math.cos(a) * .14, math.sin(a) * .14, .065))) @ Matrix.Rotation(a, 4, 'Z'), 'dark')
        tube(P, h + d * .3 + up * .12 + Vector((.06, 0, 0)), h + d * (Ln * .55) + up * .11 + Vector((.06, 0, 0)), .012, 'black', 6)   # hydraulic hose

# ---------------------------------------------------------------- the whole vehicle
def sam(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    hull = Part('hull', lvl); tur = Part('turret', lvl); g = Part('gun', lvl); rd = Part('radar', lvl)
    cab(hull, hi, S); front_end(hull, hi, S); chassis(hull, hi, S); tanks(hull, hi, S); deck(hull, hi, S)
    wheels = []
    for i, x in enumerate(WX):
        for k, s in enumerate((1, -1)):
            w = Part('w%d' % (i * 2 + k), lvl); wheel(w, (x, s * WY, WZ), hi); wheels.append(w)
    mount(tur, hi, S); launcher(g, hi, S); radar(rd, hi, S)
    legs = []
    for i, (x, s) in enumerate(LEGS):
        lp = Part('leg%d' % i, lvl); leg(lp, x, s, hi, S); legs.append(lp)
    return [hull] + wheels + [tur, g, rd] + legs

def sam_rig():
    k = 1.0
    muz = [gpos(LM @ Vector((2.3, y, v)), k) for y, v in TUBES]
    legs = [{'part': 'leg%d' % i, 'r': gpos((x, s * HINGE[0], HINGE[1]), k) + [1, 0, 0, round(s * FOLD, 4), 0, 1]} for i, (x, s) in enumerate(LEGS)]
    return {'pivot': gpos((PIV, 0, 1.5), k), 'muz': muz, 'trun': gpos((TX, 0, TZ), k),
            'elev0': round(EL0, 4), 'elevIdle': .3, 'elevMin': .15, 'elevMax': 1.15,
            'radar': gpos((RX, 0, 3.7), k), 'radarTur': True,
            'exhaust': gpos((.62, -.55, 2.36), k), 'skirts': [], 'tracks': [gpos((x, s * WY, 0), k)[0::2] for x in (WX[0], WX[-1]) for s in (1, -1)],
            'wheels': [['w%d' % (i * 2 + kk), gpos((x, s * WY, WZ), k)] for i, x in enumerate(WX) for kk, s in enumerate((1, -1))],
            'recoil': 0, 'guns': ['gun'], 'pods': [], 'legs': legs, 'oneTex': True}
