import sys
from PIL import Image
tag, n = sys.argv[1], int(sys.argv[2]); cols = 2
ims = [Image.open('look/%s_%d.png' % (tag, i)).convert('RGB').resize((600, 373)) for i in range(n)]
W = Image.new('RGB', (600 * cols, 373 * ((n + 1) // cols)))
for i, im in enumerate(ims): W.paste(im, ((i % cols) * 600, (i // cols) * 373))
W.save('look/%s_sheet.png' % tag)
