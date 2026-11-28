# Dawgs Uprising: the Construction Rover (unit 'rover'), v5 (2026-11-28): modelled from Andrew's ECV-07 concept (the 3/4 render
# and the front / rear / side / top sheet) as real geometry, the way the Heavy AA was redone (v3 was boxes with its detail drawn
# on the texture). An 8x8 armoured crane truck: a lofted armoured cab (short sloped bonnet, raked split windscreen in a heavy
# frame, door with its window, louvred grille, recessed lamps, bull bar, hazard bumper with tow hooks, a hand rail over the roof
# edge and down the pillar, amber beacon, mirrors), winch drums behind the cab, the equipment cabinet, side lockers and fuel tank,
# a tread-plate deck, four outriggers (beam + jack + pad); the slewing crane house (operator's cab with big windows, power pack,
# counterweight with hazard chevrons, boom foot cheeks, hoist drum, luffing ram) and the sand telescopic boom (three box
# sections with wear-pad collars, a lattice window in the base section, hoses along it, the sheave head and the hook block).
# Parts for the game: hull, w0..w7, turret (the crane house: slews about PIV), boom (luffs about LUFF), leg0..3 + foot0..3
# (outriggers: the beams slide in and the jacks lift as it drives). Blender axes, metres: X forward, Y left, Z up.
from vk2lib import *
from vk2lib import _bev
import vk2lib as V
from sam2 import offset2, rrect, Pl, slab2, ring2, prism, place, stick, cylx, cyly, lathe_ax, ringpath, louvres, bolt_row, edge_bolts
import sam2

# ---------------------------------------------------------------- layout
AX = (2.0, 1.22, -1.06, -1.84); WZ, WR, WY, WW = .38, .38, .8, .3          # axles, wheel centre height, radius, track, width
ZB, ZS, ZR, WB, KT = .82, 1.5, 2.12, .95, .12                              # cab floor, where its sides lean in, roof, half width, lean
DZ = .98                                                                   # deck top
PX = -1.3                                                                  # the crane house's slewing axis (x)
YB = -.18                                                                  # the boom's centre line (y): right of centre, the operator's cab on its left
LUFF = Vector((-2.1, YB, 2.45)); TH = math.radians(2.3)                    # the boom foot's pin; the boom rests forward this far below level
BM = Matrix.Translation(LUFF) @ Matrix.Rotation(TH, 4, 'Y')                # boom frame (u along the boom from the pin, v up off it) -> model
LEGS = []                                                                  # (i, side, slide in, lift) per outrigger, for the rig
OUTR = [(.62, 1), (.62, -1), (-2.42, 1), (-2.42, -1)]

def bp(u, y=0.0, v=0.0): return BM @ Vector((u, y, v))                     # a point in the boom frame

# ---------------------------------------------------------------- paints: the rover's own weathered copies of the kit's (rov_<name>)
ROVPAL = {'paint': (.075, .088, .045), 'tan': (.36, .29, .15)}             # the concept's olive drab and the boom's sand
WEATHER = {'paint': dict(rust=.6, chips=1.0), 'tan': dict(rust=.45, chips=1.0), 'dark': dict(rust=.45, chips=.6), 'plate': dict(rust=.4, chips=.8),
           'team': dict(rust=.4, chips=.8), 'steel': dict(rust=.55, chips=0), 'hazard': dict(rust=.3, chips=1.0), 'black': dict(rust=.2, chips=.3),
           'red': dict(rust=.3, chips=.9), 'metal': dict(rust=.35, chips=0)}
def prep_mats():
    for n in V.MATS:
        old = bpy.data.materials.get('rov_' + n)
        if old: bpy.data.materials.remove(old)
        m = V.mat_get(n).copy(); m.name = 'rov_' + n
        for r in [x for x in m.node_tree.nodes if x.type == 'RGB'][:1]: r.outputs[0].default_value = (*ROVPAL.get(n, V.PAL[n][0]), 1)
        V.xmat('rov_' + n, sam2.weather(m, **WEATHER.get(n, {'plain': True})))
def remap(objs):
    tab = {V.MI[n]: V.MI['rov_' + n] for n in V.MATS}
    for o in objs:
        for p in o.data.polygons: p.material_index = tab.get(p.material_index, p.material_index)

# ---------------------------------------------------------------- the cab
def cab_sec(wb, zt):
    c = .07 if zt > ZS + .1 else .05
    zs = min(ZS, zt - c - .02); wt = wb - KT * max(0.0, zt - c - ZS)
    return [(-wb, ZB), (wb, ZB), (wb, zs), (wt, zt - c), (wt - c, zt), (-(wt - c), zt), (-wt, zt - c), (-wb, zs)]
CAB = [(2.62, .88, 1.34), (2.53, WB, 1.50), (2.40, WB, 1.56), (2.04, WB, ZR), (1.02, WB, ZR)]
def side_pl(s, upper):
    if upper: return Pl((0, s * (WB + KT * ZS), 0), (1, 0, 0), (0, -s * KT, 1), (0, s, KT))
    return Pl((0, s * WB, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))

