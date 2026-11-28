# The Construction Rover, v3 (Andrew's ECV-07 reference, re-sent 2026-11-24): an 8x8 armoured crane truck, closer to the picture
# and more detailed. An angular armoured cab (raked split windscreen under a visor, roof rails and an amber beacon, hydraulic
# lines down its sides, a locker behind each door), a bull bar over the grille and a hazard-striped bumper with tow hooks; winch
# drums on a frame behind the cab; side lockers between the axle pairs; four outriggers (beam + jack, their own parts: the game
# sets them down when it stops and pulls them in when it drives, rig.legs). On the rear deck the slewing crane house: the
# operator's cab on the left, the boom foot, the luffing ram, a hazard-chevroned counterweight; the sand telescopic boom (a
# lattice window in its base section) rests forward over the cab, its hook block hanging off the head. The house slews and the
# boom luffs about PIV, as the game animates it. Blender axes, metres (X forward, Y left, Z up).
from vk2lib import *
from vk2lib import _bev
from vk2lib import tube as _tube

K_EXPORT = 1.0
PIV = (-1.05, 0.0, 2.62)                     # the boom foot = slew axis + luff hinge (v3b: higher, the boom rides well above the cab)
AXX = [1.66, .88, -.88, -1.66]               # axle pairs .78 apart: the wheels don't cut into each other
WR, WW, WZ, WY = .36, .32, .36, .74
FZ = .78                                     # the deck's and cab's underside, clear of the tyre tops
LEGS = []

