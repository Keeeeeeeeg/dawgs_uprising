# HOWITZER v5 (Keegan 11-30): Red-line adjustments on v4
# - Rear vpod tracks: wrap-around front/rear end fairings + full-length angled side skirts matching red lines (zero clipping)
# - Removed frontFlap behind front wheels
# - Increased front off-road tyre size (FWR=.675, FWW=.54) filling the existing fender arch without enlarging the fender
# - Active scene-only clear so script runs cleanly inside a dedicated scene in connected desktop Blender
# Real metres, x forward, y left, z up, ground z 0.
import os, sys, math
exec(open('C:/Users/Keeg/3D Objects/DawgsUprising/work/veh/vlib.py').read())
for o in list(bpy.context.scene.objects):
  bpy.data.objects.remove(o, do_unlink=True)

OLIVE = (.075, .082, .058)
HK = 1.0
CAMO = ((.047, .043, .030), float(os.environ.get('CAMOS', '.75')))

def boost_bump(mat, strength=.38, dist=.0045, scale=90):
  nt = mat.node_tree; N = nt.nodes; Lk = nt.links
  for n in N:
    if n.type == 'BUMP':
      n.inputs['Strength'].default_value = strength
      n.inputs['Distance'].default_value = dist
      tc = next((x for x in N if x.type == 'TEX_COORD'), None)
      if tc:
        nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 6; nz.inputs['Roughness'].default_value = .65
        Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
        addn = N.new('ShaderNodeMath'); addn.operation = 'ADD'
        old = n.inputs['Height'].links[0].from_socket if n.inputs['Height'].links else None
        if old: Lk.new(old, addn.inputs[0])
        mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = .55
        Lk.new(nz.outputs['Fac'], mul.inputs[0]); Lk.new(mul.outputs[0], addn.inputs[1]); Lk.new(addn.outputs[0], n.inputs['Height'])
  return mat

PAINT = boost_bump(vpaint('paint', OLIVE, mud=1.5, wear=1.6, dust=1.2, rust=.85, hk=HK, camo=CAMO), .38, .0045, 85)
PAINTT = boost_bump(vpaint('paintT', tuple(c * .92 for c in OLIVE), mud=.7, wear=1.6, dust=1.2, rust=.75, hk=HK, camo=CAMO), .36, .004, 95)
DARKP = boost_bump(vpaint('darkPaint', (.045, .048, .040), mud=.6, wear=1.1, dust=.4, hk=HK), .32, .004, 110)
WHEELP = boost_bump(vpaint('wheelPaint', (.055, .058, .048), mud=2.0, wear=1.1, dust=.35, hk=HK), .32, .004, 100)
STEELD = M('gunsteel', (.042, .044, .046), .38, .75)
BRASS = M('gearBrass', (.22, .16, .07), .35, .82)
TRK = M('trackSteel', (.050, .047, .043), .56, .64)
RUBW = boost_bump(rubber('rubber', (.024, .024, .023)), .48, .005, 140)
TEAMB = M('stripeTeam', (.05, .24, .04), .65)
STEN = M('stencil', (.75, .73, .62), .7)
VIS = M('cabGlass', (.015, .028, .034), .06, .65)
GLOWL = M('lensGlow', (.35, 1.0, .50), .2, 0, 5.5)
LAMPG = M('lampGlass', (1.0, .92, .70), .1, 0, 3.0)
AMBER = M('amber', (1.0, .55, .08), .2, 0, 2.5)
RED = M('redLens', (.6, .05, .03), .3, 0, 2.0)
HAZ = M('hazardY', (.52, .38, .04), .55)
SOOT = M('soot', (.008, .008, .008), .98)
BOREBLK = M('boreBlack', (.002, .002, .002), 1.0)
WOOD = M('wood', (.14, .09, .045), .8)
SHOCKD = M('shockDark', (.03, .031, .033), .38, .6)
SHOCKR = M('shockRed', (.55, .035, .02), .32, .35)

P = []
def add(name, bm, mat, grp='hull', bev=.008, smooth=False, segs=2):
  o = link(name, bm, mat, bev=bev, smooth=smooth, segs=segs)
  o['grp'] = grp
  P.append(o)
  return o

def kill(g, pref):
  for o in [o for o in P if o['grp'] == g and any(o.name.startswith(p) for p in pref)]:
    P.remove(o); bpy.data.objects.remove(o)

def grooveZ(a, b, z, g='hull'):
  d = Vector(b) - Vector(a)
  n = Vector((-d.y, d.x)).normalized() * .006
  add('panelLine', hull([(p[0] + s * n.x, p[1] + s * n.y, z + oz)
                         for p in (a, b) for s in (-1, 1) for oz in (-.002, .004)]), SOOT, g, bev=0)

def hollow_tube_gun(x0, x1, r_out, r_in, xf_fn, seg=24):
  """Real hollow open-ended thick-walled tube along gun-local +X transformed by xf_fn."""
  bm = bmesh.new()
  v_o0, v_i0, v_o1, v_i1 = [], [], [], []
  for k in range(seg):
    ang = k * 2 * math.pi / seg
    ca, sa = math.cos(ang), math.sin(ang)
    v_o0.append(bm.verts.new(xf_fn(x0, r_out * ca, r_out * sa)))
    v_i0.append(bm.verts.new(xf_fn(x0, r_in * ca, r_in * sa)))
    v_o1.append(bm.verts.new(xf_fn(x1, r_out * ca, r_out * sa)))
    v_i1.append(bm.verts.new(xf_fn(x1, r_in * ca, r_in * sa)))
  for k in range(seg):
    kn = (k + 1) % seg
    bm.faces.new((v_o0[k], v_o0[kn], v_o1[kn], v_o1[k]))
    bm.faces.new((v_i0[kn], v_i0[k], v_i1[k], v_i1[kn]))
    bm.faces.new((v_i0[k], v_i0[kn], v_o0[kn], v_o0[k]))
    bm.faces.new((v_o1[k], v_o1[kn], v_i1[kn], v_i1[k]))
  bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
  return bm

def hollow_baffle_gun(x0, x1, hy, hz, r_in, xf_fn, seg=20):
  """Thick rectangular baffle plate [-hy, hy] x [-hz, hz] in gun-local (y, z) with circular bore hole r_in."""
  bm = bmesh.new()
  v_o0, v_i0, v_o1, v_i1 = [], [], [], []
  for k in range(seg):
    ang = k * 2 * math.pi / seg
    ca, sa = math.cos(ang), math.sin(ang)
    ty = hy / abs(ca) if abs(ca) > 1e-6 else 1e9
    tz = hz / abs(sa) if abs(sa) > 1e-6 else 1e9
    t = min(ty, tz)
    oy, oz = ca * t, sa * t
    v_o0.append(bm.verts.new(xf_fn(x0, oy, oz)))
    v_i0.append(bm.verts.new(xf_fn(x0, r_in * ca, r_in * sa)))
    v_o1.append(bm.verts.new(xf_fn(x1, oy, oz)))
    v_i1.append(bm.verts.new(xf_fn(x1, r_in * ca, r_in * sa)))
  for k in range(seg):
    kn = (k + 1) % seg
    bm.faces.new((v_o0[k], v_o0[kn], v_o1[kn], v_o1[k]))
    bm.faces.new((v_i0[kn], v_i0[k], v_i1[k], v_i1[kn]))
    bm.faces.new((v_i0[k], v_i0[kn], v_o0[kn], v_o0[k]))
    bm.faces.new((v_o1[k], v_o1[kn], v_i1[kn], v_i1[k]))
  bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
  return bm

# Load shared pod kit & upgrade track/suspension with mt_k's link-by-link detail + coilovers
_vp = open('C:/Users/Keeg/3D Objects/DawgsUprising/work/veh/vpod.py').read()
_vp = _vp.replace("dyw=TW*.22", "dyw=TW*.25")
_vp = _vp.replace(
    "    add('hub',cyl((x,cy+sy*(dyw+.05),WZ),(x,cy+sy*(dyw+.1),WZ),.075,16),WHEELP,g,bev=.005)",
    "    add('hub',cyl((x,cy+sy*(dyw+.05),WZ),(x,cy+sy*(dyw+.1),WZ),.075,16),WHEELP,g,bev=.005)\n"
    "    for b in range(5):a=b*2*math.pi/5;add('hubBolt',cyl((x+.05*math.cos(a),cy+sy*(dyw+.095),WZ+.05*math.sin(a)),(x+.05*math.cos(a),cy+sy*(dyw+.115),WZ+.05*math.sin(a)),.009,6),STEELD,g,bev=0)\n"
    "    susp(g,x,cx,cy,sy,dyw,WZ,TOPZ)"
)
exec(_vp)

def coilover(top, bot, g, r=.03, turns=7, cm=None):
  top, bot = Vector(top), Vector(bot)
  mid = top.lerp(bot, .5)
  add('damper', cyl(tuple(top), tuple(mid), r * .55, 12), DARKP, g, bev=.003)
  add('rod', cyl(tuple(mid), tuple(bot), r * .3, 8), STEELD, g, bev=0)
  for k in range(turns):
    c = top.lerp(bot, .12 + .62 * k / (turns - 1))
    d = (bot - top).normalized() * .008
    add('coil', cyl(tuple(c - d), tuple(c + d), r, 14), cm or SHOCKD, g, bev=0)
  for pnt in (top, bot):
    add('eyeMount', cyl(tuple(pnt - Vector((0, .025, 0))), tuple(pnt + Vector((0, .025, 0))), .022, 10), STEELD, g, bev=0)

