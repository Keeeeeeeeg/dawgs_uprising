# test copy of a split site: the same hooks as mktest.py + mkt.py, applied across its files
import sys
sys.path.insert(0, '/home/claude/v2619')
from dsite import Site, copy_site
src, dst = sys.argv[1], sys.argv[2]
copy_site(src, dst); S = Site(dst)
S.rep("  hordeGo(){return !!(act({k:'hordeGo'})||{}).ok;},\n", "  hordeGo(){return !!(act({k:'hordeGo'})||{}).ok;},\n  _act:act,_cam:()=>cam,_camTo:(x,z,d)=>{camGoal=null;cam.x=x;cam.z=z;if(d)cam.d=d;},_G:()=>G,_traffic:()=>TRAFFIC,_fall:()=>FALL,_crater:(x,z,r)=>crater(x,z,r),_crrec:()=>CRREC,_issueAt:(sx,sy,f,sh)=>issueAt(sx,sy,f,sh),_sel:ids=>{selected=new Set(ids);},_A:()=>A,_transit:()=>TRANSIT,\n")
S.rep("let game=null,cfg=null;\n", "let game=null,cfg=null;Object.defineProperty(window,'game',{get:()=>game});Object.defineProperty(window,'cfg',{get:()=>cfg});window.startDevtest=()=>startDevtest();window.bootWithT=c=>bootWith(c);window._Music=()=>Music;window.quitT=()=>quitToMenu();window._MP=()=>MP;window._renderMP=()=>renderMP();\n")
S.rep("return {sync,stop:()=>sync(false),scene:i=>{if(R)R.scene(i);},advance:s=>{if(R)R.advance(s);}};\n})();", "return {sync,stop:()=>sync(false),scene:i=>{if(R)R.scene(i);},advance:s=>{if(R)R.advance(s);}};\n})();MenuBG.sync=()=>{};")
a = "const renderer=new THREE.WebGLRenderer({canvas:glCanvas,antialias:true,powerPreference:'high-performance'});"
S.rep(a, a + "if(window.__noRender){renderer.render=()=>{};renderer.compile=()=>{};renderer.shadowMap.enabled=false;}")
a = "function proj(x,y,z){pv.set(x,y,z).project(camera);return {x:(pv.x+1)/2*VW,y:(1-pv.y)/2*VH,ok:pv.z<1&&pv.z>-1};}"
S.rep(a, a + "window.__proj=(x,y,z)=>proj(x,y,z);window.__setSpeed=v=>setSpeed(v);window.__shown=u=>shown(u);window.__sel=()=>selected;window.__ME=()=>ME;window.__issueAt=(x,y,f,sh)=>issueAt(x,y,f,sh);window.__R={renderer,scene,meshes,camera};")
S.save(); print('test copy', dst, sorted(S.changed))
