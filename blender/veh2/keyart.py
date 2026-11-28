# Loading-screen stills (Cycles): the game's own Blender vehicles (built by aa4 / tech) posed on the photo grass with explosions,
# tracer fire, flak bursts and a missile strike. Everything lives in its own scene 'keyart', so the kit's work scene is untouched.
#   import keyart as K; K.models()            # once: build the vehicles' high models (in the work scene, hidden there)
#   K.shot('barrage'); K.render('barrage', (1920,1080), 256)    # then poll K.busy()
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, Euler
import vk2lib as V
D = os.path.dirname(os.path.abspath(V.__file__)); TEX = os.path.join(D, 'tex'); OUT = os.path.join(D, 'out', 'keyart')
SCN = 'keyart'
ARMY = (.16, .45, .05)      # Dawgs green (linear) for the army-colour panels
KEYS = ('qaa', 'flak', 'sam', 'rover', 'tech')

# ------------------------------------------------------------------ the models (built once in the work scene)
def models():
    import aa4, tech
    V.PAL['team'] = (ARMY,) + tuple(V.PAL['team'][1:])
    b = {'qaa': aa4.qaa, 'flak': aa4.flak, 'sam': aa4.sam, 'rover': aa4.rover, 'tech': tech.tech}
    for k, f in b.items():
        if bpy.data.collections.get(k.upper() + '_HI') and bpy.data.collections[k.upper() + '_HI'].objects: continue
        V.build(k, f)
    for k in KEYS:
        for s in ('_HI', '_LO', '_LOD', ''):
            c = bpy.data.collections.get(k.upper() + s)
            if c: c.hide_render = True
    return [k for k in KEYS if bpy.data.collections.get(k.upper() + '_HI')]

def rigs():
    import aa4, tech
    sx, lx, lz = aa4.rover_piv(); tp = tech.PIVOT
    return {'qaa': {'piv': aa4.QPIV, 'trun': aa4.QTRUN, 'guns': ('gunL', 'gunR'), 'radar': ()},
            'flak': {'piv': aa4.FPIV, 'trun': aa4.FTRUN, 'guns': ('gunL', 'gunR'), 'radar': ('radar',)},
            'sam': {'piv': aa4.SPIV, 'trun': aa4.STRUN, 'guns': ('gun',), 'radar': ('radar',), 'el0': aa4.SELEV0},
            'rover': {'piv': (sx, 0.0), 'trun': (lx, lz), 'guns': ('boom',), 'radar': (), 'turret': ('house',)},
            'tech': {'piv': tuple(tp), 'trun': (tp[0], 1.5), 'guns': (), 'radar': (), 'turret': ('turret', 'gun', 'gunner')}}

# ------------------------------------------------------------------ scene
def sc_get():
    sc = bpy.data.scenes.get(SCN) or bpy.data.scenes.new(SCN)
    sc.render.engine = 'CYCLES'
    try: sc.cycles.device = 'GPU'
    except Exception: pass
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = -.7
    sc.cycles.volume_step_rate = 1.0; sc.cycles.max_bounces = 8; sc.cycles.volume_bounces = 1
    sc.render.film_transparent = False
    return sc

def wipe(sc):
    for o in list(sc.collection.all_objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(sc.collection.children): sc.collection.children.unlink(c)

def link(sc, o): sc.collection.objects.link(o); return o

def mat(name, build):
    m = bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for n in list(N): N.remove(n)
    build(N, L); return m

def img(path, color=True):
    im = bpy.data.images.load(path, check_existing=True); im.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; return im

# ------------------------------------------------------------------ ground: the game's photo grass, worn patches, gentle relief
def ground_mat():
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = .92
        tc = N.new('ShaderNodeTexCoord')
        def tex(file, sc_, color=True):
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / sc_, 1 / sc_, 1 / sc_); L.new(tc.outputs['Object'], mp.inputs[0])
            t = N.new('ShaderNodeTexImage'); t.image = img(os.path.join(TEX, file), color); L.new(mp.outputs[0], t.inputs[0]); return t
        gC, gN = tex('grass_photo_c.jpg', 5.2), tex('grass_photo_n.jpg', 5.2, False)
        pC, pN = tex('grass_patch_c.jpg', 3.3), tex('grass_patch_n.jpg', 3.3, False)
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .45; nz.inputs['Detail'].default_value = 4; nz.inputs['Roughness'].default_value = .62
        L.new(tc.outputs['Object'], nz.inputs['Vector'])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .64; mr.inputs['From Max'].default_value = .74; L.new(nz.outputs['Fac'], mr.inputs['Value'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(mr.outputs[0], mx.inputs[0]); L.new(gC.outputs[0], mx.inputs[6]); L.new(pC.outputs[0], mx.inputs[7])
        # a slow, broad tint so the field isn't one colour
        mac = N.new('ShaderNodeTexNoise'); mac.inputs['Scale'].default_value = .035; mac.inputs['Detail'].default_value = 2; L.new(tc.outputs['Object'], mac.inputs['Vector'])
        cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.78, .74, .62, 1); cr.color_ramp.elements[1].color = (1.12, 1.08, .9, 1); L.new(mac.outputs['Fac'], cr.inputs[0])
        mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; L.new(mx.outputs[2], mu.inputs[6]); L.new(cr.outputs[0], mu.inputs[7])
        hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 1.3; hs.inputs['Value'].default_value = .78; L.new(mu.outputs[2], hs.inputs['Color'])
        L.new(hs.outputs[0], bs.inputs['Base Color'])
        nm = N.new('ShaderNodeMix'); nm.data_type = 'RGBA'; L.new(mr.outputs[0], nm.inputs[0]); L.new(gN.outputs[0], nm.inputs[6]); L.new(pN.outputs[0], nm.inputs[7])
        nn = N.new('ShaderNodeNormalMap'); nn.inputs['Strength'].default_value = 1.2; L.new(nm.outputs[2], nn.inputs['Color']); L.new(nn.outputs[0], bs.inputs['Normal'])
    return mat('ka_ground', b)

def ground(sc, size=(260, 200), seed=3):
    me = bpy.data.meshes.new('ka_ground'); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=size[0], y_segments=size[1], size=.5)
    for v in bm.verts: v.co.x *= size[0]; v.co.y *= size[1]
    bm.to_mesh(me); bm.free()
    o = link(sc, bpy.data.objects.new('ka_ground', me))
    tx = bpy.data.textures.get('ka_hills') or bpy.data.textures.new('ka_hills', 'CLOUDS'); tx.noise_scale = 38; tx.noise_depth = 2
    d = o.modifiers.new('hills', 'DISPLACE'); d.texture = tx; d.strength = 1.6; d.mid_level = .5; d.texture_coords = 'GLOBAL'
    me.materials.append(ground_mat()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o

def hair_mat():
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = .55; bs.inputs['Subsurface Weight'].default_value = .0
        hi = N.new('ShaderNodeHairInfo')
        cr = N.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements
        E[0].position = 0; E[0].color = (.025, .045, .008, 1); E[1].position = 1; E[1].color = (.26, .25, .06, 1)
        e = E.new(.45); e.color = (.07, .11, .02, 1); e2 = E.new(.8); e2.color = (.15, .17, .035, 1)
        L.new(hi.outputs['Random'], cr.inputs[0])
        rt = N.new('ShaderNodeMath'); rt.operation = 'POWER'; L.new(hi.outputs['Intercept'], rt.inputs[0]); rt.inputs[1].default_value = .6   # dark at the root
        mu = N.new('ShaderNodeMix'); mu.data_type = 'RGBA'; L.new(rt.outputs[0], mu.inputs[0]); mu.inputs[6].default_value = (.02, .03, .008, 1); L.new(cr.outputs[0], mu.inputs[7])
        L.new(mu.outputs[2], bs.inputs['Base Color'])
        tr = N.new('ShaderNodeBsdfTranslucent'); L.new(mu.outputs[2], tr.inputs[0])
        ms = N.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .25; L.new(bs.outputs[0], ms.inputs[1]); L.new(tr.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], out.inputs[0])
    return mat('ka_grass', b)