def susp(g, x, cx, cy, sy, dyw, WZ, TOPZ):
  e = 1 if x <= cx + .01 else -1
  ya = cy + sy * (dyw + .135)
  px, pz = x + e * .34, WZ + .1
  add('trailingArm', hull([(xx, ya + dy, zz + dz) for xx, zz in ((x, WZ), (px, pz)) for dy in (-.02, .02) for dz in (-.028, .028)]), DARKP, g, bev=.006)
  add('armBoss', cyl((x, ya - .025, WZ), (x, ya + .025, WZ), .045, 14), STEELD, g, bev=.003)
  add('pivotBoss', cyl((px, ya - .035, pz), (px, ya + .035, pz), .038, 14), STEELD, g, bev=.003)
  add('pivotHanger', hull([(px + dx, ya + dy, z) for dx in (-.04, .04) for dy in (-.03, .03) for z in (pz, TOPZ + .05)]), DARKP, g, bev=.005)
  coilover((x + e * .28, ya, TOPZ - .04), (x + e * .12, ya, WZ + .036), g, .03, 7, SHOCKR if x > cx + .5 else SHOCKD)
  add('shockTower', hull([(x + e * .28 + dx, ya + dy, z) for dx in (-.035, .035) for dy in (-.03, .03) for z in (TOPZ - .06, TOPZ + .05)]), DARKP, g, bev=.005)

def pod_track(pts, y, tw, grp, pitch0=.11, lh=.03):
  Pp = [Vector((a, 0, b)) for a, b in pts]
  segs = list(zip(Pp, Pp[1:] + Pp[:1]))
  Lt = sum((b - a).length for a, b in segs)
  n = int(Lt / pitch0)
  pt = Lt / n
  acc = 0; si = 0
  cxp = sum(a for a, _ in pts) / len(pts)
  czp = sum(b for _, b in pts) / len(pts)
  for k in range(n):
    d = k * pt
    while d > acc + (segs[si][1] - segs[si][0]).length:
      acc += (segs[si][1] - segs[si][0]).length; si += 1
    a, b = segs[si]
    p = a + (b - a) * ((d - acc) / (b - a).length)
    t = (b - a).normalized()
    ang = math.atan2(-t.z, t.x)
    nr = Vector((t.z, 0, -t.x))
    if nr.dot(p - Vector((cxp, 0, czp))) < 0: nr = -nr
    Mt = Matrix.Translation((p.x, y, p.z)) @ Matrix.Rotation(ang, 4, 'Y')
    add('link', xf(box((0, 0, 0), (pt * .94, tw, lh)), Mt), TRK, grp, bev=.004)
    for yy in (tw * .25, -tw * .25):
      add('pad', xf(box((0, 0, 0), (pt * .78, tw * .42, .016)),
                    Matrix.Translation(Vector((p.x, y + yy, p.z)) + nr * .021) @ Matrix.Rotation(ang, 4, 'Y')), RUBW, grp, bev=.003)
    add('horn', xf(box((0, 0, 0), (pt * .4, .034, .08)),
                   Matrix.Translation(Vector((p.x, y, p.z)) - nr * .05) @ Matrix.Rotation(ang, 4, 'Y')), TRK, grp, bev=.003)
    q = p + t * pt * .45
    for s in (1, -1):
      add('knuckle', cyl((q.x, y + s * (tw * .5 - .02), q.z), (q.x, y + s * (tw * .5 + .004), q.z), .02, 8), TRK, grp, bev=0)
    add('pin', cyl((q.x, y - tw * .5, q.z), (q.x, y + tw * .5, q.z), .009, 6), STEELD, grp, bev=0)

# ==============================================================================
# 1. REAR TRACKED GUN CARRIAGE + TWO HIGH-CLEARANCE REAR TRACK PODS (ZERO CLIPPING)
# ==============================================================================
RCX, RCY, RL, RTW, RWR, RIR, RPZ = -1.62, 1.44, 3.05, .62, .25, .26, .62
WZ_ = .09 + RWR; IZ_ = RIR + .17; TOPZ_ = IZ_ + RIR + .13; ZT_ = TOPZ_ + .11; ZTOP_ = ZT_ + .07
ZTRIM = WZ_ + RWR * 1.00   # 0.59 m: cleanly above road-wheel hubs & exposing wheels/coil-overs
PODS = []
TRACKS_LP = []

for sy, ny in ((1, 'L'), (-1, 'R')):
  g = 'podR' + ny
  PODS.append((g, (RCX, sy * RCY, RPZ)))
  pts, _, _ = pod(g, RCX, sy * RCY, sy, RL, RTW, 4, RWR, RIR, RPZ, drive=-1, lamps=(-1,), side='plates', deckBins=0, ladder=False, grille=True)
  TRACKS_LP.append((pts, sy * RCY - RTW / 2, sy * RCY + RTW / 2, (RCX, RPZ), g))
  kill(g, ('podTop', 'podSide', 'podFair', 'sidePlate', 'podSeam', 'pivotCap', 'capBolt', 'podLamp', 'podLens'))
  for o in [o for o in P if o['grp'] == g and (o.name.startswith('bolt') or o.name.startswith('liftEye'))]:
    vs = [v.co for v in o.data.vertices]
    if sum(v.z for v in vs) / len(vs) < ZT_ - .01 or max(abs(v.x - RCX) for v in vs) > RL / 2 - .24:
      P.remove(o); bpy.data.objects.remove(o)

  # Top deck bridging cleanly to outboard skirt (z = ZT_..ZTOP_ clear above top track links)
  yi_t, yo_t = sy * (RCY - RTW / 2 - .08), sy * (RCY + RTW / 2 + .115)
  add('podTop', hull([(x, y, z) for x in (RCX - RL / 2 + .24, RCX + RL / 2 - .24) for y in (yi_t, yo_t) for z in (ZT_, ZTOP_)]), PAINT, g, bev=.01)

  # Wrap-around sloped front & rear end fairings arching strictly outside the 0.35m track arc
  for e in (1, -1):
    x_in = RCX + e * (RL / 2 - .24)
    x_mid = RCX + e * (RL / 2 + .12)
    x_low = RCX + e * (RL / 2 + .19)
    add('podFairUpper', hull([
        (x_in, yi_t, ZTOP_), (x_in, yo_t, ZTOP_), (x_in, yi_t, ZT_), (x_in, yo_t, ZT_),
        (x_mid, yi_t, .85), (x_mid, yo_t, .85), (x_mid, yi_t, .78), (x_mid, yo_t, .78),
    ]), PAINT, g, bev=.008)
    add('podFairLower', hull([
        (x_mid - e * .04, yi_t, .86), (x_mid - e * .04, yo_t, .86), (x_mid - e * .04, yi_t, .79), (x_mid - e * .04, yo_t, .79),
        (x_low, yi_t, .52), (x_low, yo_t, .52), (x_low - e * .03, yi_t, .46), (x_low - e * .03, yo_t, .46),
    ]), PAINT, g, bev=.008)

  # Full-length outboard trimmed side skirt meeting front/rear wrap fairings with angled ends
  y_sk0, y_sk1 = sy * (RCY + RTW / 2 + .065), sy * (RCY + RTW / 2 + .115)
  sk_pts = [
      (RCX - RL / 2 - .06, ZTRIM), (RCX + RL / 2 + .06, ZTRIM),
      (RCX + RL / 2 + .12, .80), (RCX + RL / 2 - .24, ZT_ + .04),
      (RCX - RL / 2 + .24, ZT_ + .04), (RCX - RL / 2 - .12, .80),
  ]
  add('podSideTrim', hull([(x, y, z) for x, z in sk_pts for y in (y_sk0, y_sk1)]), PAINT, g, bev=.006)
  x_s0, x_s1 = RCX - RL / 2 + .26, RCX + RL / 2 - .26
  nw_p = 3; pw_p = (x_s1 - x_s0 - .10) / nw_p
  for i in range(nw_p):
    px0 = x_s0 + .05 + i * pw_p + .022; px1 = px0 + pw_p - .044
    add('sidePlateTrim', hull([(x, y, z) for x in (px0, px1) for y in (y_sk1 - sy * .01, y_sk1 + sy * .020) for z in (ZTRIM + .02, ZT_ - .01)]), PAINT, g, bev=.004)
    for xb in (px0 + .055, px1 - .055):
      for zb in (ZTRIM + .05, ZT_ - .04):
        add('bolt', cyl((xb, y_sk1 + sy * .01, zb), (xb, y_sk1 + sy * .032, zb), .011, 6), STEELD, g, bev=0)
  add('skirtRubber', hull([(x, y, z) for x in (RCX - RL / 2 - .02, RCX + RL / 2 + .02) for y in (y_sk0 + sy * .01, y_sk1 + sy * .01) for z in (ZTRIM - .032, ZTRIM + .01)]), RUBW, g, bev=.003)
  add('armyBand', hull([(x, y, z) for x in (RCX - .96, RCX + .96) for y in (y_sk1 + sy * .012, y_sk1 + sy * .030) for z in (ZT_ - .075, ZT_ - .02)]), TEAMB, g, bev=.002)
  # Compact rear marker lamp flush on rear podFairUpper
  add('podLamp', cyl((RCX - RL / 2 - .04, sy * RCY, .81), (RCX - RL / 2 - .14, sy * RCY, .80), .040, 12), STEELD, g, bev=.003)
  add('podLens', cyl((RCX - RL / 2 - .12, sy * RCY, .80), (RCX - RL / 2 - .16, sy * RCY, .795), .032, 12), RED, g, bev=0)

  pod_leg(RCX, sy * RCY, sy, RPZ, RTW, y0=.84, w=.42, h=.24, grp='hull')
  add('podFlare', hull([
      (RCX - 1.18, sy * .84, 1.14), (RCX + 1.18, sy * .84, 1.14),
      (RCX - 1.02, sy * 1.12, 1.17), (RCX + 1.02, sy * 1.12, 1.17),
      (RCX - .96, sy * .82, 1.38), (RCX + .96, sy * .82, 1.38),
      (RCX - .88, sy * 1.04, 1.32), (RCX + .88, sy * 1.04, 1.32),
  ]), PAINT, 'hull', bev=.012)
  for k in range(6):
    xb = RCX - .82 + k * .32
    add('bolt', cyl((xb, sy * .98, 1.29), (xb, sy * 1.04, 1.32), .014, 6), STEELD, 'hull', bev=0)

