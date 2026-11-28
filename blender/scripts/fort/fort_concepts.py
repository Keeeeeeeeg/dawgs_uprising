# Dawgs Uprising: fortification concepts to replace the sandbags (quick blockout sketches, not final art).
# Three original designs, each shown as a curved firing nest plus a straight wall run, with a soldier for scale:
#   A  Armoured gabions: welded-mesh baskets lined with geotextile and filled with earth, steel corner posts, a bolted
#      armour cap band with a hazard edge and the army stripe
#   B  Precast blast wall: chamfered concrete T-wall modules on a footing, steel edge plates and lifting lugs,
#      a hazard band and stencilled army stripe, a steel embrasure shield on some modules
#   C  Plated breastwork: angled armour plates bolted to I-beam posts, earth fill behind, a hazard lip along the top,
#      ribbed stiffeners and bolt rows
# Run headless:  python3 fort_concepts.py  (needs the bpy module)  ->  renders/<option>.png
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'renders')
os.makedirs(OUT, exist_ok=True)
SAMPLES = int(os.environ.get('FORT_SAMPLES', '48'))
RES = (int(os.environ.get('FORT_W', '960')), int(os.environ.get('FORT_H', '640')))
ARMY = (0.30, 0.55, 0.20)          # Dawgs green, as the mask would apply it
rnd = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ materials (procedural: concept only)
def nodes_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    return m, nt, bsdf

def noise(nt, scale, detail=6, rough=.6, coord='Object'):
    tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    nt.links.new(tc.outputs[coord], n.inputs['Vector']); return n

def ramp(nt, src, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); cr = r.color_ramp
    while len(cr.elements) > len(stops): cr.elements.remove(cr.elements[-1])
    while len(cr.elements) < len(stops): cr.elements.new(0.5)
    for el, (p, c) in zip(cr.elements, stops): el.position = p; el.color = (*c, 1)
    nt.links.new(src, r.inputs[0]); return r

def bump(nt, bsdf, h, strength=.25, dist=.02):
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    nt.links.new(h, b.inputs['Height']); nt.links.new(b.outputs[0], bsdf.inputs['Normal'])

def worn_paint(name, base, metal=(.42, .41, .38), wear=.55, scale=9):
    """painted steel: base colour, chipped to bare metal on edges and in noisy patches, grime toward the ground"""
    m, nt, bsdf = nodes_mat(name)
    n = noise(nt, scale, 10, .7); chips = ramp(nt, n.outputs['Fac'], [(wear, (0, 0, 0)), (wear + .04, (1, 1, 1))])
    geo = nt.nodes.new('ShaderNodeNewGeometry'); edge = ramp(nt, geo.outputs['Pointiness'], [(.52, (0, 0, 0)), (.56, (1, 1, 1))])
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; nt.links.new(chips.outputs[0], mx.inputs[0]); nt.links.new(edge.outputs[0], mx.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    nt.links.new(mx.outputs[0], mix.inputs['Factor']); mix.inputs[6].default_value = (*base, 1); mix.inputs[7].default_value = (*metal, 1)
    # grime: darker toward the ground
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); gp = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(gp.outputs['Position'], sep.inputs[0])
    g = ramp(nt, sep.outputs['Z'], [(0.0, (.5, .42, .32)), (.45, (1, 1, 1))])
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
    nt.links.new(mix.outputs[2], mul.inputs[6]); nt.links.new(g.outputs[0], mul.inputs[7])
    nt.links.new(mul.outputs[2], bsdf.inputs['Base Color'])
    nt.links.new(mx.outputs[0], bsdf.inputs['Metallic'])
    bsdf.inputs['Roughness'].default_value = .62
    bump(nt, bsdf, n.outputs['Fac'], .15, .01)
    return m