def grass(sc, centre, size, density=380, seed=1, length=.16):
    """a field of real grass blades (hair) over the part of the ground the shot looks at, thinning out in the worn patches"""
    cx, cy = centre; w, h = size
    me = bpy.data.meshes.new('ka_turf'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=int(w / 2), y_segments=int(h / 2), size=.5)
    for v in bm.verts: v.co.x *= w; v.co.y *= h
    bm.to_mesh(me); bm.free()
    o = link(sc, bpy.data.objects.new('ka_turf', me)); o.location = (cx, cy, 0)
    g = bpy.data.objects['ka_ground']
    sw = o.modifiers.new('ride', 'SHRINKWRAP'); sw.target = g; sw.wrap_method = 'PROJECT'; sw.use_project_z = True; sw.use_negative_direction = True; sw.use_positive_direction = True
    me.materials.append(bpy.data.materials.get('ka_grass') or hair_mat())
    ps = o.modifiers.new('grass', 'PARTICLE_SYSTEM').particle_system; st = ps.settings
    st.type = 'HAIR'; st.count = int(w * h * density / 12); st.hair_length = length; st.use_advanced_hair = False
    o.show_instancer_for_render = False   # the turf mesh itself isn't drawn, only its blades
    st.child_type = 'INTERPOLATED'; st.child_percent = 12; st.rendered_child_count = 12; st.display_percentage = 2
    st.clump_factor = .6; st.clump_shape = -.2; st.roughness_1 = .06; st.roughness_endpoint = .05; st.roughness_2 = .04; st.child_length = .85; st.child_length_threshold = .35
    st.root_radius = .0028; st.tip_radius = .0; st.radius_scale = 1.0; st.material_slot = 'ka_grass'
    ps.seed = seed
    # fewer blades in the worn patches (the same noise as the ground's patch mask, roughly)
    tx = bpy.data.textures.get('ka_wear') or bpy.data.textures.new('ka_wear', 'CLOUDS'); tx.noise_scale = 2.0; tx.noise_depth = 3
    tx.use_color_ramp = True; tx.color_ramp.elements[0].position = .5; tx.color_ramp.elements[1].position = .62
    ts = st.texture_slots.add(); ts.texture = tx; ts.texture_coords = 'GLOBAL'; ts.use_map_time = False; ts.use_map_density = True; ts.density_factor = .75; ts.blend_type = 'MULTIPLY'
    st.display_method = 'NONE'
    return o

# ------------------------------------------------------------------ the vehicles, posed
def vehicle(sc, key, loc, heading=0.0, yaw=0.0, el=0.0, charred=False, legs=True):
    """copies of the vehicle's high model (sharing its meshes) under one empty: turret turned by yaw, guns raised by el (rad)"""
    R = rigs()[key]; src = bpy.data.collections[key.upper() + '_HI']
    root = link(sc, bpy.data.objects.new('ka_%s_%d' % (key, len([o for o in sc.objects if o.name.startswith('ka_' + key)])), None))
    root.location = Vector(loc); root.rotation_euler = (0, 0, heading)
    piv = Vector((R['piv'][0], R['piv'][1], 0)); tr = Vector((R['trun'][0], 0, R['trun'][1]))
    Myaw = Matrix.Translation(piv) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Translation(-piv)
    Mel = Matrix.Translation(tr) @ Matrix.Rotation(-el, 4, 'Y') @ Matrix.Translation(-tr)
    turret = R.get('turret', ('turret',))
    for o in src.objects:
        part = o.name.split('_')[0]
        c = o.copy(); link(sc, c); c.parent = root
        M = Matrix.Identity(4)
        if part in turret or part in R['guns'] or part in R['radar']: M = Myaw
        if part in R['guns']: M = M @ Mel
        if (part.startswith('leg') or part.startswith('foot')) and not legs: c.hide_render = True
        c.matrix_basis = M
        if charred:
            for i, s in enumerate(c.material_slots): s.link = 'OBJECT'; s.material = char_mat()
        else:
            for s in c.material_slots:   # the key art's own team colour and lamps (the bake materials keep their mask colours)
                nm = s.material.name if s.material else None
                if nm in KA_SWAP: s.link = 'OBJECT'; s.material = ka_swap(nm)
    return root

KA_SWAP = {'vk2_team': (.05, .15, .025), 'vk2_lamp': (1, .82, .55), 'vk2_beacon': (1, .45, .05), 'vk2_taillamp': (1, .04, .02)}
def ka_swap(name):
    m = bpy.data.materials.get('ka_' + name)
    if m: return m
    m = bpy.data.materials[name].copy(); m.name = 'ka_' + name; col = KA_SWAP[name]
    for n in m.node_tree.nodes:
        if n.bl_idname == 'ShaderNodeRGB' and name == 'vk2_team': n.outputs[0].default_value = (*col, 1)
        if n.bl_idname == 'ShaderNodeEmission': n.inputs['Color'].default_value = (*col, 1)
        if n.bl_idname == 'ShaderNodeBsdfPrincipled' and name != 'vk2_team' and not n.inputs['Emission Color'].is_linked: n.inputs['Emission Color'].default_value = (*col, 1)
    return m

