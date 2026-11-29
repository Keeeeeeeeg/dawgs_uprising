# Dawgs Uprising: the great city wall (walls.townBig: Crossway on the Great Clench, Test Town on the Devtest range), v2 (2026-11-28):
# modelled from Andrew's concept sheet (main wall segment, corner bastion tower, fortified gatehouse) and his in-game overpaint.
# Board-form concrete against brushed gunmetal steel: each segment has sloped (battered) buttresses alternating with recessed
# ribbed-steel shutter bays, a chamfered bolted steel collar along the top, a grated catwalk (the wall walk, at the game's 7 m) and
# the crenellated blast shields on the OUTER lip, so the troops manning it face out with cover. A buttress pier stands at every joint.
# Bastion towers: chamfered trapezoid concrete bunkers with an angled steel visor band (amber and cyan slits), a rooftop pad with a
# comms mast, a team banner, the stair column on the city side. The gatehouse: two battered gate towers, angled wing walls, a
# recessed armoured arch, an overhead steel gantry beam, guard pillboxes either side, hazard chevrons at the road jambs.
# Parts (one shared atlas): seg, segS (with a road arch, where a highway leaves), pier, tower, gate. Local axes, metres:
# X out of the city (0 = the wall's line, the apothem), Y along the wall, Z up (0 = the base's ground; foundations go down 1.5).
from vk2lib import *
import vk2lib as V
from sam2 import offset2, rrect, Pl, slab2, ring2, prism, stick, cylx, cyly, lathe_ax, louvres, bolt_row, edge_bolts
import vehcommon as C
import bmesh

NAME = 'cwall'; PREFIX = 'cw_'
# paint = light weathered concrete, tan = darker concrete, dark / metal / steel = gunmetal, mesh = grating, lamp = amber, beacon = cyan
PAL = {'paint': (.36, .355, .335), 'tan': (.24, .235, .22), 'dark': (.07, .075, .08), 'metal': (.16, .165, .17), 'steel': (.22, .225, .23),
       'mesh': (.11, .11, .115), 'beacon': (.25, .85, 1.0), 'lamp': (1.0, .62, .2)}
for _k in ('paint', 'tan'): C.WEATHER[_k] = {'plain': True}
for _k in ('dark', 'metal', 'steel'): C.WEATHER[_k] = dict(rust=.15, chips=0)
L = 2 * 72 * math.tan(math.pi / 36)          # a face of the 36-gon at apothem 72: 12.598
HL = L / 2
WALK = 7.0                                   # the wall walk (the game's mega.h)
FD = -1.5                                    # foundations
TOWER_H = 9.0                                # the bastion's roof pad (the game's towerH for this wall)

