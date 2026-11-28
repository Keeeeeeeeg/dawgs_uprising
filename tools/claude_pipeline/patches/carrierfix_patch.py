# 26.46: three carrier settings were swallowed by a comment since 26.25 (charge, chargeR, deckSpeed undefined): troops on a
# carrier deck went to NaN the first time they walked (an error every frame after), and boarders could never plant charges.
# Also ships tools/full-test.js (the 10-15 minute set: every mode, a determinism check, save and resume, a performance limit).
import sys, shutil, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("    marines:2, marineEvery:30, marineAlert:130,   // (26.25) squads now (were 6 single men) charge:14, chargeR:5, deckSpeed:1,",
      "    marines:2, marineEvery:30, marineAlert:130, charge:14, chargeR:5, deckSpeed:1,   // (26.25) squads now (were 6 single men). (vNEW) the last three had slipped into this comment")
S.rep("if(MAP.horde&&MAP.horde.scenery)for(const q of MAP.horde.scenery){const h=hAt(q.x,q.z);",
      "if(MAP.horde&&MAP.horde.scenery)for(const q of MAP.horde.scenery){if(!isFinite(q.x))continue;   /* (vNEW) the wall and trench lines (x0..x1) are drawn on their own: no point prop for them */const h=hAt(q.x,q.z);")
os.makedirs(os.path.join(dst, 'tools'), exist_ok=True); shutil.copy('/home/claude/v2619/full-test.js', os.path.join(dst, 'tools/full-test.js'))
p = S.f['index.html']
a = "Publish only on PASS. -->"
assert p.count(a) == 1
S.f['index.html'] = p.replace(a, "Publish only on PASS. tools/full-test.js is the longer set (10-15 min: every mode, a determinism check for multiplayer, save and resume, a performance limit); it runs on the live game every night. -->"); S.changed.add('index.html')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Boarders', [
    'Fixed carrier battles: three carrier settings had slipped into a code comment back in 26.25, so troops on a carrier deck broke the moment they moved (an error every frame from then on) and boarding parties could never plant their charges on the ship\'s systems. Boarders now blow up systems again and deck troops fight normally.',
    'Fixed: in Horde the quarantine wall and the Legion trench also made a broken copy of themselves off the map (invisible, but it logged an error at every start).',
    'A full test set now checks the game every night: every mode from the menu, that two copies of the same battle stay identical (what multiplayer relies on), saving and resuming, and how long the simulation takes in a big battle. It found this bug.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
