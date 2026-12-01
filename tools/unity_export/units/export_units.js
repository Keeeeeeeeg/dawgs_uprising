const boot=require('../boot'),fs=require('fs'),path=require('path');
const OUT=process.argv[2]||'out_units/raw';const ONLY=process.argv[3]?process.argv[3].split(','):null;
fs.mkdirSync(OUT,{recursive:true});
(async()=>{const {b,p,srv}=await boot('twinvalleys',1,{render:true});
 console.log(await p.evaluate(()=>{try{window.game._ev(`window.__UX={makeUnitMesh,mkSkin,vkMesh,UTYPES,SKINT,VKX,FACTIONS,UNIT_SCALE,meshes,scene,SKIN_K,VSCALE};0`);return 'ok';}catch(e){return 'ERR '+e;}}));
 await p.addScriptTag({path:require('path').join(__dirname,'page_export.js')});
 const skip=new Set(['bld','pit','cvreactor','cvshield','cvengine','cvbridge','cvcomms','cvsensor','cvlife','cvbay']);
 const info=await p.evaluate(()=>({types:Object.keys(__UX.UTYPES),kits:Object.keys(__UX.SKINT),vkx:Object.keys(__UX.VKX),fac:__UX.FACTIONS.map(F=>[F.name,F.color])}));
 fs.writeFileSync(OUT+'/_info.json',JSON.stringify(info));
 const items=[];
 for(const t of info.types){if(skip.has(t))continue;for(const f of [0,1,2])items.push(['u',t,f]);}
 for(const k of info.kits)for(const f of [0,1])items.push(['kit',k,f]);
 for(const k of ['ltT','ltD','ltA'])if(info.vkx.includes(k))for(const f of [0,1])items.push(['vk',k,f]);
 const todo=items.filter(it=>(!ONLY||ONLY.includes(it[1]))&&!fs.existsSync(path.join(OUT,it.join('_')+'.json')));console.log('todo',todo.length);
 // build them all first so textures load, then serialise
 const built=await p.evaluate((todo)=>{const X=__UX;window.__uxM={};const err={};
   for(const [k,t,f] of todo){const key=k+'_'+t+'_'+f;try{let m;
     if(k==='u'){const u={id:-7777,type:t,f,def:X.UTYPES[t],ang:0,x:0,z:0,vx:0,vz:0,alive:true,hp:1,maxHp:1,deployT:0,deployed:false};m=X.makeUnitMesh(u);X.scene.remove(m);X.meshes.delete(-7777);
       if(m.userData.shadow)X.scene.remove(m.userData.shadow);if(m.userData.trails)for(const q of m.userData.trails)X.scene.remove(q.l);}
     else if(k==='kit'){m=new THREE.Group();const u={id:-7777,type:t,f,ang:0,x:0,z:0};m.userData.sk=X.mkSkin(u,m);m.userData.muz=[m.userData.sk.muz];}
     else{m=X.vkMesh({id:-7777,type:'tech',f,def:X.UTYPES.tech,ang:0,x:0,z:0},t);}
     window.__uxM[key]=m;}catch(e){err[key]=String(e&&e.stack||e).slice(0,300);}}
   return err;},todo);
 console.log('build errors',JSON.stringify(built,null,1));
 // wait for textures
 await p.waitForTimeout(8000);
 for(const [k,t,f] of todo){const key=k+'_'+t+'_'+f;if(built[key])continue;
   const r=await p.evaluate((key)=>{const m=window.__uxM[key];try{return JSON.stringify(__uxSer(m));}catch(e){return JSON.stringify({err:String(e.stack||e)});}},key);
   fs.writeFileSync(path.join(OUT,key+'.json'),r);process.stdout.write(key+' '+(r.length>>10)+'k  ');}
 console.log('\ndone');await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