def char_mat():
    m = bpy.data.materials.get('ka_char')
    if m: return m
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6; nz.inputs['Detail'].default_value = 8
        cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.008, .007, .006, 1); cr.color_ramp.elements[1].color = (.07, .05, .035, 1)
        L.new(nz.outputs['Fac'], cr.inputs[0]); L.new(cr.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .85
        # embers glowing in the cracks
        em = N.new('ShaderNodeMapRange'); em.inputs['From Min'].default_value = .62; em.inputs['From Max'].default_value = .75; em.inputs['To Max'].default_value = 6
        L.new(nz.outputs['Fac'], em.inputs['Value']); L.new(em.outputs[0], bs.inputs['Emission Strength']); bs.inputs['Emission Color'].default_value = (1, .3, .05, 1)
    return mat('ka_char', b)

def muzzle_point(key, root, gun_side=1, yaw=0.0, el=0.0, ahead=0.0):
    """a point at the end of a gun (roughly), in world space"""
    R = rigs()[key]; tr = Vector((R['trun'][0], 0, R['trun'][1])); piv = Vector((R['piv'][0], R['piv'][1], 0))
    L = {'qaa': 2.1, 'flak': 2.6, 'sam': 2.4, 'tech': 1.6}.get(key, 2.0) + ahead
    off = Vector((L * math.cos(el), gun_side * {'qaa': .57, 'flak': .76, 'sam': .3, 'tech': 0}.get(key, 0), L * math.sin(el)))
    p = tr + off; p = (Matrix.Translation(piv) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Translation(-piv)) @ p
    return root.matrix_world @ p

# ------------------------------------------------------------------ fire, smoke and light
def vol_mat(name, smoke=(.06, .055, .05), dens=6.0, fire=30.0, scale=1.8, hot=(1200, 2600), soft=.55, rise=0.0):
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); pv = N.new('ShaderNodeVolumePrincipled'); L.new(pv.outputs[0], out.inputs['Volume'])
        tc = N.new('ShaderNodeTexCoord')
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 10; nz.inputs['Roughness'].default_value = .66
        nz.inputs['Distortion'].default_value = 1.1; L.new(tc.outputs['Object'], nz.inputs['Vector'])
        ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0])
        fo = N.new('ShaderNodeMapRange'); fo.inputs['From Min'].default_value = soft; fo.inputs['From Max'].default_value = 1.0; fo.inputs['To Min'].default_value = 1; fo.inputs['To Max'].default_value = 0
        L.new(ln.outputs['Value'], fo.inputs['Value'])
        d1 = N.new('ShaderNodeMath'); d1.operation = 'MULTIPLY_ADD'; d1.inputs[1].default_value = 3.2; d1.inputs[2].default_value = -1.25; L.new(nz.outputs['Fac'], d1.inputs[0])
        d2 = N.new('ShaderNodeMath'); d2.operation = 'MULTIPLY'; d2.use_clamp = True; L.new(d1.outputs[0], d2.inputs[0]); L.new(fo.outputs[0], d2.inputs[1])
        d3 = N.new('ShaderNodeMath'); d3.operation = 'MULTIPLY'; d3.inputs[1].default_value = dens; L.new(d2.outputs[0], d3.inputs[0]); L.new(d3.outputs[0], pv.inputs['Density'])
        pv.inputs['Color'].default_value = (*smoke, 1)
        if fire > 0:
            core = N.new('ShaderNodeMapRange'); core.inputs['From Min'].default_value = 0; core.inputs['From Max'].default_value = .8; core.inputs['To Min'].default_value = 1; core.inputs['To Max'].default_value = 0
            L.new(ln.outputs['Value'], core.inputs['Value'])
            c2 = N.new('ShaderNodeMath'); c2.operation = 'MULTIPLY'; L.new(core.outputs[0], c2.inputs[0]); L.new(nz.outputs['Fac'], c2.inputs[1])
            c3 = N.new('ShaderNodeMath'); c3.operation = 'POWER'; c3.inputs[1].default_value = 1.6; L.new(c2.outputs[0], c3.inputs[0])
            es = N.new('ShaderNodeMath'); es.operation = 'MULTIPLY'; es.inputs[1].default_value = fire; L.new(c3.outputs[0], es.inputs[0]); L.new(es.outputs[0], pv.inputs['Emission Strength'])
            tk = N.new('ShaderNodeMapRange'); tk.inputs['To Min'].default_value = hot[0]; tk.inputs['To Max'].default_value = hot[1]; L.new(c2.outputs[0], tk.inputs['Value'])
            bb = N.new('ShaderNodeBlackbody'); L.new(tk.outputs[0], bb.inputs[0]); L.new(bb.outputs[0], pv.inputs['Emission Color'])
    return mat(name, b)

def blob(sc, name, loc, size, m, seed=0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); bm.to_mesh(me); bm.free()
    o = link(sc, bpy.data.objects.new(name, me)); o.location = Vector(loc); o.scale = size
    o.rotation_euler = (random.Random(seed).random() * 6, random.Random(seed + 1).random() * 6, random.Random(seed + 2).random() * 6)
    me.materials.append(m); return o

def light(sc, name, loc, energy, color=(1, .55, .2), radius=1.0):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = energy; l.color = color; l.shadow_soft_size = radius
    o = link(sc, bpy.data.objects.new(name, l)); o.location = Vector(loc); return o

