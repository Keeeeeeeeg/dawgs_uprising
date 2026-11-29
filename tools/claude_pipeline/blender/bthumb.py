# Unit thumbnails rendered in Blender (Cycles) from the game's own baked kits (tex/marine/skint.js) and vehicles (tex/veh/vtex.js).
# Two images per unit: <t>.webp = the render (army-colour areas in a neutral grey) and <t>_m.png = the army-colour mask, so the
# game can tint the picture to the player's own army colour.
#   SITE=/path/to/site OUT=/path/to/out ONLY=rifle,mg python3 bthumb.py
import bpy, os, json, base64, struct, math, re, sys
from mathutils import Vector
SITE = os.environ.get('SITE', '/home/claude/q/site'); OUT = os.environ.get('OUT', '/home/claude/thumbs/out')
W, H = int(os.environ.get('W', 640)), int(os.environ.get('H', 480)); SAMP = int(os.environ.get('SAMP', 48))
os.makedirs(OUT, exist_ok=True)

def load_js(path, var):
    s = open(path, encoding='utf-8').read(); s = s.split('||{},', 1)[-1]; i = s.index('{'); j = s.rindex('}')
    return json.loads(s[i:j+1])
SKINT = load_js(SITE + '/tex/marine/skint.js', 'SKINT'); VTEX = load_js(SITE + '/tex/veh/vtex.js', 'VTEX')
if os.path.exists(SITE + '/tex/veh/vtex2.js'): VTEX.update(load_js(SITE + '/tex/veh/vtex2.js', 'VTEX'))

# figures per unit: (kit or vehicle key, game-space offset x (forward), z (right), yaw degrees)
# figures per unit: (kit or V:vehicle, depth away from the camera, offset to the right on screen), in metres
UNITS = {
  'rifle':  [('rifleL', 0, 0), ('rifle', .95, -.8), ('rifleC', .95, .8)],
  'mg':     [('mg', 0, 0), ('loaderM', .85, .75)],
  'at':     [('at', 0, 0), ('loaderR', .85, .75)],
  'sniper': [('sniper', 0, 0), ('spotter', .85, .75)],
  'flagb':  [('flagb2', 0, 0), ('officer', .85, .8)],
  'bmar':   [('bmBreach', 0, 0), ('bmShot', .95, -.75), ('bmShotB', .95, .75)],
  'marine': [('bmShot', 0, 0)], 'marineB': [('bmBreach', 0, 0)], 'crew': [('rifle', 0, 0)],
  'ltank': [('V:ltank', 0, 0)], 'mtank': [('V:mtank', 0, 0)], 'htank': [('V:htank', 0, 0)], 'aagun': [('V:aa1', 0, 0)], 'tech': [('V:tech', 0, 0)], 'rover': [('V:rover', 0, 0)], 'flak': [('V:flak', 0, 0)], 'sam': [('V:sam', 0, 0)], 'qaa': [('V:qaa', 0, 0)], 'how': [('V:how', 0, 0)],
}
VD = (.95, .72, 1.25)                       # the game's thumbnail view (from the subject toward the camera, game axes)
# (26.95) the fortification towers: framed on their upper part (the turret is what tells them apart: FRAMEZ = the height fraction the
# frame starts at), the Flamethrower Emplacement seen side-on (its fuel tanks behind, the nozzle in front) with a burst of flame
UNITS.update({'pillbox': [('V:pillbox', 0, 0)], 'flamer': [('V:flamer', 0, 0)]})
VIEWS = {'flamer': (.12, .5, 1.3)}
FRAMEZ = {'pillbox': .5, 'flamer': .5}
FLAME = {'flamer'}
_h = math.hypot(VD[0], VD[2]); TOW = (VD[0]/_h, VD[2]/_h); RIGHT = (VD[2]/_h, -VD[0]/_h)
def place(depth, lat):                      # -> game (x, z)
    return (-depth*TOW[0] + lat*RIGHT[0], -depth*TOW[1] + lat*RIGHT[1])
ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]

