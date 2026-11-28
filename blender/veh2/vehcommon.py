# Dawgs Uprising: shared pieces for the Blender-modelled vehicles (after the Heavy AA, sam2.py): weathered paint copies under a
# prefix, the cross-country wheel, a coil spring, a gun barrel with its muzzle brake.
from vk2lib import *
import vk2lib as V
import sam2

WEATHER = {'paint': dict(rust=.6, chips=1.0), 'dark': dict(rust=.45, chips=.6), 'plate': dict(rust=.4, chips=.8), 'team': dict(rust=.4, chips=.8),
           'olive': dict(rust=.25, chips=.5), 'steel': dict(rust=.55, chips=0), 'hazard': dict(rust=.3, chips=1.0), 'mesh': dict(rust=.5, chips=0),
           'black': dict(rust=.2, chips=.3), 'red': dict(rust=.3, chips=.9), 'metal': dict(rust=.35, chips=0), 'tan': dict(rust=.45, chips=1.0)}

def prep_mats(prefix, pal):
    for n in V.MATS:
        old = bpy.data.materials.get(prefix + n)
        if old: bpy.data.materials.remove(old)
        m = V.mat_get(n).copy(); m.name = prefix + n
        for r in [x for x in m.node_tree.nodes if x.type == 'RGB'][:1]: r.outputs[0].default_value = (*pal.get(n, V.PAL[n][0]), 1)
        V.xmat(prefix + n, sam2.weather(m, **WEATHER.get(n, {'plain': True})))

def remap(prefix, objs):
    tab = {V.MI[n]: V.MI[prefix + n] for n in V.MATS}
    for o in objs:
        for p in o.data.polygons: p.material_index = tab.get(p.material_index, p.material_index)

def wheel(P, c, hi, r, w, nuts=8, lugk=28):
    """a cross-country tyre (chunky staggered lugs) on a dished olive rim with a hub cap and lug nuts, outer face away from the body"""
    n = 40 if hi else 16; so = 1 if c[1] >= 0 else -1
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
        for i in range(lugk):
            a = i / lugk * math.tau
            for side in (-1, 1):
                off = .5 / lugk * math.tau if side < 0 else 0
                m = Matrix.Translation(Vector(c)) @ Matrix.Rotation(a + off, 4, 'Y')
                P.merge(box((r * .19, w * .36, r * .07), .006, 2), m @ Matrix.Translation((0, side * w * .2, r - .002)) @ Matrix.Rotation(side * .32, 4, 'X') @ Matrix.Rotation(side * .35, 4, 'Z'), 'rubber')
                P.merge(box((r * .15, w * .15, r * .075), .006, 2), m @ Matrix.Translation((0, side * w * .44, r * .955)) @ Matrix.Rotation(side * .6, 4, 'X'), 'rubber')
        for i in range(nuts):
            a = (i + .5) / nuts * math.tau; bolts(P, [Vector(c) + Vector((math.cos(a) * ri * .69, so * w * .345, math.sin(a) * ri * .69))], (0, so, 0), 'metal', r * .045, r * .055)
        for i in range(6):
            a = i / 6 * math.tau; bolts(P, [Vector(c) + Vector((math.cos(a) * ri * .28, so * w * .47, math.sin(a) * ri * .28))], (0, so, 0), 'metal', r * .025, r * .028)
        for i in range(36):
            a = i / 36 * math.tau
            P.merge(box((r * .07, .006, r * .028), .002), Matrix.Translation(Vector(c) + Vector((math.cos(a) * r * .78, so * (w / 2 + .002), math.sin(a) * r * .78))) @ Matrix.Rotation(-a, 4, 'Y'), 'rubber')

def spring(P, a, b, r, rw, turns, hi, mat='steel'):
    """a coil spring from a to b (coil radius r, wire radius rw); the game model gets a ribbed cylinder"""
    a, b = Vector(a), Vector(b); ax = b - a; L = ax.length; m_, _ = M_along(a, b)
    if hi:
        k = turns * 14; pts = [m_ @ Vector((math.cos(i / 14 * math.tau) * r, math.sin(i / 14 * math.tau) * r, i / k * L)) for i in range(k + 1)]
        for p, q in zip(pts, pts[1:]): tube(P, p, q, rw, mat, 6)
    else:
        P.merge(cyl(r + rw * .6, L, 10), m_ @ Matrix.Translation((0, 0, L / 2)), mat)

def barrel(P, base, L, r, hi, Mx=None, mat='dark', brake=True):
    """a cannon barrel along +X from base: a jacket, the tube, a slotted muzzle brake"""
    Mx = Mx or Matrix(); x0, y, z = base; n = 16 if hi else 8
    P.merge(cyl(r * 1.9, L * .22, n, bev=.004 if hi else 0), Mx @ M((x0 + L * .11, y, z), (0, math.pi / 2, 0)), mat)              # jacket
    P.merge(cyl(r, L * .78, n), Mx @ M((x0 + L * .22 + L * .39, y, z), (0, math.pi / 2, 0)), mat)                             # tube
    if hi:
        for k in range(3): P.merge(cyl(r * 1.35, .02, n), Mx @ M((x0 + L * (.3 + k * .14), y, z), (0, math.pi / 2, 0)), 'steel')   # bands
    if brake:
        P.merge(cyl(r * 1.55, L * .09, n, bev=.003 if hi else 0), Mx @ M((x0 + L * .955, y, z), (0, math.pi / 2, 0)), 'black')
        if hi:
            for k in range(3): P.merge(box((L * .015, r * 3.3, r * .6), .002), Mx @ M((x0 + L * (.93 + k * .022), y, z)), 'dark')   # slots