def frustum(P, poly0, z0, poly1, z1, mat, bev=0.0, S=1):
    """a solid between two outlines (same point count) at heights z0 and z1"""
    bm = bmesh.new(); A = [bm.verts.new((x, y, z0)) for x, y in poly0]; B = [bm.verts.new((x, y, z1)) for x, y in poly1]
    bm.faces.new(A[::-1]); bm.faces.new(B); n = len(A)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new([A[i], A[j], B[j], B[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); V._bev(bm, bev, S); P.merge(bm, M(), mat)

def octa(h, c):
    return [(h, -h + c), (h, h - c), (h - c, h), (-h + c, h), (-h, h - c), (-h, -h + c), (-h + c, -h), (h - c, -h)]

def ties(P, pl, a0, a1, b0, b1, da=.62, db=.6):
    """form-tie dimples: a grid of small dark discs on a concrete face (high model only)"""
    a = a0 + da / 2
    while a < a1:
        b = b0 + db / 2
        while b < b1:
            stick(P, cyl(.022, .012, 8), pl.p(a, b, 0), pl.n, 'tan', .002); b += db
        a += da

def seams(P, pl, a0, a1, b0, b1, step=1.2):
    """board-form panel seams: thin grooves across a concrete face every step (high model only)"""
    b = b0 + step
    while b < b1 - .2:
        slab2(P, pl, [(a0, b - .012), (a1, b - .012), (a1, b + .012), (a0, b + .012)], -.004, .004, 'tan'); b += step

# ------------------------------------------------------------------------------------------------------------- the segment
def segment(p, hi, S, arch=False):
    B = .03 if hi else .02
    core = [(-1.0, FD), (2.45, FD), (2.3, 0), (2.0, 5.6), (-1.0, 5.6)]
    if not arch: p.merge(prism(core, 'y', -HL - .05, HL + .05, B, S), M(), 'paint')
    else:
        for y0, y1 in ((-HL - .05, -2.6), (2.6, HL + .05)): p.merge(prism(core, 'y', y0, y1, B, S), M(), 'paint')
        p.merge(prism([(-1.0, 4.7), (2.08, 4.7), (2.0, 5.6), (-1.0, 5.6)], 'y', -2.6, 2.6, B, S), M(), 'paint')   # lintel
        for s in (1, -1):                                                                                          # the arch's steel jambs, chevrons
            p.merge(box((3.3, .3, 4.7), .02 if hi else 0), M((.6, s * 2.45, 2.35)), 'dark')
            p.merge(box((.06, .28, 1.2), .004 if hi else 0), M((2.28, s * 2.42, .6)), 'hazard')
        p.merge(box((3.3, 5.2, .32), .02 if hi else 0), M((.6, 0, 4.6)), 'dark')
    # the collar: a chamfered steel block along the top, overhanging outward, its plates bolted
    col = [(-1.05, 5.55), (2.5, 5.55), (2.85, 5.85), (2.85, 6.7), (2.6, 6.95), (-1.05, 6.95)]
    p.merge(prism(col, 'y', -HL - .02, HL + .02, .02 if hi else .012, S), M(), 'dark')
    CF = Pl((2.85, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    for i in range(4):
        y0 = -HL + .1 + i * L / 4; y1 = y0 + L / 4 - .2
        slab2(p, CF, [(y0, 5.9), (y1, 5.9), (y1, 6.65), (y0, 6.65)], -.004, .018, 'metal', .006 if hi else 0, S)
        if hi: edge_bolts(p, CF, y0, y1, 5.9, 6.65, .3, .018, .05, .014)
    slab2(p, CF, [(-1.5, 6.18), (1.5, 6.18), (1.5, 6.36), (-1.5, 6.36)], .018, .026, 'team')
    # the walk: grating on the collar, the inner kerb and railing
    p.merge(box((3.1, L + .04, .06), 0), M((.55, 0, WALK - .03)), 'mesh')
    if hi:
        for k in range(int(L / .25)): p.merge(box((3.0, .02, .05), 0), M((.55, -HL + .12 + k * .25, WALK + .005)), 'dark')
    p.merge(box((.36, L + .02, .32), .02 if hi else 0), M((-.86, 0, WALK + .16)), 'tan')
    for k in range(9):
        y = -HL + .7 + k * (L - 1.4) / 8; tube(p, (-.86, y, WALK + .3), (-.86, y, WALK + 1.05), .025, 'steel', 6 if hi else 4)
    tube(p, (-.86, -HL, WALK + 1.05), (-.86, HL, WALK + 1.05), .03, 'steel', 6 if hi else 4)
    if hi: tube(p, (-.86, -HL, WALK + .68), (-.86, HL, WALK + .68), .022, 'steel', 6)
    # the blast shields on the outer lip: a parapet strip and crenellations with a stepped notch
    p.merge(box((.62, L + .03, .5), .03 if hi else .015, S), M((2.5, 0, WALK + .25)), 'paint')
    n = 7; w = 1.05; gap = (L - n * w) / n
    for k in range(n):
        y = -HL + gap / 2 + w / 2 + k * (w + gap)
        p.merge(box((.58, w, .78), .03 if hi else .015, S), M((2.5, y, WALK + .89)), 'paint')
        if hi: p.merge(box((.6, .3, .18), .01), M((2.5, y, WALK + 1.2)), 'tan')                 # the notch's shadow line
    # buttresses (sloped) and the recessed ribbed-steel shutter bays between them
    bys = (-3.3, 3.3) if arch else (-2.1, 2.1)
    for y in bys:
        p.merge(prism([(1.9, FD), (4.1, FD), (4.0, 0), (2.35, 5.45), (1.9, 5.45)], 'y', y - .55, y + .55, .05 if hi else .025, S), M(), 'paint')
        if hi:
            bp = Vector((-1.65, 0, 5.45)); BP = Pl((4.0, 0, 0), (0, 1, 0), bp.normalized(), Vector((5.45, 0, 1.65)).normalized())
            ties(p, BP, y - .45, y + .45, .2, bp.length - .2, .45, .62)
    bat = Vector((-.3, 0, 5.6)); OP = Pl((2.3, 0, 0), (0, 1, 0), bat.normalized(), Vector((5.6, 0, .3)).normalized())
    bays = ((-HL + .95, bys[0] - .6), (bys[0] + .6, bys[1] - .6), (bys[1] + .6, HL - .95))
    for y0, y1 in bays:
        if arch and y0 < 0 < y1: continue
        louvres(p, OP, y0 + .08, y1 - .08, .3, bat.length - .35, 12, 'steel', 'black', .02, -.25, hi)
        slab2(p, OP, [(y0, .1), (y0 + .1, .1), (y0 + .1, bat.length - .15), (y0, bat.length - .15)], -.002, .05, 'dark')
        slab2(p, OP, [(y1 - .1, .1), (y1, .1), (y1, bat.length - .15), (y1 - .1, bat.length - .15)], -.002, .05, 'dark')
    # the inner face: board-form panels, a service door and conduit
    IN = Pl((-1.0, 0, 0), (0, -1, 0), (0, 0, 1), (-1, 0, 0))
    if hi:
        seams(p, IN, -HL, HL, 0, 5.5)
        for k in range(1, 6): slab2(p, IN, [(-HL + k * L / 6 - .012, 0), (-HL + k * L / 6 + .012, 0), (-HL + k * L / 6 + .012, 5.5), (-HL + k * L / 6 - .012, 5.5)], -.004, .004, 'tan')
        ties(p, IN, -HL + .2, HL - .2, .3, 5.4)
    if not arch:
        slab2(p, IN, rrect(1.1, 2.2, .05, 1, 3.4, 1.1), -.004, .06, 'dark', .01 if hi else 0, S)
        slab2(p, IN, [(2.95, 2.3), (3.85, 2.3), (3.85, 2.45), (2.95, 2.45)], .06, .1, 'hazard')
    tube(p, (-1.08, -HL, 4.9), (-1.08, HL, 4.9), .06, 'metal', 8 if hi else 5)

# ------------------------------------------------------------------------------------------------------------- the joint pier
def pier(p, hi, S):
    B = .05 if hi else .025
    p.merge(prism([(1.8, FD), (4.5, FD), (4.4, 0), (2.55, 6.0), (1.8, 6.0)], 'y', -.9, .9, B, S), M(), 'paint')
    p.merge(prism([(-1.3, FD), (-.85, FD), (-.85, 6.0), (-1.3, 6.0)], 'y', -.55, .55, .02 if hi else .012, S), M(), 'tan')
    p.merge(prism([(-1.1, 5.5), (2.6, 5.5), (3.0, 5.85), (3.0, 6.75), (2.75, 7.0), (-1.1, 7.0)], 'y', -.75, .75, .02 if hi else .012, S), M(), 'dark')
    p.merge(box((.66, 1.3, 1.3), .03 if hi else .015, S), M((2.6, 0, WALK + .65)), 'paint')
    if hi:
        bp = Vector((-1.85, 0, 6.0)); BP = Pl((4.4, 0, 0), (0, 1, 0), bp.normalized(), Vector((6.0, 0, 1.85)).normalized())
        ties(p, BP, -.75, .75, .2, bp.length - .2, .5, .62)
        bolt_row(p, Pl((3.0, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0)), [(y, z) for y in (-.6, .6) for z in (5.95, 6.6)], .002, .016)

# ------------------------------------------------------------------------------------------------------------- the bastion
def tower(t, hi, S):
    B = .06 if hi else .03
    frustum(t, octa(3.7, 1.1), FD, octa(3.7, 1.1), 0, 'paint')
    frustum(t, octa(3.7, 1.1), 0, octa(3.05, .9), 7.3, 'paint', B, S)
    # the visor band: a steel ring, wider at its top (the angled overhang), the slits round it
    frustum(t, octa(3.0, .88), 7.25, octa(3.45, 1.02), 8.55, 'dark', .03 if hi else .015, S)
    for k, (cx, cy, nx, ny) in enumerate(((3.22, 0, 1, 0), (0, 3.22, 0, 1), (0, -3.22, 0, -1), (-3.22, 0, -1, 0))):
        mat = 'lamp' if k in (0, 3) else 'beacon'
        n = Vector((nx, ny, .38)).normalized(); up = Vector((-nx * .35, -ny * .35, 1))
        stick(t, box((1.9, .16, .06), .01 if hi else 0), (cx * 1.005, cy * 1.005, 7.88), n, mat, .0, up=up)
    for a in range(4):
        ang = math.pi / 4 + a * math.pi / 2; cx, cy = math.cos(ang) * 2.9, math.sin(ang) * 2.9
        stick(t, box((.9, .16, .06), .01 if hi else 0), (cx, cy, 7.88), Vector((math.cos(ang), math.sin(ang), .38)).normalized(), 'lamp', 0, up=(0, 0, 1))
    frustum(t, octa(3.4, 1.0), 8.55, octa(3.2, .95), TOWER_H - .02, 'dark', .02 if hi else .012, S)
    # the roof: the pad ring, a low rim, the comms mast with its dish and aerials
    t.merge(lathe([(0, TOWER_H), (1.25, TOWER_H), (1.25, TOWER_H + .06), (1.05, TOWER_H + .08), (0, TOWER_H + .08)], 32 if hi else 14), M((-.5, 0, 0)), 'steel')
    t.merge(lathe([(1.0, TOWER_H + .081), (1.08, TOWER_H + .081), (1.08, TOWER_H + .09), (1.0, TOWER_H + .09)], 32 if hi else 14), M((-.5, 0, 0)), 'hazard')
    for (x0, y0, x1, y1) in ((3.1, -2.2, 3.1, 2.2), (-3.1, -2.2, -3.1, 2.2), (-2.2, 3.1, 2.2, 3.1), (-2.2, -3.1, 2.2, -3.1)):
        t.merge(box((abs(x1 - x0) + .2, abs(y1 - y0) + .2, .3), .02 if hi else 0), M(((x0 + x1) / 2, (y0 + y1) / 2, TOWER_H + .15)), 'dark')
    t.merge(box((.5, .5, .5), .03 if hi else .015, S), M((1.9, 1.9, TOWER_H + .25)), 'metal')
    tube(t, (1.9, 1.9, TOWER_H + .5), (1.9, 1.9, TOWER_H + 2.6), .05, 'steel', 8 if hi else 5)
    tube(t, (1.9, 1.9, TOWER_H + 2.6), (1.9, 1.9, TOWER_H + 3.6), .015, 'black', 5 if hi else 3)
    t.merge(lathe_ax([(0, 0), (.35, .1), (.42, .2), (.0, .14)], 16 if hi else 8, 'x'), M((1.9, 1.9, TOWER_H + 1.8), (0, -.4, .7)), 'steel')
    t.merge(box((.06, .06, .06), 0), M((1.9, 1.9, TOWER_H + 3.62)), 'beacon')
    # the stair column on the city side (troops climb it: 3.8 m in from the tower's middle) and the bridge onto the roof
    sx = -3.8 - .4
    for cy in (-.8, .8):
        for cx in (sx - .8, sx + .8): tube(t, (cx, cy, 0), (cx, cy, TOWER_H + .9), .07, 'dark', 6 if hi else 4)
    for k in range(9):
        z = (k + 1) * TOWER_H / 9; t.merge(box((1.7, 1.7, .08), 0), M((sx, 0, z)), 'mesh')
        if hi: tube(t, (sx - .8, -.8, z - TOWER_H / 9), (sx + .8, .8, z), .03, 'steel', 5)
    t.merge(box((1.2, 1.3, .1), 0), M((sx + 1.2, 0, TOWER_H - .05)), 'mesh')
    for s in (1, -1): tube(t, (sx + .6, s * .65, TOWER_H + .9), (sx + 1.8, s * .65, TOWER_H + .9), .025, 'steel', 5 if hi else 3)
    # the team banner on the outer face, a lamp over it
    tb = Vector((-.55, 0, 7.3)).normalized(); FPl = Pl((3.7, 0, 0), (0, 1, 0), tb, Vector((7.3, 0, .55)).normalized())
    slab2(t, FPl, [(-.7, 2.6), (.7, 2.6), (.7, 5.6), (0, 6.1), (-.7, 5.6)], .005, .035, 'team')
    if hi:
        for k in range(8):
            ang = k / 8 * math.tau + math.pi / 8
            P0 = Vector((math.cos(ang) * 3.4, math.sin(ang) * 3.4, 0));
        ties(t, FPl, -2.3, 2.3, .3, 7.0)
        seams(t, FPl, -2.3, 2.3, 0, 7.2, 1.2)
        for s in (Pl((0, 3.7, 0), (-1, 0, 0), Vector((0, -.55, 7.3)).normalized(), (0, 1, 0)), Pl((0, -3.7, 0), (1, 0, 0), Vector((0, .55, 7.3)).normalized(), (0, -1, 0))):
            ties(t, s, -2.3, 2.3, .3, 7.0); seams(t, s, -2.3, 2.3, 0, 7.2, 1.2)

# ------------------------------------------------------------------------------------------------------------- the gatehouse
def gate(g, hi, S):
    B = .05 if hi else .025; GH = 3.1                                       # the opening's half width (the game's gateHalf + .1)
    for s in (1, -1):
        y0, y1 = s * GH, s * (HL + .2)
        lo, hi_ = min(y0, y1), max(y0, y1)
        # the gate tower: battered concrete, steel cap, its slits and team panel
        g.merge(prism([(-1.6, FD), (3.6, FD), (3.5, 0), (2.9, 9.0), (-1.6, 9.0)], 'y', lo, hi_, B, S), M(), 'paint')
        g.merge(prism([(-1.7, 8.9), (3.05, 8.9), (3.35, 9.25), (3.35, 9.95), (3.0, 10.2), (-1.7, 10.2)], 'y', lo - .05, hi_ + .05, .02 if hi else .012, S), M(), 'dark')
        SF = Pl((3.21, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
        slab2(g, SF, [(s * 4.0 - .5, 9.45), (s * 4.0 + .5, 9.45), (s * 4.0 + .5, 9.6), (s * 4.0 - .5, 9.6)], .14, .18, 'lamp')
        tb = Vector((-.6, 0, 9.0)).normalized(); FPl = Pl((3.5, 0, 0), (0, 1, 0), tb, Vector((9.0, 0, .6)).normalized())
        yc = s * (GH + HL) / 2
        slab2(g, FPl, [(yc - .55, 3.0), (yc + .55, 3.0), (yc + .55, 6.4), (yc, 6.9), (yc - .55, 6.4)], .005, .035, 'team')
        if hi: ties(g, FPl, lo + .2, hi_ - .2, .3, 8.6); seams(g, FPl, lo, hi_, 0, 9.0, 1.2)
        # the angled wing wall, flaring out from the gate
        wing = [(3.5, s * (GH + .1)), (6.4, s * (GH + 2.4)), (6.4, s * (GH + 3.2)), (3.3, s * (GH + .9))]
        if s < 0: wing = wing[::-1]
        bm = bmesh.new(); A = [bm.verts.new((x, y, FD)) for x, y in wing]; T = [bm.verts.new((x, y, 4.2 if x < 4 else 2.2)) for x, y in wing]
        bm.faces.new(A[::-1]); bm.faces.new(T)
        for i in range(4): j = (i + 1) % 4; bm.faces.new([A[i], A[j], T[j], T[i]])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); V._bev(bm, .03 if hi else 0, S); g.merge(bm, M(), 'paint')
        # hazard chevrons at the road jambs, the armoured jamb
        g.merge(box((1.6, .45, 6.0), .02 if hi else .012, S), M((1.0, s * (GH + .22), 3.0)), 'dark')
        for k in range(4 if hi else 1):
            stick(g, box((.5, .18, .02), 0) if hi else box((.6, 1.3, .02), 0), (3.42, s * (GH + .3), .25 + k * .32 if hi else .7), (1, 0, 0), 'hazard', 0, up=(0, -s * .7, .7) if hi else (0, 0, 1))
        # the guard pillbox outside
        px, py = 5.6, s * (GH + 2.0)
        frustum(g, [(x + px, y + py) for x, y in octa(1.25, .4)], FD, [(x + px, y + py) for x, y in octa(1.25, .4)], 0, 'paint')
        frustum(g, [(x + px, y + py) for x, y in octa(1.25, .4)], 0, [(x + px, y + py) for x, y in octa(1.05, .34)], 1.35, 'paint', .03 if hi else 0, S)
        frustum(g, [(x + px, y + py) for x, y in octa(1.1, .36)], 1.35, [(x + px, y + py) for x, y in octa(1.22, .4)], 1.75, 'dark', .015 if hi else 0, S)
        g.merge(box((.06, 1.2, .1), 0), M((px + 1.13, py, 1.55)), 'beacon')
        g.merge(box((1.0, .06, .1), 0), M((px, py + s * 1.13, 1.55)), 'beacon')
    # the recessed arch: the lintel, the steel frame, the walk across the top
    g.merge(prism([(-1.6, 5.9), (3.0, 5.9), (2.9, 9.0), (-1.6, 9.0)], 'y', -GH, GH, B, S), M(), 'paint')
    g.merge(box((1.7, 2 * GH + .9, .5), .02 if hi else .012, S), M((1.1, 0, 5.75)), 'dark')
    g.merge(box((.12, 2 * GH, .12), 0), M((1.98, 0, 5.52)), 'hazard')
    g.merge(box((3.4, 2 * GH, .06), 0), M((.75, 0, 9.03)), 'mesh')
    # the overhead steel gantry beam, on the two gate towers
    g.merge(prism([(.3, 10.2), (2.6, 10.2), (2.85, 10.45), (2.85, 11.1), (2.6, 11.35), (.3, 11.35)], 'y', -HL + .4, HL - .4, .02 if hi else .012, S), M(), 'metal')
    GP = Pl((2.85, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
    for i in range(5):
        y0 = -HL + .5 + i * (L - 1.0) / 5; y1 = y0 + (L - 1.0) / 5 - .15
        slab2(g, GP, [(y0, 10.5), (y1, 10.5), (y1, 11.05), (y0, 11.05)], -.004, .018, 'steel', .005 if hi else 0, S)
        if hi: edge_bolts(g, GP, y0, y1, 10.5, 11.05, .3, .018, .05, .014)
    for s in (1, -1): g.merge(box((.6, .5, .5), .02 if hi else 0), M((3.05, s * (HL - .6), 10.8)), 'dark')
    g.merge(box((.08, 2.6, .12), 0), M((2.88, 0, 10.38)), 'lamp')

def model(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1
    s = Part('seg', lvl); sa = Part('segS', lvl); p = Part('pier', lvl); t = Part('tower', lvl); g = Part('gate', lvl)
    segment(s, hi, S); segment(sa, hi, S, arch=True); pier(p, hi, S); tower(t, hi, S); gate(g, hi, S)
    return [s, sa, p, t, g]

TWINS = {}
LODS = {}
EXPORT = ['seg', 'segS', 'pier', 'tower', 'gate']

def rig():
    return {'oneTex': True, 'walk': WALK, 'towerH': TOWER_H}
