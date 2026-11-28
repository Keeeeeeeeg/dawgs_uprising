# Dawgs Uprising: baked-vehicle kit for the Technical and the Construction Rover (Andrew, 2026-11-24).
# Builds a detailed HIGH model and a GAME model per part, bakes one shared atlas (colour, normal, army/glow mask) from high to
# game, and exports the parts in the game's baked-vehicle format (tex/veh: int16 mm positions, uint16 UVs, int8 normals).
# Runs inside Blender 5.x (desktop or headless). Blender axes: X forward, Y left, Z up  ->  game: x = X, y = Z, z = -Y.
import bpy, bmesh, math, json, os, base64, struct, random
from mathutils import Vector, Matrix, Euler

SCN = 'claude_work'
MATS = ['paint', 'team', 'steel', 'rubber', 'glass', 'lamp', 'hazard', 'black', 'metal', 'canvas', 'uniform', 'skin', 'red', 'beacon', 'dark', 'taillamp', 'yellow', 'blackpaint', 'plate', 'olive', 'mesh', 'tan']
MI = {n: i for i, n in enumerate(MATS)}
MATS_X = []; XMAT = {}       # (v4) extra materials (the projected sheet art), after MATS
def xmat(name, mat):
    if name not in MI: MATS_X.append(name); MI[name] = len(MATS) + len(MATS_X) - 1
    XMAT[name] = mat; return name
LOG = []
def log(*a):
    s = ' '.join(str(x) for x in a); LOG.append(s); print('[vk2]', s, flush=True)

# ------------------------------------------------------------------ scene
def scene():
    sc = bpy.data.scenes.get(SCN) or bpy.data.scenes.new(SCN)
    for w in bpy.context.window_manager.windows:
        if w.scene != sc: w.scene = sc
    sc.render.engine = 'CYCLES'
    try:
        cp = bpy.context.preferences.addons['cycles'].preferences
        if cp.compute_device_type != 'OPTIX':
            cp.compute_device_type = 'OPTIX'; cp.get_devices()
            for d in cp.devices: d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception as e: log('gpu', e)
    sc.unit_settings.system = 'METRIC'
    return sc

def coll(name, parent=None, clear=False):
    sc = scene(); c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name); (parent or sc.collection).children.link(c)
    elif clear:
        for o in list(c.objects): bpy.data.objects.remove(o, do_unlink=True)
    return c

# ------------------------------------------------------------------ geometry (bmesh, Blender axes)
def V3(*a): return Vector(a[0] if len(a) == 1 else a)
class Part:
    """one game part (hull, turret, gun, a wheel ...) at one level (hi / lo), built into a single bmesh"""
    def __init__(s, name, lvl): s.name = name; s.lvl = lvl; s.bm = bmesh.new()
    def merge(s, src, M, mat):
        vm = {}
        for v in src.verts: vm[v] = s.bm.verts.new(M @ v.co)
        for f in src.faces:
            try: nf = s.bm.faces.new([vm[v] for v in f.verts])
            except ValueError: continue
            nf.material_index = MI[mat] if isinstance(mat, str) else mat
        src.free()
    def obj(s, col):
        me = bpy.data.meshes.new(s.name + '_' + s.lvl); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        for n in MATS: me.materials.append(mat_get(n))
        for n in MATS_X: me.materials.append(XMAT[n])
        ob = bpy.data.objects.new(s.name + '_' + s.lvl, me); col.objects.link(ob)
        me.shade_smooth()
        try: me.set_sharp_from_angle(angle=math.radians(38))
        except Exception: pass
        ob['grp'] = s.name; ob['lvl'] = s.lvl; return ob

def _bev(bm, w, segs, edges=None):
    if w <= 0: return
    bmesh.ops.bevel(bm, geom=list(edges if edges is not None else bm.edges), offset=w, segments=segs, profile=.5, affect='EDGES', clamp_overlap=True)

def hexa(P):
    """a six-sided solid from 8 corners: bottom 0-3 (ccw from above), top 4-7"""
    bm = bmesh.new(); v = [bm.verts.new(p) for p in P]
    for f in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]: bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

def box(d, bev=0.0, segs=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
    _bev(bm, bev, segs); return bm

def slab(x0, x1, y0, y1, z0, z1, tx0=0, tx1=0, ty=0, bev=0.0, segs=1):
    """a box whose top face is pulled in: tx0/tx1 at the rear/front top edges (x), ty at the side top edges (y)"""
    P = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0 + tx0, y0 + ty, z1), (x1 - tx1, y0 + ty, z1), (x1 - tx1, y1 - ty, z1), (x0 + tx0, y1 - ty, z1)]
    bm = hexa(P); _bev(bm, bev, segs); return bm

def cyl(r, h, n=12, r2=None, bev=0.0, segs=1, cap=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if bev > 0: _bev(bm, bev, segs, [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.z) > .9 or (len(e.link_faces) == 2 and abs(e.link_faces[1].normal.z) > .9)])
    return bm

def sphere(r, seg=12, ring=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r); return bm

def lathe(profile, n, axis='Y', closed=False):
    """spin a (radius, height) profile round the Z axis, then turn Z onto the axis.
       Make it a CLOSED solid (closed=True joins the profile's ends, or start and end the profile on the axis, r = 0) so the
       normals can be turned outward reliably: on an open surface recalc_face_normals may turn them inward, and the game draws
       only the outer side of a face (the v25.80 wheel dishes came out inward and the wheels looked hollow)"""
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, h)) for r, h in profile]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    if closed: es.append(bm.edges.new((vs[-1], vs[0])))
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=n, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def M(loc=(0, 0, 0), rot=(0, 0, 0), scale=None):
    m = Matrix.Translation(Vector(loc)) @ Euler(rot, 'XYZ').to_matrix().to_4x4()
    if scale: m = m @ Matrix.Diagonal((*scale, 1))
    return m

def M_along(p0, p1):
    """a matrix that puts a Z-axis primitive of depth |p1-p0| between p0 and p1"""
    p0 = Vector(p0); p1 = Vector(p1); d = p1 - p0; q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return Matrix.Translation((p0 + p1) / 2) @ q.to_matrix().to_4x4(), d.length

def tube(P, p0, p1, r, mat, n=8):
    m, L = M_along(p0, p1); P.merge(cyl(r, L, n), m, mat)

def bolts(P, pts, nrm, mat='metal', r=.014, h=.012, n=6):
    """bolt heads (hex) at points on a surface facing nrm"""
    q = Vector((0, 0, 1)).rotation_difference(Vector(nrm).normalized()).to_matrix().to_4x4()
    for p in pts: P.merge(cyl(r, h, n), Matrix.Translation(Vector(p) + Vector(nrm).normalized() * h * .3) @ q, mat)

def arch(P, cx, cz, r, y0, y1, a0, a1, n, th, mat, lip=None, hi=True, boltmat=None):
    """(v3) a curved fender flare round a wheel (axis Y): centre (cx, cz), radius r, across y0..y1, from angle a0 (front, 0 = level
       with the axle) over the top to a1, a shell th thick; lip: a rolled edge along the outer side (y1), bolts along it on hi"""
    bm = bmesh.new(); rows = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; x = cx + math.cos(a) * r; z = cz + math.sin(a) * r
        rows.append((bm.verts.new((x, y0, z)), bm.verts.new((x, y1, z))))
    for i in range(n): bm.faces.new([rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.faces[0].normal.z < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=th); P.merge(bm, M(), mat)
    if lip:
        pts = [(cx + math.cos(a0 + (a1 - a0) * i / n) * (r + th * .5), y1, cz + math.sin(a0 + (a1 - a0) * i / n) * (r + th * .5)) for i in range(n + 1)]
        for u, v in zip(pts, pts[1:]): tube(P, u, v, lip, mat, 8 if hi else 5)
        if hi and boltmat:
            ys = y1 - .06 * (1 if y1 > y0 else -1)
            bolts(P, [(cx + math.cos(a) * (r + th + .002), ys, cz + math.sin(a) * (r + th + .002)) for a in [a0 + (a1 - a0) * (k + .5) / 7 for k in range(7)]],
                  (0, 0, 1), boltmat)

def loft(P, secs, mat, bev=0.0, S=1):
    """(v4) a solid lofted along X through cross-sections: secs = [(x, [(y, z), ...]), ...], each section the same number of
       points, in order round the outline; the two end sections are capped (concave outlines are fine)"""
    bm = bmesh.new(); rows = [[bm.verts.new((x, y, z)) for (y, z) in pts] for x, pts in secs]; n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i + 1) % n; bm.faces.new([a[i], a[j], b[j], b[i]])
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _bev(bm, bev, S); P.merge(bm, M(), mat)