add('rearHull', hull([
    (-3.28, -.88, .55), (-3.28, .88, .55), (.15, -.86, .55), (.15, .86, .55),
    (-3.36, -.88, 1.15), (-3.36, .88, 1.15), (.18, -.88, 1.18), (.18, .88, 1.18),
    (-3.10, -.80, 1.40), (-3.10, .80, 1.40), (.05, -.82, 1.40), (.05, .82, 1.40),
]), PAINT, 'hull', bev=.02)
for x in (-2.42, -.38, -.08):
  grooveZ((x, -.76), (x, .76), 1.40, 'hull')
for k in range(5):
  x_ = -2.30 + k * .50
  for sy in (1, -1):
    add('bolt', cyl((x_, sy * .74, 1.39), (x_, sy * .74, 1.425), .015, 6), STEELD, 'hull', bev=0)

add('rearGrille', hull([(x, y, z) for x in (-3.05, -2.52) for y in (-.52, .52) for z in (1.38, 1.44)]), STEELD, 'hull', bev=.006)
for k in range(7):
  add('louvre', xf(box((0, 0, 0), (.035, .92, .014)),
                   Matrix.Translation((-2.98 + k * .07, 0, 1.445)) @ Matrix.Rotation(.55, 4, 'Y')), SOOT, 'hull', bev=0)
add('rearBumper', hull([(x, y, z) for x in (-3.42, -3.26) for y in (-.94, .94) for z in (.56, .76)]), DARKP, 'hull', bev=.01)
for sy in (1, -1):
  add('tailLight', hull([(x, sy * y, z) for x in (-3.43, -3.39) for y in (.48, .66) for z in (.86, .94)]), RED, 'hull', bev=.002)
  add('rearShackle', cyl((-3.41, sy * .34, .66), (-3.50, sy * .34, .66), .048, 10), STEELD, 'hull', bev=.004)
  for k in range(3):
    add('hazBump', xf(box((0, 0, 0), (.012, .052, .14)),
                      Matrix.Translation((-3.425, sy * (.46 + k * .095), .66)) @ Matrix.Rotation(.45 * sy, 4, 'X')), HAZ, 'hull', bev=0)

# ==============================================================================
# 1b. GEARED ROTARY DRUM DEPLOYMENT SPADES ('spades' group: deployed or stowed)
# ==============================================================================
SPADES = os.environ.get('SPADES', 'deployed')
SP_ANG = math.radians(0 if SPADES == 'deployed' else 125)
SP_PIV = Vector((-3.42, 0, .74))
for sy in (1, -1):
  yc = sy * .78
  add('spadeGearBox', hull([(x, yc + dy, z) for x in (-3.46, -3.24) for dy in (-.18, .18) for z in (.56, .94)]), DARKP, 'hull', bev=.01)
  for dy_ in (-.16, .16):
    add('spadeEar', hull([(x, yc + dy_ + d, z) for x in (-3.52, -3.30) for d in (-.035, .035) for z in (.60, .88)]), STEELD, 'hull', bev=.006)
  add('ramAnchor', hull([(x, yc + dy, z) for x in (-3.46, -3.22) for dy in (-.09, .09) for z in (.96, 1.14)]), DARKP, 'hull', bev=.006)
  add('ramPinTop', cyl((-3.40, yc - .11, 1.06), (-3.40, yc + .11, 1.06), .038, 12), STEELD, 'hull', bev=.003)
  for k in range(11):
    a_ = math.radians(-110 + k * 20)
    gx_ = SP_PIV.x + .165 * math.cos(a_)
    gz_ = SP_PIV.z + .165 * math.sin(a_)
    add('gearSectorTooth', xf(box((0, 0, 0), (.042, .055, .032)),
                              Matrix.Translation((gx_, yc + sy * .19, gz_)) @ Matrix.Rotation(-a_, 4, 'Y')), BRASS, 'hull', bev=.002)
  add('gearSectorHub', cyl((SP_PIV.x, yc + sy * .15, SP_PIV.z), (SP_PIV.x, yc + sy * .23, SP_PIV.z), .13, 18), STEELD, 'hull', bev=.005)
  add('gearPinion', cyl((SP_PIV.x + .14, yc + sy * .14, SP_PIV.z + .15), (SP_PIV.x + .14, yc + sy * .23, SP_PIV.z + .15), .068, 14), DARKP, 'hull', bev=.004)
  add('gearDriveShaft', cyl((SP_PIV.x + .14, yc - .02, SP_PIV.z + .15), (SP_PIV.x + .14, yc + sy * .25, SP_PIV.z + .15), .032, 10), BRASS, 'hull', bev=.002)

  MS = Matrix.Translation((SP_PIV.x, yc, SP_PIV.z)) @ Matrix.Rotation(SP_ANG, 4, 'Y')
  def SP(x, y, z):
    return tuple(MS @ Vector((x, sy * y, z)))
  add('spadeDrum', cyl((SP_PIV.x, yc - .14, SP_PIV.z), (SP_PIV.x, yc + .14, SP_PIV.z), .12, 20), STEELD, 'spades', bev=.006)
  for k in range(12):
    a_ = k * 2 * math.pi / 12
    Mt_ = Matrix.Translation((SP_PIV.x, yc, SP_PIV.z)) @ Matrix.Rotation(SP_ANG + a_, 4, 'Y') @ Matrix.Translation((.125, 0, 0))
    add('drumTooth', xf(box((0, 0, 0), (.035, .18, .028)), Mt_), BRASS, 'spades', bev=.002)
  add('spadeArm', hull([SP(0, -.085, -.07), SP(0, .085, -.07), SP(0, -.085, .07), SP(0, .085, .07),
                        SP(-.64, -.075, -.64), SP(-.64, .075, -.64), SP(-.70, -.075, -.50), SP(-.70, .075, -.50)]), DARKP, 'spades', bev=.008)
  add('spadeRib', hull([SP(-.06, -.04, .05), SP(-.06, .04, .05), SP(-.58, -.04, -.46), SP(-.58, .04, -.46),
                        SP(-.12, -.04, .11), SP(-.12, .04, .11), SP(-.52, -.04, -.38), SP(-.52, .04, -.38)]), PAINTT, 'spades', bev=.005)
  for k in range(3):
    u = -.22 - k * .12
    add('spadeHaz', hull([SP(u - .045, y, u + .02 + dz) for y in (-.090, .090) for dz in (-.038, .038)]), HAZ, 'spades', bev=.002)
  p_top = Vector((-3.40, yc, 1.06))
  p_bot = Vector(SP(-.44, 0, -.36))
  p_mid = p_top.lerp(p_bot, .56)
  add('spadeCylBody', cyl(tuple(p_top), tuple(p_mid), .054, 14), DARKP, 'spades', bev=.004)
  add('spadeCylCollar', cyl(tuple(p_mid - (p_bot - p_top).normalized() * .03), tuple(p_mid + (p_bot - p_top).normalized() * .03), .064, 14), BRASS, 'spades', bev=.003)
  add('spadeCylRod', cyl(tuple(p_mid), tuple(p_bot), .030, 12), STEELD, 'spades', bev=.002)
  add('spadeClevis', hull([SP(x, y, z) for x in (-.50, -.38) for y in (-.095, .095) for z in (-.42, -.30)]), STEELD, 'spades', bev=.004)
  add('spadePad', hull([SP(x, y, z) for x in (-.86, -.50) for y in (-.20, .20) for z in (-.72, -.61)] +
                       [SP(x, y, -.53) for x in (-.75, -.58) for y in (-.13, .13)]), STEELD, 'spades', bev=.008)
  for dy_ in (-.14, .14):
    add('spadeClaw', hull([SP(-.86, dy_ - .04, -.74), SP(-.86, dy_ + .04, -.74), SP(-.74, dy_ - .04, -.72), SP(-.74, dy_ + .04, -.72),
                           SP(-.82, dy_ - .03, -.66), SP(-.82, dy_ + .03, -.66)]), DARKP, 'spades', bev=.003)

