# Andrew: the AA vehicles should counter the Light Helicopter. Their guns hit helicopters (and VTOLs) harder: Light AA x1.8,
# Medium AA x2.2, Heavy AA x2.7. A unit-level bonus (heliK) on the three vehicles only, so base AA, turrets and gunboats are unchanged.
import sys
sys.path.insert(0, '/home/claude/v2619')
from common import bump
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:120]); s = s.replace(a, b)
rep("name:'Light Anti-Air Vehicle',", "name:'Light Anti-Air Vehicle',heliK:1.8,")
rep("name:'Medium Anti-Air Vehicle',", "name:'Medium Anti-Air Vehicle',heliK:2.2,")
rep("name:'Heavy Anti-Air Vehicle',", "name:'Heavy Anti-Air Vehicle',heliK:2.7,")
rep("    if(wpn)amt=COMBAT.hit(wpn,amt,t.def,opt);   // soft/hard attack",
    "    if(wpn&&src&&src.def&&src.def.heliK&&t.def.armor==='air')amt*=src.def.heliK;   // (vNEW) AA vehicles hit helicopters (and VTOLs) harder\n    if(wpn)amt=COMBAT.hit(wpn,amt,t.def,opt);   // soft/hard attack")
rep("  let v=C.hit(a.weapon,a.dmg,b)*(a.volley||1)*(a.guns||1)*(a.acc||1)/Math.max(.05,a.rof||1);",
    "  let v=C.hit(a.weapon,a.dmg*(a.heliK&&b.armor==='air'?a.heliK:1),b)*(a.volley||1)*(a.guns||1)*(a.acc||1)/Math.max(.05,a.rof||1);")
s, nv = bump(s, 'Flak Season', [
    'Anti-air vehicles now counter helicopters: their guns hit helicopters and VTOLs harder (Light AA x1.8, Medium AA x2.2, Heavy AA x2.7), so for the same money they beat Light and Heavy Helicopters. AA emplacements, turrets and gunboats are unchanged.',
])
open(dst, 'w', encoding='utf-8').write(s); print('ok', nv)
