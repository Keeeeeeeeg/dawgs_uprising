# (27.33) remove the two gun-pit revetments (walls, rims, deck, ammo crates, lamps, floor stripes) from the Fortress model
# (WALLED.fort in data/battle-data.js). Triangles are grouped by shared vertices; a group goes when its box centre lies
# within 2.8 model units of a pit centre (FORT_LAYOUT.pits), it is small and below .65 high. The landing-pad lamps nearby stay.
import json,base64,struct,sys,math
path=sys.argv[1]
s=open(path).read()
pre='DAWGS_FILL("WALLED",JSON.parse(\''
i=s.index(pre)+len(pre);j=s.index("'))",i)
d=json.loads(s[i:j]);F=d['fort']
P=base64.b64decode(F['p']);R=base64.b64decode(F['r'])
q=struct.unpack('<%dh'%(len(P)//2),P);nt=len(q)//9;assert nt==len(R)
par=list(range(nt))
def fd(x):
  while par[x]!=x:
    par[x]=par[par[x]];x=par[x]
  return x
vm={}
for t in range(nt):
  for v in range(3):
    k=q[t*9+v*3:t*9+v*3+3]
    if k in vm:
      a,b=fd(vm[k]),fd(t)
      if a!=b:par[a]=b
    else:vm[k]=t
comps={}
for t in range(nt):comps.setdefault(fd(t),[]).append(t)
pits=[(4.4,4.8),(4.4,-4.8)];drop=set();nd=0
for ts in comps.values():
  xs=[q[t*9+v*3]/1000 for t in ts for v in range(3)];ys=[q[t*9+v*3+1]/1000 for t in ts for v in range(3)];zs=[q[t*9+v*3+2]/1000 for t in ts for v in range(3)]
  cx=(min(xs)+max(xs))/2;cz=(min(zs)+max(zs))/2
  if max(ys)<.65 and math.hypot(max(xs)-min(xs),max(zs)-min(zs))<8 and any(math.hypot(cx-a,cz-b)<2.8 for a,b in pits):
    drop.update(ts);nd+=1
keep=[t for t in range(nt) if t not in drop]
print('triangles',nt,'groups dropped',nd,'triangles dropped',len(drop),'left',len(keep))
NP=b''.join(struct.pack('<9h',*q[t*9:t*9+9]) for t in keep);NR=bytes(R[t] for t in keep)
np_=base64.b64encode(NP).decode();nr=base64.b64encode(NR).decode()
assert s.count(F['p'])==1 and s.count(F['r'])==1
s=s.replace(F['p'],np_,1).replace(F['r'],nr,1)
open(path,'w').write(s)
