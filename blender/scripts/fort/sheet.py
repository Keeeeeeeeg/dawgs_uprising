# Builds the concept sheet: the three options side by side, close-up on top, battle (RTS) view below, with a caption each.
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, 'renders')
FD = '/usr/share/fonts/truetype/dejavu/'
f_title = ImageFont.truetype(FD + 'DejaVuSansCondensed-Bold.ttf', 40)
f_head = ImageFont.truetype(FD + 'DejaVuSansCondensed-Bold.ttf', 30)
f_body = ImageFont.truetype(FD + 'DejaVuSansCondensed.ttf', 21)
f_small = ImageFont.truetype(FD + 'DejaVuSansCondensed.ttf', 18)

OPTS = [
    ('A', 'Armoured gabions', ['Welded-mesh baskets lined with geotextile and filled with earth,',
                               'steel corner posts, a bolted armour cap with a hazard edge.',
                               'Modular cubes: easy to run along any wall or ring.']),
    ('B', 'Precast blast wall', ['Chamfered concrete T-wall modules on a footing, steel edge plates,',
                                 'lifting lugs, hazard band and stencilled army stripe.',
                                 'Steel embrasure shields on some modules.']),
    ('C', 'Plated breastwork', ['Angled armour plates bolted to I-beam posts with earth packed',
                                'behind, a hazard lip on top, bolt rows and hinged firing ports.',
                                'Matches the plated revetments round the pillboxes.']),
]
W, H = 640, 427
PAD = 24
sheet = Image.new('RGB', (PAD + 3 * (W + PAD), 110 + 2 * H + 40 + 150), (18, 21, 15))
d = ImageDraw.Draw(sheet)
d.text((PAD, 22), 'Fortification concepts: replacing the sandbags', font=f_title, fill=(236, 230, 210))
d.text((PAD, 72), 'Quick Blender blockouts with rough materials (not final art). Top: close-up with a soldier for scale. Bottom: battle-zoom view.',
       font=f_small, fill=(163, 156, 132))
for i, (k, name, lines) in enumerate(OPTS):
    x = PAD + i * (W + PAD)
    a = Image.open(os.path.join(R, k + '.png')).convert('RGB').resize((W, H), Image.LANCZOS)
    b = Image.open(os.path.join(R, k + '_rts.png')).convert('RGB').resize((W, H), Image.LANCZOS)
    sheet.paste(a, (x, 110)); sheet.paste(b, (x, 110 + H + 8))
    d.rectangle([x, 110, x + W - 1, 110 + 2 * H + 7], outline=(86, 100, 63), width=2)
    ty = 110 + 2 * H + 24
    d.rectangle([x, ty, x + 46, ty + 40], fill=(124, 201, 79))
    d.text((x + 12, ty + 2), k, font=f_head, fill=(18, 21, 14))
    d.text((x + 60, ty + 2), name, font=f_head, fill=(236, 230, 210))
    for j, ln in enumerate(lines):
        d.text((x, ty + 52 + j * 27), ln, font=f_body, fill=(201, 194, 171))
out = os.path.join(HERE, 'fortification_concepts.png')
sheet.save(out, optimize=True)
print(out, sheet.size)
