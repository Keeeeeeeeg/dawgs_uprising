// node probe_silo_crane.js <map> <out.json>: quays (animated cranes), sea lanes (freighters), each HQ's silo spot, and the
// geometry the Unity port rebuilds them from: the freighter, the HQ silo (wall kit part) and the ICBM
const fs=require('fs'),boot=require('./boot');
(async()=>{const [map,out,nAI]=[process.argv[2],process.argv[3],+process.argv[4]||1];
  const {b,p,srv}=await boot(map,nAI);
  const R=await p.evaluate(()=>{const g=window.game,G=g._G();
    const geo=(gm)=>{const P=gm.attributes.position,C=gm.attributes.color,N=gm.attributes.normal,idx=gm.index,n=idx?idx.count:P.count,pos=[],col=[],nor=[];
      for(let t=0;t<n;t++){const v=idx?idx.getX(t):t;pos.push(+P.getX(v).toFixed(4),+P.getY(v).toFixed(4),+P.getZ(v).toFixed(4));
        col.push(C?+C.getX(v).toFixed(3):1,C?+C.getY(v).toFixed(3):1,C?+C.getZ(v).toFixed(3):1);if(N)nor.push(+N.getX(v).toFixed(3),+N.getY(v).toFixed(3),+N.getZ(v).toFixed(3));}
      return {pos,col,nor};};
    return g._ev(`(()=>{
      const T=TRANSIT,quays=[];for(const zid in (T.quays||{})){const Q=T.quays[zid],Z=G.zones[zid];
        quays.push({zid:+zid,name:Z.name,walledPort:!!(Z.wall&&Z.wall.port),wall:Q.wall,crane:Q.crane,berth:Q.berth,apprs:Q.apprs,ang:Q.ang,e:Q.e,sh:Q.sh,top:Q.top==null?null:Q.top,stack:Q.stack,hasCrane:!!Q.cr});}
      const lanes=(T.sea||[]).map(L=>({pts:L.pts,len:L.len,qA:L.qA?L.qA.z.id:-1,qB:L.qB?L.qB.z.id:-1}));
      const silos=G.zones.filter(z=>z.type==='hq').map(z=>{const s=G.siloSpot(z);return {zid:z.id,name:z.name,x:s.x,z:s.z,y:z.y,gate:z.gate||0,walled:!!z.wall,light:!!(zoneVis[z.id]&&zoneVis[z.id].wall&&zoneVis[z.id].wall.light)};});
      return {quays,lanes,silos,QY,MSL:G.MISSILE||G.BALANCE.missile};})()`)
      ;});
  // geometry (once per map is fine; the same on every map)
  const GEO=await p.evaluate(()=>{const g=window.game;
    return g._ev(`(()=>{const pack=(gm)=>{const P=gm.attributes.position,C=gm.attributes.color,idx=gm.index,n=idx?idx.count:P.count,pos=[],col=[];
        for(let t=0;t<n;t++){const v=idx?idx.getX(t):t;pos.push(+P.getX(v).toFixed(4),+P.getY(v).toFixed(4),+P.getZ(v).toFixed(4));col.push(C?+C.getX(v).toFixed(3):1,C?+C.getY(v).toFixed(3):1,C?+C.getZ(v).toFixed(3):1);}
        return {pos,col};};
      const CC=[0xa83c28,0x2e5c80,0xc8942e,0x46703a,0x8c8c84];
      const ship=pack(packGeo('cargo',{HULL:hexC(0x2e3c48),RED:hexC(0x7a2418),DECK:hexC(0x55504a),WHITE:hexC(0xdedbd2),DARK:hexC(0x1a1a1a),GLASS:hexC(0x2a4252),
        FUNNEL:hexC(0x9c2c1c),BLACK:hexC(0x161616),STEEL:hexC(0x74767a),C0:hexC(CC[0]),C1:hexC(CC[1]),C2:hexC(CC[2]),C3:hexC(CC[3]),C4:hexC(CC[4])}));
      const sg=walledGeo('silo'),silo={};for(const k in sg)if(sg[k])silo[k]=pack(sg[k]);
      const icbm=pack(ICBM_GEO);
      return {ship,silo,icbm,WALL_KY:G.WALL_KY};})()`);});
  fs.writeFileSync(out,JSON.stringify({map,...R,geo:GEO}));
  console.log(map,'quays',R.quays.length,R.quays.map(q=>q.name+(q.walledPort?'(walled)':'')+(q.hasCrane?' crane':'')).join(', '),'| lanes',R.lanes.length,'| silos',R.silos.map(s=>s.name+(s.walled?' walled':'')+(s.light?' light':'')).join(', '));
  console.log('geo ship tris',GEO.ship.pos.length/9,'silo',Object.keys(GEO.silo).map(k=>k+':'+GEO.silo[k].pos.length/9).join(' '),'icbm',GEO.icbm.pos.length/9);
  await b.close();srv.close();})().catch(e=>{console.log('ERR',e);process.exit(1)});
