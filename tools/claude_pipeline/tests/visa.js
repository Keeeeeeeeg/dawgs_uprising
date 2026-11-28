// node vis.js <url> <outdir>: a Devtest battle; Heavy AAs up close, then every unit type at strategic zoom
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 680 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  const c = await p.evaluate(() => { const G = window.game._G(), act = window.game._act, c = window.game._cam();
    const x = c.x + 30, z = c.z + 60; act({ k: 'devspawn', type: 'flak', x, z, n: 1, enemy: false }); act({ k: 'devspawn', type: 'qaa', x: x + 14, z, n: 1, enemy: false }); 
    const types = Object.keys(G.UTYPES).filter(k => { const t = G.UTYPES[k]; return !t.noRecruit && !t.cvsys && !t.mange && t.cost > 0 && !t.naval; });
    types.forEach((t, i) => act({ k: 'devspawn', type: t, x: c.x - 120 + (i % 9) * 22, z: c.z + 150 + Math.floor(i / 9) * 22, n: 1, enemy: i % 2 === 1 }));
    window.__setSpeed(0); return { x, z }; });
  await p.waitForTimeout(1500);
  const shots = [['fk', c.x, c.z, 11], ['fk2', c.x, c.z, 10], ['qa', c.x + 14, c.z, 10], ['qa2', c.x + 14, c.z, 9]];
  for (const [n, x, z, d] of shots) { await p.evaluate(([x, z, d]) => window.game._camTo(x, z, d), [x, z, d]); if (n.endsWith('2')) await p.evaluate(() => { const c = window.game._cam(); c.yaw += 2.2; c.pitch = .55; }); await p.waitForTimeout(3500); await p.screenshot({ path: process.argv[3] + '/' + n + '.png', timeout: 240000 }); console.log('shot', n); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
