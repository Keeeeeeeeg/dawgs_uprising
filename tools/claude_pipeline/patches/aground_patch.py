# 26.37: ATTACK GROUND (#5). Ctrl + right-click, or the Orders tab's Attack ground button then a click: every selected unit with a
# ground weapon fires at that spot until it gets another order (or H). Planes fly an air strike on it. Shift queues it.
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
# ---- simulation ----
S.rep("  function orderAs(f,kind,ids,a,b){\n", """  // (vNEW) ATTACK GROUND: the units are given a fixed spot as their forced target, so the usual attack code walks them into range,
  // turns their turrets and keeps them firing. A round 'hits' the spot, never the marker: its blast (splash) hurts what is there,
  // and direct fire strikes any building in the way. Any weapon that can hurt something on the ground can do it.
  const AG_DEF={name:'Ground',armor:'inf',rad:1.2,hp:1},AG_CLS=['inf','veh','hvy','boat','struct','ship'];
  const agOK=d=>!!d&&d.dmg>0&&d.range>0&&!d.unarmed&&d.weapon!=='depth'&&AG_CLS.some(c=>COMBAT.eff(d.weapon,d.dmg,{armor:c})>0);
  function agMark(x,z){return {id:-(G.agSeq=(G.agSeq||0)+1),ag:true,f:-1,x:+x,z:+z,alive:true,hp:1,maxHp:1,vx:0,vz:0,ang:0,def:AG_DEF,type:'ground'};}
  G.agOK=agOK;
  function orderAs(f,kind,ids,a,b){
    if(kind==='aground'&&!(isFinite(a)&&isFinite(b)))return;   // (vNEW)
""")
S.rep("""    for(const u of us){u.guard=null;u.area=null;u.formId=null;u.capV=null;}   // any other order ends guard duty and attack-area
""", """    if(kind==='aground'){   // (vNEW) attack ground
      if(planes.length)orderAs(f,'airarea',planes.map(u=>u.id),a,b);
      let gs=us.filter(u=>!u.def.builder&&agOK(u.def));if(!gs.length)return;
      for(const u of gs){u.guard=null;u.area=null;u.formId=null;u.capV=null;}
      gs=manOrders(gs,kind,a,b);gs.forEach(releaseUnit);orderAttack(gs,agMark(a,b));return;}
    for(const u of us){u.guard=null;u.area=null;u.formId=null;u.capV=null;}   // any other order ends guard duty and attack-area
""")
S.rep("const OQ_KINDS=new Set(['move','amove','attack','area','patrol'])", "const OQ_KINDS=new Set(['move','amove','attack','area','patrol','aground'])")
S.rep("if(tgt&&!canHurt(d,tgt)){if(u.forced){u.forced=null;if(u.mode==='attack')setIdle(u);}tgt=u.target=null;}",
      "if(tgt&&!tgt.ag&&!canHurt(d,tgt)){if(u.forced){u.forced=null;if(u.mode==='attack')setIdle(u);}tgt=u.target=null;}")
S.rep("src:u,tgt:hit?t:blockT,homing:!!W.homing&&hit,air:isAir(t)};", "src:u,tgt:hit&&!t.ag?t:blockT,homing:!!W.homing&&hit&&!t.ag,air:isAir(t)};")
# ---- controls ----
S.rep("const CI={patrol:", "const CI={aground:'<svg viewBox=\"0 0 22 22\"><circle cx=\"11\" cy=\"11\" r=\"6.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><path d=\"M11 1.5v5M11 15.5v5M1.5 11h5M15.5 11h5\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"11\" cy=\"11\" r=\"1.6\" fill=\"currentColor\"/></svg>',patrol:")
S.rep("+'|'+(armed==='patrol')+'|'+", "+'|'+(armed==='patrol')+'|'+(armed==='aground')+'|'+")
old = S.f['js/battle.js']; i = old.index("cb({attrs:'data-cmd=\"patrol\"'"); j = old.index(";", old.index("hint:", i)) + 1
S.f['js/battle.js'] = old[:j] + "\n        grid+=cb({attrs:'data-cmd=\"aground\"',icon:CI.aground,name:'Attack ground',key:'Ctrl',dis:!us.some(u=>G.agOK(u.def)),pressed:armed==='aground',hint:'<b>Attack ground</b>: click a spot (or Ctrl + right-click it). Every unit with a ground weapon fires at it until you give another order or press H: woods, walls, fog. Shift-click queues it. Planes fly one strike on it.'});   // (vNEW)" + old[j:]
S.rep("  else if(d.cmd==='patrol'){setArm(armed==='patrol'?null:'patrol');cardSig='';refreshSel();}",
      "  else if(d.cmd==='patrol'){setArm(armed==='patrol'?null:'patrol');cardSig='';refreshSel();}\n  else if(d.cmd==='aground'){setArm(armed==='aground'?null:'aground');cardSig='';refreshSel();}   // (vNEW)")
