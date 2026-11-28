# Dawgs Uprising: the fortifications that replace the sandbags (v25.6x). Two families, picked from the concept sheet:
#   A  gabions: welded-mesh baskets lined with geotextile and filled with earth, steel corner rods, a bolted olive armour cap
#      with a hazard edge on the enemy face. Field positions: Towns, Airbases, the map's abandoned bunkers, the menu backdrop.
#   B  blast walls: chamfered precast concrete T-wall modules on a footing, form-tie holes, steel joint plates, lifting loops,
#      a hazard band and a stencilled number; a variant carries a steel embrasure shield. HQs and Fortresses.
# Each module is modelled in detail (high) and as a low-poly game mesh (low); the detail is baked into ONE shared atlas
# (colour + tangent normal). Surfaces use CC0 PBR materials from ambientCG (see cc0/CREDITS.md).
# Modules are modelled at real size in metres, the outer (enemy) face toward +Y, length along X, standing on Z=0.
# Exported in game units (x along the wall, y up, outer face toward -z, scale GS) as tex/fort/ftex.js + the atlas jpgs.
#
#   python3 fort_game.py            build, QA, bake, export   (env: RES=2048 BS=4 GS=.6 STILLS=1)
import bpy, bmesh, math, os, sys, json, base64, struct, random
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
CC0 = os.path.join(HERE, 'cc0')
OUT = os.path.join(HERE, 'out'); os.makedirs(os.path.join(OUT, 'tex', 'fort'), exist_ok=True)
RES = int(os.environ.get('RES', '2048')); BS = int(os.environ.get('BS', '4')); GS = float(os.environ.get('GS', '.6'))
STILLS = os.environ.get('STILLS', '1') == '1'
rnd = random.Random(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene

# ------------------------------------------------------------------ materials: ambientCG PBR sets, box-projected in object space
def _img(path, color=True):
    im = bpy.data.images.load(path, check_existing=True)
    if not color: im.colorspace_settings.name = 'Non-Color'
    return im

def pbr(name, folder, scale=1.0, tint=None, tint_k=1.0, rough_mul=1.0, metal=None, grime=True, nstr=1.0, desat=0.0, bright=1.0):
    """an ambientCG set (Color, Roughness, NormalGL[, Metalness]) on box projection; optional tint (multiply), and grime:
    darker and browner toward the ground (world height), as the game's other baked pieces"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], out.inputs[0])
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    base = os.path.join(CC0, folder, folder + '_1K-JPG_')
    def tex(kind, color=True):
        p = base + kind + '.jpg'
        if not os.path.exists(p): return None
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = _img(p, color); t.projection = 'BOX'; t.projection_blend = .25
        nt.links.new(mp.outputs[0], t.inputs['Vector']); return t
    col = tex('Color'); c_out = col.outputs['Color']
    if desat or bright != 1.0:   # repaint: take the set's wear and chips, drop its own paint colour
        hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 1 - desat; hs.inputs['Value'].default_value = bright
        nt.links.new(c_out, hs.inputs['Color']); c_out = hs.outputs['Color']
    if tint is not None:
        hsv = nt.nodes.new('ShaderNodeMix'); hsv.data_type = 'RGBA'; hsv.blend_type = 'MULTIPLY'; hsv.inputs['Factor'].default_value = tint_k
        nt.links.new(c_out, hsv.inputs[6]); hsv.inputs[7].default_value = (*tint, 1); c_out = hsv.outputs[2]
    if grime:
        gp = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(gp.outputs['Position'], sep.inputs[0])
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.0; r.color_ramp.elements[0].color = (.55, .45, .33, 1)
        r.color_ramp.elements[1].position = .35; r.color_ramp.elements[1].color = (1, 1, 1, 1); nt.links.new(sep.outputs['Z'], r.inputs[0])
        g = nt.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.blend_type = 'MULTIPLY'; g.inputs['Factor'].default_value = 1
        nt.links.new(c_out, g.inputs[6]); nt.links.new(r.outputs[0], g.inputs[7]); c_out = g.outputs[2]
    nt.links.new(c_out, b.inputs['Base Color'])
    ro = tex('Roughness', False)
    if ro:
        if rough_mul != 1.0:
            mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = rough_mul
            nt.links.new(ro.outputs['Color'], mm.inputs[0]); nt.links.new(mm.outputs[0], b.inputs['Roughness'])
        else: nt.links.new(ro.outputs['Color'], b.inputs['Roughness'])
    me_ = tex('Metalness', False)
    if metal is not None: b.inputs['Metallic'].default_value = metal
    elif me_: nt.links.new(me_.outputs['Color'], b.inputs['Metallic'])
    nm = tex('NormalGL', False)
    if nm:
        n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = nstr
        nt.links.new(nm.outputs['Color'], n.inputs['Color']); nt.links.new(n.outputs[0], b.inputs['Normal'])
    return m

def flat(name, col, rough=.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

OLIVE = (.42, .47, .30)
M = dict(
    fabric=pbr('geotextile', 'Fabric086', 2.2, tint=(.40, .34, .23), nstr=.8),
    fill=pbr('fill', 'Ground081', .9, tint=(.55, .45, .34), nstr=1.2),
    gravel=pbr('gravel', 'Gravel041', 1.4, tint=(.8, .74, .62)),
    wire=pbr('wire', 'PaintedMetal006', 3.0, tint=(.30, .30, .28), tint_k=1.0, metal=.7, grime=True, desat=.95, bright=1.0),
    plate=pbr('plate', 'PaintedMetal006', 1.2, tint=OLIVE, tint_k=1.0, desat=.85, bright=1.6),
    hazard=pbr('hazard', 'PaintedMetal016', 1.1),
    conc=pbr('concrete', 'Concrete042A', .55),
    conc2=pbr('concrete2', 'Concrete031', .5, tint=(.92, .92, .9)),
    rust=pbr('rust', 'Rust009', 2.0),
    dark=flat('tiehole', (.05, .05, .05), .9),
    paint=flat('stencil', (.78, .76, .68), .7),
    steel=pbr('steel', 'PaintedMetal006', 2.0, tint=(.34, .36, .30), tint_k=1.0, metal=.5, desat=.9, bright=1.4),
)

# ------------------------------------------------------------------ helpers
def link(o, coll=None): (coll or SC.collection).objects.link(o); return o

def mesh_obj(name, bm, mat, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return link(bpy.data.objects.new(name, me))

def box(name, mat, size, loc, rot=(0, 0, 0), bevel=0.0, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = mesh_obj(name, bm, mat); o.location = loc; o.rotation_euler = rot
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    return o

def cyl(name, mat, r, h, loc, rot=(0, 0, 0), n=12):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=h)
    o = mesh_obj(name, bm, mat, True); o.location = loc; o.rotation_euler = rot; return o

def prism(name, mat, prof, length, loc=(0, 0, 0), bevel=0.0):
    """extrude a (y, z) profile along X, centred"""
    bm = bmesh.new()
    a = [bm.verts.new((-length / 2, y, z)) for y, z in prof]; b = [bm.verts.new((length / 2, y, z)) for y, z in prof]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(len(prof)): bm.faces.new((a[i], a[(i + 1) % len(prof)], b[(i + 1) % len(prof)], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm, mat); o.location = loc
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
    return o

def bolts(prefix, pts, axis_rot, r=.016, h=.018):
    return [cyl(prefix, M['steel'], r, h, p, axis_rot, 6) for p in pts]

def torus_half(name, mat, R, r, loc, rot):
    bm = bmesh.new(); seg, ring = 10, 6
    rows = []
    for i in range(seg + 1):
        a = math.pi * i / seg; c = Vector((R * math.cos(a), 0, R * math.sin(a)))
        rows.append([bm.verts.new(c + Vector((math.cos(a) * r * math.cos(b), r * math.sin(b), math.sin(a) * r * math.cos(b)))) for b in [2 * math.pi * k / ring for k in range(ring)]])
    for i in range(seg):
        for k in range(ring): bm.faces.new((rows[i][k], rows[i][(k + 1) % ring], rows[i + 1][(k + 1) % ring], rows[i + 1][k]))
    o = mesh_obj(name, bm, mat, True); o.location = loc; o.rotation_euler = rot; return o

# every module: (high parts, low parts, footprint)
MODS = {}
def module(key, ox):
    MODS[key] = {'hi': [], 'lo': [], 'ox': ox}
    return MODS[key]

def place(objs, ox):
    for o in objs: o.location.x += ox

# ------------------------------------------------------------------ A: gabion basket (L 1.0, D 1.0, H 1.05)
GL, GD, GH = 1.0, 1.0, 1.05
def gabion(key, ox):
    md = module(key, ox); hi = md['hi']
    # geotextile liner, pillowing out between the wires
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(GL - .03, GD - .03, GH - .05), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, (GH - .05) / 2), verts=bm.verts); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=24, use_grid_fill=True)
    N = 13
    for v in bm.verts:   # pillows: each mesh square bulges out a little, most at the bottom (the fill's weight)
        p = v.co; ax = [abs(p.x) / ((GL - .03) / 2), abs(p.y) / ((GD - .03) / 2)]
        side = 0 if ax[0] > ax[1] else 1
        if p.z < .02 or p.z > GH - .07: continue
        u = (p.y if side == 0 else p.x) / (GL / N); w = p.z / (GH / N)
        pil = (math.sin(math.pi * (u % 1)) * math.sin(math.pi * (w % 1))) ** .7
        sag = .02 + .03 * (1 - p.z / GH)
        n = Vector((math.copysign(1, p.x), 0, 0)) if side == 0 else Vector((0, math.copysign(1, p.y), 0))
        v.co += n * (pil * .012 + sag * (1 - abs((p.y if side == 0 else p.x) / (GL / 2)) ** 4))
    li = mesh_obj(key + '_liner', bm, M['fabric'], True); hi.append(li)
    # earth fill on top, lumpy
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=16, y_segments=16, size=.5)
    bmesh.ops.scale(bm, vec=(GL - .06, GD - .06, 1), verts=bm.verts)
    for v in bm.verts: v.co.z = GH - .07 + .035 * math.sin(v.co.x * 17 + 1.3) * math.cos(v.co.y * 13) + .02 * rnd.random()
    hi.append(mesh_obj(key + '_fill', bm, M['fill'], True))
    # welded mesh cage
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(GL, GD, GH), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, GH / 2), verts=bm.verts); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=N - 1, use_grid_fill=True)
    top = [f for f in bm.faces if f.normal.z > .9]; bmesh.ops.delete(bm, geom=top, context='FACES')   # open top
    cg = mesh_obj(key + '_cage', bm, M['wire']); w = cg.modifiers.new('w', 'WIREFRAME'); w.thickness = .008; w.use_relative_offset = False; w.use_even_offset = False
    hi.append(cg)
    # coil-hinge rods at the corners and a top rail of rebar
    for sx in (-1, 1):
        for sy in (-1, 1): hi.append(cyl(key + '_rod', M['steel'], .012, GH + .02, (sx * GL / 2, sy * GD / 2, GH / 2 + .01), (0, 0, 0), 8))
    # the armour cap (enemy face, +Y): an olive plate with a hazard edge, bolted through the mesh
    hi.append(box(key + '_cap', M['plate'], (GL - .02, .03, .24), (0, GD / 2 + .025, GH - .13), bevel=.008))
    hi.append(box(key + '_capH', M['hazard'], (GL - .02, .034, .05), (0, GD / 2 + .028, GH - .015), bevel=.004))
    hi.append(box(key + '_capT', M['plate'], (GL - .02, .14, .025), (0, GD / 2 - .04, GH + .005), bevel=.005))   # the lip over the top
    hi += bolts(key + '_bolt', [((i - 2) * .21, GD / 2 + .043, z) for i in range(5) for z in (GH - .2, GH - .07)], (math.pi / 2, 0, 0))
    # low: the basket as an octagonal prism (chamfered corners), the cap and its lip
    c = .035
    prof = [(-GL / 2 + c, -GD / 2), (GL / 2 - c, -GD / 2), (GL / 2, -GD / 2 + c), (GL / 2, GD / 2 - c), (GL / 2 - c, GD / 2), (-GL / 2 + c, GD / 2), (-GL / 2, GD / 2 - c), (-GL / 2, -GD / 2 + c)]
    bm = bmesh.new(); bot = [bm.verts.new((x, y, 0)) for x, y in prof]; topv = [bm.verts.new((x, y, GH - .02)) for x, y in prof]
    bm.faces.new(bot[::-1]); bm.faces.new(topv)
    for i in range(8): bm.faces.new((bot[i], bot[(i + 1) % 8], topv[(i + 1) % 8], topv[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); md['lo'].append(mesh_obj(key + '_lo', bm, None))
    md['lo'].append(box(key + '_locap', None, (GL - .02, .05, .3), (0, GD / 2 + .025, GH - .12)))
    md['fp'] = (GL / 2, GD / 2 + .05, GH + .02)
    place(hi + md['lo'], ox)

# ------------------------------------------------------------------ B: precast T-wall module (L 1.25, footing D .9, H 1.3)
BL = 1.25
TW = [(-.45, 0), (.45, 0), (.45, .2), (.17, .28), (.13, 1.22), (.09, 1.3), (-.09, 1.3), (-.13, 1.22), (-.17, .28), (-.45, .2)]
def twall(key, ox, shield=False, num='07', alt=False):
    md = module(key, ox); hi = md['hi']
    body = prism(key + '_body', M['conc2'] if alt else M['conc'], TW, BL - .02, bevel=.018); hi.append(body)
    # form-tie holes on both faces, joint plates at the ends, lifting loops on top
    def face_y(z): return .17 - .04 * (z - .28) / .94
    for s in (-1, 1):
        for x in (-.4, 0, .4):
            for z in (.55, 1.0):
                y = face_y(z) * s; hi.append(cyl(key + '_tie', M['dark'], .02, .03, (x, y, z), (math.pi / 2 - s * .04, 0, 0), 8))
    for ex in (-1, 1):
        hi.append(box(key + '_joint', M['steel'], (.012, .3, .95), (ex * (BL / 2 - .01), 0, .75), bevel=.003))
        hi += bolts(key + '_jb', [(ex * (BL / 2 - .002), y, z) for y in (-.09, .09) for z in (.4, .7, 1.0)], (0, math.pi / 2, 0), .014, .014)
    for x in (-.32, .32): hi.append(torus_half(key + '_loop', M['rust'], .07, .014, (x, 0, 1.3), (0, 0, 0)))
    # hazard band and a stencilled number on the enemy face (+Y), leaning with it
    tilt = math.atan2(.04, .94)
    hi.append(box(key + '_haz', M['hazard'], (BL - .1, .012, .09), (0, face_y(1.12) + .004, 1.12), (tilt, 0, 0)))
    tx = bpy.data.curves.new(key + '_num', 'FONT'); tx.body = num; tx.size = .2; tx.align_x = 'CENTER'; tx.extrude = .002
    try: tx.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', check_existing=True)
    except Exception: pass
    to = link(bpy.data.objects.new(key + '_num', tx)); to.data.materials.append(M['paint'])
    to.location = (.3, face_y(.72) + .006, .65); to.rotation_euler = (math.pi / 2 + tilt, 0, math.pi); hi.append(to)
    if shield:   # steel embrasure shield bolted on top: a slit to fire through
        for s in (-1, 1): hi.append(box(key + '_sh', M['plate'], (.36, .05, .44), (s * .28, .02, 1.3 + .22), bevel=.01))
        hi.append(box(key + '_shT', M['plate'], (.92, .05, .12), (0, .02, 1.3 + .5), bevel=.01))
        hi.append(box(key + '_shH', M['hazard'], (.92, .056, .035), (0, .02, 1.3 + .575)))
        for s in (-1, 1): hi.append(box(key + '_shB', M['steel'], (.06, .26, .05), (s * .42, -.08, 1.33), bevel=.005))
        hi += bolts(key + '_shb', [(s * .28 + d, .05, 1.3 + z) for s in (-1, 1) for d in (-.1, .1) for z in (.08, .36)], (math.pi / 2, 0, 0))
    # low: the profile without its chamfers, the joint plates as part of the ends (baked), the shield as three slabs
    md['lo'].append(prism(key + '_lo', None, TW, BL - .02))
    if shield:
        for s in (-1, 1): md['lo'].append(box(key + '_losh', None, (.36, .07, .44), (s * .28, .02, 1.3 + .22)))
        md['lo'].append(box(key + '_loshT', None, (.92, .07, .16), (0, .02, 1.3 + .51)))
    md['fp'] = (BL / 2, .45, 1.3 + (.6 if shield else 0))
    place(hi + md['lo'], ox)

gabion('gab', 0.0)
twall('blast', 2.2, num='07')
twall('blastB', 4.0, num='12', alt=True)
twall('blastS', 5.8, shield=True, num='03')

# ------------------------------------------------------------------ QA: nothing below the floor, nothing floating, sizes
dg = bpy.context.evaluated_depsgraph_get()
issues = []
for k, md in MODS.items():
    for o in md['hi']:
        ev = o.evaluated_get(dg)
        if o.type == 'FONT': continue
        zs = [(o.matrix_world @ v.co).z for v in ev.data.vertices] if ev.data and len(ev.data.vertices) else [0]
        if min(zs) < -.005: issues.append('%s below the floor (%.3f)' % (o.name, min(zs)))
    lz = [min((o.matrix_world @ v.co).z for v in o.data.vertices) for o in md['lo'] if o.type == 'MESH']
    if lz and min(lz) > .01: issues.append('%s low floats' % k)
print('QA', 'issues:', len(issues), issues[:8], flush=True)

# ------------------------------------------------------------------ stills of the high models (Cycles)
def stills(path, objs_vis=None, cam_from=(1.2, 8.4, 3.3), at=(2.9, 0, .6), lens=35, res=(1600, 700)):
    world = SC.world or bpy.data.worlds.new('w'); SC.world = world; world.use_nodes = True
    wn = world.node_tree; bg = wn.nodes['Background']
    if 'sky' not in wn.nodes:
        sky = wn.nodes.new('ShaderNodeTexSky'); sky.name = 'sky'
        for st in ('MULTIPLE_SCATTERING', 'NISHITA'):
            try: sky.sky_type = st; break
            except Exception: pass
        try: sky.sun_disc = False
        except Exception: pass
        sky.sun_elevation = math.radians(30); wn.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .05
    if 'sun' not in bpy.data.objects:
        s = link(bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))); s.data.energy = 3.0; s.data.angle = math.radians(3)
        s.rotation_euler = (math.radians(52), 0, math.radians(-35))
    if 'floor' not in bpy.data.objects:
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=30); fl = mesh_obj('floor', bm, M['gravel']); fl.location.z = -.001
    cam = bpy.data.objects.get('cam') or link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
    cam.data.lens = lens; SC.camera = cam; cam.location = cam_from
    cam.rotation_euler = (Vector(at) - Vector(cam_from)).to_track_quat('-Z', 'Y').to_euler()
    SC.render.engine = 'CYCLES'; SC.cycles.device = 'CPU'; SC.cycles.samples = 40
    try: SC.cycles.use_denoising = True
    except Exception: pass
    SC.render.resolution_x, SC.render.resolution_y = res
    try: SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Punchy'
    except Exception: pass
    if objs_vis is not None:
        for o in bpy.data.objects:
            if o.type in ('MESH', 'FONT'): o.hide_render = o.name != 'floor' and o not in objs_vis
    SC.render.filepath = path; bpy.ops.render.render(write_still=True); print('still', path, flush=True)

ALL_HI = [o for md in MODS.values() for o in md['hi']]
ALL_LO = [o for md in MODS.values() for o in md['lo']]
if STILLS:
    stills(os.path.join(OUT, 'hi_front.png'), ALL_HI)
    stills(os.path.join(OUT, 'hi_back.png'), ALL_HI, cam_from=(4.6, -8.2, 3.0), at=(2.9, 0, .6))

# ------------------------------------------------------------------ bake: every high part joined (per module), lows joined with a group id
for o in bpy.context.selected_objects: o.select_set(False)
hs = []
for o in ALL_HI:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
    ob = link(bpy.data.objects.new('hi_' + o.name, me)); hs.append(ob)
for o in hs: o.select_set(True)
bpy.context.view_layer.objects.active = hs[0]; bpy.ops.object.join(); HI = bpy.context.view_layer.objects.active; HI.name = 'HIGH'; HI.select_set(False)
for o in ALL_HI: o.hide_render = True; o.hide_set(True)
GID = {}
lows = []
for k, md in MODS.items():
    gi = GID.setdefault(k, len(GID))
    for o in md['lo']:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); ob = link(bpy.data.objects.new('lp_' + o.name, me))
        a = ob.data.attributes.new('grp', 'INT', 'FACE')
        for i in range(len(ob.data.polygons)): a.data[i].value = gi
        lows.append(ob)
for o in ALL_LO: o.hide_render = True; o.hide_set(True)
for o in bpy.context.selected_objects: o.select_set(False)
for o in lows: o.select_set(True)
bpy.context.view_layer.objects.active = lows[0]; bpy.ops.object.join(); LOW = bpy.context.view_layer.objects.active; LOW.name = 'LOW'
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.004, area_weight=0.0); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.003, rotate=True)
bpy.ops.object.mode_set(mode='OBJECT'); LOW.select_set(False)
print('low tris', sum(len(p.vertices) - 2 for p in LOW.data.polygons), flush=True)

SC.render.engine = 'CYCLES'; SC.cycles.samples = BS; SC.cycles.device = 'CPU'
def bake(kind):
    img = bpy.data.images.new('f_' + kind, RES, RES, alpha=False)
    if kind == 'normal': img.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new('bk'); mat.use_nodes = True; tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mat.node_tree.nodes.active = tn
    LOW.data.materials.clear(); LOW.data.materials.append(mat)
    for o in bpy.context.selected_objects: o.select_set(False)
    HI.hide_set(False); HI.select_set(True); LOW.select_set(True); bpy.context.view_layer.objects.active = LOW
    b = SC.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .06; b.max_ray_distance = .14; b.margin = 8
    if kind == 'color': b.use_pass_direct = False; b.use_pass_indirect = False; b.use_pass_color = True; bpy.ops.object.bake(type='DIFFUSE')
    else: b.normal_space = 'TANGENT'; bpy.ops.object.bake(type='NORMAL')
    p = os.path.join(OUT, 'f_' + kind + '.png'); img.filepath_raw = p; img.file_format = 'PNG'; img.save(); print('baked', kind, flush=True)
bake('color'); bake('normal')

# ------------------------------------------------------------------ export: game units (x along, y up, outer face -z), mm int16
def cv(v, ox): return ((v.x - ox) * GS, v.z * GS, -v.y * GS)
def cvn(n): return (n.x, n.z, -n.y)
def export(gi, ox):
    me = LOW.data; me.calc_loop_triangles(); ul = me.uv_layers.active.data; CN = me.corner_normals; at = me.attributes['grp'].data
    P = []; U = []; Nn = []
    for tr in me.loop_triangles:
        if at[tr.polygon_index].value != gi: continue
        for li, vi in zip(tr.loops, tr.vertices):
            p = cv(me.vertices[vi].co, ox); n = cvn(Vector(CN[li].vector)); u = ul[li].uv
            P += [int(round(c * 1000)) for c in p]; U += [int(round(max(0, min(1, u.x)) * 65535)), int(round(max(0, min(1, u.y)) * 65535))]
            Nn += [max(-127, min(127, int(round(c * 127)))) for c in n]
    b64 = lambda fmt, a: base64.b64encode(struct.pack(fmt % len(a), *a)).decode()
    return {'p': b64('<%dh', P), 'uv': b64('<%dH', U), 'nm': b64('<%db', Nn), 'n': len(P) // 9}
res = {'tex': 'fort', 'gs': GS, 'parts': {}}
for k, md in MODS.items():
    d = export(GID[k], md['ox']); fp = md['fp']; d['fp'] = [round(fp[0] * GS, 3), round(fp[1] * GS, 3), round(fp[2] * GS, 3)]
    res['parts'][k] = d; print('export', k, d['n'], 'tris', d['fp'], flush=True)
os.makedirs(os.path.join(OUT, 'tex', 'fort'), exist_ok=True)
open(os.path.join(OUT, 'tex', 'fort', 'ftex.js'), 'w').write('window.FTEX=' + json.dumps(res, separators=(',', ':')) + ';\n')
from PIL import Image
Image.open(os.path.join(OUT, 'f_color.png')).convert('RGB').save(os.path.join(OUT, 'tex', 'fort', 'fort_c.jpg'), quality=87)
Image.open(os.path.join(OUT, 'f_normal.png')).convert('RGB').save(os.path.join(OUT, 'tex', 'fort', 'fort_n.jpg'), quality=90)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'fort_bake.blend'))
if STILLS:   # the game meshes with the baked atlas: what the game will draw
    pm = bpy.data.materials.new('baked'); pm.use_nodes = True; nt = pm.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75
    ci = nt.nodes.new('ShaderNodeTexImage'); ci.image = bpy.data.images.load(os.path.join(OUT, 'f_color.png')); nt.links.new(ci.outputs[0], b.inputs['Base Color'])
    ni = nt.nodes.new('ShaderNodeTexImage'); ni.image = bpy.data.images.load(os.path.join(OUT, 'f_normal.png')); ni.image.colorspace_settings.name = 'Non-Color'
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(ni.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    LOW.data.materials.clear(); LOW.data.materials.append(pm); LOW.hide_render = False; LOW.hide_set(False); HI.hide_render = True
    stills(os.path.join(OUT, 'lo_front.png'), [LOW]); stills(os.path.join(OUT, 'lo_back.png'), [LOW], cam_from=(4.6, -8.2, 3.0), at=(2.9, 0, .6))
print('done', flush=True)
