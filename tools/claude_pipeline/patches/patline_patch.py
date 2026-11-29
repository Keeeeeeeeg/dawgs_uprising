# (Andrew) Patrol: with Patrol armed (E or the Orders button), press and drag on the ground to draw a patrol line; the units walk it
# out and back, each keeping its place in the group, fighting what they meet (a click still patrols between here and there). A new
# 'patline' order in the sim (multiplayer-safe: it goes through act like every order). And the Great Isthmus is now the Great
# Clench; the Map Editor's library takes the game maps' names from the game, so it follows.
#   python3 patline_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Great Clench', date='2026-11-28', changes=[
    'Patrol lines: with Patrol picked (E, or the button in the Orders tab), press and drag on the ground to draw the line to patrol. The units walk it out and back, each keeping its place in the group, and fight whatever they meet. A click still patrols between where they are and that spot.',
    'The Great Isthmus is now called the Great Clench. The map itself is the same.',
])
S.changed.add('js/menus.js')
# ---- sim: the map's name; the patline order
S.rep("const m=sectorMap({id:'isthmus',name:'Great Isthmus',", "const m=sectorMap({id:'isthmus',name:'Great Clench',")
S.rep("        if(c.kind==='patrol'){patrolOrder(f,ids,a,c.b);return {ok:true};}",
      "        if(c.kind==='patrol'){patrolOrder(f,ids,a,c.b);return {ok:true};}\n"
      "        if(c.kind==='patline'){if(!Array.isArray(a))return {ok:false};patrolLine(f,ids,a);return {ok:true};}   // (v26.88) a drawn patrol line")
S.rep("  // every tick: a unit that has come free takes its next queued order; a patroller with nothing queued heads for the next stop",
"""  // (v26.88, Andrew) a drawn patrol line: up to 12 points; the units walk it out and back (A B C B A ...), each keeping its place
  // in the group (the same offsets as a patrol), fighting what they meet
  function patrolLine(f,ids,P){P=P.slice(0,12).map(p=>({x:+(p&&p[0]),z:+(p&&p[1])})).filter(p=>isFinite(p.x)&&isFinite(p.z));if(P.length<2)return;
    const us=ids.map(id=>unitById(id)).filter(u=>u&&u.f===f&&!u.def.static&&!u.def.plane&&!u.def.builder&&u.aboard==null);if(!us.length)return;
    const R=P.length>2?P.concat(P.slice(1,-1).reverse()):P;let cx=0,cz=0;for(const u of us){cx+=u.x;cz+=u.z;}cx/=us.length;cz/=us.length;
    for(const u of us){let ox=u.x-cx,oz=u.z-cz;const L=Math.hypot(ox,oz),m=Math.min(L,6+us.length*.8);if(L>0){ox*=m/L;oz*=m/L;}
      u.pat={pts:R.map(p=>({x:p.x+ox,z:p.z+oz})),i:0,t:G.time,ox,oz};}
    orderAs(f,'amove',us.map(u=>u.id),P[0].x,P[0].z);}
  // every tick: a unit that has come free takes its next queued order; a patroller with nothing queued heads for the next stop""")
# ---- editor: the game maps' names come from the game
S.rep("HOME.game=r.ok?await r.json():[];}catch(e){HOME.game=[];}return HOME.game;}",
      "HOME.game=r.ok?await r.json():[];}catch(e){HOME.game=[];}try{for(const g of HOME.game){const d=SIM.MAPS&&SIM.MAPS[g.id];if(d&&d.name)g.name=d.name;}}catch(e){}return HOME.game;}   /* (v26.88) names as the game has them */")
S.rep("const o=await r.json();return decode(o.enc,o.s);}",
      "const o=await r.json(),m=decode(o.enc,o.s);try{const d=SIM.MAPS&&SIM.MAPS[id];if(m&&d&&d.name)m.name=d.name;}catch(e){}return m;}")
# ---- battle: drag a patrol line
S.rep("  if(e.button===0){drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,on:false,shift:e.shiftKey};}",
      "  if(e.button===0){drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,on:false,shift:e.shiftKey};\n"
      "    if(armed==='patrol'){const g=groundAt(e.clientX,e.clientY,true);drag.pat={pts:[{x:e.clientX,y:e.clientY}],gpts:g?[g]:[],len:0};}}   // (v26.88) Patrol armed: a drag draws the patrol line")