S.rep("function doArmed(g,keep){\n", """// (vNEW) attack ground: the selected units with a ground weapon fire at the spot until their next order
function agOrder(g,shift){const us=selUnits().filter(u=>u.f===ME&&!u.def.static&&!u.def.builder&&G.agOK(u.def));
  if(!us.length){toast('None of the selected units can fire at the ground');return false;}
  A.order('aground',us.map(u=>u.id),g.x,g.z,shift);marker(g.x,g.z,0xff4a32,1.4);
  if(!shift)toast(`${us.length>1?us.length+' units':'1 unit'} firing at that spot until you give another order (H halts)`,true);return true;}
function doArmed(g,keep){
  if(armed==='aground'){agOrder(g,keep);if(!keep)setArm(null);return;}
""")
S.rep("  t.textContent=armed==='patrol'?", "  t.textContent=armed==='aground'?'ATTACK GROUND · click a spot: they fire at it until you give another order or press H · Shift-click queues · Esc cancels':armed==='patrol'?")
S.rep("  if(armed){const g=groundAt(e.clientX,e.clientY,true);if(g)doArmed(g,e.shiftKey);return;}\n",
      "  if(armed){const g=groundAt(e.clientX,e.clientY,true);if(g)doArmed(g,e.shiftKey);return;}\n"
      "  if((e.ctrlKey||e.metaKey)&&!r.on&&!r.wall&&selUnits().some(u=>u.f===ME)){const g=groundAt(e.clientX,e.clientY,true);if(g){agOrder(g,e.shiftKey);if(fightArmed&&!e.shiftKey)setFight(false);return;}}   // (vNEW) Ctrl + right-click: attack ground\n")
S.rep("     if(o.kind==='attack')return o.a&&o.a.alive?{x:o.a.x,z:o.a.z,c:'#ff6a50'}:null;",
      "     if(o.kind==='attack')return o.a&&o.a.alive?{x:o.a.x,z:o.a.z,c:'#ff6a50'}:null;if(o.kind==='aground')return isFinite(o.a)?{x:o.a,z:o.b,c:'#ff6a50'}:null;")
S.rep("   octx.globalAlpha=1;octx.textAlign='start';octx.textBaseline='alphabetic';}\n",
      """   {const seenAG=new Set();for(const id of selected){const u=G.units.find(q=>q.id===id);const m=u&&u.alive&&u.f===ME&&u.forced&&u.forced.ag?u.forced:null;   // (vNEW) the spot they are firing at
     if(!m||seenAG.has(m.id))continue;seenAG.add(m.id);const p=pt(m.x,m.z);if(!p.ok)continue;const r=9+2*Math.sin(performance.now()/180);
     octx.globalAlpha=.9;octx.strokeStyle='#ff6a50';octx.lineWidth=1.6;octx.beginPath();octx.arc(p.x,p.y,r,0,6.3);octx.stroke();
     octx.beginPath();octx.moveTo(p.x-r-5,p.y);octx.lineTo(p.x-r+3,p.y);octx.moveTo(p.x+r-3,p.y);octx.lineTo(p.x+r+5,p.y);octx.moveTo(p.x,p.y-r-5);octx.lineTo(p.x,p.y-r+3);octx.moveTo(p.x,p.y+r-3);octx.lineTo(p.x,p.y+r+5);octx.stroke();}}
   octx.globalAlpha=1;octx.textAlign='start';octx.textBaseline='alphabetic';}
""")
S.rep("<kbd>E</kbd><span>Patrol", "<kbd>Ctrl + right click</kbd><span>Attack ground: the selected units fire at that spot until you give them another order or press H (woods, walls, the fog). The Attack ground button in the Orders tab does the same with a left click. Shift queues it</span>\n      <kbd>E</kbd><span>Patrol")
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Fire at Will', [
    'Attack ground: Ctrl + right-click a spot (or the new Attack ground button in the Orders tab, then click) and every selected unit with a ground weapon fires at it until you give another order or press H. Use it to shell woods, walls or the fog where you think the enemy is. A pulsing red crosshair marks the spot while they fire. Shift queues it after their other orders, and planes fly one strike on it.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
