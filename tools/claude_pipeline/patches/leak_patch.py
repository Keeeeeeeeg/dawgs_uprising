# 27.13 (Andrew, 2026-11-30): "we still are getting multiplayer issues when starting a game" (crash notes: Great Clench, multiplayer,
# v27.9/27.10, "the page itself closed" while loading, several players).
# The crash reports show each player's memory growing battle after battle in the same page (one went 705 -> 1304 -> 2082 -> 2889 MB)
# until the page died loading the next one. Every battle a page ever played stayed in memory: leaving a battle (the main menu,
# a failed start, a rejoin) left two things running that hold the whole battle:
#  * the ground-cover scatter's setInterval (re-scatters the grass round the camera every 300 ms) was never stopped, so it kept
#    every finished battle alive and kept re-scattering its grass in the background;
#  * a ResizeObserver on the command card (#cardGrid, which outlives the battle) was never disconnected.
# Both now stop with their battle (and so does the unit-picture queue, which kept rendering for a battle already left), and destroy() lets go of the window.* hooks that pointed into the battle (the spray, fire, jet,
# sand and wildlife ticks, the road posts, the __dc/__pf/__SETP/__fol debug hooks, dawgsR's battle objects, the battle buttons' click handlers) so the last battle is freed at once.
# A battle that fails part way through building is now torn down the same way (it used to stay for good).
# Probe (tests/leakprobe.js, Devtest twice in one page, then GC): 27.10 kept every battle (2 -> 4 scenes, 4599 -> 9207 meshes,
# the page crashed on the third); 27.13 keeps none.
#   python3 leak_patch.py <base site> <new site>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsite import Site, copy_site
from common import bump

src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Clean Slate', date='2026-11-30', changes=[
    'Fixed the page closing while a battle loads, which kept breaking multiplayer starts. Every battle a page had played stayed in memory after it ended (the grass around the camera kept being re-scattered for every old battle, and the command bar kept a hold on it), so each new start, failed start or rejoin added the whole battle again until the page ran out of memory and closed. Leaving a battle now frees it completely.',
])
S.changed.add('js/menus.js')
k = 'js/battle.js'
def r(a, b, n=1):
    s = S.f[k]; c = s.count(a); assert c == n, ('found %d, want %d' % (c, n), a[:120])
    S.f[k] = s.replace(a, b); S.changed.add(k)

r("""    setInterval(()=>{try{if(Math.hypot(cam.x-lastX,cam.z-lastZ)>25)scatter(cam.x,cam.z);}catch(e){}},300);""",
  """    {const scT=setInterval(()=>{try{if(!alive){clearInterval(scT);return;}if(Math.hypot(cam.x-lastX,cam.z-lastZ)>25)scatter(cam.x,cam.z);}catch(e){}},300);}   // (v27.13) stops with its battle: it ran on forever, keeping every finished battle in memory""")
r("""{let fitQ=0;new ResizeObserver(()=>{if(fitQ)return;fitQ=requestAnimationFrame(()=>{fitQ=0;fitCardGrid();});}).observe(cardGrid);}""",
  """{let fitQ=0;if(window.__cardRO)try{window.__cardRO.disconnect();}catch(e){}   // (v27.13) one observer, let go with its battle (#cardGrid outlives it)
  const ro=new ResizeObserver(()=>{if(!alive){ro.disconnect();return;}if(fitQ)return;fitQ=requestAnimationFrame(()=>{fitQ=0;fitCardGrid();});});ro.observe(cardGrid);window.__cardRO=ro;}""")
r("""  alive=false;AC.abort();
  try{renderer.dispose();renderer.forceContextLoss();}catch(e){}""",
  """  alive=false;AC.abort();
  LETGO();   // (v27.13)
  try{renderer.dispose();renderer.forceContextLoss();}catch(e){}""")

