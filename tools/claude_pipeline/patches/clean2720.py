# 27.20 (Andrew, 2026-11-30): "Clear out old unused published files" (the artifact holds at most 511 published files per version).
# 53 files the game never requests, found from the loaders themselves (the names are built at run time, so a name search misses them):
#  - marMat(t,part,L): the far LOD asks only for <kit>_allL_c.jpg / _m.png (no normal map at the far LOD), the near model for
#    <kit>_{body,helmet,weapon}_c/_n/_m: so every <kit>_allL_n.jpg and the rifleman's old per-part LODs rifle_{body,helmet,weapon}L_* go.
#  - vkMat(t,L): far LOD = <tex>_vL_c.jpg / _m.png (no normal map); oneTex vehicles use their _v maps near and far: so every _vL_n.jpg
#    and flak/qaa/rover/sam _vL_* go.
#  - tex/{grass,rock,sand,snow,soil,dunes}.jpg: every TEXSET / menu MGND ground now loads env/terrain/<f>_c.jpg (only tex/metal.jpg
#    and tex/cloth.jpg are still loaded from tex/ by name).
#  - envtest.html: a test page, not part of the game.
#   python3 clean2720.py <27.19 site> <list of paths> <new site>
import os, sys, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump
src, lst, dst = sys.argv[1:4]
copy_site(src, dst)
rm = [l.strip() for l in open(lst) if l.strip()]
# the test copy physically lacks them: re-link the folders that held them as real folders of links
def unlink_path(p):
    parts = p.split('/'); cur = dst
    for i, name in enumerate(parts[:-1]):
        nxt = os.path.join(cur, name)
        if os.path.islink(nxt):
            real = os.path.realpath(nxt); os.unlink(nxt); os.mkdir(nxt)
            for c in os.listdir(real): os.symlink(os.path.join(real, c), os.path.join(nxt, c))
        cur = nxt
    f = os.path.join(cur, parts[-1]); assert os.path.lexists(f), p; os.unlink(f)
for p in rm: unlink_path(p)
S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Spring Clean', by='Andrew', date='2026-11-30', changes=[
    'Housekeeping: 53 old files the game no longer loads (unused far-view textures, old ground textures and a test page) are gone from the published game, making room for new content.',
])
S.changed.add('js/menus.js'); S.save(); S.stamp(); S.save()
print('ok', nv, len(rm), 'removed')