def outrigger(hull, leg, foot, x, s, y0, y1, zb, zs0, zs1, hi, S, stow_y, mat='paint', pad=.24):
    """(v4) a stabiliser on side s (+1 left, -1 right): a housing under the deck at y0..y0+.4 (hull), a beam sliding out of it with
       the jack's sleeve on its end at y1 (leg), the jack's rod and its foot pad on the ground (foot). Built set down; returns
       (din, dup): how far the beam slides in (to put the sleeve at stow_y) and the jack lifts, for the rig (legs_rig)"""
    yh = y0 + .2; n = 16 if hi else 10
    hull.merge(box((.34, .42, .26), .015, S), M((x, s * yh, zb)), 'dark')
    hull.merge(box((.36, .03, .28), .006), M((x, s * (y0 + .41), zb)), 'hazard')                                    # housing mouth
    ym = (y0 + .05 + y1) / 2; L = y1 - y0 - .05
    leg.merge(box((.22, L, .18), .012, S), M((x, s * ym, zb)), mat)                                                   # beam
    leg.merge(box((.23, .2, .19), .004), M((x, s * (y1 - .12), zb)), 'hazard')
    leg.merge(cyl(.12, zs1 - zs0, n), M((x, s * y1, (zs0 + zs1) / 2)), mat)                                          # jack sleeve
    leg.merge(cyl(.125, .14, n), M((x, s * y1, zs1 - .1)), 'hazard'); leg.merge(cyl(.09, .05, n), M((x, s * y1, zs1 + .02)), 'dark')
    leg.merge(cyl(.13, .04, n), M((x, s * y1, zs0 + .02)), 'dark')
    if hi:
        tube(leg, (x - .08, s * (y1 - .1), zs1 - .05), (x - .08, s * (y0 + .45), zb + .1), .014, 'black', 6)        # hydraulic hose
        bolts(leg, [(x + .112, s * (ym + d), zb) for d in (-.2, 0, .2)], (1, 0, 0))
    rt = zs0 + .12; foot.merge(cyl(.065, rt - .07, n), M((x, s * y1, (rt + .07) / 2)), 'steel')                       # rod
    foot.merge(sphere(.08, 10, 6), M((x, s * y1, .1)), 'dark')
    foot.merge(cyl(pad, .06, 20 if hi else 12), M((x, s * y1, .03)), 'dark')                                         # pad
    if hi: foot.merge(cyl(pad * .75, .02, 20), M((x, s * y1, .07)), 'hazard')
    return (y1 - stow_y, zs1 - rt - .03)

def legs_rig(legs, k):
    """(v4) rig.legs for the game: each leg slides in, then its jack lifts, as the vehicle sets off (the reverse when it stops).
       legs = [(i, s, din, dup), ...]; per part, stages [dx, dy, dz, k0, k1] in game units: the part sits that far from where it
       was built while the deploy factor is below k0, and slides home by k1"""
    out = []
    for i, s_, din, dup in legs:
        out.append({'part': 'leg%d' % i, 'd': [[0, 0, round(s_ * din * k, 4), 0, .5]]})
        out.append({'part': 'foot%d' % i, 'd': [[0, 0, round(s_ * din * k, 4), 0, .5], [0, round(dup * k, 4), 0, .5, 1]]})
    return out

# ------------------------------------------------------------------ (v4) modelling from Andrew's orthographic reference sheets
# refx.py (cloud, OpenCV) turns each sheet into ref/<key>.json: per part, its outline in each view (metres, model axes), and each
# view's calibration; plus the views' artwork (ref/<key>_<view>_<set>.png, alpha = the vehicle). Here: each outline is extruded
# through the model and the extrusions of the views are intersected (a 'visual hull': the part has exactly the sheet's outline
# from the side, from above and from the front), and the artwork is projected back onto it from the same views.
REF_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref')
_REF = {}
def ref_load(key):
    if key not in _REF: _REF[key] = json.load(open(os.path.join(REF_DIR, key + '.json')))
    return _REF[key]

_AX = {'XZ': (0, 2, 1), 'XY': (0, 1, 2), 'YZ': (1, 2, 0)}     # the view's two axes and the axis it looks along
def prism(bm, poly, axes, lo=-8.0, hi=8.0):
    a0, a1, ax = _AX[axes]
    def P(a, b, t):
        v = [0.0, 0.0, 0.0]; v[a0] = a; v[a1] = b; v[ax] = t; return v
    A = [bm.verts.new(P(a, b, lo)) for a, b in poly]; Bv = [bm.verts.new(P(a, b, hi)) for a, b in poly]
    bm.faces.new(A); bm.faces.new(Bv[::-1])
    for i in range(len(poly)):
        j = (i + 1) % len(poly); bm.faces.new([A[i], A[j], Bv[j], Bv[i]])

