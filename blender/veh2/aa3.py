# The Light and Medium AA, v3 (Andrew's references again, 2026-11-24): closer to the pictures and more detailed.
#   qaa  = Light AA (NAAGS): a long armoured pickup. Faceted hood with a raised centre panel, a split raked windscreen, a sensor
#          turret and a light bar on the cab roof, angular fender flares, tall bed sides with three jerry cans and an ammo-box rack
#          on them; in the bed a twin-twin cannon turret on a hexagonal pedestal.
#   flak = Medium AA (MAA-88): an 8x8 APC. The hull is narrow between the wheels (coil springs showing) and wide above them; a long
#          shallow glacis with the driver's hatch and periscopes, headlamp boxes and a bull bar; sloped upper sides with the army
#          stripe and a door; a squat turret with a twin-barrel cannon pod each side, a four-missile pod and a radar panel.
# The cannons elevate on their trunnions to aim at aircraft (rig.trun). Blender axes, metres (X forward, Y left, Z up).
from vk2lib import *
from vk2lib import _bev
from vk2lib import tube as _tube

OLIVE = 'paint'
def _tb(hi):
    def t(P, a, b, r, mat, n=8): _tube(P, a, b, r, mat, n if hi else max(5, n * 6 // 10))
    return t

def _sym(half):
    """a closed outline from its left half [(y, z) ...] (y >= 0, bottom first): mirrored onto the right"""
    return [(-y, z) for (y, z) in half] + [(y, z) for (y, z) in reversed(half)]

# ============================================================================================================ Light AA (qaa)
QWH = {'wFL': (1.45, 1.02), 'wFR': (1.45, -1.02), 'wRL': (-1.75, 1.02), 'wRR': (-1.75, -1.02)}
QPX, QTZ, QTX = -1.55, 2.2, -1.5           # turret pivot x, trunnion height and x (v3b: lower, like the picture)

def qaa(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .025; tube = _tb(hi)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); out = []
    WR, WW, WZ = .5, .4, .5
    # ---------------------------------------------------------------- chassis, axles, coil-over springs
    for y in (.42, -.42): hull.merge(box((4.7, .1, .16), .01, S), M((-.2, y, .62)), 'dark')
    for x in (1.45, -1.75):
        hull.merge(cyl(.075, 1.84, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.17, 12, 8), M((x, 0, WZ), scale=(1, .8, .8)), 'dark')
        for y in (.56, -.56):
            tube(hull, (x - .14, y, WZ + .03), (x - .26, y * .92, .95), .045, 'steel')
            if hi:
                for i in range(6): hull.merge(cyl(.07, .018, 10), M(Vector((x - .14, y, WZ + .03)).lerp(Vector((x - .26, y * .92, .95)), .2 + i * .11), (0, -.25, 0)), 'dark')
    hull.merge(slab(1.0, 2.1, -.5, .5, .5, .66, 0, .14, 0, .01, S), M(), 'dark')                                        # skid plate
    # ---------------------------------------------------------------- body: rocker tub, faceted hood with a raised centre panel
    hull.merge(slab(-2.55, 2.08, -.78, .78, .7, 1.04, 0, 0, 0, B, S), M(), OLIVE)
    def hood(wb, zb, zs, wt, zt): return _sym([(wb, zb), (wb, zs), (wt, zt)])
    loft(hull, [(.85, hood(.78, .98, 1.3, .44, 1.44)), (1.95, hood(.76, .98, 1.2, .42, 1.31)), (2.12, hood(.72, 1.0, 1.12, .38, 1.2))], OLIVE, .012 if hi else 0, S)
    loft(hull, [(.86, _sym([(.4, 1.4), (.34, 1.48)])), (1.9, _sym([(.38, 1.28), (.32, 1.35)]))], OLIVE, .01 if hi else 0, S)   # centre panel
    if hi:
        for s in (1, -1):   # crease lines, louvres, bolts along the shoulders
            for a, b in [((.9, s * .43, 1.43), (1.9, s * .41, 1.31)), ((.9, s * .77, 1.3), (1.95, s * .75, 1.2))]: tube(hull, a, b, .008, 'dark', 6)
            for i in range(5): hull.merge(box((.05, .2, .02), .004), M((1.3 + i * .09, s * .6, 1.33 - i * .012), (0, -.12, 0)), 'dark')
        hull.merge(box((.18, .3, .05), .006), M((1.2, 0, 1.4), (0, -.12, 0)), 'dark')                                    # hood vent
    # the nose: a sloped face with a slatted grille, headlamps in black boxes, indicators
    hull.merge(slab(1.92, 2.16, -.76, .76, .72, 1.04, 0, .06, 0, .015, S), M(), OLIVE)
    hull.merge(box((.05, .74, .26), .008, S), M((2.15, 0, .9)), 'dark')
    if hi:
        for i in range(9): hull.merge(box((.03, .022, .22), .004), M((2.175, -.32 + i * .08, .9)), 'black')
    for s in (1, -1):
        hull.merge(box((.1, .22, .14), .012, S), M((2.1, s * .6, 1.08)), 'black'); hull.merge(box((.02, .17, .09), .004), M((2.155, s * .6, 1.08)), 'lamp')
        hull.merge(box((.02, .06, .04), .003), M((2.16, s * .73, .98)), 'beacon')
    # bumper, bull bar, winch, tow hooks
    hull.merge(box((.16, 1.74, .22), .02, S), M((2.2, 0, .74)), 'dark')
    hull.merge(cyl(.09, .46, 12), M((2.24, 0, .86), (math.pi / 2, 0, 0)), 'steel')
    if hi: hull.merge(box((.06, .26, .05), .006), M((2.32, 0, .82)), 'metal')
    for s in (1, -1):
        hull.merge(box((.1, .08, .12), .012), M((2.3, s * .62, .66)), 'red')
        tube(hull, (2.26, s * .3, .84), (2.3, s * .3, 1.24), .035, 'black'); tube(hull, (2.26, s * .8, .78), (2.29, s * .66, 1.16), .03, 'black')
        tube(hull, (2.29, s * .66, 1.16), (2.3, s * .3, 1.24), .03, 'black')
    tube(hull, (2.3, .3, 1.24), (2.3, -.3, 1.24), .035, 'black'); tube(hull, (2.28, .3, 1.02), (2.28, -.3, 1.02), .025, 'black')
    # ---------------------------------------------------------------- angular fender flares (few facets), their mud flaps
    for (x, s) in [(1.45, 1), (1.45, -1), (-1.75, 1), (-1.75, -1)]:
        arch(hull, x, WZ, WR + .1, s * .74, s * 1.27, .3, math.pi - .3, 5, .04, OLIVE, lip=.02, hi=hi, boltmat='metal')
        hull.merge(box((.02, .42, .3), .004), M((x - .62, s * 1.0, .38)), 'rubber')
    # ---------------------------------------------------------------- the cab: door belt, raked greenhouse, split windscreen
    hull.merge(slab(-.45, .86, -.81, .81, 1.0, 1.48, 0, 0, 0, B, S), M(), OLIVE)
    hull.merge(slab(-.45, .86, -.75, .75, 1.46, 2.02, 0, .42, .08, B, S), M(), OLIVE)
    for s in (1, -1):   # two framed panes (heavy armoured frames), a centre post
        hull.merge(box((.04, .5, .32), .006), M((.665, s * .31, 1.75), (0, -.64, 0)), 'glass')
        hull.merge(box((.035, .6, .42), .008), M((.655, s * .31, 1.745), (0, -.64, 0)), 'dark')
        hull.merge(box((.05, .6, .04), .006), M((.79, s * .31, 1.56), (0, -.64, 0)), 'dark'); hull.merge(box((.05, .6, .04), .006), M((.52, s * .31, 1.93), (0, -.64, 0)), 'dark')
        hull.merge(box((.05, .04, .44), .006), M((.665, s * .6, 1.75), (0, -.64, 0)), 'dark')
    hull.merge(box((.06, .08, .46), .008), M((.67, 0, 1.75), (0, -.64, 0)), OLIVE)
    hull.merge(box((.05, 1.3, .05), .008), M((.86, 0, 1.47)), 'dark')                                                    # scuttle
    for s in (1, -1):
        # the door: plate with its seams, window with a frame, handle, hinges, the army emblem; a slot window behind it
        hull.merge(box((.84, .03, .44), .01, S), M((.22, s * .815, 1.24)), OLIVE)
        if hi:
            for z in (1.02, 1.46): hull.merge(box((.86, .012, .012), .002), M((.22, s * .832, z)), 'dark')
            for x in (-.21, .65): hull.merge(box((.012, .012, .46), .002), M((x, s * .832, 1.24)), 'dark')
            for z in (1.12, 1.38): hull.merge(cyl(.022, .1, 8), M((.62, s * .835, z)), 'dark')
        hull.merge(box((.5, .02, .28), .006), M((.26, s * .705, 1.74)), 'glass')
        hull.merge(box((.56, .03, .04), .006), M((.26, s * .71, 1.89)), 'dark'); hull.merge(box((.56, .03, .04), .006), M((.26, s * .725, 1.59)), 'dark')
        hull.merge(box((.09, .02, .3), .006), M((-.33, s * .705, 1.72)), 'glass')
        hull.merge(box((.1, .035, .03), .006), M((-.1, s * .835, 1.36)), 'metal')
        hull.merge(cyl(.11, .012, 16), M((.25, s * .833, 1.2), (math.pi / 2, 0, 0)), 'team')                              # emblem
        tube(hull, (.74, s * .72, 1.56), (.86, s * .95, 1.6), .015, 'black'); hull.merge(box((.05, .1, .17), .012), M((.86, s * .98, 1.6)), 'black')   # mirror
        # the step under the door on two hangers
        hull.merge(box((.34, .14, .04), .006), M((.24, s * .92, .6)), 'black')
        for dx in (-.14, .14): tube(hull, (.24 + dx, s * .92, .6), (.24 + dx, s * .82, .76), .015, 'black', 6)
        if hi: bolts(hull, line((-2.4, s * .782, .78), (2.0, s * .782, .78), 22), (0, s, 0))
    # roof: plate, light bar along its front edge, the sensor turret, a dark roof hatch
    hull.merge(slab(-.45, .44, -.67, .67, 2.0, 2.05, 0, .03, .03, .01, S), M(), OLIVE)
    hull.merge(box((.1, 1.0, .07), .01, S), M((.4, 0, 2.08)), 'dark'); hull.merge(box((.02, .92, .04), .004), M((.455, 0, 2.08)), 'lamp')
    hull.merge(cyl(.1, .07, 16), M((.15, 0, 2.08)), 'dark'); hull.merge(cyl(.06, .08, 12), M((.15, 0, 2.15)), 'dark')
    hull.merge(box((.2, .22, .16), .02, S), M((.15, 0, 2.27)), OLIVE)
    hull.merge(cyl(.055, .03, 14), M((.26, .04, 2.28), (0, math.pi / 2, 0)), 'glass'); hull.merge(cyl(.03, .03, 12), M((.26, -.06, 2.25), (0, math.pi / 2, 0)), 'glass')
    hull.merge(box((.44, .52, .04), .008, S), M((-.2, 0, 2.07)), 'dark')
    if hi:
        for i in range(6): hull.merge(box((.4, .02, .015), .003), M((-.2, -.2 + i * .08, 2.09)), 'mesh')
    hull.merge(slab(-.5, -.43, -.75, .75, 1.0, 2.02, 0, 0, 0, .01, 1), M(), OLIVE)                                        # cab back wall
    # ---------------------------------------------------------------- the bed: tall sides with the army stripe, tailgate
    hull.merge(box((2.05, 1.5, .06), .01, S), M((-1.52, 0, .98)), 'dark')
    if hi:
        for y in [i * .12 - .66 for i in range(12)]: hull.merge(box((2.0, .03, .02), .005), M((-1.52, y, 1.02)), 'steel')
    for s in (1, -1):
        hull.merge(slab(-2.55, -.48, s * .76 - .05, s * .76 + .05, 1.0, 1.44, 0, 0, 0, .012, S), M(), OLIVE)
        hull.merge(box((2.07, .12, .04), .006), M((-1.515, s * .76, 1.46)), 'dark')                                       # rail cap
        hull.merge(box((1.9, .02, .07), .004), M((-1.5, s * .812, 1.3)), 'team')                                          # stripe
        if hi:
            bolts(hull, line((-2.45, s * .812, 1.38), (-.6, s * .812, 1.38), 12), (0, s, 0))
            for x in (-1.0, -2.0): hull.merge(box((.012, .012, .42), .002), M((x, s * .813, 1.22)), 'dark')
        # three jerry cans in a frame on the bed side, between the cab and the rear wheel
        for i in range(3):
            xc = -.68 - i * .21
            hull.merge(box((.19, .13, .42), .015 if hi else .006, S), M((xc, s * .9, 1.03)), OLIVE)
            hull.merge(box((.06, .04, .05), .006), M((xc - .04, s * .9, 1.27)), 'dark')
            if hi: hull.merge(box((.17, .135, .02), .003), M((xc, s * .9, 1.1)), OLIVE)
        for z in (.86, 1.2): hull.merge(box((.68, .04, .03), .004), M((-.89, s * .97, z)), 'black')
        # an ammo-box rack above the rear wheel
        for i in range(3):
            xa = -1.47 - i * .25
            hull.merge(box((.22, .17, .2), .012, S), M((xa, s * .92, 1.3)), 'olive')
            if hi: hull.merge(box((.06, .02, .03), .004), M((xa, s * 1.007, 1.35)), 'metal')
        hull.merge(box((.8, .2, .03), .004), M((-1.72, s * .92, 1.185)), 'black')
        for xa in (-1.32, -2.12): hull.merge(box((.03, .03, .26), .004), M((xa, s * 1.01, 1.3)), 'black')
    hull.merge(box((.08, 1.56, .52), .012, S), M((-2.53, 0, 1.16)), OLIVE)                                                 # tailgate
    if hi: hull.merge(box((.012, 1.4, .012), .002), M((-2.575, 0, 1.3)), 'dark')
    for s in (1, -1):
        hull.merge(box((.03, .14, .08), .005), M((-2.575, s * .62, 1.12)), 'taillamp'); hull.merge(box((.03, .08, .06), .005), M((-2.575, s * .46, 1.12)), 'lamp')
    hull.merge(box((.14, 1.6, .18), .02, S), M((-2.62, 0, .72)), 'dark'); hull.merge(box((.22, .1, .08), .01), M((-2.74, 0, .66)), 'dark')
    tube(hull, (-1.4, -.62, .62), (-2.6, -.62, .64), .045, 'black', 10)
    out.append(hull)
    for n, (x, y) in QWH.items():
        w = Part(n, lvl); tyre(w, (x, y, WZ), WR, WW, hi, n=28 if hi else 16, lugs=8, cover=True, covermat=OLIVE); out.append(w)
    # ---------------------------------------------------------------- turret: hexagonal pedestal, the head between the cannon pods
    px = QPX; TZ = QTZ
    tur.merge(cyl(.6, .1, 32 if hi else 16), M((px, 0, 1.06)), 'dark')
    tur.merge(cyl(.64, .5, 6, r2=.52), M((px, 0, 1.34)), OLIVE)                                                         # hexagonal armoured base
    if hi:
        bolts(tur, [(px + .55 * math.cos(a), .55 * math.sin(a), 1.115) for a in [k * math.tau / 12 for k in range(12)]], (0, 0, 1))
        for k in range(6): tur.merge(box((.012, .5, .3), .002), M((px + .6 * math.cos(k * math.tau / 6), .6 * math.sin(k * math.tau / 6), 1.34), (0, 0, k * math.tau / 6)), 'dark')
    loft(tur, [(px - .5, _sym([(.42, 1.56), (.44, 2.18), (.32, 2.46)])), (px + .18, _sym([(.42, 1.56), (.44, 2.24), (.32, 2.52)])),
               (px + .5, _sym([(.36, 1.6), (.38, 2.1), (.26, 2.32)]))], OLIVE, .015 if hi else 0, S)
    tur.merge(box((.14, .2, .14), .015, S), M((px + .46, .16, 2.16), (0, -.4, 0)), 'dark')                                 # optics box
    tur.merge(box((.02, .14, .08), .004), M((px + .53, .16, 2.19), (0, -.4, 0)), 'glass')
    tur.merge(box((.22, .18, .12), .015, S), M((px - .08, -.12, 2.56)), OLIVE); tur.merge(box((.02, .12, .06), .004), M((px + .035, -.12, 2.57)), 'glass')   # sight
    tur.merge(cyl(.13, .03, 16), M((px - .28, .12, 2.5)), 'dark')                                                        # hatch
    tur.merge(box((.05, .7, .05), .006), M((px - .3, 0, 2.3)), 'team')
    tur.merge(box((.3, .24, .2), .015, S), M((px - .62, -.22, 1.78)), 'olive')                                           # ammo bin at its back
    tur.merge(box((.12, 1.2, .14), .015, S), M((QTX, 0, TZ)), 'dark')                                                    # trunnion beam
    for g, s in ((gL, 1), (gR, -1)):
        y = s * .6
        loft(g, [(QTX - .32, [(y - .15, TZ - .2), (y + .15, TZ - .2), (y + .15, TZ + .18), (y - .15, TZ + .18)]),
                 (QTX + .3, [(y - .16, TZ - .22), (y + .16, TZ - .22), (y + .16, TZ + .2), (y - .16, TZ + .2)]),
                 (QTX + .46, [(y - .12, TZ - .14), (y + .12, TZ - .14), (y + .12, TZ + .1), (y - .12, TZ + .1)])], OLIVE, .012 if hi else 0, S)
        g.merge(cyl(.1, .012, 16), M((QTX + .02, y + s * .165, TZ), (math.pi / 2, 0, 0)), 'team')
        if hi:
            for i in range(4): g.merge(box((.012, .012, .3), .002), M((QTX - .25 + i * .14, y + s * .162, TZ)), 'dark')
        for dz in (.07, -.07):
            g.merge(cyl(.03, 1.12, 12 if hi else 8), M((QTX + 1.02, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.046, .34, 12 if hi else 8), M((QTX + .64, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')              # jacket
            g.merge(cyl(.042, .1, 12 if hi else 8), M((QTX + 1.55, y, TZ + dz), (0, math.pi / 2, 0)), 'black')            # muzzle
            if hi:
                for k in range(4): g.merge(cyl(.05, .015, 12), M((QTX + .5 + k * .09, y, TZ + dz), (0, math.pi / 2, 0)), 'black')
    out += [tur, gL, gR]
    return out

def qaa_rig():
    k = .95; TZ = QTZ
    return {'pivot': gpos((QPX, 0, 1.5), k), 'muz': [gpos((QTX + 1.62, .6, TZ), k), gpos((QTX + 1.62, -.6, TZ), k)],
            'trun': gpos((QTX, 0, TZ), k), 'elevIdle': .45, 'elevMin': 0, 'elevMax': 1.35,
            'exhaust': gpos((-2.62, -.62, .64), k), 'skirts': [], 'tracks': [gpos((x, y, 0), k)[0::2] for (x, y) in QWH.values()],
            'recoil': .06, 'guns': ['gunL', 'gunR'], 'pods': [],
            'wheels': [[n, gpos((x, y, .5), k)] for n, (x, y) in QWH.items()]}

# ============================================================================================================ Medium AA (flak)
FAX = [1.72, .6, -.6, -1.72]
FPX, FTX, FTZ = -.1, 0.0, 2.42                 # turret pivot x, trunnion x / height

def flak(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .03; tube = _tb(hi)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); rad = Part('radar', lvl)
    WR, WW, WZ = .5, .42, .5
    for y in (.4, -.4): hull.merge(box((4.6, .14, .2), .01, S), M((0, y, .66)), 'dark')
    for x in FAX:
        hull.merge(cyl(.07, 1.6, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark')
        for s in (1, -1):
            tyre(hull, (x, s * .98, WZ), WR, WW, hi, n=26 if hi else 16, lugs=8, cover=True, covermat=OLIVE)
            # suspension arm and a coil spring up to the sponson
            tube(hull, (x, s * .5, WZ), (x, s * .7, WZ), .06, 'dark', 10)
            tube(hull, (x - .05, s * .69, WZ + .08), (x - .05, s * .69, 1.12), .03, 'steel', 8)
            if hi:
                for i in range(7): hull.merge(cyl(.065, .022, 12), M((x - .05, s * .69, WZ + .16 + i * .062)), 'dark')
    for s in (1, -1):   # (v3b) coil-over springs in the gaps between neighbouring wheels, as in the picture
        for xg in [(a + b) / 2 for a, b in zip(FAX, FAX[1:])]:
            tube(hull, (xg, s * .82, .8), (xg, s * .82, 1.12), .022, 'steel', 8); hull.merge(cyl(.04, .08, 10), M((xg, s * .82, .82)), 'dark')
            if hi:
                for i in range(5): hull.merge(cyl(.05, .02, 12), M((xg, s * .82, .88 + i * .045)), 'black' if i % 2 else 'dark')
            else: hull.merge(cyl(.048, .22, 8), M((xg, s * .82, .98)), 'dark')
    # ---------------------------------------------------------------- the hull: lofted sections, narrow between the wheels
    def sec(lw, lb, lt, sw, st, rw, rz): return _sym([(lw, lb), (lw, lt), (sw, lt), (sw, st), (rw, rz)])
    full = sec(.62, .68, 1.1, 1.0, 1.48, .8, 1.98)
    loft(hull, [(-2.5, sec(.62, .74, 1.1, 1.0, 1.48, .8, 1.9)), (-2.36, full), (1.15, full),
                (2.56, sec(.5, .95, 1.05, .78, 1.12, .62, 1.2))], OLIVE, .02 if hi else 0, S)
    GA = math.atan2(.78, 1.41)                                                                                            # glacis slope
    gz = lambda x: 1.98 - (x - 1.15) * .78 / 1.41
    for s in (1, -1):   # the sponson's underside edge and a liner over each wheel
        hull.merge(box((4.4, .06, .05), .008), M((-.25, s * .97, 1.1)), 'dark')
        for x in FAX: hull.merge(box((1.06, .28, .03), .006), M((x, s * .98, 1.08)), 'dark')
    # glacis: the driver's hatch with periscopes, headlamp boxes at its lower corners, plate seams, tow eyes
    hull.merge(box((.56, .46, .08), .015, S), M((1.72, 0, gz(1.72) + .03), (0, GA, 0)), OLIVE)
    hull.merge(box((.14, .4, .1), .012, S), M((1.48, 0, gz(1.48) + .1), (0, GA, 0)), 'dark')
    for k in range(3): hull.merge(box((.03, .09, .05), .004), M((1.555, -.12 + k * .12, gz(1.555) + .13), (0, GA, 0)), 'glass')
    tube(hull, (1.8, .12, gz(1.8) + .09), (1.95, .02, gz(1.95) + .1), .015, 'black', 6)                                  # hatch lever
    for s in (1, -1):
        hull.merge(box((.18, .2, .15), .015, S), M((2.38, s * .58, gz(2.38) + .05), (0, GA, 0)), OLIVE)
        hull.merge(box((.02, .14, .09), .004), M((2.47, s * .58, gz(2.47) + .02)), 'lamp')
        if hi:
            tube(hull, (1.2, s * .6, gz(1.2) + .005), (2.5, s * .48, gz(2.5) + .005), .008, 'dark', 6)
            bolts(hull, line((1.25, s * .74, gz(1.25) + .004), (2.45, s * .6, gz(2.45) + .004), 8), (math.sin(GA), 0, math.cos(GA)))
    # nose plate grille, bull bar with tow shackles
    hull.merge(box((.03, .9, .16), .006), M((2.565, 0, 1.1)), 'dark')
    if hi:
        for i in range(8): hull.merge(box((.02, .05, .14), .003), M((2.58, -.35 + i * .1, 1.1)), 'black')
    for s in (1, -1):
        tube(hull, (2.5, s * .62, .9), (2.74, s * .62, .98), .035, 'black'); tube(hull, (2.74, s * .62, .98), (2.74, s * .62, 1.3), .035, 'black')
        tube(hull, (2.74, s * .25, .95), (2.74, s * .25, 1.28), .03, 'black')
        tube(hull, (2.62, s * .42, .86), (2.7, s * .42, .74), .025, 'metal', 6); tube(hull, (2.7, s * .42, .74), (2.62, s * .42, .7), .025, 'metal', 6)   # shackle
    tube(hull, (2.74, .62, 1.3), (2.74, -.62, 1.3), .035, 'black'); tube(hull, (2.74, .62, 1.06), (2.74, -.62, 1.06), .03, 'black')
    # sides: the army stripe on the sloped upper band, the door, vision blocks, stowage, bolts
    SL = math.atan2(.2, .5)
    for s in (1, -1):
        hull.merge(box((3.4, .02, .07), .004), M((-.55, s * .968, 1.57), (s * SL, 0, 0)), 'team')
        hull.merge(box((.64, .03, .36), .01, S), M((.0, s * 1.01, 1.3)), OLIVE)                                          # door, lower
        hull.merge(box((.64, .03, .44), .01, S), M((.0, s * .915, 1.73), (s * SL, 0, 0)), OLIVE)                          # door, upper
        hull.merge(box((.24, .02, .15), .004), M((.06, s * .935, 1.78), (s * SL, 0, 0)), 'glass')
        hull.merge(box((.1, .035, .03), .006), M((-.22, s * 1.03, 1.38)), 'metal')
        if hi:
            for z in (1.2, 1.4): hull.merge(cyl(.022, .1, 8), M((.3, s * 1.03, z)), 'dark')
            bolts(hull, line((-2.3, s * .82, 1.94), (1.1, s * .82, 1.94), 16), (0, s * math.cos(SL), math.sin(SL)))
            bolts(hull, line((-2.3, s * 1.012, 1.16), (1.2, s * 1.012, 1.16), 16), (0, s, 0))
        hull.merge(box((.08, .16, .08), .006), M((1.0, s * .87, 1.86), (s * SL, 0, 0)), 'glass')                          # vision block
        hull.merge(box((.03, .16, .08), .005), M((-2.51, s * .68, 1.45)), 'taillamp')
    # roof: hatches, the engine grille at the back, a stowage box on the rear corner; the rear door
    hull.merge(cyl(.95, .08, 40 if hi else 20), M((FPX, 0, 2.02)), 'dark')                                                 # turret ring
    hull.merge(box((.42, .42, .05), .01, S), M((1.0, -.38, 2.0)), 'dark'); hull.merge(box((.38, .38, .04), .008), M((1.0, -.38, 2.03)), OLIVE)
    hull.merge(box((.7, .9, .04), .006), M((-1.95, 0, 1.99)), 'dark')
    if hi:
        for i in range(9): hull.merge(box((.62, .03, .02), .004), M((-1.95, -.4 + i * .1, 2.02)), 'black')
    hull.merge(box((.42, .36, .3), .02, S), M((-2.2, -.5, 2.13)), OLIVE); hull.merge(box((.44, .38, .03), .004), M((-2.2, -.5, 2.22)), 'dark')
    hull.merge(box((.04, .74, .62), .01, S), M((-2.51, 0, 1.38)), OLIVE)
    if hi: hull.merge(box((.06, .1, .04), .006), M((-2.54, -.2, 1.4)), 'metal')
    hull.merge(box((.06, 1.5, .2), .015, S), M((-2.53, 0, .84)), 'dark')
    # ---------------------------------------------------------------- turret: squat faceted body, missile pod, radar mast
    px = FPX; TZ = FTZ
    loft(tur, [(px - .95, _sym([(.62, 2.06), (.62, 2.6), (.5, 2.72)])), (px + .45, _sym([(.62, 2.06), (.62, 2.62), (.5, 2.74)])),
               (px + .75, _sym([(.5, 2.06), (.5, 2.4), (.38, 2.52)]))], OLIVE, .02 if hi else 0, S)
    tur.merge(box((.3, 1.86, .36), .02, S), M((FTX, 0, TZ)), 'dark')                                                      # trunnion beam
    tur.merge(box((.06, 1.26, .05), .006), M((px + .1, 0, 2.75)), 'team')
    tur.merge(cyl(.2, .05, 20), M((px - .45, .25, 2.73)), 'dark'); tur.merge(box((.22, .2, .14), .015, S), M((px - .1, -.3, 2.8)), OLIVE)   # hatch, sight
    tur.merge(box((.02, .14, .08), .004), M((px + .015, -.3, 2.82)), 'glass')
    # the missile pod, front left: a box with four tubes, red noses
    tur.merge(box((.42, .38, .36), .02, S), M((px + .96, .26, 2.36)), OLIVE)
    for (yy, zz) in [(.17, .09), (.35, .09), (.17, -.09), (.35, -.09)]:
        tur.merge(cyl(.06, .04, 14), M((px + 1.18, yy, 2.36 + zz), (0, math.pi / 2, 0)), 'dark')
        tur.merge(cyl(.045, .1, 12, r2=.008), M((px + 1.22, yy, 2.36 + zz), (0, math.pi / 2, 0)), 'red')
    tur.merge(box((.34, .26, .3), .02, S), M((px + .9, -.28, 2.32)), OLIVE)                                              # sensor box, front right
    tur.merge(box((.02, .16, .1), .004), M((px + 1.075, -.28, 2.36)), 'glass')
    for s in (1, -1):   # smoke dischargers on the rear corners
        for k in range(3): tur.merge(cyl(.04, .2, 10), M((px - .9, s * (.36 + k * .08), 2.5), (0, math.pi / 2 - .5, 0)), 'dark')
    MX = (px - .7, -.32)
    tur.merge(box((.14, .14, .5), .015, S), M((MX[0], MX[1], 3.0)), 'dark')                                              # radar mast
    RAD = (MX[0], MX[1], 3.25)
    rad.merge(cyl(.07, .1, 12), M(RAD), 'dark'); rad.merge(box((.1, .16, .2), .01), M((RAD[0] + .02, RAD[1], RAD[2] + .12)), 'dark')
    rad.merge(box((.07, .95, .56), .02, S), M((RAD[0] + .06, RAD[1], RAD[2] + .42), (0, -.28, 0)), OLIVE)
    rad.merge(box((.02, .86, .48), .004), M((RAD[0] + .1, RAD[1], RAD[2] + .43), (0, -.28, 0)), 'dark')
    # the cannon pods: an armoured box each side with two long barrels (perforated jackets, muzzle brakes); they elevate
    for g, s in ((gL, 1), (gR, -1)):
        y = s * .84
        loft(g, [(FTX - .4, [(y - .15, TZ - .2), (y + .15, TZ - .2), (y + .15, TZ + .2), (y - .15, TZ + .2)]),
                 (FTX + .36, [(y - .16, TZ - .22), (y + .16, TZ - .22), (y + .16, TZ + .22), (y - .16, TZ + .22)]),
                 (FTX + .52, [(y - .12, TZ - .15), (y + .12, TZ - .15), (y + .12, TZ + .12), (y - .12, TZ + .12)])], OLIVE, .015 if hi else 0, S)
        g.merge(box((.3, .03, .06), .006), M((FTX - .02, y + s * .165, TZ + .1)), 'team')
        for dz in (.08, -.08):
            g.merge(cyl(.035, 1.5, 12 if hi else 8), M((FTX + 1.24, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.052, .5, 12 if hi else 8), M((FTX + .76, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')               # jacket
            g.merge(cyl(.05, .16, 12 if hi else 8), M((FTX + 1.98, y, TZ + dz), (0, math.pi / 2, 0)), 'black')            # muzzle brake
            if hi:
                for k in range(5): g.merge(cyl(.056, .018, 12), M((FTX + .58 + k * .09, y, TZ + dz), (0, math.pi / 2, 0)), 'black')
                for k in range(3): g.merge(box((.04, .12, .015), .003), M((FTX + 1.94 + k * .04, y, TZ + dz)), 'dark')
    return [hull, tur, gL, gR, rad]

def flak_rig():
    k = .95; TZ = FTZ; MX = (FPX - .7, -.32)
    return {'pivot': gpos((FPX, 0, 1.5), k), 'muz': [gpos((FTX + 2.08, .84, TZ), k), gpos((FTX + 2.08, -.84, TZ), k)],
            'trun': gpos((FTX, 0, TZ), k), 'elevIdle': .2, 'elevMin': -.05, 'elevMax': 1.15,
            'radar': gpos((MX[0], MX[1], 3.25), k), 'radarTur': True,
            'exhaust': gpos((-2.3, -.7, 2.0), k), 'skirts': [], 'tracks': [gpos((x, s * .98, 0), k)[0::2] for x in (1.72, -1.72) for s in (1, -1)],
            'recoil': .08, 'guns': ['gunL', 'gunR'], 'pods': [], 'linkRecoil': False}
