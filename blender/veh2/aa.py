# The anti-air trucks on the baked kit (same layouts as the game's models): FLAK = 8x8 armoured AA vehicle with a twin-cannon
# turret and radars (old 'laa', drawn x .95); SAM = four-axle truck with a cab and a slewing launcher of four missile cells (old 'haa').
from vk2lib import *
from vk2lib import _bev

def wheels_row(P, xs, y, r, w, hi):
    for x in xs:
        P.merge(cyl(.05, 2 * y - .1, 10), M((x, 0, r), (math.pi / 2, 0, 0)), 'dark')
        for s in (1, -1): tyre(P, (x, s * y, r), r, w, hi, n=24 if hi else 16, lugs=8)

def bolt_rows(P, x0, x1, y, z, k, hi):
    if hi:
        for s in (1, -1): bolts(P, line((x0, s * y, z), (x1, s * y, z), k), (0, s, 0))

# ------------------------------------------------------------------ FLAK (8x8, twin 35 mm)
FLAK_K = .95; FLAK_PIV = (-.3, 0)
def flak(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .03
    hull = Part('hull', lvl); tur = Part('turret', lvl); gL = Part('gunL', lvl); gR = Part('gunR', lvl)
    wheels_row(hull, [-1.55, -.8, .6, 1.35], .8, .39, .26, hi)
    hull.merge(slab(-2.15, 2.0, -.74, .74, .45, .95, 0, 0, 0, B, S), M(), 'dark')
    hull.merge(slab(-2.15, 2.42, -.96, .96, .82, 1.38, .1, .7, .1, B, S), M(), 'paint')                 # armoured hull, sloped glacis
    hull.merge(slab(1.6, 2.42, -.9, .9, .6, .86, 0, .2, 0, .02, S), M(), 'paint')                         # lower nose
    for s in (1, -1):
        hull.merge(box((3.9, .04, .09), .006), M((.1, s * .965, 1.12)), 'team')                            # army band
        hull.merge(slab(-1.95, 1.75, s * .96 - .015, s * .96 + .015, .58, .82, 0, 0, 0, .006, 1), M(), 'paint')   # skirt plates over the wheels
        hull.merge(box((.12, .08, .06), .01), M((2.3, s * .62, 1.0)), 'dark'); hull.merge(cyl(.05, .02, 12), M((2.36, s * .62, 1.0), (0, math.pi / 2, 0)), 'lamp')
        hull.merge(box((.03, .14, .06), .004), M((-2.16, s * .6, 1.05)), 'taillamp')
        hull.merge(box((.5, .2, .22), .015, S), M((-1.5, s * .82, 1.48)), 'paint')                          # stowage bins
    hull.merge(box((.3, .4, .08), .015, S), M((1.55, .42, 1.42)), 'paint'); hull.merge(box((.06, .3, .05), .005), M((1.72, .42, 1.43), (0, -.4, 0)), 'glass')   # driver hatch + vision block
    hull.merge(cyl(.06, .4, 10), M((-1.9, -.7, 1.55)), 'black')                                             # exhaust
    if hi:
        bolt_rows(hull, -2.0, 1.9, .968, 1.3, 18, hi); bolt_rows(hull, -1.9, 1.7, .978, .66, 14, hi)
        for i in range(6): hull.merge(box((.02, .7, .02), .003), M((-2.0 + i * .08, 0, 1.39)), 'dark')     # engine grille
    px, py = FLAK_PIV
    tur.merge(cyl(.62, .1, 28 if hi else 16), M((px, py, 1.43)), 'dark')
    tur.merge(slab(px - .85, px + .55, -.62, .62, 1.46, 2.12, .1, .3, .1, B, S), M(), 'paint')               # turret body
    for s in (1, -1):
        tur.merge(box((.6, .22, .5), .02, S), M((px + .25, s * .76, 1.86)), 'paint')                        # cannon cradles
        tur.merge(box((.6, .03, .08), .005), M((px - .1, s * .625, 1.95)), 'team')
    tur.merge(cyl(.04, .5, 8), M((px - .6, 0, 2.35)), 'dark'); tur.merge(box((.08, .9, .4), .02, S), M((px - .6, 0, 2.62), (0, -.25, 0)), 'dark')   # search radar
    tur.merge(cyl(.17, .14, 16), M((px + .48, 0, 2.05), (0, math.pi / 2, 0)), 'dark'); tur.merge(cyl(.12, .02, 16), M((px + .56, 0, 2.05), (0, math.pi / 2, 0)), 'glass')   # tracking radar
    tur.merge(box((.12, .1, .08), .01), M((px + .3, .35, 2.16)), 'dark'); tur.merge(box((.02, .08, .05), .004), M((px + .36, .35, 2.16)), 'lamp')
    if hi: bolts(tur, line((px - .7, .6, 1.6), (px + .4, .6, 1.6), 8) + line((px - .7, -.6, 1.6), (px + .4, -.6, 1.6), 8), (0, 1, 0))
    el = math.radians(-22)   # barrels raised 22 degrees
    for s, g in ((1, gL), (-1, gR)):
        c = Vector((px + .45, s * .76, 1.92))
        R = Matrix.Translation(c) @ Matrix.Rotation(el, 4, 'Y')
        g.merge(box((.5, .16, .2), .015, S), R @ M((0, 0, 0)), 'dark')
        g.merge(cyl(.045, 1.4, 12), R @ M((.95, 0, 0), (0, math.pi / 2, 0)), 'dark')
        g.merge(cyl(.07, .14, 12), R @ M((1.62, 0, 0), (0, math.pi / 2, 0)), 'dark')
        if hi:
            for i in range(4): g.merge(cyl(.058, .03, 12), R @ M((.45 + i * .1, 0, 0), (0, math.pi / 2, 0)), 'steel')
    return [hull, tur, gL, gR]

def flak_rig():
    k = FLAK_K; px, py = FLAK_PIV; el = math.radians(22)
    tip = lambda s: (px + .45 + 1.7 * math.cos(el), s * .76, 1.92 + 1.7 * math.sin(el))
    return {'pivot': gpos((px, py, 1.5), k), 'muz': [gpos(tip(1), k), gpos(tip(-1), k)], 'exhaust': gpos((-1.9, -.7, 1.75), k), 'skirts': [],
            'tracks': [gpos((x, s * .8, 0), k)[0::2] for x in (-1.55, 1.35) for s in (1, -1)], 'recoil': .1, 'guns': ['gunL', 'gunR'], 'pods': []}

# ------------------------------------------------------------------ SAM (truck launcher, four cells)
SAM_PIV = (-1.3, 0)
def sam(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .03
    hull = Part('hull', lvl); tur = Part('turret', lvl); pod = Part('gun', lvl)
    wheels_row(hull, [-1.85, -1.0, 1.35, 2.2], .82, .44, .3, hi)
    for y in (.4, -.4): hull.merge(box((5.0, .1, .18), .01, S), M((0, y, .62)), 'dark')
    hull.merge(slab(-2.5, .75, -1.02, 1.02, .78, 1.02, 0, 0, 0, B, S), M(), 'paint')                        # flatbed
    for s in (1, -1): hull.merge(box((3.2, .03, .08), .005), M((-.9, s * 1.03, .9)), 'team')
    # cab
    hull.merge(slab(.8, 2.78, -1.05, 1.05, .72, 1.45, 0, 0, 0, B, S), M(), 'paint')
    hull.merge(slab(.85, 2.6, -1.0, 1.0, 1.45, 2.15, 0, .38, .08, B, S), M(), 'paint')
    hull.merge(slab(2.2, 2.52, -.9, .9, 1.5, 2.06, 0, .3, .05, .006, 1), M((.012, 0, 0)), 'glass')
    for s in (1, -1):
        hull.merge(box((.6, .02, .36), .005), M((1.4, s * 1.005, 1.8)), 'glass'); hull.merge(box((.7, .025, .6), .01, S), M((1.4, s * 1.06, 1.15)), 'paint')
        hull.merge(box((.7, .028, .09), .004), M((1.4, s * 1.07, .98)), 'team')
        hull.merge(cyl(.075, .1, 14), M((2.78, s * .7, 1.05), (0, math.pi / 2, 0)), 'dark'); hull.merge(cyl(.058, .02, 14), M((2.84, s * .7, 1.05), (0, math.pi / 2, 0)), 'lamp')
        hull.merge(box((.03, .16, .07), .005), M((-2.51, s * .7, .9)), 'taillamp')
        for x in (-2.35, -.75):                                                                          # stabiliser jacks
            hull.merge(box((.14, .5, .12), .012, S), M((x, s * 1.2, .82)), 'steel'); hull.merge(cyl(.05, .45, 10), M((x, s * 1.4, .55)), 'dark'); hull.merge(cyl(.13, .04, 14), M((x, s * 1.4, .32)), 'hazard')
        tube(hull, (2.5, s * 1.0, 1.9), (2.62, s * 1.18, 1.95), .014, 'dark'); hull.merge(box((.04, .12, .2), .01), M((2.62, s * 1.22, 1.92)), 'dark')
    hull.merge(box((.08, 1.0, .4), .01, S), M((2.79, 0, 1.12)), 'dark'); hull.merge(box((.16, 2.0, .2), .015, S), M((2.86, 0, .72)), 'dark')
    hull.merge(box((.5, 1.7, .5), .02, S), M((.5, 0, 1.3)), 'paint')                                         # generator box behind the cab
    if hi:
        for i in range(6): hull.merge(box((.02, 1.5, .02), .003), M((.3 + i * .08, 0, 1.56)), 'dark')
        bolt_rows(hull, -2.4, .6, 1.028, .82, 14, hi)
    px, py = SAM_PIV
    tur.merge(cyl(.75, .14, 28 if hi else 16), M((px, py, 1.09)), 'dark')
    tur.merge(slab(px - .9, px + .7, -.7, .7, 1.16, 1.5, 0, .15, .05, B, S), M(), 'paint')
    for s in (1, -1): tur.merge(slab(px - .2, px + .4, s * .55 - .08, s * .55 + .08, 1.48, 2.1, 0, 0, 0, .015, S), M(), 'paint')   # trunnion cheeks
    tur.merge(box((.1, .8, .5), .02, S), M((px - .85, 0, 1.75), (0, .3, 0)), 'dark')                         # radar panel
    tur.merge(box((.9, .03, .08), .004), M((px - .1, .705, 1.35)), 'team'); tur.merge(box((.9, .03, .08), .004), M((px - .1, -.705, 1.35)), 'team')
    el = math.radians(-32); c = Vector((px + .1, 0, 2.0)); R = Matrix.Translation(c) @ Matrix.Rotation(el, 4, 'Y')
    pod.merge(box((2.6, .9, .9), .03, S), R @ M((.6, 0, .25)), 'paint')                                       # 2x2 missile box
    for i in (-1, 1):
        for j in (-1, 1):
            pod.merge(cyl(.16, .03, 16), R @ M((1.91, i * .22, .25 + j * .22), (0, math.pi / 2, 0)), 'black')
            pod.merge(cyl(.11, .02, 12), R @ M((1.915, i * .22, .25 + j * .22), (0, math.pi / 2, 0)), 'red')     # missile noses
    pod.merge(box((.05, .94, .1), .006), R @ M((1.85, 0, .74)), 'hazard')
    pod.merge(box((2.0, .04, .1), .005), R @ M((.6, .455, .25)), 'team'); pod.merge(box((2.0, .04, .1), .005), R @ M((.6, -.455, .25)), 'team')
    if hi:
        for x in (-.4, .3, 1.0, 1.7):
            pod.merge(box((.04, .94, .94), .006), R @ M((x, 0, .25)), 'paint')                                     # frame ribs
    return [hull, tur, pod]

def sam_rig():
    px, py = SAM_PIV; el = math.radians(32); c = (px + .1, 0, 2.0)
    def tip(i, j):
        x = .6 + 1.3; zz = .25 + j * .22
        return (c[0] + x * math.cos(el) - zz * math.sin(el), i * .22, c[2] + x * math.sin(el) + zz * math.cos(el))
    return {'pivot': gpos((px, py, 1.2)), 'muz': [gpos(tip(i, j)) for i in (-1, 1) for j in (-1, 1)], 'exhaust': gpos((.4, -.9, 2.2)), 'skirts': [],
            'tracks': [gpos((x, s * .82, 0))[0::2] for x in (-1.85, 2.2) for s in (1, -1)], 'recoil': 0, 'guns': ['gun'], 'pods': []}