def vhull(key, part, cut=(), clip=None):
    """the part's visual hull: its outline in each view extruded and intersected; minus boxes cut = [(lo xyz, hi xyz), ...];
       clip = (lo xyz, hi xyz) keeps only what is inside that box. Returns a bmesh"""
    R = ref_load(key); P = R['parts'][part]; sc = scene(); objs = []
    def mk(name, bm):
        me = bpy.data.meshes.new(name); bm.normal_update(); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); objs.append(ob); return ob
    for v, polys in P.items():
        if v not in R['views'] or not polys: continue
        bm = bmesh.new()
        for poly in polys: prism(bm, poly, R['views'][v]['axes'])
        mk('vh_' + v, bm)
    boxes = []
    for lo, hi in list(cut) + ([clip] if clip else []):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for vv in bm.verts: vv.co = Vector([(lo[i] + hi[i]) / 2 + vv.co[i] * (hi[i] - lo[i]) for i in range(3)])
        boxes.append(mk('vh_box', bm))
    base = objs[0]
    for o in objs[1:len(objs) - len(boxes)]:
        m = base.modifiers.new('i', 'BOOLEAN'); m.operation = 'INTERSECT'; m.solver = 'EXACT'; m.object = o
    for i, o in enumerate(boxes):
        m = base.modifiers.new('c', 'BOOLEAN'); m.solver = 'EXACT'; m.object = o
        m.operation = 'INTERSECT' if (clip and i == len(boxes) - 1) else 'DIFFERENCE'
    for o in objs[1:]: o.hide_viewport = True; o.hide_render = True
    dg = bpy.context.evaluated_depsgraph_get(); ev = base.evaluated_get(dg); me = ev.to_mesh()
    out = bmesh.new(); out.from_mesh(me); ev.to_mesh_clear()
    for o in objs: m_ = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m_)
    bmesh.ops.remove_doubles(out, verts=out.verts, dist=1e-4)
    bmesh.ops.triangulate(out, faces=out.faces[:], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bmesh.ops.recalc_face_normals(out, faces=out.faces)
    return out

def ref_pt(key, view, px, py):
    """a pixel of a cropped view -> the model coordinates on that view's plane (e.g. side -> (X, Z))"""
    W = ref_load(key)['views'][view]; return ((px / W['W'] - W['b0']) / W['a0'], ((1 - py / W['H']) - W['b1']) / W['a1'])

def proj_mat(key, setname, army=None, tint=(1, 1, 1), fallback=None):
    """the sheet's artwork projected onto the model from its four views, each face taking the view(s) it faces (and the
       paint where a view has nothing). army: 'green' = the sheet's green stripes are the army colour. Bump from the art's
       light/dark (panel lines and plates read as relief)"""
    name = 'vk2p_%s_%s%s' % (key, setname, '' if fallback is None else '_' + fallback); m = bpy.data.materials.get(name)
    if m: return m
    R = ref_load(key); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    for x in list(N): N.remove(x)
    def nd(t, x, y, **kw):
        n = N.new(t); n.location = (x, y)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def math_(op, a, b=None, x=0, y=0, c=None):
        n = nd('ShaderNodeMath', x, y, operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    tc = nd('ShaderNodeTexCoord', -2200, 0); P = nd('ShaderNodeSeparateXYZ', -2000, 200); L.new(tc.outputs['Object'], P.inputs[0])
    gm = nd('ShaderNodeNewGeometry', -2200, -400)
    nrm = nd('ShaderNodeVectorTransform', -2000, -400, vector_type='NORMAL', convert_from='WORLD', convert_to='OBJECT'); L.new(gm.outputs['Normal'], nrm.inputs[0])
    Nn = nd('ShaderNodeSeparateXYZ', -1800, -400); L.new(nrm.outputs[0], Nn.inputs[0])
    comp = {'X': P.outputs[0], 'Y': P.outputs[1], 'Z': P.outputs[2]}
    # a second side view drawn front-to-the-right ('sideL') is what you see from the vehicle's right: 'side' (front to the
    # left) then paints only the left-hand faces (+Y), 'sideL' the right-hand ones
    two = 'sideL' in R['views']
    wraw = {'side': math_('POWER', math_('MAXIMUM', Nn.outputs[1], 0.0), 4.0) if two else math_('POWER', math_('ABSOLUTE', Nn.outputs[1]), 4.0),
            'sideL': math_('POWER', math_('MAXIMUM', math_('MULTIPLY', Nn.outputs[1], -1.0), 0.0), 4.0), 'top': math_('POWER', math_('MAXIMUM', Nn.outputs[2], 0.0), 4.0),
            'front': math_('POWER', math_('MAXIMUM', Nn.outputs[0], 0.0), 4.0), 'rear': math_('POWER', math_('MAXIMUM', math_('MULTIPLY', Nn.outputs[0], -1.0), 0.0), 4.0)}
    acc = None; wacc = None; wall = None; y = 600
    for v, W in R['views'].items():
        if v not in wraw: continue
        a0, a1 = W['axes'][0], W['axes'][1]
        u = math_('MULTIPLY_ADD', comp[a0], W['a0'], -1500, y, c=W['b0']); vv = math_('MULTIPLY_ADD', comp[a1], W['a1'], -1500, y - 60, c=W['b1'])
        cv = nd('ShaderNodeCombineXYZ', -1300, y); L.new(u, cv.inputs[0]); L.new(vv, cv.inputs[1])
        im = nd('ShaderNodeTexImage', -1100, y); im.extension = 'CLIP'; im.interpolation = 'Linear'
        im.image = bpy.data.images.load(os.path.join(REF_DIR, '%s_%s_%s.png' % (key, v, setname)), check_existing=True); im.image.alpha_mode = 'STRAIGHT'
        L.new(cv.outputs[0], im.inputs[0])
        w = math_('MULTIPLY', wraw[v], im.outputs['Alpha'])
        col = nd('ShaderNodeVectorMath', -800, y, operation='SCALE'); L.new(im.outputs['Color'], col.inputs[0]); L.new(w, col.inputs['Scale'])
        if acc is None: acc, wacc, wall = col.outputs[0], w, wraw[v]
        else:
            ad = nd('ShaderNodeVectorMath', -600, y, operation='ADD'); L.new(acc, ad.inputs[0]); L.new(col.outputs[0], ad.inputs[1]); acc = ad.outputs[0]
            wacc = math_('ADD', wacc, w); wall = math_('ADD', wall, wraw[v])
        y -= 300
    inv = math_('DIVIDE', 1.0, math_('MAXIMUM', wacc, 1e-4))
    art = nd('ShaderNodeVectorMath', -400, 0, operation='SCALE'); L.new(acc, art.inputs[0]); L.new(inv, art.inputs['Scale'])
    tn = nd('ShaderNodeMix', -300, 100, data_type='RGBA', blend_type='MULTIPLY'); tn.inputs[0].default_value = 1; L.new(art.outputs[0], tn.inputs[6]); tn.inputs[7].default_value = (*tint, 1)
    cov = math_('MINIMUM', math_('DIVIDE', wacc, math_('MAXIMUM', wall, 1e-4)), 1.0)
    cov = math_('MULTIPLY', math_('SUBTRACT', math_('MULTIPLY', cov, 1.4), .2), 1.0)
    cov = math_('MINIMUM', math_('MAXIMUM', cov, 0.0), 1.0)
    fb = nd('ShaderNodeRGB', -400, -200); fb.outputs[0].default_value = (*PAL[fallback or 'paint'][0], 1)   # where no view sees the face
    mx = nd('ShaderNodeMix', -100, 0, data_type='RGBA'); L.new(cov, mx.inputs[0]); L.new(fb.outputs[0], mx.inputs[6]); L.new(tn.outputs[2], mx.inputs[7]); c = mx.outputs[2]
    bs = nd('ShaderNodeBsdfPrincipled', 300, 200); L.new(c, bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .62; bs.inputs['Specular IOR Level'].default_value = .4
    bw = nd('ShaderNodeRGBToBW', 0, -300); L.new(c, bw.inputs[0])
    bp = nd('ShaderNodeBump', 150, -300); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .01; L.new(bw.outputs[0], bp.inputs['Height'])
    L.new(bp.outputs['Normal'], bs.inputs['Normal'])
    # mask / albedo modes, as the kit's other materials
    if army == 'green':   # the sheet's green stripes: green well above red and blue
        sp = nd('ShaderNodeSeparateColor', 0, -600); L.new(c, sp.inputs[0])
        g = math_('SUBTRACT', sp.outputs[1], math_('MAXIMUM', sp.outputs[0], sp.outputs[2]))
        ar = math_('MINIMUM', math_('MAXIMUM', math_('MULTIPLY', math_('SUBTRACT', g, .025), 25.0), 0.0), 1.0)
        cm = nd('ShaderNodeCombineColor', 200, -600); L.new(ar, cm.inputs[0])
        em = nd('ShaderNodeEmission', 500, -500); L.new(cm.outputs[0], em.inputs[0])
    else:
        em = nd('ShaderNodeEmission', 500, -500); em.inputs[0].default_value = (0, 0, 0, 1)
    mg = nd('ShaderNodeGroup', 300, -800); mg.node_tree = mode_group()
    ea = nd('ShaderNodeEmission', 500, -700); L.new(c, ea.inputs[0])
    s1 = nd('ShaderNodeMath', 500, -900, operation='COMPARE'); s1.inputs[1].default_value = 1; s1.inputs[2].default_value = .1; L.new(mg.outputs[0], s1.inputs[0])
    s2 = nd('ShaderNodeMath', 500, -1000, operation='COMPARE'); s2.inputs[1].default_value = 2; s2.inputs[2].default_value = .1; L.new(mg.outputs[0], s2.inputs[0])
    m1 = nd('ShaderNodeMixShader', 800, 100); L.new(s1.outputs[0], m1.inputs[0]); L.new(bs.outputs[0], m1.inputs[1]); L.new(em.outputs[0], m1.inputs[2])
    m2 = nd('ShaderNodeMixShader', 1000, 100); L.new(s2.outputs[0], m2.inputs[0]); L.new(m1.outputs[0], m2.inputs[1]); L.new(ea.outputs[0], m2.inputs[2])
    out = nd('ShaderNodeOutputMaterial', 1200, 100); L.new(m2.outputs[0], out.inputs[0])
    return m

def line(a, b, k):
    a = Vector(a); b = Vector(b); return [a.lerp(b, (i + .5) / k) for i in range(k)]

def tyre(P, c, r, w, hi, n=None, rim=.62, tread=True, axis_y=True, lugs=6, rimmat='steel', spokes=0, cover=False, covermat=None):
    """an off-road tyre on a steel rim, centred at c, axis along Y"""
    n = n or (28 if hi else 18)
    T = Matrix.Translation(Vector(c)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    # (fix, Andrew) the tyre and the wheel are closed solids now, so every face points outward (see lathe)
    prof = [(r * rim, -w / 2 + .01), (r * .93, -w / 2), (r, -w * .36), (r, w * .36), (r * .93, w / 2), (r * rim, w / 2 - .01)]
    P.merge(lathe(prof, n, closed=True), T, 'rubber')
    # the steel wheel: rim band, a dished face each side and the hub, one solid closed at the axis
    ri = r * rim * .995
    P.merge(lathe([(0, -w * .32), (r * .3, -w * .32), (r * .34, -w * .2), (ri * .96, -w * .3), (ri, -w * .42),
                   (ri, w * .42), (ri * .96, w * .3), (r * .34, w * .2), (r * .3, w * .32), (0, w * .32)], n), T, rimmat)
    so = 1 if c[1] >= 0 else -1      # the outer face (away from the body)
    faces = (-so,) if cover else (-1, 1)
    if cover:   # (v3) a hub cover on the outer face: a dished disc to the rim lip, a raised ring, a centre cap (and bolts on hi)
        d = lambda r_, h: (r_, -so * h)   # lathe height h maps to world y = -h, so this puts the cover on the outer face
        prof = ([d(0, w * .34), d(ri * .97, w * .34), d(ri * .97, w * .41), d(ri * .9, w * .44), d(ri * .74, w * .45), d(ri * .72, w * .485),
                 d(ri * .62, w * .485), d(ri * .6, w * .455), d(ri * .3, w * .465), d(ri * .26, w * .5), d(ri * .2, w * .52), d(0, w * .525)] if hi else
                [d(0, w * .34), d(ri * .97, w * .34), d(ri * .97, w * .42), d(ri * .68, w * .48), d(ri * .26, w * .47), d(ri * .2, w * .52), d(0, w * .52)])
        P.merge(lathe(prof, n), T, covermat or rimmat)
        if hi:
            for i in range(lugs):
                a = (i + .5) / lugs * math.tau; p = Vector(c) + Vector((math.cos(a) * ri * .44, so * w * .46, math.sin(a) * ri * .44))
                bolts(P, [p], (0, so, 0), 'metal', .02, .022)
    if spokes:   # (Technical v3) a multi-spoke rim: raised spokes from the hub to the rim on each face
        for sgn in faces:
            for i in range(spokes):
                a = (i + .5) / spokes * math.tau; mid = (r * .34 + ri * .96) / 2; L = ri * .96 - r * .34
                m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(-a, 4, 'Y') @ Matrix.Translation((mid, sgn * w * .27, 0))
                P.merge(box((L, .035, r * .1), .008), m, rimmat)
    if hi:
        if tread:   # chunky tread blocks round the crown, staggered
            for i in range(n * 2):
                a = i / (n * 2) * math.tau; side = (i % 2) * 2 - 1
                for s in (-1, 1):
                    bw = w * .36; y = s * w * .2 + side * w * .05
                    m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, y, r + .012))
                    P.merge(box((r * math.tau / (n * 2) * .62, bw * .9, .03), .006), m, 'rubber')
        for sgn in faces:   # lug nuts on the uncovered faces
            for i in range(lugs):
                a = i / lugs * math.tau; p = Vector(c) + Vector((math.cos(a) * r * .2, sgn * w * .33, math.sin(a) * r * .2))
                bolts(P, [p], (0, sgn, 0), 'metal', .018, .02)

# ------------------------------------------------------------------ materials
MODE_NG = 'VK2_MODE'
def mode_group():
    g = bpy.data.node_groups.get(MODE_NG)
    if g: return g
    g = bpy.data.node_groups.new(MODE_NG, 'ShaderNodeTree')
    g.interface.new_socket('Mode', in_out='OUTPUT', socket_type='NodeSocketFloat')
    o = g.nodes.new('NodeGroupOutput'); v = g.nodes.new('ShaderNodeValue'); v.name = 'MODE'; v.outputs[0].default_value = 0
    g.links.new(v.outputs[0], o.inputs[0]); return g
def set_mode(m): mode_group().nodes['MODE'].outputs[0].default_value = m   # 0 beauty, 1 mask (R army, G glow), 2 flat albedo

PAL = {   # base colour (linear), roughness, metallic, army mask, glow, wear (edge chips), grime
  'paint':   ((.105, .118, .062), .62, 0, 0, 0, 1, 1),
  'team':    ((.20, .20, .19), .58, 0, 1, 0, 1, 1),
  'steel':   ((.045, .046, .044), .55, .35, 0, 0, .6, 1),
  'rubber':  ((.018, .018, .017), .85, 0, 0, 0, 0, .6),
  'glass':   ((.02, .03, .035), .08, 0, 0, 0, 0, .4),
  'lamp':    ((1., .86, .55), .2, 0, 0, 1, 0, 0),
  'hazard':  ((.55, .33, .02), .5, 0, 0, 0, 1, 1),
  'black':   ((.012, .012, .012), .6, 0, 0, 0, .8, 1),
  'metal':   ((.30, .29, .27), .38, .9, 0, 0, 0, .7),
  'canvas':  ((.16, .14, .085), .9, 0, 0, 0, 0, 1),
  'uniform': ((.06, .068, .04), .85, 0, 0, 0, 0, .8),
  'skin':    ((.35, .2, .12), .6, 0, 0, 0, 0, .3),
  'red':     ((.32, .02, .015), .5, 0, 0, 0, .6, 1),
  'beacon':  ((1., .45, .05), .2, 0, 0, 1, 0, 0),
  'dark':    ((.025, .026, .024), .6, .2, 0, 0, .5, 1),
  'taillamp':((.9, .05, .02), .2, 0, 0, 1, 0, 0),
  'yellow':  ((.6, .38, .03), .5, 0, 0, 0, 1, 1),
  'blackpaint': ((.026, .028, .03), .5, .15, 0, 0, 1, 1),    # (Technical v3) charcoal-black armour paint
  'plate':   ((.15, .155, .16), .45, .35, 0, 0, .8, 1),     # bare grey armour plate (door panels)
  'olive':   ((.06, .075, .035), .85, 0, 0, 0, .2, .8),     # webbing, bags, ammo cans
  'mesh':    ((.035, .035, .033), .45, .7, 0, 0, 0, .8),    # window grilles
  'tan':     ((.3, .24, .12), .55, 0, 0, 0, 1, 1),         # (Rover v2) the crane boom's sand paint
}
TEX_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
_P = {'chips': .5, 'scr': .45, 'disp': 'PaintedMetal004', 'bk': .25, 'k': 1.1}
_M = {'lum': 'Metal032', 'lo': .2, 'hi': .29, 'scr': .6, 'k': 1.4}          # lo/hi: the pack's linear luminance spread (3rd..97th pct)
_F = {'lum': 'Fabric061', 'lo': .09, 'hi': .4, 'disp': 'Fabric061', 'bk': .35, 'k': 5.0}
TEXPACK = {   # (v3) which texture pack layers each paint gets
  'paint': _P, 'blackpaint': dict(_P, chips=.4), 'team': dict(_P, chips=.3), 'tan': dict(_P, chips=.55), 'plate': dict(_P, chips=.25, scr=.6),
  'yellow': _P, 'hazard': dict(_P, chips=.45),
  'steel': _M, 'metal': _M, 'dark': dict(_M, scr=.4, disp='PaintedMetal004', bk=.15, k=1.2), 'black': dict(_M, scr=.35, k=1.2),
  'rubber': {'lum': 'Rubber004', 'lo': .01, 'hi': .04, 'disp': 'Rubber004', 'bk': .4, 'k': 3.0},
  'canvas': _F, 'olive': _F, 'uniform': dict(_F, bk=.3, k=6.0),
}
def mat_get(name):
    m = bpy.data.materials.get('vk2_' + name)
    if m: return m
    col, rough, metal, army, glow, wear, grime = PAL[name]
    m = bpy.data.materials.new('vk2_' + name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    for x in list(N): N.remove(x)
    def nd(t, x, y, **kw):
        n = N.new(t); n.location = (x, y)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    out = nd('ShaderNodeOutputMaterial', 1400, 0)
    tc = nd('ShaderNodeTexCoord', -1400, 0)
    # paint variation (large blotches) + fine mottling
    n1 = nd('ShaderNodeTexNoise', -1150, 300); n1.inputs['Scale'].default_value = 1.6; n1.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], n1.inputs['Vector'])
    n2 = nd('ShaderNodeTexNoise', -1150, 50); n2.inputs['Scale'].default_value = 38; n2.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], n2.inputs['Vector'])
    base = nd('ShaderNodeRGB', -1150, 550); base.outputs[0].default_value = (*col, 1)
    v1 = nd('ShaderNodeMix', -900, 450, data_type='RGBA', blend_type='MULTIPLY'); v1.inputs[0].default_value = .35 if wear else .15
    L.new(base.outputs[0], v1.inputs[6]); m1 = nd('ShaderNodeMapRange', -1000, 250); m1.inputs[3].default_value = .78; m1.inputs[4].default_value = 1.2
    L.new(n1.outputs['Fac'], m1.inputs[0]); L.new(m1.outputs[0], v1.inputs[7])
    v2 = nd('ShaderNodeMix', -700, 450, data_type='RGBA', blend_type='MULTIPLY'); v2.inputs[0].default_value = .25
    L.new(v1.outputs[2], v2.inputs[6]); m2 = nd('ShaderNodeMapRange', -850, 120); m2.inputs[3].default_value = .85; m2.inputs[4].default_value = 1.12
    L.new(n2.outputs['Fac'], m2.inputs[0]); L.new(m2.outputs[0], v2.inputs[7]); c = v2.outputs[2]
    if name == 'hazard':   # diagonal yellow / black chevron stripes in object space
        sx = nd('ShaderNodeSeparateXYZ', -1150, -250); L.new(tc.outputs['Object'], sx.inputs[0])
        ad = nd('ShaderNodeMath', -1000, -250, operation='ADD'); L.new(sx.outputs[0], ad.inputs[0]); L.new(sx.outputs[2], ad.inputs[1])
        ab = nd('ShaderNodeMath', -1000, -320, operation='ABSOLUTE'); L.new(sx.outputs[1], ab.inputs[0])
        ad2 = nd('ShaderNodeMath', -880, -280, operation='ADD'); L.new(ad.outputs[0], ad2.inputs[0]); L.new(ab.outputs[0], ad2.inputs[1])
        mu = nd('ShaderNodeMath', -760, -280, operation='MULTIPLY'); L.new(ad2.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = 5.5
        fr = nd('ShaderNodeMath', -640, -280, operation='FRACT'); L.new(mu.outputs[0], fr.inputs[0])
        st = nd('ShaderNodeMath', -520, -280, operation='GREATER_THAN'); L.new(fr.outputs[0], st.inputs[0]); st.inputs[1].default_value = .5
        hz = nd('ShaderNodeMix', -450, 350, data_type='RGBA'); L.new(st.outputs[0], hz.inputs[0]); L.new(c, hz.inputs[6]); hz.inputs[7].default_value = (.012, .012, .012, 1); c = hz.outputs[2]
    PB = None
    TP = TEXPACK.get(name)
    if TP:   # (v3) CC0 texture packs (ambientCG, kit tex/), box-projected in object space so the high models need no UVs
        mp = nd('ShaderNodeMapping', -1300, -900); mp.inputs['Scale'].default_value = (TP['k'], TP['k'], TP['k']); L.new(tc.outputs['Object'], mp.inputs['Vector'])
        def tx(f, col, x, y):
            n = nd('ShaderNodeTexImage', x, y); n.image = bpy.data.images.load(os.path.join(TEX_DIR, f), check_existing=True)
            n.image.colorspace_settings.name = 'sRGB' if col else 'Non-Color'; n.projection = 'BOX'; n.projection_blend = .3; L.new(mp.outputs[0], n.inputs[0]); return n
        if TP.get('chips'):   # chipped paint: the pack's bare-metal flecks (where its paint loses colour) show steel through ours
            pc = tx('PaintedMetal004_Color.jpg', True, -1150, -900)
            hs = nd('ShaderNodeSeparateColor', -950, -900, mode='HSV'); L.new(pc.outputs[0], hs.inputs[0])
            cm = nd('ShaderNodeMapRange', -800, -900); cm.inputs[1].default_value = .42; cm.inputs[2].default_value = .2; L.new(hs.outputs[1], cm.inputs[0])
            cw = nd('ShaderNodeMath', -650, -900, operation='MULTIPLY'); L.new(cm.outputs[0], cw.inputs[0]); cw.inputs[1].default_value = TP['chips']
            mx = nd('ShaderNodeMix', -500, -900, data_type='RGBA'); L.new(cw.outputs[0], mx.inputs[0]); L.new(c, mx.inputs[6]); mx.inputs[7].default_value = (.13, .125, .115, 1); c = mx.outputs[2]
        if TP.get('scr'):     # fine scratches catch the light
            sx = tx('Scratches003_Color.jpg', False, -1150, -1100)
            sm = nd('ShaderNodeMath', -800, -1100, operation='MULTIPLY'); L.new(sx.outputs[0], sm.inputs[0]); sm.inputs[1].default_value = TP['scr']
            mx = nd('ShaderNodeMix', -500, -1100, data_type='RGBA', blend_type='SCREEN'); L.new(sm.outputs[0], mx.inputs[0]); L.new(c, mx.inputs[6]); mx.inputs[7].default_value = (.3, .29, .27, 1); c = mx.outputs[2]
        if TP.get('lum'):     # the pack's own grain as a brightness variation (rubber, canvas, steel)
            lc = tx(TP['lum'] + '_Color.jpg', True, -1150, -1300); bw = nd('ShaderNodeRGBToBW', -950, -1300); L.new(lc.outputs[0], bw.inputs[0])
            mr = nd('ShaderNodeMapRange', -800, -1300); mr.inputs[1].default_value = TP.get('lo', .1); mr.inputs[2].default_value = TP.get('hi', .5)
            mr.inputs[3].default_value = .72; mr.inputs[4].default_value = 1.28; L.new(bw.outputs[0], mr.inputs[0])
            cc = nd('ShaderNodeCombineColor', -650, -1300); [L.new(mr.outputs[0], cc.inputs[i]) for i in range(3)]
            mx = nd('ShaderNodeMix', -500, -1300, data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1; L.new(c, mx.inputs[6]); L.new(cc.outputs[0], mx.inputs[7]); c = mx.outputs[2]
        if TP.get('disp'):    # surface relief from the pack's height map (a bump: the box projection has no tangents for a normal map)
            dp = tx(TP['disp'] + '_Displacement.jpg', False, -1150, -1500)
            PB = nd('ShaderNodeBump', 150, -350); PB.inputs['Strength'].default_value = TP.get('bk', .3); PB.inputs['Distance'].default_value = .004; L.new(dp.outputs[0], PB.inputs['Height'])
    # edge wear: convex edges (AO 'inside') expose primer / bare steel, broken up by noise
    if wear:
        ao_in = nd('ShaderNodeAmbientOcclusion', -700, 0, inside=True, only_local=True, samples=12); ao_in.inputs['Distance'].default_value = .025
        ei = nd('ShaderNodeMath', -520, 0, operation='SUBTRACT'); ei.inputs[0].default_value = 1; L.new(ao_in.outputs['AO'], ei.inputs[1])
        n3 = nd('ShaderNodeTexNoise', -700, -180); n3.inputs['Scale'].default_value = 24; n3.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], n3.inputs['Vector'])
        em = nd('ShaderNodeMath', -380, -40, operation='MULTIPLY'); L.new(ei.outputs[0], em.inputs[0]); L.new(n3.outputs['Fac'], em.inputs[1])
        ew = nd('ShaderNodeMapRange', -260, -40); ew.inputs[1].default_value = .22 * wear; ew.inputs[2].default_value = .32 * wear; L.new(em.outputs[0], ew.inputs[0])
        ch = nd('ShaderNodeMix', -150, 350, data_type='RGBA'); L.new(ew.outputs[0], ch.inputs[0]); L.new(c, ch.inputs[6]); ch.inputs[7].default_value = (.17, .16, .145, 1); c = ch.outputs[2]
    # grime in the crevices, dust low down
    if grime:
        ao = nd('ShaderNodeAmbientOcclusion', -400, -300, only_local=True, samples=16); ao.inputs['Distance'].default_value = .35
        gm = nd('ShaderNodeMix', 50, 350, data_type='RGBA', blend_type='MULTIPLY'); L.new(c, gm.inputs[6])
        gr = nd('ShaderNodeMapRange', -150, -300); gr.inputs[3].default_value = .55; gr.inputs[4].default_value = 1.0; L.new(ao.outputs['AO'], gr.inputs[0])
        gc = nd('ShaderNodeCombineColor', -20, -300); [L.new(gr.outputs[0], gc.inputs[i]) for i in range(3)]
        L.new(gc.outputs[0], gm.inputs[7]); gm.inputs[0].default_value = .9 * grime; c = gm.outputs[2]
        sz = nd('ShaderNodeSeparateXYZ', -400, -500); L.new(tc.outputs['Object'], sz.inputs[0])
        dz = nd('ShaderNodeMapRange', -250, -500); dz.inputs[1].default_value = .15; dz.inputs[2].default_value = .9; dz.inputs[3].default_value = .55; dz.inputs[4].default_value = 0; L.new(sz.outputs[2], dz.inputs[0])
        dn = nd('ShaderNodeMath', -100, -500, operation='MULTIPLY'); L.new(dz.outputs[0], dn.inputs[0]); L.new(n2.outputs['Fac'], dn.inputs[1])
        du = nd('ShaderNodeMix', 200, 350, data_type='RGBA'); L.new(dn.outputs[0], du.inputs[0]); L.new(c, du.inputs[6]); du.inputs[7].default_value = (.16, .13, .085, 1); c = du.outputs[2]
    bs = nd('ShaderNodeBsdfPrincipled', 600, 200)
    L.new(c, bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    bs.inputs['Specular IOR Level'].default_value = .4
    if glow:
        L.new(c, bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 4.0
    # fine surface bump (cast texture / paint orange-peel)
    bp = nd('ShaderNodeBump', 350, -200); bp.inputs['Strength'].default_value = .12 if name not in ('glass', 'lamp', 'taillamp', 'beacon') else 0; bp.inputs['Distance'].default_value = .02
    L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], bs.inputs['Normal'])
    if PB: L.new(PB.outputs['Normal'], bp.inputs['Normal'])
    # mask / albedo modes
    mg = nd('ShaderNodeGroup', 600, -400); mg.node_tree = mode_group()
    em = nd('ShaderNodeEmission', 800, -300); em.inputs[0].default_value = (army, glow, 0, 1)
    ea = nd('ShaderNodeEmission', 800, -450); L.new(c, ea.inputs[0])
    s1 = nd('ShaderNodeMath', 800, -600, operation='COMPARE'); s1.inputs[1].default_value = 1; s1.inputs[2].default_value = .1; L.new(mg.outputs[0], s1.inputs[0])
    s2 = nd('ShaderNodeMath', 800, -700, operation='COMPARE'); s2.inputs[1].default_value = 2; s2.inputs[2].default_value = .1; L.new(mg.outputs[0], s2.inputs[0])
    mx1 = nd('ShaderNodeMixShader', 1050, 100); L.new(s1.outputs[0], mx1.inputs[0]); L.new(bs.outputs[0], mx1.inputs[1]); L.new(em.outputs[0], mx1.inputs[2])
    mx2 = nd('ShaderNodeMixShader', 1250, 100); L.new(s2.outputs[0], mx2.inputs[0]); L.new(mx1.outputs[0], mx2.inputs[1]); L.new(ea.outputs[0], mx2.inputs[2])
    L.new(mx2.outputs[0], out.inputs[0])
    return m

