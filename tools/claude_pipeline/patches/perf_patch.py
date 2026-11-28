# Performance readout (F9): frames per second, where each frame's time goes (simulation, scene upkeep, 3D render, overlays), draw
# calls, triangles, units, memory. Drawn twice a second in a small panel; off by default, remembered per browser.
import sys
sys.path.insert(0, '/home/claude/v2619')
from common import bump
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:120]); s = s.replace(a, b)

# the timings: sim (G.update / net pump / replay), scene upkeep, render, overlays
rep("""  if(NET){quiet=NET.catching();if(!planning)NET.pump(G,dt);""", """  const _ps0=performance.now();   // (vNEW) performance readout: the simulation's share of the frame
  if(NET){quiet=NET.catching();if(!planning)NET.pump(G,dt);""")
rep("""  else if(!modalOpen&&speed>0&&!planning)G.update(dt*speed,35);
""", """  else if(!modalOpen&&speed>0&&!planning)G.update(dt*speed,35);
  const _ps1=performance.now();
""")
rep("""  if(!replaying){drawOverlay();drawMini();drawBig();}if(emp.on&&(emp.t-=dt)<=0){emp.t=.5;drawEmpire();}if(sb.on&&(sb.t-=dt)<=0){sb.t=.4;drawScore();}
  hudT-=dt;if(hudT<=0){refreshHUD();tutTick();hudT=.2;}
""", """  if(!replaying){drawOverlay();drawMini();drawBig();}if(emp.on&&(emp.t-=dt)<=0){emp.t=.5;drawEmpire();}if(sb.on&&(sb.t-=dt)<=0){sb.t=.4;drawScore();}
  hudT-=dt;if(hudT<=0){refreshHUD();tutTick();hudT=.2;}
  if(PF.on)pfFrame(_fw,_ps1-_ps0,_f2-_ps1,_f3-_f2,performance.now()-_f3);
""")
rep("""function frame(now){
  if(!alive)return;""", """// (vNEW) PERFORMANCE READOUT (F9): averages over half a second; 'worst' is the slowest frame in that time
const PF={on:false,n:0,t0:0,fw:0,sim:0,scn:0,rnd:0,ovl:0,worst:0,el:null};
try{PF.on=localStorage.getItem('dawgs.perf')==='1';}catch(e){}
function pfToggle(on){PF.on=on;try{localStorage.setItem('dawgs.perf',on?'1':'');}catch(e){}if(!PF.el){PF.el=document.createElement('div');PF.el.id='perfHud';PF.el.setAttribute('aria-live','off');document.body.appendChild(PF.el);}PF.el.hidden=!on;PF.n=0;PF.t0=performance.now();}
function pfFrame(fw,sim,scn,rnd,ovl){if(!PF.el)pfToggle(true);PF.n++;PF.fw+=fw;PF.sim+=sim;PF.scn+=scn;PF.rnd+=rnd;PF.ovl+=ovl;PF.worst=Math.max(PF.worst,fw);
  const now=performance.now();if(now-PF.t0<500)return;const n=PF.n,I=renderer.info,us=G.units.filter(u=>u.alive).length,mem=performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null;
  const f=v=>(v/n).toFixed(1),fps=Math.round(n*1000/(now-PF.t0)),bad=fps<30?'bad':fps<50?'meh':'';
  PF.el.innerHTML=`<b class="${bad}">${fps} FPS</b> <span>frame ${f(PF.fw)} ms · worst ${Math.round(PF.worst)}</span><span>sim ${f(PF.sim)} · scene ${f(PF.scn)} · render ${f(PF.rnd)} · overlay ${f(PF.ovl)} ms</span><span>${I.render.calls} draw calls · ${(I.render.triangles/1e6).toFixed(2)} M tris · ${I.memory.geometries} geometries · ${I.memory.textures} textures</span><span>${us} units · ${scene.children.length} scene objects${mem!=null?` · ${mem} MB heap`:''} · ${Math.round(innerWidth*DPR)}×${Math.round(innerHeight*DPR)} px</span>`;
  PF.n=0;PF.fw=PF.sim=PF.scn=PF.rnd=PF.ovl=PF.worst=0;PF.t0=now;}
window.__pf=()=>PF;
function frame(now){
  if(!alive)return;""")
