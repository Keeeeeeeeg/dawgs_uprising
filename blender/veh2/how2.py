# Dawgs Uprising: the Howitzer (unit 'how'), v4 (2026-11-28): modelled from Andrew's half-track howitzer sheet (top / side / front /
# rear) as real geometry, the way the AA vehicles and the Construction Rover were redone. An articulated half-track: an armoured cab
# on two big off-road wheels (wedge nose with a louvred grille, lamps and a skid plate, fender flares, coil springs, a glazed cockpit
# on its left (+Y) side, hatches and vents on the right), a waist joint, and a tracked rear hull (sponsons over the tracks, five
# road wheels a side, idler and sprocket, a deck box at the back); the turret on its ring (pedestal, trunnion cheeks, a gun shield
# and the ammunition bustle behind) and the gun (cradle, breech, recuperator, a long barrel with its muzzle brake), elevating.
# Parts for the game: hull, w0 / w1 (the front wheels, sprung, rolling), turret (slews), gun (elevates, recoils), trk0 / trk1 (the
# track loops: their own strip UVs for the game's scrolling tread texture, not baked); hullL / turretL for far away.
# Blender axes, metres: X forward, Y left, Z up. The sheet's front view leans the barrel a little: it is centred on Y = 0 here.
from vk2lib import *
import vk2lib as V
from sam2 import offset2, rrect, Pl, slab2, ring2, prism, stick, cylx, cyly, lathe_ax, louvres, bolt_row, edge_bolts
import vehcommon as C

NAME = 'how'; PREFIX = 'hw_'
PAL = {'paint': (.075, .085, .05), 'glass': (.1, .26, .28)}
WX, WZ, WR, WY, WW = 1.5, .56, .56, 1.13, .5         # the front wheels
PX, ZR = -1.1, 1.78                                  # the turret's slewing axis (x) and its ring top
TX, TZ = -.8, 2.2                                    # the gun's trunnion
GX0, GL, GR = -.35, 2.85, .085                       # the barrel: from x, length, bore radius
YT0, YT1 = .8, 1.37                                  # the tracks span |y|
TT = .07                                             # track thickness
IDL = (-.5, .74, .275); SPR = (-2.855, .74, .275)    # idler (front) and sprocket (rear): x, z, r
RW = [(-.95 - i * .44, .27, .2) for i in range(5)]  # road wheels

def sec(wb, zb, zs, wt, zt, c=.05):
    """a hull cross-section: the underside chamfered in by c, upright sides, a chamfered roof edge"""
    return [(-(wb - c), zb), (wb - c, zb), (wb, zb + c * 1.4), (wb, zs), (wt, zt), (-wt, zt), (-wb, zs), (-wb, zb + c * 1.4)]