# ------------------------------------------------------------------ studio (for looking at the models and the stills)
def studio(target=(0, 0, 1), dist=9.0):
    sc = scene(); c = coll('STUDIO')
    if not bpy.data.objects.get('vk2_floor'):
        me = bpy.data.meshes.new('vk2_floor'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30); bm.to_mesh(me); bm.free()
        fm = bpy.data.materials.new('vk2_floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.22, .21, .19, 1)
        fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9; me.materials.append(fm)
        ob = bpy.data.objects.new('vk2_floor', me); c.objects.link(ob)
    if not bpy.data.objects.get('vk2_sun'):
        l = bpy.data.lights.new('vk2_sun', 'SUN'); l.energy = 4.0; l.angle = .08; l.color = (1, .96, .9)
        o = bpy.data.objects.new('vk2_sun', l); c.objects.link(o); o.rotation_euler = (math.radians(48), 0, math.radians(35))
        l2 = bpy.data.lights.new('vk2_rim', 'SUN'); l2.energy = 2.0; l2.angle = .2; l2.color = (.85, .9, 1)
        o2 = bpy.data.objects.new('vk2_rim', l2); c.objects.link(o2); o2.rotation_euler = (math.radians(60), 0, math.radians(200))
    if sc.world is None or sc.world.name != 'vk2_world':
        w = bpy.data.worlds.get('vk2_world') or bpy.data.worlds.new('vk2_world'); w.use_nodes = True
        w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .36, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; sc.world = w
    cam = bpy.data.objects.get('vk2_cam')
    if not cam:
        cd = bpy.data.cameras.new('vk2_cam'); cd.lens = 50; cam = bpy.data.objects.new('vk2_cam', cd); c.objects.link(cam)
    sc.camera = cam; aim(cam, target, dist)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
    return cam

def aim(cam, target, dist, az=-38, el=22):
    t = Vector(target); a = math.radians(az); e = math.radians(el)
    cam.location = t + Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))) * dist
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()