def explosion(sc, loc, r=3.0, seed=0, debris=True, ground=True):
    """a ground blast: a fireball, a dark smoke shell rolling up out of it, dirt thrown out, a scorch, and its light"""
    rnd = random.Random(seed); x, y, z = loc
    fm = vol_mat('ka_fire%d' % seed, dens=9, fire=55, scale=2.2 + rnd.random(), soft=.35, hot=(1800, 3700))
    sm = vol_mat('ka_smk%d' % seed, smoke=(.075, .066, .058), dens=3.6, fire=0, scale=1.6, soft=.3)
    for i in range(5):   # the fireball: lumps of fire pushing out of each other
        a = rnd.random() * 6.283; d = r * (.15 + .4 * rnd.random()) if i else 0; k = r * (.55 + .35 * rnd.random()) if i else r * .8
        blob(sc, 'ka_fire%d_%d' % (seed, i), (x + math.cos(a) * d, y + math.sin(a) * d, z + k * .7 + rnd.random() * r * .3), (k, k * (.9 + rnd.random() * .3), k * (.8 + rnd.random() * .4)), fm, seed * 10 + i)
    for i in range(7):   # dark smoke boiling up out of it, spreading as it climbs and leaning a little downwind
        k = r * (.7 + .4 * rnd.random()) * (1 + i * .1); h = r * (1.1 + i * .36); a = rnd.random() * 6.283; o = r * (.3 + .4 * rnd.random())
        blob(sc, 'ka_smk%d_%d' % (seed, i), (x + math.cos(a) * o + r * .12 * i, y + math.sin(a) * o, z + h), (k, k * (.85 + .3 * rnd.random()), k * .8), sm, seed * 10 + 5 + i)
    blob(sc, 'ka_dust%d' % seed, (x, y, z + .4), (r * 2.2, r * 2.2, r * .5), vol_mat('ka_dust%d' % seed, smoke=(.32, .27, .2), dens=1.6, fire=0, scale=2.2, soft=.3), seed + 9)
    light(sc, 'ka_xl%d' % seed, (x, y, z + r * .7), 9000 * r * r, radius=r * .6)
    if debris:
        dm = bpy.data.materials.get('ka_clod') or mat('ka_clod', lambda N, L: (lambda o, b: (L.new(b.outputs[0], o.inputs[0]), b.inputs['Base Color'].__setattr__('default_value', (.05, .04, .03, 1))))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfPrincipled')))
        sp = bpy.data.materials.get('ka_spark') or mat('ka_spark', lambda N, L: (lambda o, e: (L.new(e.outputs[0], o.inputs[0]), e.inputs[0].__setattr__('default_value', (1, .42, .08, 1)), e.inputs[1].__setattr__('default_value', 14)))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')))
        for i in range(26):
            a = rnd.random() * 6.283; e = .35 + rnd.random() * .9; d = r * (.6 + rnd.random() * 1.6)
            p = Vector((x + math.cos(a) * math.cos(e) * d, y + math.sin(a) * math.cos(e) * d, z + .3 + math.sin(e) * d * 1.3))
            me = bpy.data.meshes.new('ka_c'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.06 + rnd.random() * .16 if i % 3 else .03)
            bm.to_mesh(me); bm.free(); o = link(sc, bpy.data.objects.new('ka_c', me)); o.location = p; o.scale = (.5, .5, 2.4) if i % 3 == 0 else (.6, .6, .6)
            me.materials.append(sp if i % 3 == 0 else dm)
    if ground: scorch(sc, (x, y), r * 1.6, seed)

def scorch(sc, xy, r, seed=0):
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); tr = N.new('ShaderNodeBsdfTransparent'); ms = N.new('ShaderNodeMixShader')
        L.new(ms.outputs[0], out.inputs[0]); L.new(tr.outputs[0], ms.inputs[1]); L.new(bs.outputs[0], ms.inputs[2])
        bs.inputs['Base Color'].default_value = (.018, .015, .012, 1); bs.inputs['Roughness'].default_value = .95
        tc = N.new('ShaderNodeTexCoord'); g = N.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'
        at = N.new('ShaderNodeAttribute'); at.attribute_type = 'OBJECT'; at.attribute_name = 'r'
        dv = N.new('ShaderNodeVectorMath'); dv.operation = 'DIVIDE'; L.new(tc.outputs['Object'], dv.inputs[0]); L.new(at.outputs['Fac'], dv.inputs[1]); L.new(dv.outputs[0], g.inputs[0])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 4; L.new(tc.outputs['Object'], nz.inputs['Vector'])
        mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(g.outputs[0], mu.inputs[0]); L.new(nz.outputs['Fac'], mu.inputs[1])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .05; mr.inputs['From Max'].default_value = .35; L.new(mu.outputs[0], mr.inputs['Value']); L.new(mr.outputs[0], ms.inputs[0])
    m = bpy.data.materials.get('ka_scorch') or mat('ka_scorch', b)
    me = bpy.data.meshes.new('ka_sc'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=24, y_segments=24, size=1)
    for v in bm.verts: v.co.x *= r; v.co.y *= r
    bm.to_mesh(me); bm.free()
    o = link(sc, bpy.data.objects.new('ka_scorch', me)); o.location = (xy[0], xy[1], 0); o.scale = (1, 1, 1); me.materials.append(m)
    o['r'] = r
    sw = o.modifiers.new('ride', 'SHRINKWRAP'); sw.target = bpy.data.objects['ka_ground']; sw.wrap_method = 'PROJECT'; sw.use_project_z = True; sw.use_negative_direction = True; sw.use_positive_direction = True; sw.offset = .03

def tracer(sc, a, b, dash=1.4, gap=3.0, r=.024, seed=0, col=(1, .32, .05), strength=5):
    m = bpy.data.materials.get('ka_tracer') or mat('ka_tracer', lambda N, L: (lambda o, e: (L.new(e.outputs[0], o.inputs[0]), e.inputs[0].__setattr__('default_value', (*col, 1)), e.inputs[1].__setattr__('default_value', strength)))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')))
    a = Vector(a); b = Vector(b); d = b - a; Lt = d.length; u = d.normalized(); t = random.Random(seed).random() * (dash + gap)
    q = Vector((0, 0, 1)).rotation_difference(u)
    while t < Lt:
        l = min(dash, Lt - t); me = bpy.data.meshes.new('ka_t'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r, depth=l); bm.to_mesh(me); bm.free()
        o = link(sc, bpy.data.objects.new('ka_tr', me)); o.location = a + u * (t + l / 2); o.rotation_euler = q.to_euler(); me.materials.append(m); t += dash + gap

def flash(sc, p, size=.7, seed=0, d=None):
    m = bpy.data.materials.get('ka_flash') or mat('ka_flash', lambda N, L: (lambda o, e: (L.new(e.outputs[0], o.inputs[0]), e.inputs[0].__setattr__('default_value', (1, .45, .12, 1)), e.inputs[1].__setattr__('default_value', 12)))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeEmission')))
    me = bpy.data.meshes.new('ka_f'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=size); bm.to_mesh(me); bm.free()
    o = link(sc, bpy.data.objects.new('ka_flash', me)); o.location = p; o.scale = (.55, .55, 1.7); me.materials.append(m)
    if d is not None: o.rotation_euler = Vector((0, 0, 1)).rotation_difference(Vector(d)).to_euler()
    light(sc, 'ka_fl%d' % seed, p, 1500, color=(1, .7, .35), radius=.3)

def flak_burst(sc, p, r=2.2, seed=0):
    rnd = random.Random(seed); p = Vector(p); sm = vol_mat('ka_fb%d' % seed, smoke=(.035, .033, .03), dens=5, fire=0, scale=1.3, soft=.05)
    for i in range(4):
        k = r * rnd.uniform(.45, .7); o = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.6, .6))) * r * .45
        blob(sc, 'ka_fb%d_%d' % (seed, i), p + o, (k, k * rnd.uniform(.8, 1.2), k * rnd.uniform(.7, 1)), sm, seed * 7 + i)
    blob(sc, 'ka_fbh%d' % seed, p, (r * .35, r * .35, r * .35), vol_mat('ka_fbh%d' % seed, dens=6, fire=40, scale=3, soft=.3, hot=(2000, 3800)), seed + 1)
    light(sc, 'ka_fbl%d' % seed, p, 1500, radius=r * .3)

def mushroom(sc, loc, H=70, R=28, seed=0):
    """the ballistic missile's cloud on the horizon: a burning stem, a rolling cap with a glowing underside, a ground surge"""
    x, y, z = loc
    rnd = random.Random(seed)
    stem = vol_mat('ka_mstem', smoke=(.12, .1, .085), dens=2.4, fire=0, scale=1.4, soft=.3)
    for i in range(8):   # the stem: lumps climbing from the ground to the cap, narrowing up its middle
        k = R * (.36 - .025 * i) ; blob(sc, 'ka_ms%d' % i, (x + rnd.uniform(-1.5, 1.5), y + rnd.uniform(-1.5, 1.5), z + H * (.1 + .115 * i)), (k, k, H * .12), stem, seed + i)
    capm = vol_mat('ka_mcap', smoke=(.13, .11, .095), dens=5, fire=0, scale=1.6, soft=.15)
    for i in range(9):   # the cap: a ring of billows rolling over and down
        a = i / 9 * 6.283 + rnd.uniform(-.2, .2); k = R * rnd.uniform(.38, .5)
        blob(sc, 'ka_mc%d' % i, (x + math.cos(a) * R * .55, y + math.sin(a) * R * .55, z + H + rnd.uniform(-.06, .06) * H), (k, k, k * .8), capm, seed + 10 + i)
    blob(sc, 'ka_mcc', (x, y, z + H * 1.08), (R * .65, R * .65, R * .42), capm, seed + 30)
    fire = vol_mat('ka_mfire', smoke=(.05, .04, .03), dens=4, fire=60, scale=1.8, hot=(1500, 3000), soft=.35)
    blob(sc, 'ka_mfoot', (x, y, z + R * .25), (R * .55, R * .55, R * .35), fire, seed + 40)
    blob(sc, 'ka_mund', (x, y, z + H * .94), (R * .5, R * .5, R * .16), fire, seed + 41)
    blob(sc, 'ka_mring', (x, y, z + 3), (R * 1.7, R * 1.7, R * .16), vol_mat('ka_mring', smoke=(.22, .19, .15), dens=1.4, fire=2, scale=1.6, hot=(1000, 1400), soft=.25), seed + 5)
    light(sc, 'ka_ml', (x, y, z + R * .6), 4e6, radius=R * .5); light(sc, 'ka_ml2', (x, y, z + H * .8), 7e5, radius=R * .4)

def sky(sc, sun_el=18, sun_az=210, strength=.9, air=1.0, dust=1.4):
    w = bpy.data.worlds.get('ka_world') or bpy.data.worlds.new('ka_world'); w.use_nodes = True; N = w.node_tree.nodes; L = w.node_tree.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); L.new(bg.outputs[0], out.inputs[0]); bg.inputs[1].default_value = strength * .55
    st = N.new('ShaderNodeTexSky')
    for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING'):
        try: st.sky_type = t; break
        except Exception: pass
    for k, v in (('sun_elevation', math.radians(sun_el)), ('sun_rotation', math.radians(sun_az)), ('air_density', air), ('dust_density', dust), ('aerosol_density', dust), ('ozone_density', 1.0), ('sun_intensity', .6)):
        try: setattr(st, k, v)
        except Exception: pass
    L.new(st.outputs[0], bg.inputs[0]); sc.world = w
    sd = bpy.data.lights.new('ka_sun', 'SUN'); sd.energy = 3.2 * max(.3, math.sin(math.radians(sun_el)) * 1.6); sd.angle = math.radians(1.2); sd.color = (1, .86, .68) if sun_el < 25 else (1, .95, .88)
    so = link(sc, bpy.data.objects.new('ka_sun', sd)); so.rotation_euler = Euler((math.radians(90 - sun_el), 0, math.radians(sun_az + 90)), 'XYZ')

