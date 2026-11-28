# v25.83 (UI): an "Idle rovers" button (and the . key) that cycles through Construction Rovers with nothing to do.
import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old); assert n == cnt, (n, old[:110]); s = s.replace(old, new)
rep('<button id="bBld" title="Select all your Construction Rovers · Ctrl+B">All builders</button>',
    '<button id="bBld" title="Select all your Construction Rovers · Ctrl+B">All builders</button><button id="bIdle" title="Jump to a Construction Rover with nothing to do; press again for the next one · . (full stop)">Idle rovers <b id="bIdleN">0</b></button>')
rep("$('#bBld').onclick=selectAllBuilders;", """$('#bBld').onclick=selectAllBuilders;
// (v25.83) idle Construction Rovers: no job, not building, not cutting trees, standing still. The button counts them; each press
// (or the . key) selects the next one and brings the camera to it.
const roverIdle=u=>u.alive&&u.f===ME&&u.def.builder&&!u.job&&!(u.jq&&u.jq.length)&&!u.building&&!u.harvest&&!u.chopping&&Math.hypot(u.vx||0,u.vz||0)<.15;
let idleI=0;
function nextIdleRover(){const us=G.units.filter(roverIdle);if(!us.length){toast('Every Construction Rover is busy.');return;}
  const u=us[idleI++%us.length];if(city)exitCity();selected=new Set([u.id]);selZone=null;selSig='';cardSig='';refreshSel();cam.x=u.x;cam.z=u.z;}
$('#bIdle').onclick=nextIdleRover;
{const t=setInterval(()=>{if(!alive){clearInterval(t);return;}const n=G.units.filter(roverIdle).length,b=$('#bIdle'),c=$('#bIdleN');if(!b||!c)return;
  if(c.textContent!==String(n))c.textContent=n;b.style.opacity=n?'1':'.5';},700);}""")
rep("  else if(k==='b'&&(e.ctrlKey||e.metaKey)){e.preventDefault();selectAllBuilders();}",
    "  else if(k==='b'&&(e.ctrlKey||e.metaKey)){e.preventDefault();selectAllBuilders();}\n  else if(k==='.'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();nextIdleRover();}")
rep(".gstrip{display:flex;gap:4px;align-items:center;flex-wrap:nowrap;white-space:nowrap;border-top:1px solid var(--line);padding-top:5px}",
    ".gstrip{display:flex;gap:4px;align-items:center;flex-wrap:nowrap;white-space:nowrap;border-top:1px solid var(--line);padding-top:5px;overflow-x:auto;scrollbar-width:thin}")
rep("$('#bIdle').onclick=nextIdleRover;", "$('#bIdle').onclick=nextIdleRover;\n{const gs=document.querySelector('.gstrip');if(gs)gs.addEventListener('wheel',e=>{if(gs.scrollWidth>gs.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){gs.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});}   // (v25.83) the strip scrolls sideways when the window is narrow")
m = re.search(r"const GAME_VERSION=\{number:'(\d+)\.(\d+)(?:\.\d+)?',name:'[^']*',date:'[^']*'\};", s)
ver = '%s.%d' % (m.group(1), int(m.group(2)) + 1)
s = s.replace(m.group(0), "const GAME_VERSION={number:'%s',name:'Idle Hands',date:'2026-11-24'};" % ver)
rep("const CHANGELOG=[\n", "const CHANGELOG=[\n" + """  {v:'%s',by:'Andrew',name:'Idle Hands',date:'2026-11-24',changes:[
    'New Idle rovers button beside All builders: it shows how many Construction Rovers have nothing to do, and each press (or the . key) selects the next one and moves the camera to it. It dims when every rover is busy.',\n    'The button strip under the command card (Missile, Rally all, All military, All builders, All aircraft ...) no longer runs off the edge on narrower windows: it scrolls sideways (mouse wheel over it) so every button can be reached.',
  ]},
""" % ver, 1)
open(dst, 'w', encoding='utf-8').write(s); print('built', ver)