def show(objs, shading='MATERIAL'):
    """frame these objects in every 3D viewport and switch the shading (MATERIAL / RENDERED / SOLID)"""
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type != 'VIEW_3D': continue
            sp = a.spaces.active; sp.shading.type = shading
            r = next((x for x in a.regions if x.type == 'WINDOW'), None)
            if objs and r:
                for o in bpy.context.view_layer.objects: o.select_set(False)
                for o in objs: o.select_set(True)
                bpy.context.view_layer.objects.active = objs[0]
                with bpy.context.temp_override(window=w, area=a, region=r): bpy.ops.view3d.view_selected()
                for o in objs: o.select_set(False)

def render_live(path, res=(1600, 900), samples=96):
    """F12-style render in its own window so it can be watched; saved to path when it finishes (poll render_done)"""
    sc = scene(); sc.render.resolution_x, sc.render.resolution_y = res; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.filepath = path; sc.render.image_settings.file_format = 'PNG'
    w = bpy.context.window_manager.windows[0]
    with bpy.context.temp_override(window=w):
        bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
def render_busy(): return bpy.app.is_job_running('RENDER')

# ------------------------------------------------------------------ building, UVs, baking, export
def view3d():
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type == 'VIEW_3D':
                return w, a, next(x for x in a.regions if x.type == 'WINDOW')
    return None, None, None

