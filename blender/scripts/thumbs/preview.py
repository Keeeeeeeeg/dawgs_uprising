import sys, json, os
from PIL import Image, ImageDraw, ImageChops
import numpy as np
U=['rifle','mg','at','sniper','flagb','bmar','marine','marineB','crew','ltank','mtank','htank','aagun']
team=np.array([int(sys.argv[1][i:i+2],16) for i in (0,2,4)],float)/255 if len(sys.argv)>1 else np.array([.3,.63,.24])
out=sys.argv[2] if len(sys.argv)>2 else 'preview.png'; SRC=sys.argv[3] if len(sys.argv)>3 else 'out'
fl=Image.new('RGB',(256,170),tuple(int(c*255) for c in team));d=ImageDraw.Draw(fl);d.rectangle([0,0,255,30],fill=(30,30,30));d.rectangle([0,139,255,169],fill=(30,30,30));d.ellipse([98,55,158,115],fill=(240,240,230))
def comp(u,W,H):
    b=np.asarray(Image.open(f'{SRC}/{u}.png').convert('RGBA').resize((W,H),Image.LANCZOS),float)/255
    m=np.asarray(Image.open(f'{SRC}/{u}_mask.png').convert('RGB').resize((W,H),Image.LANCZOS),float)/255
    rgb=b[...,:3]*(1-m[...,:1]+m[...,:1]*team)
    if os.path.exists(f'{SRC}/{u}.json'):
        q=json.load(open(f'{SRC}/{u}.json'))['flag'];P=[(x*W,y*H) for x,y in q]
        # affine: image (0,0)->P0, (w,0)->P1, (0,h)->P2 ; invert for sampling
        a=np.array([[P[1][0]-P[0][0],P[2][0]-P[0][0]],[P[1][1]-P[0][1],P[2][1]-P[0][1]]]);inv=np.linalg.inv(a)
        ys,xs=np.mgrid[0:H,0:W];uv=np.tensordot(inv,np.stack([xs-P[0][0],ys-P[0][1]]),1)
        F=np.asarray(fl,float)/255;fu=np.clip((uv[0]*255).astype(int),0,255);fv=np.clip((uv[1]*169).astype(int),0,169)
        fs=F[fv,fu];g=m[...,1:2];rgb=rgb*(1-g)+fs*b[...,:3]*g
    return Image.fromarray((np.dstack([rgb,b[...,3:]])*255).clip(0,255).astype('uint8'),'RGBA')
W,H=240,180;sheet=Image.new('RGB',(W*7,(H+16)*2),(34,38,34));d=ImageDraw.Draw(sheet)
for i,u in enumerate(U):
    t=comp(u,W,H);x,y=(i%7)*W,(i//7)*(H+16);tile=Image.new('RGBA',(W,H),(52,58,52,255));tile.alpha_composite(t);sheet.paste(tile.convert('RGB'),(x,y+16));d.text((x+4,y+2),u,fill=(230,230,230))
sheet.save(out)
