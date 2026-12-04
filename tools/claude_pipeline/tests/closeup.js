// close-up of hatches at a base in devtest: node closeup.js url zone out d pitch yaw dx dz [demolishTypes]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const [url,zone,out,d,pitch,yaw,dx,dz,dem]=process.argv.slice(2);
  const p = await b.newPage({ viewport: { width: +(process.env.W||1000), height: +(process.env.H||700) } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs=[];addEventListener('error', e => window.__errs.push(String(e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(m=>window.bootWithT({map:m,mode:'ffa',fog:false,ai:[{p:0,team:0}],devtest:true,noStartZones:true,passiveAI:true,easyAI:true,_shown:true}),process.env.MAP||'isthmus');
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  const zs=zone.split(',');
  console.log(await p.evaluate(([zs,dem])=>{const G=window.game._G();const c=document.getElementById('cmd');if(c)c.style.display='none';let n=0;
    for(const zn of zs){const z=G.zones.find(q=>q.name===zn);if(!z)continue;for(const pl of z.plots.filter(p=>p.inBase&&p.fac&&(dem||'').split('/').includes(p.fac.type)))if(G.applyCmd(0,{k:'demolish',zid:z.id,pi:pl.i}).ok)n++;}return 'demolished '+n;},[zs,dem]));
  await p.waitForTimeout(+(process.env.WAIT||6000));
  if(process.env.JS)console.log('js',await p.evaluate(process.env.JS));
  if(process.env.UNTIL){await p.evaluate(s=>window.__setSpeed(s),+(process.env.SPD||3));await p.waitForFunction(process.env.UNTIL,null,{timeout:900000});}
  let i=0;for(const zn of zs){await p.evaluate(([zn,d,pitch,yaw,dx,dz])=>{const G=window.game._G(),z=G.zones.find(q=>q.name===zn);const c=window.__cam;if(dx==='pad'){const w=G.fortW(z,G.FORT_LAYOUT.pad.x,G.FORT_LAYOUT.pad.z);c.x=w.x;c.z=w.z;}else if(String(dx).startsWith('pit')){const q=G.FORT_LAYOUT.pits[+dx.slice(3)],w=G.fortW(z,q[0],q[1]);c.x=w.x;c.z=w.z;}else if(String(dx).startsWith('f')){const sl=G.milSlots(z)[+dx.slice(1)];c.x=sl.x;c.z=sl.z;c.yaw=Math.atan2(-Math.cos(sl.ang),-Math.sin(sl.ang))+(+yaw||0);c.d=+d;c.pitch=+pitch;return;}else if(String(dx).startsWith('s')){const sl=G.milSlots(z)[+dx.slice(1)];c.x=sl.x+(+dz||0);c.z=sl.z;}else{c.x=z.x+(+dx||0);c.z=z.z+(+dz||0);}c.d=+d;c.pitch=+pitch;c.yaw=+yaw;window.__setSpeed(0);},[zn,d,pitch,yaw,dx,dz]);
    await p.waitForTimeout(2500);await p.screenshot({path:out+(i++)+'.png'});}
  console.log('err',JSON.stringify(await p.evaluate(()=>window.__errs.slice(0,3))));
  await b.close(); })();
