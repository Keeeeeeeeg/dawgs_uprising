# Shift-queued orders and Patrol. Shift+right-click (or Shift with fight-move, attack, garrison, VTOL boarding and unloading) adds the
# order to the end of each unit's queue instead of replacing what it is doing; a new Patrol order (E) loops the units between points,
# fighting what they meet (Shift-click adds stops). The queue lives in the sim (u.oq / u.pat), so every machine runs it the same way.
# Selected units show their queue as a dotted line with numbered stops; a patrol as a closed cyan loop.
import sys
sys.path.insert(0, '/home/claude/v2619')
from common import bump
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:120]); s = s.replace(a, b)

# ---------------- the sim ----------------
# commands: Shift queues, a plain order replaces the queue (and ends a patrol)
rep("""      case 'order':{let a=c.a;if(a&&typeof a==='object'&&a.uid!=null){a=unitById(a.uid);if(!a)return {ok:false};}
        if(c.kind==='slots'&&!Array.isArray(a))return {ok:false};
        orderAs(f,c.kind,Array.isArray(c.ids)?c.ids:[],a,c.b);return {ok:true};}""",
"""      case 'order':{let a=c.a;if(a&&typeof a==='object'&&a.uid!=null){a=unitById(a.uid);if(!a)return {ok:false};}
        if(c.kind==='slots'&&!Array.isArray(a))return {ok:false};
        const ids=Array.isArray(c.ids)?c.ids:[];   // (vNEW) Shift: after what they are doing; a plain order replaces any queue and patrol
        if(c.q&&OQ_KINDS.has(c.kind)){queueOrder(f,c.kind,ids,a,c.b);return {ok:true};}
        if(!OQ_KEEP.has(c.kind))oqClear(f,ids);
        if(c.kind==='patrol'){patrolOrder(f,ids,a,c.b);return {ok:true};}
        orderAs(f,c.kind,ids,a,c.b);return {ok:true};}""")
rep("      case 'vload':return vtolLoad(f,c.vid,c.ids);\n      case 'vunload':return vtolUnload(f,c.vid,c.x,c.z);",
    "      case 'vload':{const ids=Array.isArray(c.ids)?c.ids:[];if(c.q){queueOrder(f,'vload',ids,c.vid);return {ok:true};}oqClear(f,ids);return vtolLoad(f,c.vid,ids);}\n"
    "      case 'vunload':if(c.q){queueOrder(f,'vunload',[c.vid],c.x,c.z);return {ok:true};}return vtolUnload(f,c.vid,c.x,c.z);")
rep("      case 'garrison':return garOrder(f,+c.pi,Array.isArray(c.ids)?c.ids:[]);",
    "      case 'garrison':{const ids=Array.isArray(c.ids)?c.ids:[];if(c.q){queueOrder(f,'gar',ids,+c.pi);return {ok:true};}oqClear(f,ids);return garOrder(f,+c.pi,ids);}")