def select(objs, active=None):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = active or (objs[0] if objs else None)

def build(key, builder):
    """builder(lvl) -> list of Part. Makes collections <KEY>_HI and <KEY>_LO (LO beside HI, both at the origin)"""
    root = coll(key.upper()); out = {}
    for lvl in ('hi', 'lo'):
        c = coll(key.upper() + '_' + lvl.upper(), root, clear=True); out[lvl] = [p.obj(c) for p in builder(lvl)]
        log(key, lvl, sum(len(o.data.polygons) for o in out[lvl]), 'faces', [o.name for o in out[lvl]])
    return out

def tri_count(objs):
    n = 0
    for o in objs:
        o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n

def uv_pack(objs, margin=.006):
    w, a, r = view3d(); select(objs)
    with bpy.context.temp_override(window=w, area=a, region=r, active_object=objs[0], selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(55), margin_method='SCALED', island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, margin_method='SCALED', margin=margin, shape_method='CONCAVE')
        bpy.ops.object.mode_set(mode='OBJECT')

def new_img(name, res, color=True, alpha=False):
    im = bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, res, res, alpha=alpha, float_buffer=False)
    im.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; return im

def set_target(img):
    # (v4) the projected-art materials too: a face whose material has no active target image is skipped by the bake (the
    # sheet-built hulls came out black)
    for m in [mat_get(n) for n in MATS] + [XMAT[n] for n in MATS_X if XMAT.get(n)]:
        try: N = m.node_tree.nodes
        except ReferenceError: continue          # (a projected material from an earlier build, since removed)
        t = N.get('BAKE_TARGET')
        if t is None: t = N.new('ShaderNodeTexImage'); t.name = 'BAKE_TARGET'; t.location = (1400, -400)
        t.image = img; N.active = t

