// node export.js <mapId> <nAI> <outDir>: boots the web game on a map and writes the Unity slice's data files
const fs=require('fs'),path=require('path'),boot=require('./boot');
(async()=>{const [map,nAI,out]=[process.argv[2],+process.argv[3]||1,process.argv[4]];const t0=Date.now();
  const {b,p,srv}=await boot(map,nAI);
  await p.addScriptTag({content:fs.readFileSync(__dirname+'/inpage.js','utf8')});
  const MP={twinvalleys:2,fourcrowns:4,hexfall:6,isthmus:8,devtest:2};await p.evaluate(m=>{window.__maxPlayers=m;},MP[map]||nAI+1);
  const R=await p.evaluate(()=>window.__dawgsExport());
  fs.mkdirSync(path.join(out,'Baked'),{recursive:true});
  {const fd=fs.openSync(path.join(out,'world.bytes'),'w');const hd=Buffer.alloc(8);hd.write('DWG1',0);hd.writeInt32LE(R.entryCount,4);fs.writeSync(fd,hd);
   for(let a=0;a<R.entryCount;a+=150){const part=await p.evaluate(([a,b])=>window.__xBank(a,b),[a,Math.min(R.entryCount,a+150)]);fs.writeSync(fd,Buffer.from(part,'base64'));}
   fs.closeSync(fd);}
  fs.writeFileSync(path.join(out,'materials.json'),JSON.stringify({mats:R.materials}));
  fs.writeFileSync(path.join(out,'textures.json'),JSON.stringify({texs:R.textures.map(t=>({i:t.i,name:t.name,wrap:t.wrap,file:t.data?t.file:'',src:t.src,w:t.w,h:t.h}))}));
  for(const t of R.textures)if(t.data)fs.writeFileSync(path.join(out,'Baked',t.file),Buffer.from(t.data,'base64'));
  fs.writeFileSync(path.join(out,'instances.json'),JSON.stringify({protos:R.protos}));
  fs.writeFileSync(path.join(out,'terrain.json'),JSON.stringify(R.terrain,null,1));
  fs.writeFileSync(path.join(out,'height1025.raw'),Buffer.from(R.height,'base64'));
  fs.writeFileSync(path.join(out,'splat1024.raw'),Buffer.from(R.splat,'base64'));
  fs.writeFileSync(path.join(out,'map.json'),JSON.stringify(R.map));
  console.log(JSON.stringify(R.stats));console.log('secs',(Date.now()-t0)/1000);
  await b.close();srv.close();})().catch(e=>{console.log('ERR',e);process.exit(1)});
