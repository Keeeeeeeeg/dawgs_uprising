# (Andrew) A big group sent somewhere first gathers, then moves off together: while it gathers, its selected units only showed
# arrows to their gathering places, so nothing said where they were really going. Each gathering group now shows one arrow on from
# its gathering point along its route to the destination (gold for a fight-move), with a ring on the gathering point, while any
# of its units is selected; it stays until the group arrives.
#   python3 gather_patch.py <base site> <new site>
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'This Way', date='2026-11-28', changes=[
    'When you send a big group somewhere, it gathers first and then moves off together. While it gathers, its selected units now show where they are really going: one arrow from the gathering point along the route to the destination (gold for a fight-move), with a ring on the gathering point. It stays until they arrive.',
])
S.changed.add('js/menus.js')
S.rep("   octx.globalAlpha=1;}\n  // (v26.28) order queues and patrols",
"""   // (v26.87, Andrew) a group that gathers before it moves off: one arrow on from its gathering point, along its route, to where
   // it is going, and a ring on the gathering point, while any of its units is selected (G._forms: the sim's marching groups)
   {const FS=G._forms||[],done=new Set();
    for(const id of selected){const u=G.units.find(q=>q.id===id);if(!u||!u.alive||u.f!==ME||u.formId==null||done.has(u.formId))continue;done.add(u.formId);
      const F=FS.find(f=>f.id===u.formId);if(!F||!F.route)continue;const c=F.amove?'#ffd25a':col;
      const W=[{x:F.ax,z:F.az}].concat(F.route.slice((F.seg||0)+1));if(Math.hypot(F.x-W[W.length-1].x,F.z-W[W.length-1].z)>1)W.push({x:F.x,z:F.z});
      const Q=W.map(p=>proj(p.x,Math.max(0,G.heightAt(p.x,p.z))+.3,p.z));if(!Q.every(q=>q.ok))continue;
      const b=Q[Q.length-1],a=Q[Q.length-2]||Q[0],L=Math.hypot(b.x-a.x,b.y-a.y);if(Math.hypot(b.x-Q[0].x,b.y-Q[0].y)<12||L<1)continue;const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L;
      octx.globalAlpha=.75;octx.lineWidth=2;octx.strokeStyle=c;octx.setLineDash([8,6]);octx.beginPath();
      Q.forEach((q,i)=>{const e=i===Q.length-1?{x:q.x-ux*6,y:q.y-uy*6}:q;i?octx.lineTo(e.x,e.y):octx.moveTo(e.x,e.y);});octx.stroke();octx.setLineDash([]);
      octx.globalAlpha=.85;octx.fillStyle=c;octx.beginPath();octx.moveTo(b.x,b.y);octx.lineTo(b.x-ux*11-uy*5.5,b.y-uy*11+ux*5.5);octx.lineTo(b.x-ux*11+uy*5.5,b.y-uy*11-ux*5.5);octx.closePath();octx.fill();
      if(F.phase==='form'){octx.globalAlpha=.8;octx.lineWidth=1.6;octx.beginPath();octx.arc(Q[0].x,Q[0].y,7,0,6.3);octx.stroke();}}}
   octx.globalAlpha=1;}
  // (v26.28) order queues and patrols""")
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
