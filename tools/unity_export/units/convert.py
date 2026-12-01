# raw unit exports (three.js scene graphs, game axes) -> DWU1 files for the Unity importer (Unity axes)
import json,base64,struct,hashlib,os,sys,glob,re
import numpy as np
W=os.environ.get('UNITS_WORK','out_units');WEB=os.environ.get('DAWGS_WEB','../../web/live');RAW=W+'/raw';OUT=W+'/conv';TEXO=OUT+'/tex';os.makedirs(TEXO,exist_ok=True)
info=json.load(open(RAW+'/_info.json'))
def hexc(h): return np.array([(h>>16&255)/255,(h>>8&255)/255,(h&255)/255])
TEAM=[hexc(c) for _,c in info['fac']]
DT={'f32':np.float32,'u16':np.uint16,'u8':np.uint8,'i8':np.int8,'i16':np.int16,'u32':np.uint32}
def arr(a):
    x=np.frombuffer(base64.b64decode(a['d']),dtype=DT[a['t']]).astype(np.float64)
    if a.get('norm'):
        x=x/{'u8':255,'i8':127,'u16':65535,'i16':32767}.get(a['t'],1)
    return x.reshape(-1,a['n'])
texmap={}
BLOB=dict((b,p) for p,b in re.findall(r'"([^"]+)":"/_blob/([0-9a-f]+)"',open(WEB+'/js/assets.js').read()))
def tex(t):
    if not t: return None
    if 'src' in t:
        s=t['src']
        if s.startswith('_blob/'): s=BLOB.get(s[6:],s)
        return s
    if 'data' in t:
        raw=base64.b64decode(t['data'].split(',',1)[1]);h=hashlib.md5(raw).hexdigest()[:12]
        p='gen/'+h+'.png';fp=os.path.join(TEXO,p)
        if not os.path.exists(fp): os.makedirs(os.path.dirname(fp),exist_ok=True);open(fp,'wb').write(raw)
        return p
    return None
def matdesc(m):
    U=m.get('uniforms') or {}
    g=m.get
    d={'type':g('type'),'key':g('key'),'color':g('color'),'emissive':g('emissive'),'shin':g('shininess'),'spec':g('specular'),'vc':g('vertexColors'),
       'transparent':g('transparent'),'opacity':g('opacity'),'side':g('side'),'alphaTest':g('alphaTest'),'blending':g('blending'),'depthWrite':g('depthWrite'),
       'map':tex(g('map')),'mapWrap':(g('map') or {}).get('wrap'),'normal':tex(g('normalMap')),'emissiveMap':tex(g('emissiveMap')),'alphaMap':tex(g('alphaMap'))}
    if 'tMask' in U: d['mask']=tex(U['tMask']['tex'])
    if 'uTeam' in U: d['team']=True
    if 'uRimK' in U: d['rim']=U['uRimK']['num']
    if 'dTex' in U: d['detail']={'tex':tex(U['dTex']['tex']),'mean':U['dMean']['v3'],'k':U['dK']['num'],'s':U['dS']['num']}
    if 'uS' in U and m['key']=='vktrk': d['track']=True
    fr=m.get('frag') or ''
    g=re.search(r'totalEmissiveRadiance\+=mkk\.g\*vec3\(([^)]*)\)\*([0-9.]+)',fr)
    if g: d['glow']=[float(x)*float(g.group(2)) for x in g.group(1).split(',')]
    return d
def conv_geo(g,colsets=None):
    A=g['attrs'];out={}
    P=arr(A['position']);n=len(P)
    if g['draw'][1] not in (None,) and g['draw'][1]!=float('inf') and g['draw'][1] is not None and g['draw'][1]<10**9: pass
    P=P[:, :3].copy();P[:,2]*=-1;out['pos']=P.astype(np.float32)
    if 'normal' in A: N=arr(A['normal'])[:, :3].copy();N[:,2]*=-1;out['nrm']=N.astype(np.float32)
    if 'uv' in A: out['uv']=arr(A['uv'])[:, :2].astype(np.float32)
    if 'color' in A: out['col']=arr(A['color'])[:, :3]
    if 'skinIndex' in A:
        out['bi']=arr(A['skinIndex']).astype(np.int32);out['bw']=arr(A['skinWeight']).astype(np.float32)
    if g['index']:
        I=np.frombuffer(base64.b64decode(g['index']['d']),dtype=DT[g['index']['t']]).astype(np.int32)
    else: I=np.arange(n,dtype=np.int32)
    I=I.reshape(-1,3)[:,[0,2,1]].reshape(-1)
    out['idx']=I;out['groups']=g['groups']
    return out
def mat_q(q): return [-q[0],-q[1],q[2],q[3]]
def mat_m(e):  # three column-major 16 -> unity row-major with z flip (S M S)
    M=np.array(e,dtype=np.float64).reshape(4,4).T
    S=np.diag([1,1,-1,1]);M=S@M@S
    return M.reshape(-1).tolist()
