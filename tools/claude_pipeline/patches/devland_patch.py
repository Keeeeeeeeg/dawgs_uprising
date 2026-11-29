# (Andrew) The Devtest range: more land in the middle, north and south of the island between the Fortress and the Port (his red
# outline), and Test Town made the range's city with the Great Clench's great wall (as Crossway). The map grows from 320 to 480 deep
# for it. The two ports would be landlocked by the new ground, so they move onto open coast: Test Port Fortress to the new south shore,
# Test Port east onto the airbase island's south shore.
#   python3 devland_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Room to Grow', date='2026-11-28', changes=[
    'Devtest range: much more land in the middle of the island, north and south between the Fortress and the Port, with woods on it. The range is deeper to fit it.',
    'Devtest range: Test Town is now a city like Crossway on the Great Clench, with the same great wall round the whole city.',
    'Devtest range: the two ports moved onto open coast, since the new land would have closed in their harbours: Test Port Fortress stands on the new south shore, Test Port further east on the airbase island\'s south shore.',
])
S.changed.add('js/menus.js')
S.rep("MAPS.devtest={id:'devtest',name:'Devtest Range',W:860,H:320,", "MAPS.devtest={id:'devtest',name:'Devtest Range',W:860,H:480,   // (v26.90) H 320 -> 480: the new land north and south\n  ")
S.rep("{x:170,z:0,rx:105,rz:95},{x:375,z:0,rx:42,rz:42}],",
      "{x:170,z:0,rx:105,rz:95},{x:375,z:0,rx:42,rz:42},\n    /* (v26.90, Andrew) the new land, north and south of the middle */ {x:-60,z:-112,rx:155,rz:104},{x:-60,z:112,rx:155,rz:104}],")
S.rep("forests:[{x:-285,z:-62,r:20},{x:-150,z:-58,r:22},{x:-55,z:40,r:18},{x:35,z:58,r:18},{x:165,z:58,r:18}],",
      "forests:[{x:-285,z:-62,r:20},{x:-150,z:-58,r:22},{x:-55,z:40,r:18},{x:35,z:58,r:18},{x:165,z:58,r:18},{x:-135,z:-160,r:24},{x:30,z:-175,r:20},{x:20,z:150,r:22},{x:-175,z:120,r:18}],")
S.rep("['Test Port Fortress','fortress',-110,60,true],['Test Town','town',-10,-35],['Test Port','town',80,48,true],",
      "['Test Port Fortress','fortress',-120,186,true],['Test Town','town',-10,-35],['Test Port','town',150,62,true],")
S.rep("  slots:[0,6]};", "  cities:['Test Town'],bigWalls:['Test Town'],   // (v26.90) Test Town as Crossway: the city with the great wall\n  slots:[0,6]};")
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