r("""EventTarget.prototype.addEventListener=function(t,f,o){o=o==null?{}:typeof o==='boolean'?{capture:o}:Object.assign({},o);if(!o.signal)o.signal=AC.signal;return _ael.call(this,t,f,o);};
try{""",
  """EventTarget.prototype.addEventListener=function(t,f,o){o=o==null?{}:typeof o==='boolean'?{capture:o}:Object.assign({},o);if(!o.signal)o.signal=AC.signal;return _ael.call(this,t,f,o);};
// (v27.13) ...and the page's own el.onclick-style handlers as they were before this battle, so destroy() can take back the ones it set
const ONP=['onclick','onchange','oninput','onpointerdown','onpointerup','onpointermove','onpointerenter','onpointerleave','onmousedown','onmouseup','onmousemove','onmouseenter','onmouseleave','onmouseover','onmouseout','ondblclick','oncontextmenu','onwheel','onkeydown','onkeyup','onscroll','onfocus','onblur','onload','onerror','onresize','ontouchstart','ontouchend','onsubmit','onended'];
const ONS=new Map();
try{for(const el of [window,document,...document.querySelectorAll('*')]){let o=null;for(const p of ONP){const f=el[p];if(f)(o=o||{})[p]=f;}if(o)ONS.set(el,o);}}catch(e){}
let alive=true;const KILL={};   // (v27.13) up here so that a battle that fails part way through building can be torn down as well
// let go of everything outside this battle that still points into it, so the whole battle can be freed (destroy(), or a failed build)
function LETGO(){
  try{if(window.__cardRO){window.__cardRO.disconnect();window.__cardRO=null;}}catch(e){}
  for(const k of ['__sprayTick','__fireTick','__jetTick','__JETS','__sandK','__wildK','__wildScare','__rkPosts','__roadCF','__counters','__apronJobs','__SETP','__pf','__dc','__fol','__kerbTex'])try{window[k]=null;}catch(e){}
  window.ovlMesh=window.groundY=window.unitGround=null;   // (set again by the next battle; nothing outside it calls them)
  // the page's buttons keep the handlers this battle gave them (el.onclick=...): put back what they had before it
  try{const SRC=bootGame.toString();
    for(const el of [window,document,...document.querySelectorAll('*')]){const o=ONS.get(el);
      for(const p of ONP){const f=el[p];if(typeof f==='function'&&!(o&&o[p]===f)&&SRC.includes(f.toString()))el[p]=(o&&o[p])||null;}}}catch(e){}
  ONS.clear();
  try{if(window.dawgsR)for(const k of ['TRAFFIC','TRANSIT','FLAV','facMesh','UGEO','scene','unitMat','applyCam','cam','select'])delete window.dawgsR[k];}catch(e){}}
try{""")
r("""let last=performance.now(),hudT=0;
let alive=true;""", """let last=performance.now(),hudT=0;
alive=true;   // (v27.13 declared at the top)""")
r("""const renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,powerPreference:'high-performance'});""",
  """const renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,powerPreference:'high-performance'});KILL.renderer=renderer;KILL.canvas=glCanvas;""")
r("""}finally{EventTarget.prototype.addEventListener=_ael;}""",
  """}catch(e){   // (v27.13) a battle that fails part way through building is torn down too: it used to stay in memory (listeners, timers and all) for good
  alive=false;try{AC.abort();}catch(_){}
  LETGO();
  try{if(KILL.renderer){KILL.renderer.dispose();KILL.renderer.forceContextLoss();const c=KILL.canvas;if(c&&c.parentNode)c.replaceWith(c.cloneNode(false));}}catch(_){}
  throw e;
}finally{EventTarget.prototype.addEventListener=_ael;}""")

r("""  const step=()=>{if(!TQ.list.length){thumbsEnd();return;}const t0=performance.now();""",
  """  const step=()=>{if(!TQ.list.length||!alive){TQ.list.length=0;thumbsEnd();return;}const t0=performance.now();   // (v27.13) not after its battle""")

r("""get G(){return G;}};""", """G};   // (v27.13) G is never reassigned: a plain property (an accessor in this literal kept the first battle alive through V8's allocation site)""")

# accessors made inside a battle sit in V8's hidden-class data that the whole page shares (seen holding a battle through the
# menu backdrop's materials): the zone-ring material's .color/.opacity accessors now live outside bootGame, and two debug
# objects use plain properties
r("""function bootGame(cfg,hooks){
'use strict';""", """// (v27.13) outside bootGame on purpose: V8 keeps property accessors in hidden-class data the whole page shares, so an accessor made
// inside a battle (these used to close over the material) kept that battle in memory after it ended
var __ZSEL_ACC={color:{get(){return this.uniforms.uC.value;}},opacity:{get(){return this.uniforms.uO.value;},set(v){if(this.uniforms)this.uniforms.uO.value=v;}}};
function bootGame(cfg,hooks){
'use strict';""")
r("""  Object.defineProperty(m,'color',{get:()=>m.uniforms.uC.value});Object.defineProperty(m,'opacity',{get:()=>m.uniforms.uO.value,set:v=>{if(m.uniforms)m.uniforms.uO.value=v;}});return m;}""",
  """  Object.defineProperties(m,__ZSEL_ACC);return m;}""")
r("""applyCam,get cam(){return cam;},select(ids)""", """applyCam,cam,select(ids)""")
r("""window.__fol={get n(){return im.count;},set:set.length};""", """window.__fol={im,set:set.length};""")

S.save(); S.stamp(); S.save()
print('ok', nv)
