# HUD on smaller screens: the interface size fits the screen by itself (unless the player set it), the bottom command bar folds away
# to a tab (O, or the tab on its top edge), and old messages fade out after a few seconds (point at "Messages" to see them again).
import sys
sys.path.insert(0, '/home/claude/v2619')
from common import bump
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a); assert c == n, (c, a[:120]); s = s.replace(a, b)

# ---- interface size: Auto (fits the screen) unless the player moves the slider
rep('''      <input type="range" id="uiScale" class="uiSlider" min="90" max="150" step="5" value="115">
''', '''      <input type="range" id="uiScale" class="uiSlider" min="75" max="150" step="5" value="115">
      <label class="tog"><input type="checkbox" id="uiAuto" checked> Fit to my screen <small>(sizes the HUD from your window; moving the slider turns this off)</small></label>
''')
rep("""{const el=document.getElementById('uiScale'),out=document.getElementById('uiOut');
  const apply=v=>{v=Math.max(90,Math.min(150,v||115));document.documentElement.style.setProperty('--ui',String(v/100));el.value=v;out.textContent=v+'%';};
  let v0=115;try{const v=parseFloat(localStorage.getItem('ventora.ui'));if(!isNaN(v))v0=v;}catch(e){}apply(v0);
  el.addEventListener('input',()=>{apply(+el.value);try{localStorage.setItem('ventora.ui',el.value);}catch(e){}});}""",
"""{const el=document.getElementById('uiScale'),out=document.getElementById('uiOut'),au=document.getElementById('uiAuto');
  // (vNEW) Auto: 115% on a full HD window, smaller on smaller ones (85% at 1280 x 720), so the HUD never buries the battlefield
  const fit=()=>Math.round(Math.max(75,Math.min(115,115*Math.min(innerWidth/1700,innerHeight/950)))/5)*5;
  let auto=true,v0=115;try{const v=localStorage.getItem('ventora.ui');if(v!=null&&v!=='auto'&&!isNaN(parseFloat(v))){v0=parseFloat(v);auto=false;}}catch(e){}
  const apply=v=>{v=Math.max(75,Math.min(150,v||115));document.documentElement.style.setProperty('--ui',String(v/100));el.value=v;out.textContent=v+'%'+(auto?' · auto':'');au.checked=auto;};
  apply(auto?fit():v0);addEventListener('resize',()=>{if(auto)apply(fit());});
  el.addEventListener('input',()=>{auto=false;apply(+el.value);try{localStorage.setItem('ventora.ui',el.value);}catch(e){}});
  au.addEventListener('change',()=>{auto=au.checked;apply(auto?fit():+el.value);try{localStorage.setItem('ventora.ui',auto?'auto':el.value);}catch(e){}});}""")

# ---- the command bar folds away to a tab
rep('<div id="cmd" class="panel">\n', '<button id="cmdTog" type="button" aria-expanded="true" title="Hide or show the command bar (O)">Hide bar <kbd>O</kbd></button>\n<div id="cmd" class="panel">\n')
rep("#log{left:max(10px,env(safe-area-inset-left,0px));bottom:calc(16px + 262px * var(--ui) + env(safe-area-inset-bottom,0px));",
    "#log{left:max(10px,env(safe-area-inset-left,0px));bottom:calc(16px + var(--cmdH,262px) * var(--ui) + env(safe-area-inset-bottom,0px));")
