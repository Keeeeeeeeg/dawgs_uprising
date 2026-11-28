# Dawgs Uprising: the Light Anti-Air Vehicle (unit 'qaa'), v5 (2026-11-28): modelled from Andrew's concept (the 3/4 render and
# the front / rear / side / top sheet) as real geometry, the way the Heavy AA and the Construction Rover were redone (v4 had its
# detail painted on). A 4x4 armoured pickup: a faceted bonnet and a lofted cab (raked windscreen in two framed panes, a door with
# its window and a rear quarter window, a step under the door, mirrors), a bull bar with a winch, fender flares, a roof camera
# turret and a light bar, a roll cage from the roof back over the bed; in the armoured bed the turret on its pedestal: an angular
# body with a cannon pod on each side (two barrels stacked in each, they elevate together on one trunnion), jerry cans and ammo
# boxes along the bed sides. (The concept's eagle emblem is left off: it is an existing franchise's insignia.)
# Parts for the game: hull, w0..w3 (each wheel on its spring), turret (slews), gunL / gunR (elevate); hullL / turretL.
# Blender axes, metres: X forward, Y left, Z up.
from vk2lib import *
import vk2lib as V
from sam2 import offset2, rrect, Pl, slab2, ring2, prism, place, stick, cylx, cyly, lathe_ax, ringpath, louvres, bolt_row, edge_bolts
import vehcommon as C

NAME = 'qaa'; PREFIX = 'qa_'
PAL = {'paint': (.085, .098, .052)}
AX = (1.42, -1.52); WZ, WR, WY, WW = .45, .45, .86, .34
ZB, ZS, ZR, WB, KT = .93, 1.42, 2.0, .92, .2              # cab: underside, where the sides lean in, roof, half width, lean per metre
BZ0, BZ1 = .98, 1.46                                      # the bed's floor and its side walls' top
PX = -1.22                                                # the turret's slewing axis (x)
ZP = 1.74                                                 # the pedestal's top (turret ring): the guns clear the cab roof
TX, TZ = -1.12, ZP + .58                                      # the pods' trunnion
PY = .56; BZ = (.07, -.07); BL = 1.25

def cab_sec(wb, zt, zb=ZB):
    c = .06 if zt > ZS + .1 else .045
    zs = min(ZS, zt - c - .02); wt = wb - KT * max(0.0, zt - c - ZS)
    return [(-wb, zb), (wb, zb), (wb, zs), (wt, zt - c), (wt - c, zt), (-(wt - c), zt), (-wt, zt - c), (-wb, zs)]
# nose to cab back: the bonnet (low, sloped forward), the windscreen's base, the roof
CAB = [(2.32, .8, 1.02), (2.2, .9, 1.2), (1.32, WB, 1.36), (1.2, WB, 1.42), (.74, WB, ZR), (-.3, WB, ZR)]

def side_pl(s, upper):
    if upper: return Pl((0, s * (WB + KT * ZS), 0), (1, 0, 0), (0, -s * KT, 1), (0, s, KT))
    return Pl((0, s * WB, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))

