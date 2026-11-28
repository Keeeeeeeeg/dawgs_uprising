# Bakes the Heavy AA (sam2.py) for the game, headless (cloud bpy, Cycles CPU): builds HIGH and GAME models, packs the game
# model's UVs into one 2048 atlas, bakes colour (clean paint, mode 2), mask (mode 1) and normal from the high model part by
# part, AO and the weathering's ingredients (modes 4-7) on the game model, then writes out/sam.json (parts, far LODs, rig).
#   python3 sam_bake.py [res]      -> out/sam_c, _m, _n, _ao, _w, _z, _z2, _on .png + sam.json
import sys, os, time, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import vk2lib as V
import sam2
RES = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
T0 = time.time()
def log(*a): print('[bake %5.0fs]' % (time.time() - T0), *a, flush=True)

sc = bpy.context.scene; V.SCN = sc.name                        # headless: work in the context scene
for o in list(sc.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sam2.prep_mats()
out = V.build('sam', sam2.sam); hi, lo = out['hi'], out['lo']; sam2.remap(hi + lo)
V.studio((0, 0, 1.6), 12)                                       # (the floor: contact shading in the AO)
vl = bpy.context.view_layer; by = {o['grp']: o for o in lo}
# (26.78) every face points outward: the lofted cab, its roof and the radar panels' frames were built inside out, and the game
# draws front faces only, so you could see through them (Andrew, 2026-11-28)

def select(objs, active):
    vl.update()
    for o in sc.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    vl.objects.active = active

# ---- the game model's hidden faces go (the undersides of plates set into the body, the ends of parts buried in others): fewer
# triangles and UV islands, so the atlas holds more texels per metre for what can be seen. A face is hidden when points across
# it, just off its outer side, lie inside another closed solid of the same part.
import bmesh, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def strip_hidden(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    for f in bm.faces: f.tag = False
    comps = []
    for f in bm.faces:
        if f.tag: continue
        st = [f]; f.tag = True; cur = []
        while st:
            g = st.pop(); cur.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if not h.tag: h.tag = True; st.append(h)
        comps.append(cur)
    info = []
    # (26.78) only a CLOSED solid can hide a face: the ray-parity test reads an open shell (the cab's lofted body, a radar panel's
    # frame) as "inside" all over, which stripped the cab roof and the panels' rims and left holes you could see through
    def closed(cf):
        s = set(cf)
        return all(len(e.link_faces) == 2 and all(h in s for h in e.link_faces) for f in cf for e in f.edges)
    for cf in comps:
        if not closed(cf): info.append(None); continue
        vs = list({v for f in cf for v in f.verts}); ix = {v: i for i, v in enumerate(vs)}
        tree = BVHTree.FromPolygons([v.co.copy() for v in vs], [[ix[v] for v in f.verts] for f in cf])
        lo_ = Vector([min(v.co[i] for v in vs) for i in range(3)]); hi_ = Vector([max(v.co[i] for v in vs) for i in range(3)])
        info.append((tree, lo_, hi_))
    DIRS = [Vector((.577, .571, .583)).normalized(), Vector((-.62, .35, -.7)).normalized(), Vector((.31, -.83, .46)).normalized()]
    def inside(tree, p):
        for d in DIRS:
            n = 0; q = p.copy()
            for _ in range(64):
                hit = tree.ray_cast(q, d)
                if hit[0] is None: break
                n += 1; q = hit[0] + d * 1e-5
            if n % 2 == 0: return False
        return True
    allT = BVHTree.FromBMesh(bm); import orient
    kill = []
    for ci, cf in enumerate(comps):
        for f in cf:
            c = f.calc_center_median(); nrm = f.normal
            pts = [c] + [c.lerp(v.co, .75) for v in f.verts]
            pts = [p + nrm * .004 for p in pts]
            ok = True
            for p in pts:
                if not any(I is not None and k != ci and all(I[1][i] - 1e-4 <= p[i] <= I[2][i] + 1e-4 for i in range(3)) and inside(I[0], p) for k, I in enumerate(info)):
                    ok = False; break
            if ok:   # (26.78) and it really can't be seen: no ray from it, over the hemisphere it faces, gets out of the part
                for p in pts:
                    if any(allT.ray_cast(p, d)[0] is None for d in orient._dirs(nrm, 24)): ok = False; break
            if ok: kill.append(f)
    if os.environ.get('DEBUGSTRIP') and o.name == 'hull_lo':
        for f in kill:
            c = f.calc_center_median()
            if c.z > 2.2 and c.x > -.5: print('KILL', [round(v, 2) for v in c], [round(v, 2) for v in f.normal], round(f.calc_area(), 3), len(f.verts))
    n0 = len(bm.faces); bmesh.ops.delete(bm, geom=kill, context='FACES_ONLY'); bm.to_mesh(o.data); bm.free(); o.data.update()
    return n0, len(kill)
# (26.78) OFF by default: its inside test deleted faces you can see (big panels of the cab's sides and roof, the radar panels'
# rims), leaving holes in the game model (Andrew, 2026-11-28). STRIP=1 turns it back on.
for o in (lo if os.environ.get('STRIP') else []):
    n0, k = strip_hidden(o); log('hidden faces', o.name, '%d of %d' % (k, n0))
if os.environ.get('STRIP_ONLY'):   # (check the game model for holes without baking)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'sam_strip.blend')); sys.exit(0)

# ---- UVs: one atlas for every part of the game model. The wheels on each side are the same wheel: the first one on each side is
# unwrapped and the other three share its UVs (more texels for the rest)
twin = {'w%d' % i: 'w%d' % (i % 2) for i in range(2, 8)}
main = [o for o in lo if o['grp'] not in twin]
select(main, main[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), margin_method='ADD', island_margin=.0012, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, margin_method='ADD', margin=.0012, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
from mathutils import Matrix
for n, m in twin.items():   # the twin is the first wheel's game mesh itself, moved along to its axle (same faces, same UVs)
    dx = sam2.WX[int(n[1:]) // 2] - sam2.WX[int(m[1:]) // 2]
    me = by[m].data.copy(); me.transform(Matrix.Translation((dx, 0, 0))); old = by[n].data; by[n].data = me; bpy.data.meshes.remove(old)
log('uv packed', sum(len(o.data.polygons) for o in lo), 'faces')

# ---- bakes
imgs = {k: V.new_img('sam_' + k, RES // 2 if k in ('ao', 'z', 'z2') else RES, k == 'c') for k in ('c', 'm', 'n', 'ao', 'w', 'z', 'z2', 'on')}   # (AO and the noises are smooth: half size)
hi_by = {}
for o in hi: hi_by.setdefault(o['grp'], []).append(o)
floor = bpy.data.objects.get('vk2_floor')
def show(objs):
    for o in sc.objects:
        if o.type == 'MESH': o.hide_render = not (o in objs or o is floor)
def bake(key, typ, mode, samp, target, sources, first):
    V.set_mode(mode); V.set_target(imgs[key]); sc.cycles.samples = samp
    select(sources + target, target[-1] if sources else target[0])
    bpy.ops.object.bake(type=typ, use_selected_to_active=bool(sources), cage_extrusion=.035, max_ray_distance=.12, use_clear=first, margin=2,
                        margin_type='EXTEND', normal_space='TANGENT', target='IMAGE_TEXTURES')
for key, typ, mode, samp in (('c', 'EMIT', 2, 16), ('m', 'EMIT', 1, 4), ('n', 'NORMAL', 0, 6)):
    for i, o in enumerate(lo):
        hs = hi_by.get(o['grp'], []); show(hs + [o]); bake(key, typ, mode, samp, [o], hs, i == 0)
    log('baked', key)
show(lo); sc.world.light_settings.distance = float(os.environ.get('AOD', .7))   # contact shading, not the whole sky
bake('ao', 'AO', 0, int(os.environ.get('AOS', 64)), lo, [], True); log('baked ao')
for key, mode in (('w', 4), ('z', 5), ('z2', 6), ('on', 7)): bake(key, 'EMIT', mode, 4, lo, [], True); log('baked', key)
V.set_mode(0)
for k, im in imgs.items(): im.filepath_raw = os.path.join(OUT, 'sam_%s.png' % k); im.file_format = 'PNG'; im.save()
for o in sc.objects:
    if o.type == 'MESH': o.hide_render = False

# ---- far LODs and the export
lod = V.coll('SAM_LOD', V.coll('SAM'), clear=True)
hL = V.join([by['hull']] + [by['w%d' % i] for i in range(8)], 'hullL', lod, ratio=float(os.environ.get('HLR', .21)))
tL = V.join([by['turret'], by['gun']], 'turretL', lod, ratio=float(os.environ.get('TLR', .3)))
parts = {n: V.export_part(by[n]) for n in ['hull'] + ['w%d' % i for i in range(8)] + ['turret', 'gun', 'radar'] + ['leg%d' % i for i in range(4)]}
parts['hullL'] = V.export_part(hL); parts['turretL'] = V.export_part(tL)
json.dump({'tex': 'sam', 'parts': parts, 'rig': sam2.sam_rig()}, open(os.path.join(OUT, 'sam.json'), 'w'), separators=(',', ':'))
log('exported', {k: v['n'] for k, v in parts.items()})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'sam_baked.blend'))
log('done')
