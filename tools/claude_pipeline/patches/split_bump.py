# 26.33: the split build of 26.32 gets its version and changelog entry (both in js/menus.js) and every ?v= on the page's script tags
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Unpacked', [
    'Under the hood: the game is no longer one 12 MB page. Its code now lives in separate files (js/sim.js the simulation, js/battle.js the renderer, input and HUD, js/menus.js the menus and game lifecycle, js/models.js the unit models, plus a few smaller ones) and its packed model, texture and music data in data/*.js. The page loads them in the same order as before, so nothing changes in play.',
    'For anyone editing the game: change the file you need and publish it together with the page, and set every ?v= on the page\'s script tags to the new version so browsers fetch the new files. The note at the top of the page lists what is where.',
])
S.changed.add('js/menus.js')
S.f['index.html'] = S.f['index.html'].replace('CODE LAYOUT (v26.32)', 'CODE LAYOUT (v%s)' % nv)
S.set_v(nv); S.save(); print('ok', nv)
