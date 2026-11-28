# Reference-sheet extraction (runs in the cloud, needs OpenCV): turns Andrew's orthographic reference sheets (front / rear /
# side / top views) into
#   ref/<key>.json   : per part, the outline of that part in each view (in metres, model axes) for the Blender side to extrude
#                      and intersect (vk2lib: vhull), and each view's calibration (pixels <-> metres) for projecting the art
#   ref/<key>_<view>_<set>.png : the view's artwork with alpha = the vehicle (set 'all'), or with the parts that hide the hull
#                      (wheels, turret...) painted out (set 'hull', inpainted from the paint around them)
# Model axes as the kit: X forward, Y left, Z up, metres, origin on the ground under the middle of the vehicle.
# A side view shows the vehicle's LEFT side, front to the left; a top view has the front to the left and the left side at the
# bottom; the front view has the vehicle's left on the right of the picture, the rear view on the left.
import json, os, sys
import numpy as np, cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, 'ref')

def load(path):
    return np.asarray(Image.open(path).convert('RGB'))

def auto_mask(a, thr=26, open_k=5, largest=True):
    a2 = a.astype(int)
    border = np.concatenate([a2[:4].reshape(-1, 3), a2[-4:].reshape(-1, 3), a2[:, :4].reshape(-1, 3), a2[:, -4:].reshape(-1, 3)])
    bg = np.median(border, 0); m = (np.abs(a2 - bg).sum(2) > thr).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    if open_k: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((open_k, open_k), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1 and largest: m = (lab == 1 + st[1:, 4].argmax()).astype(np.uint8)
    h, w = m.shape; ff = m.copy(); cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 1); m = m | (1 - ff)
    return m

def poly_mask(shape, polys):
    m = np.zeros(shape, np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.int32)], 1)
    return m

def disc_mask(shape, discs):
    m = np.zeros(shape, np.uint8)
    for (x, y, r) in discs: cv2.circle(m, (int(round(x)), int(round(y))), int(round(r)), 1, -1)
    return m

class View:
    """one view's calibration: pixel <-> model (two of X, Y, Z)"""
    def __init__(s, name, img, axes, s_m, c0, c1, flip0, flip1):
        s.name, s.img, s.axes, s.s = name, img, axes, s_m
        s.c0, s.c1, s.f0, s.f1 = c0, c1, flip0, flip1          # model = f * (px - c) * s for each image axis
    def to_model(s, px, py): return (s.f0 * (px - s.c0) * s.s, s.f1 * (py - s.c1) * s.s)
    def uv(s, H, W):
        """u = a0 * m0 + b0, v = a1 * m1 + b1 (image u right, v up) for the shader"""
        # px = c0 + m0 / (f0 s)  -> u = px / W ; py = c1 + m1 / (f1 s) -> v = 1 - py / H
        return {'a0': 1 / (s.f0 * s.s * W), 'b0': s.c0 / W, 'a1': -1 / (s.f1 * s.s * H), 'b1': 1 - s.c1 / H}

def make_views(cal, key):
    """cal: side (x0, x1, ground) + L metres; top (x0, x1, ycentre); front / rear (xcentre, ground, height px == side's)"""
    V = {}
    sd = cal['side']; s = cal['L'] / (sd['x1'] - sd['x0']); xc = (sd['x0'] + sd['x1']) / 2
    V['side'] = View('side', f'{key}_side.png', 'XZ', s, xc, sd['ground'], -1, -1)
    if 'sideL' in cal:   # a left side view drawn with the front to the right (same scale as 'side')
        sl = cal['sideL']; V['sideL'] = View('sideL', f'{key}_sideL.png', 'XZ', s, (sl['x0'] + sl['x1']) / 2, sl['ground'], 1, -1)
    if 'top' in cal:
        tp = cal['top']; st = cal['L'] / (tp['x1'] - tp['x0'])
        V['top'] = View('top', f'{key}_top.png', 'XY', st, (tp['x0'] + tp['x1']) / 2, tp['yc'], -1, 1)
    H = cal['H_px'] * s                                    # total height in metres from the side view
    for v, f0 in (('front', 1), ('rear', -1)):
        fr = cal[v]; sf = H / fr['h']
        V[v] = View(v, f'{key}_{v}.png', 'YZ', sf, fr['xc'], fr['ground'], f0, -1)
    return V