# ==============================================================================
# 2. ARTICULATED WAIST JOINT
# ==============================================================================
add('waistYokeF', hull([(x, y, z) for x in (.42, .82) for y in (-.52, .52) for z in (.74, 1.12)]), DARKP, 'hull', bev=.012)
add('waistYokeR', hull([(x, y, z) for x in (.06, .48) for y in (-.46, .46) for z in (.78, 1.08)]), DARKP, 'hull', bev=.012)
add('waistPin', cyl((.44, 0, .68), (.44, 0, 1.22), .22, 20), STEELD, 'hull', bev=.008)
add('waistCap', cyl((.44, 0, 1.20), (.44, 0, 1.27), .25, 20), DARKP, 'hull', bev=.006)
for sy in (1, -1):
  add('steerRam', cyl((.72, sy * .62, .92), (.12, sy * .58, .92), .052, 12), STEELD, 'hull', bev=.003)
  add('steerRod', cyl((.42, sy * .60, .92), (.08, sy * .58, .92), .030, 10), STEELD, 'hull', bev=0)

# ==============================================================================
# 3. FRONT TRACTOR CHASSIS + 3-SEGMENT HIGH-CLEARANCE ARCHED FENDERS + OFF-ROAD WHEELS
# ==============================================================================
add('frontHull', hull([
    (.68, -.92, .62), (.68, .92, .62), (2.70, -.92, .58), (2.70, .92, .58),
    (3.38, -.86, .78), (3.38, .86, .78), (3.44, -.82, 1.02), (3.44, .82, 1.02),
    (2.90, -1.06, 1.38), (2.90, 1.06, 1.38), (.74, -1.08, 1.38), (.74, 1.08, 1.38),
    (3.26, -.86, 1.14), (3.26, .86, 1.14),
]), PAINT, 'hull', bev=.022)
grooveZ((2.76, -.84), (2.76, .84), 1.38, 'hull')
grooveZ((1.88, -.92), (1.88, .12), 1.38, 'hull')

# 3-segment arched front fenders: keep EXACT outer dimensions, trim inner arch cutouts for larger tyres (no frontFlap)
for sy in (1, -1):
  # Top horizontal flared arch deck (z = 1.40 .. 1.52)
  add('frontFenderTop', hull([
      (1.36, sy * .96, 1.40), (1.36, sy * 1.64, 1.40),
      (2.88, sy * .96, 1.40), (2.88, sy * 1.64, 1.40),
      (1.48, sy * .96, 1.52), (1.48, sy * 1.58, 1.50),
      (2.76, sy * .96, 1.52), (2.76, sy * 1.58, 1.50),
  ]), PAINT, 'hull', bev=.012)
  # Front raked fender drop (x >= 2.86, clear ahead of bigger tyre)
  add('frontFenderFront', hull([
      (2.86, sy * .96, 1.40), (2.86, sy * 1.64, 1.40),
      (2.76, sy * .96, 1.51), (2.76, sy * 1.58, 1.49),
      (3.12, sy * .94, 1.10), (3.12, sy * 1.50, 1.10),
      (3.08, sy * .94, 1.20), (3.08, sy * 1.46, 1.20),
  ]), PAINT, 'hull', bev=.012)
  # Rear raked fender drop (x <= 1.38, clear behind bigger tyre)
  add('frontFenderRear', hull([
      (1.38, sy * .96, 1.40), (1.38, sy * 1.64, 1.40),
      (1.48, sy * .96, 1.51), (1.48, sy * 1.58, 1.49),
      (1.18, sy * .94, 1.08), (1.18, sy * 1.54, 1.08),
      (1.22, sy * .94, 1.20), (1.22, sy * 1.50, 1.20),
  ]), PAINT, 'hull', bev=.012)
  # Contoured dark outer flare lip following the exact top + front + rear arch lines
  add('fenderLipTop', hull([
      (1.38, sy * 1.58, 1.49), (1.38, sy * 1.70, 1.47),
      (2.86, sy * 1.58, 1.49), (2.86, sy * 1.70, 1.47),
      (1.40, sy * 1.58, 1.40), (1.40, sy * 1.69, 1.40),
      (2.84, sy * 1.58, 1.40), (2.84, sy * 1.69, 1.40),
  ]), DARKP, 'hull', bev=.006)
  add('fenderLipFront', hull([
      (2.84, sy * 1.58, 1.49), (2.84, sy * 1.70, 1.47),
      (2.86, sy * 1.58, 1.40), (2.86, sy * 1.69, 1.40),
      (3.13, sy * 1.44, 1.18), (3.13, sy * 1.55, 1.16),
      (3.08, sy * 1.44, 1.08), (3.08, sy * 1.54, 1.08),
  ]), DARKP, 'hull', bev=.006)
  add('fenderLipRear', hull([
      (1.40, sy * 1.58, 1.49), (1.40, sy * 1.70, 1.47),
      (1.38, sy * 1.58, 1.40), (1.38, sy * 1.69, 1.40),
      (1.17, sy * 1.48, 1.18), (1.17, sy * 1.59, 1.16),
      (1.22, sy * 1.48, 1.06), (1.22, sy * 1.58, 1.06),
  ]), DARKP, 'hull', bev=.006)
  for k in range(6):
    xb = 1.56 + k * .22
    add('bolt', cyl((xb, sy * 1.62, 1.44), (xb, sy * 1.70, 1.44), .013, 6), STEELD, 'hull', bev=0)
  add('sideMarker', hull([(x, sy * y, z) for x in (2.92, 3.03) for y in (1.50, 1.59) for z in (1.20, 1.26)]), AMBER, 'hull', bev=.002)
  add('sideStep', hull([(x, sy * y, z) for x in (.76, 1.18) for y in (.86, 1.34) for z in (.64, .73)]), DARKP, 'hull', bev=.006)
  add('sideVent', hull([(x, sy * y, z) for x in (.78, 1.28) for y in (1.04, 1.15) for z in (.84, 1.24)]), DARKP, 'hull', bev=.006)
  add('armyBandF', hull([(x, sy * y, z) for x in (1.60, 2.64) for y in (1.64, 1.69) for z in (1.40, 1.45)]), TEAMB, 'hull', bev=.002)

add('frontBumper', hull([(x, y, z) for x in (3.32, 3.55) for y in (-.96, .96) for z in (.66, .88)]), DARKP, 'hull', bev=.012)
add('skidPlate', hull([(3.34, -.64, .68), (3.34, .64, .68), (2.78, -.68, .48), (2.78, .68, .48),
                       (3.40, -.64, .74), (3.40, .64, .74), (2.78, -.68, .56), (2.78, .68, .56)]), DARKP, 'hull', bev=.008)
add('winchBox', hull([(x, y, z) for x in (3.34, 3.54) for y in (-.28, .28) for z in (.82, .98)]), STEELD, 'hull', bev=.006)
add('bullTop', cyl((3.56, -.88, 1.16), (3.56, .88, 1.16), .030, 12), DARKP, 'hull', bev=.004)
add('bullMid', cyl((3.58, -.88, .96), (3.58, .88, .96), .026, 12), DARKP, 'hull', bev=.004)
for sy in (1, -1):
  add('bullPost', cyl((3.56, sy * .86, .84), (3.56, sy * .86, 1.16), .030, 12), DARKP, 'hull', bev=.004)
  add('bullBrace', cyl((3.56, sy * .86, 1.16), (3.36, sy * .86, 1.18), .026, 10), DARKP, 'hull', bev=.003)
  add('bullInPost', cyl((3.57, sy * .42, .86), (3.56, sy * .42, 1.16), .024, 10), DARKP, 'hull', bev=.003)
add('noseGrille', hull([(3.00, -.54, 1.24), (3.00, .54, 1.24), (3.30, -.54, 1.08), (3.30, .54, 1.08),
                        (3.00, -.54, 1.31), (3.00, .54, 1.31), (3.30, -.54, 1.15), (3.30, .54, 1.15)]), DARKP, 'hull', bev=.005)
for k in range(5):
  x_ = 3.04 + k * .055
  z_ = 1.29 - k * .028
  add('grilleBar', hull([(x_ + dx, y, z_ + dz) for dx in (-.014, .014) for y in (-.48, .48) for dz in (-.01, .02)]), SOOT, 'hull', bev=0)