# ------------------------------------------------------------------------------------------------------------------- the cab
def cab(h, hi, S):
    B = .03 if hi else .02
    loft(h, [(x, sec(1.18, 1.16, 1.48, 1.0, 1.75, .03)) for x in (-.15, 2.5)], 'paint', B, S)                         # upper body over the wheels
    loft(h, [(2.14, sec(1.18, .42, 1.45, 1.0, 1.75, .16)), (2.55, sec(1.16, .42, 1.45, .98, 1.72, .16)), (2.9, sec(1.1, .45, 1.35, .92, 1.55, .15)),
             (3.12, sec(1.0, .5, 1.15, .85, 1.25, .12)), (3.22, sec(.92, .62, 1.02, .8, 1.08, .08))], 'paint', B, S)     # the nose
    h.merge(prism([(-.15, .45), (.75, .45), (.9, .62), (.9, 1.16), (-.15, 1.16)], 'y', -1.16, 1.16, B, S), M(), 'paint')   # behind the wheels
    h.merge(prism([(.9, .42), (2.14, .42), (2.14, 1.16), (.9, 1.16)], 'y', -.84, .84, .015 if hi else 0, S), M(), 'dark')  # the tub between them
    for s in (1, -1):
        arch(h, WX, WZ, .63, s * .86, s * 1.43, .12, math.pi - .05, 16 if hi else 8, .045, 'paint', lip=.022 if hi else None, hi=hi, boltmat='metal')
        C.spring(h, (WX + .42, s * .92, .72), (WX + .5, s * .92, 1.18), .075, .013, 6, hi)
        h.merge(cyl(.03, .5, 8 if hi else 5), M((WX + .46, s * .92, .95)), 'steel')
    # the nose: a louvred grille on its upper slope, lamps at the corners, LED bars and a toothed skid plate low down, tow hooks
    gd = Vector((.22, 0, -.3)); GP = Pl((2.9, 0, 1.55), (0, 1, 0), gd.normalized(), Vector((.3, 0, .22)).normalized())
    louvres(h, GP, -.62, .62, .03, gd.length - .03, 5, 'paint', 'black', .014, -.4, hi)
    for s in (1, -1):
        h.merge(box((.12, .26, .14), .02 if hi else .012, S), M((3.12, s * .84, 1.1)), 'paint')
        h.merge(box((.02, .2, .09), .004 if hi else 0), M((3.185, s * .84, 1.1)), 'lamp')
        h.merge(box((.05, .34, .06), .008 if hi else 0), M((3.215, s * .62, .74)), 'black')
        h.merge(box((.02, .3, .035), .003 if hi else 0), M((3.243, s * .62, .74)), 'lamp')
        h.merge(box((.06, .08, .05), .01 if hi else 0), M((2.32, s * 1.19, .56)), 'beacon')
        tube(h, (3.18, s * .35, .52), (3.3, s * .35, .52), .03, 'steel', 8 if hi else 5)
        h.merge(lathe_ax([(.0, -.02), (.06, -.02), (.06, .02), (.0, .02)], 14 if hi else 8, 'y'), M((3.3, s * .35, .52)), 'steel')
    h.merge(box((.12, 2.0, .16), .02 if hi else .012, S), M((3.14, 0, .5)), 'dark')
    if hi:
        for i in range(9): h.merge(box((.05, .06, .1), .008), M((3.21, -.8 + i * .2, .47)), 'dark')
    # the body's sides: raised armour plates with bolts, a louvred box behind each wheel, a side step
    for s in (1, -1):
        SP = Pl((0, s * 1.18, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        for x0, x1 in ((-.1, .85), (1.0, 2.4)):
            slab2(h, SP, [(x0, 1.2), (x1, 1.2), (x1, 1.44), (x0, 1.44)], -.004, .016, 'paint', .005 if hi else 0, S)
            if hi: edge_bolts(h, SP, x0, x1, 1.2, 1.44, .14, .016, .025, .009)
        louvres(h, Pl((0, s * 1.16, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), .2, .62, .52, 1.08, 6, 'paint', 'black', .016, -.5, hi)
        h.merge(box((.42, .2, .03), .006 if hi else 0), M((.4, s * 1.24, .5)), 'dark')
        h.merge(box((.6, .012, .05), .003), M((1.65, s * 1.2, 1.32)), 'team')

def canopy(h, hi, S):
    """the glazed cockpit on the cab's left (+Y) side"""
    B = .025 if hi else .015
    prof = [(2.58, 1.74), (2.05, 2.06), (.95, 2.06), (.72, 1.74)]
    h.merge(prism(prof, 'y', -.06, .96, B, S), M(), 'paint')
    wd = Vector((-.53, 0, .32)); WS = Pl((2.58, 0, 1.74), (0, 1, 0), wd.normalized(), Vector((.32, 0, .53)).normalized())
    for y0, y1 in ((.02, .45), (.49, .9)):
        pane = rrect(y1 - y0, wd.length - .14, .03, 2 if hi else 1, (y0 + y1) / 2, wd.length / 2)
        slab2(h, WS, pane, -.004, .008, 'glass'); ring2(h, WS, pane, .03, -.004, .024, 'paint')
    SD = Pl((0, .96, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    for win in ([(2.42, 1.8), (2.05, 2.0), (1.55, 2.0), (1.55, 1.8)], [(1.48, 1.8), (1.48, 2.0), (1.02, 2.0), (.84, 1.8)]):
        slab2(h, SD, win, -.004, .008, 'glass'); ring2(h, SD, win, .03, -.004, .024, 'paint')
    RF = Pl((0, 0, 2.06), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    for x0, x1 in ((1.53, 1.95), (1.0, 1.47)):
        pane = rrect(x1 - x0, .7, .03, 2 if hi else 1, (x0 + x1) / 2, .47)
        slab2(h, RF, pane, -.004, .008, 'glass'); ring2(h, RF, pane, .03, -.004, .024, 'paint')
    IN = Pl((0, -.06, 0), (1, 0, 0), (0, 0, 1), (0, -1, 0))
    win = [(2.2, 1.82), (1.95, 1.98), (1.2, 1.98), (1.2, 1.82)]
    slab2(h, IN, win, -.004, .008, 'glass'); ring2(h, IN, win, .03, -.004, .024, 'paint')
    if hi:
        tube(h, (2.0, .2, 2.09), (1.2, .2, 2.09), .016, 'dark', 6)                                                       # roof grab rail
        for x in (2.0, 1.2): tube(h, (x, .2, 2.06), (x, .2, 2.09), .014, 'dark', 6)
    h.merge(box((.08, .08, .12), .01 if hi else 0), M((2.5, .99, 1.85)), 'dark')                                       # mirror arm
    h.merge(box((.03, .16, .2), .008 if hi else 0), M((2.52, 1.1, 1.92)), 'dark')

def cab_deck(h, hi, S):
    """the cab's right (-Y) half: the commander's hatch, a vent box, periscopes, the gun's travel lock, an aerial"""
    DK = Pl((0, 0, 1.75), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    h.merge(lathe([(0, 1.75), (.3, 1.75), (.3, 1.82), (.26, 1.84), (0, 1.84)], 28 if hi else 12), M((1.75, -.6, 0)), 'paint')
    h.merge(lathe([(0, 1.84), (.24, 1.84), (.24, 1.87), (.1, 1.9), (0, 1.9)], 28 if hi else 12), M((1.75, -.6, 0)), 'paint')
    if hi:
        tube(h, (1.75 - .12, -.6, 1.92), (1.75 + .12, -.6, 1.92), .012, 'dark', 6)
        bolts(h, [(1.75 + math.cos(a) * .27, -.6 + math.sin(a) * .27, 1.84) for a in [k / 10 * math.tau for k in range(10)]], (0, 0, 1), 'metal', .01, .01)
    for x in (2.15, 1.35):
        h.merge(box((.14, .2, .1), .012 if hi else 0), M((x, -.62, 1.8)), 'dark')
        h.merge(box((.02, .14, .05), .003 if hi else 0), M((x + .075, -.62, 1.81)), 'glass')
    slab2(h, DK, rrect(.7, .5, .04, 2, .62, -.62), -.004, .06, 'paint', .01 if hi else 0, S)
    louvres(h, Pl((0, 0, 1.81), (1, 0, 0), (0, 1, 0), (0, 0, 1)), .32, .92, -.82, -.42, 5, 'paint', 'black', .012, .5, hi)
    h.merge(box((.5, .3, .16), .02 if hi else .012, S), M((2.3, -.55, 1.8)), 'paint')                                   # the hood's equipment box
    if hi: edge_bolts(h, Pl((0, 0, 1.88), (1, 0, 0), (0, 1, 0), (0, 0, 1)), 2.08, 2.52, -.68, -.42, .12, .002, .03, .008)
    # the travel lock: a post with a cradle on the cab's back edge, on the centre line
    h.merge(box((.12, .16, .3), .015 if hi else .01, S), M((.25, 0, 1.9)), 'dark')
    h.merge(prism([(-.16, 0), (.16, 0), (.16, .1), (.1, .1), (.06, .04), (-.06, .04), (-.1, .1), (-.16, .1)], 'x', .19, .31, 0), M((0, 0, 2.05)), 'dark')
    h.merge(cyl(.03, .1, 8 if hi else 5), M((.05, -1.0, 1.8)), 'dark'); h.merge(cyl(.008, 1.1, 5 if hi else 3), M((.05, -1.0, 2.4)), 'black')

def waist(h, hi, S):
    h.merge(box((.34, 1.1, .7), .02 if hi else .012, S), M((-.3, 0, .9)), 'dark')
    for y in (.32, -.32): h.merge(cyl(.11, .9, 16 if hi else 8, bev=.01 if hi else 0), M((-.3, y, .9)), 'steel')
    for s in (1, -1):
        tube(h, (-.05, s * .5, .7), (-.55, s * .55, 1.0), .05, 'steel', 10 if hi else 6)
        tube(h, (-.05, s * .5, .7), (-.3, s * .52, .85), .07, 'dark', 10 if hi else 6)
        if hi:
            for a, b in (((-.12, s * .2, 1.2), (-.48, s * .25, 1.15)), ((-.12, s * .05, 1.22), (-.5, s * .1, 1.2))): tube(h, a, b, .022, 'black', 6)

# ------------------------------------------------------------------------------------------------------------- the rear hull
def rear(h, hi, S):
    B = .03 if hi else .02
    h.merge(prism([(-.42, .75), (-.56, .38), (-2.95, .38), (-3.18, .7), (-3.18, 1.1), (-.42, 1.1)], 'y', -.78, .78, B, S), M(), 'paint')
    loft(h, [(-.42, sec(1.32, 1.08, 1.2, 1.24, 1.3)), (-.8, sec(1.38, 1.05, 1.5, 1.2, 1.67)), (-2.82, sec(1.38, 1.05, 1.5, 1.2, 1.67)),
             (-3.2, sec(1.36, 1.05, 1.36, 1.2, 1.44))], 'paint', B, S)
    for s in (1, -1):
        SP = Pl((0, s * 1.38, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(h, SP, [(-.86, 1.06), (-2.8, 1.06), (-2.8, 1.2), (-.86, 1.2)], -.004, .01, 'black')                           # the shadow strip over the track
        for x0, x1 in ((-.9, -1.82), (-1.88, -2.78)):
            slab2(h, SP, [(x0, 1.24), (x1, 1.24), (x1, 1.46), (x0, 1.46)], -.004, .016, 'paint', .005 if hi else 0, S)
            if hi: edge_bolts(h, SP, x1, x0, 1.24, 1.46, .14, .016, .025, .009)
        h.merge(box((1.0, .012, .05), .003), M((-1.85, s * 1.392, 1.5)), 'team')
        # on the sponson tops: a chevron vent, a stowage box, an engine grille, the tail lamps on the back
        TP = Pl((0, 0, 1.67), (1, 0, 0), (0, 1, 0), (0, 0, 1))
        louvres(h, Pl((0, 0, 1.672), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -.95, -1.35, s * .95, s * 1.3, 4, 'paint', 'black', .012, .5, hi)
        h.merge(box((.62, .32, .2), .02 if hi else .012, S), M((-2.0, s * 1.12, 1.77)), 'paint')
        if hi:
            for x in (-1.82, -2.18): h.merge(box((.05, .03, .08), .006), M((x, s * 1.29, 1.8)), 'dark')
        louvres(h, Pl((0, 0, 1.672), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -2.4, -2.75, s * .92, s * 1.3, 5, 'paint', 'black', .012, .5, hi)
        h.merge(box((.03, .2, .08), .006 if hi else 0), M((-3.2, s * 1.18, 1.38)), 'taillamp')
    # the deck box behind the turret, the exhaust, the rear plate's door and tow hitch
    h.merge(box((.85, 1.44, .22), .025 if hi else .016, S), M((-2.68, 0, 1.78)), 'paint')
    DB = Pl((0, 0, 1.89), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    for y0, y1 in ((-.68, -.02), (.02, .68)):
        slab2(h, DB, [(-2.3, y0), (-3.06, y0), (-3.06, y1), (-2.3, y1)], -.004, .014, 'paint', .005 if hi else 0, S)
        if hi: tube(h, (-2.42, (y0 + y1) / 2 - .12, 1.91), (-2.42, (y0 + y1) / 2 + .12, 1.91), .012, 'dark', 6)
    tube(h, (-2.55, -1.0, 1.67), (-2.55, -1.0, 1.98), .06, 'dark', 12 if hi else 6); h.merge(cyl(.075, .05, 12 if hi else 6), M((-2.55, -1.0, 1.98)), 'black')
    BK = Pl((-3.18, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(h, BK, rrect(1.0, .5, .04, 2, 0, .9), -.004, .02, 'paint', .006 if hi else 0, S)
    if hi:
        for y in (-.3, -.1, .1, .3): slab2(h, BK, [(y - .03, .7), (y + .03, .7), (y + .03, 1.1), (y - .03, 1.1)], .02, .035, 'paint')
    h.merge(box((.2, .5, .1), .015 if hi else .01, S), M((-3.25, 0, .55)), 'dark')
    h.merge(cyl(.05, .1, 10 if hi else 6), M((-3.33, 0, .55)), 'steel')

def wheel_disc(h, x, z, r, y0, y1, hi, holes=6):
    """a road wheel (or idler): a rubber-tyred steel disc across y0..y1 (y1 the outer face)"""
    n = 28 if hi else 12; c = (y0 + y1) / 2; w = abs(y1 - y0); so = 1 if y1 > y0 else -1
    prof = [(r * .78, -w / 2), (r * .97, -w / 2), (r, -w * .35), (r, w * .35), (r * .97, w / 2), (r * .78, w / 2)]
    h.merge(lathe_ax([(a, so * b) for a, b in prof], n, 'y'), M((x, c, z)), 'rubber')
    h.merge(lathe_ax([(0, -so * w * .3), (r * .79, -so * w * .4), (r * .79, so * w * .38), (r * .45, so * w * .44), (r * .2, so * w * .55), (0, so * w * .56)], n, 'y'), M((x, c, z)), 'paint')
    if hi:
        for k in range(holes):
            a = k / holes * math.tau
            h.merge(cyly(r * .1, .02, 10), M((x + math.cos(a) * r * .55, c + so * w * .43, z + math.sin(a) * r * .55)), 'black')
        bolts(h, [(x + math.cos(a) * r * .28, c + so * w * .56, z + math.sin(a) * r * .28) for a in [k / 6 * math.tau for k in range(6)]], (0, so, 0), 'metal', .012, .012)

def running_gear(h, hi, S):
    for s in (1, -1):
        for x, z, r in RW:
            wheel_disc(h, x, z, r, s * .82, s * 1.06, hi); wheel_disc(h, x, z, r, s * 1.11, s * 1.35, hi)
            h.merge(box((.36, .1, .08), .01 if hi else 0), Matrix.Translation((x + .14, s * .74, z + .14)) @ Matrix.Rotation(-.5, 4, 'Y'), 'dark')   # its arm
        x, z, r = IDL; wheel_disc(h, x, z, r, s * .84, s * 1.33, hi, 8)
        x, z, r = SPR; wheel_disc(h, x, z, r * .82, s * .84, s * 1.33, hi, 8)
        n = 13
        for k in range(n if hi else 0):                                                                               # the sprocket's teeth
            a = k / n * math.tau
            h.merge(box((.05, .09, .07), .008), Matrix.Translation((x + math.cos(a) * r * .9, s * 1.085, z + math.sin(a) * r * .9)) @ Matrix.Rotation(-a, 4, 'Y'), 'dark')

# ---------------------------------------------------------------------------------------------------------------- the tracks
def _hull2(pts):
    pts = sorted(set(pts)); lo = []; up = []
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def track_path(step):
    """the track loop's outer outline in (x, z), counter-clockwise, resampled every ~step metres, and its length"""
    wl = [IDL, SPR] + RW
    pts = [(round(x + math.cos(a) * (r + TT), 5), round(z + math.sin(a) * (r + TT), 5)) for x, z, r in wl for a in [k / 64 * math.tau for k in range(64)]]
    H = _hull2(pts); H.append(H[0])
    seg = [math.dist(a, b) for a, b in zip(H, H[1:])]; L = sum(seg); n = max(8, round(L / step)); out = []
    acc = [0]
    for d in seg: acc.append(acc[-1] + d)
    j = 0
    for i in range(n):
        t = i / n * L
        while acc[j + 1] < t: j += 1
        f = (t - acc[j]) / max(seg[j], 1e-9); a, b = H[j], H[j + 1]; out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    return out, L

def track_obj(name, s, hi, col, band):
    """a track loop as its own object: outer and inner faces and the two edges, u = distance round the loop / its length (one
       turn of the tread strip), v across the strip's row 'band' (v0, v1)"""
    import bmesh as _b
    P, L = track_path(.035 if hi else .1); n = len(P)
    nm = []
    for i in range(n):
        a, b = P[i - 1], P[(i + 1) % n]; tx, tz = b[0] - a[0], b[1] - a[1]; k = math.hypot(tx, tz); nm.append((tz / k, -tx / k))   # outward (ccw loop)
    Pi = [(p[0] - q[0] * TT, p[1] - q[1] * TT) for p, q in zip(P, nm)]
    y0, y1 = s * YT0, s * YT1; v0, v1 = band; vm = (v1 - v0) * .04
    bm = _b.new(); uv = bm.loops.layers.uv.new('UVMap')
    ring = lambda Q, y: [bm.verts.new((Q[i % n][0], y, Q[i % n][1])) for i in range(n + 1)]
    oA, oB, iA, iB = ring(P, y0), ring(P, y1), ring(Pi, y0), ring(Pi, y1)
    def quad(vs, us, vv):
        try: f = bm.faces.new(vs)
        except ValueError: return
        for l, uu, w in zip(f.loops, us, vv): l[uv].uv = (uu, w)
        f.material_index = V.MI['rubber']
    for i in range(n):
        u0, u1 = i / n, (i + 1) / n
        quad([oA[i], oA[i + 1], oB[i + 1], oB[i]], [u0, u1, u1, u0], [v0 + vm, v0 + vm, v1 - vm, v1 - vm])                # outer (tread)
        quad([iA[i], iB[i], iB[i + 1], iA[i + 1]], [u0, u0, u1, u1], [v0 + vm, v1 - vm, v1 - vm, v0 + vm])                # inner
        quad([iA[i], iA[i + 1], oA[i + 1], oA[i]], [u0, u1, u1, u0], [v0 + vm, v0 + vm, v0 + vm * 2, v0 + vm * 2])        # the edges
        quad([iB[i], oB[i], oB[i + 1], iB[i + 1]], [u0, u0, u1, u1], [v1 - vm * 2, v1 - vm, v1 - vm, v1 - vm * 2])
    _b.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5) if False else None
    _b.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + ('_hi' if hi else '_lo')); bm.to_mesh(me); bm.free()
    for m_ in V.MATS: me.materials.append(V.mat_get(m_))
    for m_ in V.MATS_X: me.materials.append(V.XMAT[m_])
    ob = bpy.data.objects.new(name + ('_hi' if hi else '_lo'), me); col.objects.link(ob); ob['grp'] = name; ob['lvl'] = 'hi' if hi else 'lo'
    return ob, L

BANDS = {'trk0': (.752, .998), 'trk1': (.502, .748)}       # rows 1 and 2 of the Light Tank's tread strip (tex/veh/ltank_t_*: its loop is 7.06 m, this one 7.28)
def tracks(col, hi):
    out = []
    for k, (nme, s) in enumerate((('trk0', 1), ('trk1', -1))): out.append(track_obj(nme, s, hi, col, BANDS[nme]))
    return out

# -------------------------------------------------------------------------------------------------------- the turret, the gun
def turret(t, hi, S):
    B = .025 if hi else .016
    t.merge(lathe([(.62, ZR - .1), (.82, ZR - .1), (.82, ZR), (.62, ZR)], 40 if hi else 16), M((PX, 0, 0)), 'dark')         # the ring
    if hi:
        for k in range(36):
            a = k / 36 * math.tau; t.merge(box((.05, .03, .06), .004), Matrix.Translation((PX + math.cos(a) * .835, math.sin(a) * .835, ZR - .05)) @ Matrix.Rotation(a, 4, 'Z'), 'dark')
    ped = [(-.42, -.5), (-.42, .5), (-.6, .68), (-1.9, .68), (-2.0, .56), (-2.0, -.56), (-1.9, -.68), (-.6, -.68)]
    t.merge(prism(ped, 'z', ZR, 2.0, B, S), M(), 'paint')
    if hi: edge_bolts(t, Pl((0, 0, 2.0), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -1.88, -.62, -.6, .6, .16, .002, .03, .009)
    # the ammunition bustle at the back, with its lids, vents and handles
    t.merge(prism([(-1.12, 2.0), (-1.95, 2.0), (-2.06, 2.1), (-2.06, 2.3), (-1.96, 2.38), (-1.16, 2.38), (-1.08, 2.3)], 'y', -.62, .62, B, S), M(), 'paint')
    TP = Pl((0, 0, 2.38), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    for y0, y1 in ((-.56, -.04), (.04, .56)):
        slab2(t, TP, [(-1.2, y0), (-1.9, y0), (-1.9, y1), (-1.2, y1)], -.004, .014, 'paint', .005 if hi else 0, S)
        if hi: tube(t, (-1.3, (y0 + y1) / 2 - .1, 2.4), (-1.3, (y0 + y1) / 2 + .1, 2.4), .012, 'dark', 6)
    BKP = Pl((-2.06, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    louvres(t, BKP, -.45, .45, 2.13, 2.3, 3, 'paint', 'black', .012, -.4, hi)
    for s in (1, -1):
        SP = Pl((0, s * .62, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(t, SP, [(-1.2, 2.06), (-1.95, 2.06), (-1.95, 2.32), (-1.2, 2.32)], -.004, .014, 'paint', .005 if hi else 0, S)
        if hi: edge_bolts(t, SP, -1.95, -1.2, 2.06, 2.32, .14, .014, .025, .008)
        # the trunnion cheeks (tall plates either side of the gun) and the trunnion housings
        t.merge(prism([(-.45, 2.0), (-1.15, 2.0), (-1.15, 2.55), (-.98, 2.68), (-.62, 2.64), (-.45, 2.38)], 'y', s * .44, s * .56, .015 if hi else .01, S), M(), 'paint')
        t.merge(cyly(.13, .1, 18 if hi else 10, bev=.01 if hi else 0), M((TX, s * .6, TZ)), 'dark')
        if hi: bolts(t, [(TX + math.cos(a) * .09, s * .655, TZ + math.sin(a) * .09) for a in [k / 6 * math.tau for k in range(6)]], (0, s, 0), 'metal', .01, .01)
        # the gun shield: a plate each side of the gun's slot, leaning back
        sd = Vector((-.2, 0, .62)); SH = Pl((-.38, 0, 2.0), (0, 1, 0), sd.normalized(), Vector((.62, 0, .2)).normalized())
        slab2(t, SH, [(s * .2, .02), (s * .46, .02), (s * .46, sd.length), (s * .2, sd.length)], -.02, .03, 'paint', .008 if hi else 0, S)
        if hi: bolt_row(t, SH, [(s * .42, .1 + k * .14) for k in range(4)], .03, .01)
    sd = Vector((-.2, 0, .62)); SH = Pl((-.38, 0, 2.0), (0, 1, 0), sd.normalized(), Vector((.62, 0, .2)).normalized())
    slab2(t, SH, [(-.2, sd.length - .1), (.2, sd.length - .1), (.2, sd.length), (-.2, sd.length)], -.02, .03, 'paint', .006 if hi else 0, S)
    # the layer's sight on the right, hand rails
    t.merge(box((.3, .16, .2), .015 if hi else .01, S), M((-.75, -.66, 2.3)), 'dark')
    t.merge(box((.03, .1, .07), .004 if hi else 0), M((-.59, -.66, 2.34)), 'glass')
    if hi:
        for s in (1, -1):
            tube(t, (-1.25, s * .64, 2.36), (-1.9, s * .64, 2.36), .014, 'dark', 6)
            for x in (-1.25, -1.9): tube(t, (x, s * .64, 2.3), (x, s * .64, 2.36), .012, 'dark', 6)

def gun(g, hi, S):
    B = .02 if hi else .012
    g.merge(prism([(-.17, -.13), (.17, -.13), (.19, -.06), (.19, .12), (.15, .16), (-.15, .16), (-.19, .12), (-.19, -.06)], 'x', -1.25, GX0, B, S), M((0, 0, TZ)), 'paint')   # cradle
    g.merge(box((.42, .3, .26), .02 if hi else .012, S), M((-1.45, 0, TZ - .02)), 'dark')                                   # breech
    if hi:
        tube(g, (-1.6, -.16, TZ + .05), (-1.6, -.16, TZ - .12), .015, 'steel', 6); g.merge(sphere(.03, 8, 6), M((-1.6, -.16, TZ - .13)), 'black')
        edge_bolts(g, Pl((0, .19, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0)), -1.2, -.4, TZ - .1, TZ + .12, .14, .002, .025, .009)
    C.barrel(g, (GX0, 0, TZ), GL, GR, hi)
    g.merge(cylx(GR * 1.45, .32, 16 if hi else 8, bev=.01 if hi else 0), M((GX0 + GL * .42, 0, TZ)), 'dark')               # the fume extractor
    g.merge(cylx(.065, 1.9, 14 if hi else 8), M((-.25, 0, TZ + .23)), 'steel')                                            # recuperator
    for x in (-1.0, -.4, .55): g.merge(box((.08, .16, .14), .008 if hi else 0), M((x, 0, TZ + .17)), 'dark')               # its clamps
    for s in (1, -1): g.merge(cyly(.07, .18, 12 if hi else 8), M((TX, s * .3, TZ)), 'steel')                               # trunnion stubs

def model(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    h = Part('hull', lvl); t = Part('turret', lvl); gn = Part('gun', lvl)
    cab(h, hi, S); canopy(h, hi, S); cab_deck(h, hi, S); waist(h, hi, S); rear(h, hi, S); running_gear(h, hi, S)
    wheels = []
    for k, s in enumerate((1, -1)):
        w = Part('w%d' % k, lvl); C.wheel(w, (WX, s * WY, WZ), hi, WR, WW, nuts=10, lugk=30); wheels.append(w)
    turret(t, hi, S); gun(gn, hi, S)
    return [h] + wheels + [t, gn]

TWINS = {}
LODS = {'hullL': (['hull', 'w0', 'w1'], .2), 'turretL': (['turret', 'gun'], .3)}
EXPORT = ['hull', 'w0', 'w1', 'turret', 'gun']
MUZ = (GX0 + GL + .04, 0, TZ)

def rig():
    k = 1.0
    return {'pivot': gpos((PX, 0, ZR), k), 'trun': gpos((TX, 0, TZ), k), 'muz': [gpos(MUZ, k)],
            'elevIdle': .06, 'elevMin': -.04, 'elevMax': 1.0, 'lobEl': .55,
            'exhaust': gpos((-2.55, -1.0, 2.0), k), 'skirts': [],
            'tracks': [gpos((WX, s * WY, 0), k)[0::2] for s in (1, -1)] + [gpos((-2.9, s * 1.085, 0), k)[0::2] for s in (1, -1)],
            'wheels': [['w%d' % kk, gpos((WX, s * WY, WZ), k)] for kk, s in enumerate((1, -1))],
            'recoil': .3, 'guns': ['gun'], 'pods': [], 'linkRecoil': False, 'oneTex': True, 'trkTex': 'ltank'}
