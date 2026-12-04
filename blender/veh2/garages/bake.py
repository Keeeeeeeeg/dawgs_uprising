# python bake.py <mp|af> <key> [size] [ao_spp]  -> out/<key>_{col,ao,nor,mask}.png + out/<key>.json (parts, rig)
import sys,json,os,importlib,time;sys.path.insert(0,'/home/claude/garage')
from gklib import *
which,key=sys.argv[1],sys.argv[2];size=int(sys.argv[3]) if len(sys.argv)>3 else 2048;aospp=int(sys.argv[4]) if len(sys.argv)>4 else 32
os.makedirs('/home/claude/garage/out',exist_ok=True);out='/home/claude/garage/out/'+key
s=reset();pv,rig=importlib.import_module(which).build()
w=D.worlds.new('w');s.world=w
t0=time.time();objs=realize();print('realized',len(objs),stats(objs),round(time.time()-t0,1))
unwrap(objs);print('unwrapped',round(time.time()-t0,1))
bake_all(objs,out,size,aospp);print('baked',round(time.time()-t0,1))
parts=export(objs,pv)
json.dump({'parts':parts,'rig':rig,'pivots':{k:[v[0],v[2],-v[1]] for k,v in pv.items()}},open(out+'.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=out+'.blend')
print('exported',{k:v['n']//3 for k,v in parts.items()},round(time.time()-t0,1))