rep("#logBody{display:flex;flex-direction:column;gap:3px}\n", """#logBody{display:flex;flex-direction:column;gap:3px}
/* (vNEW) the command bar's fold tab, and the folded bar */
#cmdTog{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(8px + var(--cmdH,262px) * var(--ui) + env(safe-area-inset-bottom,0px));z-index:31;font-family:var(--f-display);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);background:var(--panel);border:1px solid var(--line);border-bottom:0;padding:3px 9px 2px;cursor:pointer;pointer-events:auto;display:flex;gap:6px;align-items:center}
#cmdTog:hover,#cmdTog:focus-visible{color:var(--text)}#cmdTog kbd{font-size:9px}
#cmd.mini{display:none}body.cmdMini{--cmdH:0px}
body.inmenu #cmdTog{display:none}
/* (vNEW) messages fade out after a while; point at "Messages" to read them again; an empty log drops its panel */
#logBody div{animation:logFade .9s ease forwards}#logBody div.old{animation:none;opacity:0}
@keyframes logFade{to{opacity:0}}
#log:has(.paneTog:hover) #logBody div{animation:none;opacity:1}
#log.quiet{background:transparent;border-color:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}#log.quiet .paneTog{opacity:.7}
@media (prefers-reduced-motion:reduce){#logBody div{animation-duration:.01s}}
""")
rep("function pushLog(text,f,alert){logLines.push({t:G.time,text,f,alert});if(logLines.length>7)logLines.shift();\n  $('#logBody').innerHTML=logLines.map(l=>`<div class=\"${l.alert?'alert':''}\"><span class=\"t\">${fmtT(l.t)}</span>",
    "let logQuietT=0;   // (vNEW) messages fade after 9 s (alerts 15 s)\nfunction pushLog(text,f,alert){logLines.push({t:G.time,rt:performance.now(),text,f,alert});if(logLines.length>7)logLines.shift();\n  const now=performance.now(),left=l=>l.rt+(l.alert?15000:9000)-now,L=$('#log');L.classList.remove('quiet');clearTimeout(logQuietT);logQuietT=setTimeout(()=>L.classList.add('quiet'),Math.max(0,...logLines.map(left))+900);\n  $('#logBody').innerHTML=logLines.map(l=>`<div class=\"${l.alert?'alert':''}${left(l)<=0?' old':''}\" style=\"animation-delay:${Math.max(0,left(l)/1000).toFixed(2)}s\"><span class=\"t\">${fmtT(l.t)}</span>")
rep("for(const [id,tog,key] of [['#right','#rightTog','dawgs.armiesHidden'],['#log','#logTog','dawgs.logHidden']]){",
    """// (vNEW) fold the command bar away (O): kept in this browser
function cmdMini(on){const c=$('#cmd'),b=$('#cmdTog');c.classList.toggle('mini',on);document.body.classList.toggle('cmdMini',on);b.setAttribute('aria-expanded',String(!on));b.innerHTML=(on?'Show bar':'Hide bar')+' <kbd>O</kbd>';try{localStorage.setItem('dawgs.cmdMini',on?'1':'');}catch(e){}}
{let v=false;try{v=localStorage.getItem('dawgs.cmdMini')==='1';}catch(e){}cmdMini(v);$('#cmdTog').onclick=e=>{e.stopPropagation();cmdMini(!$('#cmd').classList.contains('mini'));};}
for(const [id,tog,key] of [['#right','#rightTog','dawgs.armiesHidden'],['#log','#logTog','dawgs.logHidden']]){""")
rep("  else if(k==='i'){$('#bPing').click();}", "  else if(k==='o'&&!e.ctrlKey&&!e.metaKey){cmdMini(!$('#cmd').classList.contains('mini'));}   // (vNEW) fold the command bar\n  else if(k==='i'){$('#bPing').click();}")
rep("<kbd>I or Ping</kbd>", "<kbd>O</kbd><span>Fold the command bar away to a tab (and back), to see more of the battlefield. The tab on the bar's top edge does the same</span>\n      <kbd>I or Ping</kbd>")

s, nv = bump(s, 'Room to See', [
    'The interface fits your screen: a new "Fit to my screen" option (on by default) sizes the HUD from your window, 115% on a full HD screen and smaller on smaller ones (85% at 1280 x 720). Moving the Interface size slider turns it off and keeps your choice.',
    'Fold the command bar away with O, or the Hide bar tab on its top edge, to see more of the battlefield; press O again to bring it back. Your choice is remembered.',
    'Messages fade out after 9 seconds (alerts after 15), and the empty message panel drops its background. Point at "Messages" to read them again.',
])
open(dst, 'w', encoding='utf-8').write(s); print('ok', nv)
