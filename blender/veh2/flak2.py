# Dawgs Uprising: the Medium Anti-Air Vehicle (unit 'flak'), v5 (2026-11-28): modelled from Andrew's MAA-88 concept (the 3/4
# render and the front / rear / side / top sheet) as real geometry, the way the Heavy AA and the Construction Rover were redone
# (v4 had its detail painted on). An 8x8 armoured carrier: a lofted wedge hull over the wheels (glacis with the driver's hatch and
# periscope, lamp pods at the nose corners, a bull bar with tow shackles, a side door with its vision block, the army stripe down
# each side, coil springs over every wheel, an engine grille and stowage box on the rear deck, a rear door with two folded
# stabiliser arms); the turret on its toothed ring: a chamfered body with the four-missile block in its face, a cannon pod on each
# side with two barrels stacked in it (they elevate together on one trunnion), and the radar panel on its mast at the back.
# Parts for the game: hull, w0..w7 (each wheel on its spring), turret (slews), gunL / gunR (the pods, elevate), radar (turns);
# hullL / turretL for far away. Blender axes, metres: X forward, Y left, Z up.
from vk2lib import *
import vk2lib as V
from sam2 import offset2, rrect, Pl, slab2, ring2, prism, place, stick, cylx, cyly, lathe_ax, ringpath, louvres, bolt_row, edge_bolts
import vehcommon as C

NAME = 'flak'; PREFIX = 'fk_'
PAL = {'paint': (.08, .095, .05)}
AX = (1.62, .62, -.78, -1.78); WZ, WR, WY, WW = .46, .46, .98, .36
ZF, ZT = 1.04, 1.6                                   # the upper hull's underside (over the wheels) and its roof
PX = -.25                                            # the turret's slewing axis (x)
ZR = ZT + .08                                        # the turret ring's top
TX, TZ = -.12, 2.06                                  # the cannon pods' trunnion
PY = .76                                             # the pods' centre line (y, each side)
BZ = (.085, -.085)                                   # the two barrels in each pod (z off the trunnion)
BL = 1.75                                            # barrel length from the pod face
RX, RZ = -1.0, 2.3                                   # the radar mast (x) and the turret top under it

def hsec(wb, wt, zt):
    """the upper hull's cross-section: flat underside, sides leaning in to a chamfered roof edge"""
    c = .06
    return [(-wb, ZF), (wb, ZF), (wb + .04, ZF + .26), (wt, zt - c), (wt - c, zt), (-(wt - c), zt), (-wt, zt - c), (-(wb + .04), ZF + .26)]
HULL = [(-2.42, 1.14, 1.0, ZT), (1.22, 1.14, 1.0, ZT), (2.42, .9, .78, 1.16)]

