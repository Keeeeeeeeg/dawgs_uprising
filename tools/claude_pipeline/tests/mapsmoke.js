// boots each skirmish map (no drawing), runs 15 s at 3x, reports script errors and a few counts.  node mapsmoke.js <url> map1 map2 ...
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const map of process.argv.slice(3)) {
    const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
    await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; const ce = console.error.bind(console);
      console.error = (...a) => { try { window.__errs.push(a.map(x => x && x.stack ? x.stack : String(x)).join(' ').slice(0, 400)); } catch (e) {} ce(...a); };
      addEventListener('error', e => window.__errs.push('uncaught: ' + (e.error && e.error.stack || e.message).slice(0, 400))); });
    await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
    const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
    try {
      await ready(); await p.click('#playBtn'); await p.waitForTimeout(400); await p.click('#startGame'); await inB();
      const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
      await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, map]); await inB();
      const r = await p.evaluate(async () => { const G = window.game._G(); window.__setSpeed(3); const t0 = G.time; await new Promise(r => setTimeout(r, 15000));
        return { t: +(G.time - t0).toFixed(1), zones: G.zones.length, ports: G.zones.filter(z => z.port).length, walledPorts: G.zones.filter(z => z.wall && z.wall.port).length, units: G.units.filter(u => u.alive).length,
          names: G.zones.map(z => z.name).slice(0, 14).join(', ') }; });
      console.log(map, JSON.stringify(r), 'errors', JSON.stringify(await p.evaluate(() => [...new Set(window.__errs)].slice(0, 4))));
    } catch (e) { console.log(map, 'FAILED', String(e).slice(0, 300), JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 4)).catch(() => []))); }
    await p.close(); }
  await b.close(); })();
