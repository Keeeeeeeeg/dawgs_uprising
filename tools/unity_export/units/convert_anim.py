import json,struct,os,glob,numpy as np
W=os.environ.get('UNITS_WORK','out_units');A=W+'/anim';D=W+'/deaths';OUT=W+'/conv/anim';os.makedirs(OUT,exist_ok=True)
for f in sorted(glob.glob(A+'/*.json')):
    kit=os.path.basename(f)[:-5];d=json.load(open(f))
    if 'err' in d: print('ERR',kit,d['err'][:200]);continue
    takes=dict(d['takes'])
    if os.path.exists(D+'/'+kit+'.json'):
        dd=json.load(open(D+'/'+kit+'.json'))
        if 'err' in dd and not dd.get('takes'): print('death err',kit)
        else:
            assert dd['bones']==[b[0] for b in d['bones']],kit
            takes.update(dd['takes'])
    nb=len(d['bones']);st=nb*7+1;buf=bytearray();tk=[]
    for name,t in takes.items():
        F=np.array(t['fr'],dtype=np.float64).reshape(t['n'],st)
        for b in range(nb):
            o=b*7;F[:,o+2]*=-1;F[:,o+3]*=-1;F[:,o+4]*=-1
        e={'name':name,'dt':t['dt'],'n':t['n'],'loop':bool(t.get('loop')),'off':len(buf)}
        for k in ('speed','stride','len','kneel'):
            if k in t and t[k] is not None: e[k]=t[k]
        buf+=F.astype(np.float32).tobytes();tk.append(e)
    bones=[]
    for n,par,p,q in d['bones']:
        bones.append({'name':n,'parent':par,'p':[p[0],p[1],-p[2]],'q':[-q[0],-q[1],q[2],q[3]]})
    J=json.dumps({'kit':kit,'bones':bones,'takes':tk,'hipW':d['hipW'],'stride':st}).encode()
    with open(OUT+'/'+kit+'.dwa','wb') as o: o.write(b'DWA1');o.write(struct.pack('<i',len(J)));o.write(J);o.write(buf)
    print(kit,len(tk),len(buf)>>10,'k',end='  ')
