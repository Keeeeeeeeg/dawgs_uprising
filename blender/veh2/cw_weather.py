# Dawgs Uprising: weathers the great city wall's baked colour (Andrew's notes: "fixes the flat grey read at RTS zoom"): matte light /
# mid-grey concrete with board-form variation, rain streaks running down the walls (strongest under the collar and ledges), darker
# dirt and moss grime along the bottom 15-20 % where it meets the ground, against darker brushed gunmetal with crisp worn edges.
#   python3 cw_weather.py <out dir> <key>
# Reads <key>_c.png (the clean colour, kept as <key>_c_clean.png), _ao, the bake's ingredients (_w: rust/chips/stain | plain .5 =
# concrete; _z: blotch, fine, streak noises; _z2: fade, dirt, streak-patch; _on: face normals) and <key>.json (the game model: each
# texel's height above the ground is rasterised from its triangles). Writes <key>_c.png, then grows every map past its islands.
import sys, os, json, base64, shutil
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

D = sys.argv[1]; K = sys.argv[2]
def png(n, mode='RGB'): return np.asarray(Image.open(os.path.join(D, '%s_%s.png' % (K, n))).convert(mode), np.float32) / 255
def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(f, a, b): f = f[..., None] if np.ndim(f) == 2 else f; return a * (1 - f) + np.asarray(b, np.float32) * f

clean_p = os.path.join(D, K + '_c_clean.png')
if not os.path.exists(clean_p) or os.path.getmtime(os.path.join(D, K + '_c.png')) > os.path.getmtime(clean_p) + 1:
    shutil.copy(os.path.join(D, K + '_c.png'), clean_p)
c = lin(np.asarray(Image.open(clean_p).convert('RGB'), np.float32) / 255); R = c.shape[0]
def up(a):
    if a.shape[0] == R: return a
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((R, R), Image.BILINEAR), np.float32) / 255
ao = up(png('ao')[..., 0]); w = up(png('w')); z = up(png('z')); z2 = up(png('z2')); on = up(png('on')) * 2 - 1

# ---- coverage, texel density, and each texel's height (barycentric over the game model's triangles)
J = json.load(open(os.path.join(D, K + '.json')))
cov = Image.new('L', (R, R), 0); dr = ImageDraw.Draw(cov); ratios = []
H = np.full((R, R), np.nan, np.float32)
for name, part in J['parts'].items():
    p = np.frombuffer(base64.b64decode(part['p']), '<i2').reshape(-1, 3, 3) / 1000.0
    u = np.frombuffer(base64.b64decode(part['uv']), '<u2').reshape(-1, 3, 2) / 65535.0
    for P, U in zip(p, u):
        q = [(x * R, (1 - y) * R) for x, y in U]; dr.polygon(q, fill=255)
        a3 = np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0])) / 2
        d1, d2 = U[1] - U[0], U[2] - U[0]; a2 = abs(d1[0] * d2[1] - d1[1] * d2[0]) / 2 * R * R
        if a3 > 1e-4 and a2 > 1: ratios.append(np.sqrt(a2 / a3))
        qx = np.array([t[0] for t in q]); qy = np.array([t[1] for t in q])
        x0, x1 = max(0, int(qx.min())), min(R - 1, int(np.ceil(qx.max()))); y0, y1 = max(0, int(qy.min())), min(R - 1, int(np.ceil(qy.max())))
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        den = (qy[1] - qy[2]) * (qx[0] - qx[2]) + (qx[2] - qx[1]) * (qy[0] - qy[2])
        if abs(den) < 1e-9: continue
        l1 = ((qy[1] - qy[2]) * (gx - qx[2]) + (qx[2] - qx[1]) * (gy - qy[2])) / den
        l2 = ((qy[2] - qy[0]) * (gx - qx[2]) + (qx[0] - qx[2]) * (gy - qy[2])) / den; l3 = 1 - l1 - l2
        ins = (l1 >= -.02) & (l2 >= -.02) & (l3 >= -.02)
        hh = l1 * P[0, 1] + l2 * P[1, 1] + l3 * P[2, 1]
        sub = H[y0:y1 + 1, x0:x1 + 1]; sub[ins] = hh[ins]
