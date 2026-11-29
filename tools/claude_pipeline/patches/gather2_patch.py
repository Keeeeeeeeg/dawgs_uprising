# Big group moves (Andrew, 2026-11-28): "make the group gather by the closest unit to the selected location ... have them all group at
# the closest location, also when moving to group have every unit go at its normal speed".
#  * The formation forms up on the selected ground unit nearest the destination (it used to form on the group's middle, so the units
#    already out in front waited at the back for the rest); the column's heading runs from there to the destination.
#  * Every unit heads for its place at its own full speed until it has reached it once (F.joined), also after the column has moved
#    off: a straggler is no longer held to the catch-up pace of the slowest unit (catchUp x the column's speed) on its way in.
#   python3 gather2_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Rally Forward', date='2026-11-28', changes=[
    'Big group moves now gather on the selected unit nearest the destination instead of the group\'s middle, so units already out in front no longer wait at the back for the rest: everyone forms up at the front and the column moves off from there (the gathering arrow starts there too).',
    'Units heading for their place in the column go at their own full speed until they reach it, even after the column has set off; only then do they keep to the column\'s pace.',
])
S.changed.add('js/menus.js')
Ss = S.f['js/sim.js']
def rep(a, b):
    global Ss
    assert Ss.count(a) == 1, a[:90]; Ss = Ss.replace(a, b)
rep("""    let cx=0,cz=0,gn=0;for(const u of units)if(!isAir(u)){cx+=u.x;cz+=u.z;gn++;}if(!gn){for(const u of units){cx+=u.x;cz+=u.z;}gn=units.length;}cx/=gn;cz/=gn;
    const dx=x-cx,dz=z-cz,""",
"""    let cx=0,cz=0,gn=0;for(const u of units)if(!isAir(u)){cx+=u.x;cz+=u.z;gn++;}if(!gn){for(const u of units){cx+=u.x;cz+=u.z;}gn=units.length;}cx/=gn;cz/=gn;
    // (v%s, Andrew) form up on the ground unit nearest the destination, not on the group's middle: nobody falls back to gather
    {let ld=Infinity;for(const u of units)if(!isAir(u)){const d=Math.hypot(u.x-x,u.z-z);if(d<ld){ld=d;cx=u.x;cz=u.z;}}}
    const dx=x-cx,dz=z-cz,""" % nv)
rep("const a0=snapPassable(cx+hx*2,cz+hz*2,lg),route=",
    "const a0=snapPassable(cx,cz,lg),route=")
rep("const F={id,units:lay.map(s0=>s0.u.id),slots:{},x,z,ax:a0.x,az:a0.z,hx,hz,amove,t:G.time,cap,phase:'form',route,seg:0,lg};",
    "const F={id,units:lay.map(s0=>s0.u.id),slots:{},joined:{},x,z,ax:a0.x,az:a0.z,hx,hz,amove,t:G.time,cap,phase:'form',route,seg:0,lg};   // (v%s) joined: reached its place once" % nv)
rep("for(const u of us){const p=formPlace(F,u),d=Math.hypot(u.x-p.x,u.z-p.z);if(d<2.5)ready++;",
    "for(const u of us){const p=formPlace(F,u),d=Math.hypot(u.x-p.x,u.z-p.z);if(d<2.5){ready++;if(F.joined)F.joined[u.id]=1;}")
rep("u.capV=F.phase==='form'?null:F.cap*OR.pace*",
    "u.capV=F.phase==='form'||F.joined&&!F.joined[u.id]?null:F.cap*OR.pace*")   # (on its way in: its own speed)
S.f['js/sim.js'] = Ss; S.changed.add('js/sim.js')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
