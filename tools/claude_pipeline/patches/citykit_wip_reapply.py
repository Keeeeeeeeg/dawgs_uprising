# Antigravity's local, unpublished edit (found in web/live/js/battle.js on 2026-11-29, 08:18 UTC, together with uncommitted
# changes to web/live/js/models.js): the city's building kit uses new tower models (ctSpire, ctTwin, cmHab) for the big and
# middle city tiers. Claude refreshed web/live/js/battle.js to the published 26.96 file; this puts the one changed line back
# for local playtesting. It is NOT in the published game: publish it together with the models.js changes when they are ready.
#   python tools/claude_pipeline/patches/citykit_wip_reapply.py web/live
import sys, os
p = os.path.join(sys.argv[1] if len(sys.argv) > 1 else 'web/live', 'js', 'battle.js')
old = "const KIT={3:['ctA','ctB','ctC','ctD','ctE','ctF','ctG'],2:['cmA','cmB','cmC'],1:['clA','clB','clC']},CAN="
new = "const KIT={3:['ctSpire','ctSpire','ctTwin','ctSpire','ctTwin'],2:['cmHab'],1:['clA','clB','clC']},CAN="
s = open(p, encoding='utf-8', newline='').read()
if new in s: print('already applied'); sys.exit(0)
assert s.count(old) == 1, 'city kit line not found'
open(p, 'w', encoding='utf-8', newline='').write(s.replace(old, new)); print('re-applied the city kit edit to', p)