def rover(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .025
    def tube(P, a, b, r, mat, n=8): _tube(P, a, b, r, mat, n if hi else max(5, n * 6 // 10))
    def path(P, pts, r, mat, n=8):
        for a, b in zip(pts, pts[1:]): tube(P, a, b, r, mat, n)
    hull = Part('hull', lvl); house = Part('house', lvl); boom = Part('boom', lvl); px, py, pz = PIV; xparts = []
    # ---------------------------------------------------------------- chassis, axles, wheels (in the hull: they don't spring)
    for y in (.4, -.4): hull.merge(box((4.6, .12, .18), .01, S), M((-.1, y, .6)), 'dark')
    for x in AXX:
        hull.merge(cyl(.06, 1.36, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark'); hull.merge(sphere(.15, 12, 8), M((x, 0, WZ), scale=(1, .8, .8)), 'dark')
        for y in (WY, -WY): tyre(hull, (x, y, WZ), WR, WW, hi, n=26 if hi else 16, lugs=8, cover=True, covermat='paint')
        for s in (1, -1): tube(hull, (x, s * .3, WZ + .02), (x - .1, s * .42, .62), .035, 'steel', 8)                    # leaf hangers
    # mudguards over each axle pair: a flat guard at the deck edge with a down-turned lip front and back
    for (x0, x1) in ((.5, 2.04), (-2.04, -.5)):
        for s in (1, -1):
            hull.merge(slab(x0, x1, s * .9 - .22, s * .9 + .2, .9, .95, 0, 0, 0, .006, 1), M(), 'dark')
            for xe in (x0, x1): hull.merge(box((.03, .4, .16), .004), M((xe, s * .92, .84)), 'dark')
    # ---------------------------------------------------------------- the deck: checker plate, army bands, side lockers, fuel tank
    hull.merge(slab(-2.52, .52, -.95, .95, FZ, .94, 0, 0, 0, B, S), M(), 'paint')
    for s in (1, -1): hull.merge(box((3.0, .02, .08), .004), M((-1.0, s * .955, .86)), 'team')
    if hi:
        for i in range(15):
            for j in range(9): hull.merge(box((.06, .016, .008), .002), M((-2.3 + i * .19, -.8 + j * .2, .945), (0, 0, .6 if (i + j) % 2 else -.6)), 'paint')
        for s in (1, -1): bolts(hull, line((-2.3, s * .952, .82), (.4, s * .952, .82), 14), (0, s, 0))
    for s in (1, -1):   # lockers between the axle pairs (the 'crane ops' boxes): body, door face, handle, hinge, stencil band
        hull.merge(box((.5, .32, .36), .015, S), M((-.16, s * .78, .6)), 'paint')
        hull.merge(box((.44, .02, .3), .004), M((-.16, s * .945, .6)), 'plate')
        hull.merge(box((.08, .03, .025), .004), M((-.0, s * .96, .64)), 'metal')
        hull.merge(box((.3, .012, .05), .002), M((-.2, s * .956, .7)), 'hazard')
        if hi: hull.merge(cyl(.015, .26, 6), M((-.39, s * .956, .6)), 'dark')
    # ---------------------------------------------------------------- outriggers (their own parts: they come in while it drives)
    LEGS.clear()
    for i, (x, s) in enumerate([(.3, 1), (.3, -1), (-2.33, 1), (-2.33, -1)]):
        lp = Part('leg%d' % i, lvl); fp = Part('foot%d' % i, lvl)
        din, dup = outrigger(hull, lp, fp, x, s, .5, 1.45, .68, .3, .76, hi, S, 1.03, 'paint', .2); LEGS.append((i, s, din, dup)); xparts += [lp, fp]
    # ---------------------------------------------------------------- the cab: armoured, angular, a raked split windscreen
    cx0, cx1 = .52, 2.12
    hull.merge(slab(cx0, cx1, -.96, .96, FZ, 1.48, 0, 0, 0, B, S), M(), 'paint')
    hull.merge(slab(cx0, cx1 - .2, -.92, .92, 1.46, 2.05, 0, .4, .1, B, S), M(), 'paint')
    hull.merge(slab(cx1 - .1, cx1 + .14, -.86, .86, FZ, 1.4, 0, .08, .04, B, S), M(), 'paint')                           # nose plate
    WA = math.atan2(.4, .59); wx = lambda z: cx1 - .2 - (z - 1.46) * .4 / .59
    for s in (1, -1):
        hull.merge(box((.04, .64, .34), .006), M((wx(1.74) + .025, s * .38, 1.74), (0, -WA, 0)), 'glass')
        for z in (1.55, 1.93): hull.merge(box((.05, .7, .04), .006), M((wx(z) + .03, s * .38, z), (0, -WA, 0)), 'dark')
        if hi: hull.merge(box((.015, .46, .015), .002), M((wx(1.6) + .05, s * .36, 1.6), (0, -WA, s * .3)), 'black')        # wiper
    hull.merge(box((.06, .08, .44), .008), M((wx(1.74) + .03, 0, 1.74), (0, -WA, 0)), 'paint')                          # centre post
    hull.merge(slab(cx1 - .66, cx1 - .4, -.96, .96, 2.03, 2.08, 0, 0, 0, .01, S), M(), 'dark')                           # visor
    if hi:
        for i in range(7): hull.merge(box((.02, .05, .3), .004), M((cx1 + .15, -.3 + i * .1, 1.12)), 'black')      # grille slats
    hull.merge(box((.04, .72, .36), .008), M((cx1 + .13, 0, 1.12)), 'dark')
    for s in (1, -1):
        # headlamps, door (lower plate + framed window on the slope), handle, hinges, locker behind the door, step, mirror
        hull.merge(box((.06, .24, .14), .01), M((cx1 + .14, s * .62, 1.2)), 'black'); hull.merge(box((.02, .2, .1), .004), M((cx1 + .17, s * .62, 1.2)), 'lamp')
        hull.merge(box((.02, .06, .04), .003), M((cx1 + .17, s * .78, 1.06)), 'beacon')
        hull.merge(box((.66, .03, .5), .01, S), M((1.32, s * .975, 1.2)), 'paint')
        if hi:
            for z in (.96, 1.44): hull.merge(box((.68, .012, .012), .002), M((1.32, s * .992, z)), 'dark')
            for z in (1.05, 1.35): hull.merge(cyl(.022, .1, 8), M((1.62, s * .99, z)), 'dark')
        hull.merge(box((.48, .02, .28), .006), M((1.3, s * .9, 1.72)), 'glass')
        hull.merge(box((.54, .03, .04), .006), M((1.3, s * .905, 1.88)), 'dark'); hull.merge(box((.54, .03, .04), .006), M((1.3, s * .925, 1.56)), 'dark')
        hull.merge(box((.1, .035, .03), .006), M((1.06, s * .995, 1.3)), 'metal')
        hull.merge(box((.62, .03, .07), .006), M((1.32, s * .99, 1.02)), 'team')
        hull.merge(box((.3, .05, .52), .012, S), M((.72, s * .975, 1.18)), 'plate')                                       # locker
        hull.merge(box((.06, .03, .03), .004), M((.62, s * 1.0, 1.24)), 'metal')
        if hi:
            for k in range(3): hull.merge(box((.22, .012, .01), .002), M((.74, s * 1.002, 1.36 - k * .04)), 'dark')     # its data plate
        hull.merge(box((.34, .14, .04), .006), M((1.32, s * 1.06, .62)), 'black')
        for dx in (-.14, .14): tube(hull, (1.32 + dx, s * 1.06, .62), (1.32 + dx, s * .97, .8), .015, 'black', 6)
        tube(hull, (1.78, s * .9, 1.9), (1.88, s * 1.13, 1.92), .015, 'black'); hull.merge(box((.05, .1, .2), .012), M((1.88, s * 1.16, 1.86)), 'black')
        # hydraulic lines over the roof edge and down the cab's side, a grab handle at the rear corner
        path(hull, [(1.2, s * .78, 2.07), (.7, s * .8, 2.07), (.6, s * .9, 1.98), (.57, s * .99, 1.7), (.56, s * 1.0, 1.0), (.48, s * .99, .9)], .022, 'black', 8)
        path(hull, [(1.2, s * .74, 2.08), (.66, s * .76, 2.08), (.55, s * .87, 1.98), (.53, s * .97, 1.7), (.52, s * .98, 1.0)], .016, 'dark', 6)
        tube(hull, (.56, s * .99, 1.0), (.56, s * .99, 1.9), .018, 'steel', 6)
    # roof: rails on posts round its edge, the amber beacon, a vent box
    for s in (1, -1):
        path(hull, [(.62, s * .74, 2.14), (1.4, s * .74, 2.14)], .018, 'black', 6)
        for x in (.66, 1.0, 1.36): tube(hull, (x, s * .74, 2.05), (x, s * .74, 2.14), .014, 'black', 6)
    for s in (1, -1): tube(hull, (.62, s * .74, 2.14), (.62, s * .3, 2.14), .018, 'black', 6)
    hull.merge(cyl(.07, .05, 14), M((1.5, 0, 2.08)), 'dark'); hull.merge(cyl(.06, .06, 14), M((1.5, 0, 2.135)), 'beacon')
    hull.merge(box((.3, .3, .12), .015, S), M((.9, -.35, 2.1)), 'paint')
    if hi:
        for i in range(4): hull.merge(box((.26, .02, .02), .003), M((.9, -.47 + i * .08, 2.165)), 'black')
    hull.merge(slab(.48, .54, -.92, .92, FZ, 2.05, 0, 0, 0, .01, 1), M(), 'paint')                                        # cab back wall
    # ---------------------------------------------------------------- bull bar, hazard bumper with tow hooks
    hull.merge(box((.16, 1.86, .26), .015, S), M((cx1 + .24, 0, .64)), 'hazard')
    for s in (1, -1):
        path(hull, [(cx1 + .32, s * .4, .6), (cx1 + .4, s * .4, .56), (cx1 + .4, s * .4, .48), (cx1 + .34, s * .4, .44)], .025, 'metal', 6)   # hook
        tube(hull, (cx1 + .3, s * .82, .78), (cx1 + .36, s * .78, 1.34), .03, 'black'); tube(hull, (cx1 + .36, s * .78, 1.34), (cx1 + .36, s * .3, 1.4), .03, 'black')
        for y in (.2, .45): tube(hull, (cx1 + .32, s * y, .78), (cx1 + .36, s * y, 1.38), .022, 'black', 6)
    tube(hull, (cx1 + .36, .3, 1.4), (cx1 + .36, -.3, 1.4), .03, 'black'); tube(hull, (cx1 + .33, .8, 1.0), (cx1 + .33, -.8, 1.0), .025, 'black')
    # ---------------------------------------------------------------- behind the cab: the winch drums on their frame
    for y in (.58, 0, -.58): hull.merge(box((.42, .07, .42), .01, S), M((.2, y, 1.12)), 'paint')
    for y in (.29, -.29):
        hull.merge(cyl(.17, .48, 18), M((.2, y, 1.16), (math.pi / 2, 0, 0)), 'dark')
        if hi:
            for k in range(8): hull.merge(cyl(.176, .025, 18), M((.2, y - .19 + k * .054, 1.16), (math.pi / 2, 0, 0)), 'steel')   # rope wraps
            tube(hull, (.2, y, 1.34), (-.2, y * .5, 1.9), .008, 'steel', 6)
    # ---------------------------------------------------------------- rear: hazard bumper, lamps, steps
    hull.merge(box((.12, 1.9, .26), .015, S), M((-2.59, 0, .66)), 'hazard')
    for s in (1, -1):
        hull.merge(box((.03, .14, .08), .005), M((-2.535, s * .72, .86)), 'taillamp'); hull.merge(box((.03, .08, .06), .005), M((-2.535, s * .56, .86)), 'lamp')
    # ---------------------------------------------------------------- the crane house (slews): ring, body, counterweight, cab, winches
    house.merge(cyl(.82, .1, 36 if hi else 18), M((px, py, .99)), 'dark')
    house.merge(slab(px - 1.0, px + .7, -.78, .78, 1.02, 1.52, .1, .2, .04, B, S), M(), 'paint')
    house.merge(box((.55, 1.62, .9), .02, S), M((px - 1.08, 0, 2.0)), 'paint')                                           # counterweight, up behind the boom foot
    house.merge(box((.03, 1.5, .8), .006), M((px - 1.36, 0, 2.0)), 'hazard')
    for s in (1, -1): house.merge(box((.57, .03, .92), .006), M((px - 1.08, s * .81, 2.0)), 'dark')
    house.merge(box((.4, 1.2, .06), .01, S), M((px - 1.0, 0, 1.53)), 'dark')                                             # its mount
    if hi: bolts(house, line((px - 1.37, -.65, 2.36), (px - 1.37, .65, 2.36), 6) + line((px - 1.37, -.65, 1.64), (px - 1.37, .65, 1.64), 6), (-1, 0, 0))
    # the operator's cab, left side: sloped front, big windows, a door with its window, a visor, a work lamp
    oc = hexa([(px - .45, .3, 1.5), (px + .62, .3, 1.5), (px + .62, .8, 1.5), (px - .45, .8, 1.5), (px - .45, .3, 2.48), (px + .34, .3, 2.48), (px + .34, .8, 2.48), (px - .45, .8, 2.48)])
    _bev(oc, B, S); house.merge(oc, M(), 'paint')
    OA = math.atan2(.28, .98)
    house.merge(box((.04, .42, .62), .008), M((px + .5, .55, 2.0), (0, -OA, 0)), 'glass')
    house.merge(box((.05, .46, .04), .006), M((px + .58, .55, 1.68), (0, -OA, 0)), 'dark'); house.merge(box((.05, .46, .04), .006), M((px + .41, .55, 2.31), (0, -OA, 0)), 'dark')
    house.merge(box((.62, .02, .5), .008), M((px + .02, .81, 2.06)), 'glass')                                            # side window / door
    for z in (1.79, 2.33): house.merge(box((.68, .03, .04), .006), M((px + .02, .815, z)), 'dark')
    for x in (px - .3, px + .34): house.merge(box((.04, .03, .58), .006), M((x, .815, 2.06)), 'dark')
    house.merge(box((.6, .03, .26), .008, S), M((px + .02, .815, 1.64)), 'paint')
    house.merge(box((.1, .035, .03), .006), M((px - .22, .835, 1.66)), 'metal')
    house.merge(box((.5, .02, .3), .006), M((px - .05, .295, 2.1)), 'glass')                                             # inner window
    house.merge(slab(px + .24, px + .5, .28, .82, 2.46, 2.5, 0, 0, 0, .008, 1), M(), 'dark')                              # visor
    house.merge(box((.1, .14, .1), .01), M((px + .3, .7, 2.55)), 'black'); house.merge(box((.02, .1, .06), .004), M((px + .355, .7, 2.55)), 'lamp')
    tube(house, (px - .46, .82, 1.6), (px - .46, .82, 2.4), .016, 'steel', 6)                                              # grab handle
    # the power pack on the right: a box with a grille and an exhaust
    house.merge(box((.8, .44, .5), .02, S), M((px - .2, -.52, 1.75)), 'paint')
    house.merge(box((.6, .02, .3), .004), M((px - .2, -.745, 1.75)), 'dark')
    if hi:
        for i in range(6): house.merge(box((.56, .02, .02), .003), M((px - .2, -.75, 1.63 + i * .05)), 'black')
    tube(house, (px - .45, -.6, 2.0), (px - .45, -.6, 2.35), .04, 'dark', 10)
    # boom foot cheeks, the foot pin, hydraulic hoses, the luffing ram's barrel
    for s in (1, -1): house.merge(slab(px - .35, px + .25, s * .2 - .06, s * .2 + .06, 1.5, pz + .2, .05, .12, 0, .015, S), M(), 'paint')
    house.merge(cyl(.09, .54, 14), M((px, 0, pz), (math.pi / 2, 0, 0)), 'steel')
    if hi:
        for k in range(4): path(house, [(px - .32, -.24 + k * .05, 1.52), (px - .1, -.22 + k * .05, 1.78), (px + .3, -.16 + k * .03, 1.6)], .012, 'black', 6)
    RA = (px + .55, 0, 1.5); RB = (px + 1.15, 0, pz + .02)                                                                 # ram: from the house front up to the boom
    d = Vector(RB) - Vector(RA)
    tube(house, RA, Vector(RA) + d * .62, .1, 'dark', 14); house.merge(slab(px + .42, px + .72, -.2, .2, 1.36, 1.58, 0, 0, 0, .01, S), M(), 'paint')
    house.merge(cyl(.07, .44, 12), M(RA, (math.pi / 2, 0, 0)), 'steel')
    # ---------------------------------------------------------------- the boom (luffs): three telescopic sections, lattice window
    bx0, bx1 = px - .45, px + 3.8
    secs = [(bx0, px + 1.62, .22, .26), (px + 1.52, px + 2.86, .18, .21), (px + 2.76, bx1, .15, .18)]
    for (a, b, hw, hh) in secs:
        boom.merge(slab(a, b, -hw, hw, pz - hh + .14, pz + hh + .14, 0, .02, .02, .015, S), M(), 'tan')
        boom.merge(box((.08, hw * 2 + .02, hh * 2 + .02), .006), M((b - .05, 0, pz + .14)), 'dark')                       # wear-pad collar
    for s in (1, -1):   # the lattice window in the base section: a dark recess, braces and posts
        boom.merge(box((1.1, .02, .3), .004), M((px + .55, s * .222, pz + .14)), 'dark')
        for k in range(5):
            x = px + .07 + k * .24; boom.merge(box((.04, .03, .32), .004), M((x, s * .228, pz + .14)), 'tan')
            if k < 4: boom.merge(box((.03, .03, .36), .004), M((x + .12, s * .229, pz + .14), (0, .62 if k % 2 else -.62, 0)), 'tan')
    tube(boom, Vector(RA) + d * .55, RB, .06, 'steel', 12)                                                                # the ram's rod
    boom.merge(box((.24, .36, .18), .015, S), M((RB[0], 0, RB[2] - .05)), 'tan')
    if hi:
        tube(boom, (bx0 + .2, 0, pz + .42), (bx1, 0, pz + .34), .01, 'black', 6)
        for k in range(3): tube(boom, (px + .1, .12 - k * .12, pz + .41), (px + 1.5, .1 - k * .1, pz + .41), .008, 'black', 6)
    boom.merge(box((.08, .32, .34), .01), M((bx0 - .02, 0, pz + .14)), 'hazard')                                         # foot end chevrons
    # the head: sheaves, hazard plates, the hook block on two falls, the hook
    hx = bx1 + .1
    boom.merge(box((.3, .34, .4), .02, S), M((hx, 0, pz + .14)), 'tan')
    boom.merge(box((.03, .32, .38), .004), M((hx + .155, 0, pz + .14)), 'hazard')
    for s in (1, -1): boom.merge(box((.26, .02, .3), .004), M((hx, s * .172, pz + .14)), 'hazard')
    for y in (-.1, .1): boom.merge(cyl(.14, .05, 18), M((hx + .1, y, pz + .02), (math.pi / 2, 0, 0)), 'steel')
    hz = 1.0
    for y in (-.06, .06): tube(boom, (hx + .22, y, pz - .08), (hx + .22, y, hz + .38), .008, 'black', 6)
    boom.merge(box((.2, .24, .34), .02, S), M((hx + .22, 0, hz + .22)), 'hazard')
    for y in (-.07, .07): boom.merge(cyl(.08, .03, 14), M((hx + .22, y, hz + .3), (math.pi / 2, 0, 0)), 'steel')
    tube(boom, (hx + .22, 0, hz + .05), (hx + .22, 0, hz - .06), .024, 'steel', 8)
    hk = [(hx + .22 + math.cos(a) * .09, 0, hz - .16 + math.sin(a) * .09) for a in [math.pi * (.5 + k * .3) for k in range(6)]]
    path(boom, [(hx + .22, 0, hz - .06)] + hk, .022, 'steel', 6)
    return [hull, house, boom] + xparts

def rig():
    k = K_EXPORT
    return {'pivot': gpos(PIV, k), 'muz': [], 'exhaust': gpos((-1.5, -.6, 2.35), k), 'skirts': [], 'tracks': [], 'recoil': 0,
            'guns': ['boom'], 'pods': [], 'wheels': [], 'crane': 1, 'legs': legs_rig(LEGS, k)}