def cab(hull, hi, S):
    B = .03 if hi else .022
    loft(hull, [(x, cab_sec(wb, zt)) for x, wb, zt in CAB], 'paint', B, S)
    FR = Pl((2.62, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    wsd = Vector((-.36, 0, .56)); wl = wsd.length; WS = Pl((2.40, 0, 1.56), (0, 1, 0), wsd.normalized(), (.56, 0, .36))
    # ---- the nose: a louvred grille between the lamp pods, a heavy brow over it
    louvres(hull, FR, -.42, .42, .98, 1.26, 6, 'paint', 'black', .02, -.5, hi)
    for s in (1, -1):
        pod = [(s * .5, .98), (s * .84, .98), (s * .84, 1.24), (s * .5, 1.24)]
        slab2(hull, FR, pod, -.004, .03, 'paint', .008 if hi else 0, S)
        lamp = [(s * .55, 1.08), (s * .79, 1.08), (s * .79, 1.2), (s * .55, 1.2)]
        slab2(hull, FR, lamp, .02, .036, 'black'); slab2(hull, FR, offset2(lamp, -.02), .032, .04, 'lamp')
        slab2(hull, FR, [(s * .58, 1.01), (s * .76, 1.01), (s * .76, 1.05), (s * .58, 1.05)], .02, .04, 'beacon')
        if hi: ring2(hull, FR, lamp, .014, .02, .042, 'dark')
    hull.merge(box((.06, 1.78, .05), .01 if hi else 0, S), M((2.64, 0, 1.32)), 'paint')                                  # brow lip
    # ---- the windscreen: two panes in a heavy frame on the raked face, a centre post, a sun visor over it
    for s in (1, -1):
        pane = [(s * .05, .07), (s * .74, .07), (s * .7, wl - .1), (s * .05, wl - .1)]
        slab2(hull, WS, pane, -.004, .006, 'glass'); ring2(hull, WS, pane, .04, -.004, .03, 'paint')
        if hi: tube(hull, WS.p(s * .3, .09, .036), WS.p(s * .5, .38, .036), .007, 'black', 6)                            # wipers
    stick(hull, box((.08, wl - .1, .03), .006 if hi else 0), WS.p(0, wl / 2), WS.n, 'paint', .015, up=wsd)                # centre post
    hull.merge(box((.26, 1.84, .03), .008 if hi else 0, S), M((2.1, 0, ZR + .02), (0, -.12, 0)), 'paint')               # visor
    # ---- the sides: door plate, its window (front edge raked with the pillar), handle, hinges, the rear quarter window, steps
    for s in (1, -1):
        LO = side_pl(s, False); UP = side_pl(s, True)
        door = [(2.1, .9), (1.24, .9), (1.24, 1.46), (2.1, 1.46)]
        slab2(hull, LO, door, -.004, .022, 'paint', .007 if hi else 0, S)
        if hi: edge_bolts(hull, LO, 2.1, 1.24, .9, 1.46, .15, .022, .028, .01)
        updoor = [(2.22, 1.56), (1.24, 1.56), (1.24, 2.04), (1.94, 2.04)]
        slab2(hull, UP, updoor, -.004, .014, 'paint', .006 if hi else 0, S)
        win = [(2.12, 1.64), (1.34, 1.64), (1.34, 1.98), (1.9, 1.98)]
        slab2(hull, UP, win, .01, .018, 'glass'); ring2(hull, UP, win, .04, .01, .042, 'paint')
        qw = [(1.16, 1.66), (1.08, 1.66), (1.08, 1.96), (1.16, 1.96)]
        slab2(hull, UP, qw, -.002, .01, 'glass'); ring2(hull, UP, qw, .03, -.002, .03, 'paint')
        hull.merge(box((.16, .03, .045), .008 if hi else 0), M((1.4, s * (WB + .03), 1.38)), 'dark')                     # handle
        if hi:
            hull.merge(box((.12, .006, .03), .003), M((1.4, s * (WB + .047), 1.38)), 'black')
            for z in (1.0, 1.36): hull.merge(cyl(.02, .12, 10), M((2.1, s * (WB + .03), z)), 'dark')                       # hinges
        hull.merge(box((1.62, .05, .05), .01 if hi else 0, S), M((1.82, s * (WB + .02), ZS)), 'paint')                    # waist crease
        hull.merge(box((.2, .03, .07), .006 if hi else 0), M((1.6, s * (WB + .025), 1.1)), 'team')                       # army flash
        for z in (.62, .4):                                                                                              # steps
            hull.merge(box((.26, .18, .03), .006 if hi else 0), M((1.6, s * (WB - .02), z + .2)), 'dark')
        for x in (1.48, 1.72): hull.merge(box((.03, .04, .34), .005 if hi else 0), M((x, s * (WB - .02), .72)), 'dark')
        # the hand rail: along the roof edge, then down the windscreen pillar to the bonnet
        rail = [(1.12, s * .82, ZR + .06), (1.98, s * .82, ZR + .06), (2.07, s * .86, ZR + .02), (2.36, s * .9, 1.62), (2.5, s * .9, 1.52)]
        for a, b in zip(rail, rail[1:]): tube(hull, a, b, .02, 'dark', 8 if hi else 5)
        for p in rail[::2]: tube(hull, p, (p[0], p[1], p[2] - .06), .014, 'dark', 6 if hi else 4)
        # mirrors on two arms off the pillar
        a0 = Vector((2.3, s * .94, 1.8)); a1 = Vector((2.34, s * 1.24, 1.86)); b0 = Vector((2.34, s * .96, 1.6)); b1 = Vector((2.34, s * 1.24, 1.66))
        tube(hull, a0, a1, .014, 'black', 8 if hi else 5); tube(hull, b0, b1, .012, 'black', 8 if hi else 5); tube(hull, a1, b1, .014, 'black', 8 if hi else 5)
        hull.merge(box((.07, .14, .3), .016 if hi else .008, S), M((2.34, s * 1.31, 1.8)), 'paint')
        hull.merge(box((.01, .1, .25), .003 if hi else 0), M((2.302, s * 1.31, 1.8)), 'glass')
        # fenders over the front wheel pair: a deep flared guard under the cab's lower edge
        fx0, fx1 = AX[1] - .5, AX[0] + .48
        hull.merge(prism([(fx0, ZB - .02), (fx0 + .12, ZB + .06), (fx1 - .12, ZB + .06), (fx1, ZB - .02), (fx1, ZB - .08), (fx0, ZB - .08)], 'y', s * .7, s * 1.0, .01 if hi else 0, S), M(), 'paint')
    # ---- the roof: amber beacon, a vent, two whip antennas, work lights at the back
    hull.merge(lathe([(0, ZR), (.09, ZR), (.09, ZR + .03), (0, ZR + .03)], 20 if hi else 10), M((1.86, 0, 0)), 'dark')
    hull.merge(lathe([(0, ZR + .03), (.075, ZR + .03), (.075, ZR + .1), (.05, ZR + .13), (0, ZR + .135)], 20 if hi else 10), M((1.86, 0, 0)), 'beacon')
    hull.merge(box((.44, .5, .08), .02 if hi else .012, S), M((1.42, -.3, ZR + .04)), 'paint')
    louvres(hull, Pl((1.42, -.3, ZR + .08), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -.16, .16, -.18, .18, 4, 'paint', 'black', .012, .5, hi)
    for s in (1, -1):
        hull.merge(cyl(.03, .05, 10 if hi else 6), M((1.12, s * .7, ZR + .025)), 'dark')
        hull.merge(cyl(.01, 1.0, 6 if hi else 4, r2=.005), M((1.12, s * .7, ZR + .55)), 'black')
        hull.merge(box((.08, .14, .09), .01 if hi else 0), M((1.06, s * .55, ZR - .05)), 'dark'); hull.merge(box((.01, .11, .06), .002 if hi else 0), M((1.015, s * .55, ZR - .05)), 'lamp')
    # ---- the cab's back wall: a framed window
    BK = Pl((1.02, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(hull, BK, [(-.3, 1.68), (.3, 1.68), (.3, 1.94), (-.3, 1.94)], -.002, .008, 'glass')
    ring2(hull, BK, [(-.3, 1.68), (.3, 1.68), (.3, 1.94), (-.3, 1.94)], .035, -.002, .03, 'paint')
    if hi:
        bolt_row(hull, FR, [(y, .92) for y in [-.8 + i * .1 for i in range(17)]], 0, .011)
        for s in (1, -1): bolt_row(hull, FR, [(s * .88, z) for z in (1.0, 1.12, 1.24)], 0, .011)

# ---------------------------------------------------------------- bull bar, bumper, chassis, axles
def front_end(hull, hi, S):
    bp_ = [(2.6, .62), (2.78, .62), (2.82, .67), (2.82, .86), (2.78, .9), (2.6, .9)]
    hull.merge(prism(bp_, 'y', -1.0, 1.0, .012 if hi else .008, S), M(), 'hazard')
    for s in (1, -1):
        hull.merge(prism([(2.6, .62), (2.76, .62), (2.8, .7), (2.76, .9), (2.6, .9)], 'y', s * 1.0, s * 1.06, .01 if hi else 0, S), M(), 'dark')   # end caps
        hull.merge(box((.07, .1, .07), .01 if hi else 0), M((2.84, s * .5, .66)), 'dark')                                    # tow lugs
        ringpath(hull, (2.88, s * .5, .58), .06, .017 if hi else .02, 14 if hi else 8, 'steel', 'yz', math.radians(-250), math.radians(70), 8 if hi else 5)
        tube(hull, (2.88, s * .5 - .07, .63), (2.88, s * .5 + .07, .63), .012, 'steel', 6 if hi else 4)
    # the bull bar: two uprights each side, a top rail and a cross bar, a lamp guard loop round each lamp pod
    n = 10 if hi else 6
    for s in (1, -1):
        tube(hull, (2.8, s * .86, .88), (2.78, s * .86, 1.32), .03, 'dark', n); tube(hull, (2.8, s * .3, .88), (2.8, s * .3, 1.36), .028, 'dark', n)
        tube(hull, (2.78, s * .86, 1.32), (2.74, s * .7, 1.38), .03, 'dark', n); tube(hull, (2.74, s * .7, 1.38), (2.76, s * .3, 1.38), .03, 'dark', n)
        tube(hull, (2.8, s * .3, 1.02), (2.8, s * .86, 1.02), .022, 'dark', n)
        for z in (.9, 1.3): tube(hull, (2.8, s * .86, z), (2.64, s * .86, z), .018, 'dark', 6 if hi else 4)            # stays back to the cab
    tube(hull, (2.76, .3, 1.38), (2.76, -.3, 1.38), .03, 'dark', n); tube(hull, (2.8, .3, 1.14), (2.8, -.3, 1.14), .024, 'dark', n)
    for y in (-.12, .12): tube(hull, (2.8, y, .9), (2.8, y, 1.14), .02, 'dark', 6 if hi else 4)
    if hi: edge_bolts(hull, Pl((2.82, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0)), -.96, .96, .67, .86, .18, 0, .025, .011)

def chassis(hull, hi, S):
    for s in (1, -1):
        hull.merge(box((5.3, .1, .22), .01 if hi else 0, S), M((0.0, s * .4, .66)), 'dark')                                # frame rails
        if hi: bolt_row(hull, Pl((0, s * .45, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(x, z) for x in [2.5 - i * .25 for i in range(21)] for z in (.59, .73)], 0, .01, 'dark')
    for x in (2.5, 1.6, .2, -.6, -2.5): hull.merge(box((.1, .7, .16), .008 if hi else 0), M((x, 0, .66)), 'dark')           # cross members
    for i, x in enumerate(AX):
        hull.merge(cyly(.07, 1.3, 12 if hi else 8), M((x, 0, WZ)), 'dark')
        hull.merge(lathe([(0, -.16), (.11, -.16), (.17, -.08), (.17, .08), (.11, .16), (0, .16)], 20 if hi else 10), M((x - .04, 0, WZ), (0, math.pi / 2, 0)), 'dark')
        for s in (1, -1):
            hull.merge(cyly(.13, .1, 16 if hi else 10), M((x, s * .62, WZ)), 'dark')                                        # hub reduction
            if hi:
                for k in range(4): hull.merge(box((.78 - k * .12, .07, .02), .004), M((x, s * .4, WZ + .1 + k * .022)), 'dark')   # leaf pack
                tube(hull, (x + .18, s * .52, WZ + .02), (x + .26, s * .46, WZ + .3), .03, 'black', 8)                     # shock
            else: hull.merge(box((.7, .07, .08), 0), M((x, s * .4, WZ + .14)), 'dark')
    # fenders over the rear wheel pair (the deck's edge), mud flaps behind the last wheels
    for s in (1, -1):
        fx0, fx1 = AX[3] - .48, AX[2] + .48
        hull.merge(prism([(fx0, DZ - .22), (fx0 + .12, DZ - .14), (fx1 - .12, DZ - .14), (fx1, DZ - .22), (fx1, DZ - .27), (fx0, DZ - .27)], 'y', s * .66, s * 1.0, .01 if hi else 0, S), M(), 'paint')
        hull.merge(box((.02, .34, .4), .004 if hi else 0), M((AX[3] - .5, s * .84, .46)), 'rubber')

def wheel(P, c, hi):
    """a cross-country tyre (chunky staggered lugs) on a dished olive rim with a hub cap and 8 lug nuts, outer face away from the body"""
    n = 40 if hi else 16; r, w = WR, WW; so = 1 if c[1] >= 0 else -1
    T = Matrix.Translation(Vector(c)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    d = lambda r_, h: (r_, -so * h)
    tyre = [d(r * .6, -w / 2 + .01), d(r * .82, -w / 2), d(r * .95, -w * .43), d(r * .985 if hi else r, -w * .32), d(r * .985 if hi else r, w * .32), d(r * .95, w * .43), d(r * .82, w / 2), d(r * .6, w / 2 - .01)]
    if hi: tyre = tyre[:3] + [d(r * .99, -w * .36), d(r * .985, -w * .2), d(r * .985, w * .2), d(r * .99, w * .36)] + tyre[-3:]
    P.merge(lathe(tyre, n, closed=True), T, 'rubber')
    ri = r * .6 * .995
    hub = [d(0, -w * .25), d(ri, -w * .25), d(ri, w * .38), d(ri * .93, w * .44), d(ri * .84, w * .36), d(ri * .52, w * .34), d(ri * .46, w * .42),
           d(ri * .36, w * .46), d(ri * .22, w * .48), d(0, w * .5)]
    P.merge(lathe(hub, n), T, 'paint')
    if hi:
        k = 26
        for i in range(k):
            a = i / k * math.tau
            for side in (-1, 1):
                off = .5 / k * math.tau if side < 0 else 0
                m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(a + off, 4, 'Y')
                P.merge(box((.07, w * .36, .026), .006, 2), m @ Matrix.Translation((0, side * w * .2, r - .002)) @ Matrix.Rotation(side * .32, 4, 'X') @ Matrix.Rotation(side * .35, 4, 'Z'), 'rubber')
                P.merge(box((.055, .045, .028), .006, 2), m @ Matrix.Translation((0, side * w * .44, r * .955)) @ Matrix.Rotation(side * .6, 4, 'X'), 'rubber')
        for i in range(8):
            a = (i + .5) / 8 * math.tau; bolts(P, [Vector(c) + Vector((math.cos(a) * ri * .69, so * w * .345, math.sin(a) * ri * .69))], (0, so, 0), 'metal', .018, .022)
        for i in range(6):
            a = i / 6 * math.tau; bolts(P, [Vector(c) + Vector((math.cos(a) * ri * .28, so * w * .47, math.sin(a) * ri * .28))], (0, so, 0), 'metal', .01, .011)
        for i in range(32):
            a = i / 32 * math.tau
            P.merge(box((.028, .006, .011), .002), Matrix.Translation(Vector(c) + Vector((math.cos(a) * r * .78, so * (w / 2 + .002), math.sin(a) * r * .78))) @ Matrix.Rotation(-a, 4, 'Y'), 'rubber')

# ---------------------------------------------------------------- behind the cab, the sides, the deck, the rear
def body(hull, hi, S):
    # winch drums on a frame between the cab and the deck, ropes running back
    for y in (.62, 0, -.62): hull.merge(box((.4, .06, .44), .01 if hi else 0, S), M((.76, y, DZ + .22)), 'paint')
    for y in (.31, -.31):
        hull.merge(cyly(.17, .5, 24 if hi else 12), M((.76, y, DZ + .26)), 'dark')
        hull.merge(cyly(.21, .03, 24 if hi else 12), M((.76, y - .25, DZ + .26)), 'paint'); hull.merge(cyly(.21, .03, 24 if hi else 12), M((.76, y + .25, DZ + .26)), 'paint')
        if hi:
            for k in range(9): hull.merge(cyly(.178, .024, 24), M((.76, y - .2 + k * .05, DZ + .26)), 'steel')
            tube(hull, (.76, y, DZ + .44), (.4, y * .6, DZ + .2), .008, 'steel', 6)
    hull.merge(cyly(.05, 1.3, 12 if hi else 8), M((.76, 0, DZ + .26)), 'steel')
    hull.merge(box((.46, 1.4, .06), .01 if hi else 0, S), M((.76, 0, DZ + .02)), 'dark')
    # the equipment cabinet behind the cab on the left ("load data") and a tool box on the right
    hull.merge(box((.42, .3, .62), .02 if hi else .012, S), M((.74, .84, DZ + .1)), 'paint')
    CP = Pl((0, .99, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    slab2(hull, CP, [(.56, DZ - .14), (.92, DZ - .14), (.92, DZ + .36), (.56, DZ + .36)], -.004, .016, 'paint', .006 if hi else 0, S)
    slab2(hull, CP, [(.62, DZ + .18), (.86, DZ + .18), (.86, DZ + .3), (.62, DZ + .3)], .014, .02, 'plate')            # data plate
    hull.merge(box((.08, .03, .03), .005 if hi else 0), M((.66, 1.01, DZ + .06)), 'dark')
    if hi:
        for k in range(3): hull.merge(box((.18, .006, .01), .002), M((.74, 1.012, DZ + .27 - k * .03)), 'black')
    # the deck: a box on the frame, tread plate on top, army band down its sides, tie-down rings
    hull.merge(box((3.62, 1.9, .2), .02 if hi else .012, S), M((-.81, 0, DZ - .1)), 'paint')
    if hi:
        for i in range(17):
            for j in range(9): hull.merge(box((.05, .015, .008), 0), M((.82 - i * .19 - (.095 if j % 2 else 0), -.8 + j * .2, DZ + .004), (0, 0, .7 if (i + j) % 2 else -.7)), 'dark')
    for s in (1, -1):
        hull.merge(box((1.2, .012, .06), .003), M((-.85, s * .955, DZ - .06)), 'team')
        if hi:
            bolt_row(hull, Pl((0, s * .95, 0), (1, 0, 0), (0, 0, 1), (0, s, 0)), [(x, DZ - .16) for x in [.8 - i * .2 for i in range(18)]], 0, .01)
            for x in (.3, -1.0, -2.2): ringpath(hull, (x, s * .97, DZ - .02), .03, .007, 10, 'steel', 'xz', math.radians(200), math.radians(340), 6)
    # side lockers between the axle pairs ("crane ops"): body, raised door, handle, hinge, a hazard band; the fuel tank on the right
    hull.merge(box((.98, .3, .4), .018 if hi else .012, S), M((-.14, .8, .6)), 'paint')
    LP = Pl((0, .95, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    for a0, a1 in ((-.6, -.16), (-.12, .32)):
        slab2(hull, LP, [(a0, .44), (a1, .44), (a1, .76), (a0, .76)], -.004, .016, 'paint', .006 if hi else 0, S)
        hull.merge(box((.08, .03, .03), .005 if hi else 0), M(((a0 + a1) / 2, .975, .7)), 'dark')
    hull.merge(box((.9, .01, .04), .002), M((-.14, .968, .79)), 'hazard')
    hull.merge(lathe([(0, -.46), (.14, -.46), (.2, -.4), (.2, .4), (.14, .46), (0, .46)], 24 if hi else 12), M((-.14, -.78, .6), (0, math.pi / 2, 0)), 'paint')
    for x in (-.5, .22): hull.merge(lathe([(0, -.02), (.21, -.02), (.21, .02), (0, .02)], 24 if hi else 12), M((x, -.78, .6), (0, math.pi / 2, 0)), 'dark')
    hull.merge(cyl(.045, .05, 12 if hi else 8), M((.08, -.78, .82)), 'dark')
    # the rear: hazard bumper, lamp clusters, a hitch
    hull.merge(box((.12, 1.92, .22), .015 if hi else .01, S), M((-2.68, 0, .76)), 'hazard')
    for s in (1, -1):
        hull.merge(box((.02, .26, .1), .006 if hi else 0), M((-2.75, s * .66, .76)), 'black')
        for y, mt in ((.57, 'taillamp'), (.66, 'beacon'), (.75, 'lamp')): hull.merge(box((.012, .07, .06), .003 if hi else 0), M((-2.762, s * y, .76)), mt)
    hull.merge(box((.14, .26, .12), .015 if hi else 0), M((-2.72, 0, .6)), 'dark')
    if hi: ringpath(hull, (-2.84, 0, .6), .045, .013, 10, 'steel', 'xz', math.radians(-60), math.radians(200), 6)
    RP = Pl((-2.63, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(hull, RP, [(-.8, DZ - .18), (.8, DZ - .18), (.8, DZ - .02), (-.8, DZ - .02)], -.004, .012, 'paint', .005 if hi else 0, S)
    # the fixed slewing ring
    hull.merge(lathe([(.72, DZ), (.86, DZ), (.86, DZ + .07), (.72, DZ + .07)], 48 if hi else 24, closed=True), M((PX, 0, 0)), 'dark')
    if hi:
        for i in range(72):
            a = i / 72 * math.tau; hull.merge(box((.045, .025, .06), .004), Matrix.Translation((PX + math.cos(a) * .87, math.sin(a) * .87, DZ + .035)) @ Matrix.Rotation(a, 4, 'Z'), 'steel')

# ---------------------------------------------------------------- the outriggers (a housing in the hull; beam + jack, rod + pad)
def outriggers(hull, hi, S, xparts, lvl):
    LEGS.clear()
    for i, (x, s) in enumerate(OUTR):
        lp = Part('leg%d' % i, lvl); fp = Part('foot%d' % i, lvl)
        din, dup = outrigger(hull, lp, fp, x, s, .5, 1.12, .7, .3, .86, hi, S, .9, 'paint', .22)
        if hi:   # the beam's top plate edge and the jack's cap bolts
            bolts(lp, [(x + d, s * 1.12, .87) for d in (-.07, .07)], (0, 0, 1), 'metal', .012, .01)
        LEGS.append((i, s, din, dup)); xparts += [lp, fp]

# ---------------------------------------------------------------- the crane house (turret)
def house(t, hi, S):
    n = 48 if hi else 24
    t.merge(lathe([(.7, DZ + .07), (.84, DZ + .07), (.84, DZ + .12), (.7, DZ + .12)], n, closed=True), M((PX, 0, 0)), 'steel')
    z0, z1 = DZ + .12, DZ + .5
    plat = [(-2.5, z0), (-.42, z0), (-.28, z0 + .12), (-.28, z1), (-2.5, z1)]
    t.merge(prism(plat, 'y', -.92, .92, .025 if hi else .016, S), M(), 'paint')
    for s in (1, -1):
        SP = Pl((0, s * .92, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        for a0, a1 in ((-.5, -1.3), (-1.36, -2.0)):
            slab2(t, SP, [(a0, z0 + .06), (a1, z0 + .06), (a1, z1 - .06), (a0, z1 - .06)], -.004, .018, 'paint', .006 if hi else 0, S)
            if hi: edge_bolts(t, SP, a0, a1, z0 + .06, z1 - .06, .15, .018, .025, .009)
        t.merge(box((.6, .012, .05), .003), M((-.9, s * .935, z1 - .03)), 'team')
    # the counterweight: a heavy block over the back, hazard chevrons on its back face, lifting lugs
    cw = [(-2.62, z1 - .2), (-2.1, z1 - .2), (-2.08, z1 + .55), (-2.16, z1 + .62), (-2.62, z1 + .62)]
    t.merge(prism(cw, 'y', -.94, .94, .03 if hi else .02, S), M(), 'paint')
    CB = Pl((-2.62, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0))
    slab2(t, CB, [(-.86, z1 - .12), (.86, z1 - .12), (.86, z1 + .52), (-.86, z1 + .52)], -.004, .012, 'hazard')
    if hi: edge_bolts(t, CB, -.88, .88, z1 - .14, z1 + .54, .2, .012, .03, .012)
    for y in (-.6, .6):
        t.merge(box((.1, .06, .08), .01 if hi else 0), M((-2.36, y, z1 + .66)), 'dark')
        if hi: ringpath(t, (-2.36, y, z1 + .72), .04, .01, 10, 'steel', 'xz', 0, math.pi, 6)
    # the operator's cab, left of the boom: sloped front, big windows, a door, a visor, a work lamp and a beacon
    cx0, cx1, cy0, cy1, cz0, cz1 = -1.5, -.3, .14, .9, z1, z1 + .98
    oc = [(cx0, cz0), (cx1, cz0), (cx1, cz0 + .3), (cx1 - .22, cz1), (cx0, cz1)]
    t.merge(prism(oc, 'y', cy0, cy1, .03 if hi else .02, S), M(), 'paint')
    fs = Vector((-.22, 0, cz1 - cz0 - .3)); FS = Pl((cx1, 0, cz0 + .3), (0, 1, 0), fs.normalized(), (cz1 - cz0 - .3, 0, .22))
    fw = [(cy0 + .07, .06), (cy1 - .07, .06), (cy1 - .07, fs.length - .06), (cy0 + .07, fs.length - .06)]
    slab2(t, FS, fw, -.004, .006, 'glass'); ring2(t, FS, fw, .04, -.004, .03, 'paint')
    OS = Pl((0, cy1, 0), (1, 0, 0), (0, 0, 1), (0, 1, 0))
    for wp in ([(cx1 - .3, cz0 + .42), (cx1 - .62, cz0 + .42), (cx1 - .62, cz1 - .1), (cx1 - .3, cz1 - .1)],
               [(cx1 - .7, cz0 + .42), (cx0 + .12, cz0 + .42), (cx0 + .12, cz1 - .1), (cx1 - .7, cz1 - .1)]):
        slab2(t, OS, wp, -.003, .008, 'glass'); ring2(t, OS, wp, .035, -.003, .03, 'paint')
    slab2(t, OS, [(cx1 - .66, cz0 + .06), (cx0 + .08, cz0 + .06), (cx0 + .08, cz1 - .06), (cx1 - .66, cz1 - .06)], -.004, .01, 'paint', .005 if hi else 0, S)   # the door
    t.merge(box((.1, .03, .03), .005 if hi else 0), M((cx0 + .2, cy1 + .02, cz0 + .38)), 'dark')
    IS = Pl((0, cy0, 0), (1, 0, 0), (0, 0, 1), (0, -1, 0))
    slab2(t, IS, [(cx1 - .3, cz0 + .45), (cx0 + .15, cz0 + .45), (cx0 + .15, cz1 - .12), (cx1 - .3, cz1 - .12)], -.002, .006, 'glass')
    t.merge(box((.3, cy1 - cy0 + .1, .03), .008 if hi else 0, S), M((cx1 - .3, (cy0 + cy1) / 2, cz1 + .02), (0, -.1, 0)), 'paint')   # visor / roof lip
    t.merge(box((.1, .12, .09), .01 if hi else 0), M((cx1 - .3, .74, cz1 + .08)), 'dark'); t.merge(box((.01, .09, .06), .002 if hi else 0), M((cx1 - .245, .74, cz1 + .08)), 'lamp')
    t.merge(lathe([(0, 0), (.06, 0), (.06, .02), (0, .02)], 16 if hi else 8), M((cx0 + .25, .5, cz1)), 'dark')
    t.merge(lathe([(0, .02), (.05, .02), (.05, .08), (.03, .1), (0, .105)], 16 if hi else 8), M((cx0 + .25, .5, cz1)), 'beacon')
    tube(t, (cx0 - .02, cy1 + .02, cz0 + .15), (cx0 - .02, cy1 + .02, cz1 - .1), .016, 'dark', 6 if hi else 4)            # grab handle
    for z in (cz0 - .3, cz0 - .1): t.merge(box((.22, .16, .025), .005 if hi else 0), M((cx0 + .3, cy1 + .08, z)), 'dark')  # steps up
    # the power pack on the right: a box with louvres both sides, the exhaust
    t.merge(box((1.1, .44, .5), .025 if hi else .015, S), M((-1.38, -.7, z1 + .25)), 'paint')
    for s_, yy in ((-1, -.92), (1, -.48)):
        PP = Pl((0, yy, 0), (1, 0, 0), (0, 0, 1), (0, s_, 0))
        if s_ < 0: louvres(t, PP, -1.82, -.98, z1 + .08, z1 + .42, 6, 'paint', 'black', .014, .5, hi)
    t.merge(cyl(.04, .36, 12 if hi else 8), M((-1.84, -.6, z1 + .66)), 'dark'); t.merge(cyl(.05, .05, 12 if hi else 8, r2=.04), M((-1.84, -.6, z1 + .86)), 'black')
    # the boom foot: two shaped cheeks round the pin, the pin, the hoist drum between the cheeks, hoses
    for sy in (1, -1):
        y0 = YB + sy * .27; y1 = YB + sy * .36
        ch = [(-2.42, z1), (-1.58, z1), (-1.7, z1 + .5)] + [(LUFF.x + .24 * math.cos(math.radians(a)), LUFF.z + .24 * math.sin(math.radians(a))) for a in range(20, 200, 30)] + [(-2.42, z1 + .6)]
        t.merge(prism(ch, 'y', min(y0, y1), max(y0, y1), .015 if hi else .01, S), M(), 'paint')
        if hi: bolts(t, [(LUFF.x + .16 * math.cos(a), YB + sy * .36, LUFF.z + .16 * math.sin(a)) for a in [i * math.tau / 8 for i in range(8)]], (0, sy, 0), 'metal', .01, .01)
    t.merge(cyly(.07, .8, 14 if hi else 10), M((LUFF.x, YB, LUFF.z)), 'steel')
    t.merge(cyly(.16, .46, 24 if hi else 12), M((-1.85, YB, z1 + .22)), 'dark')
    for sy in (1, -1): t.merge(cyly(.2, .03, 24 if hi else 12), M((-1.85, YB + sy * .24, z1 + .22)), 'paint')
    if hi:
        for k in range(8): t.merge(cyly(.167, .022, 24), M((-1.85, YB - .17 + k * .048, z1 + .22)), 'steel')
        for k in range(3): tube(t, (-2.3, YB - .1 + k * .1, z1 + .02), (-2.0, YB - .1 + k * .1, z1 + .4), .012, 'black', 6)
    # the luffing ram's barrel (the rod is on the boom), its trunnion on the house front
    t.merge(box((.28, .34, .16), .015 if hi else .01, S), M((RA.x, YB, RA.z - .08)), 'paint')
    t.merge(cyly(.06, .4, 12 if hi else 8), M(RA), 'steel')
    tube(t, RA, RA + (RB - RA) * .6, .085, 'dark', 16 if hi else 10)
    t.merge(cyl(.1, .06, 16 if hi else 10), M_along(RA + (RB - RA) * .58, RA + (RB - RA) * .62)[0], 'dark')
    if hi: tube(t, RA + Vector((0, -.1, .02)), RA + (RB - RA) * .5 + Vector((0, -.1, .04)), .012, 'black', 6)

RA = Vector((-.5, YB, DZ + .58))                                           # the luffing ram: from the house front
RB = BM @ Vector((2.55, 0, -.24))                                          # ... up to the boom's underside

# ---------------------------------------------------------------- the boom (luffs): built in its own frame, tilted by TH
def bsec(hw, hh, c):
    return [(-hw, -hh), (hw, -hh), (hw, hh - c), (hw - c, hh), (-hw + c, hh), (-hw, hh - c)]
def boom(b, hi, S):
    Mb = BM @ Matrix.Translation((0, 0, 0))
    def put(bm, m=None): b.merge(bm, Mb @ (m or Matrix()), 'tan')
    secs = [(-.36, 2.2, .23, .25), (2.1, 3.62, .19, .21), (3.52, 4.75, .155, .175)]
    for a0, a1, hw, hh in secs:
        b.merge(prism(bsec(hw, hh, .05), 'x', a0, a1, .014 if hi else .01, S), Mb, 'tan')
        b.merge(prism(bsec(hw + .015, hh + .015, .055), 'x', a1 - .1, a1, .006 if hi else 0, S), Mb, 'dark')              # wear-pad collar
        if hi:
            for s in (1, -1): bolts(b, [Mb @ Vector((a1 - .05, s * (hw + .015), v)) for v in (-hh * .6, 0, hh * .6)], (Mb.to_3x3() @ Vector((0, s, 0))), 'metal', .01, .01)
    # the lattice window in the base section, each side: a dark recess, posts and diagonal braces
    for s in (1, -1):
        SP = Pl((0, s * .23, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(b, SP, [(.55, -.16), (1.95, -.16), (1.95, .16), (.55, .16)], -.03, .002, 'black', Mx=Mb)
        for k in range(6):
            u = .6 + k * .27; slab2(b, SP, [(u - .02, -.16), (u + .02, -.16), (u + .02, .16), (u - .02, .16)], -.03, .004, 'tan', Mx=Mb)
            if k < 5:
                p0 = SP.p(u, -.15 if k % 2 else .15, -.012); p1 = SP.p(u + .27, .15 if k % 2 else -.15, -.012)
                m_, ln = M_along(p0, p1); b.merge(box((.03, .03, ln), .004 if hi else 0), Mb @ m_, 'tan')
        b.merge(box((1.44, .012, .03), .003), Mb @ M((1.25, s * .235, .19)), 'dark')
    # the foot: a hazard-chevroned butt plate, the pin bosses
    b.merge(prism(bsec(.24, .26, .055), 'x', -.4, -.36, 0), Mb, 'hazard')
    for s in (1, -1): b.merge(cyly(.13, .03, 20 if hi else 12), Mb @ M((0, s * .245, 0)), 'dark')
    # the ram's rod and its eye under the base section
    tube(b, RA + (RB - RA) * .5, RB, .055, 'steel', 14 if hi else 8)
    b.merge(box((.22, .3, .14), .015 if hi else .01, S), Mb @ M((2.55, 0, -.25 - .02)), 'tan')
    # hoses and the hoist rope along the top
    if hi:
        for k in range(3): tube(b, Mb @ Vector((.05, -.12 + k * .06, .27)), Mb @ Vector((2.1, -.1 + k * .05, .27)), .01, 'black', 6)
        tube(b, Mb @ Vector((-.2, .0, .3)), Mb @ Vector((4.82, 0, .21)), .008, 'steel', 6)
        for u in (.4, 1.0, 1.6): b.merge(box((.03, .2, .02), .003), Mb @ M((u, -.06, .265)), 'dark')
    # the head: a sheave housing with hazard plates, two sheaves, then the falls down to the hook block, the hook
    b.merge(prism(bsec(.17, .2, .05), 'x', 4.7, 5.02, .02 if hi else .012, S), Mb, 'tan')
    HF = Pl((5.02, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    slab2(b, HF, [(-.16, -.19), (.16, -.19), (.16, .14), (-.16, .14)], -.004, .012, 'hazard', Mx=Mb)
    for s in (1, -1):
        SP = Pl((0, s * .17, 0), (1, 0, 0), (0, 0, 1), (0, s, 0))
        slab2(b, SP, [(4.74, -.18), (5.0, -.18), (5.0, .16), (4.74, .16)], -.004, .01, 'hazard', Mx=Mb)
    for y in (-.08, .08): b.merge(cyly(.15, .045, 24 if hi else 12), Mb @ M((4.98, y, -.12)), 'steel')
    hk = Mb @ Vector((5.08, 0, -.12)); hx, hz = hk.x, 1.62
    for y in (-.06, .06): tube(b, (hx, y, hk.z - .02), (hx, y, hz + .2), .009, 'black', 6)
    b.merge(box((.18, .22, .32), .02 if hi else .012, S), M((hx, 0, hz + .08)), 'hazard')                                   # hook block
    for y in (-.115, .115): b.merge(cyly(.07, .012, 16 if hi else 8), M((hx, y, hz + .14)), 'dark')
    if hi:
        for y in (-.115, .115): bolts(b, [(hx + dx, y * 1.04, hz + dz) for dx in (-.06, .06) for dz in (-.02, .18)], (0, 1 if y > 0 else -1, 0), 'metal', .009, .008)
    tube(b, (hx, 0, hz - .08), (hx, 0, hz - .16), .024, 'steel', 8 if hi else 5)
    b.merge(sphere(.035, 10 if hi else 6, 6 if hi else 4), M((hx, 0, hz - .17)), 'steel')
    hookp = [(hx + .09 * math.cos(a), 0, hz - .3 + .09 * math.sin(a)) for a in [math.pi * (.5 + k * .27) for k in range(7)]]
    pts = [(hx, 0, hz - .19)] + hookp
    for a, c in zip(pts, pts[1:]): tube(b, a, c, .022 if hi else .026, 'steel', 8 if hi else 5)
    b.merge(sphere(.03, 8, 6), M(hookp[-1]), 'steel')

def rover(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    hull = Part('hull', lvl); tur = Part('turret', lvl); bo = Part('boom', lvl); xparts = []
    cab(hull, hi, S); front_end(hull, hi, S); chassis(hull, hi, S); body(hull, hi, S); outriggers(hull, hi, S, xparts, lvl)
    wheels = []
    for i, x in enumerate(AX):
        for k, s in enumerate((1, -1)):
            w = Part('w%d' % (i * 2 + k), lvl); wheel(w, (x, s * WY, WZ), hi); wheels.append(w)
    house(tur, hi, S); boom(bo, hi, S)
    return [hull] + wheels + [tur, bo] + xparts

def rover_rig():
    k = 1.0
    return {'pivot': gpos((PX, 0, DZ + .1), k), 'luff': gpos(LUFF, k), 'muz': [], 'exhaust': gpos((-1.84, -.6, DZ + 1.38), k), 'skirts': [],
            'tracks': [gpos((x, s * WY, 0), k)[0::2] for x in (AX[0], AX[-1]) for s in (1, -1)],
            'recoil': 0, 'guns': ['boom'], 'pods': [],
            'wheels': [['w%d' % (i * 2 + kk), gpos((x, s * WY, WZ), k)] for i, x in enumerate(AX) for kk, s in enumerate((1, -1))],
            'crane': 1, 'legs': legs_rig(LEGS, k), 'oneTex': True}
