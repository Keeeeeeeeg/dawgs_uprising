# 26.35: the test hooks live in the game, switched on only when a test sets window.__dawgsTest before the page loads (players never
# do), so the quick test checks the exact files that get published instead of a modified copy
import sys; sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
from common import bump
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("  hordeGo(){return !!(act({k:'hordeGo'})||{}).ok;},\n",
      "  hordeGo(){return !!(act({k:'hordeGo'})||{}).ok;},\n"
      "  ...(window.__dawgsTest?{_act:act,_cam:()=>cam,_camTo:(x,z,d)=>{camGoal=null;cam.x=x;cam.z=z;if(d)cam.d=d;},_G:()=>G,_traffic:()=>TRAFFIC,_fall:()=>FALL,_crater:(x,z,r)=>crater(x,z,r),_crrec:()=>CRREC,_issueAt:(sx,sy,f,sh)=>issueAt(sx,sy,f,sh),_sel:ids=>{selected=new Set(ids);},_A:()=>A,_transit:()=>TRANSIT}:{}),   // (vNEW) test hooks (tools/quick-test.js)\n")
S.rep("let game=null,cfg=null;\n",
      "let game=null,cfg=null;\n"
      "if(window.__dawgsTest){Object.defineProperty(window,'game',{get:()=>game});Object.defineProperty(window,'cfg',{get:()=>cfg});window.startDevtest=()=>startDevtest();window.bootWithT=c=>bootWith(c);window._Music=()=>Music;window.quitT=()=>quitToMenu();window._MP=()=>MP;window._renderMP=()=>renderMP();}   // (vNEW) test hooks (tools/quick-test.js)\n")
S.rep("return {sync,stop:()=>sync(false),scene:i=>{if(R)R.scene(i);},advance:s=>{if(R)R.advance(s);}};\n})();",
      "return {sync,stop:()=>sync(false),scene:i=>{if(R)R.scene(i);},advance:s=>{if(R)R.advance(s);}};\n})();if(window.__dawgsTest)MenuBG.sync=()=>{};   // (vNEW) tests skip the menu backdrop")
a = "const renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,powerPreference:'high-performance'});"
S.rep(a, a + "if(window.__dawgsTest&&window.__noRender){renderer.render=()=>{};renderer.compile=()=>{};renderer.shadowMap.enabled=false;}   // (vNEW) simulation-only test runs")
a = "function proj(x,y,z){pv.set(x,y,z).project(camera);return {x:(pv.x+1)/2*VW,y:(1-pv.y)/2*VH,ok:pv.z<1&&pv.z>-1};}"
S.rep(a, a + "\nif(window.__dawgsTest){window.__proj=(x,y,z)=>proj(x,y,z);window.__setSpeed=v=>setSpeed(v);window.__shown=u=>shown(u);window.__sel=()=>selected;window.__ME=()=>ME;window.__issueAt=(x,y,f,sh)=>issueAt(x,y,f,sh);window.__R={renderer,scene,meshes,camera};}   // (vNEW) test hooks")
S.f['index.html'] = S.f['index.html'].replace(
    'Keep onerror="dawgsRetry(this)" on each of these tags. -->',
    'Keep onerror="dawgsRetry(this)" on each of these tags. BEFORE EVERY PUBLISH run the quick test, tools/quick-test.js in this artifact '
    '(read it with the Artifact tool, then: node quick-test.js <folder holding index.html, js/ and data/>; it needs Playwright, about 40 s). '
    'It checks the version tags, the changelog and every file\'s syntax, boots the game, runs a Devtest battle with every unit and fails on any script error. '
    'Publish only on PASS. -->')
assert 'BEFORE EVERY PUBLISH' in S.f['index.html']; S.changed.add('index.html')
S.f['js/menus.js'], nv = bump(S.f['js/menus.js'], 'Checked', [
    'A quick test now runs before every publish: tools/quick-test.js (published with the game) checks that every script file parses, that the version tags and the changelog agree, then boots the game, runs a Devtest battle with every unit type on both sides, gives queued and patrol orders, and fails on any script error. It takes about 40 seconds. The note at the top of the page says how to run it.',
    'The test hooks are part of the game now, switched on only by the test, so it checks exactly the files that get published.',
])
S.changed.add('js/menus.js')
for k in list(S.f):
    if '(vNEW)' in S.f[k]: S.f[k] = S.f[k].replace('(vNEW)', '(v%s)' % nv); S.changed.add(k)
S.set_v(nv); S.save(); print('ok', nv, sorted(S.changed))