for sy in (1, -1):
  add('shackle', cyl((3.54, sy * .58, .75), (3.64, sy * .58, .75), .055, 12), STEELD, 'hull', bev=.004)
  add('headLightBox', hull([(x, sy * y, z) for x in (3.24, 3.42) for y in (.56, .82) for z in (1.02, 1.18)]), DARKP, 'hull', bev=.006)
  add('headLight', hull([(x, sy * y, z) for x in (3.40, 3.44) for y in (.60, .78) for z in (1.05, 1.15)]), LAMPG, 'hull', bev=.002)
  add('amberBar', hull([(x, sy * y, z) for x in (3.50, 3.57) for y in (.62, .88) for z in (.74, .81)]), AMBER, 'hull', bev=.002)

FXW, FYW, FWR, FWW = 2.12, 1.37, .675, .54
add('frontAxle', cyl((FXW, -FYW + .15, FWR), (FXW, FYW - .15, FWR), .13, 16), STEELD, 'hull', bev=.006)
add('frontDiff', cyl((FXW - .05, -.22, FWR), (FXW - .05, .22, FWR), .24, 16), DARKP, 'hull', bev=.01)
for sy, ny in ((1, 'L'), (-1, 'R')):
  wg = 'whF' + ny
  add('tyre', cyl((FXW, sy * (FYW - FWW * .36), FWR), (FXW, sy * (FYW + FWW * .36), FWR), FWR - .040, 32), RUBW, wg, bev=.035, segs=3)
  add('tyreWall', cyl((FXW, sy * (FYW - FWW * .46), FWR), (FXW, sy * (FYW + FWW * .46), FWR), FWR - .098, 32), RUBW, wg, bev=.028, segs=3)
  nlugs = 18
  for k in range(nlugs):
    a = k * 2 * math.pi / nlugs
    for row in (-1, 1):
      a2 = a + (0.09 if row > 0 else -0.09)
      r_ = FWR - .064
      cx2 = FXW + r_ * math.cos(a2)
      cz2 = FWR + r_ * math.sin(a2)
      Mt = Matrix.Translation((cx2, sy * (FYW + row * FWW * .21), cz2)) @ Matrix.Rotation(-a2, 4, 'Y') @ Matrix.Rotation(.28 * row, 4, 'Z')
      add('tyreLug', xf(box((0, 0, 0), (.076, FWW * .38, .070)), Mt), RUBW, wg, bev=.006)
      rs_ = FWR - .088
      cxs = FXW + rs_ * math.cos(a2)
      czs = FWR + rs_ * math.sin(a2)
      Ms = Matrix.Translation((cxs, sy * (FYW + row * FWW * .43), czs)) @ Matrix.Rotation(-a2, 4, 'Y')
      add('sideLug', xf(box((0, 0, 0), (.054, FWW * .10, .068)), Ms), RUBW, wg, bev=.004)
  add('wheel', cyl((FXW, sy * (FYW - FWW * .40), FWR), (FXW, sy * (FYW + FWW * .36), FWR), FWR * .57, 24), WHEELP, wg, bev=.01)
  for k in range(6):
    a = k * math.pi / 3
    add('rimSpoke', xf(box((0, 0, 0), (.05, .04, FWR * .42)),
                       Matrix.Translation((FXW + FWR * .34 * math.cos(a), sy * (FYW + FWW * .39), FWR + FWR * .34 * math.sin(a))) @ Matrix.Rotation(-a + math.pi / 2, 4, 'Y')), DARKP, wg, bev=.004)
  for k in range(24):
    a0 = k * 2 * math.pi / 24
    rB = FWR * .52
    add('rimLip', xf(box((0, 0, 0), (.092, .07, .058)),
                     Matrix.Translation((FXW + rB * math.cos(a0), sy * (FYW + FWW * .44), FWR + rB * math.sin(a0))) @ Matrix.Rotation(-a0, 4, 'Y')), DARKP, wg, bev=.004)
  for k in range(12):
    a = k * math.pi / 6
    rB = FWR * .51
    add('beadBolt', cyl((FXW + rB * math.cos(a), sy * (FYW + FWW * .46), FWR + rB * math.sin(a)),
                        (FXW + rB * math.cos(a), sy * (FYW + FWW * .50), FWR + rB * math.sin(a)), .014, 6), STEELD, wg, bev=0)
  add('endHub', cyl((FXW, sy * (FYW + FWW * .34), FWR), (FXW, sy * (FYW + FWW * .51), FWR), FWR * .25, 18), STEELD, wg, bev=.008)
  for k in range(8):
    a = k * math.pi / 4
    add('hubBolt', cyl((FXW + FWR * .31 * math.cos(a), sy * (FYW + FWW * .40), FWR + FWR * .31 * math.sin(a)),
                       (FXW + FWR * .31 * math.cos(a), sy * (FYW + FWW * .46), FWR + FWR * .31 * math.sin(a)), .017, 6), STEELD, wg, bev=0)
  add('suspArm', hull([(x, sy * y, z) for x in (FXW - .55, FXW + .05) for y in (.85, 1.06) for z in (FWR - .08, FWR + .08)]), DARKP, 'hull', bev=.006)
  coilover((FXW, sy * 1.02, 1.24), (FXW, sy * 1.06, FWR + .12), 'hull', .055, 7, SHOCKR)

# ==============================================================================
# 4. OFFSET ARMOURED CAB + RIGHT DECK EQUIPMENT + TRAVEL LOCK
# ==============================================================================
add('cabBody', hull([
    (.88, .26, 1.32), (.88, 1.08, 1.32), (2.78, .26, 1.30), (2.78, 1.04, 1.30),
    (1.06, .30, 2.06), (1.06, .98, 2.06), (2.06, .30, 2.08), (2.06, .98, 2.08),
    (2.74, .32, 1.48), (2.74, 1.00, 1.48),
]), PAINT, 'hull', bev=.016)
add('cabFrame', hull([
    (2.04, .32, 2.07), (2.04, .96, 2.07), (2.74, .33, 1.50), (2.74, .97, 1.50),
    (1.98, .32, 1.98), (1.98, .96, 1.98), (2.66, .33, 1.42), (2.66, .97, 1.42),
]), DARKP, 'hull', bev=.008)
add('cabGlass', hull([
    (2.10, .36, 2.04), (2.10, .92, 2.04), (2.74, .37, 1.52), (2.74, .93, 1.52),
    (2.05, .36, 1.98), (2.05, .92, 1.98), (2.68, .37, 1.46), (2.68, .93, 1.46),
]), VIS, 'hull', bev=.003)
add('cabMullion', hull([(2.07, .62, 2.07), (2.07, .66, 2.07), (2.76, .62, 1.53), (2.76, .66, 1.53),
                        (2.02, .62, 1.98), (2.02, .66, 1.98), (2.68, .62, 1.45), (2.68, .66, 1.45)]), DARKP, 'hull', bev=.003)
add('cabBrow', hull([(1.96, .28, 2.06), (1.96, 1.00, 2.06), (2.22, .30, 2.11), (2.22, .98, 2.11),
                     (2.26, .30, 2.00), (2.26, .98, 2.00)]), DARKP, 'hull', bev=.008)
for wy in (.48, .78):
  add('wiper', cyl((2.64, wy, 1.50), (2.26, wy + .08, 1.84), .010, 6), SOOT, 'hull', bev=0)
add('sideWinFrame', hull([(1.28, 1.06, 1.63), (1.98, 1.04, 1.63), (1.88, 1.01, 1.90), (1.33, 1.02, 1.90),
                          (1.28, .96, 1.63), (1.98, .96, 1.63), (1.88, .96, 1.90), (1.33, .96, 1.90)]), DARKP, 'hull', bev=.004)
add('sideWin', hull([(1.33, 1.075, 1.66), (1.93, 1.055, 1.66), (1.84, 1.025, 1.86), (1.37, 1.035, 1.86),
                     (1.33, .99, 1.66), (1.93, .99, 1.66), (1.84, .99, 1.86), (1.37, .99, 1.86)]), VIS, 'hull', bev=.002)
add('doorHandle', hull([(x, y, z) for x in (1.28, 1.42) for y in (1.03, 1.09) for z in (1.48, 1.54)]), STEELD, 'hull', bev=.002)
add('cabGrab', cyl((1.12, 1.09, 1.44), (1.14, 1.06, 1.88), .014, 8), STEELD, 'hull', bev=0)
for gz in (1.46, 1.86):
  add('cabGrabPost', cyl((1.13, 1.00, gz), (1.13, 1.09, gz), .012, 6), STEELD, 'hull', bev=0)
add('mirrorArm', cyl((2.06, 1.00, 1.76), (2.12, 1.24, 1.78), .016, 8), STEELD, 'hull', bev=0)
add('mirrorHead', hull([(x, y, z) for x in (2.08, 2.15) for y in (1.21, 1.29) for z in (1.66, 1.88)]), DARKP, 'hull', bev=.004)
add('cabHatch', cyl((1.42, .64, 2.05), (1.42, .64, 2.13), .22, 14), DARKP, 'hull', bev=.006)
add('cabSensor', hull([(x, y, z) for x in (1.76, 1.94) for y in (.36, .54) for z in (2.05, 2.22)]), DARKP, 'hull', bev=.006)
add('cabLens', cyl((1.92, .45, 2.14), (1.96, .45, 2.14), .045, 12), GLOWL, 'hull', bev=0)
for ay in (.36, .92):
  add('antBase', cyl((1.10, ay, 2.04), (1.10, ay, 2.14), .028, 10), DARKP, 'hull', bev=.002)
  add('antenna', cyl((1.10, ay, 2.12), (1.04, ay, 2.95), .009, 6), STEELD, 'hull', bev=0)

