# The Technical: an armoured 4x4 with a pintle-mounted heavy MG and its gunner, same layout as the game's v2 model
# (wheels r .46 at x +-1.08, body 3.3 m, gun pedestal at x -.95). Blender axes, metres; exported x .95 like the old model.
from vk2lib import *
from vk2lib import _bev

K_EXPORT = .95
PIVOT = (-1.02, 0.0)      # (Andrew) the mount turns round the gunner, Warthog-style: he stands on the ring at its centre
WHEELS = {'wFL': (1.08, .80), 'wFR': (1.08, -.80), 'wRL': (-1.08, .80), 'wRR': (-1.08, -.80)}   # (x, y) ; y + = left
WR, WW, WZ = .46, .36, .42
MUZ = (.34, 0, 1.69)
DZ = .3          # (Andrew) the whole mount sits 30 cm higher so the gun clears the cab roof all the way round

def tech(lvl):
    hi = lvl == 'hi'; S = 3 if hi else 1; B = .028
    hull = Part('hull', lvl); tur = Part('turret', lvl); gun = Part('gun', lvl)
    # ---- chassis
    for y in (.42, -.42): hull.merge(box((3.2, .1, .16), .01, S), M((0, y, .5)), 'dark')
    for x in (1.08, -1.08):
        hull.merge(cyl(.07, 1.36, 10), M((x, 0, WZ), (math.pi / 2, 0, 0)), 'dark')            # axle
        hull.merge(sphere(.16, 12, 8), M((x, 0, WZ), scale=(1, .8, .8)), 'dark')             # differential
        for y in (.55, -.55):                                                                 # coil-over shock
            tube(hull, (x - .12, y, WZ + .02), (x - .24, y * .92, .86), .035, 'steel')
            if hi:
                for i in range(7):
                    p = Vector((x - .12, y, WZ + .02)).lerp(Vector((x - .24, y * .92, .86)), .2 + i * .09)
                    hull.merge(cyl(.06, .018, 10), M(p, (0, -.25, 0)), 'red' if i % 2 else 'dark')
    hull.merge(slab(.9, 1.75, -.55, .55, .32, .46, 0, .12, 0, .01, S), M(), 'dark')          # skid plate
    # ---- lower tub + rear bed walls
    hull.merge(slab(-1.62, 1.5, -.74, .74, .55, 1.0, 0, 0, 0, B, S), M(), 'paint')
    hull.merge(slab(1.45, 1.66, -.72, .72, .58, 1.0, 0, .08, 0, B, S), M(), 'paint')          # nose
    # hood (sloping to the nose) with a raised armoured bulge
    hull.merge(slab(.42, 1.64, -.72, .72, 1.0, 1.2, 0, .12, .04, B, S), M(), 'paint')
    hull.merge(slab(.6, 1.42, -.34, .34, 1.19, 1.27, .06, .1, .06, .015, S), M(), 'paint')
    hull.merge(slab(.75, 1.32, -.24, .24, 1.265, 1.275, 0, 0, 0, 0, 1), M(), 'dark')          # louvre well
    if hi:
        for i in range(9): hull.merge(box((.035, .44, .03), .005), M((.8 + i * .062, 0, 1.27), (0, -.6, 0)), 'dark')
        bolts(hull, line((.62, .32, 1.24), (1.4, .32, 1.24), 7) + line((.62, -.32, 1.24), (1.4, -.32, 1.24), 7), (0, 0, 1))
    # army band across the hood
    hull.merge(slab(1.0, 1.16, -.725, .725, 1.0, 1.205, 0, 0, .04, .006, 1), M(), 'team')
    # fender flares over the wheels (angular, bolted)
    for x in (1.08, -1.08):
        for s in (1, -1):
            P = [(x - .62, s * .7, .95), (x + .62, s * .7, .95), (x + .62, s * .98, .92), (x - .62, s * .98, .92),
                 (x - .5, s * .7, 1.04), (x + .5, s * .7, 1.04), (x + .46, s * .97, 1.0), (x - .46, s * .97, 1.0)]
            if s < 0: P = [P[1], P[0], P[3], P[2], P[5], P[4], P[7], P[6]]
            bm = hexa(P); _bev(bm, .012, S); hull.merge(bm, M(), 'paint')
            for dx in (-1, 1):   # the flare's angled ends down toward the axle line
                P2 = [(x + dx * .62, s * .7, .95), (x + dx * .7, s * .7, .72), (x + dx * .7, s * .96, .72), (x + dx * .62, s * .98, .92)]
                bm = bmesh.new(); vv = [bm.verts.new(p) for p in P2]
                bm.faces.new(vv); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.03); hull.merge(bm, M(), 'paint')
            if hi: bolts(hull, line((x - .5, s * .975, .965), (x + .5, s * .975, .965), 6), (0, s, 0))
    # ---- cab: armoured, a sloped windscreen, slit side windows
    hull.merge(slab(-.38, .5, -.72, .72, 1.0, 1.62, .04, .32, .07, B, S), M(), 'paint')
    hull.merge(slab(.12, .42, -.6, .6, 1.2, 1.52, 0, .2, .04, .006, 1), M((.035, 0, 0)), 'glass')        # windscreen
    hull.merge(box((.03, 1.2, .04), .005), M((.33, 0, 1.36), (0, -.95, 0)), 'dark')                       # windscreen frame bar
    for s in (1, -1):
        hull.merge(box((.42, .02, .1), .004), M((.0, s * .705, 1.4)), 'glass')                               # side slit
        hull.merge(box((.6, .025, .46), .01, S), M((-.02, s * .735, 1.18)), 'paint')                        # door
        hull.merge(box((.1, .03, .03), .005), M((-.2, s * .755, 1.25)), 'metal')                            # handle
        hull.merge(box((.6, .028, .09), .004), M((-.02, s * .742, 1.06)), 'team')                           # army band on the door
        tube(hull, (.46, s * .7, 1.42), (.56, s * .9, 1.48), .015, 'dark'); hull.merge(box((.04, .1, .14), .01), M((.56, s * .93, 1.48)), 'dark')   # mirror
        if hi:
            for z in (1.0, 1.32): hull.merge(cyl(.022, .1, 8), M((.28, s * .755, z), (0, 0, 0)), 'dark')   # hinges
    hull.merge(slab(-.4, .2, -.62, .62, 1.62, 1.66, 0, .05, .05, .01, S), M(), 'paint')                     # roof plate
    hull.merge(box((.18, .5, .06), .01), M((.0, 0, 1.69)), 'dark'); hull.merge(box((.12, .44, .04), .005), M((.0, 0, 1.705)), 'lamp')   # roof light bar
    # ---- rear bed: floor, side walls, tailgate, stowage, spare wheel
    hull.merge(box((1.24, 1.34, .06), .01, S), M((-1.0, 0, .84)), 'dark')
    if hi:
        for y in [i * .12 - .6 for i in range(11)]: hull.merge(box((1.2, .03, .02), .005), M((-1.0, y, .88)), 'steel')
    for s in (1, -1):
        hull.merge(slab(-1.62, -.38, s * .64 - .04, s * .64 + .04, .84, 1.2, 0, 0, 0, .012, S) if s > 0 else slab(-1.62, -.38, s * .64 - .04, s * .64 + .04, .84, 1.2, 0, 0, 0, .012, S), M(), 'paint')
        hull.merge(box((1.2, .03, .06), .005), M((-1.0, s * .69, 1.12)), 'team')                             # army band on the bed rail
        for i in range(2): hull.merge(box((.18, .1, .3), .015, S), M((-1.45 + i * .22, s * .52, 1.0)), 'paint')   # jerrycans
        if hi:
            for i in range(2): hull.merge(box((.06, .02, .03), .004), M((-1.45 + i * .22, s * .52, 1.165)), 'metal')
    hull.merge(box((.06, 1.36, .36), .012, S), M((-1.6, 0, 1.02)), 'paint')                                  # tailgate
    hull.objs = None
    # ---- front bumper, bull bar, winch, lamps; rear lamps and hitch
    hull.merge(box((.18, 1.56, .22), .02, S), M((1.72, 0, .66)), 'dark')
    hull.merge(cyl(.09, .5, 12), M((1.78, 0, .72), (math.pi / 2, 0, 0)), 'steel')                          # winch drum
    for s in (1, -1):
        tube(hull, (1.8, s * .62, .62), (1.84, s * .55, 1.02), .03, 'steel'); tube(hull, (1.84, s * .55, 1.02), (1.84, -s * .1, 1.02), .03, 'steel')
        tube(hull, (1.8, s * .3, .62), (1.84, s * .3, 1.02), .025, 'steel')
        hull.merge(cyl(.075, .1, 14), M((1.66, s * .52, 1.06), (0, math.pi / 2, 0)), 'dark')               # headlight housing
        hull.merge(cyl(.058, .02, 14), M((1.715, s * .52, 1.06), (0, math.pi / 2, 0)), 'lamp')
        hull.merge(box((.03, .14, .07), .005), M((-1.635, s * .55, 1.0)), 'taillamp')
        hull.merge(box((.08, .06, .1), .01), M((1.82, s * .7, .6)), 'red')                                    # tow shackles
        if hi:
            for k in range(3): tube(hull, (1.71, s * .52 + (k - 1) * .045, 1.0), (1.71, s * .52 + (k - 1) * .045, 1.12), .006, 'dark', 6)
    hull.merge(box((.2, .1, .08), .01), M((-1.72, 0, .62)), 'dark')                                         # hitch
    # antenna + exhaust stack
    hull.merge(cyl(.03, .08, 8), M((-.3, -.66, 1.66)), 'dark'); tube(hull, (-.3, -.66, 1.7), (-.36, -.68, 2.55), .008, 'dark', 6)
    tube(hull, (.3, .75, .9), (.3, .76, 1.5), .04, 'black', 10)
    if hi:   # panel seams + bolt rows on the tub
        for s in (1, -1):
            for x in (-.38, .42, 1.0): hull.merge(box((.012, .012, .42), .002), M((x, s * .742, .78)), 'paint')
            bolts(hull, line((-1.55, s * .742, .62), (1.4, s * .742, .62), 16), (0, s, 0))
    # ---- wheels (each its own part: they bounce on their springs in the game)
    wheels = []
    for n, (x, y) in WHEELS.items():
        w = Part(n, lvl); tyre(w, (x, y, WZ), WR, WW, hi, lugs=8); wheels.append(w)
    # ---- the gun ring (turret group), Warthog-style: a turntable in the bed with the gunner standing at its centre and the gun
    #      on a curved arm in front of him, so the gun swings round him and he turns with it
    px, py = PIVOT; RZ = .87 + DZ                                      # the ring deck (the gunner's feet)
    tur.merge(cyl(.5, .05, 32 if hi else 18), M((px, py, .9)), 'dark')                                       # race ring on the bed
    tur.merge(cyl(.46, DZ - .03, 32 if hi else 18), M((px, py, .9 + DZ / 2)), 'paint')                      # turntable drum
    tur.merge(cyl(.47, .03, 32 if hi else 18), M((px, py, RZ)), 'steel')                                      # deck plate
    if hi:
        bolts(tur, [(px + .43 * math.cos(a), py + .43 * math.sin(a), RZ + .016) for a in [k * math.tau / 16 for k in range(16)]], (0, 0, 1))
        for k in range(9): tur.merge(box((.012, .7, .01), .002), M((px - .32 + k * .08, py, RZ + .02)), 'dark')   # tread grating
    tur.merge(box((.5, .03, .06), .005), M((px, py + .47, .9 + DZ * .55)), 'team'); tur.merge(box((.5, .03, .06), .005), M((px, py - .47, .9 + DZ * .55)), 'team')
    # the arm: from the front of the ring up and over to the gun cradle in front of the gunner
    ax = px + .5; gz = 1.69 + DZ
    for k, (a0, a1) in enumerate([((px + .36, 0, RZ), (px + .5, 0, RZ + .42)), ((px + .5, 0, RZ + .42), (px + .52, 0, gz - .1))]):
        tube(tur, a0, a1, .055 if k == 0 else .048, 'paint', 12)
    tur.merge(slab(px + .3, px + .46, -.1, .1, RZ, RZ + .14, 0, .06, .03, .01, S), M(), 'paint')              # arm foot
    tur.merge(cyl(.07, .06, 14), M((ax + .02, 0, gz - .1)), 'dark')
    tur.merge(box((.22, .22, .06), .01, S), M((ax + .05, 0, gz - .06)), 'dark')                               # cradle
    for s_ in (1, -1): tur.merge(box((.12, .03, .14), .01), M((ax + .05, s_ * .1, gz)), 'dark')
    # gun shield on the arm, angled, army band along its top, a vision slit
    sx = ax + .2
    bm = hexa([(sx - .02, -.4, gz - .3), (sx + .02, -.4, gz - .3), (sx + .02, .4, gz - .3), (sx - .02, .4, gz - .3), (sx + .04, -.36, gz + .26), (sx + .08, -.36, gz + .26), (sx + .08, .36, gz + .26), (sx + .04, .36, gz + .26)])
    _bev(bm, .008, S); tur.merge(bm, M(), 'paint')
    for s_ in (1, -1):
        bm = hexa([(sx - .02, s_ * .4, gz - .3), (sx + .02, s_ * .4, gz - .3), (sx - .09, s_ * .58, gz - .3), (sx - .13, s_ * .56, gz - .3), (sx + .04, s_ * .36, gz + .21), (sx + .08, s_ * .36, gz + .21), (sx - .04, s_ * .52, gz + .19), (sx - .08, s_ * .5, gz + .19)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _bev(bm, .006, S); tur.merge(bm, M(), 'paint')
    tur.merge(box((.05, .74, .07), .004), M((sx + .07, 0, gz + .19), (0, -.07, 0)), 'team')
    tur.merge(box((.05, .16, .035), .003), M((sx + .055, .12, gz + .05)), 'black')
    if hi: bolts(tur, line((sx + .03, -.32, gz - .24), (sx + .03, .32, gz - .24), 6) + line((sx + .06, -.3, gz + .12), (sx + .06, .3, gz + .12), 6), (1, 0, 0))
    tur.merge(box((.22, .14, .16), .012, S), M((ax + .02, .2, gz - .07)), 'paint')                          # ammo can
    if hi: tur.merge(box((.05, .02, .02), .003), M((ax + .02, .2, gz + .02)), 'metal')
    # the gunner, at the ring's centre, hands on the spade grips
    gx = px
    for s_ in (1, -1):
        tur.merge(box((.16, .09, .08), .02, S), M((gx + .02, s_ * .1, RZ + .05)), 'black')
        tube(tur, (gx, s_ * .1, RZ + .07), (gx + .03, s_ * .1, RZ + .33), .055, 'uniform', 10); tube(tur, (gx + .03, s_ * .1, RZ + .33), (gx, s_ * .09, RZ + .51), .065, 'uniform', 10)
    tur.merge(box((.2, .3, .16), .04, S), M((gx + .02, 0, RZ + .55)), 'uniform')
    tur.merge(slab(-.13, .13, -.17, .17, RZ + .59, RZ + .87, .03, .02, .03, .03, S), M((gx + .06, 0, 0)), 'paint')
    tur.merge(box((.16, .26, .12), .02, S), M((gx - .07, 0, RZ + .75)), 'canvas')
    for s_ in (1, -1):
        tur.merge(sphere(.075, 12, 8), M((gx + .06, s_ * .19, RZ + .83), scale=(1.1, .9, .75)), 'team')
        tube(tur, (gx + .06, s_ * .19, RZ + .81), (gx + .24, s_ * .16, RZ + .73), .04, 'uniform', 8)
        tube(tur, (gx + .24, s_ * .16, RZ + .73), (ax - .2, s_ * .07, gz - .02), .035, 'uniform', 8)
        tur.merge(sphere(.04, 10, 6), M((ax - .2, s_ * .07, gz - .02)), 'black')
    tur.merge(cyl(.04, .06, 10), M((gx + .07, 0, RZ + .9)), 'uniform')
    tur.merge(sphere(.1, 16, 10), M((gx + .08, 0, RZ + .98), scale=(1.15, 1, .95)), 'paint')
    tur.merge(cyl(.115, .025, 16), M((gx + .07, 0, RZ + .94), scale=(1.15, 1, 1)), 'paint')
    tur.merge(box((.04, .15, .035), .01), M((gx + .19, 0, RZ + .96)), 'lamp')
    tur.merge(box((.05, .21, .03), .005), M((gx + .08, 0, RZ + 1.02)), 'team')
    # ---- the gun (its own part: it recoils): receiver, cooling jacket, barrel, muzzle brake, spade grips, feed
    gun.merge(box((.34, .12, .13), .012, S), M((ax - .02, 0, gz)), 'dark')
    gun.merge(box((.2, .1, .03), .006), M((ax - .02, 0, gz + .075)), 'steel')
    gun.merge(cyl(.05, .62, 14), M((ax + .45, 0, gz), (0, math.pi / 2, 0)), 'dark')
    if hi:
        for k in range(8): gun.merge(cyl(.054, .025, 14), M((ax + .2 + k * .07, 0, gz), (0, math.pi / 2, 0)), 'steel')
    gun.merge(cyl(.022, .36, 10), M((ax + .9, 0, gz), (0, math.pi / 2, 0)), 'dark')
    gun.merge(cyl(.034, .09, 10), M((ax + 1.1, 0, gz), (0, math.pi / 2, 0)), 'dark')
    for s_ in (1, -1): gun.merge(box((.1, .03, .03), .006), M((ax - .22, s_ * .06, gz - .02), (0, .4, 0)), 'black')
    gun.merge(box((.06, .08, .04), .006), M((ax + .02, .09, gz + .02)), 'metal')
    if hi:
        for k in range(6): gun.merge(cyl(.012, .05, 6), M((ax + .02, .14 + k * .018, gz + .03 - k * .012), (math.pi / 2, 0, 0)), 'metal')
    return [hull] + wheels + [tur, gun]

def rig():
    k = K_EXPORT; px, py = PIVOT
    return {'pivot': gpos((px, py, 1.5), k), 'muz': [gpos((px + .5 + 1.16, 0, 1.69 + DZ), k)], 'exhaust': gpos((.3, .76, 1.5), k), 'skirts': [],
            'tracks': [gpos((x, y, 0), k)[0::2] for (x, y) in WHEELS.values()], 'recoil': .06, 'guns': ['gun'], 'pods': [],
            'wheels': [[n, gpos((x, y, WZ), k)] for n, (x, y) in WHEELS.items()]}