def write(key,models):
    # models: list of raw dicts for faction 0,1(,2) of the same thing
    d0=models[0];nodes=[];buf=bytearray();meshes=[]
    def put(a,dt):
        nonlocal buf
        off=len(buf);b=np.ascontiguousarray(a,dtype=dt).tobytes();buf+=b;return [off,len(b)]
    geomesh={}
    for n in d0['nodes']:
        p=n['p'][:];p[2]=-p[2]
        o={'name':n['name'] or n['role'] or ('n%d'%n['i']),'bone':n['type']=='Bone','role':n['role'],'parent':n['parent'],'p':p,'q':mat_q(n['q']),'s':n['s'],'vis':n['vis'],'type':n['type'],'cast':n['cast'],'ud':n['ud']}
        if 'geo' in n and n['type'] in ('Mesh','SkinnedMesh'):
            gi=n['geo']
            if gi not in geomesh:
                G=conv_geo(d0['geos'][gi]);m={'n':len(G['pos']),'groups':G['groups']}
                m['pos']=put(G['pos'],np.float32)
                if 'nrm' in G: m['nrm']=put(G['nrm'],np.float32)
                if 'uv' in G: m['uv']=put(G['uv'],np.float32)
                if 'bi' in G: m['bi']=put(G['bi'],np.int32);m['bw']=put(G['bw'],np.float32)
                if 'col' in G:
                    c0=G['col'];a=np.zeros_like(c0);b=c0.copy()
                    others=[]
                    for k,dm in enumerate(models[1:],start=1):
                        nn=dm['nodes'][n['i']] if n['i']<len(dm['nodes']) else None
                        if nn and 'geo' in nn:
                            g2=dm['geos'][nn['geo']];
                            if g2['attrs']['position']['d']==d0['geos'][gi]['attrs']['position']['d'] and 'color' in g2['attrs']:
                                others.append((k,arr(g2['attrs']['color'])[:, :3]))
                    if others:
                        k,c1=others[0];dT=TEAM[0]-TEAM[k]
                        a=np.where(np.abs(dT)>1e-3,(c0-c1)/np.where(np.abs(dT)>1e-3,dT,1),0.0)
                        if len(c0): a[np.abs(c0-c1).max(axis=1)<1.5/255]=0
                        b=c0-a*TEAM[0]
                        if len(others)>1:
                            k2,c2=others[1];pred=b+a*TEAM[k2];err=np.abs(pred-c2).max() if pred.size else 0.0
                            m['teamErr']=float(err)
                    m['col']=put(b,np.float32)
                    if a.size and np.abs(a).max()>1e-4: m["team"]=put(a,np.float32)
                m['idx']=put(G['idx'],np.int32)
                geomesh[gi]=len(meshes);meshes.append(m)
            o['mesh']=geomesh[gi];o['mats']=n['mat']
        if 'skin' in n:
            o['skin']={'bones':n['skin']['bones'],'bind':[mat_m(n['skin']['inv'][i*16:i*16+16]) for i in range(len(n['skin']['bones']))]}
        if n.get('sprite'): o['sprite']=True;o['mats']=n['mat']
        nodes.append(o)
    mats=[matdesc(m) for m in d0['mats']]
    # which materials differ between factions (canvas textures painted per army)
    for k,dm in enumerate(models[1:],start=1):
        for i,m in enumerate(dm['mats']):
            if i<len(mats) and m.get('map') and d0['mats'][i].get('map') and m['map']!=d0['mats'][i]['map']:
                mats[i].setdefault('perFac',{})[k]=tex(m['map'])
    J=json.dumps({'key':key,'nodes':nodes,'meshes':meshes,'mats':mats}).encode()
    with open(os.path.join(OUT,key+'.dwu'),'wb') as f:
        f.write(b'DWU1');f.write(struct.pack('<i',len(J)));f.write(J);f.write(buf)
    return mats
if __name__=='__main__':
    groups={}
    for f in glob.glob(RAW+'/*.json'):
        b=os.path.basename(f)[:-5]
        if b.startswith('_'): continue
        k,_,fac=b.rpartition('_');groups.setdefault(k,{})[int(fac)]=f
    alltex=set();rep=[]
    only=sys.argv[1:] or None
    for k in sorted(groups):
        if only and k not in only: continue
        fs=groups[k];ms=[json.load(open(fs[i])) for i in sorted(fs)]
        mats=write(k,ms)
        for m in mats:
            for t in ('map','normal','mask','emissiveMap','alphaMap'):
                if m.get(t): alltex.add(m[t])
            if m.get('detail'): alltex.add(m['detail']['tex'])
            for v in (m.get('perFac') or {}).values(): alltex.add(v)
        rep.append(k)
    json.dump(sorted(alltex),open(OUT+'/_textures.json','w'),indent=0)
    print(len(rep),'models',len(alltex),'textures')
