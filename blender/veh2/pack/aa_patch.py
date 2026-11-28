# v25.82: the Medium (flak) and Heavy (SAM) anti-air vehicles on the baked pipeline.
import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old); assert n == cnt, (n, old[:110]); s = s.replace(old, new)
rep("'aagun','tech','rover'],", "'aagun','tech','rover','flak','sam'],")
m = re.search(r"const GAME_VERSION=\{number:'(\d+)\.(\d+)(?:\.\d+)?',name:'[^']*',date:'[^']*'\};", s)
ver = '%s.%d' % (m.group(1), int(m.group(2)) + 1)
s = s.replace(m.group(0), "const GAME_VERSION={number:'%s',name:'Sky Watch',date:'2026-11-24'};" % ver)
rep("const CHANGELOG=[\n", "const CHANGELOG=[\n" + """  {v:'%s',by:'Andrew',name:'Sky Watch',date:'2026-11-24',changes:[
    'The Medium Anti-Air Vehicle is rebuilt in the tanks\\' style: an armoured 8x8 with skirt plates over the wheels, stowage bins and a turret carrying twin raised cannons, a search radar and a tracking radar, with baked textures and your army\\'s colour on its bands.',
    'The Heavy Anti-Air Vehicle is rebuilt too: a four-axle launcher truck with a detailed cab, stabiliser jacks and a slewing box of four missiles with their red noses showing.',
    'Both have new pictures on their buttons and cards.',
  ]},
""" % ver, 1)
open(dst, 'w', encoding='utf-8').write(s); print('built', ver)
