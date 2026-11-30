# Howitzer 4096 bake + export (based on vbake_t.py, tuned for split cradle/barrel, sliding doors, and geared spades)
import os, sys, math, json, base64, struct
SRC = os.environ.get('VSRC', 'C:/Users/Keeg/3D Objects/DawgsUprising/work/veh/how.py')
TYPE = os.environ.get('TYPE', 'how')
OUTD = 'C:/Users/Keeg/3D Objects/DawgsUprising/work/veh/' + TYPE + '/'
os.makedirs(OUTD + 'tex', exist_ok=True)
src = open(SRC).read()
exec(src.split('# ------------------------------------------------------------------ QA:')[0])
import bmesh
from mathutils import Vector, Matrix

_cdev = os.environ.get('CDEV', 'GPU')
if _cdev == 'GPU':
  _cp = bpy.context.preferences.addons['cycles'].preferences
  for _t in ('OPTIX', 'CUDA'):
    try:
      _cp.compute_device_type = _t; _cp.get_devices()
      if any(d.type == _t for d in _cp.devices): break
    except Exception: pass
  for _d in _cp.devices:
    _d.use = (_d.type == _cp.compute_device_type)
  print('bake devices', [(d.name, d.type) for d in _cp.devices if d.use], flush=True)

dg = bpy.context.evaluated_depsgraph_get()
FONTS = [o for o in bpy.data.objects if o.type == 'FONT']
_hs = []
for o in P + FONTS:
  me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
  me.transform(o.matrix_world)
  ob = bpy.data.objects.new('hi_' + o.name, me)
  bpy.context.scene.collection.objects.link(ob)
  _hs.append(ob)
for o in bpy.context.selected_objects: o.select_set(False)
for o in _hs: o.select_set(True)
bpy.context.view_layer.objects.active = _hs[0]
bpy.ops.object.join()
HI = bpy.context.view_layer.objects.active
HI.name = 'HIGH'; HI.select_set(False)
HIGH = [HI]

DROP = {
    'bolt', 'skirtBolt', 'cage', 'cageRing', 'chuteRib', 'louvre', 'jerryCap', 'toolClamp',
    'brakeSlot', 'shieldSlot', 'link', 'grouser', 'guide', 'tooth', 'cupScope', 'periscope',
    'exClamp', 'tarpStrap', 'cable', 'grab', 'smokeCap', 'apsEye', 'jacketRib', 'basketPost',
    'pad', 'horn', 'pin', 'knuckle', 'hubBolt', 'frameBolt', 'mountBolt', 'railBolt',
    'glacisBolt', 'skidBolt', 'roofBolt', 'panelLine', 'podLatch', 'cableClamp', 'motorFin',
    'lugBolt', 'podBolt', 'mantBolt', 'lidHandle', 'trayLip', 'beadBolt'
}
DECALS = {'rustStreak', 'wallSoot', 'podStreak', 'podSoot', 'podRearSoot', 'grime', 'chip', 'jbSticker', 'samStencil', 'mud', 'streak', 'decal', 'scuff', 'tally', 'armyBand', 'armyBandF', 'armyBandT', 'chevron', 'marker', 'panelLine', 'crateBand', 'buttressBand'}
if os.environ.get('NODECAL'): DROP |= DECALS
DROP -= set(os.environ.get('KEEP', '').split(','))

ROUND = ('roadWheel', 'tyre', 'hubCap', 'wheel', 'hub', 'idler', 'sprocketRing', 'sprocketDrum', 'endHub')
KEEP_EXACT = ('barrelTip', 'boreLiner', 'boreBackPlug', 'brakeRail', 'brakeBaffle')
TARGET = {
    'hull': float(os.environ.get('HULLT', '6000')),
    'turret': 2800,
    'cradle': 900,
    'barrel': 1200,
    'spades': 900,
    'doorL': 160,
    'doorR': 160,
    'pod': 1500,
}
GID = {}
def tri_n(me): return sum(len(p.vertices) - 2 for p in me.polygons)

