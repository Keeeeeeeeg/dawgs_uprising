# 26.75: Crossway's city wall (Great Isthmus only, for now) moves out round the whole city (Andrew, 2026-11-28: "move the city wall
# to outside of all the city buildings ... can just do this on the new map for now"). A map names the cities that get the great
# wall (bigWalls); theirs is walls.townBig: the same Blender segments, gatehouse, corner towers and apartment stacks as the
# ordinary city wall, but 36 faces round (each segment stretched 7%) with its apothem at 72 m, past the outermost ring of the
# sprawl (about 64 m). The city inside is laid out as before; the old wall's line is open ground now.
#   python3 wall_patch.py <base site> <new site>
import sys, os, math; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Great Wall', date='2026-11-28', changes=[
    'Great Isthmus: Crossway\'s city wall now stands outside the whole city, round the outer ring of the sprawl, instead of round the old centre. It is the same brutalist megawall (the gatehouse, the corner towers, the apartment stacks built into it, guard posts up the stair towers), three times as long, with a road inside it all the way round. Only on Great Isthmus for now; the other cities keep their walls.',
    'The gate street runs straight from the square out through the new gatehouse, where the country roads meet it. Garrison troops still muster in the old centre, and the wall-top posts are spread round the new wall.',
])
S.changed.add('js/menus.js')

# ---- the great wall's def: 36 faces, apothem 72 (the ordinary city wall is 12 faces at 21.87)
AP, N, ST = 72.0, 36, 3.8
c30, s30 = math.cos(math.radians(30)), math.sin(math.radians(30))
rT, rS = AP + 1, AP + 1 - ST          # guard posts on the wall top; their stair towers inside it
f = lambda v: ('%.3f' % v).rstrip('0').rstrip('.')
towers = '[[0,%s,0,-1],[0,-%s,0,1],[-%s,0,1,0],[%s,%s,.866,-.5,2]]' % (f(rT), f(rT), f(rT), f(-rT * c30), f(rT * s30))
blk = lambda a, b, h: '[%s,%s,%s,%s]' % (f(a - h), f(a + h), f(b - h), f(b + h))
blocks = '[%s]' % ','.join([blk(0, rS, 1.1), blk(0, -rS, 1.1), blk(-rS, 0, 1.1), blk(-rS * c30, rS * s30, 1.5)])
big = ("    // (v%s) the great city wall (Andrew: \"move the city wall to outside of all the city buildings\"): a map's bigWalls cities get it\n"
       "    // instead of town's. The same megawall built round the whole city: 36 faces, its apothem past the sprawl's outer ring; the\n"
       "    // city inside is laid out round town's wall as before. core: the old wall's ground stays the paved centre (INF); yardR: the\n"
       "    // garrison musters within it; postFaces: the wall-top posts; mega.ban / habA: the faces with banners / flanking apartments.\n"
       "    townBig:{shape:'poly',n:%d,ap:%s,half:%s,front:%s,back:-%s,gateHalf:3.0,thick:2.4,inner:1.4,gateHp:1400,light:true,barrierH:7,core:'town',yardR:26,\n"
       "      mega:{h:7,stair:%s,spurFaces:[],spurLen:0,ban:[9,18,27],habA:[1,35]},postFaces:[6,12,24,30],\n"
       "      fat:{faces:[1,4,12,24,32,35],in:2.2,out:1.5},\n"
       "      blocks:%s,\n"
       "      towerH:7.2,towers:%s},\n") % (nv, N, f(AP), f(AP), f(AP), f(AP), f(ST), blocks, towers)
o = "      towerH:7.2,towers:[[0,22.87,0,-1],[0,-22.87,0,1],[-22.87,0,1,0],[-19.806,11.435,.866,-.5,2]]},\n"
S.rep(o, o + big)
# a map's bigWalls cities (named) get it
S.rep("for(const z of towns){z.city=pick.includes(z);if(!z.city)z.r=CB.townR;}}",
      "for(const z of towns){z.city=pick.includes(z);if(!z.city)z.r=CB.townR;z.bigWall=z.city&&(mapDef.bigWalls||[]).includes(z.name);}}")
S.rep("function wallOf(z){return z.type==='town'&&!z.city?BALANCE.walls.townSmall:BALANCE.walls[z.type];}",
      "function wallOf(z){return z.type==='town'&&!z.city?BALANCE.walls.townSmall:z.bigWall?BALANCE.walls.townBig:BALANCE.walls[z.type];}")
S.rep("sectors,cities:['Crossway'],", "sectors,cities:['Crossway'],bigWalls:['Crossway'],")
# the city layout: the gate street runs straight on out through the great wall's gatehouse (country roads join its far end); no
# block of the sprawl stands on the great wall's band or at the foot of its stair towers
o = "for(const z of G.zones){if(z.type!=='town'||!z.city)continue;const st=streets.filter(s0=>s0.zone===z.id),spurs=[];\n"
S.rep(o, o + "     const BW=z.bigWall?wallOf(z):null,bst=BW?BW.towers.map(tw=>{const sa=tw[0]+tw[2]*BW.mega.stair,sb=tw[1]+tw[3]*BW.mega.stair;return [sa,sb,sa+tw[2]*4.2,sb+tw[3]*4.2];}):[];\n"
      "     if(BW&&MW){const g=z.gate||0,P=r=>[z.x+Math.cos(g)*r,z.z+Math.sin(g)*r],g0=P(MW.ap+MW.thick+1);let gs=null,gd=4;   // (v%s) the gate street, out through the great wall\n"
      "       for(const s0 of st){if(s0.quay||s0.pts.length<2)continue;for(const p of s0.pts.slice(0,2)){const d=Math.hypot(p[0]-g0[0],p[1]-g0[1]);if(d<gd){gd=d;gs=s0;}}}\n"
      "       if(gs){let k=gs.pts.findIndex(p=>Math.abs(wallLocal(z,p[0],p[1])[1])>2.5);if(k<0)k=gs.pts.length;gs.pts=gs.pts.slice(0,Math.max(k,1)).concat([P(BW.ap+BW.thick+10)]);}}\n"
      "     if(BW){const RB=(BW.ap+BW.thick+BW.fat.out)/Math.cos(Math.PI/BW.n)+3;   // the rocks, ruins and wrecks inside the great wall (and under it) are cleared away\n"
      "       G.dropProps(map.props.filter(q=>q.type!=='site'&&q.circles.some(c=>Math.hypot(c.x-z.x,c.z-z.z)<RB+c.r)));}\n" % nv)
