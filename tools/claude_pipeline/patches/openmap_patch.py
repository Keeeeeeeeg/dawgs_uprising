# 26.71: Great Isthmus, Andrew's mark-up: the strips of land that closed the two seas off from the ocean are gone (the seas open
# straight out past the map edge), and the map is walled in by mountains too steep to cross along every edge that isn't sea.
# The land now runs to the map edges; the start sites move 50-55 m in to clear the mountains.
import sys, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
F = S.f['js/sim.js']
a = F.index("  // ---- the land: a big middle, filled out by a chain of rounded hills along the coast (45-60 m in from the edges)\n")
b = F.index("  // ---- the start sites (west), each with its home sector")
NEW = """  // ---- the land runs out to the map edges ((vNEW) Andrew: the seas open, the map walled in by mountains): one broad rise
  const blobs=[{x:0,z:0,rx:2830,rz:2060}];
  // ---- the Northmere: water capsules along its south shore, two broad circles over the north-west corner out past the map edges,
  // so it opens straight out to the ocean. The Southmere is the same turned half round.
  const ch=[[-1174,-360,-1094,-355],[-1087,-354,-982,-339],[-970,-337,-865,-307],[-869,-308,-764,-283],[-763,-282,-663,-257],[-668,-258,-563,-238],[-572,-240,-462,-230],
    [-479,-230,-374,-240],[-378,-239,-273,-254],[-293,-249,-193,-289],[-224,-269,-149,-344],[-144,-348,-64,-418],[-64,-418,16,-488],[4,-475,69,-560],[63,-552,118,-642],
    [111,-628,151,-728],[147,-716,172,-821],[170,-809,178,-889]].map(c=>({a:[c[0],c[1]],b:[c[2],c[3]],w:90}));
  const cv=[[-530,-870,712],[-1050,-870,602]].map(c=>({x:c[0],z:c[1],r:c[2]}));
  // the border range: a chain of crests up the west edge from the Northmere, round the south-west corner and along the south edge
  // into the Southmere (the east side is its half-turn), about 45 m in from the edge: each crest a little off the line and of its own
  // height, peaks where they meet, short spurs running in. Too high and steep to cross. Two low hills in the middle.
  const ridges=[{a:[-170,250],b:[-95,300],w:16,h:6},{a:[-700,95],b:[-640,45],w:14,h:6}];
  {const rg=mulberry32(4401),R=(a,b)=>a+rg()*(b-a),P=[[-1055,-330],[-1055,755],[-180,755]];
    for(let s=0;s<P.length-1;s++){const [ax,az]=P[s],[bx,bz]=P[s+1],L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,ix=uz,iz=-ux,N=Math.round(L/75);   // (ix,iz): inland
      let pv=null;for(let i=0;i<=N;i++){const t=i/N*L,o=i===0||i===N?0:R(-12,18),p=[Math.round(ax+ux*t+ix*o),Math.round(az+uz*t+iz*o)];
        if(pv)ridges.push({a:pv,b:p,w:Math.round(R(34,46)),h:Math.round(R(20,30))});pv=p;
        if(i>0&&i<N&&i%2){const l=R(30,55),q=R(-.6,.6),dx=ix*Math.cos(q)-iz*Math.sin(q),dz=ix*Math.sin(q)+iz*Math.cos(q);
          ridges.push({a:p,b:[Math.round(p[0]+dx*l),Math.round(p[1]+dz*l)],w:Math.round(R(22,28)),h:Math.round(R(10,16))});}}}}
  const forests=[{x:-900,z:420,r:40},{x:-640,z:640,r:40},{x:-420,z:60,r:50},{x:-210,z:130,r:45},{x:-660,z:290,r:38}];
"""
F = F[:a] + NEW + F[b:]
for o, n in [("[-970,-30,['Rimewatch'", "[-920,-55,['Rimewatch'"), ("[-950,260,['Westmere'", "[-900,235,['Westmere'"),
             ("[-810,520,['Snowgate'", "[-760,495,['Snowgate'"), ("[-470,640,['Wolfsden'", "[-420,615,['Wolfsden'")]:
    assert F.count(o) == 1, o; F = F.replace(o, n)
o = "// (v26.62) Great Isthmus (2 to 8 armies, one side against the other), from Andrew's sketch. Two inland seas, the Northmere in the\n// north-west and the Southmere in the south-east, each walled off from the ocean by a mountain rim, leave a broad isthmus of\n"
assert F.count(o) == 1
F = F.replace(o, "// (v26.62) Great Isthmus (2 to 8 armies, one side against the other), from Andrew's sketch. Two seas, the Northmere in the\n// north-west and the Southmere in the south-east, open to the ocean ((vNEW): mountains wall in the rest of the map), leave a broad isthmus of\n")
o = "desc:'Two to eight armies, one side against the other, on a huge map. The Northmere and the Southmere leave a broad isthmus of grassland between the snowy homelands;"
assert F.count(o) == 1
F = F.replace(o, "desc:'Two to eight armies, one side against the other, on a huge map ringed by mountains. The Northmere and the Southmere open to the ocean and leave a broad isthmus of grassland between the snowy homelands;")
o2 = "      for(const r of RIDGES){const d=segDist(x,z,r.a[0],r.a[1],r.b[0],r.b[1]);if(d<r.w)h+=r.h*Math.pow(1-d/r.w,1.3)*(.75+.5*fbm(n3,x*.1,z*.1))*k;}\n"
assert F.count(o2) == 1
F = F.replace(o2, "      for(let q=0;q<RIDGES.length;q++){const r=RIDGES[q],B=RIB[q];if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue;const d=segDist(x,z,r.a[0],r.a[1],r.b[0],r.b[1]);if(d<r.w)h+=r.h*Math.pow(1-d/r.w,1.3)*(.75+.5*fbm(n3,x*.1,z*.1))*k;}   // ((vNEW) ridges near the point only: same result)\n")
o3 = "  const zblobs=ZONES_DEF.map(z=>({x:z[2],z:z[3],rx:ZTYPES[z[1]].r+7,rz:ZTYPES[z[1]].r+7}));\n"
assert F.count(o3) == 1
F = F.replace(o3, o3 + "  const RIB=RIDGES.map(r=>[Math.min(r.a[0],r.b[0])-r.w,Math.max(r.a[0],r.b[0])+r.w,Math.min(r.a[1],r.b[1])-r.w,Math.max(r.a[1],r.b[1])+r.w]);   // (vNEW) each ridge's box\n")
S.f['js/sim.js'] = F; S.changed.add('js/sim.js')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Open Seas', date='2026-11-28', changes=[
    'Great Isthmus, after Andrew\'s mark-up: the strips of land that closed off the Northmere and the Southmere are gone, so both seas run straight out past the edge of the map to the open ocean.',
    'The rest of the map is walled in by a range of rugged snowy mountains along every edge that isn\'t sea: a chain of crests of mixed heights with spurs running inland, too high and steep for anything on the ground to cross. The land now runs right out to them instead of ending in a beach, and the start sites have moved about 50 m in to make room.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