def bake_queue(key, lo, hi, res=2048, outdir=None):
    """the bake as a list of steps (each one bake call), run one per timer tick so Blender stays responsive.
       colour (flat albedo incl. wear/grime), mask (R army, G glow), normal: from the high model; AO: on the game model itself"""
    sc = scene(); outdir = outdir or bpy.path.abspath('//')
    imgs = {'c': new_img(key + '_c', res, True), 'm': new_img(key + '_m', res, False), 'n': new_img(key + '_n', res, False), 'ao': new_img(key + '_ao', res, False)}
    hi_by = {}
    for o in hi: hi_by.setdefault(o['grp'], []).append(o)
    keep = set(lo) | set(hi)
    def isolate(show_hi):
        for o in sc.objects:
            if o.type == 'MESH': o.hide_render = not (o in lo or (show_hi and o in hi) or o.name == 'vk2_floor')
    steps = []
    for pk, typ, mode, samp in [('c', 'EMIT', 2, 24), ('m', 'EMIT', 1, 4), ('n', 'NORMAL', 0, 8), ('ao', 'AO', 0, 96)]:
        for i, o in enumerate(lo):
            steps.append((pk, typ, mode, samp, o, [] if pk == 'ao' else hi_by.get(o['grp'], []), i == 0))
    def run(step):
        pk, typ, mode, samp, o, hs, first = step
        isolate(pk != 'ao'); set_mode(mode); set_target(imgs[pk]); sc.cycles.samples = samp
        sc.render.bake.margin = 10; sc.render.bake.margin_type = 'EXTEND'
        sel = hs + [o]; select(sel, o); w, a, r = view3d()
        with bpy.context.temp_override(window=w, area=a, region=r, active_object=o, selected_objects=sel, object=o):
            bpy.ops.object.bake(type=typ, use_selected_to_active=bool(hs), cage_extrusion=.035, max_ray_distance=.12, use_clear=first, margin=10,
                                normal_space='TANGENT', target='IMAGE_TEXTURES')
    def save():
        set_mode(0)
        for o in sc.objects:
            if o.type == 'MESH': o.hide_render = False
        for k, im in imgs.items():
            im.filepath_raw = os.path.join(outdir, key + '_' + k + '.png'); im.file_format = 'PNG'; im.save()
        log('baked', key, 'saved to', outdir)
    return steps, run, save, imgs

QUEUE = {'steps': [], 'i': 0, 'done': True, 'err': None, 'label': ''}
def start_queue(label, steps, run, after=None):
    QUEUE.update(steps=steps, i=0, done=False, err=None, label=label)
    def tick():
        if bpy.app.is_job_running('RENDER') or bpy.app.is_job_running('OBJECT_BAKE'): return .5
        if QUEUE['i'] >= len(QUEUE['steps']):
            try:
                if after: after()
            except Exception as e: QUEUE['err'] = repr(e)
            QUEUE['done'] = True; return None
        st = QUEUE['steps'][QUEUE['i']]
        try: run(st)
        except Exception as e:
            QUEUE['err'] = '%s step %d: %r' % (label, QUEUE['i'], e); QUEUE['done'] = True; log(QUEUE['err']); return None
        QUEUE['i'] += 1; return .05
    bpy.app.timers.register(tick, first_interval=.2)

def preview_baked(key, lo, imgs):
    """put the baked maps on the game model (so it can be looked at in the viewport as it will look in the game)"""
    m = bpy.data.materials.get('vk2_baked_' + key) or bpy.data.materials.new('vk2_baked_' + key); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for x in list(N): N.remove(x)
    o = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], o.inputs[0])
    tc = N.new('ShaderNodeTexImage'); tc.image = imgs['c']; ta = N.new('ShaderNodeTexImage'); ta.image = imgs['ao']
    mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .75
    L.new(tc.outputs[0], mu.inputs[6]); L.new(ta.outputs[0], mu.inputs[7]); L.new(mu.outputs[2], bs.inputs['Base Color'])
    tn = N.new('ShaderNodeTexImage'); tn.image = imgs['n']; nm = N.new('ShaderNodeNormalMap'); L.new(tn.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], bs.inputs['Normal'])
    tm = N.new('ShaderNodeTexImage'); tm.image = imgs['m']; sp = N.new('ShaderNodeSeparateColor'); L.new(tm.outputs[0], sp.inputs[0])
    tcol = N.new('ShaderNodeRGB'); tcol.outputs[0].default_value = (.13, .3, .06, 1)   # Dawgs green for the army parts
    mt = N.new('ShaderNodeMix'); mt.data_type = 'RGBA'; mt.blend_type = 'MULTIPLY'; L.new(sp.outputs[0], mt.inputs[0]); L.new(mu.outputs[2], mt.inputs[6]); L.new(tcol.outputs[0], mt.inputs[7])
    L.new(mt.outputs[2], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6
    L.new(sp.outputs[1], bs.inputs['Emission Strength']); L.new(tc.outputs[0], bs.inputs['Emission Color'])
    for ob in lo:
        ob.data.materials.clear(); ob.data.materials.append(m)

def join(objs, name, col, ratio=None):
    """one mesh from several (world space, UVs kept), optionally decimated (LOD)"""
    bm = bmesh.new()
    for o in objs:
        me = o.data.copy(); me.transform(o.matrix_world); bm.from_mesh(me); bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); col.objects.link(ob)
    if ratio:
        md = ob.modifiers.new('dec', 'DECIMATE'); md.ratio = ratio; md.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me2 = bpy.data.meshes.new_from_object(ev)
        ob.modifiers.clear(); old = ob.data; ob.data = me2; bpy.data.meshes.remove(old)
    ob['grp'] = name; return ob