# the queue itself
rep("""
  // ---- combat ----
""", """
  // ---- (vNEW) ORDER QUEUES and PATROL: u.oq = [{kind,a,b}] run one after another as the unit comes free; u.pat = a patrol loop ----
  const OQ_KINDS=new Set(['move','amove','attack','area','patrol']),OQ_KEEP=new Set(['stance','airmode','wave','copyjobs','assistq']);
  // free for its next order: standing, not marching, garrisoning, manning, flying a transport job, aboard, building or guarding
  const oqIdle=u=>u.mode==='idle'&&u.formId==null&&!u.garGo&&!u.man&&!u.tr&&u.aboard==null&&!u.guard&&!u.area&&!u.job&&!u.harvest&&!(u.jq&&u.jq.length);
  function oqClear(f,ids){for(const id of ids){const u=unitById(id);if(u&&u.f===f){u.oq=null;u.pat=null;}}}
  function oqExec(f,kind,ids,a,b){
    if(kind==='gar')return garOrder(f,a,ids);
    if(kind==='vload')return vtolLoad(f,a,ids);
    if(kind==='vunload'){for(const id of ids)vtolUnload(f,id,a,b);return;}
    if(kind==='patrol')return patrolOrder(f,ids,a,b);
    orderAs(f,kind,ids,a,b);}
  function queueOrder(f,kind,ids,a,b){
    let us=ids.map(id=>unitById(id)).filter(u=>u&&u.f===f&&!u.def.static&&!u.def.plane);if(!us.length)return;
    if(kind==='patrol'&&isFinite(a)&&isFinite(b)){for(const u of us)if(u.pat&&u.pat.pts.length<12)u.pat.pts.push({x:+a+u.pat.ox,z:+b+u.pat.oz});us=us.filter(u=>!u.pat);if(!us.length)return;}   // Shift-click while patrolling: another stop on the loop
    const idle=us.filter(u=>oqIdle(u)&&!(u.oq&&u.oq.length)),busy=us.filter(u=>!idle.includes(u));
    if(idle.length)oqExec(f,kind,idle.map(u=>u.id),a,b);
    if(!busy.length)return;
    // a group queues its own points round the spot, as a loose formation, so they don't all pile onto one place when they get there
    let pts=null;if((kind==='move'||kind==='amove'||kind==='patrol')&&busy.length>1&&isFinite(a)&&isFinite(b)){const veh=busy.some(u=>u.def.isVeh);pts=formationSlots(busy.length,+a,+b,veh?OR.spacingVeh:OR.spacingInf,gridOf(busy[0]));}
    busy.forEach((u,i)=>{const q=u.oq||(u.oq=[]);if(q.length>=16)return;const p=pts&&pts[i];q.push({kind,a:p?p.x:a,b:p?p.z:b});});}
  // patrol: back and forth between where they stand and the spot (each keeps its place in the group), fighting what they meet
  function patrolOrder(f,ids,x,z){x=+x;z=+z;if(!isFinite(x)||!isFinite(z))return;
    const us=ids.map(id=>unitById(id)).filter(u=>u&&u.f===f&&!u.def.static&&!u.def.plane&&!u.def.builder&&u.aboard==null);if(!us.length)return;
    let cx=0,cz=0;for(const u of us){cx+=u.x;cz+=u.z;}cx/=us.length;cz/=us.length;
    for(const u of us){let ox=u.x-cx,oz=u.z-cz;const L=Math.hypot(ox,oz),m=Math.min(L,6+us.length*.8);if(L>0){ox*=m/L;oz*=m/L;}
      u.pat={pts:[{x:u.x,z:u.z},{x:x+ox,z:z+oz}],i:1,t:G.time,ox,oz};}
    orderAs(f,'amove',us.map(u=>u.id),x,z);}
  // every tick: a unit that has come free takes its next queued order; a patroller with nothing queued heads for the next stop
  function oqTick(){for(const u of G.units){if(!u.alive||!(u.oq||u.pat)||!oqIdle(u))continue;
    if(u.oq&&u.oq.length){const o=u.oq.shift();if(!u.oq.length)u.oq=null;if(o.kind==='attack'&&!(o.a&&o.a.alive))continue;oqExec(u.f,o.kind,[u.id],o.a,o.b);}
    else if(u.pat&&G.time-u.pat.t>=1){const P=u.pat;P.t=G.time;P.i=(P.i+1)%P.pts.length;const p=P.pts[P.i];orderAs(u.f,'amove',[u.id],p.x,p.z);}}}
  G.propAt=pi=>map.props[pi]||null;   // (read by the queue lines)

  // ---- combat ----
""")
rep("    for(const u of G.units)if(u.alive)updateUnit(u,dt);\n    separate(dt);", "    for(const u of G.units)if(u.alive)updateUnit(u,dt);\n    oqTick();   // (vNEW) queued orders and patrols\n    separate(dt);")

# ---------------- the API (commands carry q) ----------------
rep("  order:(kind,ids,a,b)=>act({k:'order',kind,ids:[...ids],a:wireArg(a),b}),", "  order:(kind,ids,a,b,q)=>act({k:'order',kind,ids:[...ids],a:wireArg(a),b,q:!!q}),")
rep("  garrison:(pi,ids)=>act({k:'garrison',pi,ids}),", "  garrison:(pi,ids,q)=>act({k:'garrison',pi,ids,q:!!q}),")
rep("  vload:(vid,ids)=>act({k:'vload',vid,ids}),\n  vunload:(vid,x,z)=>act({k:'vunload',vid,x,z}),", "  vload:(vid,ids,q)=>act({k:'vload',vid,ids,q:!!q}),\n  vunload:(vid,x,z,q)=>act({k:'vunload',vid,x,z,q:!!q}),")

# ---------------- the client ----------------
rep("    if(hit.def.vtol&&inf.length){const r=A.vload(hit.id,inf.map(u=>u.id));", "    if(hit.def.vtol&&inf.length){const r=A.vload(hit.id,inf.map(u=>u.id),shift);")
rep("  if(enemy){planeOrder(planes,enemy,null);if(us.length)A.order('attack',us.map(u=>u.id),enemy);marker(enemy.x,enemy.z,0xff4a32);return;}",
    "  if(enemy){planeOrder(planes,enemy,null);if(us.length)A.order('attack',us.map(u=>u.id),enemy,undefined,shift);marker(enemy.x,enemy.z,0xff4a32);return;}")
