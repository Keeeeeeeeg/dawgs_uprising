// 27.19: Keegan's H-175 howitzer in Devtest: stowed, then an enemy in range: it deploys its spades, raises the gun, fires, opens its doors, throws the case
//   node howshot2.js <url> <outdir>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 360, height: 220 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const bad = []; p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  const c = await p.evaluate(() => { const act = window.game._act, c = window.game._cam(); const x = c.x + 30, z = c.z + 60;
    act({ k: 'devspawn', type: 'how', x, z, n: 1, enemy: false }); window.__setSpeed(0); return { x, z }; });
  await p.waitForTimeout(500);
  const st = () => p.evaluate(() => { const G = window.game._G(), u = G.units.find(q => q.type === 'how' && q.alive); if (!u) return null; const m = window.__R.meshes.get(u.id), ud = m && m.userData;
    let cas = 0; window.__R.scene.traverse(o => { if (o.isMesh && o.visible && o.geometry && o.geometry.parameters && o.geometry.parameters.radiusTop === .088) cas++; });
    return { x: +u.x.toFixed(1), z: +u.z.toFixed(1), dep: u.deployed, dT: +(u.deployT || 0).toFixed(2), tgt: !!(u.target && u.target.alive), mode: u.mode, cd: +(u.cd||0).toFixed(2),
      spade: ud && ud.spadeProg != null ? +ud.spadeProg.toFixed(2) : 'none', gEl: ud && ud.gEl != null ? +(ud.gEl * 57.3).toFixed(1) : 'none', door: ud && ud.doorOpen != null ? +ud.doorOpen.toFixed(2) : 'none', bk: ud ? +ud.bk[0].toFixed(2) : 0, rk: ud ? +(ud.rk || 0).toFixed(2) : 0, cas }; });
  console.log('stowed', JSON.stringify(await st()));
  const shoot = async (n, yaw, pitch, d, at) => { await p.evaluate(([x, z, d, yaw, pitch]) => { window.game._camTo(x, z, d); const c = window.game._cam(); c.yaw = yaw; c.pitch = pitch; }, [at.x, at.z, d, yaw, pitch]);
    console.log('mark', n); };
  await shoot('h1_stowed', 2.4, .3, 13, c);
  await p.evaluate(([x, z]) => { const act = window.game._act; act({ k: 'devspawn', type: 'mtank', x: x - 55, z: z + 30, n: 2, enemy: true, attack: false }); window.__setSpeed(1); }, [c.x, c.z]);
  let firstShot = null, caseSeen = false, doorSeen = false; const log = [];
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); const s = await st(); if (!s) break; log.push(s);
    if (!firstShot && s.bk > .3) { firstShot = i; await p.evaluate(() => window.__setSpeed(0)); await shoot('h2_fire', 1.9, .22, 15, s); await p.evaluate(() => window.__setSpeed(1)); }
    if (!doorSeen && s.door > .6) { doorSeen = true; await p.evaluate(() => window.__setSpeed(0)); await shoot('h3_doors', 3.6, .25, 11, s); await p.evaluate(() => window.__setSpeed(1)); }
    if (!caseSeen && s.cas > 0 && doorSeen) { caseSeen = true; await p.evaluate(() => window.__setSpeed(0)); await shoot('h4_case', 3.3, .2, 10, s); await p.evaluate(() => window.__setSpeed(1)); } }
  console.log('log', log.filter((_, i) => i % 3 === 0).map(s => JSON.stringify(s)).join('\n'));
  await p.evaluate(() => window.__setSpeed(0)); const s = await st(); await shoot('h5_deployed', 1.2, .3, 15, s || c);
  // the shell in flight from the side, far
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); console.log('bad', JSON.stringify(bad.slice(0, 8))); await b.close(); })();