def lowpart(objs, target, name, minT=12):
  mes = []; fixed = set()
  for o in objs:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    me.transform(o.matrix_world)
    base_n = o.name.split('.')[0]
    if base_n in KEEP_EXACT:
      fixed.add(len(mes))
    elif base_n.startswith(ROUND) and len(me.vertices) > 8:
      vs = [v.co for v in me.vertices]
      mn = [min(v[i] for v in vs) for i in range(3)]; mx = [max(v[i] for v in vs) for i in range(3)]
      ext = [mx[i] - mn[i] for i in range(3)]
      ax = ext.index(min(ext)); c = [(mn[i] + mx[i]) / 2 for i in range(3)]
      r = max(e for i, e in enumerate(ext) if i != ax) / 2; h = ext[ax]
      if ax == 1:
        bm = bmesh.new(); n = int(os.environ.get('RSEG', '24')); ring = []
        for e in (-.5, .5):
          rr = []
          for k in range(n):
            a_ = k / n * 2 * math.pi; p_ = [0, 0, 0]; o1, o2 = [i for i in range(3) if i != ax]
            p_[ax] = c[ax] + e * h; p_[o1] = c[o1] + r * math.cos(a_); p_[o2] = c[o2] + r * math.sin(a_)
            rr.append(bm.verts.new(p_))
          ring.append(rr)
        for k in range(n): bm.faces.new((ring[0][k], ring[0][(k + 1) % n], ring[1][(k + 1) % n], ring[1][k]))
        bm.faces.new(ring[0][::-1]); bm.faces.new(ring[1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces)
        me2 = bpy.data.meshes.new(me.name + '_r'); bm.to_mesh(me2); bm.free()
        for m_ in me.materials: me2.materials.append(m_)
        me = me2; fixed.add(len(mes))
    mes.append((o, me, tri_n(me)))
  lo, hi = 0.0, 1.0
  for _ in range(40):
    r = (lo + hi) / 2
    tot = sum(n if i in fixed else min(n, max(minT, n * r)) for i, (_, _, n) in enumerate(mes))
    if tot > target: hi = r
    else: lo = r
  r = lo; obs = []
  for i, (o, me, n) in enumerate(mes):
    ob = bpy.data.objects.new('lp_' + o.name, me)
    bpy.context.scene.collection.objects.link(ob)
    want = n if i in fixed else min(n, max(minT, n * r))
    if want < n * .98:
      d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = want / n; d.use_collapse_triangulate = True
      bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='d')
    obs.append(ob)
  return obs

def ribbon(pts, y0, y1, th=.05, C=None, row=None):
  P2 = [Vector((x, 0, z)) for x, z in pts]; bm = bmesh.new()
  C = Vector((C[0], 0, C[1])) if C else Vector((0, 0, .5))
  rows = []; n = len(P2)
  for i, p in enumerate(P2):
    d = (P2[(i + 1) % n] - P2[i - 1]).normalized(); nr = Vector((d.z, 0, -d.x))
    if nr.dot(p - C) < 0: nr = -nr
    rows.append([bm.verts.new(p + nr * o + Vector((0, y, 0))) for o, y in ((th * .9, y0), (th * .9, y1), (-th * .4, y1), (-th * .4, y0))])
  cum = [0.]
  for i in range(n): cum.append(cum[-1] + (P2[(i + 1) % n] - P2[i]).length)
  L = cum[-1]; ul = bm.loops.layers.uv.new('tread') if row else None; VV = [0, .6, .7, .95, 1.]
  for i in range(n):
    a, b = rows[i], rows[(i + 1) % n]
    for k in range(4):
      f = bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
      if ul:
        r0, r1 = row; vv = lambda t: r0 + (r1 - r0) * (.06 + .88 * t)
        for lp, (uu, tv) in zip(f.loops, ((cum[i] / L, VV[k]), (cum[i] / L, VV[k + 1]), (cum[i + 1] / L, VV[k + 1]), (cum[i + 1] / L, VV[k]))):
          lp[ul].uv = (uu, vv(tv))
  bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
  me = bpy.data.meshes.new('trk'); bm.to_mesh(me); bm.free(); me['L'] = L
  ob = bpy.data.objects.new('track', me); bpy.context.scene.collection.objects.link(ob); return ob

groups = {}
for o in P: groups.setdefault(o['grp'], []).append(o)
LOW = []
def tag(obs, g):
  gi = GID.setdefault(g, len(GID))
  for ob in obs:
    a = ob.data.attributes.new('grp', 'INT', 'FACE')
    for k in range(len(ob.data.polygons)): a.data[k].value = gi
  LOW.extend(obs)

for g, objs in groups.items():
  if g == 'track': continue
  keep = [o for o in objs if o.name.split('.')[0] not in DROP]
  tgt = TARGET.get(g, int(os.environ.get('SKT', '40')) if g.startswith('skirt') else TARGET['pod'] if g.startswith('pod') else int(os.environ.get('WHT', '700')) if g.startswith('wh') else 400)
  tag(lowpart(keep, tgt, g, minT=6 if g.startswith('skirt') else 12), g)

TRK = []
if 'TRACKS_LP' in globals():
  NTR = len(TRACKS_LP)
  for ti, tl in enumerate(TRACKS_LP):
    tag([ribbon(tl[0], tl[1], tl[2], C=tl[3])], 'trkband')
    o = ribbon(tl[0], tl[1], tl[2], C=tl[3], row=(ti / NTR, (ti + 1) / NTR))
    o.name = 'trk%d' % ti; TRK.append((o, tl[4] if len(tl) > 4 else 'hull'))

