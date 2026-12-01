# Dawgs Uprising: the Gunboat rebuilt (unit 'boat'; Andrew, 2026-11-30: "update the gunboat model to this in blender with detailed
# texture and geometry", his concept sheet of a heavy transport / combat vessel and a render of it on the water). From the sheet:
#   - a long armoured centre hull (145 : 44 length to beam) with forward CATAMARAN BOW OUTRIGGERS: two pontoon bows lead, the centre
#     hull's own bow set back between them under the forward wet deck; a CENTRAL DECK CHANNEL runs down the middle of that deck to
#     the bow, hazard-striped along its edges, and the SUB-DECK CARGO BAYS open through hatches either side of it;
#   - ARMOURED HULL SPONSONS bulging out amidships, each carrying a DUAL HEAVY DEFENCE CANNON turret, and the CENTRAL DUAL-GUN
#     TURRET on its barbette ahead of them on the centre line (the render: three twin-barrelled turrets);
#   - the COMMAND BRIDGE aft: an armoured casemate, an octagonal bridge on it with a band of orange-lit windows, the octagonal roof
#     and its COMMS ARRAY (a mast with a yard, a radar bar, a dish, a satcom dome, whip antennas);
#   - REAR DUAL FUSION THRUSTERS: two large nozzles low on the transom and two smaller ones above them, glowing orange inside;
#   - the cargo-bay doors in the hull flanks, hazard stripes, olive / grey worn paint with rust, orange marker lights.
# (The sheet's emblem and names are not copied.) Real proportions at game scale: 11 m long, 3.44 m across the sponsons.
# Parts for the game: hull; turret (the centre turret, slews) + gunL / gunR (its barrels, recoil); tsL / tsR (the sponson turrets,
# they slew too, each within its own side's arc) + gsL1, gsL2, gsR1, gsR2 (their barrels); glass (the bridge windows, the marker
# lights and the thrusters' glowing cores: the game draws it as a lit orange pane). hullL / turretL are the far LODs.
# Blender axes, metres: X forward, Y left, Z up; the waterline at z = -0.25 (a naval unit's origin rides .15 above the sea).
#   python3 build.py boat2 ; MOD=boat2 python3 look.py hi tag az,el,dist,... ; MOD=boat2 AOS=32 python3 veh_bake.py 2048
from vk2lib import *
import vk2lib as V
from sam2 import Pl, slab2, prism, stick, cylx, cyly, lathe_ax, louvres, rrect
import vehcommon as C
import bmesh

NAME = 'boat'; PREFIX = 'bt_'
# ---------------------------------------------------------------- the paints: olive-grey hull, grey armour, dark decks
V.PAL['hullp'] = ((.072, .08, .058), .62, .08, 0, 0, 1, 1)        # the hull's olive-grey
V.PAL['armg'] = ((.105, .11, .104), .5, .25, 0, 0, .9, 1)         # grey armour (sponsons, turrets, the casemate)
V.PAL['deck'] = ((.034, .035, .033), .9, .05, 0, 0, .35, 1)       # non-slip deck
V.PAL['bootop'] = ((.055, .03, .024), .75, 0, 0, 0, .2, 1)        # below the waterline: dark anti-fouling red
V.PAL['window'] = ((1.0, .42, .07), .1, 0, 0, 1, 0, 0)            # orange-lit glass (in the game: its own lit pane)
for n in ('hullp', 'armg', 'deck', 'bootop', 'window'):
    if n not in V.MI: V.MATS.append(n); V.MI[n] = len(V.MATS) - 1
V.TEXPACK['hullp'] = dict(V._P, chips=.45, scr=.5)
V.TEXPACK['armg'] = dict(V._P, chips=.35, scr=.6)
V.TEXPACK['deck'] = dict(V._M, scr=.35, k=2.2)
V.TEXPACK['bootop'] = dict(V._P, chips=.15)
PAL = {}
C.WEATHER.update({'hullp': dict(rust=.85, chips=1.0), 'armg': dict(rust=.6, chips=1.0), 'deck': dict(rust=.2, chips=.12),
                  'bootop': dict(rust=.35, chips=.2)})

WL = -.25                    # waterline
ZD = .6                      # main deck
ZF = .44                     # the forward wet deck's channel floor (top)
TX, TZ = 1.45, .82           # the centre turret's slewing axis (x) and its ring (z)
SX, SY, SZ = -.85, 1.3, .74  # the sponson turrets: x, either side y, ring z
OY = 1.3                     # the bow outriggers' centre lines (either side)
GZ, GY, GL, GR = 1.05, .2, 1.9, .062        # centre guns: height, either side, length, bore radius
SGZ, SGY, SGL, SGR = .91, .13, 1.35, .048   # sponson guns
GX0 = TX + .5; SGX0 = SX + .34              # where the barrels start (in the mantlets)

