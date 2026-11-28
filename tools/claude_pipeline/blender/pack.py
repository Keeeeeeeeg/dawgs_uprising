# Packs Blender bakes (veh2/out: <key>.json + <key>_c/_m/_n/_ao.png) into the game's baked-vehicle files:
#   tex/veh/<key>_v_c.jpg, _v_n.jpg, _v_m.png (2048) + _vL_* (1024), and tex/veh/vtex2.js (window.VTEX additions)
#   python3 pack.py <outdir> <site> key [key ...]
import sys, json, os
from PIL import Image, ImageChops
import numpy as np
src, site, keys = sys.argv[1], sys.argv[2], sys.argv[3:]
V2 = os.path.join(site, 'tex/veh/vtex2.js'); data = {}
if os.path.exists(V2):
    s = open(V2).read().split('||{},', 1)[-1]; data = json.loads(s[s.index('{'):s.rindex('}') + 1])
for k in keys:
    J = json.load(open(f'{src}/{k}.json'))
    c = np.asarray(Image.open(f'{src}/{k}_c.png').convert('RGB'), float) / 255
    ao = np.asarray(Image.open(f'{src}/{k}_ao.png').convert('L'), float)[..., None] / 255
    c = c * (.38 + .62 * ao)                                    # contact shading baked in, like the tanks
    mk = np.asarray(Image.open(f'{src}/{k}_m.png').convert('RGB'), float) / 255
    sel = (c.sum(2) > .03) & (mk[..., 0] < .5) & (mk[..., 1] < .5)
    lum = (c[sel] * [.3, .59, .11]).sum(1).mean(); kk = float(os.environ.get('LUM', .2)) / max(lum, 1e-3)
    g = (c * [.3, .59, .11]).sum(2, keepdims=True); c = (g + (c - g) * float(os.environ.get('SAT', .8))) * kk   # the tanks' muted, darker paint (the game brightens x1.35)
    c[mk[..., 1] > .5] = np.asarray(Image.open(f'{src}/{k}_c.png').convert('RGB'), float)[mk[..., 1] > .5] / 255   # lamps stay bright
    C = Image.fromarray((c * 255).clip(0, 255).astype('uint8'))
    N = Image.open(f'{src}/{k}_n.png').convert('RGB'); Mk = Image.open(f'{src}/{k}_m.png').convert('RGB')
    r, g, _ = Mk.split(); Mk = Image.merge('RGB', (r, g, Image.new('L', Mk.size, 0)))
    d = os.path.join(site, 'tex/veh'); t = J['tex']
    C.save(f'{d}/{t}_v_c.jpg', quality=88); N.save(f'{d}/{t}_v_n.jpg', quality=90); Mk.save(f'{d}/{t}_v_m.png', optimize=True)
    C.resize((1024, 1024), Image.LANCZOS).save(f'{d}/{t}_vL_c.jpg', quality=88)
    N.resize((1024, 1024), Image.LANCZOS).save(f'{d}/{t}_vL_n.jpg', quality=90)
    Mk.resize((1024, 1024), Image.LANCZOS).save(f'{d}/{t}_vL_m.png', optimize=True)
    data[k] = J
    print(k, {p: v['n'] for p, v in J['parts'].items()}, 'mean colour', c.reshape(-1, 3).mean(0).round(3))
open(V2, 'w').write('// (v25.77) baked vehicles from Andrew\'s Blender kit (blender/veh2): the Technical, the Construction Rover ...\n'
                    'window.VTEX=Object.assign(window.VTEX||{},' + json.dumps(data, separators=(',', ':')) + ');\n')
print('vtex2.js', os.path.getsize(V2))
