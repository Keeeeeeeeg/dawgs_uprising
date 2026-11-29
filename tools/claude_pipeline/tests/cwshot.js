const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForFunction(() => { const l = document.getElementById('loadScreen'); return !l || l.hidden; }, null, { timeout: 120000 });
  const z = await p.evaluate(() => { const G = window.game._G(); window.__setSpeed(0); const z = G.zones.find(z => z.bigWall); return { x: z.x, z: z.z, g: z.gate || 0, ap: z.wall.ap }; });
  const shots = [['cw1', 0, 0, 200, .62, 0], ['cw2', 1, z.ap + 6, 32, .28, 2.6], ['cw3', 0, z.ap, 26, .3, .9]];
  for (const [n, mode, r, d, pitch, yawOff] of shots) {
    await p.evaluate(([zz, mode, r, d, pitch, yawOff]) => { const ang = zz.g + (mode ? Math.PI / 2 + .15 : 0); const x = zz.x + Math.cos(ang) * r, y = zz.z + Math.sin(ang) * r;
      window.game._camTo(x, y, d); const c = window.game._cam(); c.pitch = pitch; c.yaw = -ang + yawOff; }, [z, mode, r, d, pitch, yawOff]);
    await p.waitForTimeout(4000); await p.screenshot({ path: process.argv[3] + '/' + n + '.png', timeout: 300000 }); console.log('shot', n); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