def join(obs, name):
  for o in bpy.context.selected_objects: o.select_set(False)
  for o in obs: o.select_set(True)
  bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join()
  j = bpy.context.view_layer.objects.active; j.name = name; j.select_set(False); return j

low = join(LOW, 'low_all')
print('\n low tris', tri_n(low.data), {g: i for g, i in GID.items()}, flush=True)

def uv(o):
  for q in bpy.context.selected_objects: q.select_set(False)
  bpy.context.view_layer.objects.active = o; o.select_set(True)
  bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
  bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.003, area_weight=0.0)
  bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.002, rotate=True)
  bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
uv(low)

sc = bpy.context.scene; sc.render.engine = 'CYCLES'
sc.cycles.samples = int(os.environ.get('BS', '4'))
sc.cycles.device = _cdev

def m_team(m): return bool(m) and m.name.startswith('stripe')
def m_glow(m): return bool(m) and m.use_nodes and 'Principled BSDF' in m.node_tree.nodes and m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value > 2.0
def mkmat(r, gl):
  key = 'mk_%d%d' % (r, gl); m = bpy.data.materials.get(key)
  if not m:
    m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (r, gl, 0, 1)
    o2 = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o2.inputs[0])
  return m

def mask_mats(on):
  if on:
    for o in HIGH:
      o['_m'] = [s.material.name if s.material else '' for s in o.material_slots]
      for s in o.material_slots: s.material = mkmat(1 if m_team(s.material) else 0, 1 if m_glow(s.material) else 0)
  else:
    for o in HIGH:
      for s, n in zip(o.material_slots, o['_m']): s.material = bpy.data.materials.get(n)

def bake(lo, kind, res, tag):
  img = bpy.data.images.new(tag + kind, res, res, alpha=False)
  if kind == 'normal': img.colorspace_settings.name = 'Non-Color'
  mat = bpy.data.materials.new('bk'); mat.use_nodes = True
  tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mat.node_tree.nodes.active = tn
  lo.data.materials.clear(); lo.data.materials.append(mat)
  for o in bpy.context.selected_objects: o.select_set(False)
  for o in HIGH: o.select_set(True)
  lo.select_set(True); bpy.context.view_layer.objects.active = lo
  b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .03; b.max_ray_distance = .08; b.margin = 16
  if kind == 'mask': mask_mats(True)
  if kind == 'color':
    b.use_pass_direct = False; b.use_pass_indirect = False; b.use_pass_color = True
    bpy.ops.object.bake(type='DIFFUSE')
  elif kind == 'normal':
    b.normal_space = 'TANGENT'; bpy.ops.object.bake(type='NORMAL')
  else:
    bpy.ops.object.bake(type='EMIT')
  if kind == 'mask': mask_mats(False)
  img.filepath_raw = OUTD + tag + '_' + kind + '.png'; img.file_format = 'PNG'; img.save()
  print(' baked', tag, kind, flush=True)

RES = int(os.environ.get('RES', '4096'))
for k in ('color', 'normal', 'mask'): bake(low, k, RES, 'v')

if TRK:
  tj = []
  for o, g in TRK:
    c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); tj.append(c)
  trk_all = join(tj, 'trk_all'); trk_all.data.uv_layers.active = trk_all.data.uv_layers['tread']
  TW_ = min(4096, RES); TH_ = max(64, TW_ // 32) * len(TRK)
  for k in ('color', 'normal'):
    img = bpy.data.images.new('t' + k, TW_, TH_, alpha=False)
    if k == 'normal': img.colorspace_settings.name = 'Non-Color'
    mat = bpy.data.materials.new('bkt'); mat.use_nodes = True
    tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mat.node_tree.nodes.active = tn
    trk_all.data.materials.clear(); trk_all.data.materials.append(mat)
    for q in bpy.context.selected_objects: q.select_set(False)
    for q in HIGH: q.select_set(True)
    trk_all.select_set(True); bpy.context.view_layer.objects.active = trk_all
    b_ = sc.render.bake; b_.use_selected_to_active = True; b_.cage_extrusion = .03; b_.max_ray_distance = .08; b_.margin = 4
    if k == 'color':
      b_.use_pass_direct = False; b_.use_pass_indirect = False; b_.use_pass_color = True
      bpy.ops.object.bake(type='DIFFUSE')
    else:
      b_.normal_space = 'TANGENT'; bpy.ops.object.bake(type='NORMAL')
    img.filepath_raw = OUTD + 't_' + k + '.png'; img.file_format = 'PNG'; img.save()
    print(' baked tread', k, TW_, TH_, flush=True)
  bpy.data.objects.remove(trk_all)

def sub(src, gids, name, target):
  o = src.copy(); o.data = src.data.copy(); o.name = name; sc.collection.objects.link(o)
  bm = bmesh.new(); bm.from_mesh(o.data); lay = bm.faces.layers.int['grp']
  bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[lay] not in gids], context='FACES')
  bm.to_mesh(o.data); bm.free()
  if target:
    n = tri_n(o.data); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, target / max(1, n))
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
  return o

