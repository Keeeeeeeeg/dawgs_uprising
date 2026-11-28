# The Howitzer's range doubled (Andrew): 52 -> 104. Nothing else in the code caps or rescales it. With it, a fix the longer range
# showed up: a Construction Rover that can't reach its building site re-planned a path across the whole map every tick (a failed
# search explores the whole grid); it now tries again every 2 s.
#   python3 howrange_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Reach Out', date='2026-11-28', changes=[
    'The Howitzer\'s range is doubled, from 52 to 104 metres. Its minimum range, damage, rate of fire and splash are the same. With fog of war on it still needs its side to see a target before it can fire.',
    'Fixed a slowdown: a Construction Rover that could not reach its building site searched for a route across the whole map many times a second. It now tries again every two seconds.',
])
S.changed.add('js/menus.js')
S.rep("how:    {name:'Howitzer',      hot:'L',cost:170,mp:2,hp:160, speed:3.2, range:52,", "how:    {name:'Howitzer',      hot:'L',cost:170,mp:2,hp:160, speed:3.2, range:104,")
S.rep("if(u.mode!=='move'){const a=Math.atan2(u.z-p.z,u.x-p.x);orderMove([u],p.x+Math.cos(a)*(BLD.reach-1.5),p.z+Math.sin(a)*(BLD.reach-1.5),false);}}}",
      "if(u.mode!=='move'&&!((u.jobWait=(u.jobWait||0)-dt)>0)){const a=Math.atan2(u.z-p.z,u.x-p.x);orderMove([u],p.x+Math.cos(a)*(BLD.reach-1.5),p.z+Math.sin(a)*(BLD.reach-1.5),false);u.jobWait=u.path&&u.path.length?.5:2;}}}   // (v26.86) no route to the site: try again in 2 s, not every tick (each failed search crosses the whole map)")
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