rep("""  A.order(fight?'amove':'move',us.map(u=>u.id),g.x,g.z);
  marker(g.x,g.z,fight?0xffd25a:0xf6f9c8);
}""", """  A.order(fight?'amove':'move',us.map(u=>u.id),g.x,g.z,shift);   // (vNEW) Shift: added to the end of their queue
  marker(g.x,g.z,fight?0xffd25a:0xf6f9c8);
}""")
rep("    if(q){const pi=G.siteIndex(q),res=A.garrison(pi,inf.map(u=>u.id));", "    if(q){const pi=G.siteIndex(q),res=A.garrison(pi,inf.map(u=>u.id),e.shiftKey);")
rep("  if(fightArmed&&!d.on){issueAt(e.clientX,e.clientY,true);if(!e.shiftKey)setFight(false);return;}", "  if(fightArmed&&!d.on){issueAt(e.clientX,e.clientY,true,e.shiftKey);if(!e.shiftKey)setFight(false);return;}")
rep("u.def.vtol&&u.cargo&&u.cargo.length){const r=A.vunload(u.id);", "u.def.vtol&&u.cargo&&u.cargo.length){const r=A.vunload(u.id,undefined,undefined,e.shiftKey);")
# Patrol: the E key, the button, the armed mode
rep("  else if(k==='i'){$('#bPing').click();}", "  else if(k==='e'&&!e.ctrlKey&&!e.metaKey&&selUnits().some(u=>!u.def.plane&&!u.def.builder&&!u.def.static)){setArm(armed==='patrol'?null:'patrol');cardSig='';}   // (vNEW) Patrol\n  else if(k==='i'){$('#bPing').click();}")
rep("  else if(d.cmd==='guard'){setArm(armed==='guard'?null:'guard');cardSig='';refreshSel();}", "  else if(d.cmd==='guard'){setArm(armed==='guard'?null:'guard');cardSig='';refreshSel();}\n  else if(d.cmd==='patrol'){setArm(armed==='patrol'?null:'patrol');cardSig='';refreshSel();}")
rep("(armed==='guard')+'|'+roversOnly", "(armed==='guard')+'|'+(armed==='patrol')+'|'+roversOnly")
rep("""hint:'<b>Fight-move</b>: click a spot. Units attack anything they meet on the way.'})+""", """hint:'<b>Fight-move</b>: click a spot. Units attack anything they meet on the way. Hold Shift to add it to the end of their queue.'})+""")
rep("""and fight off anything that attacks it. Right-clicking a friendly unit does the same.'});""", """and fight off anything that attacks it. Right-clicking a friendly unit does the same.'})+
        cb({attrs:'data-cmd="patrol"',icon:CI.patrol,name:'Patrol',key:'E',dis:!ground,pressed:armed==='patrol',hint:'<b>Patrol</b>: click a spot. Units walk back and forth between where they are and there, fighting anything they meet. Shift-click to add more stops to the loop.'});""")