def outline(mask, view, eps=2.6, min_area=60):
    # smooth the pixel stair-steps first: a jagged outline makes a terraced surface (and streaks in the projected art)
    up = cv2.resize(mask.astype(np.float32), None, fx=4, fy=4, interpolation=cv2.INTER_LINEAR)
    up = (cv2.GaussianBlur(up, (0, 0), 5.0) > .5).astype(np.uint8)
    cs, _ = cv2.findContours(up, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cs = [(c.astype(np.float32) / 4).astype(np.float32) for c in cs]
    out = []
    for c in cs:
        if cv2.contourArea(c) < min_area: continue
        p = cv2.approxPolyDP(c, eps, True)[:, 0, :]
        if len(p) < 3: continue
        out.append([list(map(lambda q: round(q, 4), view.to_model(float(x), float(y)))) for x, y in p])
    return out

def part_mask(a, spec):
    m = auto_mask(a, open_k=spec.get('open', 5), largest='keep' not in spec)
    if spec.get('open2'): m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((spec['open2'], spec['open2']), np.uint8))
    if 'keep' in spec: m &= poly_mask(m.shape, spec['keep'])
    if 'cut' in spec: m &= 1 - poly_mask(m.shape, spec['cut'])
    if 'discs' in spec: m &= 1 - disc_mask(m.shape, spec['discs'])
    if 'add' in spec: m |= poly_mask(m.shape, spec['add'])
    return m

def recolor(a, rc, v):
    """a line drawing -> paint: white areas take the body colour (or the sand of the boom regions), mid greys the chassis
       dark, black lines stay; hazard regions get diagonal yellow/black stripes; the drawing's light and dark modulate all"""
    f = a.astype(np.float32) / 255; L = f @ np.array([.3, .59, .11], np.float32); sat = f.max(2) - f.min(2)
    lin = lambda c: np.array(c, np.float32)
    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - .055)
    base = np.broadcast_to(srgb(lin(rc['base'])), f.shape).copy()
    m_tan = poly_mask(L.shape, rc.get('tan', {}).get(v, [])) > 0; base[m_tan] = srgb(lin((.36, .29, .15)))
    m_hz = poly_mask(L.shape, rc.get('hazard', {}).get(v, [])) > 0
    yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]; st = ((xx + yy) // 7) % 2 == 0
    base[m_hz & st] = srgb(lin((.55, .36, .02))); base[m_hz & ~st] = srgb(lin((.02, .02, .02)))
    grey = (L > .28) & (L < .62) & (sat < .12) & ~m_hz
    base[grey & ~m_tan] = srgb(lin(rc['grey']))
    shade = np.clip(.3 + .85 * L, 0, 1.15)[..., None]; shade[grey & ~m_tan] = np.clip(.6 + .9 * (L[grey & ~m_tan] - .3), 0, 1.2)[..., None]
    out = base * shade
    keep = sat > .25                                     # coloured marks (lamps, beacons, the red crosshairs) as drawn... but
    red = (f[..., 0] > .4) & (f[..., 0] - np.maximum(f[..., 1], f[..., 2]) > .12)   # the red centre marks are drawing aids: paint over them
    out[keep & ~red] = f[keep & ~red]
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)

