const boot=require('../boot'),fs=require('fs');
(async()=>{const {b,p,srv}=await boot('twinvalleys',1,{render:true});
 const r=await p.evaluate(()=>{try{return window.game._ev(`(()=>{const o={UNIT_SCALE,SKIN_K,vk:{},flags:{},flagb2:null,vscale:VSCALE};
   for(const t in VKX){let m;try{m=vkMesh({id:-7777,type:t,f:0,def:UTYPES[t]||UTYPES.tech,ang:0,x:0,z:0},t);}catch(e){o.vk[t]={rig:VKX[t].rig,err:String(e)};continue;}const ud=m.userData;
     o.vk[t]={rig:VKX[t].rig,trk:(ud.trk||[]).map(T=>({side:T.side,hw:T.hw,kb:T.kb})),wheels:(ud.wheels||[]).map(g=>({r:g.userData.r,roll:g.userData.roll})),scK:ud.scK||1};}
   const keys=['dawgs','legion','ash','covenant','storm','mange','locals','rebel','tide','canton','lumen'];
   for(const k of keys)for(let d=1;d<=4;d++){try{const t=FLAGS.tex(k,d);const im=t.image;o.flags[k+'_'+d]=im.toDataURL('image/png');}catch(e){o.flags[k+'_'+d]='ERR '+e;}}
   const dd=SKINT.flagb2;if(dd){const top=dd.rig.muz,gy=dd.bones[dd.bones.findIndex(b=>b[0]==='gun')][2][1];o.flagb2={y:(top[1]+dd.rig.arms[1]+dd.rig.torso[1]-gy-.06)*SKIN_K,w:1.6*SKIN_K,h:1.05*SKIN_K};}
   o.factions=G.FACTIONS.map(F=>({name:F.name,flag:F.flag,div:F.div,color:F.color}));
   return JSON.stringify(o);})()`);}catch(e){return JSON.stringify({err:String(e.stack||e)});}});
 fs.writeFileSync('out_units/meta.json',r);console.log(r.length);await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
