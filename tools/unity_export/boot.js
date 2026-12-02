// boots the web game headless on a map (skirmish, AI opponents) and hands back the page
const serve=require('./serve');
module.exports=async function boot(mapId,nAI,{render=false}={}){
  const {chromium}=require('playwright');
  const srv=await serve(),url='http://127.0.0.1:'+srv.address().port+'/index.html';
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--js-flags=--max-old-space-size=6144','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1280,height:720}});
  await p.addInitScript(([m,n,nr])=>{window.__dawgsTest=true;if(nr)window.__noRender=true;window.__errs=[];
    addEventListener('error',e=>window.__errs.push(String(e.error&&e.error.stack||e.message)));
    try{localStorage.setItem('ventora.setup',JSON.stringify({map:m,mode:'ffa',fog:false,locals:true,ai:Array.from({length:n},(_,i)=>({p:i,team:0}))}));}catch(e){}},[mapId,nAI,!render]);
  await p.route(/cdnjs\.cloudflare\.com\/.*three/,r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'text/javascript'}));
  await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/,r=>r.abort());
  p.on('pageerror',e=>console.log('pageerror',String(e).slice(0,300)));
  await p.goto(url,{waitUntil:'load',timeout:240000});
  await p.waitForFunction(()=>typeof window.startDevtest==='function',null,{timeout:120000});
  await p.waitForFunction(()=>!window.DAWGS_LOAD||window.DAWGS_LOAD.ready||window.DAWGS_LOAD.err,null,{timeout:240000});
  await p.evaluate(()=>document.getElementById('startGame').click());
  await p.waitForFunction(()=>window.game&&window.game._G&&window.game._G().time>=0&&window.game._scene,null,{timeout:300000});
  await p.waitForTimeout(1500);
  return {b,p,srv};
};
