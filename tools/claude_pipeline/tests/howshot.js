const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 560 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  const c = await p.evaluate(() => { const act = window.game._act, c = window.game._cam(); const x = c.x + 30, z = c.z + 60;
    act({ k: 'devspawn', type: 'how', x, z, n: 1, enemy: false }); window.__setSpeed(0); return { x, z }; });
  const shots = [['h1', 2.4, .32, 14], ['h2', -.9, .28, 13]];
  for (const [n, yaw, pitch, d] of shots) {
    await p.evaluate(([x, z, d, yaw, pitch]) => { window.game._camTo(x, z, d); const c = window.game._cam(); c.yaw = yaw; c.pitch = pitch; }, [c.x, c.z, d, yaw, pitch]);
    await p.waitForTimeout(3500); await p.screenshot({ path: process.argv[3] + '/' + n + '.png', timeout: 300000 }); console.log('shot', n); }
  // an enemy in range: it should slew and raise the gun
  await p.evaluate(([x, z]) => { const act = window.game._act; act({ k: 'devspawn', type: 'mtank', x: x - 30, z: z + 28, n: 1, enemy: true, attack: false }); window.__setSpeed(1); }, [c.x, c.z]);
  await p.waitForTimeout(9000); await p.evaluate(() => window.__setSpeed(0));
  await p.evaluate(([x, z]) => { window.game._camTo(x, z, 15); const c = window.game._cam(); c.yaw = 1.2; c.pitch = .3; }, [c.x, c.z]);
  await p.waitForTimeout(3500); await p.screenshot({ path: process.argv[3] + '/h3.png', timeout: 300000 }); console.log('shot h3');
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
