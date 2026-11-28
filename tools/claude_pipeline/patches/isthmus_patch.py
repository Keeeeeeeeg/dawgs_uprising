# 26.53: Great Isthmus, a new map for 2-8 armies from Andrew's sketch (two seas, one side against the other, docks on the
# seas, snow behind each side and grassland in the middle; bases scale with the armies). The map is rebuilt in createGame for
# the armies in the battle (MAPS[id].perN); the setup screen and the lobby preview the layout for the armies set up.
import sys, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
SRC = open('/home/claude/v2619/isthmus_src.js').read()
# ---- the map builder (after the sector maps), registered once every other map is in
S.rep("for(const sm of SECTOR_MAPS)MAPS[sm.id]=sm;\n", "for(const sm of SECTOR_MAPS)MAPS[sm.id]=sm;\n" + SRC)
a = "    mix:{hq:0,fortress:0,town:0,airbase:0,port:0},desc:'Open ocean as far as the eye can see. Two giant carriers anchored at either end.'};\n"
S.rep(a, a + "MAPS.isthmus=isthmusMap(8);   // (vNEW) the eight-army layout: the map list and previews (each battle builds its own, createGame)\n")
# ---- each battle builds it for its own armies (after the teams are known: the player's team starts in the west)
a = "  const teamOf=humans.map((h,i)=>mode==='teams'?(h.team||1):i).concat(aiCfg.map((a,i)=>mode==='teams'?(a.team||2):H+i));\n"
S.rep(a, a + "  if(mapDef.perN)mapDef=mapDef.perN(NF-(HF>=0?1:0)-(RBF>=0?1:0),mode==='teams'?teamOf.filter(t=>t===teamOf[0]).length:null);   // (vNEW) Great Isthmus: the bases for this many armies, your team in the west\n")
# ---- building the ground faster (same result): land() skips blobs, carves and channels that cannot touch the point, and a base's
# pad is levelled over its own square only (the big map has ~150 shapes and 45 bases over 560 000 grid points)
S.rep("    for(const b of BLOBS){const v=1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);if(v>L)L=v;}\n"
      "    for(const b of zblobs){const v=(1-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz))*0.6;if(v>L)L=v;}\n",
      "    for(const b of BLOBS){const dx=(x-b.x)/b.rx,dz=(z-b.z)/b.rz;if(1-Math.abs(dx)<=L||1-Math.abs(dz)<=L)continue;const v=1-Math.hypot(dx,dz);if(v>L)L=v;}   // ((vNEW) skip a blob that can't beat L: same result, faster)\n"
      "    for(const b of zblobs){const dx=(x-b.x)/b.rx,dz=(z-b.z)/b.rz;if((1-Math.abs(dx))*0.6<=L||(1-Math.abs(dz))*0.6<=L)continue;const v=(1-Math.hypot(dx,dz))*0.6;if(v>L)L=v;}\n")
S.rep("    for(const c of CARVES){const d=Math.hypot(x-c.x,z-c.z);if(d<c.r)L=Math.min(L,-(1-d/c.r)*.6-.05);}\n"
      "    for(const c of CHANNELS){const d=segDist(x,z,c.a[0],c.a[1],c.b[0],c.b[1]);if(d<c.w)L=Math.min(L,-(1-d/c.w)*.6-.05);}\n",
      "    for(const c of CARVES){if(Math.abs(x-c.x)>=c.r||Math.abs(z-c.z)>=c.r)continue;const d=Math.hypot(x-c.x,z-c.z);if(d<c.r)L=Math.min(L,-(1-d/c.r)*.6-.05);}\n"
      "    for(let q=0;q<CHANNELS.length;q++){const c=CHANNELS[q],B=CHB[q];if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue;const d=segDist(x,z,c.a[0],c.a[1],c.b[0],c.b[1]);if(d<c.w)L=Math.min(L,-(1-d/c.w)*.6-.05);}\n")
S.rep("  const zblobs=ZONES_DEF.map(z=>({x:z[2],z:z[3],rx:ZTYPES[z[1]].r+7,rz:ZTYPES[z[1]].r+7}));\n",
      "  const zblobs=ZONES_DEF.map(z=>({x:z[2],z:z[3],rx:ZTYPES[z[1]].r+7,rz:ZTYPES[z[1]].r+7}));\n"
      "  const CHB=CHANNELS.map(c=>[Math.min(c.a[0],c.b[0])-c.w,Math.max(c.a[0],c.b[0])+c.w,Math.min(c.a[1],c.b[1])-c.w,Math.max(c.a[1],c.b[1])+c.w]);   // (vNEW) each channel's box\n")
