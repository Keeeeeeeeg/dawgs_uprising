# The Technical, v3 (Andrew's reference, 2026-11-24): a black armoured pickup in the style of the TRK-47 concept: crew cab with
# mesh-grilled windows and grey armour door plates, bull bar and winch, a roll cage from the bumper over the cab to the bed, roof
# bags, spotlights and whip antennas, jerry cans, big off-road tyres on black spoked rims. In the bed a remote-weapon-style mount
# with a six-barrel rotary gun, a sensor head and an ammo can with its feed chute; the gunner (one of the game's own soldiers)
# stands at the ring's centre, Warthog-style, so the mount swings round him and he turns with it.
# Blender axes, metres (X forward, Y left, Z up); exported x K_EXPORT. Parts: hull, wFL/wFR/wRL/wRR, turret (+ gunner), gun (the
# barrel cluster: it spins in the game, rig.spin).
from vk2lib import *
from vk2lib import _bev
from vk2lib import tube as _tube

K_EXPORT = .95
PIVOT = (-1.12, 0.0)                         # the gun ring's centre = where the gunner stands
WHEELS = {'wFL': (1.18, 1.02), 'wFR': (1.18, -1.02), 'wRL': (-1.18, 1.02), 'wRR': (-1.18, -1.02)}   # (v4) out past the tub: no clipping
WR, WW, WZ = .5, .4, .5
BED = .98                                    # bed floor height
RZ = 1.3                                     # the ring deck: the gunner's feet
GS = .8                                      # the gunner's scale (the game's soldiers are 1.45 m)
GZ = 2.2                                     # the gun's axis height
GX = .5                                      # the gun's cradle, forward of the gunner
BX0, BX1 = .38, 1.45                         # the barrel cluster (from the pivot): rear and muzzle

