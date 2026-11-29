# Dawgs Uprising: the Flamethrower Emplacement rebuilt (Andrew, 2026-11-28: "very similar to the pillbox look but the gun is a
# flamethrower on top instead of the current gun"). The Pillbox's tower exactly as pillbox.py builds it (footing, three armoured
# tiers, shutters, the lit viewport, the porch and door, the roof platform, the sandbag ring, barriers and razor wire), and on its
# roof the same armoured turret with the rotary cannon swapped for a flame projector:
#   a ball mount in the glacis; the projector's valve block, a finned cooling jacket round the barrel, a flared nozzle, the
#   igniter under it with its pilot light (glowing), a fuel line along the barrel;
#   two fuel tanks standing on the turret's back on a mounting plate (dark oxide red, hazard bands, valves on their domes) with a
#   pressure bottle between them, a manifold under them and two armoured hoses running along the turret's left flank to the mount.
# Parts for the game: hull (the tower, with the wire), turret (traverses, the tanks with it), gunL (the projector), glass (the
# viewport). Blender axes, metres: X forward (the firing side), Y left, Z up.
#   MOD=flamer2 AOS=32 python3 veh_bake.py 2048
from vk2lib import *
import vk2lib as V
import pillbox as PB
from pillbox import PIV_Z, GZ, ZDECK
import vehcommon as C
import bmesh

NAME = 'flamer'; PREFIX = 'fl_'
PAL = {'red': (.15, .028, .016)}                     # the fuel tanks' dark oxide red (also the tower's red cables, as on the Pillbox)
C.WEATHER.clear(); C.WEATHER.update(PB.WEATHER)       # the Pillbox's own weathering recipe, paint by paint
C.WEATHER['red'] = dict(rust=.55, chips=.9)           # the tanks chipped and rusted like the rest

TX, TY, TR = -1.36, .37, .29                          # the fuel tanks: x, either side of the middle, radius
TZ0, TZ1 = 8.42, 9.3                                  # their straight sides (clear of the deck's vent and hatch below)
MZ = (3.02, 0, GZ)                                    # the nozzle's mouth (the flame starts here)

def tank(P, y, hi):
    n = 32 if hi else 14
    prof = [(0, TZ0 - .07), (TR * .7, TZ0 - .06), (TR * .96, TZ0 - .02), (TR, TZ0 + .05), (TR, TZ1 - .06), (TR * .95, TZ1 + .04),
            (TR * .78, TZ1 + .12), (TR * .45, TZ1 + .17), (0, TZ1 + .18)]
    if not hi: prof = [prof[0], prof[1], prof[3], prof[4], prof[6], prof[8]]
    P.merge(lathe(prof, n), M((TX, y, 0)), 'red')
    P.merge(cyl(TR + .012, .075, n), M((TX, y, TZ1 - .2)), 'hazard')                       # hazard band
    for z in (TZ0 + .22, (TZ0 + TZ1) / 2): P.merge(cyl(TR + .016, .045, n), M((TX, y, z)), 'dark')   # straps
    P.merge(cyl(.05, .1, 12 if hi else 6), M((TX, y, TZ1 + .22)), 'steel')                  # valve
    P.merge(cyl(.09, .022, 16 if hi else 8), M((TX, y, TZ1 + .27)), 'steel')                # its handwheel
    if hi:
        for a in range(4):
            q = math.pi / 2 * a; tube(P, (TX, y, TZ1 + .27), (TX + math.cos(q) * .085, y + math.sin(q) * .085, TZ1 + .27), .008, 'steel', 6)
        bolts(P, [(TX + TR + .016, y + d, z) for z in (TZ0 + .22, (TZ0 + TZ1) / 2) for d in (-.04, .04)], (1, 0, 0), 'metal', .012, .01)

def hose(P, pts, r, mat, hi, k=None):
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]): tube(P, a, b, r, mat, k or (10 if hi else 6))
    if hi:
        for p in pts[1:-1]: P.merge(sphere(r * 1.02, 10, 6), M(p), mat)                     # smooth joints

