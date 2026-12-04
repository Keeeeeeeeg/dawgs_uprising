const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs=[];addEventListener('error', e => window.__errs.push(String(e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(m=>window.bootWithT({map:m,mode:'ffa',fog:false,ai:[{p:0,team:0}],devtest:true,noStartZones:true,passiveAI:true,easyAI:true,_shown:true}),'isthmus');
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  console.log(await p.evaluate(()=>{const G=window.game._G(),z=G.zones.find(q=>q.name==='Fort Hail');const pl=z.plots.find(p=>p.fac&&p.fac.type==='motorpool');pl.fac.prodT=.05;window.__pl=pl;
    return JSON.stringify({x:pl.x,z:pl.z,ang:pl.ang,state:pl.fac.state,pstate:pl.fac.pstate,garage:G.BALANCE.garage});}));
  await p.waitForFunction(()=>window.game._G().units.some(u=>u.emerge&&u.emerge.pi===window.__pl.i),null,{timeout:120000});
  console.log(await p.evaluate(()=>{const G=window.game._G();const u=G.units.find(u=>u.emerge&&u.emerge.pi===window.__pl.i);const e=u.emerge;return JSON.stringify({type:u.type,k:e.k,t:e.t,T:e.T,fx:e.fx,fz:e.fz,tx:e.tx,tz:e.tz,ux:u.x,uz:u.z});}));
  for(let i=0;i<8;i++){await p.waitForTimeout(400);console.log(await p.evaluate(()=>{const G=window.game._G(),z=G.zones.find(q=>q.name==='Fort Hail'),v=window.__plotVis()[z.id][window.__pl.i];let gk=null;v.fac.traverse(o=>{if(o.userData.gk)gk=o.userData.gk;});
    const u=G.units.find(u=>u.emerge&&u.emerge.pi===window.__pl.i);return 'time '+G.time.toFixed(2)+' gk.o '+(gk&&gk.o.toFixed(2))+' shutter '+(gk&&gk.mov.shutter&&gk.mov.shutter.scale.y.toFixed(2))+' emerge '+(u?u.emerge.t.toFixed(2):'-');}));}
  console.log('err',JSON.stringify(await p.evaluate(()=>window.__errs.slice(0,3))));
  await b.close(); })();
