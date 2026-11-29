// the Great Clench's road network from above (overview + a junction), to compare road versions
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  await ready(); await p.evaluate(c => window.bootWithT(Object.assign(JSON.parse(c), { map: 'isthmus', _shown: true })), cfg); await inB();
  const info = await p.evaluate(() => { window.__setSpeed(0); const T = window.game._transit(), R = T.roads, G = window.game._G(); const out = { map: G.mapName || '', n: R.length, len: Math.round(R.reduce((a, L) => a + L.len, 0)) }, J = [];
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { let best = 1e9, bp = null;
      for (const a of R[i].pts) for (const c of R[j].pts) { const d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (d < best) { best = d; bp = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; } }
      if (best < 12) J.push(bp); }
    out.J = J.filter(q => !G.zones.some(z => Math.hypot(z.x - q[0], z.z - q[1]) < z.r + 25)).slice(0, 4); return out; });
  console.log(JSON.stringify(info));
  await p.evaluate(() => { window.game._camTo(0, 0, 900); const c = window.game._cam(); c.pitch = 1.35; c.yaw = 0; });
  await p.waitForTimeout(5000); await p.screenshot({ path: `${process.argv[3]}_map.png`, timeout: 300000 });
  for (let i = 0; i < Math.min(2, info.J.length); i++) { const [x, z] = info.J[i];
    await p.evaluate(([x, z]) => { window.game._camTo(x, z, 55); const c = window.game._cam(); c.pitch = 1.1; c.yaw = 0; }, [x, z]);
    await p.waitForTimeout(5000); await p.screenshot({ path: `${process.argv[3]}_j${i}.png`, timeout: 300000 }); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