# Rear cab driver entry/exit hatch flush with the sloped cab rear bulkhead
def cab_rear(z, y, off=0.0):
  xr = .88 + .18 * (z - 1.32) / .74
  return (xr - off * .9717, y, z + off * .2364)

add('cabRearFrame', hull([cab_rear(z, y, off) for z in (1.40, 1.98) for y in (.36, .92) for off in (-.04, .032)]), DARKP, 'hull', bev=.006)
add('cabRearHatch', hull([cab_rear(z, y, off) for z in (1.43, 1.95) for y in (.39, .89) for off in (.015, .052)]), PAINTT, 'hull', bev=.008)
add('cabRearHatchPlate', hull([cab_rear(z, y, off) for z in (1.47, 1.72) for y in (.44, .84) for off in (.040, .058)]), DARKP, 'hull', bev=.004)
for bz in (1.50, 1.69):
  for by in (.47, .81):
    add('bolt', cyl(cab_rear(bz, by, .045), cab_rear(bz, by, .066), .010, 6), STEELD, 'hull', bev=0)
add('cabRearSlitFrame', hull([cab_rear(z, y, off) for z in (1.79, 1.88) for y in (.51, .77) for off in (.040, .064)]), DARKP, 'hull', bev=.003)
add('cabRearSlitGlass', hull([cab_rear(z, y, off) for z in (1.81, 1.86) for y in (.53, .75) for off in (.048, .068)]), VIS, 'hull', bev=.002)
for hz in (1.54, 1.84):
  add('cabRearHingeStrap', hull([cab_rear(z, y, off) for z in (hz - .026, hz + .026) for y in (.36, .47) for off in (.030, .062)]), STEELD, 'hull', bev=.002)
  add('cabRearHingePin', cyl(cab_rear(hz - .038, .37, .052), cab_rear(hz + .038, .37, .052), .018, 10), STEELD, 'hull', bev=.002)
add('cabRearLatchBase', hull([cab_rear(z, y, off) for z in (1.64, 1.76) for y in (.80, .87) for off in (.038, .066)]), DARKP, 'hull', bev=.003)
add('cabRearHandle', cyl(cab_rear(1.66, .835, .086), cab_rear(1.74, .835, .086), .012, 8), STEELD, 'hull', bev=.002)
for pz in (1.665, 1.735):
  add('cabRearHandlePost', cyl(cab_rear(pz, .835, .054), cab_rear(pz, .835, .086), .010, 6), STEELD, 'hull', bev=0)
add('cabRearGrab', cyl(cab_rear(1.48, .95, .055), cab_rear(1.86, .95, .055), .013, 8), STEELD, 'hull', bev=0)
for gz in (1.50, 1.84):
  add('cabRearGrabPost', cyl(cab_rear(gz, .95, -.025), cab_rear(gz, .95, .055), .011, 6), STEELD, 'hull', bev=0)
add('cabRearStep', hull([(x, y, z) for x in (.61, .76) for y in (.44, .84) for z in (1.06, 1.13)]), DARKP, 'hull', bev=.004)

add('deckBoxR', hull([(x, y, z) for x in (1.05, 1.85) for y in (-.96, -.48) for z in (1.35, 1.58)]), DARKP, 'hull', bev=.01)
for k in range(4):
  add('bolt', cyl((1.12 + k * .22, -.92, 1.57), (1.12 + k * .22, -.92, 1.60), .012, 6), STEELD, 'hull', bev=0)
add('deckRack', hull([(x, y, z) for x in (1.96, 2.58) for y in (-.92, -.46) for z in (1.35, 1.48)]), STEELD, 'hull', bev=.006)
for k in range(2):
  add('jerryCan', hull([(x, y, z) for x in (2.04 + k * .26, 2.24 + k * .26) for y in (-.86, -.54) for z in (1.46, 1.72)]), PAINTT, 'hull', bev=.008)
  add('jerryCap', cyl((2.14 + k * .26, -.70, 1.71), (2.14 + k * .26, -.70, 1.76), .026, 8), STEELD, 'hull', bev=0)
add('exhaustStack', cyl((.98, .12, 1.32), (.98, .12, 2.16), .068, 14), SOOT, 'hull', bev=.003)
add('exhaustShield', cyl((.98, .12, 1.42), (.98, .12, 2.00), .088, 12), DARKP, 'hull', bev=.003)
for k in range(12):
  a0, a1 = k * 2 * math.pi / 12, (k + 1) * 2 * math.pi / 12
  r_ = .16
  add('towCable', cyl((2.86 + r_ * math.cos(a0), -.12 + r_ * math.sin(a0), 1.38),
                      (2.86 + r_ * math.cos(a1), -.12 + r_ * math.sin(a1), 1.38), .018, 8), STEELD, 'hull', bev=0)
add('shovelHaft', cyl((1.05, -1.03, 1.24), (1.78, -1.03, 1.24), .016, 8), WOOD, 'hull', bev=0)
add('shovelBlade', hull([(x, y, z) for x in (1.76, 1.94) for y in (-1.05, -1.02) for z in (1.19, 1.29)]), STEELD, 'hull', bev=.003)
for cx_ in (1.16, 1.62):
  add('toolClamp', hull([(x, y, z) for x in (cx_ - .02, cx_ + .02) for y in (-1.06, -1.00) for z in (1.22, 1.26)]), STEELD, 'hull', bev=0)

TLX, TLY = 1.45, -.10
add('travelBase', hull([(x, y, z) for x in (TLX - .18, TLX + .18) for y in (TLY - .24, TLY + .24) for z in (1.35, 1.48)]), DARKP, 'hull', bev=.006)
for sy_ in (1, -1):
  add('travelArm', hull([(TLX - .10, TLY + sy_ * .16, 1.46), (TLX + .10, TLY + sy_ * .16, 1.46),
                         (TLX - .10, TLY + sy_ * .24, 1.76), (TLX + .10, TLY + sy_ * .24, 1.76),
                         (TLX - .10, TLY + sy_ * .10, 1.46), (TLX + .10, TLY + sy_ * .10, 1.46),
                         (TLX - .10, TLY + sy_ * .16, 1.76), (TLX + .10, TLY + sy_ * .16, 1.76)]), DARKP, 'hull', bev=.005)
add('travelSaddle', hull([(x, y, z) for x in (TLX - .11, TLX + .11) for y in (TLY - .18, TLY + .18) for z in (1.58, 1.68)]), STEELD, 'hull', bev=.005)

# ==============================================================================
# 5. HOWITZER TURNTABLE + SLIDING BUSTLE DOORS + SPLIT CRADLE & RECOILING BARREL
# ==============================================================================
TX, TY, TZ = -1.42, -.06, 1.40
ELEV = math.radians(float(os.environ.get('ELEV', '24')))
DOORS = float(os.environ.get('DOORS', '0'))

add('turntableBase', cyl((TX, TY, TZ - .04), (TX, TY, TZ + .10), .92, 32), DARKP, 'hull', bev=.008)
for k in range(28):
  a = k * 2 * math.pi / 28
  add('gearTooth', xf(box((0, 0, 0), (.06, .06, .08)),
                      Matrix.Translation((TX + .92 * math.cos(a), TY + .92 * math.sin(a), TZ + .04)) @ Matrix.Rotation(-a, 4, 'Z')), STEELD, 'hull', bev=.002)
add('turretRing', cyl((TX, TY, TZ + .10), (TX, TY, TZ + .22), .82, 28), PAINTT, 'turret', bev=.008)

add('turretDeck', hull([(TX + dx, TY + dy, TZ + z) for dx in (-.92, .72) for dy in (-.76, .76) for z in (.20, .42)]), PAINTT, 'turret', bev=.012)
for sy in (1, -1):
  add('cheekWall', hull([
      (TX - .58, TY + sy * .44, TZ + .40), (TX + .62, TY + sy * .44, TZ + .40),
      (TX - .58, TY + sy * .68, TZ + .40), (TX + .62, TY + sy * .68, TZ + .40),
      (TX - .42, TY + sy * .44, TZ + 1.42), (TX + .38, TY + sy * .44, TZ + 1.42),
      (TX - .42, TY + sy * .62, TZ + 1.38), (TX + .38, TY + sy * .62, TZ + 1.38),
  ]), PAINTT, 'turret', bev=.012)
  add('cheekArmour', hull([(TX + dx, TY + sy * y, TZ + z) for dx in (-.38, .36) for y in (.61, .70) for z in (.55, 1.18)]), PAINT, 'turret', bev=.008)
  add('armyBandT', hull([(TX + dx, TY + sy * y, TZ + z) for dx in (-.34, .32) for y in (.69, .725) for z in (.78, .86)]), TEAMB, 'turret', bev=.002)
  add('trunnionCap', cyl((TX + .02, TY + sy * .66, TZ + 1.06), (TX + .02, TY + sy * .78, TZ + 1.06), .16, 16), STEELD, 'turret', bev=.006)
  for k in range(4):
    add('bolt', cyl((TX - .30 + k * .20, TY + sy * .68, TZ + .60), (TX - .30 + k * .20, TY + sy * .72, TZ + .60), .014, 6), STEELD, 'turret', bev=0)
  add('elevCyl', cyl((TX + .44, TY + sy * .34, TZ + .42), (TX + .28, TY + sy * .34, TZ + .92), .055, 12), DARKP, 'turret', bev=.003)

