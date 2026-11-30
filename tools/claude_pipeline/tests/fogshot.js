// fog of war look: a Skirmish with fog on, the camera at the edge of what you can see, screenshots at several zoom distances
//   node fogshot.js <url> <outprefix> [map id] [dists=60,120,220]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const map = process.argv[4] || '', dists = (process.argv[5] || '60,120,220').split(',').map(Number);
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  if (map) { const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
    await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, map]); await inB(); }
  const info = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(); const me = G.factions.findIndex(f => f.player);
    const hq = G.zones.find(z => z.owner === me && (z.type === 'hq' || z.hq)) || G.zones.find(z => z.owner === me);
    // the nearest fogged cell from the HQ, along +x
    return { map: G.mapName, fog: !!G.fog, me, hq: hq && [hq.x, hq.z], VGW: G.VGW, VGH: G.VGH, vis: G.vis ? G.vis.reduce((a, v) => a + (v ? 1 : 0), 0) : -1 }; });
  console.log(JSON.stringify(info));
  const [hx, hz] = info.hq; const tx = hx + (+process.env.DX || 70), tz = hz + (+process.env.DZ || 0);
  let k = 0;
  for (const d of dists) { await p.evaluate(([x, z, d]) => { window.game._camTo(x, z, d); const c = window.game._cam(); c.pitch = +(window.__PITCH || .95); }, [tx, tz, d]);
    await p.waitForTimeout(3500); await p.screenshot({ path: `${process.argv[3]}_d${d}.png`, timeout: 300000 }); k++; }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
