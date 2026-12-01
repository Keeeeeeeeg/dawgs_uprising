const boot=require('../boot'),fs=require('fs'),path=require('path');
const OUT='out_units/deaths';fs.mkdirSync(OUT,{recursive:true});const ONLY=process.argv[2]?process.argv[2].split(','):null;
(async()=>{const {b,p,srv}=await boot('twinvalleys',1,{render:true});
 console.log(await p.evaluate(()=>{try{window.game._ev(`window.__RX={ev:(c)=>window.game._ev(c),mkSkin,skinTick,UTYPES,SKINT,scene,camera,SKIN_K,UNIT_SCALE,abClip,CLIPS,HITC,mcDieTick};0`);return 'ok';}catch(e){return 'ERR '+e;}}));
 await p.addScriptTag({path:require('path').join(__dirname,'page_deaths.js')});
 const kits=await p.evaluate(()=>Object.keys(__RX.SKINT));
 for(const k of kits){if(ONLY&&!ONLY.includes(k))continue;const f=path.join(OUT,k+'.json');if(fs.existsSync(f))continue;
   const r=await p.evaluate((k)=>{try{return JSON.stringify(__recDeaths(k));}catch(e){return JSON.stringify({err:String(e.stack||e)});}},k);
   fs.writeFileSync(f,r);process.stdout.write(k+' '+(r.length>>10)+'k ');}
 console.log('\ndone');await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