def hull_body(h, hi, S):
    B = .03 if hi else .022
    loft(h, [(x, hsec(wb, wt, zt)) for x, wb, wt, zt in HULL], 'paint', B, S)
    # the lower hull between the wheels, its nose plate down to the bumper
    low = [(-2.3, .58), (2.02, .58), (2.4, .82), (2.42, 1.06), (-2.42, 1.06), (-2.42, .78)]
    h.merge(prism(low, 'y', -.64, .64, .02 if hi else .014, S), M(), 'paint')
    gd = Vector((1.2, 0, -.44)); GL = Pl((1.22, 0, ZT), (0, 1, 0), gd.normalized(), (.44, 0, 1.2))   # the glacis (a plane on the loft's top)
    glen = gd.length
    # the driver's hatch: a hexagonal raised plate, its periscope block and handle, hinges
    hx = [(-.26, .3), (.26, .3), (.34, .48), (.26, .78), (-.26, .78), (-.34, .48)]
    slab2(h, GL, hx, -.004, .03, 'paint', .008 if hi else 0, S)
    slab2(h, GL, offset2(hx, -.06), .03, .05, 'paint', .006 if hi else 0, S)
    stick(h, box((.24, .1, .1), .01 if hi else 0), GL.p(0, .36, .05), GL.n, 'dark', .05, up=gd)
    stick(h, box((.2, .02, .05), .003 if hi else 0), GL.p(0, .31, .05), GL.n, 'glass', .07, up=gd)
    tube(h, GL.p(-.1, .62, .06), GL.p(.1, .62, .06), .014, 'dark', 6 if hi else 4)
    for y in (-.2, .2): tube(h, GL.p(y, .62, .055), GL.p(y, .67, .1), .012, 'dark', 6 if hi else 4)
    if hi: bolt_row(h, GL, [(a * .88, b) for a, b in offset2(hx, -.03)], .03, .01)
    # the lamp pods on the nose corners: chamfered boxes with the lamp in a recess
    for s in (1, -1):
        c = GL.p(s * .62, glen - .12, .0)
        stick(h, box((.24, .2, .14), .025 if hi else .014, S), c, GL.n, 'paint', .06, up=gd)
        NF = Pl(c + GL.n * .06 + gd.normalized() * .1, (0, 1, 0), GL.n, gd.normalized())
        slab2(h, NF, rrect(.14, .07, .02, 2, s * 0, 0), -.004, .012, 'black'); slab2(h, NF, rrect(.11, .05, .015, 2, 0, 0), .008, .016, 'lamp')
    # the front: a grille in the lower nose plate, marker lamps
    np_ = Vector((.38, 0, .24)); NP = Pl((2.02, 0, .58), (0, 1, 0), np_.normalized(), (.24, 0, -.38))
    louvres(h, NP, -.4, .4, .08, .34, 5, 'paint', 'black', .016, -.5, hi)
    for s in (1, -1): slab2(h, Pl((2.42, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0)), [(s * .5, .9), (s * .66, .9), (s * .66, .96), (s * .5, .96)], 0, .02, 'beacon')
    # the bull bar: a frame across the nose on two stays each side, the tow shackles under it
    n = 10 if hi else 6
    bar = [(2.62, .9, .78), (2.66, .7, .78), (2.66, -.7, .78), (2.62, -.9, .78)]
    for a, b in zip(bar, bar[1:]): tube(h, a, b, .03, 'dark', n)
    for s in (1, -1):
        tube(h, (2.62, s * .9, .78), (2.6, s * .9, 1.1), .03, 'dark', n); tube(h, (2.6, s * .9, 1.1), (2.48, s * .86, 1.14), .028, 'dark', n)
        tube(h, (2.66, s * .45, .78), (2.66, s * .45, 1.0), .028, 'dark', n); tube(h, (2.66, s * .45, 1.0), (2.46, s * .45, 1.08), .026, 'dark', n)
        tube(h, (2.64, s * .45, .78), (2.36, s * .45, .76), .025, 'dark', n)
        h.merge(box((.08, .1, .08), .01 if hi else 0), M((2.44, s * .45, .66)), 'dark')
        ringpath(h, (2.5, s * .45, .58), .06, .017 if hi else .02, 14 if hi else 8, 'steel', 'yz', math.radians(-250), math.radians(70), 8 if hi else 5)
    tube(h, (2.66, .45, .92), (2.66, -.45, .92), .024, 'dark', n)
    # the sides: the army stripe, the door with its vision block, handles, fender lips, hand holds
    for s in (1, -1):
        SL = Pl((0, s * 1.14, ZF), (1, 0, 0), Vector((0, s * .04, .26)).normalized(), Vector((0, s * .26, -.04)).normalized())   # the lower band
        SU = Pl((0, s * 1.18, ZF + .26), (1, 0, 0), Vector((0, -s * .18, .24)).normalized(), Vector((0, s * .24, .18)).normalized())   # the sloped upper side
        slab2(h, SL, [(-2.2, .11), (.25, .11), (.25, .17), (-2.2, .17)], -.003, .008, 'team')                            # army stripe
        slab2(h, SL, [(1.0, .11), (1.6, .11), (1.6, .17), (1.0, .17)], -.003, .008, 'team')
        slab2(h, SL, [(.95, .02), (.32, .02), (.32, .25), (.95, .25)], -.004, .022, 'paint', .007 if hi else 0, S)     # the door, lower
        slab2(h, SU, [(.95, .01), (.32, .01), (.32, .27), (.84, .27), (.95, .2)], -.004, .02, 'paint', .007 if hi else 0, S)   # and upper
        win = [(.82, .08), (.5, .08), (.5, .22), (.76, .22)]
        slab2(h, SU, win, .016, .026, 'glass'); ring2(h, SU, win, .03, .016, .04, 'paint')
        stick(h, box((.14, .035, .04), .006 if hi else 0), SL.p(.42, .2, .03), SL.n, 'dark', .015, up=(0, 0, 1))
        if hi:
            for z in (.06, .2): h.merge(cyl(.018, .08, 8), M(SL.p(.95, z, .02)), 'dark')
            edge_bolts(h, SL, .95, .32, .02, .25, .14, .022, .022, .009)
        h.merge(box((4.7, .06, .05), .01 if hi else 0, S), M((-.05, s * 1.16, ZF + .01)), 'dark')                        # fender lip
        for x in (-1.6, -2.1): tube(h, (x, s * 1.13, 1.45), (x + .2, s * 1.13, 1.45), .014, 'dark', 6 if hi else 4)     # grab handles
        # the suspension: a coil spring and a shock over each wheel, a trailing arm from the hull
        for x in AX:
            C.spring(h, (x - .02, s * .78, WZ + .1), (x - .02, s * .78, ZF - .02), .085, .016, 6, hi)
            tube(h, (x + .12, s * .74, WZ + .05), (x + .12, s * .74, ZF - .04), .024, 'black', 8 if hi else 5)
            tube(h, (x, s * .62, WZ), (x, s * .82, WZ), .06, 'dark', 10 if hi else 6)
            h.merge(box((.5, .1, .1), .01 if hi else 0), M((x - .2, s * .66, WZ + .04)), 'dark')
            h.merge(cyly(.14, .1, 16 if hi else 10), M((x, s * .86, WZ)), 'dark')
    # the roof: a hatch box ahead of the turret, a vent, the rear deck's engine grille and a stowage box, antennas
    h.merge(box((.46, .5, .12), .02 if hi else .012, S), M((.72, .1, ZT + .06)), 'paint')
    h.merge(box((.36, .4, .025), .006 if hi else 0), M((.72, .1, ZT + .13)), 'paint')
    tube(h, (.6, .1, ZT + .16), (.84, .1, ZT + .16), .012, 'dark', 6 if hi else 4)
    RF = Pl((0, 0, ZT), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    louvres(h, RF, -2.3, -1.6, -.95, -.35, 7, 'paint', 'black', .016, .5, hi)
    h.merge(box((.5, .32, .24), .02 if hi else .012, S), M((-1.95, .7, ZT + .12)), 'paint')
    if hi:
        h.merge(box((.06, .33, .04), .005), M((-1.95, .7, ZT + .2)), 'dark')
        for i in range(12): h.merge(box((.016, .016, .006), 0), M((-2.3 + i * .06, -.3, ZT + .002)), 'dark')
    for s in (1, -1):
        h.merge(cyl(.03, .05, 10 if hi else 6), M((-2.2, s * .9, ZT + .025)), 'dark')
        h.merge(cyl(.01, 1.0, 6 if hi else 4, r2=.005), M((-2.2, s * .9, ZT + .55)), 'black')
    # the rear: a door with a grille over it, lamp clusters, the two folded stabiliser arms
    RP = Pl((-2.42, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(h, RP, [(-.5, .7), (.5, .7), (.5, 1.42), (-.5, 1.42)], -.004, .02, 'paint', .007 if hi else 0, S)
    louvres(h, RP, -.42, .42, 1.22, 1.38, 4, 'paint', 'black', .014, .5, hi)
    for s in (1, -1):
        slab2(h, RP, [(s * .7, 1.28), (s * .94, 1.28), (s * .94, 1.4), (s * .7, 1.4)], -.004, .02, 'black')
        slab2(h, RP, [(s * .73, 1.3), (s * .83, 1.3), (s * .83, 1.38), (s * .73, 1.38)], .016, .026, 'taillamp')
        slab2(h, RP, [(s * .85, 1.3), (s * .92, 1.3), (s * .92, 1.38), (s * .85, 1.38)], .016, .026, 'beacon')
        # stabiliser arm: a knuckle on the rear plate, the arm folded up against it, its ram, the foot
        k0 = Vector((-2.46, s * .34, 1.2)); k1 = Vector((-2.5, s * .62, .78)); k2 = Vector((-2.5, s * .44, .58))
        h.merge(cylx(.06, .1, 12 if hi else 8), M(k0), 'dark')
        tube(h, k0, k1, .05, 'dark', 10 if hi else 6); tube(h, k1, k2, .04, 'steel', 10 if hi else 6)
        tube(h, k0 + Vector((0, -s * .1, -.05)), (k1 + k2) / 2, .028, 'black', 8 if hi else 5)
        h.merge(lathe([(0, 0), (.09, 0), (.09, .03), (0, .04)], 14 if hi else 8), M(k2 + Vector((-.02, 0, -.04)), (0, -math.pi / 2, 0)), 'dark')
    h.merge(box((.12, 1.6, .16), .015 if hi else .01, S), M((-2.46, 0, .64)), 'dark')                                   # rear bumper
    if hi: edge_bolts(h, RP, -.5, .5, .7, 1.42, .16, .02, .03, .01)
    # the fixed toothed ring
    h.merge(lathe([(.62, ZT), (.74, ZT), (.74, ZT + .05), (.62, ZT + .05)], 48 if hi else 24, closed=True), M((PX, 0, 0)), 'dark')
    if hi:
        for i in range(64):
            a = i / 64 * math.tau; h.merge(box((.04, .022, .04), .003), Matrix.Translation((PX + math.cos(a) * .75, math.sin(a) * .75, ZT + .025)) @ Matrix.Rotation(a, 4, 'Z'), 'steel')
        bolt_row(h, Pl((0, 0, ZT), (1, 0, 0), (0, 1, 0), (0, 0, 1)), [(x, y) for y in (-.98, .98) for x in [1.1 - i * .25 for i in range(14)]], 0, .01)

def turret(t, hi, S):
    n = 48 if hi else 24
    t.merge(lathe([(.6, ZT + .05), (.72, ZT + .05), (.72, ZR), (.6, ZR)], n, closed=True), M((PX, 0, 0)), 'steel')
    # the body: chamfered, its front face raised for the missile block, sloped cheeks to the pods
    side = [(-1.18, ZR), (.42, ZR), (.56, ZR + .2), (.5, 2.36), (.36, 2.42), (-1.18, 2.42)]
    t.merge(prism(side, 'y', -.5, .5, .035 if hi else .022, S), M(), 'paint')
    TP = Pl((0, 0, 2.42), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    slab2(t, TP, [(-.9, -.36), (.2, -.36), (.2, .36), (-.9, .36)], -.004, .016, 'paint', .006 if hi else 0, S)
    slab2(t, TP, [(-.4, -.18), (.1, -.18), (.1, .18), (-.4, .18)], .014, .05, 'paint', .01 if hi else 0, S)            # sight box
    for s in (1, -1):
        SP = Pl((0, s * .5, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(t, SP, [(-1.1, ZR + .06), (.34, ZR + .06), (.34, 2.36), (-1.1, 2.36)], -.004, .016, 'paint', .006 if hi else 0, S)
        if hi: edge_bolts(t, SP, -1.1, .34, ZR + .06, 2.36, .16, .016, .025, .009)
        t.merge(box((.3, .1, .3), .02 if hi else .012, S), M((TX, s * .54, TZ)), 'dark')                                 # trunnion housing
    # the missile block in the face: a raised square, four tubes with the missiles' noses
    FC = Pl((.53, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    slab2(t, FC, rrect(.44, .44, .04, 2, 0, 2.1), -.02, .06, 'paint', .012 if hi else 0, S)
    for y, z in ((-.1, 2.0), (.1, 2.0), (-.1, 2.2), (.1, 2.2)):
        t.merge(lathe_ax([(.065, -.01), (.085, -.01), (.09, .03), (.065, .03)], 24 if hi else 12, 'x'), M((.58, y, z)), 'dark')
        t.merge(cylx(.066, .01, 20 if hi else 10), M((.585, y, z)), 'black')
        t.merge(lathe_ax([(0, 0), (.06, 0), (.06, .02), (.035, .07), (0, .1)], 24 if hi else 10, 'x'), M((.585, y, z)), 'red')
    # the back: an equipment bustle, the radar mast's base
    t.merge(box((.36, .9, .5), .025 if hi else .016, S), M((-1.3, 0, ZR + .32)), 'paint')
    BK = Pl((-1.48, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    for y0, y1 in ((-.4, -.04), (.04, .4)): slab2(t, BK, [(y0, ZR + .12), (y1, ZR + .12), (y1, ZR + .52), (y0, ZR + .52)], -.004, .014, 'paint', .005 if hi else 0, S)
    t.merge(lathe([(0, 2.42), (.16, 2.42), (.16, 2.47), (0, 2.47)], 24 if hi else 12), M((RX, 0, 0)), 'dark')
    for s in (1, -1): t.merge(box((1.1, .012, .05), .003), M((-.4, s * .515, ZR + .1)), 'team')

def pod(g, s, hi, S):
    """a cannon pod (gunL on +y): a chamfered box on the trunnion, two barrels stacked in it, an ammo feed, all elevating"""
    y = s * PY
    g.merge(prism([(-.62, -.18), (.28, -.18), (.36, -.1), (.36, .12), (.28, .2), (-.62, .2)], 'y', y - .17, y + .17, .025 if hi else .016, S), M((TX, 0, TZ)), 'paint')
    PF = Pl((TX + .36, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    for dz in BZ:
        g.merge(cylx(.07, .06, 16 if hi else 10), M((TX + .38, y, TZ + dz)), 'dark')                                   # mantlet collars
        C.barrel(g, (TX + .36, y, TZ + dz), BL, .032, hi)
    SP = Pl((0, y + s * .17, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
    slab2(g, SP, [(TX - .55, TZ - .12), (TX + .22, TZ - .12), (TX + .22, TZ + .14), (TX - .55, TZ + .14)], -.004, .014, 'paint', .005 if hi else 0, S)
    if hi:
        edge_bolts(g, SP, TX - .55, TX + .22, TZ - .12, TZ + .14, .12, .014, .02, .008)
        g.merge(box((.2, .012, .06), .003), M((TX - .2, y + s * .19, TZ + .06)), 'black')                                # stencil plate
    g.merge(cyly(.06, .2, 12 if hi else 8), M((TX, s * .62, TZ)), 'steel')                                              # trunnion stub
    g.merge(box((.3, .1, .14), .015 if hi else .01, S), M((TX - .4, y - s * .2, TZ - .02)), 'dark')                     # ammo feed

def radar(r, hi, S):
    nn = 16 if hi else 10
    r.merge(cyl(.07, .36, nn), M((RX, 0, 2.62)), 'dark')
    r.merge(box((.14, .2, .14), .015 if hi else .01, S), M((RX, 0, 2.84)), 'paint')
    for s in (1, -1): tube(r, (RX + .02, s * .08, 2.86), (RX + .06, s * .16, 2.98), .022, 'dark', 8 if hi else 5)
    c = Vector((RX + .08, 0, 3.12)); mk = Matrix.Translation(c) @ Matrix.Rotation(-math.radians(12), 4, 'Y')
    r.merge(prism(rrect(.92, .46, .08, 3 if hi else 2), 'x', -.04, .04, .012 if hi else 0, S), mk, 'paint')
    r.merge(prism(rrect(.84, .38, .06, 3 if hi else 2), 'x', .03, .048, 0), mk, 'dark')
    if hi:
        for i in range(12):
            for j in range(5): r.merge(box((.006, .06, .06), .002), mk @ Matrix.Translation((.05, -.37 + i * .067, -.14 + j * .07)), 'plate')
        bolts(r, [mk @ Vector((-.04, a, b)) for a, b in rrect(.84, .38, .06, 1)], (Vector((-1, 0, 0))), 'metal', .01, .01)

def model(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    h = Part('hull', lvl); t = Part('turret', lvl); gl = Part('gunL', lvl); gr = Part('gunR', lvl); rd = Part('radar', lvl)
    hull_body(h, hi, S)
    wheels = []
    for i, x in enumerate(AX):
        for k, s in enumerate((1, -1)):
            w = Part('w%d' % (i * 2 + k), lvl); C.wheel(w, (x, s * WY, WZ), hi, WR, WW); wheels.append(w)
    turret(t, hi, S); pod(gl, 1, hi, S); pod(gr, -1, hi, S); radar(rd, hi, S)
    return [h] + wheels + [t, gl, gr, rd]

TWINS = {'w%d' % i: ('w%d' % (i % 2), (AX[i // 2] - AX[0], 0, 0)) for i in range(2, 8)}
LODS = {'hullL': (['hull'] + ['w%d' % i for i in range(8)], .21), 'turretL': (['turret', 'gunL', 'gunR', 'radar'], .3)}
EXPORT = ['hull'] + ['w%d' % i for i in range(8)] + ['turret', 'gunL', 'gunR', 'radar']

def rig():
    k = 1.0
    return {'pivot': gpos((PX, 0, ZT), k), 'trun': gpos((TX, 0, TZ), k),
            'muz': [gpos((TX + .36 + BL + .05, PY, TZ), k), gpos((TX + .36 + BL + .05, -PY, TZ), k)],
            'elevIdle': .2, 'elevMin': -.05, 'elevMax': 1.2, 'radar': gpos((RX, 0, 2.6), k), 'radarTur': True,
            'exhaust': gpos((-2.2, -.7, ZT + .1), k), 'skirts': [], 'tracks': [gpos((x, s * WY, 0), k)[0::2] for x in (AX[0], AX[-1]) for s in (1, -1)],
            'wheels': [['w%d' % (i * 2 + kk), gpos((x, s * WY, WZ), k)] for i, x in enumerate(AX) for kk, s in enumerate((1, -1))],
            'recoil': .08, 'guns': ['gunL', 'gunR'], 'pods': [], 'linkRecoil': False, 'oneTex': True}
