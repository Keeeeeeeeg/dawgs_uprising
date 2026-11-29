// HUD panels: Armies (top right), Messages (left, after they fade), a selection toast (top centre)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => { window.__dawgsTest = true; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 240000 });
  await p.evaluate(() => { const G = window.game._G(), c = window.game._cam(), act = window.game._act; act({ k: 'devspawn', type: 'rifle', x: c.x + 30, z: c.z + 30, n: 5, enemy: true, attack: true }); });
  await p.waitForTimeout(14000);
  const log = await p.evaluate(() => [...document.querySelectorAll('#logBody div')].map(d => [d.textContent.slice(0, 40), getComputedStyle(d).opacity]));
  console.log(JSON.stringify(log));
  await p.evaluate(() => document.getElementById('bMil').click()); await p.waitForTimeout(400);
  await p.screenshot({ path: process.argv[3] + '_hud.png', timeout: 300000 });
  await b.close(); })();