def export_part(o, k=1.0):
    """an object -> {p, uv, nm, n} in the game's baked format (game axes, mm int16, uv uint16, normal int8)"""
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh()
    me.calc_loop_triangles(); W = o.matrix_world; R3 = W.to_3x3().normalized()
    uvl = me.uv_layers.active.data; cn = me.corner_normals
    P = []; U = []; NN = []
    for t in me.loop_triangles:
        for li in t.loops:
            v = W @ me.vertices[me.loops[li].vertex_index].co; n = (R3 @ cn[li].vector).normalized(); uv = uvl[li].uv
            P += [round(v.x * k * 1000), round(v.z * k * 1000), round(-v.y * k * 1000)]
            NN += [max(-127, min(127, round(n.x * 127))), max(-127, min(127, round(n.z * 127))), max(-127, min(127, round(-n.y * 127)))]
            U += [max(0, min(65535, round(uv.x * 65535))), max(0, min(65535, round(uv.y * 65535)))]
    ev.to_mesh_clear()
    b64 = lambda fmt, a: base64.b64encode(struct.pack('<%d%s' % (len(a), fmt), *a)).decode()
    return {'p': b64('h', P), 'uv': b64('H', U), 'nm': b64('b', NN), 'n': len(P) // 9}

def gpos(v, k=1.0):
    """Blender point -> game [x, y, z] (rounded)"""
    return [round(v[0] * k, 4), round(v[2] * k, 4), round(-v[1] * k, 4)]

# ------------------------------------------------------------------ (Technical v3) a crewman from the game's own soldier kit
# gunner.json: one of the game's soldiers (tex/marine/skint.js) re-posed with his hands on the gun grips (made by tech3/gunner.py):
# hi = the full kit (body + helmet) with its own textures, lo = a decimated copy for the game model (baked into the vehicle atlas).
KIT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit')
def soldier_mat(tex):
    """the soldier's own maps, with the kit's bake modes: 0 beauty, 1 mask (army R from its mask, glow G), 2 flat albedo"""
    m = bpy.data.materials.get('vk2s_' + tex)
    if m: return m
    m = bpy.data.materials.new('vk2s_' + tex); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for x in list(N): N.remove(x)
    def nd(t, x, y):
        n = N.new(t); n.location = (x, y); return n
    def im(path, colour):
        n = nd('ShaderNodeTexImage', -800, 0); n.image = bpy.data.images.load(path, check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'; return n
    out = nd('ShaderNodeOutputMaterial', 900, 0); tc = im(os.path.join(KIT_DIR, tex + '_c.jpg'), True)
    tm = im(os.path.join(KIT_DIR, tex + '_m.png'), False); tn = im(os.path.join(KIT_DIR, tex + '_n.jpg'), False)
    sp = nd('ShaderNodeSeparateColor', -500, -200); L.new(tm.outputs[0], sp.inputs[0])
    # the game greys the army-colour areas before tinting them: the same here, so the atlas holds grey there like the 'team' paint
    bw = nd('ShaderNodeRGBToBW', -500, 200); L.new(tc.outputs[0], bw.inputs[0])
    gm = nd('ShaderNodeMath', -350, 200); gm.operation = 'MULTIPLY_ADD'; L.new(bw.outputs[0], gm.inputs[0]); gm.inputs[1].default_value = 1.2; gm.inputs[2].default_value = .08
    gy = nd('ShaderNodeCombineColor', -200, 200); [L.new(gm.outputs[0], gy.inputs[i]) for i in range(3)]
    mx = nd('ShaderNodeMix', 0, 200); mx.data_type = 'RGBA'; L.new(sp.outputs[0], mx.inputs[0]); L.new(tc.outputs[0], mx.inputs[6]); L.new(gy.outputs[0], mx.inputs[7])
    bs = nd('ShaderNodeBsdfPrincipled', 300, 200); L.new(mx.outputs[2], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6
    nm = nd('ShaderNodeNormalMap', 100, -100); L.new(tn.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], bs.inputs['Normal'])
    mg = nd('ShaderNodeGroup', 300, -300); mg.node_tree = mode_group()
    mk = nd('ShaderNodeCombineColor', 100, -400); L.new(sp.outputs[0], mk.inputs[0]); L.new(sp.outputs[1], mk.inputs[1])
    em = nd('ShaderNodeEmission', 500, -300); L.new(mk.outputs[0], em.inputs[0])
    ea = nd('ShaderNodeEmission', 500, -450); L.new(mx.outputs[2], ea.inputs[0])
    s1 = nd('ShaderNodeMath', 500, -600); s1.operation = 'COMPARE'; s1.inputs[1].default_value = 1; s1.inputs[2].default_value = .1; L.new(mg.outputs[0], s1.inputs[0])
    s2 = nd('ShaderNodeMath', 500, -700); s2.operation = 'COMPARE'; s2.inputs[1].default_value = 2; s2.inputs[2].default_value = .1; L.new(mg.outputs[0], s2.inputs[0])
    m1 = nd('ShaderNodeMixShader', 700, 100); L.new(s1.outputs[0], m1.inputs[0]); L.new(bs.outputs[0], m1.inputs[1]); L.new(em.outputs[0], m1.inputs[2])
    m2 = nd('ShaderNodeMixShader', 800, 100); L.new(s2.outputs[0], m2.inputs[0]); L.new(m1.outputs[0], m2.inputs[1]); L.new(ea.outputs[0], m2.inputs[2])
    L.new(m2.outputs[0], out.inputs[0]); return m

GUNNER = None
def gunner_data():
    global GUNNER
    if GUNNER is None: GUNNER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gunner.json')))
    return GUNNER

class GunnerHi:
    """the gunner's high model (the soldier's own meshes and maps) as part of a group, e.g. the turret"""
    def __init__(s, grp, Mx): s.name = grp; s.lvl = 'hi'; s.M = Mx
    def obj(s, col):
        G = gunner_data(); bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); mats = []
        for n, p in G['parts'].items():
            mats.append(soldier_mat(p['tex'])); mi = len(mats) - 1; V = p['V']; UV = p['UV']
            for i in range(0, len(V) // 3, 3):
                vs = [bm.verts.new(s.M @ Vector(V[(i + k) * 3:(i + k) * 3 + 3])) for k in range(3)]
                try: f = bm.faces.new(vs)
                except ValueError: continue
                f.material_index = mi
                for k, lp in enumerate(f.loops): lp[uvl].uv = UV[(i + k) * 2:(i + k) * 2 + 2]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
        me = bpy.data.meshes.new('gunner_hi'); bm.normal_update(); bm.to_mesh(me); bm.free()
        for m in mats: me.materials.append(m)
        me.shade_smooth(); ob = bpy.data.objects.new('gunner_hi', me); col.objects.link(ob); ob['grp'] = s.name; ob['lvl'] = 'hi'; return ob

def gunner_lo(P, Mx, mat='uniform'):
    """the gunner's game model merged into a Part (it gets its UVs and colours from the bake like the rest)"""
    G = gunner_data()['lo']; bm = bmesh.new(); V = G['V']; vs = [bm.verts.new(Vector(V[i:i + 3])) for i in range(0, len(V), 3)]
    F = G['F']
    for i in range(0, len(F), 3):
        try: bm.faces.new([vs[F[i]], vs[F[i + 1]], vs[F[i + 2]]])
        except ValueError: pass
    P.merge(bm, Mx, mat)