def hull_body(h, hi, S):
    B = .03 if hi else .022
    loft(h, [(x, cab_sec(wb, zt)) for x, wb, zt in CAB], 'paint', B, S)
    # the bonnet's facets: a raised centre panel and creases out to the wings, a vent
    BN = Pl((1.32, 0, 1.36), (0, 1, 0), Vector((.88, 0, -.16)).normalized(), Vector((.16, 0, .88)).normalized())
    slab2(h, BN, [(-.42, .05), (.42, .05), (.34, .82), (-.34, .82)], -.004, .022, 'paint', .007 if hi else 0, S)
    louvres(h, BN, -.2, .2, .12, .32, 4, 'paint', 'black', .012, .5, hi)
    for s in (1, -1): tube(h, BN.p(s * .5, .02, .01), BN.p(s * .62, .85, .01), .012 if hi else .01, 'paint', 6 if hi else 4)
    # the windscreen: two framed panes on the raked face, a centre post, a visor over it
    wd = Vector((-.46, 0, .58)); wl = wd.length; WS = Pl((1.2, 0, 1.42), (0, 1, 0), wd.normalized(), (.58, 0, .46))
    for s in (1, -1):
        pane = [(s * .05, .07), (s * .7, .07), (s * .62, wl - .08), (s * .05, wl - .08)]
        slab2(h, WS, pane, -.004, .006, 'glass'); ring2(h, WS, pane, .045, -.004, .032, 'paint')
    stick(h, box((.08, wl - .1, .03), .006 if hi else 0), WS.p(0, wl / 2), WS.n, 'paint', .015, up=wd)
    h.merge(box((.2, 1.66, .03), .008 if hi else 0, S), M((.78, 0, ZR + .015), (0, -.15, 0)), 'paint')
    # the front: a grille between faceted lamp housings, the bumper and bull bar with a winch, tow shackles
    FR = Pl((2.32, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    louvres(h, FR, -.36, .36, .86, 1.0, 3, 'paint', 'black', .014, -.5, hi)
    for s in (1, -1):
        lamp = [(s * .44, .92), (s * .74, .96), (s * .72, 1.02), (s * .44, 1.0)]
        slab2(h, FR, lamp, -.004, .02, 'black'); slab2(h, FR, offset2(lamp, -.012), .016, .026, 'lamp')
    h.merge(prism([(2.24, .6), (2.44, .6), (2.48, .66), (2.48, .82), (2.24, .86)], 'y', -.9, .9, .012 if hi else .008, S), M(), 'paint')
    n = 10 if hi else 6
    for s in (1, -1):
        tube(h, (2.54, s * .82, .66), (2.54, s * .82, 1.1), .03, 'dark', n); tube(h, (2.54, s * .82, 1.1), (2.4, s * .78, 1.16), .028, 'dark', n)
        tube(h, (2.56, s * .35, .66), (2.56, s * .35, 1.04), .028, 'dark', n)
        tube(h, (2.54, s * .82, .7), (2.44, s * .82, .7), .026, 'dark', n)
        h.merge(box((.08, .1, .08), .01 if hi else 0), M((2.5, s * .52, .58)), 'dark')
        ringpath(h, (2.56, s * .52, .5), .055, .016 if hi else .018, 14 if hi else 8, 'steel', 'yz', math.radians(-250), math.radians(70), 8 if hi else 5)
    for z in (.7, 1.04): tube(h, (2.56, .82, z), (2.56, -.82, z), .026, 'dark', n)
    h.merge(cyly(.08, .44, 16 if hi else 10), M((2.5, 0, .9)), 'dark')                                                  # winch drum
    for s in (1, -1): h.merge(box((.12, .04, .2), .01 if hi else 0), M((2.5, s * .24, .9)), 'dark')
    if hi:
        for k in range(8): h.merge(cyly(.084, .02, 16), M((2.5, -.17 + k * .048, .9)), 'steel')
        ringpath(h, (2.62, 0, .82), .035, .01, 10, 'steel', 'xz', math.radians(-90), math.radians(200), 6)              # its hook
    # the sides: doors, windows, step, mirrors, fender flares over the wheels, the army stripe
    for s in (1, -1):
        LO = side_pl(s, False); UP = side_pl(s, True)
        slab2(h, LO, [(1.1, .92), (.0, .92), (.0, 1.38), (1.1, 1.38)], -.004, .02, 'paint', .007 if hi else 0, S)
        slab2(h, UP, [(1.12, 1.46), (.0, 1.46), (.0, 1.9), (.7, 1.9)], -.004, .014, 'paint', .006 if hi else 0, S)
        win = [(1.0, 1.52), (.5, 1.52), (.5, 1.84), (.7, 1.84)]
        slab2(h, UP, win, .01, .018, 'glass'); ring2(h, UP, win, .035, .01, .036, 'paint')
        qw = [(.38, 1.56), (.06, 1.56), (.06, 1.84), (.38, 1.84)]
        slab2(h, UP, qw, .008, .016, 'glass'); ring2(h, UP, qw, .03, .008, .03, 'paint')
        h.merge(box((.14, .03, .04), .006 if hi else 0), M((.2, s * (WB + .03), 1.3)), 'dark')
        if hi:
            for z in (1.0, 1.3): h.merge(cyl(.018, .1, 8), M((1.1, s * (WB + .025), z)), 'dark')
            edge_bolts(h, LO, 1.1, .0, .92, 1.38, .15, .02, .025, .009)
        tube(h, (.0, s * (WB + .02), 1.55), (.0, s * (WB + .02), 1.85), .014, 'dark', 6 if hi else 4)                    # grab handle
        h.merge(box((.36, .16, .025), .006 if hi else 0), M((.55, s * (WB + .05), .72)), 'dark')                          # step
        for x in (.4, .7): h.merge(box((.025, .03, .16), .004 if hi else 0), M((x, s * (WB + .02), .8)), 'dark')
        a0 = Vector((1.15, s * .92, 1.62)); a1 = Vector((1.18, s * 1.16, 1.68))
        tube(h, a0, a1, .014, 'black', 8 if hi else 5)
        h.merge(box((.06, .12, .2), .014 if hi else .008, S), M((1.18, s * 1.22, 1.64)), 'paint')
        h.merge(box((.01, .09, .16), .003 if hi else 0), M((1.148, s * 1.22, 1.64)), 'glass')
        h.merge(box((2.4, .012, .05), .003), M((-.6, s * (WB + .006), 1.25)), 'team')                                     # army stripe
        for x in AX:   # fender flares: a continuous arch over each wheel
            R0, R1 = WR + .07, WR + .16
            arc = [(x + R1 * math.cos(math.radians(d)), WZ + R1 * math.sin(math.radians(d))) for d in range(0, 181, 15)]
            arc += [(x + R0 * math.cos(math.radians(d)), WZ + R0 * math.sin(math.radians(d))) for d in range(180, -1, -15)]
            h.merge(prism(arc, 'y', s * (WB - .02), s * (WB + .07), .01 if hi else 0, S), M(), 'paint')
            C.spring(h, (x - .1, s * .62, WZ + .1), (x - .1, s * .62, ZB - .02), .07, .014, 5, hi)
            h.merge(cyly(.12, .1, 16 if hi else 10), M((x, s * .7, WZ)), 'dark')
            tube(h, (x, s * .3, WZ), (x, s * .66, WZ), .05, 'dark', 10 if hi else 6)
    # the chassis under it all and the bed
    for s in (1, -1): h.merge(box((4.4, .1, .18), .01 if hi else 0, S), M((.0, s * .42, .7)), 'dark')
    h.merge(box((.1, .7, .14), 0), M((AX[0], 0, .7)), 'dark'); h.merge(box((.1, .7, .14), 0), M((AX[1], 0, .7)), 'dark')
    h.merge(lathe([(0, -.14), (.1, -.14), (.15, -.06), (.15, .06), (.1, .14), (0, .14)], 16 if hi else 8), M((AX[1] - .04, 0, WZ), (0, math.pi / 2, 0)), 'dark')
    h.merge(box((2.1, 1.84, .12), .015 if hi else .01, S), M((-1.33, 0, BZ0 - .06)), 'paint')                            # bed floor
    for s in (1, -1):
        bw = [(-2.38, BZ0), (-.3, BZ0), (-.3, BZ1), (-2.3, BZ1), (-2.38, BZ1 - .08)]
        h.merge(prism(bw, 'y', s * .84, s * .92, .012 if hi else .008, S), M(), 'paint')
        BS = Pl((0, s * .92, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        for a0, a1 in ((-.4, -1.3), (-1.36, -2.26)):
            slab2(h, BS, [(a0, BZ0 + .05), (a1, BZ0 + .05), (a1, BZ1 - .05), (a0, BZ1 - .05)], -.004, .014, 'paint', .005 if hi else 0, S)
        # jerry cans on a rack, ammo boxes behind them
        for k, x in enumerate((-.7, -.98)):
            cpos = (x, s * 1.03, BZ0 + .22)
            h.merge(box((.24, .14, .4), .02 if hi else .012, S), M(cpos), 'paint')
            h.merge(box((.08, .03, .05), .006 if hi else 0), M((x + .05, s * 1.03, BZ0 + .45)), 'dark')
            if hi:
                for dz in (-.08, .08): h.merge(box((.2, .012, .01), .002), M((x, s * 1.103, BZ0 + .22 + dz)), 'paint')
        h.merge(box((.62, .04, .05), .006 if hi else 0), M((-.84, s * 1.1, BZ0 + .3)), 'dark')                              # rack strap
        for k, x in enumerate((-1.45, -1.78)):
            h.merge(box((.3, .2, .22), .015 if hi else .01, S), M((x, s * 1.02, BZ0 + .2)), 'olive')
            h.merge(box((.08, .03, .04), .005 if hi else 0), M((x, s * 1.125, BZ0 + .28)), 'dark')
        h.merge(box((.3, .2, .2), .015 if hi else .01, S), M((-1.78, s * 1.02, BZ0 + .42)), 'olive')
    # the tailgate, lamps, a hitch
    TG = Pl((-2.38, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    h.merge(box((.06, 1.84, .46), .012 if hi else .008, S), M((-2.36, 0, BZ0 + .2)), 'paint')
    slab2(h, TG, [(-.7, BZ0 + .04), (.7, BZ0 + .04), (.7, BZ0 + .38), (-.7, BZ0 + .38)], .03, .04, 'paint', .004 if hi else 0, S)
    for s in (1, -1):
        slab2(h, TG, [(s * .74, BZ0 + .26), (s * .88, BZ0 + .26), (s * .88, BZ0 + .4), (s * .74, BZ0 + .4)], .03, .05, 'taillamp')
        tube(h, (-2.42, s * .5, BZ0 + .44), (-2.42, s * .5, BZ0 + .3), .012, 'dark', 6 if hi else 4)
    h.merge(box((.12, 1.7, .14), .012 if hi else .008, S), M((-2.42, 0, .66)), 'dark')
    h.merge(box((.14, .2, .1), .01 if hi else 0), M((-2.5, 0, .58)), 'dark')
    # the roof: camera turret on a mount, a light bar, a hatch
    h.merge(box((.36, .3, .06), .015 if hi else .01, S), M((.6, .3, ZR + .03)), 'paint')
    h.merge(cyl(.07, .14, 14 if hi else 8), M((.6, .3, ZR + .13)), 'dark')
    h.merge(sphere(.11, 16 if hi else 10, 10 if hi else 6), M((.6, .3, ZR + .27)), 'paint')
    h.merge(cylx(.05, .06, 14 if hi else 8), M((.69, .3, ZR + .28)), 'black'); h.merge(cylx(.035, .01, 14 if hi else 8), M((.725, .3, ZR + .28)), 'glass')
    h.merge(box((.08, 1.2, .06), .01 if hi else 0), M((.66, -.15, ZR + .05)), 'dark')
    h.merge(box((.012, 1.1, .035), .002 if hi else 0), M((.705, -.15, ZR + .05)), 'lamp')
    h.merge(box((.42, .42, .04), .01 if hi else 0, S), M((.15, -.3, ZR + .02)), 'paint')
    h.merge(box((.6, .5, .02), .003), M((.15, .35, ZR + .01)), 'plate')
    # the roll cage: hoops over the cab's back and a pair of rails back to the bed's corners
    for s in (1, -1):
        cage = [(-.32, s * .82, BZ1), (-.36, s * .82, ZR + .12), (.4, s * .82, ZR + .12)]
        for a, b in zip(cage, cage[1:]): tube(h, a, b, .03, 'dark', n)
        tube(h, (-.36, s * .82, ZR + .12), (-1.0, s * .84, BZ1 + .02), .028, 'dark', n)
        tube(h, (.4, s * .82, ZR + .12), (.4, s * .82, ZR), .02, 'dark', 6 if hi else 4)
    tube(h, (-.36, .82, ZR + .12), (-.36, -.82, ZR + .12), .03, 'dark', n)
    if hi:
        bolt_row(h, FR, [(y, .88) for y in [-.7 + i * .1 for i in range(15)]], 0, .009)
        for s in (1, -1): bolt_row(h, Pl((0, s * .92, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(x, BZ1 - .03) for x in [-.4 - i * .2 for i in range(10)]], 0, .009)
    # the pedestal in the bed (fixed): an octagonal column, the fixed ring
    h.merge(cyl(.42, ZP - BZ0 - .05, 8, bev=.02 if hi else .01, segs=S), M((PX, 0, (BZ0 + ZP - .05) / 2), (0, 0, math.pi / 8)), 'paint')
    h.merge(lathe([(.4, ZP - .05), (.5, ZP - .05), (.5, ZP), (.4, ZP)], 40 if hi else 20, closed=True), M((PX, 0, 0)), 'dark')
    if hi:
        for i in range(8):
            a = (i + .5) / 8 * math.tau; louvres(h, Pl((PX + math.cos(a) * .39, math.sin(a) * .39, 0), (-math.sin(a), math.cos(a), 0), (0, 0, 1), (math.cos(a), math.sin(a), 0)), -.1, .1, 1.1, 1.3, 3, 'paint', 'black', .01, .5, True) if i % 2 == 0 else None

def turret(t, hi, S):
    t.merge(lathe([(.38, ZP), (.48, ZP), (.48, ZP + .05), (.38, ZP + .05)], 40 if hi else 20, closed=True), M((PX, 0, 0)), 'steel')
    # the body: a wedge, pointed forward, its top sloping down to the nose
    side = [(-1.72, ZP + .05), (-.72, ZP + .05), (-.46, ZP + .34), (-.62, ZP + .56), (-1.72, ZP + .62)]
    t.merge(prism(side, 'y', -.4, .4, .03 if hi else .02, S), M(), 'paint')
    for s in (1, -1):
        SP = Pl((0, s * .4, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(t, SP, [(-1.66, ZP + .1), (-.78, ZP + .1), (-.78, ZP + .54), (-1.66, ZP + .56)], -.004, .014, 'paint', .005 if hi else 0, S)
        if hi: edge_bolts(t, SP, -1.66, -.78, ZP + .1, ZP + .52, .14, .014, .022, .008)
        t.merge(box((.26, .1, .26), .018 if hi else .012, S), M((TX, s * .44, TZ)), 'dark')                              # trunnion housing
        t.merge(box((.6, .012, .045), .003), M((-1.25, s * .415, ZP + .16)), 'team')
    TP = Pl((0, 0, ZP + .62), (1, 0, 0), (0, 1, 0), (0, 0, 1))
    slab2(t, TP, [(-1.6, -.28), (-.9, -.28), (-.9, .28), (-1.6, .28)], -.004, .014, 'paint', .005 if hi else 0, S)
    t.merge(box((.2, .22, .14), .015 if hi else .01, S), M((-.9, 0, ZP + .58)), 'paint')                                       # sight
    t.merge(box((.01, .16, .07), .002 if hi else 0), M((-.795, 0, ZP + .59)), 'glass')
    t.merge(box((.3, .6, .32), .02 if hi else .012, S), M((-1.86, 0, ZP + .26)), 'paint')                                  # rear bustle
    for s in (1, -1): t.merge(box((.04, .2, .04), .005 if hi else 0), M((-2.02, s * .18, ZP + .36)), 'dark')

def pod(g, s, hi, S):
    y = s * PY
    g.merge(prism([(-.5, -.15), (.2, -.15), (.28, -.07), (.28, .1), (.2, .17), (-.5, .17)], 'y', y - .14, y + .14, .02 if hi else .014, S), M((TX, 0, TZ)), 'paint')
    for dz in BZ:
        g.merge(cylx(.06, .05, 16 if hi else 10), M((TX + .3, y, TZ + dz)), 'dark')
        C.barrel(g, (TX + .28, y, TZ + dz), BL, .026, hi)
    SP = Pl((0, y + s * .14, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
    slab2(g, SP, [(TX - .44, TZ - .1), (TX + .16, TZ - .1), (TX + .16, TZ + .12), (TX - .44, TZ + .12)], -.004, .012, 'paint', .004 if hi else 0, S)
    if hi: edge_bolts(g, SP, TX - .44, TX + .16, TZ - .1, TZ + .12, .1, .012, .018, .007)
    g.merge(cyly(.05, .16, 12 if hi else 8), M((TX, s * .48, TZ)), 'steel')
    g.merge(box((.24, .08, .12), .012 if hi else .008, S), M((TX - .32, y - s * .16, TZ - .02)), 'dark')

def model(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    h = Part('hull', lvl); t = Part('turret', lvl); gl = Part('gunL', lvl); gr = Part('gunR', lvl)
    hull_body(h, hi, S)
    wheels = []
    for i, x in enumerate(AX):
        for k, s in enumerate((1, -1)):
            w = Part('w%d' % (i * 2 + k), lvl); C.wheel(w, (x, s * WY, WZ), hi, WR, WW); wheels.append(w)
    turret(t, hi, S); pod(gl, 1, hi, S); pod(gr, -1, hi, S)
    return [h] + wheels + [t, gl, gr]

TWINS = {'w2': ('w0', (AX[1] - AX[0], 0, 0)), 'w3': ('w1', (AX[1] - AX[0], 0, 0))}
LODS = {'hullL': (['hull'] + ['w%d' % i for i in range(4)], .22), 'turretL': (['turret', 'gunL', 'gunR'], .3)}
EXPORT = ['hull'] + ['w%d' % i for i in range(4)] + ['turret', 'gunL', 'gunR']

def rig():
    k = 1.0
    return {'pivot': gpos((PX, 0, ZP), k), 'trun': gpos((TX, 0, TZ), k),
            'muz': [gpos((TX + .28 + BL + .04, PY, TZ), k), gpos((TX + .28 + BL + .04, -PY, TZ), k)],
            'elevIdle': .45, 'elevMin': 0, 'elevMax': 1.3,
            'exhaust': gpos((-2.4, -.6, .6), k), 'skirts': [], 'tracks': [gpos((x, s * WY, 0), k)[0::2] for x in AX for s in (1, -1)],
            'wheels': [['w%d' % (i * 2 + kk), gpos((x, s * WY, WZ), k)] for i, x in enumerate(AX) for kk, s in enumerate((1, -1))],
            'recoil': .06, 'guns': ['gunL', 'gunR'], 'pods': [], 'oneTex': True}