def tech(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .025
    def tube(P, a, b, r, mat, n=8): _tube(P, a, b, r, mat, n if hi else max(5, n * 6 // 10))   # fewer sides on the game model
    hull = Part('hull', lvl); tur = Part('turret', lvl); gun = Part('gun', lvl); out = []
    P_ = 'blackpaint'
    # ---------------------------------------------------------------- chassis, axles, suspension
    for y in (.42, -.42): hull.merge(box((3.5, .1, .16), .01, S), M((0, y, .62)), 'dark')
    for x in (1.18, -1.18):
        hull.merge(cyl(.075, 1.84, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark')
        hull.merge(sphere(.17, 12, 8), M((x, 0, WZ), scale=(1, .8, .8)), 'dark')
        for y in (.56, -.56):
            tube(hull, (x - .14, y, WZ + .03), (x - .26, y * .92, .95), .04, 'steel')
            if hi:
                for i in range(7):
                    p = Vector((x - .14, y, WZ + .03)).lerp(Vector((x - .26, y * .92, .95)), .2 + i * .09)
                    hull.merge(cyl(.065, .018, 10), M(p, (0, -.25, 0)), 'red' if i % 2 else 'dark')
    hull.merge(slab(.95, 1.85, -.56, .56, .42, .58, 0, .14, 0, .01, S), M(), 'dark')                  # skid plate
    # ---------------------------------------------------------------- body tub (sills to the belt line), nose, hood
    hull.merge(slab(-1.98, 1.7, -.78, .78, .7, 1.04, 0, 0, 0, B, S), M(), P_)
    hull.merge(slab(1.62, 1.84, -.74, .74, .72, 1.18, 0, .06, 0, B, S), M(), P_)                      # nose
    hull.merge(slab(.6, 1.8, -.76, .76, 1.02, 1.26, 0, .1, .04, B, S), M(), P_)                       # hood
    hull.merge(slab(.85, 1.6, -.36, .36, 1.25, 1.31, .06, .08, .05, .012, S), M(), P_)                # hood power bulge
    hull.merge(slab(.95, 1.45, -.26, .26, 1.305, 1.315, 0, 0, 0, 0, 1), M(), 'dark')                  # louvre well
    if hi:
        for i in range(8): hull.merge(box((.035, .46, .03), .005), M((1.0 + i * .062, 0, 1.315), (0, -.6, 0)), 'dark')
        bolts(hull, line((.66, .7, 1.24), (1.74, .7, 1.2), 9) + line((.66, -.7, 1.24), (1.74, -.7, 1.2), 9), (0, 0, 1))
    # grille: a dark recess with vertical slats, square headlights in black housings
    hull.merge(box((.04, 1.0, .34), .01, S), M((1.845, 0, .96)), 'dark')
    if hi:
        for i in range(11): hull.merge(box((.03, .022, .3), .004), M((1.865, -.45 + i * .09, .96)), 'black')
    for s in (1, -1):
        hull.merge(box((.08, .2, .14), .012, S), M((1.83, s * .62, 1.06)), 'black')
        hull.merge(box((.02, .15, .09), .004), M((1.872, s * .62, 1.06)), 'lamp')
        hull.merge(box((.02, .06, .04), .003), M((1.872, s * .69, .88)), 'beacon')                     # indicator
    # army marking: a band across the hood's leading edge
    hull.merge(slab(1.62, 1.74, -.725, .725, 1.02, 1.215, 0, 0, .04, .005, 1), M(), 'team')
    # ---------------------------------------------------------------- front bumper, bull bar, winch, tow hooks
    hull.merge(box((.22, 1.72, .26), .02, S), M((1.9, 0, .7)), 'dark')
    hull.merge(cyl(.1, .52, 12), M((1.96, 0, .76), (math.pi / 2, 0, 0)), 'steel')                      # winch drum
    if hi: hull.merge(box((.08, .3, .05), .006), M((2.04, 0, .7)), 'metal')                            # fairlead
    for s in (1, -1):
        hull.merge(box((.1, .08, .12), .012), M((2.03, s * .7, .64)), 'red')                            # tow shackles
        tube(hull, (1.98, s * .32, .82), (2.02, s * .32, 1.24), .035, 'black')                          # bull bar uprights
        tube(hull, (1.98, s * .78, .78), (2.0, s * .66, 1.16), .03, 'black')
        tube(hull, (2.0, s * .66, 1.16), (2.02, s * .32, 1.24), .03, 'black')
    tube(hull, (2.02, .32, 1.24), (2.02, -.32, 1.24), .035, 'black')
    tube(hull, (2.0, .3, 1.02), (2.0, -.3, 1.02), .025, 'black')
    # ---------------------------------------------------------------- fender flares, sills, rock sliders
    for x in (1.18, -1.18):   # (v4) curved fender flares following the tyres (the flat v3 flares looked like shelves)
        for s in (1, -1): arch(hull, x, WZ, WR + .1, s * .74, s * 1.27, .32, math.pi - .32, 14 if hi else 7, .035, 'black', lip=.022, hi=hi, boltmat='metal')
    for s in (1, -1):
        tube(hull, (-.5, s * .9, .7), (.5, s * .9, .7), .045, 'black')                                  # rock slider (between the wheels)
        for x in (-.35, .35): tube(hull, (x, s * .9, .7), (x, s * .72, .74), .03, 'black')
    # ---------------------------------------------------------------- cab: armoured greenhouse, mesh-grilled windows
    hull.merge(slab(-.62, .62, -.76, .76, 1.02, 1.42, 0, 0, 0, B, S), M(), P_)                        # door belt
    hull.merge(slab(-.62, .62, -.72, .72, 1.42, 1.9, 0, .38, .07, B, S), M(), P_)                      # upper cab, sloped screen
    hull.merge(slab(.25, .6, -.62, .62, 1.44, 1.84, 0, .32, .05, .006, 1), M((.02, 0, 0)), 'glass')  # windscreen
    if hi:   # the windscreen's grille: a frame and a diamond-ish grid of flat bars
        for k in range(9):
            y = -.56 + k * .14; hull.merge(box((.5, .016, .016), .003), M((.43, y, 1.64), (0, -.92, 0)), 'mesh')
        for k in range(4): hull.merge(box((.016, 1.22, .016), .003), M((.33 + k * .09, 0, 1.5 + k * .1), (0, -.92, 0)), 'mesh')
    hull.merge(box((.04, 1.3, .05), .006), M((.62, 0, 1.43)), 'black')                               # scuttle
    for s in (1, -1):
        # the door: a grey armour plate on the lower half, the mesh window above, handle, hinges, a stencilled army band
        hull.merge(box((.92, .03, .36), .01, S), M((-.02, s * .772, 1.21)), 'plate')
        hull.merge(box((.88, .025, .05), .006), M((-.02, s * .786, 1.08)), 'team')
        hull.merge(box((.1, .035, .03), .006), M((-.32, s * .79, 1.33)), 'metal')                     # handle
        hull.merge(box((.62, .02, .32), .006), M((-.06, s * .725, 1.64)), 'glass')                    # side window
        hull.merge(box((.7, .03, .04), .006), M((-.06, s * .735, 1.82)), 'black'); hull.merge(box((.7, .03, .04), .006), M((-.06, s * .735, 1.46)), 'black')
        for x in (-.4, .28): hull.merge(box((.04, .03, .4), .006), M((x, s * .735, 1.64)), 'black')
        if hi:
            for k in range(8): hull.merge(box((.012, .012, .34), .002), M((-.36 + k * .085, s * .738, 1.64)), 'mesh')
            for k in range(5): hull.merge(box((.66, .012, .012), .002), M((-.06, s * .74, 1.5 + k * .075)), 'mesh')
            for z in (1.1, 1.34): hull.merge(cyl(.024, .1, 8), M((.44, s * .79, z)), 'dark')         # hinges
            bolts(hull, line((-.44, s * .788, 1.36), (.4, s * .788, 1.36), 6) + line((-.44, s * .788, 1.06), (.4, s * .788, 1.06), 6), (0, s, 0))
        tube(hull, (.56, s * .7, 1.5), (.68, s * .9, 1.56), .015, 'black'); hull.merge(box((.05, .12, .16), .012), M((.68, s * .94, 1.56)), 'black')   # mirror
        # wiring loom along the hood side (red and black cables)
        if hi:
            for k, (mt, dz) in enumerate([('red', 0), ('black', -.03)]):
                pts = [(1.7, s * .775, 1.12 + dz), (1.2, s * .79, 1.1 + dz), (.75, s * .785, 1.13 + dz), (.62, s * .79, 1.0 + dz)]
                for a, b in zip(pts, pts[1:]): tube(hull, a, b, .009, mt, 6)
    hull.merge(slab(-.62, .26, -.68, .68, 1.9, 1.94, 0, .03, .03, .01, S), M(), P_)                    # roof plate
    hull.merge(slab(-.66, -.6, -.74, .74, 1.04, 1.9, 0, 0, 0, .01, 1), M(), P_)                         # cab back wall
    if hi: hull.merge(box((.02, .7, .22), .004), M((-.665, 0, 1.66)), 'glass')                         # rear window slot
    # ---------------------------------------------------------------- roll cage (bumper - A pillars - roof - down to the bed)
    CG = .036
    for s in (1, -1):
        y = s * .76
        for a, b in [((1.72, s * .72, 1.26), (.7, y, 1.3)), ((.7, y, 1.3), (.27, y, 1.99)), ((.27, y, 1.99), (-.64, y, 1.99)),
                     ((-.64, y, 1.99), (-1.94, y, 1.36)), ((-1.94, y, 1.36), (-1.94, y, 1.02)), ((-.64, y, 1.99), (-.64, y, 1.06))]:
            tube(hull, a, b, CG, 'black', 10)
        hull.merge(sphere(.05, 10, 6), M((.27, y, 1.99)), 'black'); hull.merge(sphere(.05, 10, 6), M((-.64, y, 1.99)), 'black')
    for x, z in [(.27, 1.99), (-.64, 1.99), (1.72, 1.26)]: tube(hull, (x, .76, z), (x, -.76, z), CG, 'black', 10)
    tube(hull, (-1.94, .76, 1.36), (-1.94, -.76, 1.36), CG, 'black', 10)
    # spotlights on the cage's front bar, roof bags, whip antennas
    for s in (1, -1):
        hull.merge(cyl(.075, .1, 14), M((.33, s * .42, 2.06), (0, math.pi / 2, 0)), 'black')
        hull.merge(cyl(.06, .02, 14), M((.385, s * .42, 2.06), (0, math.pi / 2, 0)), 'lamp')
        tube(hull, (.27, s * .42, 1.99), (.31, s * .42, 2.0), .02, 'black', 6)
    for (x, y, l, w_, h) in [(-.28, .2, .5, .32, .16), (-.3, -.24, .44, .3, .14), (.02, 0, .34, .5, .12)]:
        hull.merge(box((l, w_, h), .04 if hi else .02, S), M((x, y, 1.94 + h / 2)), 'olive')
        if hi:
            for k in (-1, 1): hull.merge(box((.03, w_ + .02, .02), .004), M((x + k * l * .3, y, 1.94 + h)), 'black')   # straps
    for y in (.66, -.66):
        hull.merge(cyl(.03, .06, 8), M((-.6, y, 1.96)), 'dark'); tube(hull, (-.6, y, 1.99), (-.66, y * 1.04, 3.0), .008, 'dark', 6)
    hull.merge(cyl(.022, .05, 8), M((.1, -.5, 1.96)), 'dark'); tube(hull, (.1, -.5, 1.99), (.06, -.52, 2.55), .007, 'dark', 6)
    # ---------------------------------------------------------------- the bed: floor, walls, tailgate, stowage
    hull.merge(box((1.3, 1.44, .06), .01, S), M((-1.31, 0, BED)), 'dark')
    if hi:
        for y in [i * .12 - .66 for i in range(12)]: hull.merge(box((1.26, .03, .02), .005), M((-1.31, y, BED + .04)), 'steel')
    for s in (1, -1):
        hull.merge(slab(-1.98, -.66, s * .74 - .04, s * .74 + .04, BED - .1, 1.34, 0, 0, 0, .012, S), M(), P_)
        hull.merge(box((1.3, .03, .06), .005), M((-1.31, s * .785, 1.27)), 'team')                     # army band on the bed side
        hull.merge(box((1.32, .1, .04), .006), M((-1.31, s * .74, 1.36)), 'black')                     # rail cap
        if hi:
            tube(hull, (-1.9, s * .8, 1.15), (-.75, s * .8, 1.15), .012, 'steel', 6)                    # tie-down rail
            bolts(hull, line((-1.9, s * .785, .96), (-.75, s * .785, .96), 8), (0, s, 0))
    hull.merge(box((.06, 1.44, .4), .012, S), M((-1.96, 0, 1.12)), P_)                                 # tailgate
    # jerry cans: two on a rack outside each bed side behind the cab, two more in the bed's front corners
    def jerry(x, y, z, mat, ang=0):
        hull.merge(box((.3, .13, .42) if True else None, .02 if hi else .01, S), M((x, y, z), (0, 0, ang)), mat)
        hull.merge(box((.07, .03, .05), .008), M((x - .06, y, z + .23), (0, 0, ang)), 'dark')
        if hi: hull.merge(box((.26, .14, .02), .004), M((x, y, z + .06), (0, 0, ang)), mat)
    for s in (1, -1):   # (v4) two on a frame on the tailgate (the side rack sat in the rear wheels)
        jerry(-2.07, s * .21, 1.02, 'olive' if s > 0 else 'red', math.pi / 2)
    tube(hull, (-2.0, .42, 1.3), (-2.0, -.42, 1.3), .015, 'black', 6); tube(hull, (-2.0, .42, .84), (-2.0, -.42, .84), .015, 'black', 6)
    jerry(-.82, .5, BED + .24, 'olive', math.pi / 2); jerry(-.82, -.5, BED + .24, 'red', math.pi / 2)
    hull.merge(box((.5, .3, .26), .015, S), M((-1.72, .46, BED + .16)), 'olive')                       # ammo crates
    hull.merge(box((.5, .3, .22), .015, S), M((-1.72, -.46, BED + .14)), 'olive')
    if hi:
        for y in (.46, -.46): hull.merge(box((.06, .32, .03), .005), M((-1.72, y, BED + .3)), 'metal')
    # ---------------------------------------------------------------- rear: bumper, lamps, hitch, exhaust
    hull.merge(box((.16, 1.6, .2), .02, S), M((-2.03, 0, .72)), 'dark')
    for s in (1, -1):
        hull.merge(box((.03, .16, .08), .005), M((-1.995, s * .6, 1.08)), 'taillamp')
        hull.merge(box((.03, .08, .06), .005), M((-1.995, s * .45, 1.08)), 'lamp')
    hull.merge(box((.22, .1, .08), .01), M((-2.14, 0, .66)), 'dark')
    tube(hull, (-1.4, -.62, .62), (-2.1, -.62, .64), .045, 'black', 10); hull.merge(cyl(.05, .06, 10), M((-2.12, -.62, .64), (0, math.pi / 2, 0)), 'dark')
    if hi:   # panel seams and bolt rows on the tub
        for s in (1, -1):
            for x in (-.66, .64, 1.5): hull.merge(box((.012, .012, .3), .002), M((x, s * .782, .87)), P_)
            bolts(hull, line((-1.9, s * .782, .76), (1.6, s * .782, .76), 18), (0, s, 0))
    out.append(hull)
    # ---------------------------------------------------------------- wheels: big off-road tyres on black spoked rims
    for n, (x, y) in WHEELS.items():
        w = Part(n, lvl); tyre(w, (x, y, WZ), WR, WW, hi, n=30 if hi else 18, lugs=8, rimmat='black', spokes=8 if hi else 0, cover=True, covermat='plate'); out.append(w)
    # ---------------------------------------------------------------- the gun ring (turret group) with the gunner at its centre
    px, py = PIVOT; NR = 36 if hi else 18
    tur.merge(cyl(.56, .05, NR), M((px, py, BED + .05)), 'dark')                                        # race ring on the bed
    tur.merge(cyl(.52, RZ - BED - .06, NR), M((px, py, (BED + RZ) / 2)), 'blackpaint')                  # turntable drum
    tur.merge(cyl(.54, .04, NR), M((px, py, RZ - .01)), 'steel')                                         # deck plate
    if hi:
        bolts(tur, [(px + .5 * math.cos(a), py + .5 * math.sin(a), RZ + .012) for a in [k * math.tau / 18 for k in range(18)]], (0, 0, 1))
        for k in range(10): tur.merge(box((.012, .8, .01), .002), M((px - .38 + k * .085, py, RZ + .015)), 'dark')
    tur.merge(cyl(.53, .05, NR), M((px, py, BED + .2)), 'team')                                          # army band round the drum
    # the mount's pedestal: from the front of the deck up to the yoke
    ax = px + GX
    tur.merge(slab(px + .3, px + .58, -.16, .16, RZ, GZ - .32, .06, .02, .04, .015, S), M(), 'blackpaint')
    tur.merge(box((.38, .5, .08), .01, S), M((ax, 0, GZ - .3)), 'dark')                                 # yoke base
    for s in (1, -1):   # the yoke's armoured cheeks (grey plate, black frames) either side of the gun
        tur.merge(box((.46, .1, .42), .02, S), M((ax + .02, s * .24, GZ - .06)), 'plate')
        tur.merge(box((.48, .03, .44), .01), M((ax + .02, s * .295, GZ - .06)), 'blackpaint')
        tur.merge(cyl(.07, .05, 14), M((ax + .02, s * .31, GZ), (math.pi / 2, 0, 0)), 'dark')          # trunnion caps
        if hi: bolts(tur, [(ax - .12, s * .3, GZ + .1), (ax + .16, s * .3, GZ + .1), (ax - .12, s * .3, GZ - .22), (ax + .16, s * .3, GZ - .22)], (0, s, 0))
    # receiver and motor (the static part of the gun, between the cheeks), the barrels' rear clamp
    tur.merge(box((.42, .2, .2), .02, S), M((ax + .02, 0, GZ)), 'dark')
    tur.merge(cyl(.06, .16, 12), M((ax - .1, 0, GZ + .14), (0, math.pi / 2, 0)), 'black')               # drive motor
    tur.merge(cyl(.09, .08, 16), M((px + BX0 - .02, 0, GZ), (0, math.pi / 2, 0)), 'steel')
    # spade grips back toward the gunner's hands, a trigger bar between them
    G = gunner_data(); gx, gy, gz = G['grip']; gx = px + gx * GS; gzz = RZ + gz * GS; gy = abs(gy) * GS
    for s in (1, -1):
        tube(tur, (ax - .2, s * .08, GZ - .04), (gx + .02, s * gy, gzz + .02), .022, 'black', 8)
        tur.merge(cyl(.026, .1, 10), M((gx, s * gy, gzz)), 'black')
    tube(tur, (gx + .02, gy, gzz + .02), (gx + .02, -gy, gzz + .02), .014, 'metal', 6)
    # ammo can on the right with its feed chute curving into the receiver
    tur.merge(box((.36, .2, .3), .015, S), M((ax - .02, -.48, GZ - .08)), 'olive')
    tur.merge(box((.38, .22, .03), .006), M((ax - .02, -.48, GZ + .08)), 'dark')
    if hi:
        for k in (-1, 1): tur.merge(box((.04, .03, .05), .005), M((ax - .02 + k * .12, -.595, GZ + .05)), 'metal')
    pts = [(ax - .02, -.42, GZ + .08), (ax, -.4, GZ + .2), (ax + .02, -.28, GZ + .24), (ax + .04, -.12, GZ + .12)]
    for a, b in zip(pts, pts[1:]):
        tube(tur, a, b, .04, 'dark', 8)
        if hi:
            for t in (.25, .75): tur.merge(box((.05, .09, .09), .006), M(Vector(a).lerp(Vector(b), t)), 'black')
    # the sensor head on a short mast above the gun: a box with three lenses, a laser window and a small antenna
    tur.merge(box((.06, .06, .2), .01), M((ax - .05, .12, GZ + .2)), 'dark')
    tur.merge(box((.3, .26, .18), .02, S), M((ax + .02, .12, GZ + .38)), 'blackpaint')
    tur.merge(box((.06, .28, .2), .012), M((ax + .18, .12, GZ + .38)), 'plate')
    for (yy, zz, r_) in [(.03, .42, .045), (.12, .42, .045), (.21, .42, .04), (.12, .33, .03)]:
        tur.merge(cyl(r_ + .012, .03, 14), M((ax + .215, yy, GZ + zz), (0, math.pi / 2, 0)), 'black')
        tur.merge(cyl(r_, .02, 14), M((ax + .23, yy, GZ + zz), (0, math.pi / 2, 0)), 'glass')
    tur.merge(box((.12, .1, .08), .01), M((ax - .06, .12, GZ + .51)), 'dark')
    tube(tur, (ax - .1, .2, GZ + .48), (ax - .12, .2, GZ + .9), .006, 'dark', 6)
    # the gunner: one of the game's soldiers, hands on the grips (hi: his own model and maps; lo: a lighter copy in the atlas)
    GM = Matrix.Translation((px, py, RZ)) @ Matrix.Diagonal((GS, GS, GS, 1))
    if hi: out.append(GunnerHi('turret', GM))
    else: gunner_lo(tur, GM, 'uniform')
    out.append(tur)
    # ---------------------------------------------------------------- the gun: six barrels round a central rod, clamps, flash rings
    L = BX1 - BX0; c = px + BX0 + L / 2; nb = 6 if hi else 6
    gun.merge(cyl(.022, L, 10), M((c, 0, GZ), (0, math.pi / 2, 0)), 'dark')
    for k in range(nb):
        a = k / nb * math.tau; yy, zz = math.cos(a) * .048, math.sin(a) * .048
        gun.merge(cyl(.016, L, 8 if hi else 6), M((c, yy, GZ + zz), (0, math.pi / 2, 0)), 'black')
        if hi: gun.merge(cyl(.007, .02, 6), M((px + BX1 + .005, yy, GZ + zz), (0, math.pi / 2, 0)), 'dark')   # bore
    for t in (.12, .55, .96): gun.merge(cyl(.075, .035, 16), M((px + BX0 + L * t, 0, GZ), (0, math.pi / 2, 0)), 'steel')
    out.append(gun)
    return out

def rig():
    k = K_EXPORT; px, py = PIVOT
    mz = [gpos((px + BX1 + .02, math.cos(a) * .048, GZ + math.sin(a) * .048), k) for a in [i / 3 * math.tau for i in range(3)]]
    return {'pivot': gpos((px, py, 1.5), k), 'muz': mz, 'spin': [gpos((px + BX0, 0, GZ), k), [1.0, 0.0, 0.0]],
            'exhaust': gpos((-2.12, -.62, .64), k), 'skirts': [],
            'tracks': [gpos((x, y, 0), k)[0::2] for (x, y) in WHEELS.values()], 'recoil': .02, 'guns': ['gun'], 'pods': [],
            'wheels': [[n, gpos((x, y, WZ), k)] for n, (x, y) in WHEELS.items()]}
