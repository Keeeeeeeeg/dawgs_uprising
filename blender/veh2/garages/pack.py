# python pack.py <site>: out/{motorpool,foundry}.json + tex/*  ->  <site>/data/garage-data.js, <site>/tex/bld/<type>_{c,n}.jpg, _m.png
import sys,json,hashlib,shutil,os
site=sys.argv[1];G='/home/claude/garage/'
kit={}
for typ in ('motorpool','foundry'):
    if not os.path.exists(G+'out/'+typ+'.json'):continue
    J=json.load(open(G+'out/'+typ+'.json'));texv={}
    for k,ext in (('c','jpg'),('n','jpg'),('m','png')):
        src=G+'tex/'+typ+'_'+k+'.'+ext;dst=site+'/tex/bld/'+typ+'_'+k+'.'+ext;shutil.copy(src,dst)
        texv[k]=hashlib.sha256(open(src,'rb').read()).hexdigest()[:8]
    J['rig']=J.get('rig',{})
    if typ=='motorpool':J['rig']['beacon']=[.25,4.1,-1.45]   # the mast's beacon (blinks)
    kit[typ]={'tex':typ,'texv':texv,'parts':J['parts'],'pivots':J['pivots'],'rig':J['rig']}
hdr=('// (27.34, Andrew) the baked garages: Motor Pool and Artillery Foundry (blender/veh2/garages). Read by js/battle.js (gkBuild):\n'
     '// parts = int16 mm positions, uint16 uv, int8 normals (true metres, front +z); maps tex/bld/<tex>_c.jpg, _n.jpg, _m.png (R army colour, G glow)\n')
open(site+'/data/garage-data.js','w').write(hdr+'window.GARAGE_KIT='+json.dumps(kit,separators=(',',':'))+';\n')
print({k:{p:v['n']//3 for p,v in kit[k]['parts'].items()} for k in kit},os.path.getsize(site+'/data/garage-data.js'))