def dec(d, k=1.0):
    p = base64.b64decode(d['p']); uv = base64.b64decode(d['uv']); nm = base64.b64decode(d['nm'])
    n = len(p) // 6
    P = struct.unpack('<%dh' % (n*3), p); U = struct.unpack('<%dH' % (n*2), uv); N = struct.unpack('<%db' % (n*3), nm)
    # game (x forward, y up, z right) -> Blender (X, Y=-z, Z=y)
    V = [(P[i*3]/1000*k, -P[i*3+2]/1000*k, P[i*3+1]/1000*k) for i in range(n)]
    NN = [(N[i*3]/127, -N[i*3+2]/127, N[i*3+1]/127) for i in range(n)]
    UV = [(U[i*2]/65535, U[i*2+1]/65535) for i in range(n)]
    return V, NN, UV

IMG = {}
def img(path, col):
    if path in IMG: return IMG[path]
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color'; IMG[path] = im; return im

MATS = {}
def material(key, cpath, npath, mpath, glow, mode):
    """mode 'beauty': the game's colour maths in raw (display) values, then to linear; army areas -> neutral grey (.35+lum*1.6)
       mode 'mask': emission of the army mask (R)"""
    k = (key, mode)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(key + '_' + mode); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    for x in list(N): N.remove(x)
    out = N.new('ShaderNodeOutputMaterial')
    uvn = N.new('ShaderNodeUVMap')
    tc = N.new('ShaderNodeTexImage'); tc.image = img(cpath, True); L.new(uvn.outputs[0], tc.inputs[0])
    tm = N.new('ShaderNodeTexImage'); tm.image = img(mpath, False); tm.interpolation = 'Linear'; L.new(uvn.outputs[0], tm.inputs[0])
    sep = N.new('ShaderNodeSeparateColor'); L.new(tm.outputs[0], sep.inputs[0])
    if mode == 'mask':
        cr = N.new('ShaderNodeCombineColor'); L.new(sep.outputs[0], cr.inputs[0])
        em = N.new('ShaderNodeEmission'); L.new(cr.outputs[0], em.inputs[0]); em.inputs[1].default_value = 1.0
        L.new(em.outputs[0], out.inputs[0]); MATS[k] = m; return m
    # raw-space game maths
    bw = N.new('ShaderNodeRGBToBW'); L.new(tc.outputs[0], bw.inputs[0])
    g1 = N.new('ShaderNodeMath'); g1.operation = 'MULTIPLY_ADD'; L.new(bw.outputs[0], g1.inputs[0]); g1.inputs[1].default_value = 1.6; g1.inputs[2].default_value = .35
    g2 = N.new('ShaderNodeMath'); g2.operation = 'MINIMUM'; L.new(g1.outputs[0], g2.inputs[0]); g2.inputs[1].default_value = 1.0
    grey = N.new('ShaderNodeCombineColor'); [L.new(g2.outputs[0], grey.inputs[i]) for i in range(3)]
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(sep.outputs[0], mix.inputs[0]); L.new(tc.outputs[0], mix.inputs[6]); L.new(grey.outputs[0], mix.inputs[7])
    gam = N.new('ShaderNodeGamma'); L.new(mix.outputs[2], gam.inputs[0]); gam.inputs[1].default_value = 2.2
    bs = N.new('ShaderNodeBsdfPrincipled'); L.new(gam.outputs[0], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = .38 if 'weapon' in key else .55
    bs.inputs['Specular IOR Level'].default_value = .35
    if npath:
        tn = N.new('ShaderNodeTexImage'); tn.image = img(npath, False); L.new(uvn.outputs[0], tn.inputs[0])
        nmap = N.new('ShaderNodeNormalMap'); nmap.inputs[0].default_value = .9; L.new(tn.outputs[0], nmap.inputs[1]); L.new(nmap.outputs[0], bs.inputs['Normal'])
    # glow (mask G) as emission
    gc = N.new('ShaderNodeMix'); gc.data_type = 'RGBA'; gc.blend_type = 'MULTIPLY'; gc.inputs[0].default_value = 1
    cg = N.new('ShaderNodeCombineColor'); [L.new(sep.outputs[1], cg.inputs[i]) for i in range(3)]
    L.new(cg.outputs[0], gc.inputs[6]); gc.inputs[7].default_value = (glow[0], glow[1], glow[2], 1)
    L.new(gc.outputs[2], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1.0
    L.new(bs.outputs[0], out.inputs[0]); MATS[k] = m; return m

def mesh_obj(name, V, NN, UV, mat, keep=None):
    me = bpy.data.meshes.new(name); n = len(V)
    tris = [(i, i+1, i+2) for i in range(0, n - n % 3, 3)]
    if keep:
        tris = [t for t in tris if keep([V[j] for j in t])]
        used = [j for t in tris for j in t]; V = [V[j] for j in used]; NN = [NN[j] for j in used]; UV = [UV[j] for j in used]
        tris = [(i, i+1, i+2) for i in range(0, len(V), 3)]
    me.from_pydata(V, [], tris)
    uvl = me.uv_layers.new(name='UVMap')
    for li, lp in enumerate(me.loops): uvl.data[li].uv = UV[lp.vertex_index]
    me.normals_split_custom_set([NN[lp.vertex_index] for lp in me.loops])
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def kit_ref(t, part):
    d = SKINT[t]['parts'][part]; return d if isinstance(d, str) else t

def build_kit(t, mode, depth, lat):
    ox, oz = place(depth, lat)
    obs = []
    for part in ('body', 'helmet', 'weapon'):
        if part not in SKINT[t]['parts']: continue
        r = kit_ref(t, part); d = SKINT[r]['parts'][part]; x = SKINT[r]['tex'] + '_' + part
        V, NN, UV = dec(d)
        b = SITE + '/tex/marine/' + x
        mat = material('m_' + x, b + '_c.jpg', b + '_n.jpg', b + '_m.png', (.4*1.3, 1.3, .5*1.3), mode)
        obs.append(mesh_obj(t + '_' + part, V, NN, UV, mat))
    for o in obs: o.location = (ox, -oz, 0)
    if t == 'flagb2': obs += flag_cloth(mode, ox, oz)
    return obs

def build_veh(t, mode):
    T = VTEX[t]; x = T['tex'] + '_v'; b = SITE + '/tex/veh/' + x; obs = []
    mat = material('v_' + x, b + '_c.jpg', b + '_n.jpg', b + '_m.png', (1.1, 1.05, .88), mode)
    TK = {q[0] for q in T.get('trk', [])}; tb = SITE + '/tex/veh/' + T['rig'].get('trkTex', T['tex']) + '_t'
    if TK and not os.path.exists('/tmp/claude-0/black_m.png'):
        from PIL import Image as _I; _I.new('RGB', (8, 8), 0).save('/tmp/claude-0/black_m.png')
    for part, d in T['parts'].items():
        if part.endswith('L') and part in ('hullL', 'turretL'): continue
        if part in TK and os.path.exists(tb + '_c.jpg'):   # (how) the track loops: the tread strip, not the atlas
            V, NN, UV = dec(d); obs.append(mesh_obj(t + '_' + part, V, NN, UV, material('t_' + tb, tb + '_c.jpg', tb + '_n.jpg', '/tmp/claude-0/black_m.png', (1.1, 1.05, .88), mode))); continue
        if part in ('sam', 'samMast'): pass
        # a site's ground sheet, cable runs and tyre tracks lie flat on the ground: they read as ground in a battle, as floating
        # strips in a picture with no ground, so they stay out of it
        keep = (lambda P: max(p[2] for p in P) > .04) if T['rig'].get('static') or t.startswith('aa') else None
        V, NN, UV = dec(d)
        LG = {q['part']: q for q in T['rig'].get('legs', [])}
        if part in LG:   # (v25.92) outriggers / folding legs: shown stowed (as the vehicle drives), not set down
            q = LG[part]
            if q.get('r'):   # folded up on its hinge (game axes; the game turns it by the full angle when stowed)
                from mathutils import Matrix
                r = q['r']; Rm = Matrix.Rotation(r[6], 3, Vector(r[3:6]).normalized()); pv = Vector(r[0:3])
                G = [Rm @ (Vector((x, z, -y)) - pv) + pv for (x, y, z) in V]; V = [(g.x, -g.z, g.y) for g in G]
            o = [sum(st[i] for st in q.get('d', [])) for i in range(3)]; V = [(x + o[0], y - o[2], z + o[1]) for (x, y, z) in V]
        obs.append(mesh_obj(t + '_' + part, V, NN, UV, mat, keep))
    return obs

FLAGQ = {}
def flag_cloth(mode, ox, oz):
    """the Colour Party's flag, as the game hangs it (1.6 x 1.05 kit units from the pole, 0.06 below the pole tip): white in the
       render (the game lays the army's own flag over it, shaded by this render), G = 1 in the mask"""
    import bmesh
    R = SKINT['flagb2']['rig']; gun = [b for b in SKINT['flagb2']['bones'] if b[0] == 'gun'][0][2]
    y0 = R['muz'][1] + R['arms'][1] + R['torso'][1] - .06            # the cloth's top edge (game y)
    top = (.481, 2.38); px = gun[0] + (y0 - gun[1]) / (top[1] - gun[1]) * (top[0] - gun[0])   # the pole at that height
    pz = gun[2]; Lx, Hy, nx, ny = 1.6, 1.05, 16, 6
    V = []; F = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny                                            # u 0 = fly end .. 1 = pole, v 0 = top
            gx = px - Lx * (1 - u); gy = y0 - Hy * v; gz = pz + .07 * math.sin((1 - u) * 5.2) * (1 - u) ** .7
            V.append((gx + ox, -(gz + oz), gy))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new('cloth'); me.from_pydata(V, [], F); me.shade_smooth() if hasattr(me, 'shade_smooth') else None
    m = bpy.data.materials.new('cloth_' + mode); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for x in list(N): N.remove(x)
    out = N.new('ShaderNodeOutputMaterial')
    if mode == 'mask':
        em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (0, 1, 0, 1); L.new(em.outputs[0], out.inputs[0])
    else:
        bs = N.new('ShaderNodeBsdfPrincipled'); bs.inputs['Base Color'].default_value = (.8, .8, .8, 1); bs.inputs['Roughness'].default_value = .85
        bs.inputs['Specular IOR Level'].default_value = .2; L.new(bs.outputs[0], out.inputs[0])
    me.materials.append(m); ob = bpy.data.objects.new('cloth', me); bpy.context.scene.collection.objects.link(ob)
    FLAGQ['corners'] = [V[0], V[nx], V[ny * (nx + 1)]]                       # fly-top, pole-top, fly-bottom
    return [ob]

def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.42, .44, .46, 1); bg.inputs[1].default_value = .9
    def light(name, typ, rot, energy, col=(1, 1, 1), size=None):
        ld = bpy.data.lights.new(name, typ); ld.energy = energy; ld.color = col
        if size is not None: ld.angle = size
        ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.rotation_euler = rot; return ob
    # key from the game's sun direction (4,7,5) -> Blender (4,-5,7), warm; cool fill; rim from behind
    def aim(v):
        v = Vector(v).normalized(); return (-v).to_track_quat('-Z', 'Y').to_euler()
    light('key', 'SUN', aim((4, -5, 7)), 4.2, (1, .97, .9), .12)
    light('fill', 'SUN', aim((-3, -4, 2)), .8, (.8, .88, 1), .4)
    light('rim', 'SUN', aim((-5, 4, 4)), 2.4, (1, 1, 1), .1)
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(26); cam.clip_start = .05; cam.clip_end = 800
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    return sc, co

def frame(co, obs, u=None):
    pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    if u in FRAMEZ:   # (26.95) only the upper part: the vertices above the cut height
        V = [o.matrix_world @ v.co for o in obs if o.type == 'MESH' for v in o.data.vertices]
        z0 = min(v.z for v in V); z1 = max(v.z for v in V); cut = z0 + (z1 - z0) * FRAMEZ[u]; pts = [v for v in V if v.z >= cut]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = (lo + hi) / 2; r = (hi - lo).length / 2
    vd = VIEWS.get(u, VD); d = Vector((vd[0], -vd[2], vd[1])).normalized()          # the game's thumbnail view: front right, from above
    co.location = c + d * (r / math.sin(math.radians(13)) * float(os.environ.get('FIT', .78)))
    co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler()

def flame(u, mode):
    """(26.95) a short burst of fire from the Flamethrower's nozzle (rig.muz[0], game axes -> Blender): two emissive cones and a
       puff, orange outside, yellow-white at the core; black in the mask (not army colour)"""
    import bmesh
    mx, my, mz = VTEX[u]['rig']['muz'][0]; base = Vector((mx, -mz, my)); obs = []
    for i, (L, r0, r1, col, st) in enumerate(((2.9, .1, .62, (1, .36, .06), 1.35), (1.7, .05, .26, (1, .8, .42), 1.9))):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=r0, radius2=r1, depth=L)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'Y'))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(L / 2, 0, L * .06))
        me = bpy.data.meshes.new('flame%d' % i); bm.to_mesh(me); bm.free()
        m = bpy.data.materials.new('flame%d_%s' % (i, mode)); m.use_nodes = True; N = m.node_tree.nodes; Ln = m.node_tree.links
        for x in list(N): N.remove(x)
        out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission')
        em.inputs[0].default_value = (0, 0, 0, 1) if mode == 'mask' else (*col, 1); em.inputs[1].default_value = 0 if mode == 'mask' else st
        Ln.new(em.outputs[0], out.inputs[0]); me.materials.append(m)
        ob = bpy.data.objects.new('flame%d' % i, me); bpy.context.scene.collection.objects.link(ob); ob.location = base; obs.append(ob)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=.55); me = bpy.data.meshes.new('puff'); bm.to_mesh(me); bm.free()
    mp = bpy.data.materials.new('puff_' + mode); mp.use_nodes = True; N = mp.node_tree.nodes; Ln = mp.node_tree.links
    for x in list(N): N.remove(x)
    out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); Ln.new(em.outputs[0], out.inputs[0])
    em.inputs[0].default_value = (0, 0, 0, 1) if mode == 'mask' else (1, .22, .04, 1); em.inputs[1].default_value = 0 if mode == 'mask' else 1.1
    me.materials.append(mp); ob = bpy.data.objects.new('puff', me); bpy.context.scene.collection.objects.link(ob)
    ob.location = base + Vector((3.0, 0, .32)); ob.scale = (1.1, .85, .8); obs.append(ob)
    return obs

