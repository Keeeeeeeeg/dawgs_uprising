// terrain props (rocks, ruins, wrecks, bunkers) lying on a road's drawn asphalt, per map
//   node propcheck.js <url> map1,map2,...
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  for (const m of process.argv[3].split(',')) { await ready();
    if (m === 'devtest') await p.evaluate(() => window.startDevtest()); else await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, m]);
    await inB();
    const r = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(), T = window.game._transit(), props = G.propAt ? [] : [];
      const hw = L => L.rt === 'highway' ? 6.2 : L.rt === 'dirt' ? 2.3 : 3.1; let n = 0, on = 0; const ex = [];
      for (let i = 0; ; i++) { const q = G.propAt(i); if (!q) break; n++; if (q.type === 'site' || q.type === 'story') continue;
        let best = 1e9; for (const c of q.circles) for (const L of T.roads) for (let k = 1; k < L.pts.length; k++) { const a = L.pts[k - 1], bb = L.pts[k], dx = bb[0] - a[0], dz = bb[1] - a[1]; let t = ((c.x - a[0]) * dx + (c.z - a[1]) * dz) / (dx * dx + dz * dz || 1); t = Math.max(0, Math.min(1, t)); const d = Math.hypot(c.x - a[0] - dx * t, c.z - a[1] - dz * t) - hw(L) - c.r; if (d < best) best = d; }
        if (best < 0) { on++; if (ex.length < 4) ex.push([q.type, Math.round(q.x), Math.round(q.z), +best.toFixed(1)]); } }
      return { map: G.mapName, props: n, onRoad: on, ex, errs: window.__errs.slice(0, 3) }; });
    console.log(JSON.stringify(r)); }
  await b.close(); })();