def concrete(name, tint=(.55, .54, .50)):
    m, nt, bsdf = nodes_mat(name)
    n = noise(nt, 6, 12, .65); n2 = noise(nt, 40, 4, .5)
    c = ramp(nt, n.outputs['Fac'], [(.3, tuple(x * .72 for x in tint)), (.55, tint), (.75, tuple(min(1, x * 1.12) for x in tint))])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); tc = nt.nodes.new('ShaderNodeTexCoord'); gp = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(gp.outputs['Position'], sep.inputs[0])
    g = ramp(nt, sep.outputs['Z'], [(0.0, (.40, .34, .26)), (.4, (1, 1, 1))])
    # vertical rain streaks
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'X'; w.inputs['Scale'].default_value = 9; w.inputs['Distortion'].default_value = 6
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    st = ramp(nt, w.outputs['Fac'], [(.0, (.80, .78, .74)), (.25, (1, 1, 1))])
    mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
    nt.links.new(c.outputs[0], mul.inputs[6]); nt.links.new(g.outputs[0], mul.inputs[7])
    mul2 = nt.nodes.new('ShaderNodeMix'); mul2.data_type = 'RGBA'; mul2.blend_type = 'MULTIPLY'; mul2.inputs['Factor'].default_value = .6
    nt.links.new(mul.outputs[2], mul2.inputs[6]); nt.links.new(st.outputs[0], mul2.inputs[7])
    nt.links.new(mul2.outputs[2], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .9
    bump(nt, bsdf, n2.outputs['Fac'], .35, .01)
    return m

def plain(name, col, rough=.8, metal=0.0, bscale=0, bstr=.2):
    m, nt, bsdf = nodes_mat(name); bsdf.inputs['Base Color'].default_value = (*col, 1)
    bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    if bscale: n = noise(nt, bscale, 8, .7); bump(nt, bsdf, n.outputs['Fac'], bstr, .02)
    return m

def earth(name, a=(.23, .17, .11), b=(.36, .29, .19), scale=4):
    m, nt, bsdf = nodes_mat(name); n = noise(nt, scale, 12, .7)
    c = ramp(nt, n.outputs['Fac'], [(.35, a), (.65, b)]); nt.links.new(c.outputs[0], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .97; n2 = noise(nt, 30, 6, .8); bump(nt, bsdf, n2.outputs['Fac'], .6, .03)
    return m

def hazard(name):
    m, nt, bsdf = nodes_mat(name); tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, 0)
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'DIAGONAL'; w.wave_profile = 'SAW'
    w.inputs['Scale'].default_value = 3.2; nt.links.new(mp.outputs[0], w.inputs['Vector'])
    c = ramp(nt, w.outputs['Fac'], [(.0, (.75, .52, .05)), (.5, (.03, .03, .03))]); c.color_ramp.interpolation = 'CONSTANT'
    n = noise(nt, 14, 8, .7); ch = ramp(nt, n.outputs['Fac'], [(.55, (0, 0, 0)), (.6, (1, 1, 1))])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; nt.links.new(ch.outputs[0], mix.inputs['Factor'])
    nt.links.new(c.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (.38, .36, .33, 1)
    nt.links.new(mix.outputs[2], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
    return m

M = dict(
    ground=earth('ground', (.20, .17, .11), (.30, .27, .17), 2.5),
    fill=earth('fill', (.22, .16, .10), (.33, .25, .16), 6),
    fabric=earth('geotextile', (.25, .22, .14), (.36, .32, .21), 9),
    wire=plain('wire', (.30, .30, .28), .45, 1.0),
    steel=worn_paint('steel', (.20, .22, .16)),
    plate=worn_paint('plate', (.27, .29, .21), wear=.6, scale=6),
    army=worn_paint('army', ARMY, wear=.62, scale=12),
    dark=plain('dark', (.07, .07, .07), .5, .6),
    conc=concrete('concrete', (.40, .39, .36)),
    conc2=concrete('concrete2', (.36, .36, .34)),
    hazard=hazard('hazard'),
    rust=plain('rust', (.30, .13, .05), .9, .2, 20, .3),
    olive=plain('soldier', (.12, .14, .09), .7), skin=plain('visor', (.12, .2, .25), .2, .5),
)

# ------------------------------------------------------------------ mesh helpers
COLL = {}
def link(obj, coll):
    COLL[coll].objects.link(obj); return obj

def box(coll, mat, size, loc, rot=(0, 0, 0), bevel=0.0, name='box', parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; me.materials.append(mat)
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
    if parent: o.parent = parent
    return link(o, coll)

def cyl(coll, mat, r, h, loc, rot=(0, 0, 0), verts=12, name='cyl', parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    if parent: o.parent = parent
    return link(o, coll)

def prism(coll, mat, profile, length, loc, yaw, bevel=0.012, name='prism'):
    """extrude a (y, z) profile along local x, centred; placed at loc, turned by yaw (radians)"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    a = [bm.verts.new((-length / 2, y, z)) for y, z in profile]; b = [bm.verts.new((length / 2, y, z)) for y, z in profile]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    n = len(profile)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = (0, 0, yaw); me.materials.append(mat)
    if bevel: md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2; md.limit_method = 'ANGLE'
    return link(o, coll)

BOLT_ME = None
def bolt(coll, loc, normal_rot, parent):
    global BOLT_ME
    if BOLT_ME is None:
        BOLT_ME = bpy.data.meshes.new('bolt'); bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.022, radius2=.022, depth=.025); bm.to_mesh(BOLT_ME); bm.free()
        BOLT_ME.materials.append(M['dark'])
    o = bpy.data.objects.new('bolt', BOLT_ME); o.location = loc; o.rotation_euler = normal_rot; o.parent = parent
    return link(o, coll)

def empty(coll, loc, yaw, name='piece'):
    e = bpy.data.objects.new(name, None); e.location = loc; e.rotation_euler = (0, 0, yaw); return link(e, coll)

def layout(R=1.75, a0=-72, a1=72, run=(2.4, 7.2, 0.55)):
    """slots (x, y, yaw, length) for a curved nest round the origin (open at the back, -y) plus a straight run to the right"""
    slots = []
    def arc(L):
        n = max(3, round(math.radians(a1 - a0) * R / L)); step = (a1 - a0) / n
        for i in range(n):
            t = math.radians(a0 + (i + .5) * step); slots.append((R * math.sin(t), R * math.cos(t), -t, math.radians(step) * R))
    def line(L):
        x0, x1, y = run; n = max(2, round((x1 - x0) / L)); step = (x1 - x0) / n
        for i in range(n): slots.append((x0 + (i + .5) * step, y, 0.0, step))
    return arc, line, slots

# ------------------------------------------------------------------ the soldier (scale figure)
def soldier(coll, x, y, yaw=0.0):
    p = empty(coll, (x, y, 0), yaw, 'soldier')
    for s in (-1, 1): box(coll, M['olive'], (.16, .2, .82), (s * .11, 0, .41), parent=p, bevel=.02)
    box(coll, M['olive'], (.44, .26, .6), (0, 0, 1.12), parent=p, bevel=.04)
    box(coll, M['army'], (.5, .3, .14), (0, 0, 1.36), parent=p, bevel=.03)           # pauldrons in army colour
    cyl(coll, M['olive'], .12, .24, (0, 0, 1.55), parent=p)
    o = bpy.data.objects.new('helm', bpy.data.meshes.new('helm')); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=.17); bm.to_mesh(o.data); bm.free(); o.data.materials.append(M['olive'])
    for pl in o.data.polygons: pl.use_smooth = True
    o.location = (0, -.02, 1.68); o.scale = (1, 1.1, .85); o.parent = p; link(o, coll)
    box(coll, M['skin'], (.22, .04, .07), (0, .14, 1.64), parent=p)
    box(coll, M['dark'], (.07, .9, .1), (.16, .35, 1.25), (math.radians(-8), 0, 0), parent=p)   # rifle over the parapet
    return p

# ------------------------------------------------------------------ A: armoured gabions
CAGE = None
def gabion_unit(coll, x, y, yaw, L, H=1.05, D=.95):
    global CAGE
    p = empty(coll, (x, y, 0), yaw, 'gabion')
    Lc = L - .04
    # liner (bulging geotextile) and its earth fill
    me = bpy.data.meshes.new('liner'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(Lc - .03, D - .03, H - .04), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, (H - .04) / 2), verts=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=10, use_grid_fill=True); bm.to_mesh(me); bm.free()
    li = bpy.data.objects.new('liner', me); li.parent = p; me.materials.append(M['fabric']); link(li, coll)
    for pl in me.polygons: pl.use_smooth = True
    tex = bpy.data.textures.get('bulge') or bpy.data.textures.new('bulge', 'CLOUDS'); tex.noise_scale = .25
    dm = li.modifiers.new('bulge', 'DISPLACE'); dm.texture = tex; dm.strength = .05; dm.mid_level = .25
    top = box(coll, M['fill'], (Lc - .06, D - .06, .12), (0, 0, H - .08), parent=p)
    # welded mesh cage: one shared mesh (a subdivided box turned to wire)
    if CAGE is None:
        CAGE = bpy.data.meshes.new('cage'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=8, use_grid_fill=True); bm.to_mesh(CAGE); bm.free(); CAGE.materials.append(M['wire'])
    cg = bpy.data.objects.new('cage', CAGE); cg.parent = p; cg.scale = (Lc, D, H); cg.location = (0, 0, H / 2); link(cg, coll)
    wm = cg.modifiers.new('wire', 'WIREFRAME'); wm.thickness = .014; wm.use_even_offset = False; wm.use_relative_offset = False
    # steel corner posts and the bolted armour cap band on the enemy face (+y)
    for sx in (-1, 1):
        for sy in (-1, 1): box(coll, M['steel'], (.06, .06, H + .06), (sx * Lc / 2, sy * D / 2, (H + .06) / 2), parent=p, bevel=.008)
    box(coll, M['plate'], (Lc, .035, .26), (0, D / 2 + .03, H - .1), parent=p, bevel=.01)
    box(coll, M['hazard'], (Lc, .04, .055), (0, D / 2 + .035, H + .045), parent=p, bevel=.005)
    box(coll, M['army'], (Lc * .32, .04, .07), (-Lc * .22, D / 2 + .052, H - .1), parent=p, bevel=.004)
    for i in range(5): bolt(coll, ((i - 2) / 4.4 * Lc, D / 2 + .05, H - .02), (math.radians(90), 0, 0), p)
    for i in range(5): bolt(coll, ((i - 2) / 4.4 * Lc, D / 2 + .05, H - .2), (math.radians(90), 0, 0), p)
    return p

# ------------------------------------------------------------------ B: precast blast wall
TWALL = [(-.45, 0), (.45, 0), (.45, .22), (.17, .3), (.13, 1.22), (.09, 1.3), (-.09, 1.3), (-.13, 1.22), (-.17, .3), (-.45, .22)]
def twall_unit(coll, x, y, yaw, L, slot=False):
    p = empty(coll, (x, y, 0), yaw, 'twall')
    w = prism(coll, M['conc'] if rnd.random() < .6 else M['conc2'], TWALL, L - .03, (0, 0, 0), 0, .015, 'twall')
    w.parent = p
    # steel edge plates with bolts at both ends, lifting lugs on top
    for s in (-1, 1):
        box(coll, M['steel'], (.03, .3, 1.0), (s * (L / 2 - .045), 0, .76), parent=p, bevel=.004)
        for k in range(4): bolt(coll, (s * (L / 2 - .03), .16, .38 + k * .26), (0, math.radians(90), 0), p)
    for s in (-.28, .28):
        lug = cyl(coll, M['rust'], .05, .12, (s * L, 0, 1.33), (math.radians(90), 0, 0), 10, 'lug'); lug.parent = p
    # hazard band near the top on the enemy face, stencilled army stripe below it
    box(coll, M['hazard'], (L - .12, .012, .09), (0, .141, 1.12), (math.radians(2.5), 0, 0), parent=p)
    box(coll, M['army'], (L * .35, .012, .2), (L * .12, .163, .62), (math.radians(2.5), 0, 0), parent=p)
    if slot:   # a steel embrasure shield bolted to the top: a slit to fire through
        sh = empty(coll, (0, .02, 1.3), 0, 'shield'); sh.parent = p
        for s in (-1, 1): box(coll, M['plate'], (.34, .05, .42), (s * .26, 0, .21), parent=sh, bevel=.01)
        box(coll, M['plate'], (.9, .05, .1), (0, 0, .47), parent=sh, bevel=.01); box(coll, M['hazard'], (.9, .055, .03), (0, 0, .535), parent=sh)
        for s in (-1, 1): box(coll, M['steel'], (.06, .3, .06), (s * .42, -.12, .02), parent=sh)
    return p

# ------------------------------------------------------------------ C: plated breastwork
def ibeam(coll, h, loc, parent):
    g = empty(coll, loc, 0, 'ibeam'); g.parent = parent
    box(coll, M['steel'], (.035, .12, h), (0, 0, h / 2), parent=g)
    for s in (-1, 1): box(coll, M['steel'], (.13, .02, h), (0, s * .06, h / 2), parent=g)
    box(coll, M['steel'], (.2, .2, .03), (0, 0, h + .015), parent=g)
    return g

def plated_unit(coll, x, y, yaw, L, H=1.15):
    p = empty(coll, (x, y, 0), yaw, 'plated')
    lean = math.radians(14)
    # earth fill behind the plates (the defender's side, -y), sloping down to the firing step
    prism(coll, M['fill'], [(-.75, 0), (.12, 0), (.12, H - .12), (-.12, H - .08), (-.55, .45), (-.75, .32)], L, (0, 0, 0), 0, 0, 'berm').parent = p
    ibeam(coll, H + .1, (-L / 2, .14, 0), p)
    # the plate: chamfered panel leaning back, a horizontal stiffener rib, bolt rows top and bottom, army stripe, hazard lip
    pl = empty(coll, (0, .2, 0), 0, 'plate'); pl.parent = p; pl.rotation_euler = (lean, 0, 0)
    box(coll, M['plate'], (L - .06, .045, H), (0, 0, H / 2), parent=pl, bevel=.02)
    box(coll, M['plate'], (L - .2, .05, .07), (0, .03, H * .45), parent=pl, bevel=.01)
    box(coll, M['army'], (L * .3, .05, .12), (-L * .2, .028, H * .7), parent=pl, bevel=.005)
    for k in range(7):
        u = (k - 3) / 7.2 * (L - .1)
        bolt(coll, (u, .03, .08), (math.radians(90), 0, 0), pl); bolt(coll, (u, .03, H - .1), (math.radians(90), 0, 0), pl)
    box(coll, M['hazard'], (L - .02, .1, .06), (0, -.02, H + .02), parent=pl, bevel=.008)
    if rnd.random() < .45:   # a firing port with a hinged cover
        box(coll, M['dark'], (.34, .06, .1), (L * .18, .02, H * .78), parent=pl)
        box(coll, M['plate'], (.38, .04, .16), (L * .18, .06, H * .78 + .11), (math.radians(-35), 0, 0), parent=pl, bevel=.006)
    return p

# ------------------------------------------------------------------ build the three vignettes, side by side
OPTS = [('A', 'Armoured gabions', gabion_unit, 1.0), ('B', 'Precast blast wall', twall_unit, 1.25), ('C', 'Plated breastwork', plated_unit, 1.2)]
SP = 16.0
ground_me = bpy.data.meshes.new('ground'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=40)
bm.to_mesh(ground_me); bm.free(); gr = bpy.data.objects.new('ground', ground_me); ground_me.materials.append(M['ground'])
gd = gr.modifiers.new('rough', 'DISPLACE'); gtex = bpy.data.textures.new('gnoise', 'CLOUDS'); gtex.noise_scale = 3; gd.texture = gtex; gd.strength = .12
scene.collection.objects.link(gr); gr.location = (SP, 0, -.04)

for i, (key, title, build, L) in enumerate(OPTS):
    c = bpy.data.collections.new('opt' + key); scene.collection.children.link(c); COLL[key] = c
    root = empty(key, (i * SP, 0, 0), 0, 'root' + key)
    arc, line, slots = layout()
    arc(L); line(L)
    for k, (x, y, yaw, l) in enumerate(slots):
        o = build(key, x, y, yaw, l, *( (k % 3 == 1,) if key == 'B' else () ))
        o.parent = root; o.location = (x, y, 0)
    s = soldier(key, .15, -.55); s.parent = root
    s2 = soldier(key, 4.2, -.35); s2.parent = root

# ------------------------------------------------------------------ light, world, render
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
wn = world.node_tree; bg = wn.nodes['Background']; sky = wn.nodes.new('ShaderNodeTexSky')
for st in ('MULTIPLE_SCATTERING', 'NISHITA'):
    try: sky.sky_type = st; break
    except Exception: pass
sky.sun_elevation = math.radians(32); sky.sun_rotation = math.radians(210)
try: sky.sun_disc = False
except Exception: pass
wn.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('FORT_SKY', '.05'))
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.data.angle = math.radians(2.5)
sun.rotation_euler = (math.radians(55), 0, math.radians(-40)); scene.collection.objects.link(sun)

scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = SAMPLES
try: scene.cycles.use_denoising = True
except Exception: pass
scene.render.resolution_x, scene.render.resolution_y = RES
try: scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Punchy'
except Exception: pass
scene.render.film_transparent = False

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = 46; scene.collection.objects.link(cam); scene.camera = cam
def look(c, at, frm):
    c.location = frm; d = Vector(at) - Vector(frm); c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for i, (key, title, build, L) in enumerate(OPTS):
    if only and key not in only: continue
    for k2 in COLL: COLL[k2].hide_render = (k2 != key)
    ox = i * SP
    look(cam, (ox + 2.2, .2, .55), (ox + 9.0, 8.6, 5.4))
    scene.render.filepath = os.path.join(OUT, key + '.png')
    bpy.ops.render.render(write_still=True)
    # the RTS view: high and far, as the player sees it in battle
    cam.data.lens = 60
    look(cam, (ox + 2.4, .2, .3), (ox + 16, 21, 20))
    scene.render.filepath = os.path.join(OUT, key + '_rts.png')
    bpy.ops.render.render(write_still=True)
    cam.data.lens = 46
print('done', OUT)
