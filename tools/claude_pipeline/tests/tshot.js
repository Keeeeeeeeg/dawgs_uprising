// node tshot.js <url> <outdir>: start a Great Isthmus battle and take a few views
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW||800), height: +(process.env.VH||480) } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.bootWithT === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  const t0 = Date.now();
  await p.evaluate(() => window.bootWithT({ map: 'isthmus', mode: 'teams', fog: false, ai: [{ p: 1, team: 1, diff: 'normal' }, { p: 2, team: 2, diff: 'normal' }, { p: 3, team: 2, diff: 'normal' }] }));
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  console.log('battle up in', Date.now() - t0, 'ms');
  await p.evaluate(() => window.__setSpeed(0)); await p.waitForTimeout(4000);
  const views = [['hq', -970, -30, 160], ['middle', -250, 60, 220], ['dock', -470, -100, 140], ['rim', -1000, -420, 260], ['city', 0, 0, 150]];
  for (const [n, x, z, d] of views) { await p.evaluate(([x, z, d]) => window.game._camTo(x, z, d), [x, z, d]); await p.waitForTimeout(3500); await p.screenshot({ path: process.argv[3] + '/' + n + '.png', timeout: 240000 }); console.log('shot', n, Date.now() - t0); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  const info = await p.evaluate(() => { const G = window.game._G(); return { zones: G.zones.length, n: G.factions.length, camMax: window.game._cam().d, ports: G.zones.filter(z => z.port).map(z => z.name) }; });
  console.log(JSON.stringify(info)); await b.close(); })();