add('archTop', hull([
    (TX - .42, TY - .58, TZ + 1.38), (TX - .42, TY + .58, TZ + 1.38),
    (TX - .12, TY - .58, TZ + 1.44), (TX - .12, TY + .58, TZ + 1.44),
    (TX - .38, TY - .52, TZ + 1.56), (TX - .38, TY + .52, TZ + 1.56),
    (TX - .14, TY - .52, TZ + 1.56), (TX - .14, TY + .52, TZ + 1.56),
]), PAINTT, 'turret', bev=.01)
s_l = text(None, 'H-175', Vector((TX - .24, TY + .702, TZ + .68)), (0, 1, 0), .12, STEN); s_l['grp'] = 'turret'
s_r = text(None, 'H-175', Vector((TX - .24, TY - .702, TZ + .68)), (0, -1, 0), .12, STEN); s_r['grp'] = 'turret'

# Recessed Bustle + Outer Cheeks + Dark Ejection Bay + Chute Ramp + Horizontal Door Rails + Sliding Doors ('doorL'/'doorR')
add('bustleBox', hull([
    (TX - 1.46, TY - .66, TZ + .28), (TX - .54, TY - .66, TZ + .28),
    (TX - 1.46, TY + .66, TZ + .28), (TX - .54, TY + .66, TZ + .28),
    (TX - 1.44, TY - .62, TZ + 1.02), (TX - .56, TY - .62, TZ + 1.08),
    (TX - 1.44, TY + .62, TZ + 1.02), (TX - .56, TY + .62, TZ + 1.08),
]), DARKP, 'turret', bev=.014)
add('bustleTopRear', hull([(TX + dx, TY + dy, TZ + z) for dx in (-1.56, -1.42) for dy in (-.62, .62) for z in (.94, 1.04)]), DARKP, 'turret', bev=.008)
add('bustleBotRear', hull([(TX + dx, TY + dy, TZ + z) for dx in (-1.56, -1.42) for dy in (-.66, .66) for z in (.28, .38)]), DARKP, 'turret', bev=.008)
for sy in (1, -1):
  add('bustleCheek', hull([(TX + dx, TY + sy * y, TZ + z) for dx in (-1.56, -1.42) for y in (.48, .66) for z in (.34, .98)]), DARKP, 'turret', bev=.008)
add('ejectBay', hull([(TX + dx, TY + dy, TZ + z) for dx in (-1.48, -1.43) for dy in (-.48, .48) for z in (.38, .94)]), BOREBLK, 'turret', bev=0)
add('ejectChute', hull([
    (TX - 1.46, TY - .40, TZ + .46), (TX - 1.46, TY + .40, TZ + .46),
    (TX - 1.60, TY - .38, TZ + .36), (TX - 1.60, TY + .38, TZ + .36),
    (TX - 1.46, TY - .40, TZ + .41), (TX - 1.46, TY + .40, TZ + .41),
    (TX - 1.60, TY - .38, TZ + .33), (TX - 1.60, TY + .38, TZ + .33),
]), STEELD, 'turret', bev=.004)
# Guide rails supporting the sliding doors even when slid open +/-0.40m
add('doorRailT', hull([(TX + dx, TY + dy, TZ + z) for dx in (-1.61, -1.51) for dy in (-.88, .88) for z in (.94, .99)]), STEELD, 'turret', bev=.004)
add('doorRailB', hull([(TX + dx, TY + dy, TZ + z) for dx in (-1.61, -1.51) for dy in (-.88, .88) for z in (.34, .39)]), STEELD, 'turret', bev=.004)

for sy, dgrp in ((1, 'doorL'), (-1, 'doorR')):
  y0_d = TY + sy * (.01 + DOORS * .40)
  y1_d = TY + sy * (.48 + DOORS * .40)
  add('ammoDoor', hull([(TX + dx, y, TZ + z) for x, dx in ((0, -1.60), (1, -1.52)) for y in (y0_d, y1_d) for z in (.39, .94)]), PAINTT, dgrp, bev=.008)
  add('doorLatch', hull([(TX + dx, TY + sy * (.06 + DOORS * .40 + dy), TZ + z) for dx in (-1.62, -1.57) for dy in (0, .09) for z in (.60, .74)]), STEELD, dgrp, bev=.003)
  for ry in (.10, .38):
    for rz in (.38, .95):
      add('doorRoller', hull([(TX + dx, TY + sy * (ry + DOORS * .40 + dy), TZ + rz + dz) for dx in (-1.62, -1.50) for dy in (-.04, .04) for dz in (-.035, .035)]), DARKP, dgrp, bev=.003)

for sy in (1, -1):
  add('blowoutPanel', hull([(TX + dx, TY + sy * y, TZ + z) for dx in (-1.44, -.68) for y in (.06, .54) for z in (1.03, 1.12)]), PAINTT, 'turret', bev=.008)
  add('panelHinge', cyl((TX - 1.38, TY + sy * .52, TZ + 1.11), (TX - .74, TY + sy * .52, TZ + 1.13), .016, 8), STEELD, 'turret', bev=0)
  for bx_ in (TX - 1.38, TX - .74):
    add('bolt', cyl((bx_, TY + sy * .12, TZ + 1.10), (bx_, TY + sy * .12, TZ + 1.14), .014, 6), STEELD, 'turret', bev=0)
  add('bustleVent', hull([(TX + dx, TY + sy * y, TZ + z) for dx in (-1.36, -.80) for y in (.60, .68) for z in (.52, .88)]), STEELD, 'turret', bev=.004)
  for k in range(5):
    add('louvre', xf(box((0, 0, 0), (.03, .05, .28)),
                     Matrix.Translation((TX - 1.28 + k * .10, TY + sy * .675, TZ + .70)) @ Matrix.Rotation(.5 * sy, 4, 'Z')), SOOT, 'turret', bev=0)
  add('bustleLift', xf(box((0, 0, 0), (.06, .025, .07)), Matrix.Translation((TX - 1.40, TY + sy * .56, TZ + 1.05))), STEELD, 'turret', bev=.003)

HCX, HCY, HCZ = TX - 1.34, TY + .64, TZ + .44
add('hoistBase', cyl((HCX, HCY, HCZ - .04), (HCX, HCY, HCZ + .14), .11, 14), STEELD, 'turret', bev=.005)
add('hoistMast', cyl((HCX, HCY, HCZ + .10), (HCX, HCY, HCZ + .76), .062, 12), DARKP, 'turret', bev=.004)
add('hoistBoom', hull([(HCX - .05, HCY - .05, HCZ + .68), (HCX - .05, HCY + .05, HCZ + .68),
                       (HCX - .05, HCY - .05, HCZ + .80), (HCX - .05, HCY + .05, HCZ + .80),
                       (HCX + .68, HCY - .04, HCZ + .88), (HCX + .68, HCY + .04, HCZ + .88),
                       (HCX + .68, HCY - .04, HCZ + .98), (HCX + .68, HCY + .04, HCZ + .98)]), PAINTT, 'turret', bev=.006)
add('hoistHaz', hull([(x, y, z) for x in (HCX + .38, HCX + .58) for y in (HCY - .05, HCY + .05) for z in (HCZ + .86, HCZ + .97)]), HAZ, 'turret', bev=.002)
add('hoistRam', cyl((HCX + .05, HCY, HCZ + .34), (HCX + .36, HCY, HCZ + .84), .030, 10), STEELD, 'turret', bev=.002)
add('hoistCable', cyl((HCX + .64, HCY, HCZ + .88), (HCX + .64, HCY, HCZ + .64), .012, 6), STEELD, 'turret', bev=0)
add('hoistHook', hull([(x, y, z) for x in (HCX + .60, HCX + .68) for y in (HCY - .035, HCY + .035) for z in (HCZ + .54, HCZ + .65)]), DARKP, 'turret', bev=.004)

add('fcBox', hull([(TX + dx, TY + dy, TZ + z) for dx in (-.25, .20) for dy in (-.84, -.64) for z in (.88, 1.26)]), DARKP, 'turret', bev=.008)
add('fcLens', cyl((TX + .20, TY - .74, TZ + 1.10), (TX + .23, TY - .74, TZ + 1.10), .055, 12), GLOWL, 'turret', bev=0)
add('turretAnt', cyl((TX - 1.40, TY - .52, TZ + 1.06), (TX - 1.46, TY - .52, TZ + 2.15), .01, 6), STEELD, 'turret', bev=0)