S.rep("    for(let j=0;j<VH;j++)for(let i=0;i<VW;i++){\n"
      "      const x=X0+i*CELL,z=Z0+j*CELL,d=Math.hypot(x-cx,z-cz);\n"
      "      if(d<r+9){",
      "    const j0=Math.max(0,Math.floor((cz-r-10-Z0)/CELL)),j1=Math.min(VH-1,Math.ceil((cz+r+10-Z0)/CELL)),i0=Math.max(0,Math.floor((cx-r-10-X0)/CELL)),i1=Math.min(VW-1,Math.ceil((cx+r+10-X0)/CELL));   // (vNEW) only the pad's own square\n"
      "    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){\n"
      "      const x=X0+i*CELL,z=Z0+j*CELL,d=Math.hypot(x-cx,z-cz);\n"
      "      if(d<r+9){")
# ---- menus: preview the layout for the armies set up; the card gives the range of bases
S.rep("function fitPreview(c,mp){",
      "// (vNEW) a map whose bases scale with the armies (Great Isthmus): the layout for n armies, tm of them on your team (null: free for all)\n"
      "const PERN_PREV=new Map();\n"
      "function prevVariant(mp,n,tm){if(!mp||!mp.perN)return mp;const k=mp.id+'#'+n+'#'+(tm==null?'':tm);\n"
      "  if(!PERN_PREV.has(k))PERN_PREV.set(k,Object.assign(mp.perN(n,tm),{id:k}));return PERN_PREV.get(k);}\n"
      "const zonesTxt=mp=>mp.perN?prevVariant(mp,2).zones.length+'–'+mp.zones.length+' zones':mp.zones.length+' zones';\n"
      "function fitPreview(c,mp){")
S.rep("<span class=\"mm num\">${mp.chaos?'new layout every battle':mp.zones.length+' zones'} · up to ${mp.maxPlayers} armies</span></button>`).join('');\n"
      "  for(const c of $$('canvas[data-preview]'))fitPreview(c,MAPS[c.dataset.preview]);",
      "<span class=\"mm num\">${mp.chaos?'new layout every battle':zonesTxt(mp)} · up to ${mp.maxPlayers} armies</span></button>`).join('');\n"
      "  for(const c of $$('canvas[data-preview]'))fitPreview(c,c.dataset.preview===setup.map?prevVariant(MAPS[setup.map],setup.ai.length+1,setup.mode==='teams'?1+setup.ai.filter(a=>a.team===1).length:null):MAPS[c.dataset.preview]);")
S.rep("mp.chaos?'new layout every battle':mp.zones.length+' zones'} · up to ${mp.maxPlayers} armies</span></button>`).join('');\n"
      "  for(const c of $$('canvas[data-lpreview]'))fitPreview(c,MAPS[c.dataset.lpreview]);",
      "mp.chaos?'new layout every battle':zonesTxt(mp)} · up to ${mp.maxPlayers} armies</span></button>`).join('');\n"
      "  {const t0=L.humans[0]?L.humans[0].team:1,tm=L.mode==='teams'?L.humans.concat(L.ai).filter(p=>(p.team||1)===t0).length:null;\n"
      "    for(const c of $$('canvas[data-lpreview]'))fitPreview(c,c.dataset.lpreview===L.map?prevVariant(MAPS[L.map],L.humans.length+L.ai.length,tm):MAPS[c.dataset.lpreview]);}")
# ---- changelog
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Great Isthmus', [
    'New map, Great Isthmus, drawn from Andrew\'s sketch: a huge battlefield (2.2 by 1.6 km) for two to eight armies, one side against the other. Two inland seas, the Northmere and the Southmere, leave a broad isthmus of green grassland between the two homelands; one side starts in the snowy south-west, the other in the snowy north-east. In a team battle your team (in multiplayer, the host\'s team) takes the west.',
    'The four towns nearest the middle are docks, two on each sea, so each side has a port on both. The seas are walled off from the ocean (and from each other) by mountain rims along the map edge. Crossway, the city, holds the middle.',
    'More armies, more bases: every army gets its own home sector (its HQ, a town, a fortress and an airbase), a start site nobody uses keeps a lone keep, and every two armies add a pair of bases in the middle, from 21 bases for a duel to 45 for four against four. The map card shows the layout for the armies you have set up.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
