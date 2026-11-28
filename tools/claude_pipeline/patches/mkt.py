# test copy: mktest hooks + projection/speed/selection hooks
import sys, subprocess
src, dst = sys.argv[1], sys.argv[2]
subprocess.run(['python3', '/home/claude/v89/mktest.py', src, dst], check=True)
s = open(dst, encoding='utf-8').read()
a = "function proj(x,y,z){pv.set(x,y,z).project(camera);return {x:(pv.x+1)/2*VW,y:(1-pv.y)/2*VH,ok:pv.z<1&&pv.z>-1};}"
assert s.count(a) == 1
s = s.replace(a, a + "window.__proj=(x,y,z)=>proj(x,y,z);window.__setSpeed=v=>setSpeed(v);window.__shown=u=>shown(u);window.__sel=()=>selected;window.__ME=()=>ME;window.__issueAt=(x,y,f,sh)=>issueAt(x,y,f,sh);window.__R={renderer,scene,meshes,camera};")
open(dst, 'w', encoding='utf-8').write(s); print('hooked', dst)