def flame_turret(tur, hi):
    n = lambda a, b: a if hi else b
    tur.merge(cyl(1.0, .12, n(40, 18)), M((0, 0, PIV_Z + .06)), 'steel')
    tur.merge(slab(-1.05, 1.0, -.86, .86, 8.1, 9.3, .15, .5, .2, .03 if hi else 0, 2), M(), 'tarmour')
    tur.merge(sphere(.36, n(28, 12), n(18, 8)), M((.7, 0, GZ)), 'dark')                       # ball mount
    tur.merge(cyl(.43, .1, n(32, 14)), M((.69, 0, GZ), (0, math.pi / 2 - .39, 0)), 'dark')      # its collar, flush with the glacis
    tur.merge(box((.44, .96, .1), .015 if hi else 0), M((.74, 0, 9.2), (0, .32, 0)), 'dark')   # visor over it
    tur.merge(box((1.25, .08, .62), .015 if hi else 0), M((-.1, -.94, 8.55), (-.18, 0, 0)), 'tarmour')   # side skirt (right)
    tur.merge(box((.55, .44, .32), .02 if hi else 0), M((.12, -.32, 9.45)), 'dark')           # sensor head
    for y, r in ((-.24, .08), (-.4, .05)): tur.merge(cyl(r, .06, n(14, 8)), M((.41, y, 9.47), (0, math.pi / 2, 0)), 'taillamp')
    tur.merge(cyl(.22, .08, n(18, 10)), M((-.1, .36, 9.33)), 'dark')                           # periscope hatch
    tur.merge(box((.55, 1.05, .03), 0), M((-.45, 0, 9.31)), 'team')                            # army colour on the roof
    tur.merge(cyl(.06, .1, 8), M((-.72, .5, 9.34)), 'dark'); tube(tur, (-.72, .5, 9.35), (-.72, .5, 10.46), .018, 'black', 6)   # antenna
    tur.merge(sphere(.035, 8, 6), M((-.72, .5, 10.47)), 'black')
    # ---- the fuel: two tanks on a mounting plate on the turret's back, a pressure bottle between them, a manifold, the hoses
    tur.merge(box((.16, 1.24, .96), .015 if hi else 0), M((-1.06, 0, 8.84)), 'dark')            # mounting plate
    for z in (TZ0 + .22, (TZ0 + TZ1) / 2):                                                       # the straps' brackets on it
        for s in (1, -1): tur.merge(box((.22, .08, .06), .006 if hi else 0), M((-1.14, s * (TY - .2), z)), 'dark')
    for s in (1, -1): tank(tur, s * TY, hi)
    tur.merge(cyl(.095, .86, n(18, 8)), M((TX - .14, 0, 8.72)), 'steel')                       # pressure bottle
    tur.merge(sphere(.095, n(18, 8), n(10, 5)), M((TX - .14, 0, 9.15)), 'steel')
    tur.merge(cyl(.04, .1, 8), M((TX - .14, 0, 9.27)), 'dark')                                 # its regulator
    tur.merge(box((.08, .1, .08), .006 if hi else 0), M((TX - .14, 0, 9.35)), 'dark')
    hose(tur, [(TX + .1, -TY - .05, 8.3), (TX + .1, TY + .2, 8.3)], .042, 'steel', hi)   # manifold
    for s in (1, -1): hose(tur, [(TX + .1, s * TY, 8.3), (TX + .1, s * TY, TZ0 - .03)], .03, 'steel', hi)
    A = [(TX + .1, TY + .2, 8.3), (-1.0, .97, 8.3), (-.4, 1.01, 8.34), (.15, 1.0, 8.38), (.5, .84, 8.52), (.62, .5, 8.72)]
    hose(tur, A, .06, 'black', hi)                                                              # the main fuel hose
    hose(tur, [(TX + .2, TY + .1, TZ0 + .1), (-1.0, .93, 8.46), (-.4, .97, 8.5), (.15, .96, 8.53), (.46, .8, 8.66), (.56, .46, 8.86)], .036, 'black', hi)   # pressure line
    for x in (-.55, .05): tur.merge(box((.1, .14, .3), .008 if hi else 0), M((x, .94, 8.42)), 'dark')   # hose clamps
    if hi:
        bolts(tur, [(x, .86 - .02, 8.25) for x in (-.8, -.4, 0, .4)], (0, 1, 0)); bolts(tur, [(x, -.99, 8.75) for x in (-.6, -.2, .2)], (0, -1, 0))
        bolts(tur, [(-1.15, y, z) for y in (-.5, .5) for z in (8.38, 9.18)], (-1, 0, 0))

