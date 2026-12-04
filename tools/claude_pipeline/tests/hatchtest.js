// build-hatch visual test: devtest isthmus; empty two slots at a base, buy a barracks into one, screenshot it rising
// node hatchtest.js <url> <zone> <outPrefix> [d] [pitch] [yaw]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const [url,zone,out,d,pitch,yaw]=process.argv.slice(2);
  const p = await b.newPage({ viewport: { width: +(process.env.W||1100), height: +(process.env.H||760) } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; const ce = console.error.bind(console);
    console.error = (...a) => { try { window.__errs.push(a.map(x => x && x.stack ? x.stack : String(x)).join(' ').slice(0, 400)); } catch (e) {} ce(...a); };
    addEventListener('error', e => window.__errs.push('uncaught: ' + (e.error && e.error.stack || e.message).slice(0, 400))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(m=>window.bootWithT({map:m,mode:'ffa',fog:false,ai:[{p:0,team:0}],devtest:true,noStartZones:true,passiveAI:true,easyAI:true,_shown:true}),'isthmus');
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  const cam=await p.evaluate(([zone,d,pitch,yaw])=>{const G=window.game._G(),z=G.zones.find(q=>q.name===zone);window.__Z=z;const c=window.__cam;c.x=z.x;c.z=z.z;c.d=+d||55;c.pitch=+pitch||1.05;c.yaw=+yaw||0;
    // the bar along the bottom off
    const hb=document.getElementById('hideBar')||[...document.querySelectorAll('button')].find(e=>/HIDE BAR/i.test(e.textContent));if(hb)hb.click();
    // empty the slots: demolish every inBase building but the helipad
    const ps=z.plots.filter(p=>p.inBase&&p.fac&&p.fac.type!=='helipad');const r=ps.map(p=>JSON.stringify(G.applyCmd(0,{k:'demolish',zid:z.id,pi:p.i})));return r.join(' ');},[zone,d,pitch,yaw]);
  console.log('demolish',cam);
  await p.waitForTimeout(2500);
  const shot=async(n)=>{await p.evaluate(()=>window.__setSpeed(0));await p.waitForTimeout(700);await p.screenshot({path:out+n+'.png'});console.log('shot',n,await p.evaluate(()=>{const z=window.__Z,ps=z.plots.filter(p=>p.inBase&&p.fac);return ps.map(p=>p.fac.type+':'+p.fac.state+':'+(p.fac.t/p.fac.T).toFixed(2)).join(' ');}));await p.evaluate(s=>window.__setSpeed(s),+(process.env.SPD||1));};
  await shot('a');
  console.log('buy',await p.evaluate(()=>{const G=window.game._G(),z=window.__Z;const r=[JSON.stringify(G.applyCmd(0,{k:'buyfac',zid:z.id,type:'barracks'}))];if(z.type==='fortress'){r.push(JSON.stringify(G.applyCmd(0,{k:'battery',zid:z.id,i:0})));r.push(JSON.stringify(G.applyCmd(0,{k:'battery',zid:z.id,i:1})));}return r.join(' ');}));
  await p.waitForTimeout(700);await shot('b');
  for(const [k,n] of [[.25,'c'],[.55,'d'],[.85,'e']]){await p.waitForFunction(k=>{const z=window.__Z,pl=z.plots.find(p=>p.inBase&&p.fac&&p.fac.type==='barracks');return pl&&(pl.fac.state!=='building'||pl.fac.t/pl.fac.T>=k);},k,{timeout:600000});await shot(n);}
  await p.waitForFunction(()=>{const z=window.__Z,pl=z.plots.find(p=>p.inBase&&p.fac&&p.fac.type==='barracks');return pl&&pl.fac.state!=='building';},null,{timeout:600000});await p.waitForTimeout(+(process.env.FW||1500));await shot('f');
  console.log('errors',JSON.stringify(await p.evaluate(()=>[...new Set(window.__errs)].slice(0,5))));
  await b.close(); })();
