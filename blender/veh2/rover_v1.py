# The Construction Rover: a five-axle truck crane, same layout as the game's model (wheels r .36, cab at the front, slewing crane
# on the rear deck with its pivot at game (-.95, 1.86, .25), a telescopic boom resting forward over the cab). Blender axes, metres.
from vk2lib import *
from vk2lib import _bev

K_EXPORT = 1.0
PIV = (-.95, -.25, 1.86)                     # Blender (x, y, z) of the slew/luff pivot
AXX = [-1.45, -.85, -.25, .95, 1.55]
WR, WW, WZ, WY = .36, .28, .36, .66

def rover(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .025
    hull = Part('hull', lvl); house = Part('house', lvl); boom = Part('boom', lvl)
    # ---- chassis, axles, wheels (in the hull: the rover's wheels don't spring)
    for y in (.38, -.38): hull.merge(box((4.3, .1, .16), .01, S), M((0, y, .5)), 'dark')
    for x in AXX:
        hull.merge(cyl(.055, 1.2, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark')
        for y in (WY, -WY): tyre(hull, (x, y, WZ), WR, WW, hi, n=24 if hi else 16, lugs=6)
    for (x0, x1) in ((-1.86, .16), (.56, 1.96)):            # mudguards over each axle group
        for s in (1, -1):
            hull.merge(slab(x0, x1, s * .5 - .3, s * .5 + .3, .76, .8, 0, 0, 0, .006, 1), M((0, s * .32, 0)), 'dark')
    # side boxes between the axle groups: fuel tank one side, tool lockers the other, steps
    hull.merge(cyl(.17, .5, 14), M((.33, .7, .58), (0, math.pi / 2, 0)), 'steel')
    hull.merge(box((.46, .26, .34), .02, S), M((.33, -.7, .6)), 'paint')
    if hi:
        hull.merge(box((.02, .2, .26), .004), M((.565, -.7, .6)), 'paint'); bolts(hull, line((.12, -.835, .74), (.54, -.835, .74), 4), (0, -1, 0))
        for x in (.18, .48): hull.merge(box((.04, .03, .4), .004), M((x, .7, .58)), 'dark')   # tank straps
    # rear deck (checker plate) with an army band along its side, hazard corners
    hull.merge(slab(-2.18, .66, -.92, .92, .62, .8, 0, 0, 0, B, S), M(), 'paint')
    for s in (1, -1): hull.merge(box((2.6, .02, .08), .004), M((-.8, s * .925, .7)), 'team')
    for s in (1, -1): hull.merge(box((.12, .3, .16), .01, S), M((-2.2, s * .7, .7)), 'hazard')
    if hi:
        for i in range(14):
            for j in range(9): hull.merge(box((.06, .016, .008), .002), M((-2.05 + i * .19, -.8 + j * .2, .805), (0, 0, .6 if (i + j) % 2 else -.6)), 'paint')
    # outriggers (stowed): beams across the frame front and rear, jack pads
    for x in (.72, -2.0):
        hull.merge(box((.2, 1.9, .16), .012, S), M((x, 0, .52)), 'steel')
        for s in (1, -1):
            hull.merge(cyl(.06, .3, 10), M((x, s * .98, .45)), 'dark'); hull.merge(cyl(.13, .04, 14), M((x, s * .98, .29)), 'hazard')
    # ---- cab: angular, a raked windscreen, beacons, mirrors, grille, bumper
    hull.merge(slab(1.15, 2.26, -.9, .9, .62, 1.3, 0, 0, 0, B, S), M(), 'paint')
    hull.merge(slab(1.15, 2.2, -.88, .88, 1.3, 1.92, 0, .34, .08, B, S), M(), 'paint')
    hull.merge(slab(1.86, 2.12, -.78, .78, 1.34, 1.84, 0, .28, .06, .006, 1), M((.012, 0, 0)), 'glass')   # windscreen
    for s in (1, -1):
        hull.merge(box((.5, .02, .34), .006), M((1.5, s * .875, 1.6)), 'glass')                              # side windows
        hull.merge(box((.62, .025, .56), .01, S), M((1.5, s * .91, 1.06)), 'paint')                          # doors
        hull.merge(box((.62, .028, .1), .004), M((1.5, s * .918, .9)), 'team')                               # army band
        hull.merge(box((.08, .03, .03), .005), M((1.3, s * .93, 1.18)), 'metal')
        tube(hull, (2.1, s * .86, 1.62), (2.22, s * 1.04, 1.7), .014, 'dark'); hull.merge(box((.04, .12, .2), .01), M((2.22, s * 1.08, 1.66)), 'dark')
        for z in (.75, .55): hull.merge(box((.22, .2, .03), .006), M((1.3, s * .95, z)), 'steel')            # steps
        hull.merge(cyl(.07, .1, 14), M((2.26, s * .62, .98), (0, math.pi / 2, 0)), 'dark')
        hull.merge(cyl(.055, .02, 14), M((2.315, s * .62, .98), (0, math.pi / 2, 0)), 'lamp')
        hull.merge(box((.03, .16, .07), .005), M((-2.235, s * .62, .74)), 'taillamp')
    hull.merge(cyl(.07, .12, 12), M((1.4, .62, 1.98)), 'beacon'); hull.merge(cyl(.08, .03, 12), M((1.4, .62, 1.93)), 'dark')
    hull.merge(box((.06, .9, .36), .01, S), M((2.25, 0, 1.02)), 'dark')                                       # grille
    if hi:
        for i in range(7): hull.merge(box((.03, .84, .025), .004), M((2.28, 0, .88 + i * .045)), 'steel')
    hull.merge(box((.16, 1.86, .2), .015, S), M((2.34, 0, .62)), 'hazard')                                   # bumper
    if hi:
        bolts(hull, line((1.2, .905, .7), (2.2, .905, .7), 9) + line((1.2, -.905, .7), (2.2, -.905, .7), 9), (0, 1, 0))
        bolts(hull, line((1.2, -.905, .7), (2.2, -.905, .7), 9), (0, -1, 0))
        for s in (1, -1):
            for x in (1.18, 1.82): hull.merge(box((.012, .012, .62), .002), M((x, s * .906, 1.0)), 'paint')
    tube(hull, (1.25, -.72, 1.9), (1.25, -.75, 2.4), .01, 'dark', 6)                                       # whip aerial
    # ---- crane house (slews with the boom): turntable, operator cab, engine box, counterweight
    px, py, pz = PIV
    house.merge(cyl(.58, .1, 28 if hi else 16), M((px, py, .85)), 'dark')
    if hi:
        bolts(house, [(px + .52 * math.cos(a), py + .52 * math.sin(a), .9) for a in [i * math.tau / 16 for i in range(16)]], (0, 0, 1))
    house.merge(slab(px - 1.05, px + .45, py - .5, py + .5, .9, 1.45, 0, .05, 0, B, S), M(), 'paint')       # deck of the house
    house.merge(slab(px - .2, px + .45, py + .5, py + .95, .9, 1.62, 0, .12, .04, B, S), M(), 'paint')       # operator cab (left)
    house.merge(box((.02, .36, .4), .005), M((px + .395, py + .72, 1.35), (0, -.2, 0)), 'glass')
    house.merge(box((.44, .02, .34), .005), M((px + .1, py + .955, 1.32)), 'glass')
    house.merge(slab(px - 1.1, px - .55, py - .62, py + .62, .9, 1.62, 0, 0, .04, B, S), M(), 'hazard')       # counterweight
    house.merge(box((.3, .3, .12), .01, S), M((px - .55, py - .2, 1.5)), 'dark')                             # engine hatch
    tube(house, (px - .65, py - .4, 1.45), (px - .65, py - .4, 1.95), .035, 'black', 10)                     # exhaust
    for s in (1, -1): house.merge(box((.3, .06, .3), .01, S), M((px + .05, py + s * .21, pz - .08)), 'steel')    # boom hinge cheeks
    house.merge(box((1.3, .03, .1), .004), M((px - .35, py - .505, 1.2)), 'team')
    if hi:
        for i in range(6): house.merge(box((.02, .3, .02), .003), M((px - .9 + i * .06, py - .628, 1.3)), 'dark')   # vents
        bolts(house, line((px - 1.0, py - .51, .98), (px + .4, py - .51, .98), 8), (0, -1, 0))
    # ---- telescopic boom (luffs about the pivot): three sections, sheave head, hook, luffing ram
    up = math.radians(3.5); R = Matrix.Translation(Vector(PIV)) @ Matrix.Rotation(up, 4, 'Y').inverted()
    def bseg(x0, x1, w, h, mat):
        b = slab(x0, x1, -w / 2, w / 2, -h / 2 + .14, h / 2 + .14, 0, 0, .02, .012, S); boom.merge(b, R, mat)
    bseg(-.3, 2.1, .38, .34, 'yellow'); bseg(2.0, 3.35, .32, .28, 'yellow'); bseg(3.25, 4.4, .26, .22, 'yellow')
    for x in (2.08, 3.33): boom.merge(box((.06, .4 if x < 3 else .34, .36 if x < 3 else .3), .008), R @ M((x, 0, .14)), 'dark')
    boom.merge(box((.26, .28, .26), .02, S), R @ M((4.45, 0, .12)), 'hazard')                                      # head
    boom.merge(cyl(.11, .1, 16), R @ M((4.52, 0, .06), (math.pi / 2, 0, 0)), 'steel')                            # sheave
    tip = R @ Vector((4.55, 0, -.02)); hook = Vector((tip.x, tip.y, pz - .72))
    tube(boom, tip, hook + Vector((0, 0, .1)), .008, 'black', 6)
    boom.merge(box((.12, .1, .14), .015, S), Matrix.Translation(hook + Vector((0, 0, .05))), 'hazard')         # hook block
    boom.merge(cyl(.035, .1, 10), Matrix.Translation(hook - Vector((0, 0, .06))), 'dark')
    m0 = R @ Vector((1.25, 0, -.04)); m1 = Vector((px + .3, py, .98))
    tube(boom, m0, m1, .07, 'steel', 12); tube(boom, m0.lerp(m1, .05), m0.lerp(m1, .55), .045, 'metal', 10)       # luffing ram
    if hi:
        for x in [i * .3 + .1 for i in range(7)]:
            for s in (1, -1): boom.merge(box((.012, .01, .3), .002), R @ M((x, s * .192, .14)), 'yellow')        # stiffener ribs
        bolts(boom, [R @ Vector((x, 0, .315)) for x in [i * .22 for i in range(10)]], (0, 0, 1))
    return [hull, house, boom]

def rig():
    return {'pivot': gpos(PIV), 'house': 'house', 'boom': 'boom'}