def flame_gun(gun, hi):
    n = lambda a, b: a if hi else b
    X = (0, math.pi / 2, 0)
    gun.merge(box((.36, .3, .3), .02 if hi else 0), M((1.12, 0, GZ)), 'dark')                  # valve block
    gun.merge(cyl(.035, .1, 8), M((1.12, 0, GZ + .2)), 'steel'); gun.merge(cyl(.075, .022, n(16, 8)), M((1.12, 0, GZ + .26)), 'red')   # its valve
    gun.merge(cyl(.085, 1.58, n(18, 10)), M((2.08, 0, GZ), X), 'black')                       # barrel, 1.29 .. 2.87
    gun.merge(cyl(.15, 1.0, n(24, 12)), M((1.9, 0, GZ), X), 'dark')                           # cooling jacket, 1.4 .. 2.4
    for x in (1.4, 2.4): gun.merge(cyl(.18, .06, n(24, 12)), M((x, 0, GZ), X), 'steel')     # its end collars
    if hi:
        for i in range(10): gun.merge(cyl(.172, .022, 24), M((1.49 + i * .1, 0, GZ), X), 'dark')   # fins
    gun.merge(cyl(.095, .2, n(20, 10), r2=.15), M((2.92, 0, GZ), X), 'steel')                 # flared nozzle
    gun.merge(cyl(.112, .01, n(20, 10)), M((MZ[0] - .004, 0, GZ), X), 'black')                 # its mouth
    gun.merge(box((.08, .07, .16), .006 if hi else 0), M((2.62, 0, GZ - .14)), 'dark')        # igniter bracket
    tube(gun, (2.46, 0, GZ - .2), (2.86, 0, GZ - .2), .042, 'steel', n(12, 6))                 # igniter
    gun.merge(cyl(.03, .07, n(10, 6), r2=.012), M((2.9, 0, GZ - .2), X), 'lamp')              # its pilot light
    hose(gun, [(1.24, .12, GZ - .1), (1.3, .2, GZ - .02), (2.45, .2, GZ - .02), (2.6, .1, GZ - .06)], .022, 'black', hi, n(8, 4))   # fuel line
    tube(gun, (1.3, -.06, GZ - .19), (2.46, -.02, GZ - .2), .014, 'black', n(6, 3))            # igniter lead

def model(lvl):
    hi = lvl == 'hi'
    hull, tur, gun, gl, wire = PB.pillbox(lvl)                  # the Pillbox, as built ...
    tur.bm.free(); gun.bm.free()                                # ... less its turret and rotary cannon
    tur = Part('turret', lvl); gun = Part('gunL', lvl)
    flame_turret(tur, hi); flame_gun(gun, hi)
    return [hull, tur, gun, gl, wire]

TWINS = {}
PATCH = {'wire': (.989, .002, .009)}                            # the razor wire: a tiny shared corner of the atlas (as the Pillbox's)
JOIN = {'hull': ['hull', 'wire']}                               # ... and it goes out with the hull
LODS = {'hullL': (['hull'], .4), 'turretL': (['turret', 'gunL'], .6)}
EXPORT = ['turret', 'gunL', 'glass']

def rig():
    return {'pivot': gpos((0, 0, PIV_Z)), 'muz': [gpos(MZ)], 'guns': ['gunL'], 'exhaust': gpos((-1.5, .1, ZDECK + .4)),
            'skirts': [], 'tracks': [], 'pods': [], 'recoil': 0, 'oneTex': True, 'fixHull': 1, 'glass': 'glass', 'static': 1, 'scK': .8333}
