# The anti-air family, v2 (Andrew's references, 2026-11-24), on the Blender kit:
#   sam  = Heavy AA: a 6x6 armoured truck; on the rear deck a turntable with a four-cell launcher box on trunnions (big gear
#          wheels each side), a sensor mast with a turning cross radar and camera head, and four stabiliser legs set down.
#   flak = Medium AA: an 8x8 APC (MAA-88); a turret with a twin-barrel cannon pod each side, a four-missile pod in the middle
#          and a radar panel on a mast at the back.
#   qaa  = Light AA: an armoured pickup with a twin-twin cannon turret in the bed and a camera ball on the cab roof.
# The launcher / cannons turn with the turret and elevate on their trunnions to aim at aircraft (rig.trun, elevIdle, elevMax).
# Blender axes, metres (X forward, Y left, Z up).
from vk2lib import *
from vk2lib import _bev
from vk2lib import tube as _tube

OLIVE = 'paint'          # the kit's olive drab
def _tb(hi):
    def t(P, a, b, r, mat, n=8): _tube(P, a, b, r, mat, n if hi else max(5, n * 6 // 10))
    return t

def stripes(P, x0, x1, y, z, w, s, mat='hazard'):
    """a hazard-striped strip (the hazard paint is striped by itself)"""
    P.merge(box((x1 - x0, w, .012), .002), M(((x0 + x1) / 2, y, z)), mat)

def cab_armoured(P, x0, x1, w, z0, z1, hi, S, B, mat=OLIVE):
    """a faceted armoured cab: sloped nose plates, a slit window band, a raked roof edge"""
    P.merge(slab(x0, x1, -w, w, z0, z1, 0, .32, .1, B, S), M(), mat)
    P.merge(slab(x1 - .04, x1 + .22, -w + .06, w - .06, z0, z0 + (z1 - z0) * .55, 0, .14, .06, B, S), M(), mat)     # nose plate
    P.merge(box((.05, w * 1.6, .16), .01), M((x1 - .2, 0, z1 - .34), (0, -.5, 0)), 'glass')                         # window band
    P.merge(box((.06, w * 1.7, .05), .01), M((x1 - .14, 0, z1 - .22), (0, -.5, 0)), 'black')

def sam(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .03; tube = _tb(hi)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gun = Part('gun', lvl); rad = Part('radar', lvl); xparts = []
    WRr, WWw, WZz = .56, .44, .56
    AX = [2.0, -.95, -2.15]
    # chassis + axles
    for y in (.46, -.46): hull.merge(box((5.4, .14, .22), .01, S), M((-.05, y, .82)), 'dark')
    for x in AX:
        hull.merge(cyl(.08, 1.8, 10), M((x, 0, WZz), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.2, 12, 8), M((x, 0, WZz), scale=(1, .8, .8)), 'dark')
        for s in (1, -1): tyre(hull, (x, s * 1.02, WZz), WRr, WWw, hi, n=26 if hi else 16, lugs=8, cover=True, covermat=OLIVE)
    # cab (front): (v3) an armoured truck cab that sits ABOVE the front wheels (it used to cut through them), a narrow lower
    # body between them, flared fenders, a split windscreen under a visor, side windows, grille, lamps, mirrors, roof kit
    cx0, cx1, cw = 1.15, 2.75, 1.12; CZ = 1.22                                    # CZ: the cab floor, clear of the tyre tops (1.15)
    hull.merge(slab(cx0, cx1, -.74, .74, .9, CZ + .04, 0, 0, 0, B, S), M(), OLIVE)                                  # lower body
    hull.merge(slab(cx0, cx1, -cw, cw, CZ, 2.55, 0, .36, .12, B, S), M(), OLIVE)
    hull.merge(slab(cx1 - .02, cx1 + .3, -1.04, 1.04, .82, 1.75, 0, .18, .06, B, S), M(), OLIVE)                    # engine nose
    hull.merge(slab(cx1 + .2, cx1 + .36, -1.0, 1.0, .74, 1.08, 0, .04, 0, .015, S), M(), 'dark')                      # bumper
    for s in (1, -1):   # the windscreen: two panes with a centre post, frames, wipers; a visor over it
        hull.merge(box((.06, .74, .4), .01), M((cx1 - .28, s * .4, 2.15), (0, -.42, 0)), 'glass')
        hull.merge(box((.07, .8, .05), .008), M((cx1 - .2, s * .4, 1.96), (0, -.42, 0)), 'black'); hull.merge(box((.07, .8, .05), .008), M((cx1 - .37, s * .4, 2.33), (0, -.42, 0)), 'black')
        if hi: hull.merge(box((.02, .5, .02), .003), M((cx1 - .2, s * .38, 1.99), (0, -.42, .25 * s)), 'black')          # wiper
    hull.merge(box((.08, .06, .46), .008), M((cx1 - .28, 0, 2.15), (0, -.42, 0)), OLIVE)                             # centre post
    hull.merge(slab(cx1 - .5, cx1 - .2, -1.0, 1.0, 2.5, 2.56, 0, 0, 0, .01, S), M(), 'dark')                         # visor
    if hi:
        for i in range(9): hull.merge(box((.03, .05, .4), .004), M((cx1 + .29, -.4 + i * .1, 1.3)), 'black')     # grille slats
        bolts(hull, line((cx1 + .1, -.9, 1.66), (cx1 + .1, .9, 1.66), 10), (1, 0, .4))
    hull.merge(box((.06, .9, .46), .01, S), M((cx1 + .27, 0, 1.3)), 'dark')                                          # grille recess
    for s in (1, -1):
        hull.merge(box((.05, .26, .1), .01), M((cx1 + .3, s * .78, 1.4)), 'lamp')
        hull.merge(box((.06, .3, .14), .012), M((cx1 + .29, s * .78, 1.4)), 'black')
        hull.merge(box((.03, .08, .05), .004), M((cx1 + .31, s * .96, 1.4)), 'beacon')                               # indicator
        hull.merge(box((.1, .08, .12), .01), M((cx1 + .38, s * .55, .82)), 'red')                                    # tow eyes
        # the front fender: a flat-topped flared guard over the wheel and a drop panel at each end, a mud flap behind
        F = [(1.36, s * .74, CZ - .02), (2.64, s * .74, CZ - .02), (2.64, s * 1.3, CZ - .06), (1.36, s * 1.3, CZ - .06),
             (1.42, s * .74, CZ + .06), (2.58, s * .74, CZ + .06), (2.56, s * 1.28, CZ + .0), (1.44, s * 1.28, CZ + .0)]
        if s < 0: F = [F[1], F[0], F[3], F[2], F[5], F[4], F[7], F[6]]
        bm = hexa(F); _bev(bm, .012, S); hull.merge(bm, M(), 'black')
        for xe, d in ((2.64, 1), (1.36, -1)):
            hull.merge(box((.04, .5, .3), .008), M((xe + d * .02, s * 1.04, CZ - .2), (0, d * .35, 0)), 'black')
        hull.merge(box((.02, .4, .36), .004), M((1.3, s * 1.02, .62)), 'rubber')                                      # mud flap
        # door with its window and frame, handle, hinges, the army band, a step and a grab rail
        hull.merge(box((.7, .03, .55), .01, S), M((1.9, s * (cw + .02), 1.62)), OLIVE)
        hull.merge(box((.5, .02, .22), .006), M((1.98, s * (cw + .035), 1.98)), 'glass')
        hull.merge(box((.56, .025, .03), .004), M((1.98, s * (cw + .04), 2.1)), 'black'); hull.merge(box((.56, .025, .03), .004), M((1.98, s * (cw + .04), 1.86)), 'black')
        hull.merge(box((.1, .035, .03), .006), M((1.66, s * (cw + .045), 1.66)), 'metal')
        if hi:
            for z in (1.42, 1.8): hull.merge(cyl(.022, .1, 8), M((2.24, s * (cw + .04), z)), 'dark')
        hull.merge(box((.9, .03, .07), .006), M((1.9, s * (cw + .04), 1.36)), 'team')                               # army band
        hull.merge(box((.24, .26, .04), .006), M((1.26, s * .96, .98)), 'steel'); hull.merge(box((.24, .26, .04), .006), M((1.26, s * .96, .66)), 'steel')   # steps
        tube(hull, (1.2, s * (cw + .05), 1.4), (1.2, s * (cw + .05), 2.2), .018, 'steel', 6)
        tube(hull, (2.6, s * (cw - .05), 2.0), (2.75, s * (cw + .3), 2.05), .02, 'black'); hull.merge(box((.06, .14, .28), .015), M((2.75, s * (cw + .32), 1.95)), 'black')
        hull.merge(box((.03, .22, .2), .006), M((1.13, s * .7, 2.0)), 'glass')                                       # rear window
    hull.merge(cyl(.04, .2, 8), M((1.55, .7, 2.6)), 'dark'); hull.merge(cyl(.2, .05, 16), M((1.55, .7, 2.78), (0, -.6, 0)), 'steel')   # dish
    for y in (-.4, -.75): tube(hull, (1.35, y, 2.55), (1.32, y, 3.4), .01, 'dark', 6)
    hull.merge(box((.36, .3, .18), .02, S), M((1.75, -.2, 2.62)), OLIVE)                                            # roof box
    hull.merge(cyl(.26, .05, 20), M((2.0, .3, 2.57)), 'dark'); hull.merge(cyl(.22, .04, 20), M((2.0, .3, 2.6)), OLIVE)   # roof hatch
    for s in (1, -1): tube(hull, (1.3, s * .95, 2.58), (2.3, s * .95, 2.58), .015, 'black', 6)                        # roof rails
    # mid: fuel tank, battery box, steps; rear deck with the turntable ring
    for s in (1, -1):
        hull.merge(cyl(.22, .5, 16), M((.3, s * .95, 1.0), (0, math.pi / 2, 0)), 'dark')
        hull.merge(box((.3, .36, .42), .015, S), M((-.2, s * .9, 1.02)), OLIVE)
    hull.merge(box((4.45, 2.2, .14), .015, S), M((-.975, 0, 1.24)), OLIVE)                                           # rear deck (v4: longer, over the rear legs)
    for s in (1, -1): hull.merge(box((4.45, .04, .08), .006), M((-.975, s * 1.11, 1.26)), 'team')
    hull.merge(cyl(1.05, .1, 40 if hi else 20), M((-.75, 0, 1.36)), 'dark')
    # stabiliser legs, set down: two by the cab, two at the tail
    # (v4) each is a beam sliding out of a housing under the deck with a jack on its end: its own parts (leg0..3 + foot0..3), so
    # the game can pull them in (jack up, beam in) while it drives and set them down when it stops (rig.legs)
    legs = []
    for i, (x, s) in enumerate([(.95, 1), (.95, -1), (-3.0, 1), (-3.0, -1)]):
        lp = Part('leg%d' % i, lvl); fp = Part('foot%d' % i, lvl)
        din, dup = outrigger(hull, lp, fp, x, s, .7, 1.62, 1.0, .55, 1.12, hi, S, 1.24, OLIVE); legs.append((i, s, din, dup)); xparts += [lp, fp]
    SAM_LEGS[:] = legs
    # rear lamps
    for s in (1, -1): hull.merge(box((.03, .14, .07), .005), M((-3.215, s * .62, 1.24)), 'taillamp')
    hull.merge(box((.1, 1.3, .18), .015, S), M((-3.25, 0, .95)), 'dark')
    for s in (1, -1): hull.merge(box((.04, .04, .32), .004), M((-3.22, s * .5, 1.08)), 'dark')                        # bumper brackets
    # ---- turret: the housing on the turntable, the trunnion pillars with their gear wheels, the sensor mast at the back
    px = -.75; TR = (-.35, 2.35)                                     # trunnion: x, z
    tur.merge(cyl(1.0, .3, 40 if hi else 20), M((px, 0, 1.55)), OLIVE)
    tur.merge(slab(px - 1.15, px + .85, -.95, .95, 1.66, 2.0, .15, .25, .12, B, S), M(), OLIVE)
    for s in (1, -1):
        tur.merge(slab(TR[0] - .45, TR[0] + .35, s * .78 - .12, s * .78 + .12, 1.95, TR[1] + .25, .1, .1, .02, .02, S), M(), OLIVE)
        tur.merge(cyl(.42, .08, 40 if hi else 20), M((TR[0], s * .92, TR[1]), (math.pi / 2, 0, 0)), 'dark')         # gear wheel
        if hi:
            for k in range(36): a = k / 36 * math.tau; tur.merge(box((.05, .1, .04), .004), M((TR[0] + math.cos(a) * .44, s * .92, TR[1] + math.sin(a) * .44), (0, -a, 0)), 'steel')
        tur.merge(cyl(.18, .14, 20), M((TR[0], s * .98, TR[1]), (math.pi / 2, 0, 0)), 'steel')
        for k in range(2): tube(tur, (TR[0] - .3 + k * .5, s * .6, 1.95), (TR[0] + .1, s * .6, TR[1] - .2), .05, 'black')   # elevation rams
    # sensor mast + camera head; the cross radar turns on top (its own part)
    mx_ = px - .95
    tur.merge(box((.5, .7, .9), .03, S), M((mx_, 0, 2.4)), OLIVE)
    tur.merge(cyl(.12, .5, 14), M((mx_, 0, 3.05)), 'dark')
    tur.merge(box((.32, .36, .26), .02, S), M((mx_ + .04, 0, 3.32)), OLIVE)
    for (yy, zz) in [(-.08, 3.36), (.08, 3.36), (0, 3.26)]: tur.merge(cyl(.05, .04, 14), M((mx_ + .2, yy, zz), (0, math.pi / 2, 0)), 'glass')
    tube(tur, (mx_ - .1, .2, 3.45), (mx_ - .12, .2, 3.9), .008, 'dark', 6)
    RAD = (mx_, 0, 3.55)
    rad.merge(cyl(.07, .14, 12), M(RAD), 'dark')
    for k in range(4):
        a = k / 4 * math.tau + math.pi / 4; r0 = .34
        rad.merge(box((.42, .05, .36), .02, S), M((RAD[0] + math.cos(a) * r0, RAD[1] + math.sin(a) * r0, RAD[2] + .1), (0, 0, a)), OLIVE)
    rad.merge(box((.18, .18, .1), .01), M((RAD[0], 0, RAD[2] + .12)), 'dark')
    # ---- the launcher box (gun part, pitches on the trunnion): four cells with nose cones, hazard edge, army band
    L0, L1, hw, hh = TR[0] - .85, TR[0] + 1.75, .62, .6
    gun.merge(slab(L0, L1, -hw, hw, TR[1] - hh, TR[1] + hh, 0, .12, .04, B, S), M(), OLIVE)
    gun.merge(box((.08, hw * 2 - .08, hh * 2 - .08), .015), M((L1 + .02, 0, TR[1])), 'black')
    for (yy, zz) in [(-.28, -.28), (.28, -.28), (-.28, .28), (.28, .28)]:
        gun.merge(cyl(.22, .06, 24 if hi else 12), M((L1 + .05, yy, TR[1] + zz), (0, math.pi / 2, 0)), 'dark')
        gun.merge(cyl(.17, .3, 20 if hi else 10, r2=.02), M((L1 + .02, yy, TR[1] + zz), (0, math.pi / 2, 0)), 'steel')   # nose cone
    stripes(gun, L1 - .5, L1, 0, TR[1] + hh + .006, hw * 1.6, S)
    for xb in (L0 + .25, (L0 + L1) / 2 - .1, L1 - .62):   # (v3) the box's frame bands
        gun.merge(box((.07, hw * 2 + .05, hh * 2 + .05), .012, S), M((xb, 0, TR[1])), 'dark')
    for s in (1, -1): _tb(hi)(gun, (L0 + .1, s * (hw + .03), TR[1] - .45), (L1 - .7, s * (hw + .03), TR[1] - .45), .025, 'black', 6)   # cable conduit
    gun.merge(box((1.2, .03, .1), .006), M((L0 + 1.2, hw + .015, TR[1] + .2)), 'team'); gun.merge(box((1.2, .03, .1), .006), M((L0 + 1.2, -hw - .015, TR[1] + .2)), 'team')
    if hi:
        for s in (1, -1): bolts(gun, line((L0 + .2, s * (hw + .01), TR[1] - .4), (L1 - .2, s * (hw + .01), TR[1] - .4), 9), (0, s, 0))
        gun.merge(box((.6, .4, .1), .02), M((L0 + .6, 0, TR[1] + hh + .04)), OLIVE)
    return [hull, tur, gun, rad] + xparts

SAM_LEGS = []
def sam_rig():
    k = 1.0; px = -.75; TR = (-.35, 2.35); L1 = TR[0] + 1.75
    return {'pivot': gpos((px, 0, 1.4), k), 'muz': [gpos((L1 + .3, yy, TR[1] + zz), k) for (yy, zz) in [(-.28, .28), (.28, .28), (-.28, -.28), (.28, -.28)]],
            'trun': gpos((TR[0], 0, TR[1]), k), 'elevIdle': .3, 'elevMin': 0, 'elevMax': 1.15,
            'radar': gpos((px - .95, 0, 3.55), k), 'radarTur': True,
            'exhaust': gpos((1.2, -1.0, 2.4), k), 'skirts': [], 'tracks': [gpos((x, s * 1.02, 0), k)[0::2] for x in (2.0, -2.15) for s in (1, -1)],
            'recoil': 0, 'guns': ['gun'], 'pods': [], 'legs': legs_rig(SAM_LEGS, k)}

def flak(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .03; tube = _tb(hi)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); rad = Part('radar', lvl)
    WRr, WWw, WZz = .5, .42, .5; AX = [1.72, .6, -.6, -1.72]
    for y in (.42, -.42): hull.merge(box((4.6, .14, .2), .01, S), M((0, y, .72)), 'dark')
    for x in AX:
        for s in (1, -1):
            tyre(hull, (x, s * .98, WZz), WRr, WWw, hi, n=26 if hi else 16, lugs=8, cover=True, covermat=OLIVE)
            tube(hull, (x, s * .62, WZz + .05), (x - .08, s * .66, 1.05), .05, 'steel')                              # coil spring strut
            if hi:
                for i in range(5): hull.merge(cyl(.085, .02, 12), M((x - .02 - i * .015, s * .63, WZz + .2 + i * .1)), 'dark')
    # hull: a long armoured box with a wedge nose and raked sides, a flat roof deck
    # (v3) the hull is narrow between the wheels and wide (sponsons) only above them: the old full-width box cut into the tyres
    hull.merge(slab(-2.45, 2.0, -.68, .68, .7, 1.16, 0, 0, 0, B, S), M(), OLIVE)                                     # lower hull
    hull.merge(slab(-2.45, 1.9, -.92, .92, 1.12, 1.72, .08, 0, .1, B, S), M(), OLIVE)                                # upper hull + sponsons
    nose = hexa([(1.9, -.92, 1.12), (2.62, -.82, 1.12), (2.62, .82, 1.12), (1.9, .92, 1.12), (1.9, -.82, 1.72), (2.3, -.72, 1.42), (2.3, .72, 1.42), (1.9, .82, 1.72)])
    _bev(nose, B, S); hull.merge(nose, M(), OLIVE)
    lnose = hexa([(2.0, -.68, .7), (2.62, -.6, .9), (2.62, .6, .9), (2.0, .68, .7), (2.0, -.68, 1.16), (2.62, -.62, 1.14), (2.62, .62, 1.14), (2.0, .68, 1.16)])
    _bev(lnose, B, S); hull.merge(lnose, M(), OLIVE)                                                                 # lower glacis
    for s in (1, -1):   # the sponson's underside edge trim, and a mud guard arc inside each wheel opening
        hull.merge(box((4.3, .05, .05), .008), M((-.25, s * .9, 1.12)), 'dark')
        if hi:
            for x in AX: hull.merge(box((1.06, .3, .03), .006), M((x, s * .98, 1.1)), 'dark')
    hull.merge(slab(2.45, 2.66, -.8, .8, .85, 1.12, 0, .04, .02, .012, S), M(), OLIVE)
    # driver's hatch, headlamp boxes, bull bar, tow shackles
    hull.merge(slab(1.95, 2.3, -.25, .25, 1.6, 1.68, .04, .04, .04, .01, S), M((0, 0, 0)), OLIVE)
    hull.merge(box((.08, .3, .1), .01), M((2.1, 0, 1.7)), 'dark')
    for s in (1, -1):
        hull.merge(box((.16, .16, .14), .015, S), M((2.4, s * .66, 1.36), (0, .5, 0)), OLIVE); hull.merge(box((.02, .1, .08), .004), M((2.49, s * .66, 1.33), (0, .5, 0)), 'lamp')
        tube(hull, (2.66, s * .7, .8), (2.85, s * .66, .95), .035, 'black'); tube(hull, (2.85, s * .66, .95), (2.85, s * .66, 1.3), .035, 'black')
        tube(hull, (2.85, s * .25, .9), (2.85, s * .25, 1.28), .03, 'black')
        hull.merge(box((.08, .1, .12), .01), M((2.72, s * .42, .82)), 'red')
    tube(hull, (2.85, .66, 1.3), (2.85, -.66, 1.3), .035, 'black'); tube(hull, (2.85, .66, 1.05), (2.85, -.66, 1.05), .03, 'black')
    if hi:
        for i in range(6): hull.merge(box((.02, .05, .2), .004), M((2.67, -.3 + i * .12, 1.0)), 'black')
    # sides: a door with a window, the army stripe, vents and stowage; rear door and lamps
    for s in (1, -1):
        hull.merge(box((.6, .03, .5), .01, S), M((1.15, s * .9, 1.42)), OLIVE)                                      # door
        hull.merge(box((.26, .02, .16), .005), M((1.25, s * .915, 1.54)), 'glass')
        hull.merge(box((3.4, .03, .07), .006), M((-.4, s * .915, 1.32)), 'team')
        if hi: bolts(hull, line((-2.3, s * .9, 1.62), (1.8, s * .9, 1.62), 16), (0, s, 0))
        hull.merge(box((.03, .16, .08), .005), M((-2.47, s * .7, 1.35)), 'taillamp')
    hull.merge(box((.04, .7, .6), .01, S), M((-2.46, 0, 1.2)), OLIVE)                                              # rear door
    hull.merge(box((.06, 1.6, .2), .015, S), M((-2.5, 0, .82)), 'dark')
    hull.merge(box((.7, .8, .04), .006), M((-1.9, 0, 1.73)), 'dark')                                                 # engine grille
    if hi:
        for i in range(8): hull.merge(box((.6, .03, .02), .004), M((-1.9, -.35 + i * .1, 1.75)), 'black')
    hull.merge(box((.36, .3, .26), .02, S), M((-2.1, .6, 1.85)), OLIVE)                                              # stowage box
    for k in range(3): hull.merge(box((.06, .12, .06), .006), M((2.26, -.16 + k * .16, 1.47), (0, .6, 0)), 'glass')     # driver's vision blocks
    for s in (1, -1):
        hull.merge(box((.6, .2, .22), .015, S), M((-1.55, s * .8, 1.83)), OLIVE)                                          # sponson-top stowage bins (clear of the turret's swing)
        if hi: hull.merge(box((.62, .03, .03), .004), M((-1.55, s * .8, 1.95)), 'black')
    hull.merge(cyl(.95, .08, 40 if hi else 20), M((-.1, 0, 1.76)), 'dark')                                           # turret ring
    # ---- turret: body with a sloped face, the missile pod in front, the radar mast behind
    px = -.1; TZ = 2.18; TX = .05
    tur.merge(slab(px - .95, px + .65, -.58, .58, 1.78, 2.55, .12, .32, .08, B, S), M(), OLIVE)
    tur.merge(box((.3, 1.7, .4), .02, S), M((TX, 0, TZ)), 'dark')                                                    # trunnion beam
    tur.merge(box((.36, .5, .36), .02, S), M((px + .72, 0, 2.1)), OLIVE)                                             # missile pod
    for (yy, zz) in [(-.1, .08), (.1, .08), (-.1, -.08), (.1, -.08)]:
        tur.merge(cyl(.055, .04, 14), M((px + .91, yy, 2.1 + zz), (0, math.pi / 2, 0)), 'dark')
        tur.merge(cyl(.04, .1, 12, r2=.005), M((px + .94, yy, 2.1 + zz), (0, math.pi / 2, 0)), 'red')
    tur.merge(box((.06, .58, .04), .006), M((px + .2, 0, 2.56)), 'team')
    for s in (1, -1):   # (v3) smoke grenade dischargers on the turret's rear corners, a sight box and a hatch on the roof
        for k in range(3): tur.merge(cyl(.04, .2, 10), M((px - .78, s * (.42 + k * .07), 2.38), (0, math.pi / 2 - .5, 0)), 'dark')
    tur.merge(box((.24, .2, .16), .015, S), M((px + .3, .3, 2.6)), OLIVE); tur.merge(box((.02, .14, .08), .004), M((px + .425, .3, 2.62)), 'glass')
    tur.merge(cyl(.22, .05, 20), M((px - .35, -.22, 2.57)), 'dark')
    tur.merge(box((.3, .2, .5), .02, S), M((px - .75, 0, 2.75)), OLIVE)                                              # radar mast
    RAD = (px - .75, 0, 3.08)
    rad.merge(cyl(.06, .12, 12), M(RAD), 'dark'); rad.merge(box((.08, .9, .5), .02, S), M((RAD[0] - .04, 0, RAD[2] + .32), (0, -.25, 0)), OLIVE)
    rad.merge(box((.02, .8, .42), .004), M((RAD[0] + .01, 0, RAD[2] + .33), (0, -.25, 0)), 'dark')
    # the cannon pods (each a gun part: they elevate with the trunnion): an armoured box, two barrels with muzzle brakes
    for g, s in ((gL, 1), (gR, -1)):
        y = s * .78
        g.merge(slab(TX - .35, TX + .45, y - .14, y + .14, TZ - .24, TZ + .24, .02, .08, .02, .02, S), M(), OLIVE)
        g.merge(box((.3, .03, .06), .006), M((TX, y + s * .145, TZ + .1)), 'team')
        for dz in (.08, -.08):
            g.merge(cyl(.055, .5, 12 if hi else 8), M((TX + .66, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')            # (v3) recoil sleeve
            g.merge(cyl(.035, 1.4, 12 if hi else 8), M((TX + 1.1, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.05, .16, 12 if hi else 8), M((TX + 1.76, y, TZ + dz), (0, math.pi / 2, 0)), 'black')         # muzzle brake
            if hi:
                for k in range(3): g.merge(box((.04, .11, .015), .003), M((TX + 1.72 + k * .04, y, TZ + dz)), 'dark')
    return [hull, tur, gL, gR, rad]

def flak_rig():
    k = .95; px = -.1; TZ = 2.18; TX = .05
    return {'pivot': gpos((px, 0, 1.5), k), 'muz': [gpos((TX + 1.86, .78, TZ), k), gpos((TX + 1.86, -.78, TZ), k)],
            'trun': gpos((TX, 0, TZ), k), 'elevIdle': .2, 'elevMin': -.05, 'elevMax': 1.25,
            'radar': gpos((px - .75, 0, 3.08), k), 'radarTur': True,
            'exhaust': gpos((-2.2, -.7, 1.8), k), 'skirts': [], 'tracks': [gpos((x, s * .98, 0), k)[0::2] for x in (1.72, -1.72) for s in (1, -1)],
            'recoil': .08, 'guns': ['gunL', 'gunR'], 'pods': [], 'linkRecoil': False}

QWH = {'wFL': (1.2, 1.02), 'wFR': (1.2, -1.02), 'wRL': (-1.2, 1.02), 'wRR': (-1.2, -1.02)}   # (v3) out past the tub

def qaa(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .025; tube = _tb(hi)
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl); out = []
    WRr, WWw, WZz = .5, .4, .5; WH = QWH
    for y in (.42, -.42): hull.merge(box((3.6, .1, .16), .01, S), M((0, y, .62)), 'dark')
    for x in (1.2, -1.2): hull.merge(cyl(.075, 1.84, 10), M((x, 0, WZz), (math.pi / 2, 0, 0)), 'dark')
    # body tub, faceted hood, armoured cab with angled windows
    hull.merge(slab(-2.0, 1.75, -.8, .8, .7, 1.06, 0, 0, 0, B, S), M(), OLIVE)
    hood = hexa([(.55, -.8, 1.0), (1.95, -.72, .92), (1.95, .72, .92), (.55, .8, 1.0), (.55, -.74, 1.3), (1.75, -.6, 1.2), (1.75, .6, 1.2), (.55, .74, 1.3)])
    _bev(hood, B, S); hull.merge(hood, M(), OLIVE)
    hull.merge(slab(1.88, 2.02, -.7, .7, .74, 1.0, 0, .03, 0, .012, S), M(), 'dark')
    for s in (1, -1):
        hull.merge(box((.06, .22, .08), .008), M((1.96, s * .55, 1.02), (0, .35, 0)), 'lamp')
        tube(hull, (2.02, s * .6, .78), (2.16, s * .56, .9), .03, 'black'); tube(hull, (2.16, s * .56, .9), (2.16, s * .56, 1.18), .03, 'black')
        hull.merge(box((.08, .08, .1), .01), M((2.08, s * .3, .72)), 'red')
    tube(hull, (2.16, .56, 1.18), (2.16, -.56, 1.18), .03, 'black'); hull.merge(cyl(.09, .44, 12), M((2.08, 0, .84), (math.pi / 2, 0, 0)), 'steel')
    hull.merge(slab(-.6, .62, -.78, .78, 1.04, 1.42, 0, 0, 0, B, S), M(), OLIVE)
    hull.merge(slab(-.6, .62, -.72, .72, 1.42, 1.98, 0, .4, .1, B, S), M(), OLIVE)
    hull.merge(box((.05, 1.24, .32), .01), M((.42, 0, 1.68), (0, -.85, 0)), 'glass')
    hull.merge(box((.06, .04, .36), .006), M((.43, 0, 1.68), (0, -.85, 0)), OLIVE)
    for s in (1, -1):
        hull.merge(box((.8, .03, .4), .01, S), M((0, s * .79, 1.2)), OLIVE)
        hull.merge(box((.4, .02, .22), .006), M((.05, s * .74, 1.68)), 'glass')
        hull.merge(box((.1, .035, .03), .006), M((-.25, s * .81, 1.33)), 'metal')
        hull.merge(box((.8, .03, .06), .006), M((0, s * .805, 1.08)), 'team')
        tube(hull, (.5, s * .7, 1.55), (.62, s * .92, 1.6), .015, 'black'); hull.merge(box((.05, .1, .16), .012), M((.62, s * .95, 1.6)), 'black')
        hull.merge(box((.28, .1, .06), .006), M((.45, s * .86, .66)), 'black')                                         # step
    hull.merge(slab(-.62, .22, -.66, .66, 1.98, 2.02, 0, .03, .03, .01, S), M(), OLIVE)
    hull.merge(box((.1, .9, .06), .01), M((.18, 0, 2.05)), 'dark'); hull.merge(box((.04, .8, .03), .004), M((.235, 0, 2.05)), 'lamp')   # light bar
    hull.merge(cyl(.09, .1, 14), M((-.2, -.35, 2.07)), 'dark'); hull.merge(sphere(.1, 14, 10), M((-.2, -.35, 2.2)), OLIVE)                # camera ball
    hull.merge(cyl(.04, .03, 12), M((-.12, -.35, 2.21), (0, math.pi / 2, 0)), 'glass')
    # roll bar over the bed front, the bed with jerry cans and boxes
    for s in (1, -1): tube(hull, (-.66, s * .74, 1.36), (-.66, s * .74, 2.0), .035, 'black')
    tube(hull, (-.66, .74, 2.0), (-.66, -.74, 2.0), .035, 'black')
    hull.merge(box((1.3, 1.46, .06), .01, S), M((-1.33, 0, .98)), 'dark')
    for s in (1, -1):
        hull.merge(slab(-2.0, -.66, s * .75 - .04, s * .75 + .04, .9, 1.34, 0, 0, 0, .012, S), M(), OLIVE)
        hull.merge(box((1.3, .03, .05), .005), M((-1.33, s * .795, 1.2)), 'team')
        for i in range(2): hull.merge(box((.26, .12, .38), .015, S), M((-.45 + i * .3, s * .87, .84)), OLIVE)     # jerry cans, between the wheels
        hull.merge(box((.66, .06, .05), .006), M((-.3, s * .84, .63)), 'black')                                       # their rack
        hull.merge(box((.6, .14, .22), .015, S), M((-1.65, s * .62, 1.12)), OLIVE)                                   # ammo boxes along the bed sides
    hull.merge(box((.06, 1.46, .4), .012, S), M((-1.98, 0, 1.12)), OLIVE)
    for s in (1, -1):
        hull.merge(box((.03, .14, .08), .005), M((-2.015, s * .6, 1.1)), 'taillamp')
        for x in (1.2, -1.2):   # (v3) curved fender flares following the tyres
            arch(hull, x, WZz, WRr + .1, s * .74, s * 1.27, .32, math.pi - .32, 14 if hi else 7, .035, OLIVE, lip=.022, hi=hi, boltmat='metal')
    hull.merge(box((.14, 1.5, .18), .02, S), M((-2.05, 0, .72)), 'dark')
    out.append(hull)
    for n, (x, y) in WH.items():
        w = Part(n, lvl); tyre(w, (x, y, WZz), WRr, WWw, hi, n=28 if hi else 16, lugs=8, cover=True, covermat=OLIVE); out.append(w)
    # ---- turret: a hexagonal pedestal on a ring, the head between the cannon pods
    px = -1.25; TZ = 2.12
    tur.merge(cyl(.55, .1, 32 if hi else 16), M((px, 0, 1.06)), 'dark')
    tur.merge(cyl(.5, .45, 6, r2=.38), M((px, 0, 1.33)), OLIVE)
    tur.merge(slab(px - .45, px + .45, -.36, .36, 1.55, 2.45, .1, .22, .06, B, S), M(), OLIVE)
    tur.merge(box((.08, .3, .1), .01), M((px + .38, .14, 2.3)), 'glass')                                            # sight window
    tur.merge(box((.04, .6, .05), .005), M((px, 0, 2.46)), 'team')
    for g, s in ((gL, 1), (gR, -1)):
        y = s * .56
        g.merge(slab(px - .28, px + .42, y - .16, y + .16, TZ - .2, TZ + .2, .02, .1, .03, .02, S), M(), OLIVE)
        g.merge(box((.2, .03, .1), .006), M((px + .05, y + s * .165, TZ + .02)), 'team')
        for dz in (.07, -.07):
            g.merge(cyl(.028, 1.0, 12 if hi else 8), M((px + .92, y, TZ + dz), (0, math.pi / 2, 0)), 'dark')
            g.merge(cyl(.04, .12, 12 if hi else 8), M((px + 1.4, y, TZ + dz), (0, math.pi / 2, 0)), 'black')
    out += [tur, gL, gR]
    return out

def qaa_rig():
    k = .95; px = -1.25; TZ = 2.12
    return {'pivot': gpos((px, 0, 1.5), k), 'muz': [gpos((px + 1.48, .56, TZ), k), gpos((px + 1.48, -.56, TZ), k)],
            'trun': gpos((px + .05, 0, TZ), k), 'elevIdle': .45, 'elevMin': 0, 'elevMax': 1.35,
            'exhaust': gpos((-2.0, -.6, .7), k), 'skirts': [], 'tracks': [gpos((x, s * 1.02, 0), k)[0::2] for x in (1.2, -1.2) for s in (1, -1)],
            'recoil': .06, 'guns': ['gunL', 'gunR'], 'pods': [],
            'wheels': [[n, gpos((x, y, .5), k)] for n, (x, y) in QWH.items()]}
