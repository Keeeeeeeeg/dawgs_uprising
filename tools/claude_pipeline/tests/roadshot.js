// roads: find where two roads meet (or run side by side) in Devtest and photograph it from above; prints road counts and lengths
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 240000 });
  const info = await p.evaluate(() => { window.__setSpeed(0); const T = window.game._transit(), R = T.roads, out = { n: R.length, len: Math.round(R.reduce((a, L) => a + L.len, 0)) }, J = [];
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { let best = 1e9, bp = null;
      for (const a of R[i].pts) for (const c of R[j].pts) { const d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (d < best) { best = d; bp = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; } }
      if (best < 10) J.push(bp); }
    const G = window.game._G(); out.J = J.filter(q => !G.zones.some(z => Math.hypot(z.x - q[0], z.z - q[1]) < z.r + 30)).slice(0, 3); return out; });
  console.log(JSON.stringify(info));
  const pick = info.J.length ? info.J : [[0, 0]];
  for (let i = 0; i < Math.min(2, pick.length); i++) { const [x, z] = pick[i];
    await p.evaluate(([x, z]) => { window.game._camTo(x, z, 46); const c = window.game._cam(); c.pitch = 1.05; }, [x, z]);
    await p.waitForTimeout(5000); await p.screenshot({ path: `${process.argv[3]}_j${i}.png`, timeout: 300000 }); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