rep("  else if(k==='i'){$('#bPing').click();}", "  else if(k==='i'){$('#bPing').click();}\n  else if(k==='f9'){e.preventDefault();pfToggle(!PF.on);}   // (vNEW) performance readout")
rep("#logBody{display:flex;flex-direction:column;gap:3px}\n", """#logBody{display:flex;flex-direction:column;gap:3px}
#perfHud{position:fixed;left:max(10px,env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px));z-index:60;pointer-events:none;background:rgba(8,10,6,.82);border:1px solid var(--line);padding:6px 9px;font-family:var(--f-mono);font-size:11px;line-height:1.45;color:var(--dim);display:flex;flex-direction:column;font-variant-numeric:tabular-nums}
#perfHud[hidden]{display:none}#perfHud b{color:#7fe08f;font-size:13px}#perfHud b.meh{color:#ffd25a}#perfHud b.bad{color:#ff6a50}
""")
rep("<kbd>I or Ping</kbd>", "<kbd>F9</kbd><span>Performance readout: frames per second and where each frame's time goes (simulation, scene, 3D render, overlays), draw calls, triangles, units and memory</span>\n      <kbd>I or Ping</kbd>")
# ---- measured fixes (a 540-unit Devtest battle, profiled) ----
# 1. unitById was a linear search of every unit on each call (the biggest single JavaScript cost in a big battle): an id index now,
#    rebuilt when the unit list changes (new units are pushed, dead ones are filtered out into a new array)
rep("  const unitById=id=>G.units.find(u=>u.id===id&&u.alive)||null;",
    "  const UBI=new Map();let UBI_A=null,UBI_N=-1;   // (vNEW) id index (was a search of every unit per call)\n  const unitById=id=>{if(UBI_A!==G.units||UBI_N!==G.units.length){UBI.clear();for(const u of G.units)UBI.set(u.id,u);UBI_A=G.units;UBI_N=G.units.length;}const u=UBI.get(id);return u&&u.alive?u:null;};")
# 2. troops ordered off a wall just as they set foot on its first step walked to step -1 and threw an error that cut that simulation
#    tick short (every frame until they were moved): now they simply step off and take the order
rep("    if(m.ph!=='down'){m.j=m.ph==='post'?m.pts.length-2:m.j-1;m.ph='down';}",
    "    if(m.ph!=='down'){m.j=m.ph==='post'?m.pts.length-2:m.j-1;m.ph='down';}\n    if(m.j<0){m.my=0;unman(u);return true;}   // (vNEW) still at the foot of the wall: step off and take the order now")
# 3. the shadow map (every caster in the sun's box) is redrawn less often when zoomed out, where the box is biggest and the shadows
#    smallest: every 2nd frame close in, every 3rd past 140 m, every 4th past 220 m (Performance mode: every 3rd / 4th / 5th)
rep("const k=tx+','+tz+','+half;renderer.shadowMap.autoUpdate=false;if(k!==sunKey||frameNo%(PERF?3:2)===0){sunKey=k;renderer.shadowMap.needsUpdate=true;}}",
    "const k=tx+','+tz+','+half,ev=(PERF?3:2)+(cam.d>220?2:cam.d>140?1:0);renderer.shadowMap.autoUpdate=false;if(k!==sunKey||frameNo%ev===0){sunKey=k;renderer.shadowMap.needsUpdate=true;}}   // (vNEW) less often zoomed out")
s, nv = bump(s, 'Gauges', [
    'Press F9 in a battle for a performance readout: frames per second, the slowest recent frame, how each frame\'s time splits between the simulation, scene upkeep, the 3D render and the overlays, plus draw calls, triangles, units and memory. It remembers whether you left it on.',
    'Big battles run lighter: looking up a unit by its number (done constantly by garrisons, wall posts and orders) no longer searches every unit on the map, and shadows are redrawn less often when you are zoomed out (every 3rd frame past 140 m, every 4th past 220 m).',
    'Fixed: troops ordered off a wall just as they stepped onto it threw an error that cut that moment of the battle short, over and over until they were moved.',
])
open(dst, 'w', encoding='utf-8').write(s); print('ok', nv)
