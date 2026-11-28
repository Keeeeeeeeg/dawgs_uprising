#!/bin/sh
# the Heavy AA's unit picture from the packed site: render (bthumb.py) and pack picture | masks into tex/thumbs/sam.webp
SITE=$1; OUT=/tmp/claude-0/$2/thumb; mkdir -p $OUT
cd /home/claude/thumbs && SITE=$SITE OUT=$OUT ONLY=$2 python3 bthumb.py > $OUT/log 2>&1
python3 - "$SITE" "$OUT" "$2" <<'PY'
import sys
from PIL import Image
site, out, key = sys.argv[1], sys.argv[2], sys.argv[3]
b = Image.open(out + '/' + key + '.png').convert('RGBA').resize((320, 240), Image.LANCZOS)
m = Image.open(out + '/' + key + '_mask.png').convert('RGB').resize((320, 240), Image.LANCZOS).convert('RGBA')
c = Image.new('RGBA', (640, 240), (0, 0, 0, 0)); c.paste(b, (0, 0)); c.paste(m, (320, 0))
c.save(site + '/tex/thumbs/' + key + '.webp', quality=86, method=6); c.save(out + '/' + key + '_thumb.png'); print('thumb ok')
PY
