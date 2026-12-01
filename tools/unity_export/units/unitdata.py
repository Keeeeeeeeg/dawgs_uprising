# out_units/{conv,meta.json} -> UnitData/ (copy that folder into the Unity project's root, next to Assets/)
import json,base64,os,glob,gzip,shutil,sys
W=os.environ.get('UNITS_WORK','out_units');WEB=os.environ.get('DAWGS_WEB','../../web/live');C=W+'/conv';U=sys.argv[1] if len(sys.argv)>1 else W+'/UnitData'
d=json.load(open(W+'/meta.json'));os.makedirs(C+'/tex/flags',exist_ok=True)
for k,v in d['flags'].items():
    if v.startswith('data:'): open(C+'/tex/flags/'+k+'.png','wb').write(base64.b64decode(v.split(',',1)[1]))
m={'unitScale':d['UNIT_SCALE'],'skinK':d['SKIN_K'],'flagb2':d['flagb2'],'vk':{t:{'rig':v['rig'],'trk':v.get('trk',[]),'wheels':v.get('wheels',[]),'scK':v.get('scK',1)} for t,v in d['vk'].items()},'vscale':d['vscale']}
shutil.rmtree(U,ignore_errors=True)
for s in ('models','anim','tex'): os.makedirs(U+'/'+s,exist_ok=True)
json.dump(m,open(U+'/units_meta.json','w'))
for f in glob.glob(C+'/*.dwu'): open(U+'/models/'+os.path.basename(f)+'.gz','wb').write(gzip.compress(open(f,'rb').read(),6))
for f in glob.glob(C+'/anim/*.dwa'): open(U+'/anim/'+os.path.basename(f)+'.gz','wb').write(gzip.compress(open(f,'rb').read(),6))
shutil.copytree(C+'/tex/gen',U+'/tex/gen');shutil.copytree(C+'/tex/flags',U+'/tex/flags')
for x in json.load(open(C+'/_textures.json')):
    if x.startswith('gen/'): continue
    dst=U+'/tex/'+(x[4:] if x.startswith('tex/') else x);os.makedirs(os.path.dirname(dst),exist_ok=True);shutil.copy(WEB+'/'+x,dst)
print('wrote',U)