rep("const CI={", "const CI={patrol:'<svg viewBox=\"0 0 22 14\"><path d=\"M5 4h10l-2.5-2.5M17 10H7l2.5 2.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>',")
rep("function doArmed(g,keep){\n", """function doArmed(g,keep){
  if(armed==='patrol'){const ids=selUnits().filter(u=>!u.def.plane&&!u.def.builder&&!u.def.static).map(u=>u.id);   // (vNEW) Shift keeps patrol armed for more stops
    if(ids.length){A.order('patrol',ids,g.x,g.z,keep);marker(g.x,g.z,0x6ad7ff);}if(!keep||!ids.length)setArm(null);return;}
""")
rep("t.textContent=armed==='spawn'&&SPN.type?", "t.textContent=armed==='patrol'?'PATROL · click a spot: they loop between here and there, fighting what they meet · Shift-click adds stops · Esc cancels':armed==='spawn'&&SPN.type?")
# the queue lines
rep("""   octx.globalAlpha=1;}
  // build queues:""", """   octx.globalAlpha=1;}
  // (vNEW) order queues and patrols: each selected unit's queue as a dotted line on from where it is headed now, numbered stops in
  // order (white move, gold fight-move, red attack, green board/unload, army colour garrison); a patrol is a closed cyan loop
  {const seen=new Set(),pt=(x,z)=>proj(x,Math.max(0,G.heightAt(x,z))+.3,z);let n=0;octx.lineWidth=1.6;
   const oqPt=(o,u)=>{if(o.kind==='move'||o.kind==='amove'||o.kind==='patrol')return isFinite(o.a)?{x:o.a,z:o.b,c:o.kind==='amove'?'#ffd25a':o.kind==='patrol'?'#6ad7ff':'#f6f9c8'}:null;
     if(o.kind==='attack')return o.a&&o.a.alive?{x:o.a.x,z:o.a.z,c:'#ff6a50'}:null;if(o.kind==='area')return Array.isArray(o.a)?{x:o.a[0],z:o.a[1],c:'#ff6a50'}:null;
     if(o.kind==='gar'){const q=G.propAt&&G.propAt(o.a);return q?{x:q.x,z:q.z,c:FACTIONS[ME].css}:null;}
     if(o.kind==='vload'){const v=G.units.find(q=>q.id===o.a&&q.alive);return v?{x:v.x,z:v.z,c:'#6dff9a'}:null;}
     if(o.kind==='vunload')return isFinite(o.a)?{x:o.a,z:o.b,c:'#6dff9a'}:null;return null;};
   for(const id of selected){const u=G.units.find(q=>q.id===id);if(!u||!u.alive||u.f!==ME||!(u.oq&&u.oq.length||u.pat))continue;
     const cur=(u.mode==='move'||u.mode==='amove')?(u.path&&u.path.length?u.path[u.path.length-1]:u.dest):u.mode==='attack'&&u.forced&&u.forced.alive?u.forced:null;
     const P=(u.oq||[]).map(o=>oqPt(o,u)).filter(Boolean),sig=P.map(p=>Math.round(p.x/8)+','+Math.round(p.z/8)).join('|')+(u.pat?'P'+u.pat.pts.length:'');
     if(seen.has(sig))continue;seen.add(sig);if(++n>16)break;
     let a=cur?pt(cur.x,cur.z):proj(u.x,G.unitY(u)+.3,u.z);
     P.forEach((p,i)=>{const b=pt(p.x,p.z);if(a.ok&&b.ok){octx.globalAlpha=.75;octx.strokeStyle=p.c;octx.setLineDash([3,5]);octx.beginPath();octx.moveTo(a.x,a.y);octx.lineTo(b.x,b.y);octx.stroke();octx.setLineDash([]);}
       if(b.ok){octx.globalAlpha=.92;octx.fillStyle='rgba(10,12,8,.82)';octx.beginPath();octx.arc(b.x,b.y,8,0,6.3);octx.fill();octx.strokeStyle=p.c;octx.lineWidth=1.4;octx.stroke();
         octx.fillStyle=p.c;octx.font='600 10px "JetBrains Mono",monospace';octx.textAlign='center';octx.textBaseline='middle';octx.fillText(String(i+1),b.x,b.y+.5);}
       a=b;});
     if(u.pat){const L=u.pat.pts.map(p=>pt(p.x,p.z));if(L.every(q=>q.ok)){octx.globalAlpha=.7;octx.strokeStyle='#6ad7ff';octx.setLineDash([6,4]);octx.beginPath();
       L.forEach((q,i)=>i?octx.lineTo(q.x,q.y):octx.moveTo(q.x,q.y));octx.closePath();octx.stroke();octx.setLineDash([]);
       octx.fillStyle='#6ad7ff';for(const q of L){octx.beginPath();octx.arc(q.x,q.y,3.2,0,6.3);octx.fill();}}}}
   octx.globalAlpha=1;octx.textAlign='start';octx.textBaseline='alphabetic';}
  // build queues:""")
# help text
rep("<kbd>I or Ping</kbd>", "<kbd>Shift</kbd><span>Hold Shift while you give an order (right-click, fight-move, attack, garrison, board or unload) to add it to the end of the units' queue instead of replacing what they are doing. Selected units show their queue as a dotted line with numbered stops</span>\n      <kbd>E</kbd><span>Patrol: click a spot and the units walk back and forth between there and where they are, fighting what they meet. Shift-click adds more stops to the loop</span>\n      <kbd>I or Ping</kbd>")

s, nv = bump(s, 'Orders in Line', [
    'Queue orders with Shift: hold Shift while you right-click, fight-move, attack a target, garrison a building, board a VTOL or unload one, and the order goes on the end of the units\' list instead of replacing what they are doing. They carry them out one after another.',
    'Patrol (E, or the button in Orders): click a spot and the units walk back and forth between there and where they stand, fighting anything they meet. Shift-click to add more stops to the loop. Any plain order ends the patrol.',
    'Selected units show their queued orders as a dotted line with numbered stops (white move, gold fight-move, red attack, green VTOL, army colour garrison) and a patrol as a cyan loop.',
])
open(dst, 'w', encoding='utf-8').write(s); print('ok', nv)
