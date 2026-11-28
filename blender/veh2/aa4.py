# The AA family and the Rover, v4: built from Andrew's orthographic reference sheets (2026-11-24, front / rear / side / top).
# Each body part is the sheet's own outline from each view, extruded and intersected (vk2lib.vhull: from the side, from above
# and from the front it has exactly the sheet's outline), and the sheet's artwork is projected back onto it from those views
# (vk2lib.proj_mat), so its plates, seams, hatches, stencils and wear are the sheet's own. Moving parts (turrets, guns,
# wheels, legs) are separate, as the game animates them. refx.py / refspec.py make ref/<key>.json from the sheets.
# Blender axes, metres (X forward, Y left, Z up).
from vk2lib import *
from vk2lib import _bev
from vk2lib import tube as _tube

def _tb(hi):
    def t(P, a, b, r, mat, n=8): _tube(P, a, b, r, mat, n if hi else max(5, n * 6 // 10))
    return t

def _path(tube, P, pts, r, mat, n=8):
    for a, b in zip(pts, pts[1:]): tube(P, a, b, r, mat, n)

# ============================================================================================================ Light AA (NAAGS)
QWH = {'wFL': (1.404, .95), 'wFR': (1.404, -.95), 'wRL': (-1.567, .95), 'wRR': (-1.567, -.95)}
QPIV = (-1.25, 0.0); QTRUN = (-1.37, 2.19); QGY = .57; QZ = (2.26, 2.12); QTIP = -.43

def qaa(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; tube = _tb(hi); K = 'qaa'
    PH = xmat('qaa_hull', proj_mat(K, 'hull')); PA = xmat('qaa_all', proj_mat(K, 'all'))
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); out = []
    sd = lambda px, py: ref_pt(K, 'side', px, py)                                     # side-view pixel -> (X, Z)
    # ---------------------------------------------------------------- the body: the sheet's outlines, its art on them
    hull.merge(vhull(K, 'hullA'), M(), PH)
    hull.merge(vhull(K, 'hullB', cut=[tuple(map(tuple, ref_load(K)['parts']['hullB']['cavity']))]), M(), PH)
    for (x, _) in (QWH['wFL'], QWH['wRL']):     # fill the wheel arches' tunnel between the wheels (above the axle)
        hull.merge(box((1.0, 1.4, .4), 0, 1), M((x, 0, .86)), PH)
    # chassis under it, axles, coil springs (the rear view shows them)
    for y in (.42, -.42): hull.merge(box((4.4, .1, .16), .01, S), M((-.1, y, .62)), 'dark')
    for (x, _) in (QWH['wFL'], QWH['wRL']):
        hull.merge(cyl(.075, 1.6, 10), M((x, 0, .5), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.17, 12, 8), M((x, 0, .5), scale=(1, .8, .8)), 'dark')
        for y in (.5, -.5):
            tube(hull, (x - .12, y, .55), (x - .2, y * .94, .95), .04, 'steel')
            if hi:
                for i in range(6): hull.merge(cyl(.07, .02, 10), M(Vector((x - .12, y, .55)).lerp(Vector((x - .2, y * .94, .95)), .2 + i * .12), (0, -.2, 0)), 'dark')
    # the roll cage: up the A-pillars, along the roof edges, down behind the cab; a brace back to the bed each side
    cage = [sd(150, 112), sd(205, 47), sd(305, 47), sd(311, 55), sd(311, 238)]
    for s in (1, -1):
        _path(tube, hull, [(x, s * .84, z) for x, z in cage], .036, PA, 10)
        _path(tube, hull, [(x, s * .9, z) for x, z in (sd(311, 66), sd(332, 68), sd(425, 112))], .03, PA, 8)
    (x0, z0) = sd(308, 47); tube(hull, (x0, .84, z0), (x0, -.84, z0), .036, PA, 10)
    # mirrors on arms off the A-pillars
    for s in (1, -1):
        tube(hull, (.82, s * .8, 1.62), (.8, s * .98, 1.64), .018, 'black', 6)
        hull.merge(box((.08, .16, .3), .015, S), M((.79, s * 1.03, 1.6)), PA)
        hull.merge(box((.02, .12, .24), .004), M((.835, s * 1.03, 1.6)), 'glass')
    # jerry cans on the bed sides ahead of the rear wheels, an ammo-box rack over the rear wheel, the rear corner boxes
    for s in (1, -1):
        for xc in (-.22, -.72):
            hull.merge(box((.44, .2, .58), .02 if hi else .008, S), M((xc, s * 1.07, 1.02)), PA)
            hull.merge(box((.08, .05, .06), .006), M((xc - .12, s * 1.07, 1.34)), 'dark')
            if hi: hull.merge(box((.4, .205, .025), .004), M((xc, s * 1.07, 1.1)), PA)
        for z in (.82, 1.24): hull.merge(box((1.05, .04, .04), .004), M((-.47, s * 1.18, z)), 'black')
        for i in range(3):
            xa = -1.38 - i * .19; hull.merge(box((.17, .2, .27), .012, S), M((xa, s * 1.07, 1.355)), 'olive')
            if hi: hull.merge(box((.05, .02, .03), .004), M((xa, s * 1.175, 1.42)), 'metal')
        hull.merge(box((.62, .22, .03), .004), M((-1.57, s * 1.07, 1.21)), 'black')
        hull.merge(box((.62, .38, .34), .02, S), M((-2.16, s * .78, 1.48)), PA)
        hull.merge(box((1.9, .015, .05), .003), M((-1.42, s * .985, 1.18)), 'team')                                     # army stripe
    out.append(hull)
    for n, (x, y) in QWH.items():
        w = Part(n, lvl); tyre(w, (x, y, .5), .5, .36, hi, n=28 if hi else 16, lugs=8, cover=True, covermat='steel'); out.append(w)
    # ---------------------------------------------------------------- the turret: the sheet's head on a pedestal
    px, py = QPIV
    tur.merge(vhull(K, 'head'), M(), PA)
    tur.merge(cyl(.52, .1, 32 if hi else 16), M((px, 0, 1.06)), 'dark')
    tur.merge(lathe([(0, 1.02), (.5, 1.02), (.5, 1.62), (.44, 1.68), (.16, 1.8), (.15, 1.84), (.3, 1.95), (0, 1.95)], 32 if hi else 16), M((px, py, 0)), PA)
    if hi: bolts(tur, [(px + .48 * math.cos(a), .48 * math.sin(a), 1.63) for a in [k * math.tau / 12 for k in range(12)]], (0, 0, 1))
    for g, s in ((gL, 1), (gR, -1)):
        for z in QZ:
            L = QTRUN[0] - QTIP
            g.merge(cyl(.028, L, 12 if hi else 8), M(((QTRUN[0] + QTIP) / 2, s * QGY, z), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.045, .2, 12 if hi else 8), M((QTRUN[0] + .12, s * QGY, z), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.036, .07, 12 if hi else 8), M((QTIP + .03, s * QGY, z), (0, math.pi / 2, 0)), 'black')
    out += [tur, gL, gR]
    return out

def qaa_rig():
    k = .95; zc = sum(QZ) / 2
    return {'pivot': gpos((QPIV[0], 0, 1.5), k), 'muz': [gpos((QTIP - .02, QGY, zc), k), gpos((QTIP - .02, -QGY, zc), k)],
            'trun': gpos((QTRUN[0], 0, QTRUN[1]), k), 'elevIdle': .45, 'elevMin': 0, 'elevMax': 1.3,
            'exhaust': gpos((-2.5, -.6, .62), k), 'skirts': [], 'tracks': [gpos((x, y, 0), k)[0::2] for (x, y) in QWH.values()],
            'recoil': .06, 'guns': ['gunL', 'gunR'], 'pods': [],
            'wheels': [[n, gpos((x, y, .5), k)] for n, (x, y) in QWH.items()]}

# ============================================================================================================ Medium AA (MAA-88)
FS = 5.25 / 550                                     # metres per side-view pixel
FWX = [(290 - px) * FS for px in (115.5, 225.5, 377.5, 485.5)]
FWZ, FWR, FWY, FWW = .43, .44, 1.12, .41
FPIV = (-.8, 0.0); FTRUN = (-.5, 2.31); FGY = .76; FZ2 = (2.41, 2.20); FTIP = .9

def flak(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; tube = _tb(hi); K = 'flak'
    PH = xmat('flak_hull', proj_mat(K, 'hull', army='green')); PA = xmat('flak_all', proj_mat(K, 'all', army='green'))
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); rad = Part('radar', lvl)
    sd = lambda px, py: ref_pt(K, 'side', px, py)
    hull.merge(vhull(K, 'hullU'), M(), PH); hull.merge(vhull(K, 'hullL'), M(), PH)
    # chassis, axles, the eight wheels, a coil spring over each one (the side view shows them in the wheel wells)
    for x in FWX:
        hull.merge(cyl(.07, 2.0, 10), M((x, 0, FWZ), (math.pi / 2, 0, 0)), 'dark')
        for s in (1, -1):
            tyre(hull, (x, s * FWY, FWZ), FWR, FWW, hi, n=26 if hi else 16, lugs=8, cover=True, covermat='steel')
            tube(hull, (x - .06, s * .72, FWZ + .05), (x - .06, s * .72, 1.17), .03, 'steel', 8)
            if hi:
                for i in range(8): hull.merge(cyl(.07, .022, 12), M((x - .06, s * .72, FWZ + .2 + i * .06)), 'black' if i % 2 else 'dark')
            else: hull.merge(cyl(.068, .46, 8), M((x - .06, s * .72, FWZ + .4)), 'dark')
            tube(hull, (x, s * .55, FWZ), (x, s * .9, FWZ), .05, 'dark', 8)
    # bull bar with tow shackles at the nose
    xb = sd(18, 0)[0]
    for s in (1, -1):
        tube(hull, (xb - .2, s * .62, .95), (xb, s * .62, 1.0), .035, 'black'); tube(hull, (xb, s * .62, 1.0), (xb, s * .62, 1.42), .035, 'black')
        tube(hull, (xb, s * .25, .98), (xb, s * .25, 1.4), .03, 'black')
        _path(tube, hull, [(xb - .1, s * .42, .92), (xb - .02, s * .42, .8), (xb - .1, s * .42, .74)], .025, 'metal', 6)
    tube(hull, (xb, .62, 1.42), (xb, -.62, 1.42), .035, 'black'); tube(hull, (xb, .62, 1.16), (xb, -.62, 1.16), .03, 'black')
    # stowage boxes on the roof's rear corners
    (x0, z0), (x1, z1) = sd(467, 162), sd(525, 145)
    for s in (1, -1): hull.merge(box((x0 - x1, .22, z1 - z0), .015, S), M(((x0 + x1) / 2, s * .86, (z0 + z1) / 2)), PH)
    # ---------------------------------------------------------------- turret (the sheet's body, pods, missile pod) on its ring
    zr = sd(0, 160)[1]
    # army colour: the drawing's green side stripes as panels (the art's own green is too faint to bake into the army mask) and a
    # panel on the front deck, where the RTS camera sees it
    for s_ in (1, -1): hull.merge(box((4.1, .016, .07), .004), M((-.15, s_ * 1.066, (345 - 196.5) * FS)), 'team')
    team_plate(hull, K, 'hullU', .75, 1.95, .3)
    tur.merge(vhull(K, 'turret'), M(), PA)
    tur.merge(cyl(.95, .08, 40 if hi else 20), M((FPIV[0], 0, zr + .03)), 'dark')
    rad.merge(vhull(K, 'radar'), M(), PA)
    rx = _rx(K); rad.merge(cyl(.07, .4, 12), M((rx, 0, 2.68)), 'dark'); rad.merge(box((.12, .2, .12), .01), M((rx, 0, 2.82)), 'dark')   # its mast
    for g, s in ((gL, 1), (gR, -1)):
        for z in FZ2:
            L = FTIP - FTRUN[0]
            g.merge(cyl(.034, L, 12 if hi else 8), M(((FTIP + FTRUN[0]) / 2, s * FGY, z), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.052, .45, 12 if hi else 8), M((FTRUN[0] + .3, s * FGY, z), (0, math.pi / 2, 0)), 'dark')         # jacket
            g.merge(cyl(.05, .15, 12 if hi else 8), M((FTIP - .07, s * FGY, z), (0, math.pi / 2, 0)), 'black')            # muzzle brake
            if hi:
                for k in range(5): g.merge(cyl(.058, .018, 12), M((FTRUN[0] + .12 + k * .08, s * FGY, z), (0, math.pi / 2, 0)), 'black')
    return [hull, tur, gL, gR, rad]

def _span(poly, v, axis):
    """where a straight line crosses a view outline: axis 0 = the vertical line a = v (the b range), 1 = the horizontal b = v"""
    out = []; P = list(poly) + [poly[0]]
    for p1, p2 in zip(P[:-1], P[1:]):
        a1, b1 = (p1[0], p1[1]) if axis == 0 else (p1[1], p1[0]); a2, b2 = (p2[0], p2[1]) if axis == 0 else (p2[1], p2[0])
        if (a1 - v) * (a2 - v) <= 0 and a1 != a2: out.append(b1 + (v - a1) * (b2 - b1) / (a2 - a1))
    return (min(out), max(out)) if out else None

def team_plate(P, K, part, x0, x1, inset, across='front', ztop=None, th=.024):
    """(v4) an army-colour panel lying on a roof (the sheets have none; the game needs the army's colour where the RTS camera
       sees it): from x0 to x1 along the top of the part's side outline (tilting with it), as wide as its front / rear outline
       there less inset each side"""
    R = ref_load(K); sd = max(R['parts'][part]['side'], key=len)
    z0, z1 = _span(sd, x0, 0)[1], _span(sd, x1, 0)[1]
    cr = R['parts'][part].get(across)
    if ztop is None and cr: ztop = max(q[1] for q in max(cr, key=len))
    if ztop is not None: z0, z1 = min(z0, ztop), min(z1, ztop)
    if cr: ys = _span(max(cr, key=len), min(z0, z1) - .08, 1); hw = min(-ys[0], ys[1])
    else: tp = max(R['parts'][part]['top'], key=len); hw = min(-min(q[1] for q in tp), max(q[1] for q in tp))
    L = math.hypot(x1 - x0, z1 - z0); ang = math.atan2(z1 - z0, x1 - x0)
    P.merge(box((L, 2 * (hw - inset), th), .006), M(((x0 + x1) / 2, 0, (z0 + z1) / 2 + th / 2), (0, -ang, 0)), 'team')

def _rx(K):
    rp = ref_load(K)['parts']['radar']['top'][0]; return sum(p[0] for p in rp) / len(rp)

def flak_rig():
    k = .95; zc = sum(FZ2) / 2; rx = _rx('flak')
    return {'pivot': gpos((FPIV[0], 0, 1.5), k), 'muz': [gpos((FTIP + .02, FGY, zc), k), gpos((FTIP + .02, -FGY, zc), k)],
            'trun': gpos((FTRUN[0], 0, zc), k), 'elevIdle': .2, 'elevMin': -.05, 'elevMax': 1.2,
            'radar': gpos((rx, 0, 2.9), k), 'radarTur': True,
            'exhaust': gpos((-2.4, -.7, 1.8), k), 'skirts': [], 'tracks': [gpos((x, s * FWY, 0), k)[0::2] for x in (FWX[0], FWX[-1]) for s in (1, -1)],
            'recoil': .08, 'guns': ['gunL', 'gunR'], 'pods': [], 'linkRecoil': False}

# ============================================================================================================ Heavy AA (SAM unit 6)
SS = 6.8 / 550
SWX = [(295 - px) * SS for px in (113.5, 203.5, 391.5, 484.5)]
SWZ, SWR, SWY, SWW = .50, .5, 1.05, .46
SPIV = (-1.7, 0.0); STRUN = ((295 - 405) * SS, (377 - 173) * SS); SELEV0 = math.atan2(128 - 24, 476 - 270)
SLEG = [(.53, 1), (.53, -1), (-3.18, 1), (-3.18, -1)]; SHINGE = (.96, 1.37); SPAD = (1.99, .07); SFOLD = math.radians(125)

def sam(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; tube = _tb(hi); K = 'sam'
    PH = xmat('sam_hull', proj_mat(K, 'hull')); PA = xmat('sam_all', proj_mat(K, 'all'))
    hull = Part('hull', lvl); tur = Part('turret', lvl); gun = Part('gun', lvl); rad = Part('radar', lvl); xparts = []
    sd = lambda px, py: ref_pt(K, 'side', px, py)
    hull.merge(vhull(K, 'cab'), M(), PH); hull.merge(vhull(K, 'deck'), M(), PH)
    for x in SWX:   # fill the arches' tunnel between the wheels, axles, wheels
        hull.merge(box((1.0, 1.5, .4), 0, 1), M((x, 0, .92)), PH)
        hull.merge(cyl(.08, 2.0, 10), M((x, 0, SWZ), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.2, 12, 8), M((x, 0, SWZ), scale=(1, .8, .8)), 'dark')
        for s in (1, -1): tyre(hull, (x, s * SWY, SWZ), SWR, SWW, hi, n=26 if hi else 16, lugs=8, cover=True, covermat='steel')
    # the stabiliser legs: a box strut with its ram and a pad, hinged at the deck edge; their own parts (they fold up to drive)
    for i, (x, s) in enumerate(SLEG):
        lp = Part('leg%d' % i, lvl); h = Vector((x, s * SHINGE[0], SHINGE[1])); p = Vector((x, s * SPAD[0], SPAD[1] + .06))
        d = (p - h).normalized(); n = Vector((0, -d.z * s, d.y * s)) * s
        hull.merge(box((.34, .3, .3), .015, S), M((x, s * (SHINGE[0] - .12), SHINGE[1] + .05)), PH)                         # hinge bracket
        lp.merge(cyl(.07, .4, 12), M(h, (0, math.pi / 2, 0)), 'dark')
        m_, L = M_along(h + d * .05, h + d * .72 * (p - h).length); lp.merge(box((.18, .18, L), .02, S), m_, PA)          # strut
        tube(lp, h + d * .7 * (p - h).length, p, .055, 'steel', 10)                                                       # inner leg
        tube(lp, h + d * .12 + Vector((0, 0, .16)), h + d * .62 * (p - h).length + Vector((0, 0, .1)), .05, 'dark', 10)   # ram
        lp.merge(box((.42, .42, .07), .015, S), M((x, s * SPAD[0], .035)), 'dark'); lp.merge(box((.2, .2, .1), .01), M((x, s * SPAD[0], .1)), 'dark')
        xparts.append(lp)
    # ---------------------------------------------------------------- the mount (rotates), the launcher (elevates), the radar (turns)
    tur.merge(vhull(K, 'mount'), M(), PA)
    tur.merge(cyl(1.0, .12, 40 if hi else 20), M((SPIV[0], 0, sd(0, 256)[1] + .02)), 'dark')
    gun.merge(vhull(K, 'launcher'), M(), PA)
    team_plate(hull, K, 'cab', 1.15, 2.45, .38); team_plate(gun, K, 'launcher', -1.5, .05, .16)                     # army colour (roofs)
    rad.merge(vhull(K, 'radar'), M(), PA)
    return [hull, tur, gun, rad] + xparts

def sam_rig():
    k = 1.0; R = ref_load('sam'); rp = R['parts']['radar']['top'][0]; rx = sum(p[0] for p in rp) / len(rp)
    c, s_ = math.cos(SELEV0), math.sin(SELEV0); fx, fz = ref_pt('sam', 'side', 250, 66)
    muz = [gpos((fx + dz * s_, y, fz + dz * c), k) for y in (.3, -.3) for dz in (.25, -.25)]
    legs = [{'part': 'leg%d' % i, 'r': gpos((x, s * SHINGE[0], SHINGE[1]), k) + [1, 0, 0, round(s * SFOLD, 4), 0, 1]} for i, (x, s) in enumerate(SLEG)]
    return {'pivot': gpos((SPIV[0], 0, 1.4), k), 'muz': muz, 'trun': gpos((STRUN[0], 0, STRUN[1]), k),
            'elev0': round(SELEV0, 4), 'elevIdle': .3, 'elevMin': 0, 'elevMax': 1.15,
            'radar': gpos((rx, 0, 3.7), k), 'radarTur': True,
            'exhaust': gpos((.6, -1.0, 3.2), k), 'skirts': [], 'tracks': [gpos((x, s * SWY, 0), k)[0::2] for x in (SWX[0], SWX[-1]) for s in (1, -1)],
            'recoil': 0, 'guns': ['gun'], 'pods': [], 'legs': legs}

# ============================================================================================================ Construction Rover (ECV-07)
# From the line drawing (recoloured to the photo's paint by refx). Slew axis = the turntable centre, luff pin = the boom foot.
RS = 5.61 / 530
RWX = [(275 - px) * RS for px in (102, 202, 372, 467)]
RWZ, RWR, RWY, RWW = (248 - 206) * RS, .45, .77, .43
RLEG_X = [(275 - px) * RS for px in (283, 522)]
RLEGS = []

def rover(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; tube = _tb(hi); K = 'rover'
    PH = xmat('rover_hull', proj_mat(K, 'hull')); PA = xmat('rover_all', proj_mat(K, 'all')); PT = xmat('rover_tan', proj_mat(K, 'all', fallback='tan'))
    hull = Part('hull', lvl); house = Part('house', lvl); boom = Part('boom', lvl); xparts = []
    sd = lambda px, py: ref_pt(K, 'side', px, py)
    hull.merge(vhull(K, 'cab'), M(), PH); hull.merge(vhull(K, 'chassis'), M(), PH)
    for x in RWX:
        hull.merge(box((.9, 1.0, .3), 0, 1), M((x, 0, RWZ + .42)), PH)                                                    # arch tunnel fill
        hull.merge(cyl(.06, 1.5, 10), M((x, 0, RWZ), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.15, 12, 8), M((x, 0, RWZ), scale=(1, .8, .8)), 'dark')
        for s in (1, -1): tyre(hull, (x, s * RWY, RWZ), RWR, RWW, hi, n=26 if hi else 16, lugs=8, cover=True, covermat='steel')
    # (as the photo) a bull bar in front of the bumper, and the two amber beacons on the cab roof (drawn as lamps)
    bx = sd(26, 0)[0]; (_, zb0), (_, zb1) = sd(0, 186), sd(0, 128)
    for y in (-.62, -.22, .22, .62): tube(hull, (bx - .06, y, zb0), (bx, y, zb1), .032, 'dark', 8)
    for z in (zb0 + .25 * (zb1 - zb0), zb1 - .03): tube(hull, (bx, -.7, z), (bx, .7, z), .028, 'dark', 8)
    for y in (.62, -.62): tube(hull, (bx - .02, y * 1.13, zb1 - .03), (bx - .2, y * 1.13, zb1 - .2), .026, 'dark', 8)
    (xl, zl) = sd(84, 77)
    for y in (.5, -.5): hull.merge(cyl(.065, .05, 12), M((xl, y, zl)), 'dark'); hull.merge(cyl(.055, .1, 12, r2=.04), M((xl, y, zl + .07)), 'beacon')
    # behind the cab: the exhaust stack and the hydraulic tank, as drawn
    (xs, z0), (_, z1) = sd(196, 132), sd(196, 76); tube(hull, (xs, -.55, z0), (xs, -.55, z1), .06, 'dark', 12)
    (xt, zt) = sd(208, 112); hull.merge(box((.3, .5, .4), .02, S), M((xt, .35, zt)), PH)
    # outriggers (their own parts: in while it drives, set down when it stops)
    RLEGS.clear()
    for i, (x, s) in enumerate([(RLEG_X[0], 1), (RLEG_X[0], -1), (RLEG_X[1], 1), (RLEG_X[1], -1)]):
        lp = Part('leg%d' % i, lvl); fp = Part('foot%d' % i, lvl)
        din, dup = outrigger(hull, lp, fp, x, s, .45, 1.2, .82, .36, 1.0, hi, S, .98, 'paint', .2); RLEGS.append((i, s, din, dup)); xparts += [lp, fp]
    # ---------------------------------------------------------------- the house (slews) and the boom (luffs), as drawn
    house.merge(vhull(K, 'house'), M(), PA)
    team_plate(hull, K, 'cab', 1.05, 1.88, .2); team_plate(house, K, 'house', -2.55, -.98, .14, 'rear')          # army colour (roofs)
    px = rover_piv()[0]; house.merge(cyl(.85, .1, 36 if hi else 18), M((px, 0, sd(0, 136)[1])), 'dark')
    boom.merge(vhull(K, 'boom'), M(), PT)
    # the hook block hangs on its falls below the boom head (modelled, not part of the drawn silhouette)
    (xh, zt), (_, zb0), (_, zb1), (_, zh) = sd(27, 78), sd(27, 86), sd(27, 116), sd(27, 128)
    bw = abs(sd(40, 0)[0] - sd(15, 0)[0])
    for y in (.06, -.06):
        for dx in (-.05, .05): tube(boom, (xh + dx, y, zt), (xh + dx * .6, y, zb0 - .02), .011, 'steel', 6)
    boom.merge(box((bw * .85, .3, zb0 - zb1), .03, S), M((xh, 0, (zb0 + zb1) / 2)), PT)                # block (hazard as drawn)
    for y in (.16, -.16): boom.merge(cyl(bw * .3, .03, 16 if hi else 8), M((xh, y, (zb0 + zb1) / 2), (math.pi / 2, 0, 0)), 'steel')
    tube(boom, (xh, 0, zb1), (xh, 0, zh + .05), .025, 'steel', 8)                                    # swivel
    hk = 10 if hi else 6; R0 = .085
    for i in range(hk):                                                                                 # the hook (a J of short tubes)
        a0 = math.pi * (.0 + 1.25 * i / hk); a1 = math.pi * (.0 + 1.25 * (i + 1) / hk)
        tube(boom, (xh + R0 * math.sin(a0), 0, zh - R0 + R0 * math.cos(a0)), (xh + R0 * math.sin(a1), 0, zh - R0 + R0 * math.cos(a1)), .024 - .008 * i / hk, 'steel', 8)
    # the luffing ram: barrel on the house, rod into the boom
    A = sd(352, 96); Bp = sd(212, 58); RA = Vector((A[0], 0, A[1])); RB = Vector((Bp[0], 0, Bp[1])); d = RB - RA
    for y in (.12, -.12):
        tube(house, RA + Vector((0, y, 0)), RA + d * .55 + Vector((0, y, 0)), .07, 'dark', 12)
        tube(boom, RA + d * .45 + Vector((0, y, 0)), RB + Vector((0, y, 0)), .045, 'steel', 12)
    return [hull, house, boom] + xparts

def rover_piv():
    """(slew axis x, luff pin x, luff pin z) from the drawing: the turntable's middle, the boom foot's pin"""
    sx = ref_pt('rover', 'side', 442, 0)[0]; lx, lz = ref_pt('rover', 'side', 505, 45)
    return sx, lx, lz

def rover_rig():
    k = 1.0; sx, lx, lz = rover_piv()
    return {'pivot': gpos((sx, 0, lz), k), 'luff': gpos((lx, 0, lz), k), 'muz': [], 'exhaust': gpos((ref_pt('rover', 'side', 196, 76)[0], -.55, 1.8), k),
            'skirts': [], 'tracks': [], 'recoil': 0, 'guns': ['boom'], 'pods': [], 'wheels': [], 'crane': 1, 'legs': legs_rig(RLEGS, k)}