o = "           if(stairs.some(q=>Math.hypot(q[0]-la,q[1]-lb)<br+2.2||Math.hypot(q[2]-la,q[3]-lb)<br+1.6))continue;}\n"
S.rep(o, o + "         if(BW){const [la,lb]=wallLocal(z,x,zz);let od=-1e9,fk=0;for(let q=0;q<BW.n;q++){const v=la*Math.cos(q/BW.n*TAU)+lb*Math.sin(q/BW.n*TAU);if(v>od){od=v;fk=q;}}\n"
      "           if(od>BW.ap-(BW.fat.faces.includes(fk)?BW.fat.in:BW.inner)-br-2.5||bst.some(q=>Math.hypot(q[0]-la,q[1]-lb)<br+2.2||Math.hypot(q[2]-la,q[3]-lb)<br+1.6))continue;}\n")
# lean-tos on the barrier: the same four directions round any town wall (they were faces 3,5,7,9 of 12)
S.rep("for(const f of [3,5,7,9]){const d=1.7+r()*.5;put(z.gate+f/W.n*TAU",
      "for(const f of [3,5,7,9]){const d=1.7+r()*.5;put(z.gate+Math.round(f*W.n/12)/W.n*TAU")
# the garrison musters in the old centre, not anywhere inside the great wall
S.rep("if(inner&&!lane&&pass[k])z.yard.push(k);", "if(inner&&!lane&&pass[k]&&!(W.yardR&&Math.hypot(a,b)>W.yardR))z.yard.push(k);")
# the wall-top posts
S.rep("for(const k of BALANCE.manning.cityWallFaces)", "for(const k of W.postFaces||BALANCE.manning.cityWallFaces)")

# ---- the renderer: the segments stretched to the great wall's faces; its banner and flanking-apartment faces
B = S.f['js/battle.js']
o = "    const n=W.n,ap=W.ap,half=Math.PI/n,R=ap/Math.cos(half),fat=new Set(W.fat?W.fat.faces:[]),parts=[],tparts=[];\n"
assert B.count(o) == 1
B = B.replace(o, "    const n=W.n,ap=W.ap,half=Math.PI/n,R=ap/Math.cos(half),fat=new Set(W.fat?W.fat.faces:[]),parts=[],tparts=[],W0=W.core?G.BALANCE.walls[W.core]:null;\n"
              "    const banF=new Set(W.mega.ban||[3,6,9]),habA=new Set(W.mega.habA||[1,n-1]),S3=new THREE.Vector3(1,1,W0?(ap*Math.tan(half))/(W0.ap*Math.tan(Math.PI/W0.n)):1);   // (v%s) the great wall: each segment stretched along its face\n" % nv)
o = "M4.compose(V3.set(Math.cos(ang)*r,y,Math.sin(ang)*r),QQ,ONE3);"
assert B.count(o) == 1
B = B.replace(o, "M4.compose(V3.set(Math.cos(ang)*r,y,Math.sin(ang)*r),QQ,name==='mwCorner'?ONE3:S3);")
o = "const ban=k===3||k===6||k===9;"
assert B.count(o) == 1
B = B.replace(o, "const ban=banF.has(k);")
o = "if(fat.has(k)){put(k===1||k===n-1?'mwHabA':'mwHabB',t,ap);"
assert B.count(o) == 1
B = B.replace(o, "if(fat.has(k)){put(habA.has(k)?'mwHabA':'mwHabB',t,ap);")
# the paving: the great wall's own band (a road round inside it, the apron outside) and the old centre; the sprawl between keeps
# its own blocks' paving and lanes; the gate street is paved from the square out to the gatehouse
o = "  return (a,b)=>wall(a,b)||gate(a,b);}"
assert B.count(o) == 1
B = B.replace(o, "  if(W.core&&W.shape==='poly'){const W0=G.BALANCE.walls[W.core],whole=wall,cut=(V,e)=>{const C=[],E=[];for(let k=0;k<V.n;k++){C.push([Math.cos(k/V.n*Math.PI*2),Math.sin(k/V.n*Math.PI*2)]);E.push(e(V,k));}\n"
              "      return (a,b)=>{for(let k=0;k<C.length;k++)if(a*C[k][0]+b*C[k][1]>E[k])return false;return true;};};   // (v%s) the great wall\n"
              "    const inOld=cut(W0,(V,k)=>V.ap+V.thick+(V.fat&&V.fat.faces.includes(k)?V.fat.out:0)+m),inRing=cut(W,(V,k)=>V.ap-(V.fat&&V.fat.faces.includes(k)?V.fat.in:V.inner)-4.5);\n"
              "    wall=(a,b)=>whole(a,b)&&(inOld(a,b)||!inRing(a,b)||(a>0&&Math.abs(b)<=W.gateHalf+1.6));}\n" % nv + o)
S.f['js/battle.js'] = B; S.changed.add('js/battle.js')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