def build(key, spec, src):
    os.makedirs(REF, exist_ok=True)
    V = make_views(spec['cal'], key); out = {'key': key, 'views': {}, 'parts': {}, 'sets': {}}
    imgs = {v: load(os.path.join(src, V[v].img)) for v in V}
    art = {v: recolor(imgs[v], spec['recolor'], v) if 'recolor' in spec else imgs[v] for v in V}
    for v in V:
        H, W = imgs[v].shape[:2]; out['views'][v] = {'axes': V[v].axes, 'W': W, 'H': H, **V[v].uv(H, W)}
    for pname, P in spec['parts'].items():
        out['parts'][pname] = {}
        for v, ps in P.items():
            if v not in V: out['parts'][pname][v] = ps; continue          # extra data (cavities, ranges)
            m = part_mask(imgs[v], ps); out['parts'][pname][v] = outline(m, V[v], ps.get('eps', 2.6))
    # artwork sets: 'all' = alpha is the vehicle; other sets paint out what hides the hull in that view (inpainted)
    for setname, S in spec.get('sets', {'all': {}}).items():
        for v in V:
            a = imgs[v]; m = auto_mask(a, open_k=3); a_art = art[v]
            # the sheet's background showing through gaps inside the outline (between the legs, under a launcher...) is no
            # paint: those pixels get no alpha (the model's own paint shows there instead)
            a2 = a.astype(int); brd = np.concatenate([a2[:4].reshape(-1, 3), a2[-4:].reshape(-1, 3), a2[:, :4].reshape(-1, 3), a2[:, -4:].reshape(-1, 3)])
            gap = (np.abs(a2 - np.median(brd, 0)).sum(2) <= 30).astype(np.uint8)
            gap = cv2.morphologyEx(gap, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            rm = np.zeros(m.shape, np.uint8); clr = np.zeros(m.shape, np.uint8)
            if v in S:
                if 'polys' in S[v]: rm |= poly_mask(m.shape, S[v]['polys'])        # painted out (inpainted from around)
                if 'discs' in S[v]: rm |= disc_mask(m.shape, S[v]['discs'])
                if 'clear' in S[v]: clr |= poly_mask(m.shape, S[v]['clear'])      # no art at all (the model's own paint)
            img = a_art.copy()
            if v in S and 'hfill' in S[v]:
                # painted out row by row: each row blends from the paint left of the region to the paint right of it, so the
                # horizontal lines (a windscreen's edges, a grille) carry on across where the hook / boom hung in front
                for (x0, y0, x1, y1) in S[v]['hfill']:
                    L0, L1 = img[y0:y1, max(x0 - 3, 0):x0].mean(1), img[y0:y1, x1:x1 + 3].mean(1)
                    t = np.linspace(0, 1, x1 - x0)[None, :, None]
                    img[y0:y1, x0:x1] = (L0[:, None] * (1 - t) + L1[:, None] * t).astype(np.uint8)
            if rm.any():
                img = cv2.inpaint(np.ascontiguousarray(a_art[..., ::-1]), (rm & m) * 255, 9, cv2.INPAINT_TELEA)[..., ::-1]
                m = m | (rm & cv2.dilate(m, np.ones((9, 9), np.uint8)))
            # ...and nor is anything that came out sheet-grey after painting out (inpainting next to the background between legs)
            gap2 = (np.abs(img.astype(int) - np.median(brd, 0)).sum(2) <= 40).astype(np.uint8)
            gap = gap | cv2.morphologyEx(gap2, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
            alpha = cv2.erode(m & (1 - cv2.dilate(gap, np.ones((5, 5), np.uint8))) & (1 - clr), np.ones((3, 3), np.uint8)) * 255
            Image.fromarray(np.dstack([img, alpha]).astype(np.uint8)).save(os.path.join(REF, f'{key}_{v}_{setname}.png'))
        out['sets'][setname] = True
    json.dump(out, open(os.path.join(REF, key + '.json'), 'w'), indent=0)
    return out

if __name__ == '__main__':
    import refspec
    for k in sys.argv[1:]:
        o = build(k, refspec.SPEC[k], refspec.SRC)
        print(k, {p: {v: (len(d) if isinstance(d, list) else d) for v, d in P.items()} for p, P in o['parts'].items()})