cov = ndimage.binary_closing(np.asarray(cov) > 0, iterations=2); dens = float(np.median(ratios))
known = ~np.isnan(H); _, (iy0, ix0) = ndimage.distance_transform_edt(~known, return_indices=True); H = H[iy0, ix0]
# ---- edges (near an island's border or a crease), the noises spread out
d_border = ndimage.distance_transform_edt(cov); cr_ = np.zeros_like(cov)
for ax in (0, 1):
    nb_ = np.roll(on, -1, axis=ax); both = cov & np.roll(cov, -1, axis=ax); cr_ |= both & ((on * nb_).sum(-1) < .87)
dist_m = np.minimum(d_border, ndimage.distance_transform_edt(~cr_)) / dens
ep = np.clip(1 - dist_m / .05, 0, 1)
def norm(a):
    lo_, hi_ = np.percentile(a[cov], [3, 97]); return np.clip((a - lo_) / (hi_ - lo_), 0, 1)
nb, nf, ns = norm(z[..., 0]), norm(z[..., 1]), norm(z[..., 2]); fadeN, dirtN, sp = norm(z2[..., 0]), norm(z2[..., 1]), norm(z2[..., 2])
conc = np.abs(w[..., 2] - .5) < .2                                           # plain = concrete; the rest is steel
upn = np.clip(on[..., 2], -1, 1); vert = 1 - np.abs(upn)                       # (Blender axes: z up)

out = c.copy()
# concrete: board-form mottling, blotches, a little fade
mott = .8 + .3 * nf + .18 * (nb - .5)
out = np.where(conc[..., None], out * mott[..., None], out)
out = np.where(conc[..., None], mix(ss(fadeN, .6, .95) * .25, out, out * 1.12), out)
# rain streaks down the walls: strongest just under the collar (5.6 m) and the walk, thinning toward the ground
under = ss(H, 1.0, 5.4) * (1 - ss(H, 5.5, 5.62)) + .6 * ss(H, 7.4, 8.0)
streak = ss(ns, .45, .85) * (.55 + .45 * sp) * vert * under
out = mix(np.clip(streak * .75, 0, .7)[..., None] * conc[..., None], out, out * np.array([.48, .49, .47], np.float32))
# the grime and moss along the bottom (the lowest 15-20 % of the wall), heaviest at the ground
gr = ss(1.7 - H, 0, 1.7) * (.6 + .4 * nb) * (H > -1.6)
moss = ss(dirtN, .55, .85) * gr
out = mix((gr * .8)[..., None] * conc[..., None], out, lin(np.array([.16, .15, .12], np.float32)))
out = mix((moss * .55)[..., None] * conc[..., None], out, lin(np.array([.2, .24, .14], np.float32)))
# steel: brushed and darker, a little grime, crisp worn edges catching the light
st = ~conc
out = np.where(st[..., None], out * (.9 + .16 * nf[..., None]), out)
out = mix((ep * .35)[..., None] * st[..., None], out, out * 1.9 + .02)
out = mix((ep * .18)[..., None] * conc[..., None], out, out * 1.25)          # concrete arrises a shade lighter
out = mix((gr * .4)[..., None] * st[..., None], out, out * .6)

# ---- grow every map past its islands
valid = ndimage.binary_dilation(cov, iterations=2)
_, (iy, ix) = ndimage.distance_transform_edt(~valid, return_indices=True)
def grow(a): return a[iy, ix]
Image.fromarray((srgb(grow(out)) * 255 + .5).astype(np.uint8)).save(os.path.join(D, K + '_c.png'))
for n in ('n', 'm'):
    a = np.asarray(Image.open(os.path.join(D, '%s_%s.png' % (K, n))).convert('RGB')); Image.fromarray(grow(a)).save(os.path.join(D, '%s_%s.png' % (K, n)))
Image.fromarray((grow(ao) * 255 + .5).astype(np.uint8)).save(os.path.join(D, K + '_ao.png'))
print('weathered: %.0f texels/m, %.0f%% covered, concrete %.0f%%, streaked %.1f%%, grimed %.1f%% of the covered texels' %
      (dens, 100 * cov.mean(), 100 * conc[cov].mean(), 100 * (streak[cov] > .3).mean(), 100 * (gr[cov] > .3).mean()))