# --- SPLIT GUN: Elevating 'cradle' (stationary housing + cylinder sleeves) vs Recoiling 'barrel' ---
GP = Vector((TX + .02, TY, TZ + 1.06))
GM = Matrix.Translation(GP) @ Matrix.Rotation(-ELEV, 4, 'Y')
def G(x, y, z):
  return tuple(GM @ Vector((x, y, z)))

# Elevating 'cradle' group
for k in range(9):
  a_ = math.radians(-15 + k * 9)
  add('elevGearTooth', xf(box((0, 0, 0), (.042, .05, .028)),
                          GM @ Matrix.Translation((.372 * math.cos(a_), .28, -.10 - .372 * math.sin(a_))) @ Matrix.Rotation(a_, 4, 'Y')), BRASS, 'cradle', bev=.002)
add('elevGearArc', hull([G(.36 * math.cos(math.radians(-15 + k * 9)), .28 + dy, -.10 - .36 * math.sin(math.radians(-15 + k * 9)))
                         for k in (0, 2, 4, 6, 8) for dy in (-.025, .025)] + [G(.12, .28 + dy, -.16) for dy in (-.025, .025)]), STEELD, 'cradle', bev=.004)
add('cradle', hull([G(x, y, z) for x in (-.10, 1.25) for y in (-.24, .24) for z in (-.20, .20)]), PAINTT, 'cradle', bev=.012)
add('cradleCollar', cyl(G(1.18, 0, 0), G(1.36, 0, 0), .185, 20), DARKP, 'cradle', bev=.006)
add('trunnionAxle', cyl(G(0, -.52, 0), G(0, .52, 0), .09, 16), STEELD, 'cradle', bev=.004)
for sy in (1, -1):
  add('recoilTopSleeve', cyl(G(-.25, sy * .12, .24), G(1.15, sy * .12, .24), .068, 14), DARKP, 'cradle', bev=.004)
add('recoilBotSleeve', cyl(G(-.20, 0, -.22), G(1.05, 0, -.22), .075, 14), DARKP, 'cradle', bev=.004)

# Recoiling 'barrel' group (slides back along local -X inside cradleCollar & recoil sleeves)
RECOIL_PREVIEW = float(os.environ.get('RECOIL', '0'))
def GB(x, y, z):
  return G(x - RECOIL_PREVIEW, y, z)

add('breech', hull([GB(x, y, z) for x in (-.82, .08) for y in (-.21, .21) for z in (-.18, .18)]), DARKP, 'barrel', bev=.012)
for sy in (1, -1):
  add('recoilRodTop', cyl(GB(.95, sy * .12, .24), GB(1.56, sy * .12, .24), .044, 12), STEELD, 'barrel', bev=.003)
add('recoilRodBot', cyl(GB(.85, 0, -.22), GB(1.34, 0, -.22), .048, 12), STEELD, 'barrel', bev=.003)
add('recoilYoke', hull([GB(x, y, z) for x in (1.46, 1.58) for y in (-.18, .18) for z in (-.02, .28)]), DARKP, 'barrel', bev=.005)
add('barrelBase', cyl(GB(.80, 0, 0), GB(2.05, 0, 0), .135, 22), DARKP, 'barrel', bev=.005)
add('thermalSleeve', cyl(GB(1.95, 0, 0), GB(2.65, 0, 0), .150, 22), PAINTT, 'barrel', bev=.006)
add('sleeveRing', cyl(GB(2.26, 0, 0), GB(2.34, 0, 0), .162, 22), STEELD, 'barrel', bev=.004)
add('barrelTip', hollow_tube_gun(2.60, 3.76, .110, .086, GB, 24), STEELD, 'barrel', bev=.003)
add('boreLiner', hollow_tube_gun(3.00, 3.76, .086, .082, GB, 20), BOREBLK, 'barrel', bev=0)
add('boreBackPlug', cyl(GB(2.96, 0, 0), GB(3.04, 0, 0), .085, 18), BOREBLK, 'barrel', bev=0)
for sz in (1, -1):
  add('brakeRail', hull([GB(x, y, sz * z) for x in (3.70, 4.22) for y in (-.165, .165) for z in (.105, .155)]), DARKP, 'barrel', bev=.008)
for xb in (3.74, 3.89, 4.04, 4.19):
  add('brakeBaffle', hollow_baffle_gun(xb - .024, xb + .024, .165, .155, .092, GB, 20), DARKP, 'barrel', bev=.004)

RIGV = {
    'pivot': (TX, TY, TZ + .12),
    'gunPivot': tuple(GP),
    'gunStowPitch': 0.0,
    'gunPitchMin': 0.0,
    'gunPitchMax': 1.05,
    'spadePivot': (SP_PIV.x, 0.0, SP_PIV.z),
    'spadeDeployAng': 0.0,
    'spadeStowAng': round(math.radians(125), 4),
    'deploy': 1.4,
    'cradle': 'cradle',
    'doors': [['doorL', (0, .40, 0)], ['doorR', (0, -.40, 0)]],
    'ejectPos': (TX - 1.56, TY, TZ + .64),
    'ejectDir': (-1.0, 0.0, .18),
    'muz': [G(4.22, 0, 0)],
    'exhaust': (.98, .12, 2.16),
    'tracks': [(RCX, sy * RCY, 0) for sy in (1, -1)],
    'recoil': .42,
    'lurch': .14,
    'guns': ['barrel'],
    'wheels': [['whFL', (FXW, FYW, FWR)], ['whFR', (FXW, -FYW, FWR)]],
    'podMax': .16,
    'podL': round(RL / 2 * .8, 3),
    'pods': [[g, list(c)] for g, c in PODS],
}

# ------------------------------------------------------------------ QA:
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get()
T = {}
for o in P:
  me = o.evaluated_get(dg).to_mesh()
  vs = [o.matrix_world @ v.co for v in me.vertices]
  T[o] = (BVHTree.FromPolygons(vs, [tuple(p.vertices) for p in me.polygons]),
          min(v.z for v in vs), max(v.z for v in vs))
  o.evaluated_get(dg).to_mesh_clear()

iss = [o.name for o in P if not any(T[o][0].overlap(T[n][0]) for n in P if n is not o)]
pod_qa(P, T, PODS, iss)

# Explicit track-to-skirt & fender-to-wheel clearance checks
TRACK_PARTS = {'link', 'pad', 'horn', 'knuckle', 'pin', 'wheel', 'tyre'}
SKIRT_PARTS = {'podTop', 'podFairUpper', 'podFairLower', 'podSideTrim', 'sidePlateTrim', 'skirtRubber'}
track_clashes = []
for g_p, _ in PODS:
  sks = [o for o in P if o['grp'] == g_p and o.name.split('.')[0] in SKIRT_PARTS]
  trs = [o for o in P if o['grp'] == g_p and o.name.split('.')[0] in TRACK_PARTS]
  for s_o in sks:
    for t_o in trs:
      if T[s_o][0].overlap(T[t_o][0]):
        track_clashes.append((s_o.name, t_o.name))

FEND_PARTS = {'frontFenderTop', 'frontFenderFront', 'frontFenderRear', 'fenderLipTop', 'fenderLipFront', 'fenderLipRear', 'sideStep', 'frontHull'}
fends = [o for o in P if o['grp'] == 'hull' and o.name.split('.')[0] in FEND_PARTS]
wheels_f = [o for o in P if o['grp'] in ('whFL', 'whFR')]
wheel_clashes = []
for f_o in fends:
  for w_o in wheels_f:
    if T[f_o][0].overlap(T[w_o][0]):
      wheel_clashes.append((f_o.name, w_o.name))

zmins = min(T[o][1] for o in P)
print('HOW_QA parts', len(P), 'zmin', round(zmins, 4), 'issues', len(iss), iss[:20],
      'track_clashes', len(track_clashes), track_clashes[:10],
      'wheel_clashes', len(wheel_clashes), wheel_clashes[:10], flush=True)

import time as _tm
_t0 = _tm.time()
flo = link('floor', box((0, 0, -.01), (18, 18, .02)), M('floor', (.09, .095, .08), .95))
shot = scene_setup(int(os.environ.get('SAMP', '14')))
OUTD = 'C:/Users/Keeg/3D Objects/DawgsUprising/work/veh/'
TAG = os.environ.get('TAG', 'v5')
if os.environ.get('DOORS_SHOT'):
  shot(OUTD + f'how_{TAG}_doors.png', (-1.15, 1.05, .48), (-.25, 0, 1.40), 8.2, (960, 650))
  print('SHOT_DOORS_DONE', round(_tm.time() - _t0, 1), flush=True)
else:
  shot(OUTD + f'how_{TAG}_34.png', (1.15, -1.05, .48), (.15, 0, 1.25), 8.8, (960, 650))
  print('SHOT1_DONE', round(_tm.time() - _t0, 1), flush=True)
  shot(OUTD + f'how_{TAG}_front.png', (1, -.22, .18), (.2, .05, 1.38), 6.6, (880, 660))
  print('SHOT2_DONE', round(_tm.time() - _t0, 1), flush=True)
  shot(OUTD + f'how_{TAG}_rear34.png', (-1.15, 1.05, .52), (-.3, 0, 1.25), 8.8, (960, 650))
  print('SHOT3_DONE', round(_tm.time() - _t0, 1), flush=True)