HULLG = [i for g, i in GID.items() if g in ('hull', 'radar', 'trkband', 'spades') or g.startswith('skirt') or g.startswith('pod') or g.startswith('wh')]
TURG = [i for g, i in GID.items() if g in ('turret', 'cradle', 'barrel', 'doorL', 'doorR', 'gunL', 'gunR', 'gun', 'sam', 'samMast') or g.startswith('chute') or g.startswith('gunP')]
lh = sub(low, HULLG, 'lodHull', 2200); lt_ = sub(low, TURG, 'lodTur', 1200)
for o in (lh, lt_):
  a = o.data.attributes.get('lodp') or o.data.attributes.new('lodp', 'INT', 'FACE')
  for k in range(len(o.data.polygons)): a.data[k].value = 0 if o is lh else 1
lod = join([lh, lt_], 'lod'); uv(lod)
for k in ('color', 'normal', 'mask'): bake(lod, k, RES // 2, 'vL')

def cv(v): return (v.x, v.z, -v.y)
def export(o, attr, val):
  me = o.data; me.calc_loop_triangles(); ul = me.uv_layers.active.data; CN = me.corner_normals; at = me.attributes[attr].data
  Pp = []; U = []; N = []
  for tr in me.loop_triangles:
    if at[tr.polygon_index].value != val: continue
    for li, vi in zip(tr.loops, tr.vertices):
      p = cv(me.vertices[vi].co); n = cv(Vector(CN[li].vector)); u = ul[li].uv
      Pp += [int(round(c * 1000)) for c in p]
      U += [int(round(max(0, min(1, u.x)) * 65535)), int(round(max(0, min(1, u.y)) * 65535))]
      N += [max(-127, min(127, int(round(c * 127)))) for c in n]
  b64 = lambda fmt, a: base64.b64encode(struct.pack(fmt % len(a), *a)).decode()
  return {'p': b64('<%dh', Pp), 'uv': b64('<%dH', U), 'nm': b64('<%db', N), 'n': len(Pp) // 9}

res = {'tex': TYPE, 'parts': {}}
for g, i in GID.items():
  res['parts'][g] = export(low, 'grp', i)
  print(' export', g, res['parts'][g]['n'], flush=True)
for ti, (o, g) in enumerate(TRK):
  o.data.uv_layers.active = o.data.uv_layers['tread']
  at = o.data.attributes.new('one', 'INT', 'FACE')
  res['parts']['trk%d' % ti] = export(o, 'one', 0)
res['trk'] = [['trk%d' % ti, g, round(o.data['L'], 4)] for ti, (o, g) in enumerate(TRK)]
res['parts'].pop('trkband', None)
res['parts']['hullL'] = export(lod, 'lodp', 0)
res['parts']['turretL'] = export(lod, 'lodp', 1)
print(' lod', res['parts']['hullL']['n'], res['parts']['turretL']['n'], flush=True)

q = lambda p: [round(c, 4) for c in cv(Vector(p))]
res['rig'] = {
    'pivot': q(RIGV['pivot']),
    'gunPivot': q(RIGV['gunPivot']),
    'gunStowPitch': RIGV['gunStowPitch'],
    'gunPitchMin': RIGV['gunPitchMin'],
    'gunPitchMax': RIGV['gunPitchMax'],
    'spadePivot': q(RIGV['spadePivot']),
    'spadeDeployAng': RIGV['spadeDeployAng'],
    'spadeStowAng': RIGV['spadeStowAng'],
    'deploy': RIGV['deploy'],
    'cradle': RIGV['cradle'],
    'doors': [[g, q(d)] for g, d in RIGV['doors']],
    'ejectPos': q(RIGV['ejectPos']),
    'ejectDir': q(RIGV['ejectDir']),
    'muz': [q(m) for m in RIGV['muz']],
    'exhaust': q(RIGV['exhaust']),
    'skirts': [g for g in GID if g.startswith('skirt')],
    'tracks': [[q(p)[0], q(p)[2]] for p in RIGV['tracks']],
    'recoil': RIGV['recoil'],
    'lurch': RIGV['lurch'],
    'guns': RIGV['guns'],
    'pods': [[g, q(c)] for g, c in RIGV.get('pods', [])],
    'podMax': RIGV['podMax'],
    'podL': RIGV['podL'],
    'wheels': [[g, q(c)] for g, c in RIGV['wheels']],
}

json.dump(res, open(OUTD + 'v_%s.json' % TYPE, 'w'))
bpy.ops.wm.save_as_mainfile(filepath=OUTD + 'bake.blend', copy=True)
print('BAKE DONE', TYPE, flush=True)
