# 26.74: strategic-zoom icons as silhouettes (Andrew's pick, set B): the icon is the shape of the unit's class in its army's
# colour with one dark edge round it (three heads for a squad, a tank, a raised gun for artillery, twin barrels at the sky for
# anti-air, a helicopter's rotors, a plane, a bomber, the Zeppelin, a ship, a carrier, a truck, a fort...), instead of a frame
# with a white symbol in it. Size still says the weight. The sprites are drawn once per army colour and size, as before.
import sys, re; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
B = S.f['js/battle.js']
a = B.index("// ---------- (v26.18) STRATEGIC ZOOM ICONS: frame = kind of unit, white symbol = its job, size (px) = its weight ----------\n")
b = B.index("const uiconOf=t=>UIC[t]||(/^bt\\d/.test(t)?UIC[t.slice(0,3)]:null);\n")
SIL = open('/home/claude/icons/sil.js').read()
NEW = ("// ---------- (v26.18) STRATEGIC ZOOM ICONS ((vNEW) silhouettes, Andrew's pick: the icon is the shape of the unit's class in its army's\n"
       "// colour with one dark edge round it: a squad's three heads, a tank, a gun raised for artillery, twin barrels at the sky for\n"
       "// anti-air, a helicopter's rotors, a tilt-rotor, a jet, a bomber, the Zeppelin, a ship, a carrier, a landing craft, trucks, a fort,\n"
       "// a creature; size (px) = its weight) ----------\n"
       "// each shape on a 32 x 32 grid: [path, how]: a = part of the silhouette, i = a dark line inside it, ds = a dark stroke, d = a dark spot\n"
       + SIL +
       "const UIC={rifle:['inf',20],mg:['inf',20],at:['inf',20],sniper:['inf',19],flagb:['inf',20],bmar:['inf',20],marine:['inf',17],marineB:['inf',18],crew:['inf',17],agent:['inf1',16],\n"
       "  colonist:['truck',19],rover:['rover',22],tech:['tech',21],ltank:['tank',22],mtank:['tank',25],htank:['tank',29],\n"
       "  qaa:['aa',21],flak:['aa',24],sam:['aa',27],aagun:['aa',21],how:['art',22],spg:['art',24],fbat:['art',26],\n"
       "  lheli:['heli',23],heli:['heli',27],vtol:['vtol',27],intc:['jet',23],cas:['jet',25],pbomb:['bomber',27],bomb:['bomber',30],dropship:['bomber',26],\n"
       "  airship:['zep',48],lcvp:['lcvp',24],boat:['ship',24],aaboat:['ship',24],destroyer:['ship',31],monitor:['ship',30],carrier:['carrier',38],\n"
       "  pillbox:['def',21],flamer:['def',21],bt1:['def',21],bt2:['def',24],bt3:['def',27],\n"
       "  husk:['mon',22],runner:['mon',18],spitter:['mon',20],quill:['mon',20],brute:['mon',29],mite:['mon',13]};\n")
B = B[:a] + NEW + B[b:]
old_spr = B[B.index("function uiconSprite(I,css,px,sel){"):B.index("// every unit you can see as its icon")]
new_spr = ("function uiconSprite(I,css,px,sel){const key=I[0]+'|'+css+'|'+px+'|'+(sel?1:0)+'|'+DPR;let c=UIC_S[key];if(c)return c;\n"
           "  const pad=5,cw=px+pad*2;c=document.createElement('canvas');c.width=c.height=Math.ceil(cw*DPR);c.cw=cw;const x=c.getContext('2d'),s=px/32,L=UIC_SH[I[0]],lw=Math.max(1.4,1.5/s),dw=Math.max(1.1,1.05/s);\n"
           "  x.scale(DPR,DPR);x.translate(pad,pad);x.scale(s,s);x.lineJoin='round';x.lineCap='round';\n"
           "  const A=L.filter(l=>l[1]==='a').map(l=>uicPath(l[0]));   // ((vNEW) one dark edge round the whole silhouette, then its army colour, then the dark detail)\n"
           "  if(sel){x.strokeStyle='#fff';x.lineWidth=lw+4.5/s;for(const p of A)x.stroke(p);}\n"
           "  x.strokeStyle='rgba(6,8,5,.92)';x.lineWidth=lw*2;for(const p of A)x.stroke(p);\n"
           "  x.fillStyle=css;for(const p of A)x.fill(p);\n"
           "  for(const [d,m] of L){if(m==='a')continue;const p=uicPath(d);if(m==='d'){x.fillStyle='rgba(6,8,5,.9)';x.fill(p);}else{x.strokeStyle='rgba(6,8,5,.85)';x.lineWidth=dw;x.stroke(p);}}\n"
           "  return UIC_S[key]=c;}\n")
B = B.replace(old_spr, new_spr)
o = "  for(const [p,u,I] of L){const px=I[2],spr=uiconSprite(I,FACTIONS[u.f].css,px,selected.has(u.id));"
assert B.count(o) == 1; B = B.replace(o, "  for(const [p,u,I] of L){const px=I[1],spr=uiconSprite(I,FACTIONS[u.f].css,px,selected.has(u.id));")
assert 'UIC_F' not in B and 'UIC_G' not in B, 'old icon tables still referenced'
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Silhouettes', date='2026-11-28', changes=[
    'Strategic zoom icons are silhouettes now (Andrew\'s pick): zoomed out, each unit shows as the shape of what it is, in its army\'s colour with a dark edge, instead of a frame with a symbol in it. Three heads for a squad, a tank, a gun raised high for artillery, twin barrels pointed at the sky for anti-air (vehicles and emplacements), a helicopter with its rotor blades, a tilt-rotor for the VTOL, a jet for fighters and ground attack, a broad-winged plane for bombers and the Dropship, the Zeppelin, a warship (the Carrier with its flat deck and island, the Landing Craft blunt-nosed), trucks for the Rover (with its crane), the Technical (with its gun) and the Colonist, a fort for emplacements and bunkers, and a spiked creature for the Mange. Bigger units still get bigger icons; selected ones are outlined in white.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
