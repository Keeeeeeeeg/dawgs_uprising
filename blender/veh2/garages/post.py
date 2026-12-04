# python post.py <key>: out/<key>_{col,ao,nor,mask}.png -> tex/<key>_c.jpg, _n.jpg, _m.png (AO and worn edges folded into the colour)
import sys,numpy as np
from PIL import Image,ImageFilter
k=sys.argv[1];O='/home/claude/garage/out/';T='/home/claude/garage/tex/'
import os;os.makedirs(T,exist_ok=True)
col=np.asarray(Image.open(O+k+'_col.png').convert('RGB')).astype(np.float32)/255
aoI=Image.open(O+k+'_ao.png').convert('L');aoI=aoI.filter(ImageFilter.GaussianBlur(1.2)).resize((col.shape[1],col.shape[0]),Image.BICUBIC)
ao=np.asarray(aoI).astype(np.float32)/255
nor=np.asarray(Image.open(O+k+'_nor.png').convert('RGB')).astype(np.float32)/255
mk=Image.open(O+k+'_mask.png').convert('RGB');mkf=np.asarray(mk.resize((col.shape[1],col.shape[0]),Image.BILINEAR)).astype(np.float32)/255
glow=mkf[...,1:2]
aoS=np.clip(ao,0,1)[...,None];aoE=1-(1-aoS)*.78*(1-glow)   # AO darkens (not the glowing parts)
nz=nor[...,2:3]*2-1;edge=np.clip((1-nz)*5.0-.15,0,1)*(1-glow)   # bevels in the baked normals = worn edges
lin=col**2.2
lin=lin*aoE
lin=lin+(np.clip(lin*1.7+.035,0,1)-lin)*edge*.55
out=np.clip(lin,0,1)**(1/2.2)
Image.fromarray((out*255+.5).astype(np.uint8)).save(T+k+'_c.jpg',quality=88,optimize=True)
Image.fromarray((nor*255+.5).astype(np.uint8)).save(T+k+'_n.jpg',quality=90,optimize=True)
mk.save(T+k+'_m.png',optimize=True)
print('ok',out.shape)
