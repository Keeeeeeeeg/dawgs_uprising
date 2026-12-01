# 27.23 (Andrew, 2026-11-30): GitHub main cb8c8e9 "more shid" (on top of 1a5448a "port" = 27.22 as committed): the new loading-screen
# key art (web/live/tex/ui/loading_outpost.jpg, LFS sha256 87a58f87, 612829 bytes; index.html loads it as ?v=87a58f87) and the flag
# pole hidden at walled ports (battle.js buildZone: fpg.visible=false) + menukit_patch.py (the main menu backdrop on the current kit).
#   python3 menu2723_build.py <27.22 site> <GitHub web/live folder at cb8c8e9> <new site>
import os, sys, shutil, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, gh, dst = sys.argv[1:4]
copy_site(src, dst)
HERE = os.path.dirname(os.path.abspath(__file__))
# battle.js: GitHub's (27.22 + the flag-pole line, checked: the only difference)
shutil.copy(os.path.join(gh, 'js/battle.js'), os.path.join(dst, 'js/battle.js'))
# the loading art: a real tex/ui folder in the new site (tex is linked to the shared copy)
def own_dir(rel):
    cur = dst
    for name in rel.split('/'):
        nxt = os.path.join(cur, name)
        if os.path.islink(nxt):
            real = os.path.realpath(nxt); os.unlink(nxt); os.mkdir(nxt)
            for c in os.listdir(real): os.symlink(os.path.join(real, c), os.path.join(nxt, c))
        cur = nxt
own_dir('tex/ui'); f = os.path.join(dst, 'tex/ui/loading_outpost.jpg'); os.unlink(f); shutil.copy(os.path.join(gh, 'tex/ui/loading_outpost.jpg'), f)
subprocess.check_call([sys.executable, os.path.join(HERE, 'menukit_patch.py'), os.path.join(dst, 'js/battle.js'), os.path.join(dst, 'js/menu-backdrop.js'), os.path.join(dst, 'js/menu-backdrop.js')])
S = Site(dst)
def r(k, a, b, n=1):
    c = S.f[k].count(a); assert c == n, (k, c, a[:100]); S.f[k] = S.f[k].replace(a, b); S.changed.add(k)
r('index.html', '<link rel="preload" as="image" href="tex/ui/loading_outpost.jpg">', '<link rel="preload" as="image" href="tex/ui/loading_outpost.jpg?v=87a58f87">')
r('index.html', 'url(tex/ui/loading_outpost.jpg) 55% 42%/cover', 'url(tex/ui/loading_outpost.jpg?v=87a58f87) 55% 42%/cover')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Menu Refresh', by='Andrew', date='2026-11-30', changes=[
    'Main menu battles on the current look: the carrier battle sails the new sea (rolling waves, whitecaps and the sky mirrored on the water) under a real sky, the desert battle is fought across wind-shaped sand dunes with cacti, scrub and dune grass, and every scene has the textured trees and scanned rocks of the battlefield, with snow-capped rocks and snow-laden pines on the ice.',
    'New loading-screen art.',
    'Walled Ports no longer show a capture flag pole in the yard.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv)
