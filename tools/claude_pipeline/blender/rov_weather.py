# Dawgs Uprising: weathers the Construction Rover's baked colour map like the pillbox's (Andrew, 2026-11-28: "add some rust on it, similar to
# the pillbox"): worn grey-olive paint chipped to bare steel along the edges, rust eating in from the edges and corners, blotches,
# runs down the walls, faded patches, grime. From pack/pillbox_weather.py; the recipe is sam2.py weather()'s.
#   python3 sam_weather.py <out dir>
# Reads sam_c.png (the CLEAN paint, baked from the high model; kept as sam_c_clean.png), sam_ao.png, the ingredients baked on the
# game model (sam_w: rust/2, chips/2, stain | plain .5; sam_z: blotch, fine, streak noises; sam_z2: fade, dirt, streak-patch;
# sam_on: face normals) and sam.json (the UVs: the edges, the coverage). Writes sam_c.png weathered; then every map (c, n, m, ao)
# is grown out past its islands' edges (each empty texel takes its nearest covered one) so mipmaps and JPEG don't bleed seams.
import sys, os, json, base64, shutil
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

D = sys.argv[1]; K = 'rover'
def png(n, mode='RGB'): return np.asarray(Image.open(os.path.join(D, '%s_%s.png' % (K, n))).convert(mode), np.float32) / 255
def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(f, a, b): f = f[..., None] if np.ndim(f) == 2 else f; return a * (1 - f) + np.asarray(b, np.float32) * f

clean_p = os.path.join(D, K + '_c_clean.png')
if not os.path.exists(clean_p) or os.path.getmtime(os.path.join(D, K + '_c.png')) > os.path.getmtime(clean_p) + 1:
    shutil.copy(os.path.join(D, K + '_c.png'), clean_p)              # a fresh bake: keep its clean colour
c = lin(np.asarray(Image.open(clean_p).convert('RGB'), np.float32) / 255); R = c.shape[0]
# (rover) the boom's sand: the game's grading (pack.py: saturation x.8) greys it, so it goes in stronger
_g = c.mean(-1, keepdims=True); _tan = (c[..., 0] > .15) & (c[..., 0] > c[..., 1] * 1.08) & (c[..., 1] > c[..., 2] * 1.4)
c = np.where(_tan[..., None], np.clip(_g + (c - _g) * 1.6, 0, 1), c)
def up(a):   # an ingredient baked smaller than the colour map
    if a.shape[0] == R: return a
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((R, R), Image.BILINEAR), np.float32) / 255
ao = up(png('ao')[..., 0]); w = up(png('w')); z = up(png('z')); z2 = up(png('z2')); on = up(png('on')) * 2 - 1

# ---- coverage and texel density from the game model's UVs
J = json.load(open(os.path.join(D, K + '.json')))
cov = Image.new('L', (R, R), 0); dr = ImageDraw.Draw(cov); ratios = []
for name, part in J['parts'].items():
    if name in ('hullL', 'turretL'): continue
    p = np.frombuffer(base64.b64decode(part['p']), '<i2').reshape(-1, 3, 3) / 1000.0
    u = np.frombuffer(base64.b64decode(part['uv']), '<u2').reshape(-1, 3, 2) / 65535.0
    for P, U in zip(p, u):
        q = [(x * R, (1 - y) * R) for x, y in U]; dr.polygon(q, fill=255)
        a3 = np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0])) / 2
        d1, d2 = U[1] - U[0], U[2] - U[0]; a2 = abs(d1[0] * d2[1] - d1[1] * d2[0]) / 2 * R * R
        if a3 > 1e-4 and a2 > 1: ratios.append(np.sqrt(a2 / a3))
cov = ndimage.binary_closing(np.asarray(cov) > 0, iterations=2); dens = float(np.median(ratios))   # (closing: no slivers between a fan's triangles)                 # texels per metre
# ---- edges: near an island's border, or near a crease (the face normal turns by more than ~30 degrees between texels)
d_border = ndimage.distance_transform_edt(cov)
cr_ = np.zeros_like(cov)
for ax in (0, 1):
    nb_ = np.roll(on, -1, axis=ax); both = cov & np.roll(cov, -1, axis=ax)
    cr_ |= both & ((on * nb_).sum(-1) < .87)
