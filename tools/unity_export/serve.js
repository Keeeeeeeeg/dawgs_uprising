// static server for the web game (web/live) used by the map exporter, with the two test hooks the exporter needs
// patched in on the fly (the published files are not changed): battle.js hands out the scene, the unit meshes and
// the ground mesh (and _ev, an eval inside its scope, for the unit exporter), sim.js hands out the walk grids.
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.env.DAWGS_WEB||path.resolve(__dirname,'../../web/live');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.css':'text/css'};
const PATCH={
  'js/battle.js':s=>s.replace('...(window.__dawgsTest?{_act:act,','...(window.__dawgsTest?{_ev:(c)=>eval(c),_scene:()=>scene,_meshes:()=>meshes,_terrain:()=>terrainMesh,_renderer:()=>renderer,_act:act,'),
  'js/sim.js':s=>s.replace('X0,Z0,CELL,GW,GH});\n  return G;','X0,Z0,CELL,GW,GH,_pass:pass,_wpass:wpass});\n  return G;'),
};
module.exports=()=>new Promise(res=>{const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';
  const f=path.join(ROOT,path.normalize(u));
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end();}
  const rel=path.relative(ROOT,f).split(path.sep).join('/');
  r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});
  if(PATCH[rel]){const s0=fs.readFileSync(f,'utf8'),s1=PATCH[rel](s0);if(s1===s0)console.warn('exporter hook not patched into '+rel+' (the game changed?)');return r.end(s1);}
  fs.createReadStream(f).pipe(r);});
  s.listen(0,'127.0.0.1',()=>res(s));});