S.rep("  if(drag){drag.x1=e.clientX;drag.y1=e.clientY;if(!drag.city&&Math.hypot(drag.x1-drag.x0,drag.y1-drag.y0)>6)drag.on=true;}",
      "  if(drag){drag.x1=e.clientX;drag.y1=e.clientY;if(!drag.city&&Math.hypot(drag.x1-drag.x0,drag.y1-drag.y0)>6)drag.on=true;\n"
      "    if(drag.pat){const P=drag.pat,l=P.pts[P.pts.length-1],dd=Math.hypot(e.clientX-l.x,e.clientY-l.y);if(dd>8){const g=groundAt(e.clientX,e.clientY,true);if(g){P.pts.push({x:e.clientX,y:e.clientY});P.gpts.push(g);P.len+=dd;}}}}")
S.rep("  const d=drag;drag=null;\n  if(armed==='place'&&!d.on)",
      "  const d=drag;drag=null;\n  if(armed==='patrol'&&d.pat&&d.on){if(d.pat.gpts.length>=2&&d.pat.len>14)patrolLineOrder(d.pat.gpts,e.shiftKey);return;}   // (v26.88)\n  if(armed==='place'&&!d.on)")
S.rep("function doArmed(g,keep){",
"""// (v26.88, Andrew) a drawn patrol line: the stroke thinned to at most 12 points spread along it, sent as one 'patline' order
function patrolLineOrder(gp,keep){const ids=selUnits().filter(u=>!u.def.plane&&!u.def.builder&&!u.def.static).map(u=>u.id);if(!ids.length){setArm(null);return;}
  let L=0;const acc=[0];for(let i=1;i<gp.length;i++){L+=Math.hypot(gp[i].x-gp[i-1].x,gp[i].z-gp[i-1].z);acc.push(L);}
  const n=Math.max(2,Math.min(12,Math.round(L/12)+1)),P=[];let j=0;
  for(let k=0;k<n;k++){const t=L*k/(n-1);while(j<gp.length-2&&acc[j+1]<t)j++;const s=acc[j+1]-acc[j]||1,f=Math.min(1,Math.max(0,(t-acc[j])/s)),a=gp[j],b=gp[j+1];
    P.push([+(a.x+(b.x-a.x)*f).toFixed(1),+(a.z+(b.z-a.z)*f).toFixed(1)]);}
  A.order('patline',ids,P,null,false);const e=P[P.length-1];marker(e[0],e[1],0x6ad7ff);if(!keep)setArm(null);}
function doArmed(g,keep){""")
S.rep("  // drag box\n  if(drag&&drag.on){",
      "  // (v26.88) a patrol line being drawn\n  if(drag&&drag.on&&drag.pat){octx.strokeStyle='#6ad7ff';octx.lineWidth=2.5;octx.globalAlpha=.9;octx.setLineDash([8,5]);octx.beginPath();drag.pat.pts.forEach((p,i)=>i?octx.lineTo(p.x,p.y):octx.moveTo(p.x,p.y));octx.lineTo(drag.x1,drag.y1);octx.stroke();octx.setLineDash([]);\n"
      "    octx.fillStyle='#6ad7ff';const p0=drag.pat.pts[0];octx.beginPath();octx.arc(p0.x,p0.y,4,0,6.3);octx.arc(drag.x1,drag.y1,4,0,6.3);octx.fill();octx.globalAlpha=1;}\n"
      "  // drag box\n  else if(drag&&drag.on){")
S.rep("armed==='patrol'?'PATROL · click a spot: they loop between here and there, fighting what they meet · Shift-click adds stops · Esc cancels'",
      "armed==='patrol'?'PATROL · click a spot: they loop between here and there · or drag a line to patrol along it · Shift-click adds stops · Esc cancels'")
S.rep("hint:'<b>Patrol</b>: click a spot. Units walk back and forth between where they are and there",
      "hint:'<b>Patrol</b>: click a spot, or drag a line on the ground to patrol along it. Units walk back and forth between where they are and there")
S.f['index.html'] = S.f['index.html'].replace("<kbd>E</kbd><span>Patrol: click a spot and the units walk back and forth between there and where they are, fighting what they meet. Shift-click adds more stops to the loop</span>",
      "<kbd>E</kbd><span>Patrol: click a spot and the units walk back and forth between there and where they are, fighting what they meet. Or press and drag to draw a line: they patrol along it, out and back. Shift-click adds more stops to the loop</span>")
S.changed.add('index.html')
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