d_crease = ndimage.distance_transform_edt(~cr_)
dist_m = np.minimum(d_border, d_crease) / dens
ep = np.clip(1 - dist_m / .06, 0, 1)                                         # edge proximity: 1 on an edge, 0 from 6 cm in
epR = np.clip(1 - dist_m / .08, 0, 1)                                        # (rust creeps further in)
crv = ss(1 - ao, .45, .95)                                                    # corners and crevices (only the baked AO's darkest)
rust = w[..., 0] * 2; chips = w[..., 1] * 2; stain = w[..., 2] > .75; plain = np.abs(w[..., 2] - .5) < .2
def norm(a):   # a baked noise spread out to 0..1 (Blender's noises sit in a narrow band round .5)
    lo_, hi_ = np.percentile(a[cov], [3, 97]); return np.clip((a - lo_) / (hi_ - lo_), 0, 1)
nb, nf, ns = norm(z[..., 0]), norm(z[..., 1]), norm(z[..., 2]); fadeN, dirtN, sp = norm(z2[..., 0]), norm(z2[..., 1]), norm(z2[..., 2])
vert = 1 - ss(np.abs(on[..., 2]), .3, .7)                                     # walls, not tops (from the baked face normals)

# ---- the recipe (as the pillbox's, in linear colour)
chipM = ss(ep * (.25 + nf), .55, .8) * np.minimum(chips, 1)                 # bare steel chipped along the edges
rustE = ss(epR * (.1 + nb), .56, .84)                                          # rust eating in from the edges
rustC = ss(crv * (.3 + nb), .5, .85)                                          # and in the corners
rustP = ss(nb * (.5 + .5 * nf), .8, .95) * .8                                # blotches out in the open
streak = ss(ns, .68, .86) * ss(sp, .4, .7) * vert                             # runs down the walls
rustM = np.clip(np.maximum.reduce([rustE, rustC, rustP, streak * .9]) * rust, 0, 1)
fade = ss(fadeN, .5, .9) * .5; dirt = ss(dirtN, .55, .95) * .5
V = c.max(-1, keepdims=True); lighter = 1.45 * (.2 * V + .8 * c)             # HSV: value x1.45, saturation x.8
out = mix(fade, c, lighter); out = mix(dirt, out, (.045, .04, .03))
out = mix(crv * .5, out, (.03, .028, .022))
rcN = nf
rc = np.where(stain[..., None], mix(rcN, np.zeros_like(c) + (.07, .066, .06), (.13, .1, .075)), mix(rcN, np.zeros_like(c) + (.05, .02, .009), (.2, .068, .018)))
out = mix(chipM, out, (.17, .16, .14)); out = mix(rustM[..., None] * .92, out, rc)
out = np.where(plain[..., None], c, out)

# ---- grow every map past its islands (the bake's own 3-texel margin counts as covered)
valid = ndimage.binary_dilation(cov, iterations=2)
_, (iy, ix) = ndimage.distance_transform_edt(~valid, return_indices=True)
def grow(a): return a[iy, ix]
Image.fromarray((srgb(grow(out)) * 255 + .5).astype(np.uint8)).save(os.path.join(D, K + '_c.png'))
for n in ('n', 'm'):
    a = np.asarray(Image.open(os.path.join(D, '%s_%s.png' % (K, n))).convert('RGB')); Image.fromarray(grow(a)).save(os.path.join(D, '%s_%s.png' % (K, n)))
Image.fromarray((grow(ao) * 255 + .5).astype(np.uint8)).save(os.path.join(D, K + '_ao.png'))   # (full size: it was baked at half)
print('weathered: %.0f texels/m, %.0f%% of the atlas covered, near an edge %.1f%%, chipped %.1f%%, rusted %.1f%% of the covered texels' %
      (dens, 100 * cov.mean(), 100 * (ep[cov] > .1).mean(), 100 * (chipM[cov] > .5).mean(), 100 * (rustM[cov] > .5).mean()))
