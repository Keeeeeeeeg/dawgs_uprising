# Bakes a Blender-modelled vehicle module (flak2, qaa2: MOD=...) for the game (from the Heavy AA's sam_bake.py, no hidden-face stripping), headless (cloud bpy, Cycles CPU): builds HIGH and GAME models, packs the game
# model's UVs into one 2048 atlas, bakes colour (clean paint, mode 2), mask (mode 1) and normal from the high model part by
# part, AO and the weathering's ingredients (modes 4-7) on the game model, then writes out/<name>.json (parts, rig).
#   MOD=flak2 python3 veh_bake.py [res]      -> out/<name>_c, _m, _n, _ao, _w, _z, _z2, _on .png + <name>.json
import sys, os, time, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import vk2lib as V
import importlib, vehcommon as C
mod = importlib.import_module(os.environ['MOD']); K = mod.NAME
RES = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
T0 = time.time()
def log(*a): print('[bake %5.0fs]' % (time.time() - T0), *a, flush=True)

sc = bpy.context.scene; V.SCN = sc.name                        # headless: work in the context scene
for o in list(sc.objects): bpy.data.objects.remove(o, do_unlink=True)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
C.prep_mats(mod.PREFIX, mod.PAL)
out = V.build(K, mod.model); hi, lo = out['hi'], out['lo']; C.remap(mod.PREFIX, hi + lo)
TRK = []   # (how2) track loops: their own strip UVs for the game's scrolling tread texture; not in the atlas, not baked
if hasattr(mod, 'tracks'):
    TRK = mod.tracks(lo[0].users_collection[0], False); C.remap(mod.PREFIX, [o for o, L in TRK])
V.studio((0, 0, 1.6), 12)                                       # (the floor: contact shading in the AO)
vl = bpy.context.view_layer; by = {o['grp']: o for o in lo}

def select(objs, active):
    vl.update()
    for o in sc.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    vl.objects.active = active

# ---- UVs: one atlas for every part of the game model. The wheels on each side are the same wheel: the first one on each side is
# unwrapped and the other three share its UVs (more texels for the rest)
twin = mod.TWINS
PATCH = getattr(mod, 'PATCH', {})   # (flamer2) parts on a tiny fixed corner of the atlas (the razor wire), not packed
main = [o for o in lo if o['grp'] not in twin and o['grp'] not in PATCH]
select(main, main[0])
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), margin_method='ADD', island_margin=.0012, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, margin_method='ADD', margin=.0012, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
from mathutils import Matrix
if PATCH:   # (as the Pillbox's) the packed islands step back from the corner; each patch part's faces all take its little square
    for o in main:
        for l in o.data.uv_layers.active.data: l.uv = (l.uv[0] * .985, l.uv[1] * .985)
    for n, (u0, v0, sz) in PATCH.items():
        o = by[n]
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        uvw = o.data.uv_layers.active.data; c4 = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for p in o.data.polygons:
            for i, li in enumerate(p.loop_indices): u, v = c4[i % 4]; uvw[li].uv = (u0 + u * sz, v0 + v * sz)
for n, (m, d) in twin.items():   # the twin is the first wheel's game mesh itself, moved along to its axle (same faces, same UVs)
    me = by[m].data.copy(); me.transform(Matrix.Translation(d)); old = by[n].data; by[n].data = me; bpy.data.meshes.remove(old)
log('uv packed', sum(len(o.data.polygons) for o in lo), 'faces')

# ---- bakes
imgs = {k: V.new_img(K + '_' + k, RES // 2 if k in ('ao', 'z', 'z2') else RES, k == 'c') for k in ('c', 'm', 'n', 'ao', 'w', 'z', 'z2', 'on')}   # (AO and the noises are smooth: half size)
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
for k, im in imgs.items(): im.filepath_raw = os.path.join(OUT, K + '_%s.png' % k); im.file_format = 'PNG'; im.save()
for o in sc.objects:
    if o.type == 'MESH': o.hide_render = False

# ---- far LODs and the export
lod = V.coll(K.upper() + '_LOD', V.coll(K.upper()), clear=True)
lods = {n: V.join([by[p] for p in ps], n, lod, ratio=r) for n, (ps, r) in mod.LODS.items()}
parts = {n: V.export_part(by[n]) for n in mod.EXPORT}
for n, ps in getattr(mod, 'JOIN', {}).items(): parts[n] = V.export_part(V.join([by[p] for p in ps], n + 'X', lod))   # (flamer2) the hull goes out with the wire
for n, o in lods.items(): parts[n] = V.export_part(o)
for o, L in TRK: parts[o['grp']] = V.export_part(o)
J = {'tex': K, 'parts': parts, 'rig': mod.rig()}
if TRK: J['trk'] = [[o['grp'], 'hull', round(L, 4)] for o, L in TRK]
json.dump(J, open(os.path.join(OUT, K + '.json'), 'w'), separators=(',', ':'))
log('exported', {k: v['n'] for k, v in parts.items()})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, K + '_baked.blend'))
log('done')