def bx(P, c, d, mat, bev=0.0, rot=(0, 0, 0), S=1):
    P.merge(box(d, bev, S), M(c, rot), mat)

def ngon(P, c, r0, r1, z0, z1, mat, n=8, a0=None, bev=0.0):
    """a regular n-sided frustum round a vertical axis at c (x, y): radius r0 at z0, r1 at z1 (flat faces front/back/sides)"""
    a0 = math.pi / n if a0 is None else a0; bm = bmesh.new()
    A = [bm.verts.new((c[0] + math.cos(a0 + i * math.tau / n) * r0, c[1] + math.sin(a0 + i * math.tau / n) * r0, z0)) for i in range(n)]
    B = [bm.verts.new((c[0] + math.cos(a0 + i * math.tau / n) * r1, c[1] + math.sin(a0 + i * math.tau / n) * r1, z1)) for i in range(n)]
    bm.faces.new(A[::-1]); bm.faces.new(B)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new([A[i], A[j], B[j], B[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: V._bev(bm, bev, 1)
    P.merge(bm, M(), mat)

def rail(P, pts, h, hi, step=.5, mat='steel'):
    """a deck railing along a polyline: stanchions every step, a top rail (and a mid rail on the high model)"""
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]):
        L = (b - a).length; k = max(1, round(L / step))
        for i in range(k + (1 if b is pts[-1] else 0)):
            p = a + (b - a) * (i / k); tube(P, p, p + Vector((0, 0, h)), .014 if hi else .02, mat, 6 if hi else 4)
        for z in ((h, h * .5) if hi else (h,)):
            tube(P, a + Vector((0, 0, z)), b + Vector((0, 0, z)), .013 if hi else .018, mat, 6 if hi else 4)

# ---------------------------------------------------------------- the hulls
# centre hull: x, deck half width, gunwale (half width, z), chine (half width, z), keel flat (half width, z), deck z
HULL = [(-5.05, .96, 1.0, .46, .97, -.12, .6, -.52, ZD), (-4.6, 1.02, 1.07, .46, 1.03, -.2, .56, -.64, ZD), (-2.6, 1.05, 1.1, .46, 1.06, -.22, .5, -.7, ZD),
        (.4, 1.05, 1.1, .46, 1.05, -.22, .46, -.7, ZD), (1.7, .97, 1.02, .46, .95, -.2, .4, -.67, ZD), (2.08, .9, .95, .46, .88, -.18, .36, -.64, ZD),
        (2.14, .88, .92, .32, .86, -.17, .35, -.63, ZF - .04), (2.9, .7, .74, .3, .66, -.1, .24, -.52, ZF - .04), (3.7, .43, .46, .3, .37, .02, .1, -.3, ZF - .04),
        (4.28, .1, .11, .32, .07, .2, .03, .1, ZF - .04)]
def hull_sec(s, lo=False):
    x, wd, wg, zg, wc, zc, wk, zk, zd = s
    return (x, [(wd, zd), (wg, zg), (wc, zc), (wk, zk), (-wk, zk), (-wc, zc), (-wg, zg), (-wd, zd)])
# a bow outrigger (centre y = yc): x, deck half width, waterline half width, keel half width, deck z, keel z
OUTR = [(.25, .34, .34, .15, ZD, -.5), (2.8, .34, .33, .15, ZD, -.5), (4.4, .3, .26, .1, ZD + .02, -.38), (5.2, .18, .13, .05, ZD + .06, -.08), (5.72, .025, .02, .01, ZD + .1, .32)]
def outr_sec(s, yc):
    x, wt, ww, wk, zd, zk = s
    return (x, [(yc + wt, zd), (yc + ww, -.1), (yc + wk, zk), (yc - wk, zk), (yc - ww, -.1), (yc - wt, zd)])

def boot(P, hi):
    """the boot-topping: the hull below the waterline in anti-fouling red (a skin just proud of the hull, high model only)"""
    if not hi: return
    sec = []
    for s in HULL:
        x, wd, wg, zg, wc, zc, wk, zk, zd = s
        if zk > WL - .05: continue
        w = wk + (wc - wk) * (WL - zk) / (zc - zk)                  # the hull's half width at the waterline
        sec.append((x, [(w + .006, WL), (wk + .006, zk - .006), (-wk - .006, zk - .006), (-w - .006, WL)]))
    loft(P, sec, 'bootop')
    for s in (1, -1):
        sec = []
        for o in OUTR[:3]:
            x, wt, ww, wk, zd, zk = o; w = wk + (ww - wk) * (WL - zk) / (-.1 - zk); yc = s * OY
            sec.append((x, [(yc + w + .006, WL), (yc + wk + .006, zk - .006), (yc - wk - .006, zk - .006), (yc - w - .006, WL)]))
        loft(P, sec, 'bootop')

def hull_body(P, hi):
    n = lambda a, b: a if hi else b
    loft(P, [hull_sec(s) for s in HULL], 'hullp')
    for s in (1, -1):
        loft(P, [outr_sec(o, s * OY) for o in OUTR], 'hullp')
    boot(P, hi)
    # rubbing strakes along the gunwale (the hull's flare) and the outriggers' sheer line
    for s in (1, -1):
        tube(P, (-4.95, s * 1.02, .44), (1.95, s * 1.05, .44), .03, 'dark', n(8, 4))
        tube(P, (.4, s * (OY + .345), .5), (4.4, s * (OY + .305), .52), .028, 'dark', n(8, 4))
        tube(P, (4.4, s * (OY + .305), .52), (5.45, s * (OY + .08), .62), .028, 'dark', n(8, 4))
    # ---- the forward wet deck between the bows: plates either side of the central channel, its floor, the bow lip
    for s in (1, -1):
        bx(P, (3.275, s * .97, (ZF + ZD) / 2 - .02), (2.35, 1.3, ZD - ZF + .04), 'hullp', n(.02, 0))
        bx(P, (1.5, s * 1.31, (ZF + ZD) / 2 - .02), (1.2, .62, ZD - ZF + .04), 'hullp', n(.02, 0))
        P.merge(slab(4.42, 4.78, s * (OY - .3) if s > 0 else -(OY + .3), s * (OY + .3) if s > 0 else -(OY - .3), ZF - .02, ZD + .02, 0, .2, 0, n(.015, 0)), M(), 'hullp')   # (the outriggers' fore decks)
    bx(P, (3.24, 0, ZF - .03), (2.28, .66, .06), 'deck')                     # the channel floor
    bx(P, (4.42, 0, ZF + .02), (.08, .66, .16), 'armg', n(.01, 0))          # the lip across its bow end
    # the sponsons: armoured blisters amidships, sloped all round
    for s in (1, -1):
        y0, y1 = (.95, 1.72) if s > 0 else (-1.72, -.95)
        P.merge(slab(-2.7, .9, y0, y1, -.18, .66, .38, .48, .08, n(.03, 0), 2 if hi else 1), M(), 'armg')
        P.merge(slab(-2.45, .7, y0 + s * .02 if s < 0 else y0, y1 + s * .02 if s > 0 else y1, -.34, -.16, .1, .2, 0, n(.012, 0)), M(), 'armg')   # the armour belt under it
        P.merge(cyl(.38, .08, n(40, 16)), M((SX, s * SY, SZ - .04)), 'dark')                                 # the turret's ring
    # ---- the command casemate and the octagonal bridge on it
    P.merge(slab(-4.0, -1.72, -.88, .88, ZD, 1.4, .12, .42, .1, n(.03, 0), 2 if hi else 1), M(), 'armg')
    ngon(P, (-2.88, 0), .74, .7, 1.4, 2.0, 'armg', bev=n(.012, 0))
    ngon(P, (-2.88, 0), .82, .8, 2.0, 2.08, 'dark', bev=n(.008, 0))            # the roof's visor rim
    ngon(P, (-2.98, 0), .5, .44, 2.08, 2.3, 'armg', bev=n(.01, 0))            # the comms crown
    ngon(P, (-2.88, 0), .755, .745, 1.44, 1.53, 'team')                       # the army's band round the bridge
    # bridge wings, each with a searchlight
    for s in (1, -1):
        bx(P, (-2.35, s * 1.0, 1.36), (.5, .26, .05), 'dark')
        P.merge(cyl(.035, .14, n(10, 6)), M((-2.2, s * 1.03, 1.45)), 'steel')
        P.merge(cylx(.075, .14, n(18, 8)), M((-2.17, s * 1.03, 1.56)), 'dark')
        P.merge(cylx(.06, .01, n(18, 8)), M((-2.095, s * 1.03, 1.56)), 'steel')
    # ---- the engine room and the thrusters
    P.merge(slab(-5.0, -4.4, -.92, .92, ZD - .02, 1.1, .28, .05, .06, n(.03, 0), 2 if hi else 1), M(), 'armg')
    for s in (1, -1):
        thruster(P, (-4.95, s * .56, .12), .38, .46, hi)                                         # the big pair, low on the transom
        thruster(P, (-4.98, s * .5, .9), .22, .32, hi)                                           # the small pair above them
        bx(P, (-4.86, s * .5, .9), (.3, .5, .4), 'armg', n(.02, 0))                               # their mounting blocks
    bx(P, (-5.07, 0, .38), (.08, .5, .5), 'dark', n(.01, 0))                                     # the transom between them
    # ---- the centre turret's barbette
    P.merge(cyl(.62, .22, n(48, 20), bev=n(.02, 0)), M((TX, 0, ZD + .11)), 'armg')
    P.merge(cyl(.58, .04, n(48, 20)), M((TX, 0, TZ - .02)), 'dark')

def thruster(P, c, r, L, hi):
    """a fusion thruster along -X from c: an armoured shroud, a flared bell, the dark throat (its glowing core is in 'glass')"""
    n = 36 if hi else 14; x, y, z = c
    prof = [(0, -.02), (r * .8, -.02), (r, .03), (r * 1.02, L * .55), (r * 1.1, L * .8), (r * 1.16, L), (r * .92, L - .02), (r * .78, L * .7), (0, L * .7)]
    P.merge(lathe_ax(prof, n, 'x'), M((x, y, z), (0, 0, math.pi)), 'steel')
    P.merge(cylx(r * 1.06, L * .35, n), M((x - L * .2, y, z)), 'armg')                     # the shroud's armour collar
    if hi:
        for k in range(3): P.merge(cylx(r * 1.08, .02, n), M((x - L * (.08 + k * .12), y, z)), 'dark')   # its bands
    P.merge(cylx(r * .74, .02, n), M((x - L * .71, y, z)), 'black')                          # the throat (the core glows in front of it)

def glass_part(G, hi):
    n = lambda a, b: a if hi else b
    # the bridge's band of windows round its front five faces, set just proud of the octagon
    c = (-2.88, 0); r = .725
    for i in (-2, -1, 0, 1, 2):
        a = i * math.pi / 4; ca, sa = math.cos(a), math.sin(a); t = (-sa, ca)
        ap = (r + .004) * math.cos(math.pi / 8); w = 2 * r * math.sin(math.pi / 8) * .82
        px, py = c[0] + ca * ap, c[1] + sa * ap
        for z0, z1 in ((1.62, 1.83),):
            q = [(px - t[0] * w / 2, py - t[1] * w / 2, z0), (px + t[0] * w / 2, py + t[1] * w / 2, z0), (px + t[0] * w / 2, py + t[1] * w / 2, z1), (px - t[0] * w / 2, py - t[1] * w / 2, z1)]
            bm = bmesh.new(); vs = [bm.verts.new(p) for p in q]; f = bm.faces.new(vs); f.normal_update()
            if f.normal.dot(Vector((ca, sa, 0))) < 0: f.normal_flip()
            G.merge(bm, M(), 'window')
    # two narrow vision slits in the casemate's sloped front
    for s in (1, -1):
        G.merge(box((.012, .22, .05)), M((-1.72 - .42 * .6 + .006, s * .4, 1.08), (0, -math.atan2(.42, .8), 0)), 'window')
    # marker lights: the outriggers' bows, the sponsons' corners, the stern corners, the bridge roof, the mast head
    for s in (1, -1):
        for p in ((5.5, s * OY, ZD + .13), (.4, s * 1.6, .69), (-2.3, s * 1.6, .69), (-4.71, s * .84, 1.12), (-2.3, s * .45, 2.1)):
            G.merge(sphere(.045, n(12, 6), n(8, 4)), M(p), 'window')
    G.merge(sphere(.05, n(12, 6), n(8, 4)), M((-2.98, 0, 3.47)), 'window')
    # the thrusters' glowing cores
    for s in (1, -1):
        for (x, y, z, r, L) in ((-4.95, s * .56, .12, .38, .46), (-4.98, s * .5, .9, .22, .32)):
            G.merge(cylx(r * .72, .01, n(32, 14)), M((x - L * .69, y, z)), 'window')

def hull_detail(P, hi):
    """the fittings: hatches, cargo bay doors, deck furniture, the comms array, railings, ladders"""
    n = lambda a, b: a if hi else b
    # ---- the sub-deck cargo bays: two hatches either side of the channel, a hatch over each aft bay
    for s in (1, -1):
        for x in (2.75, 3.75):
            bx(P, (x, s * .98, ZD + .025), (.72, .8, .05), 'armg', n(.012, 0))
            if hi:
                bx(P, (x, s * .98, ZD + .052), (.6, .68, .006), 'dark')
                for k in range(5): bx(P, (x - .24 + k * .12, s * .98, ZD + .06), (.05, .64, .012), 'armg', .003)
                for dx in (-.33, .33): bx(P, (x + dx, s * .98, ZD + .053), (.03, .74, .008), 'hazard')
                bolts(P, [(x + a * .32, s * .98 + b * .36, ZD + .05) for a in (-1, 1) for b in (-1, 1)], (0, 0, 1), 'metal', .016, .012)
        # the cargo doors in the hull's flanks aft of the sponsons
        bx(P, (-3.62, s * 1.075, .17), (1.3, .04, .46), 'armg', n(.012, 0))
        if hi:
            for k in range(6): bx(P, (-4.15 + k * .21, s * 1.098, .17), (.04, .012, .42), 'armg', .003)
            bx(P, (-3.62, s * 1.098, .42), (1.32, .012, .04), 'hazard'); bx(P, (-3.62, s * 1.098, -.08), (1.32, .012, .04), 'hazard')
            for x in (-4.22, -3.02): P.merge(cylx(.025, .14, 10), M((x, s * 1.1, .38)), 'steel')
        # the channel's hazard-striped edges and a cargo rail down its floor
        bx(P, (3.275, s * .33, ZD - .01), (2.35, .03, .06), 'hazard')
        if hi:
            bx(P, (3.275, s * .325, (ZF + ZD) / 2), (2.35, .012, ZD - ZF - .02), 'hazard')
    bx(P, (3.24, 0, ZF + .015), (2.2, .08, .03), 'steel', n(.006, 0))
    if hi:
        for x in (2.4, 2.9, 3.4, 3.9): P.merge(cyl(.035, .02, 12), M((x, .22, ZF + .01)), 'steel'); P.merge(cyl(.035, .02, 12), M((x, -.22, ZF + .01)), 'steel')
        # deck plating: non-slip skins on the plates and the after deck, with seams
        for s in (1, -1):
            bx(P, (3.275, s * .985, ZD + .003), (2.33, 1.27, .004), 'deck'); bx(P, (1.5, s * 1.31, ZD + .003), (1.18, .6, .004), 'deck')
        bx(P, (.2, 0, ZD + .003), (3.8, 1.9, .004), 'deck')
        bx(P, (-4.2, 0, ZD + .003), (.4, 1.9, .004), 'deck')
        for x in (-1.5, -.5, .5): bx(P, (x, 0, ZD + .006), (.012, 1.9, .004), 'dark')
        # panel seams and the plates' bolts along the hull sides
        for s in (1, -1):
            for x in (2.0, 3.0, 4.0): bx(P, (x, s * (OY + .336), .2), (.012, .012, .5), 'dark')
            bolts(P, [(x, s * 1.09, .37) for x in [-4.9 + k * .3 for k in range(8)]], (0, s, 0), 'metal', .014, .012)
            bolts(P, [(x, s * (OY + .345), .38) for x in [.6 + k * .3 for k in range(13)]], (0, s, 0), 'metal', .014, .012)
    # ---- the sponsons: team-coloured bands, bolted plates, vision blocks, the rangefinder's housing
    for s in (1, -1):
        stick(P, box((3.0, .26, .012)), (-.9, s * 1.684, .26), (0, s * .996, .095), 'team', lift=.002)
        if hi:
            stick(P, box((3.0, .04, .008)), (-.9, s * 1.666, .42), (0, s * .996, .095), 'hazard', lift=.004)
            for x in [-2.5 + k * .3 for k in range(11)]:
                bolts(P, [(x, s * 1.657, .52), (x, s * 1.704, .0)], (0, s * .996, .095), 'metal', .015, .012)
            for x in (-1.9, -.2):
                bx(P, (x, s * 1.33, .664), (.36, .36, .008), 'dark'); bolts(P, [(x + a * .15, s * 1.33 + b * .15, .668) for a in (-1, 1) for b in (-1, 1)], (0, 0, 1), 'metal', .012, .01)
        bx(P, (.1, s * 1.32, .74), (.3, .3, .16), 'armg', n(.015, 0))            # an ammunition hoist trunk beside each turret
        if hi:
            louvres(P, Pl((.1, s * 1.32, .82), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -.11, .11, -.11, .11, 4, 'armg', 'black', hi=True)
        # liferaft canisters on the casemate's flanks
        for x in (-3.62, -3.22):
            P.merge(cylx(.1, .32, n(16, 8)), M((x, s * .925, 1.13)), 'olive')
            if hi:
                for dx in (-.1, .1): P.merge(cylx(.104, .025, 16), M((x + dx, s * .925, 1.13)), 'dark')
        bx(P, (-3.42, s * .87, 1.02), (.8, .08, .05), 'steel')
        # the casemate's side door and its ladder up to the bridge wing
        stick(P, box((.42, .7, .03), n(.008, 0)), (-2.55, s * .855, 1.0), (0, s * .995, .1), 'armg')
        if hi:
            stick(P, box((.34, .62, .006)), (-2.55, s * .87, 1.0), (0, s * .995, .1), 'dark', lift=.02)
            for dz in (-.18, .18): P.merge(cylx(.018, .08, 8), M((-2.33, s * .875, 1.0 + dz)), 'steel')
    # ---- the casemate: front vents, a rear ladder, louvres on the engine room
    if hi:
        cp = Pl((-3.946, 0, 1.0), (0, 1, 0), (.148, 0, .989), (-.989, 0, .148))
        louvres(P, cp, -.58, -.24, -.25, .2, 6, 'armg', 'black', hi=True); louvres(P, cp, .24, .58, -.25, .2, 6, 'armg', 'black', hi=True)
        for s in (1, -1):
            louvres(P, Pl((-4.585, s * .45, 1.102), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -.1, .1, -.28, .28, 4, 'armg', 'black', hi=True)
        bolts(P, [(-1.72 - .42 * t, y, .6 + .8 * t) for t in (.25, .85) for y in (-.7, -.2, .2, .7)], (.885, 0, .465), 'metal', .016, .012)
    for z in [.72 + k * .16 for k in range(5)]:
        tube(P, (-4.05, -.13, z), (-4.05, .13, z), .012 if hi else .016, 'steel', n(6, 4))
    for y in (-.13, .13): tube(P, (-4.05, y, .6), (-4.05, y, 1.42), .015 if hi else .02, 'steel', n(6, 4)); tube(P, (-4.05, y, 1.42), (-3.88, y, 1.42), .015 if hi else .02, 'steel', n(6, 4))
    # ---- the comms array on the bridge roof
    tube(P, (-2.98, 0, 2.3), (-2.98, 0, 3.45), .045, 'steel', n(12, 6))
    tube(P, (-2.98, 0, 2.3), (-3.3, 0, 2.95), .022, 'steel', n(8, 4))                  # its back stay
    bx(P, (-2.98, 0, 2.86), (.3, .3, .03), 'dark', n(.006, 0))                         # the platform
    tube(P, (-2.98, -.58, 3.05), (-2.98, .58, 3.05), .02, 'steel', n(8, 4))            # the yard
    for y in (-.56, .56):
        tube(P, (-2.98, y, 3.05), (-2.98, y, 3.32), .008, 'black', n(6, 3))
        tube(P, (-2.98, y, 3.05), (-2.98, y * 1.05, 2.86), .008, 'black', n(6, 3))
    bx(P, (-2.98, 0, 3.22), (.1, .76, .05), 'dark', n(.008, 0))                         # the radar bar
    P.merge(cyl(.04, .1, n(10, 6)), M((-2.98, 0, 3.15)), 'steel')
    P.merge(cyl(.16, .1, n(24, 10)), M((-3.33, 0, 2.35)), 'armg')                      # the satcom dome on its plinth
    P.merge(sphere(.15, n(24, 10), n(14, 6)), M((-3.33, 0, 2.42)), 'plate')
    dish = [(0, 0), (.08, .005), (.15, .025), (.2, .05), (.215, .06), (.2, .055), (.14, .03), (.07, .015), (0, .012)]
    P.merge(lathe_ax(dish, n(28, 12), 'x'), M((-2.42, .36, 2.36), (0, -.5, .35)), 'plate')
    tube(P, (-2.6, .3, 2.08), (-2.45, .35, 2.32), .02, 'steel', n(8, 4))
    for s in (1, -1):
        tube(P, (-3.45, s * .52, 2.08), (-3.45, s * .52, 3.55), .009, 'black', n(6, 3))     # whip antennas
        P.merge(cyl(.025, .06, n(10, 6)), M((-3.45, s * .52, 2.1)), 'dark')
    if hi:
        for k in range(8):   # the roof's rim bolts and a vent on the crown
            a = math.pi / 8 + k * math.pi / 4
            bolts(P, [(-2.88 + math.cos(a) * .7, math.sin(a) * .7, 2.082)], (0, 0, 1), 'metal', .014, .01)
        louvres(P, Pl((-2.98 + .2, 0, 2.301), (1, 0, 0), (0, 1, 0), (0, 0, 1)), -.08, .08, -.14, .14, 4, 'armg', 'black', hi=True)
    # ---- deck furniture: bollards, cleats, the anchors in the outriggers' bows
    for s in (1, -1):
        for x in (4.15, 1.25, -4.2):
            yy = s * (1.45 if x > 0 else .62)
            for dx in (-.08, .08): P.merge(cyl(.04, .14, n(14, 6)), M((x + dx, yy, ZD + .07)), 'dark')
            bx(P, (x, yy, ZD + .015), (.26, .12, .03), 'dark')
        if hi:
            bx(P, (4.95, s * (OY + .2), .36), (.32, .02, .2), 'black')                    # the hawse pocket
            P.merge(cyly(.035, .03, 12), M((4.95, s * (OY + .21), .44)), 'steel')
            for dx in (-.08, .08): tube(P, (4.95, s * (OY + .215), .44), (4.95 + dx, s * (OY + .215), .3), .014, 'steel', 6)
    # ---- railings round the fore decks and the after deck
    for s in (1, -1):
        rail(P, [(1.0, s * 1.6, ZD), (4.4, s * 1.6, ZD), (5.15, s * (OY + .15), ZD + .06)], .3, hi)
        rail(P, [(-4.25, s * 1.0, ZD), (-2.75, s * 1.0, ZD)], .28, hi)
        rail(P, [(-2.6, s * 1.13, 1.38), (-2.1, s * 1.13, 1.38)], .24, hi, .25)
    # the hazard-striped edges: the bow lip, the transom deck edge, the sponsons' fronts
    bx(P, (4.47, 0, ZF + .1), (.012, .64, .06), 'hazard')
    if hi:
        bx(P, (-5.0, 0, ZD + .005), (.12, 1.9, .006), 'hazard')

def turret(T, hi):
    n = lambda a, b: a if hi else b
    T.merge(cyl(.6, .06, n(48, 20)), M((TX, 0, TZ + .03)), 'dark')
    T.merge(slab(TX - .62, TX + .56, -.56, .56, TZ + .04, TZ + .5, .14, .3, .1, n(.025, 0), 2 if hi else 1), M(), 'armg')
    T.merge(slab(TX - .86, TX - .5, -.44, .44, TZ + .1, TZ + .44, .08, 0, .04, n(.02, 0)), M(), 'armg')     # the bustle
    T.merge(cyly(.17, .76, n(28, 12)), M((GX0 - .02, 0, GZ)), 'dark')                                       # the mantlet
    for s in (1, -1): T.merge(cylx(.1, .14, n(20, 10)), M((GX0 + .08, s * GY, GZ)), 'dark')               # the barrels' collars
    T.merge(cyl(.16, .1, n(24, 10)), M((TX - .28, -.24, TZ + .55)), 'armg')                                # commander's cupola
    T.merge(cyl(.13, .03, n(24, 10)), M((TX - .28, -.24, TZ + .615)), 'dark')
    T.merge(box((.24, .16, .13), n(.012, 0)), M((TX + .12, .3, TZ + .56)), 'dark')                         # the sight's housing
    T.merge(box((.012, .1, .06)), M((TX + .245, .3, TZ + .57)), 'black')
    for s in (1, -1):                                                                                       # smoke dischargers
        for k in range(3):
            tube(T, (TX - .2 + k * .12, s * .5, TZ + .36), (TX - .2 + k * .12 + .04, s * .64, TZ + .44), .03, 'dark', n(10, 5))
    tube(T, (TX - .78, .34, TZ + .44), (TX - .78, .34, TZ + 1.3), .01, 'black', n(6, 3))                  # antenna
    T.merge(cyl(.025, .05, 8), M((TX - .78, .34, TZ + .46)), 'dark')
    for s in (1, -1):
        stick(T, box((.7, .14, .01)), (TX - .1, s * .524, TZ + .22), (0, s * math.cos(.22), math.sin(.22)), 'team', lift=.002)
    if hi:
        bolts(T, [(TX + x, s * .556, TZ + .07) for x in (-.5, -.25, 0, .25) for s in (1, -1)], (0, 1, 0), 'metal', .014, .012)
        bolts(T, [(TX - .48 + k * .2, y, TZ + .505) for k in range(5) for y in (-.42, .42)], (0, 0, 1), 'metal', .014, .01)
        T.merge(box((.3, .3, .02), .005), M((TX - .62, .2, TZ + .505)), 'dark')                           # the loader's hatch
        for k in range(4): bx(T, (TX - .85 + .015, -.3 + k * .2, TZ + .27), (.012, .1, .2), 'dark')      # the bustle's vents
        for a in range(6):
            q = a / 6 * math.tau; bolts(T, [(TX - .28 + math.cos(q) * .13, -.24 + math.sin(q) * .13, TZ + .65)], (0, 0, 1), 'metal', .012, .01)

def gun(G, y, hi, x0=GX0, z=GZ, L=GL, r=GR):
    C.barrel(G, (x0, y, z), L, r, hi, mat='dark')
    G.merge(cylx(r * 2.3, .32, 16 if hi else 8), M((x0 + .08, y, z)), 'steel')                           # the recoil sleeve
    if hi:
        G.merge(box((.3, .03, .06), .005), M((x0 + .1, y, z + r * 2.3)), 'dark')                           # its guide

def sturret(T, s, hi):
    n = lambda a, b: a if hi else b; y = s * SY
    T.merge(cyl(.35, .05, n(40, 16)), M((SX, y, SZ + .025)), 'dark')
    T.merge(slab(SX - .42, SX + .38, y - .36, y + .36, SZ + .04, SZ + .34, .1, .2, .07, n(.02, 0), 2 if hi else 1), M(), 'armg')
    T.merge(cyly(.12, .5, n(24, 10)), M((SGX0 - .02, y, SGZ)), 'dark')
    for g in (1, -1): T.merge(cylx(.075, .1, n(18, 8)), M((SGX0 + .06, y + g * SGY, SGZ)), 'dark')
    T.merge(box((.18, .14, .1), n(.01, 0)), M((SX - .05, y - s * .15, SZ + .39)), 'dark')                 # the gunner's vision block
    T.merge(box((.01, .1, .04)), M((SX + .045, y - s * .15, SZ + .4)), 'black')
    stick(T, box((.5, .1, .01)), (SX - .05, y + s * .334, SZ + .16), (0, s * math.cos(.23), math.sin(.23)), 'team', lift=.002)
    for k in range(2): tube(T, (SX - .25 + k * .12, y + s * .32, SZ + .24), (SX - .21 + k * .12, y + s * .43, SZ + .3), .025, 'dark', n(10, 5))
    if hi:
        bolts(T, [(SX + x, y + s * .356, SZ + .06) for x in (-.3, -.1, .1, .25)], (0, s, 0), 'metal', .012, .01)
        bolts(T, [(SX - .3 + k * .2, y + b, SZ + .342) for k in range(3) for b in (-.25, .25)], (0, 0, 1), 'metal', .012, .01)
        T.merge(box((.22, .22, .015), .004), M((SX - .22, y + s * .08, SZ + .345)), 'dark')

def model(lvl):
    hi = lvl == 'hi'
    hull = Part('hull', lvl); tur = Part('turret', lvl); gl = Part('glass', lvl)
    hull_body(hull, hi); hull_detail(hull, hi); turret(tur, hi); glass_part(gl, hi)
    gL = Part('gunL', lvl); gR = Part('gunR', lvl); gun(gL, GY, hi); gun(gR, -GY, hi)
    tsL = Part('tsL', lvl); tsR = Part('tsR', lvl); sturret(tsL, 1, hi); sturret(tsR, -1, hi)
    sg = {}
    for nm, s, g in (('gsL1', 1, 1), ('gsL2', 1, -1), ('gsR1', -1, 1), ('gsR2', -1, -1)):
        P = Part(nm, lvl); gun(P, s * SY + g * SGY, hi, SGX0, SGZ, SGL, SGR); sg[nm] = P
    return [hull, tur, gL, gR, tsL, tsR, sg['gsL1'], sg['gsL2'], sg['gsR1'], sg['gsR2'], gl]

TWINS = {}
LODS = {'hullL': (['hull', 'tsL', 'tsR', 'gsL1', 'gsL2', 'gsR1', 'gsR2'], .3), 'turretL': (['turret', 'gunL', 'gunR'], .4)}
EXPORT = ['hull', 'turret', 'gunL', 'gunR', 'tsL', 'tsR', 'gsL1', 'gsL2', 'gsR1', 'gsR2', 'glass']

def rig():
    mz = lambda x, y, z: gpos((x, y, z))
    return {'pivot': gpos((TX, 0, TZ)),
            'guns': ['gunL', 'gunR', 'gsL1', 'gsL2', 'gsR1', 'gsR2'], 'gunTur': [0, 0, 1, 1, 2, 2],
            'muz': [mz(GX0 + GL + .03, GY, GZ), mz(GX0 + GL + .03, -GY, GZ),
                    mz(SGX0 + SGL + .03, SY + SGY, SGZ), mz(SGX0 + SGL + .03, SY - SGY, SGZ),
                    mz(SGX0 + SGL + .03, -SY + SGY, SGZ), mz(SGX0 + SGL + .03, -SY - SGY, SGZ)],
            # the sponson turrets: [part, slewing axis, the middle of its arc (game yaw: + is to port), half the arc]
            'xtur': [['tsL', gpos((SX, SY, SZ)), math.pi / 2, 1.95], ['tsR', gpos((SX, -SY, SZ)), -math.pi / 2, 1.95]],
            'exhaust': gpos((-5.3, 0, .5)), 'skirts': [], 'tracks': [], 'pods': [], 'recoil': .16, 'oneTex': True,
            'glass': 'glass', 'noFume': 1, 'naval': 1}