def tree_set():
    """broadleaf trees: a short trunk under a broad crown of lumpy billows, four shapes instanced over the far fields"""
    from mathutils import noise
    c = bpy.data.collections.get('ka_trees2')
    if c and c.objects: return c
    c = c or bpy.data.collections.new('ka_trees2')
    def leaf(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0]); bs.inputs['Roughness'].default_value = .85
        tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], nz.inputs['Vector'])
        cr = N.new('ShaderNodeValToRGB'); E = cr.color_ramp.elements; E[0].position = .3; E[0].color = (.012, .028, .006, 1); E[1].position = .75; E[1].color = (.07, .11, .022, 1); L.new(nz.outputs['Fac'], cr.inputs[0])
        oi = N.new('ShaderNodeObjectInfo'); mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .65; mr.inputs['To Max'].default_value = 1.35; L.new(oi.outputs['Random'], mr.inputs['Value'])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; L.new(cr.outputs[0], mx.inputs[6]); L.new(mr.outputs[0], mx.inputs[7])
        L.new(mx.outputs[2], bs.inputs['Base Color'])
        nb = N.new('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value = 9; nb.inputs['Detail'].default_value = 4; L.new(tc.outputs['Object'], nb.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; L.new(nb.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], bs.inputs['Normal'])
    lm = mat('ka_leaf2', leaf)
    bark = mat('ka_bark2', lambda N, L: (lambda o, b: (L.new(b.outputs[0], o.inputs[0]), b.inputs['Base Color'].__setattr__('default_value', (.03, .024, .018, 1))))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfPrincipled')))
    rnd = random.Random(5)
    for t in range(4):
        bm = bmesh.new(); h = 2.2 + t * .5
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.3, radius2=.16, depth=h + 1.5, matrix=Matrix.Translation((0, 0, (h + 1.5) / 2)))
        trunk = set(bm.faces)
        n = 5 + t % 3
        for k in range(n):
            if k == 0: cc = Vector((0, 0, h + 2.6)); rr = 2.5 + .3 * t
            else:
                a = k / (n - 1) * 6.283 + rnd.uniform(-.4, .4); cc = Vector((math.cos(a) * (1.5 + .2 * t), math.sin(a) * (1.5 + .2 * t), h + 1.3 + rnd.random() * 1.4)); rr = 1.6 + rnd.random() * .8
            ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=rr, matrix=Matrix.Translation(cc))
            for v in ret['verts']:
                dv = v.co - cc; v.co = cc + dv * (1 + .28 * noise.noise(v.co * .8 + Vector((t * 7.1, k * 3.3, 0)))); v.co.z = max(v.co.z, h + .2)
        for f in bm.faces: f.material_index = 0 if f in trunk else 1; f.smooth = True
        me = bpy.data.meshes.new('ka_tree2_%d' % t); bm.to_mesh(me); bm.free(); me.materials.append(bark); me.materials.append(lm)
        o = bpy.data.objects.new('ka_tree2_%d' % t, me); c.objects.link(o)
    return c

