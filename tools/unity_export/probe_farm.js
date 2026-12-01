// node probe_farm.js <map> <nAI> <out.json>: each ring farm's walk-grid changes when it falls to rubble (the web's farmStamp),
// its gate cells, hub, capture pad and fighting decks, for the Unity slice
const fs=require('fs'),boot=require('./boot');
(async()=>{const [map,nAI,out]=[process.argv[2],+process.argv[3]||1,process.argv[4]];
  const {b,p,srv}=await boot(map,nAI);
  const R=await p.evaluate(()=>{const G=window.game._G(),RFM=G.BALANCE.ringFarm,pass=G._pass,GW=G.GW,GH=G.GH,CELL=G.CELL,X0=G.X0,Z0=G.Z0,TD=Math.PI/180;
    const loc=(z,x,zz)=>{const g=z.gate||0,c=Math.cos(g),s=Math.sin(g),dx=x-z.x,dz=zz-z.z;return [dx*c+dz*s,dz*c-dx*s];};
    const wld=(z,a,b)=>{const g=z.gate||0,c=Math.cos(g),s=Math.sin(g);return [z.x+a*c-b*s,z.z+a*s+b*c];};
    function stamp(z,st,P){const D=RFM.D[z.farm.size],R=D.Ro+2.4,blk=[],gate=[];
      const hub=new Set(D.hub[st].map(q=>q[0]+','+q[1])),rd=D.roads.map(t=>[t,Math.cos(t*TD),Math.sin(t*TD)]);
      const road=(a,b)=>{for(const [t,c,s] of rd)if(a*c+b*s>0&&Math.abs(b*c-a*s)<D.rw/2+.6)return t;return null;};
      for(let j=Math.max(0,Math.floor((z.z-R-Z0)/CELL));j<=Math.min(GH-1,Math.floor((z.z+R-Z0)/CELL));j++)
        for(let i=Math.max(0,Math.floor((z.x-R-X0)/CELL));i<=Math.min(GW-1,Math.floor((z.x+R-X0)/CELL));i++){
          const k=j*GW+i,lb=loc(z,X0+(i+.5)*CELL,Z0+(j+.5)*CELL),a=lb[0],b=lb[1],r=Math.hypot(a,b);if(r>R)continue;
          const bin=Math.floor((((Math.atan2(b,a)/TD)%360)+360)%360/3)%120,rq=road(a,b);let block=false,g=false;
          if(r>D.Ro-1.6&&r<D.Ro+2&&D.wo[st][bin]==='1'){if(rq==null)block=true;else if(rq===D.gate&&!st)g=true;}
          if(!block&&r>D.Ri-1.4&&r<D.Ri+1.4&&D.wi[st][bin]==='1'&&rq==null)block=true;
          if(!block&&r<D.Ri){let n=0;for(const da of [-.8,0,.8])for(const db of [-.8,0,.8])if(hub.has(Math.floor(a+da)+','+Math.floor(b+db)))n++;if(n>=3)block=true;}
          if(block)blk.push(k);if(g)gate.push(k);}
      return {blk,gate};}
    return G.zones.filter(z=>z.farm).map(z=>{const Q=z.farm,D=RFM.D[Q.size],orig=new Map((Q.cells||[]).map(c=>[c[0],c[1]]));
      const s0=stamp(z,0),s1=stamp(z,1),B0=new Set(s0.blk),B1=new Set(s1.blk);
      const open=[],openV=[],close=[];for(const k of B0)if(!B1.has(k)){open.push(k);openV.push(orig.has(k)?orig.get(k):1);}
      for(const k of B1)if(!B0.has(k)&&pass[k])close.push(k);
      let mism=0;for(const k of B0)if(pass[k]!==0)mism++;
      const H=D.hub[0];let ha=0,hb=0;for(const q of H){ha+=q[0]+.5;hb+=q[1]+.5;}const hub=wld(z,ha/H.length,hb/H.length),pad=wld(z,D.pad[0],D.pad[1]);
      const decks=D.od.map(d=>wld(z,Math.cos(d*TD)*(D.Ro-1.25),Math.sin(d*TD)*(D.Ro-1.25)).concat([D.ny[0],0])).concat(D.id.map(d=>wld(z,Math.cos(d*TD)*(D.Ri-1.2),Math.sin(d*TD)*(D.Ri-1.2)).concat([D.ny[1],1])));
      const gd=wld(z,Math.cos(D.gate*TD)*D.Ro,Math.sin(D.gate*TD)*D.Ro);
      return {name:z.name,size:Q.size,open,openV,close,gate:Q.gateCells?Array.from(Q.gateCells):s0.gate,gate2:s0.gate.length,hub,pad,decks,gd,mism,M:RFM[Q.size],ny:D.ny};});});
  fs.writeFileSync(out,JSON.stringify(R));console.log(R.map(f=>`${f.name} ${f.size} open ${f.open.length} close ${f.close.length} gate ${f.gate.length}/${f.gate2} mism ${f.mism}`).join('\n'));
  await b.close();srv.close();})().catch(e=>{console.log('ERR',e);process.exit(1)});