def render(u, mode):
    sc, co = setup_scene(); MATS.clear(); IMG.clear(); obs = []
    for key, depth, lat in UNITS[u]:
        obs += build_veh(key[2:], mode) if key.startswith('V:') else build_kit(key, mode, depth, lat)
    for o in obs: o.select_set(False)
    fl = flame(u, mode) if u in FLAME else []
    bpy.context.view_layer.update(); frame(co, obs + fl, u)
    if 'corners' in FLAGQ and mode == 'beauty':
        from bpy_extras.object_utils import world_to_camera_view
        bpy.context.view_layer.update()
        q = [world_to_camera_view(sc, co, Vector(c)) for c in FLAGQ.pop('corners')]
        json.dump({'flag': [[round(p.x, 4), round(1 - p.y, 4)] for p in q]}, open(f'{OUT}/{u}.json', 'w'))
    FLAGQ.clear()
    if mode == 'mask':
        sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; sc.cycles.samples = 8; sc.cycles.use_denoising = False
        for o in [o for o in sc.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    else:
        sc.cycles.samples = SAMP; sc.cycles.use_denoising = True
    sc.render.filepath = f'{OUT}/{u}{"_mask" if mode == "mask" else ""}.png'
    bpy.ops.render.render(write_still=True)

for u in (ONLY or list(UNITS)):
    for mode in ('beauty', 'mask'):
        render(u, mode)
    print('done', u, flush=True)