def world(sc, keep=70, trees=9000, seed=4):
    """the fields past the battle: a 3 km ground with long low hills, woods scattered over it outside the battle (keep m), haze"""
    me = bpy.data.meshes.new('ka_far'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=150, y_segments=150, size=.5)
    for v in bm.verts:
        v.co.x *= 3000; v.co.y *= 3000; d = math.hypot(v.co.x, v.co.y)
        v.co.z = -.4 + max(0, d - 140) / 600 * (6 * math.sin(v.co.x / 230 + 1) * math.cos(v.co.y / 310) + 9 * math.sin(v.co.y / 520 + v.co.x / 700) + 4)
    bm.to_mesh(me); bm.free(); o = link(sc, bpy.data.objects.new('ka_far', me)); me.materials.append(bpy.data.materials['ka_ground'])
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    # where the woods may grow: a weight that is 0 inside the battle and 1 beyond keep + 40 m
    vg = o.vertex_groups.new(name='woods'); rnd = random.Random(seed)
    for v in me.vertices:
        d = math.hypot(v.co.x, v.co.y); w = max(0, min(1, (d - keep) / 40)); x_, y_ = v.co.x, v.co.y
        wood = math.sin(x_ / 95 + 1.3) * math.cos(y_ / 130 - .4) + .55 * math.sin((x_ + 1.7 * y_) / 70) + .3 * math.sin((x_ - y_) / 31)   # copses and tree lines
        vg.add([v.index], w * max(0, min(1, (wood - .25) * 1.6)) * (.6 + .4 * rnd.random()), 'REPLACE')
    ps = o.modifiers.new('woods', 'PARTICLE_SYSTEM').particle_system; st = ps.settings; ps.seed = seed
    st.type = 'HAIR'; st.count = trees; st.hair_length = 1; st.render_type = 'COLLECTION'; st.instance_collection = tree_set(); st.use_collection_pick_random = True
    st.particle_size = 1.35; st.size_random = .45; st.use_rotations = True; st.rotation_mode = 'NONE'; st.phase_factor_random = 0.0; st.use_advanced_hair = True
    ps.vertex_group_density = 'woods'; st.display_percentage = 10
    # haze: a thin bluish scatter over everything (aerial perspective, light shafts through the smoke)
    hm = mat('ka_haze', lambda N, L: (lambda o, v: (L.new(v.outputs[0], o.inputs['Volume']), v.inputs['Density'].__setattr__('default_value', .0006), v.inputs['Color'].__setattr__('default_value', (.75, .82, .95, 1)), v.inputs['Anisotropy'].__setattr__('default_value', .35)))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeVolumePrincipled')))
    hz = bpy.data.meshes.new('ka_haze'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.to_mesh(hz); bm.free()
    h = link(sc, bpy.data.objects.new('ka_haze', hz)); h.scale = (2400, 2400, 400); h.location = (0, 0, 190); hz.materials.append(hm)
    return o

def camera(sc, loc, target, lens=35, fstop=None, focus=None):
    cd = bpy.data.cameras.new('ka_cam'); cd.lens = lens; cd.clip_end = 3000
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length
    c = link(sc, bpy.data.objects.new('ka_cam', cd)); c.location = Vector(loc); c.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c; return c

# ------------------------------------------------------------------ the game's own units (exported from the game: kau/exp.js)
# keyart_units.json holds the medium tank, heavy tank and Zeppelin exactly as the game builds them (thumbObj), already in Blender
# axes and real metres; the tanks wear their baked atlases (tex/game/<t>_v_c/n/m), the Zeppelin its vertex colours and flag.
TEAM_G = (.05, .15, .025)    # the army colour on the key art (linear)
_UJ = None
def _units():
    global _UJ
    if _UJ is None:
        import json; _UJ = json.load(open(os.path.join(D, 'keyart_units.json')))
    return _UJ

def _arr(s, n, dt='f4'):
    import base64, array
    a = array.array('f' if dt == 'f4' else 'I'); a.frombytes(base64.b64decode(s)); return a

def vk_mat(t):
    """the game's baked tank material: colour atlas, normal map, and the mask (r: army colour, g: lamps)"""
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = .62
        G = os.path.join(TEX, 'game')
        c = N.new('ShaderNodeTexImage'); c.image = img(os.path.join(G, t + '_v_c.jpg'))
        n = N.new('ShaderNodeTexImage'); n.image = img(os.path.join(G, t + '_v_n.jpg'), False)
        m = N.new('ShaderNodeTexImage'); m.image = img(os.path.join(G, t + '_v_m.png'), False)
        sp = N.new('ShaderNodeSeparateColor'); L.new(m.outputs[0], sp.inputs[0])
        # the army colour where the mask says, shaded by the paint under it (the game: team * (.35 + lum * 1.6))
        bw = N.new('ShaderNodeRGBToBW'); L.new(c.outputs[0], bw.inputs[0])
        pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1 / 2.2; L.new(bw.outputs[0], pw.inputs[0])
        ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = 1.6; ma.inputs[2].default_value = .35; L.new(pw.outputs[0], ma.inputs[0])
        p2 = N.new('ShaderNodeMath'); p2.operation = 'POWER'; p2.inputs[1].default_value = 2.2; L.new(ma.outputs[0], p2.inputs[0])
        tm = N.new('ShaderNodeMix'); tm.data_type = 'RGBA'; tm.blend_type = 'MULTIPLY'; tm.inputs[0].default_value = 1; tm.inputs[6].default_value = (*TEAM_G, 1); L.new(p2.outputs[0], tm.inputs[7])
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(sp.outputs[0], mx.inputs[0]); L.new(c.outputs[0], mx.inputs[6]); L.new(tm.outputs[2], mx.inputs[7])
        br = N.new('ShaderNodeMix'); br.data_type = 'RGBA'; br.blend_type = 'MULTIPLY'; br.inputs[0].default_value = 1; br.inputs[7].default_value = (1.15, 1.15, 1.15, 1); L.new(mx.outputs[2], br.inputs[6])
        L.new(br.outputs[2], bs.inputs['Base Color'])
        nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0; L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal'])
        L.new(sp.outputs[1], bs.inputs['Emission Strength']); bs.inputs['Emission Color'].default_value = (1, .9, .7, 1)
    return mat('kau_vk_' + t, b)

def vc_mat(name, glow=0.0, flag=None):
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0])
        if flag:
            t = N.new('ShaderNodeTexImage'); t.image = img(os.path.join(TEX, 'game', flag)); L.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .75
            return
        at = N.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
        bs.inputs['Roughness'].default_value = .5; bs.inputs['Metallic'].default_value = .25
        L.new(at.outputs['Color'], bs.inputs['Base Color'])
        if glow: L.new(at.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = glow
    return mat(name, b)

def unit_col(t):
    """the unit's parts as objects in a collection (built once) for collection instances"""
    c = bpy.data.collections.get('KAU_' + t)
    if c and c.objects: return c
    c = c or bpy.data.collections.new('KAU_' + t)
    mats = {}
    for i, q in enumerate(_units()[t]):
        n = q['n']; P = _arr(q['P'], n)
        I = _arr(q['I'], 0, 'u4') if q.get('I') else None
        verts = [(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]) for k in range(n)]
        tri = [(I[k], I[k + 1], I[k + 2]) for k in range(0, len(I), 3)] if I else [(k, k + 1, k + 2) for k in range(0, n - 2, 3)]
        me = bpy.data.meshes.new('kau_%s_%d' % (t, i)); me.from_pydata(verts, [], tri); me.update()
        if q.get('UV'):
            U = _arr(q['UV'], n); uv = me.uv_layers.new(name='UVMap'); lv = [0] * len(me.loops); me.loops.foreach_get('vertex_index', lv)
            uv.data.foreach_set('uv', [x for v in lv for x in (U[v * 2], U[v * 2 + 1])])
        if q.get('C'):
            C = _arr(q['C'], n); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', C)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        if q.get('N'):
            Nn = _arr(q['N'], n)
            try: me.normals_split_custom_set_from_vertices([(Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2]) for k in range(n)])
            except Exception as e: print('normals', e)
        kind = q['kind']
        if kind == 'vk': m = mats.get('vk') or mats.setdefault('vk', vk_mat(t))
        elif kind == 'glow': m = mats.get('glow') or mats.setdefault('glow', vc_mat('kau_glow_' + t, glow=6.0))
        elif kind == 'decal':
            m = mats.get('decal') or mats.setdefault('decal', vc_mat('kau_flag_' + t, flag='zep_flag.png'))
            Nn = _arr(q['N'], n) if q.get('N') else None   # lift the painted flag off the envelope
            if Nn:
                for k, v in enumerate(me.vertices): v.co += Vector((Nn[k * 3], Nn[k * 3 + 1], Nn[k * 3 + 2])) * .05
        else: m = mats.get('vc') or mats.setdefault('vc', vc_mat('kau_vc_' + t))
        me.materials.append(m)
        o = bpy.data.objects.new(me.name, me); c.objects.link(o)
    return c

_GB = None
def ground_z(x, y):
    """the height of the field (hills included) under x, y: from the ground as it stood before any crater was dug"""
    global _GB
    if _GB is None:
        from mathutils.bvhtree import BVHTree
        dg = bpy.context.evaluated_depsgraph_get(); g = bpy.data.objects['ka_ground']; _GB = BVHTree.FromObject(g.evaluated_get(dg), dg)
    h = _GB.ray_cast(Vector((x, y, 60)), Vector((0, 0, -1)))
    return h[0].z if h[0] else 0.0

def unit(sc, t, xy, heading, scale=1.0, z=None, L=6.0, W=3.0):
    """a game unit standing on the field: sits on the ground under it, pitched and rolled to it, nose along heading"""
    x, y = xy; ch, sh = math.cos(heading), math.sin(heading)
    if z is None:
        f = ground_z(x + ch * L / 2, y + sh * L / 2); bk = ground_z(x - ch * L / 2, y - sh * L / 2)
        l = ground_z(x - sh * W / 2, y + ch * W / 2); r = ground_z(x + sh * W / 2, y - ch * W / 2)
        z = (f + bk + l + r) / 4 - .04
        fw = Vector((ch * L, sh * L, f - bk)).normalized(); sd = Vector((-sh * W, ch * W, l - r)).normalized(); up = fw.cross(sd).normalized(); sd = up.cross(fw)
        M = Matrix((fw, sd, up)).transposed().to_4x4()
    else: M = Matrix.Rotation(heading, 4, 'Z')
    o = link(sc, bpy.data.objects.new('ka_u_' + t, None)); o.instance_type = 'COLLECTION'; o.instance_collection = unit_col(t)
    o.matrix_world = Matrix.Translation((x, y, z)) @ M @ Matrix.Diagonal((scale, scale, scale, 1)); return o

