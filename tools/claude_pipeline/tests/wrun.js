// node wrun.js <url> <seconds>: Great Isthmus with AIs at 3x for a while: script errors? what's Crossway doing?
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  p.on('pageerror', e => console.log('pageerror:', String(e.stack || e).slice(0, 600)));
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.bootWithT === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.bootWithT({ map: 'isthmus', mode: 'teams', fog: false, ai: [{ p: 0, team: 1, diff: 'hard' }, { p: 1, team: 1, diff: 'hard' }, { p: 2, team: 2, diff: 'hard' }, { p: 3, team: 2, diff: 'hard' }] }));
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.evaluate(() => window.__setSpeed(3));
  const T = +(process.argv[3] || 120); for (let t = 0; t < T; t += 30) { await p.waitForTimeout(30000);
    const s = await p.evaluate(() => { const G = window.game._G(), z = G.zones.find(o => o.name === 'Crossway'); const near = G.units.filter(u => u.alive && Math.hypot(u.x - z.x, u.z - z.z) < 85);
      return { t: Math.round(G.time), owner: z.owner, gate: !!z.gateU, near: near.length, inside: near.filter(u => Math.hypot(u.x - z.x, u.z - z.z) < 68).length, errs: window.__errs.length }; });
    console.log(JSON.stringify(s)); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  await b.close(); })();
