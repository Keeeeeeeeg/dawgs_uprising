# 26.52: (1) the fallen stand back up: every motion-captured death clip in anim/bank.js ends on a copy of its FIRST frame (the
# standing pose: a loop-closing frame from the export), and mcDieTick held the clip's last frame once it was over, so a soldier
# fell, lay there for a frame, then froze standing (hips back at full height). Non-looping clips now stop on the frame before.
# (2) strategic zoom: units turn into icons from twice as far out (320 m by default, the Settings slider 200-600 m; a distance
# someone had set is doubled once).
import sys, os; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
# ---- (1) deaths
S.rep("function mcDieTick(b){const C=b.mc.C,n=C.n,by=b.sk.S.by,",
      "function mcDieTick(b){const C=b.mc.C,n=C.n-(C.c.loop?0:1),by=b.sk.S.by,   /* (vNEW) a non-looping clip's last frame repeats its first (the standing pose): stop on the one before, or the dead stand back up */")
S.rep("window.__R={renderer,scene,meshes,camera};}   // (v26.35) test hooks",
      "window.__R={renderer,scene,meshes,camera};window.__bodies=()=>bodies;}   // (v26.35) test hooks ((vNEW) __bodies: the fallen, for the death checks)")
# ---- (2) icons from twice as far out
S.rep("const ICONZ=cam.d>=((window.UI_PREFS&&UI_PREFS.iconD)||160);",
      "const ICONZ=cam.d>=((window.UI_PREFS&&UI_PREFS.iconD)||320);   /* (vNEW) twice as far out as before (160) */")
S.rep("  const apply=v=>{v=Math.max(100,Math.min(300,v||160));UI_PREFS.iconD=v;el.value=v;out.textContent=v+' m';};\n"
      "  let v0=160;try{const v=parseFloat(localStorage.getItem('dawgs.iconD'));if(!isNaN(v))v0=v;}catch(e){}apply(v0);\n"
      "  el.addEventListener('input',()=>{apply(+el.value);try{localStorage.setItem('dawgs.iconD',String(el.value));}catch(e){}});}",
      "  const apply=v=>{v=Math.max(200,Math.min(600,v||320));UI_PREFS.iconD=v;el.value=v;out.textContent=v+' m';};   // (vNEW) twice the old range (100-300) and default (160)\n"
      "  let v0=320;try{const v2=parseFloat(localStorage.getItem('dawgs.iconD2')),v1=parseFloat(localStorage.getItem('dawgs.iconD'));if(!isNaN(v2))v0=v2;else if(!isNaN(v1))v0=v1*2;}catch(e){}apply(v0);   // a distance set before is doubled once\n"
      "  el.addEventListener('input',()=>{apply(+el.value);try{localStorage.setItem('dawgs.iconD2',String(el.value));}catch(e){}});}")
S.rep('<output id="iconDistOut" class="num">160 m</output></label>', '<output id="iconDistOut" class="num">320 m</output></label>')
S.rep('<input type="range" id="iconDist" class="uiSlider" min="100" max="300" step="10" value="160">',
      '<input type="range" id="iconDist" class="uiSlider" min="200" max="600" step="20" value="320">')
# ---- changelog
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Stay Down', [
    'Fixed: soldiers shot down got back up. Each fall animation ends on a copy of its first frame (the soldier standing), and once the fall was over the game held that last frame, so the fallen froze standing where they died. They now stay down on the ground.',
    'Unit icons start twice as far out: zoomed out past 320 m (was 160) every unit shows as its army-coloured icon, so you keep seeing the actual models over a much bigger stretch of the battle. The Settings slider runs from 200 to 600 m; if you had set your own distance, it is doubled once.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.save(); S = Site(dst); S.stamp(); S.save(); print('ok', nv)