def crater_mat():
    def b(N, L):
        out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); tr = N.new('ShaderNodeBsdfTransparent'); ms = N.new('ShaderNodeMixShader')
        L.new(ms.outputs[0], out.inputs[0]); L.new(tr.outputs[0], ms.inputs[1]); L.new(bs.outputs[0], ms.inputs[2]); bs.inputs['Roughness'].default_value = .95
        tc = N.new('ShaderNodeTexCoord'); uvn = N.new('ShaderNodeUVMap'); sx = N.new('ShaderNodeSeparateXYZ'); L.new(uvn.outputs[0], sx.inputs[0])   # u = r / R
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 2.6, 1 / 2.6, 1); L.new(tc.outputs['Object'], mp.inputs[0])
        dt = N.new('ShaderNodeTexImage'); dt.image = img(os.path.join(TEX, 'grass_patch_c.jpg')); L.new(mp.outputs[0], dt.inputs[0])
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 6; L.new(tc.outputs['Object'], nz.inputs['Vector'])
        # the soil: churned brown earth, blackened in the pit, paler where it was thrown out over the rim
        soil = N.new('ShaderNodeMix'); soil.data_type = 'RGBA'; soil.blend_type = 'MULTIPLY'; soil.inputs[0].default_value = 1; L.new(dt.outputs[0], soil.inputs[6]); soil.inputs[7].default_value = (.42, .32, .22, 1)
        burn = N.new('ShaderNodeMapRange'); burn.inputs['From Min'].default_value = .85; burn.inputs['From Max'].default_value = .2; L.new(sx.outputs['X'], burn.inputs['Value'])
        bn = N.new('ShaderNodeMath'); bn.operation = 'MULTIPLY'; L.new(burn.outputs[0], bn.inputs[0]); L.new(nz.outputs['Fac'], bn.inputs[1])
        bn2 = N.new('ShaderNodeMath'); bn2.operation = 'MULTIPLY'; bn2.use_clamp = True; bn2.inputs[1].default_value = 1.9; L.new(bn.outputs[0], bn2.inputs[0])
        sc_ = N.new('ShaderNodeMix'); sc_.data_type = 'RGBA'; L.new(bn2.outputs[0], sc_.inputs[0]); L.new(soil.outputs[2], sc_.inputs[6]); sc_.inputs[7].default_value = (.016, .013, .011, 1)
        L.new(sc_.outputs[2], bs.inputs['Base Color'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; nb = N.new('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value = 9; nb.inputs['Detail'].default_value = 8
        L.new(tc.outputs['Object'], nb.inputs['Vector']); L.new(nb.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], bs.inputs['Normal'])
        # fades into the grass past the rim, raggedly
        fa = N.new('ShaderNodeMath'); fa.operation = 'MULTIPLY_ADD'; fa.inputs[1].default_value = .45; fa.inputs[2].default_value = -.22; L.new(nz.outputs['Fac'], fa.inputs[0])
        rr = N.new('ShaderNodeMath'); rr.operation = 'ADD'; L.new(sx.outputs['X'], rr.inputs[0]); L.new(fa.outputs[0], rr.inputs[1])
        al = N.new('ShaderNodeMapRange'); al.inputs['From Min'].default_value = 1.55; al.inputs['From Max'].default_value = 1.25; L.new(rr.outputs[0], al.inputs['Value']); L.new(al.outputs[0], ms.inputs[0])
    return bpy.data.materials.get('ka_crater') or mat('ka_crater', b)

def craters(sc, spots, seed=11):
    """shell craters: a bowl with a ragged thrown-up rim, the field sunk away under it, clods scattered round"""
    from mathutils import noise
    rnd = random.Random(seed); cm = crater_mat(); g = bpy.data.objects['ka_ground']
    for k, (x, y, R) in enumerate(spots):
        D_ = .32 * R; rim = .14 * R
        me = bpy.data.meshes.new('ka_crater'); bm = bmesh.new(); RINGS, SEG = 26, 72
        rl = bm.verts.layers.float.new('r'); ctr = bm.verts.new((0, 0, ground_z(x, y) - D_)); rings = []
        for i in range(1, RINGS + 1):
            ring = []
            for j in range(SEG):
                a = j / SEG * 6.283; w = 1 + .13 * noise.noise(Vector((math.cos(a) * 1.3 + k * 5, math.sin(a) * 1.3, 0)))
                rr = 1.75 * R * (i / RINGS) ** 1.15; rn = rr / (R * w)
                h = -D_ * math.exp(-(rn / .62) ** 2) + rim * (.7 + .6 * noise.noise(Vector((math.cos(a) * 3 + k, math.sin(a) * 3, 2)))) * math.exp(-((rn - 1) / .28) ** 2)
                h += .06 * R * noise.noise(Vector((x + math.cos(a) * rr, y + math.sin(a) * rr, 7)) * 1.4) * min(1, rn)
                v = bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, ground_z(x + math.cos(a) * rr, y + math.sin(a) * rr) + h + .025)); v[rl] = rn
                ring.append(v)
            rings.append(ring)
        ctr[rl] = 0
        for j in range(SEG): bm.faces.new((ctr, rings[0][j], rings[0][(j + 1) % SEG]))
        for i in range(RINGS - 1):
            for j in range(SEG): bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % SEG], rings[i][(j + 1) % SEG]))
        uv = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            for lp in f.loops: lp[uv].uv = (lp.vert[rl], 0)
        bm.to_mesh(me); bm.free(); me.materials.append(cm); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        o = link(sc, bpy.data.objects.new('ka_crater', me)); o.location = (x, y, 0)
        dm = bpy.data.materials.get('ka_clod') or mat('ka_clod', lambda N, L: (lambda o_, b_: (L.new(b_.outputs[0], o_.inputs[0]), b_.inputs['Base Color'].__setattr__('default_value', (.045, .034, .024, 1)), b_.inputs['Roughness'].__setattr__('default_value', .95)))(N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfPrincipled')))
        for i in range(int(14 * R)):   # clods of earth thrown out round it
            a = rnd.random() * 6.283; rr = R * (1.0 + rnd.random() ** 1.6 * 1.4); px, py = x + math.cos(a) * rr, y + math.sin(a) * rr
            me2 = bpy.data.meshes.new('ka_cl'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=.05 + rnd.random() * .14 * (R / 3)); bm.to_mesh(me2); bm.free(); me2.materials.append(dm)
            c_ = link(sc, bpy.data.objects.new('ka_cl', me2)); c_.location = (px, py, ground_z(px, py) + .03); c_.scale = (1, .8 + rnd.random() * .5, .55 + rnd.random() * .3); c_.rotation_euler = (rnd.random(), rnd.random(), rnd.random() * 6)
    # sink the field under the bowls (the ground's own mesh, so the grass on it sinks out of sight too)
    me = g.data
    for v in me.vertices:
        for (x, y, R) in spots:
            dd = math.hypot(v.co.x - x, v.co.y - y)
            if dd < R * 1.08: v.co.z -= .32 * R * math.exp(-(dd / R / .62) ** 2) + .35
    me.update()

def zeppelin(sc, loc, heading, scale=1.6, bank=.03, beams=True):
    """the Dawgs' Zeppelin coming in over the line: the game's model, its lamps lit, searchlights in the haze"""
    o = link(sc, bpy.data.objects.new('ka_zep', None)); o.instance_type = 'COLLECTION'; o.instance_collection = unit_col('airship')
    o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(heading, 4, 'Z') @ Matrix.Rotation(bank, 4, 'X') @ Matrix.Rotation(-.05, 4, 'Y') @ Matrix.Diagonal((scale, scale, scale, 1))
    if beams:
        for zs in (-1, 1):   # the two searchlights under the bow, sweeping the ground ahead
            p = o.matrix_world @ Vector((15.4, zs * 1.75, -9.8))
            l = bpy.data.lights.new('ka_zbeam', 'SPOT'); l.energy = 2.5e6; l.spot_size = math.radians(7); l.spot_blend = .4; l.color = (.85, .92, 1); l.shadow_soft_size = .3
            b = link(sc, bpy.data.objects.new('ka_zbeam', l)); b.location = p
            tgt = Vector((loc[0] + math.cos(heading) * 260 + zs * 25, loc[1] + math.sin(heading) * 260, 0)); d = (tgt - p).normalized()
            b.rotation_euler = Vector((0, 0, -1)).rotation_difference(d).to_euler()
    return o

def smoke_wisp(sc, x, y, h=9, seed=0):
    sm = vol_mat('ka_wisp%d' % seed, smoke=(.1, .09, .08), dens=1.2, fire=0, scale=1.4, soft=.2)
    rnd = random.Random(seed)
    for i in range(4):
        k = .9 + i * .55; blob(sc, 'ka_wisp%d_%d' % (seed, i), (x + i * .8 + rnd.uniform(-.3, .3), y + rnd.uniform(-.3, .3), ground_z(x, y) + .8 + i * h / 4), (k, k, h / 4.5), sm, seed + i)


# ------------------------------------------------------------------ the shots
def shot(name):
    sc = sc_get(); wipe(sc); random.seed(7)
    for n in ('ka_tracer', 'ka_flash', 'ka_spark', 'ka_clod', 'ka_scorch') + tuple('ka_' + k for k in KA_SWAP):
        if bpy.data.materials.get(n): bpy.data.materials.remove(bpy.data.materials[n])
    for w_ in bpy.context.window_manager.windows: w_.scene = sc
    global _GB
    _GB = None
    ground(sc); world(sc, keep=115 if name == 'advance' else 70)
    if name == 'barrage':      # golden hour: the AA line firing into the sky, flak bursting over it
        sky(sc, sun_el=12, sun_az=240, dust=2.2)
        f = vehicle(sc, 'flak', (0, 0, 0), math.radians(20), yaw=math.radians(-30), el=.75)
        s = vehicle(sc, 'sam', (-2.5, 11, 0), math.radians(35), yaw=math.radians(-10), el=.95)
        q = vehicle(sc, 'qaa', (7, -7, 0), math.radians(10), yaw=math.radians(-45), el=.6)
        for i, (k, o, yaw, el) in enumerate((('flak', f, -30, .75), ('qaa', q, -45, .6))):
            for side in (1, -1):
                a = muzzle_point(k, o, side, math.radians(yaw), el); d = (a - o.matrix_world @ Vector((rigs()[k]['trun'][0], 0, rigs()[k]['trun'][1]))).normalized()
                tracer(sc, a + d * .5, a + d * 120, seed=i * 3 + side); flash(sc, a + d * .4, .16, seed=10 + i * 3 + side, d=d)
        cam = Vector((-6, -26, 3.2)); fw = Vector((14, 36, 0)).normalized()
        for i, (D, az, el) in enumerate(((70, -14, 17), (95, 6, 12), (60, 12, 21), (120, -4, 15), (85, 20, 9), (110, -22, 19))):   # where the camera sees them
            dr = Matrix.Rotation(math.radians(az), 3, 'Z') @ fw; p = cam + dr * D + Vector((0, 0, D * math.tan(math.radians(el)))); flak_burst(sc, p, 2.0 + D * .012, seed=20 + i)
        explosion(sc, (60, 40, 0), 4.5, seed=31); explosion(sc, (85, 15, 0), 3.2, seed=32, debris=False)
        grass(sc, (4, -6), (44, 34))
        camera(sc, (-6, -26, 3.2), (8, 10, 7), lens=30)
    elif name == 'advance':    # classic RTS view: the column moving up through shellfire
        sky(sc, sun_el=38, sun_az=150)
        vehicle(sc, 'qaa', (0, 0, 0), math.radians(60), yaw=0, el=.2); vehicle(sc, 'rover', (-8, -1, 0), math.radians(60), legs=False)
        vehicle(sc, 'tech', (7, -6, 0), math.radians(55)); vehicle(sc, 'flak', (-4, 10, 0), math.radians(62), el=.15)
        vehicle(sc, 'tech', (18, 22, 0), math.radians(200), charred=True)
        explosion(sc, (18, 22, 0), 1.8, seed=41, debris=False, ground=True); explosion(sc, (13, 5, 0), 2.4, seed=42); explosion(sc, (22, -3, 0), 1.7, seed=43)
        scorch(sc, (5, 16), 3, 44); scorch(sc, (22, -6), 2.4, 45)
        grass(sc, (5, 4), (60, 50), density=300)
        camera(sc, (-17, -21, 10), (4, 5, 1.2), lens=35)
    elif name == 'strike':     # dusk: the missile strike on the horizon, the armour facing it across a cratered field, the Zeppelin coming in
        sky(sc, sun_el=4, sun_az=250, dust=3.0, strength=.7)
        mx, my = 40, 260
        face = lambda x, y: math.atan2(my - y, mx - x)
        craters(sc, [(-4, -9, 2.6), (8.5, -7, 2.2), (-15, -5, 2.4), (18, -12, 2.0), (6, 8, 2.8), (-7, 11, 3.0), (5, 22, 3.6), (24, 32, 3.4), (-24, 34, 4.2), (13, 50, 3.8),
                     (30, 2, 2.6), (-28, 12, 3), (40, 64, 4.5), (-8, 70, 4.5), (25, 90, 5), (-30, 95, 5)])
        unit(sc, 'htank', (1, 3), face(1, 3), L=7, W=3.6)
        unit(sc, 'mtank', (-7, -1), face(-7, -1), L=5.2, W=2.8)
        unit(sc, 'mtank', (11.5, -5), face(11.5, -5), L=5.2, W=2.8)
        unit(sc, 'htank', (-13, 22), face(-13, 22), L=7, W=3.6)
        unit(sc, 'mtank', (14, 24), face(14, 24), L=5.2, W=2.8)
        mushroom(sc, (mx, my, 0), H=95, R=38)
        zeppelin(sc, (-190, 640, 175), math.atan2(my - 640, mx + 190) + .22, scale=2.0)
        grass(sc, (0, -4), (56, 40))
        camera(sc, (2, -25, 4.2), (6, 80, 11.5), lens=26)
        fl = bpy.data.lights.new('ka_fill', 'AREA'); fl.energy = 8000; fl.size = 20; fl.color = (.72, .8, 1)   # a cool fill from behind the camera so the armour isn't just a silhouette
        fo = link(sc, bpy.data.objects.new('ka_fill', fl)); fo.location = (2, -45, 9); fo.rotation_euler = Vector((0, 0, -1)).rotation_difference(Vector((0, 50, -8)).normalized()).to_euler()
    elif name == 'closeup':    # a shell lands beside the Light AA
        sky(sc, sun_el=28, sun_az=200)
        q = vehicle(sc, 'qaa', (0, 0, 0), math.radians(25), yaw=math.radians(30), el=.35)
        for side in (1, -1):
            a = muzzle_point('qaa', q, side, math.radians(30), .35); d = (a - q.matrix_world @ Vector((rigs()['qaa']['trun'][0], 0, rigs()['qaa']['trun'][1]))).normalized()
            tracer(sc, a + d * .6, a + d * 90, seed=52 + side)
        explosion(sc, (9, 6, 0), 3.0, seed=51)
        grass(sc, (2, 0), (36, 28), density=420)
        camera(sc, (-7.5, -9.5, 2.0), (2, 2, 1.6), lens=32, fstop=4.0)
    return sc

def render(name, res=(1920, 1080), samples=256, path=None):
    sc = bpy.data.scenes[SCN]; os.makedirs(OUT, exist_ok=True)
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.filepath = path or os.path.join(OUT, name + '.png'); sc.render.image_settings.file_format = 'PNG'
    w = bpy.context.window_manager.windows[0]; w.scene = sc
    with bpy.context.temp_override(window=w):
        bpy.ops.render.render('INVOKE_DEFAULT', write_still=True)
def busy(): return bpy.app.is_job_running('RENDER')
