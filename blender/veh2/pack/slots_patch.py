# Fewer files (the artifact holds at most 511): each unit picture carries its mask in its right half (one .webp, no _m.png),
# and the Blender-kit vehicles (rig.oneTex) use one texture set close and far (no _vL_ files).
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old); assert n == cnt, (n, old[:110]); s = s.replace(old, new)
rep("""    Promise.all([img('tex/thumbs/'+t+'.webp'),img('tex/thumbs/'+t+'_m.png')]).then(([b,mk])=>{
      const W=b.width,H=b.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
      x.drawImage(mk,0,0,W,H);const M=x.getImageData(0,0,W,H).data;let FD=null;""",
"""    img('tex/thumbs/'+t+'.webp').then(b=>{   // (v25.82) the picture on the left, its masks on the right of one file
      const W=b.width/2,H=b.height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
      x.drawImage(b,W,0,W,H,0,0,W,H);const M=x.getImageData(0,0,W,H).data;let FD=null;""")
rep("x.clearRect(0,0,W,H);x.drawImage(b,0,0);const id=", "x.clearRect(0,0,W,H);x.drawImage(b,0,0,W,H,0,0,W,H);const id=")
rep("const x=VKX[t].tex+'_v'+L;", "const x=VKX[t].tex+'_v'+(VKX[t].rig&&VKX[t].rig.oneTex?'':L);   // (v25.82) Blender-kit vehicles: one texture set near and far")
rep("    'Both have new pictures on their buttons and cards.',\n", "    'Both have new pictures on their buttons and cards.',\n    'Unit pictures and the new vehicles\\' textures are packed into fewer files (the game had reached the most files it can hold).',\n")
open(dst, 'w', encoding='utf-8').write(s); print('ok')
