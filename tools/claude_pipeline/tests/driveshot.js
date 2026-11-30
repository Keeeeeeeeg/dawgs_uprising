// building driveways that cross a map road: finds every building whose straight line back to its base crosses a road, prints them,
// and screenshots the crossings (top-down-ish, looking along the driveway)
//   node driveshot.js <url> <outprefix> [devtest|<map id>] [maxShots] [simSeconds]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const which = process.argv[4] || 'devtest', maxShots = +(process.argv[5] || 4), simS = +(process.argv[6] || 0);
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  await ready();
  if (which === 'devtest') { await p.evaluate(() => window.startDevtest()); await inB(); }
  else { await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
    const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
    await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, which]); await inB(); }
  if (simS) { await p.evaluate(() => window.__setSpeed(8)); await p.waitForTimeout(simS * 1000); }
  const info = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(), T = window.game._transit(), out = [];
    const hw = R => R.rt === 'highway' ? 6.2 : R.rt === 'dirt' ? 2.3 : 3.1;
    const roadD = (x, z) => { let best = 1e9; for (const R of T.roads) { const P = R.pts; for (let k = 1; k < P.length; k++) { const [ax, az] = P[k - 1], [bx, bz] = P[k], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(ax + dx * t - x, az + dz * t - z) - hw(R); if (d < best) best = d; } } return best; };
    for (const z of G.zones) { if (!z.wall || !z.plots) continue;
      for (const q of z.plots) { if (q.gone || !q.fac) continue; const d0 = Math.hypot(q.x - z.x, q.z - z.z); let on = 0, first = null;
        for (let t = 0; t < 1; t += 1 / d0) { const x = q.x + (z.x - q.x) * t, zz = q.z + (z.z - q.z) * t; if (roadD(x, zz) < 0) { on++; if (!first) first = [x, zz]; } }
        if (on) out.push({ zone: z.id, plot: q.i, x: +q.x.toFixed(1), z: +q.z.toFixed(1), zx: +z.x.toFixed(1), zz: +z.z.toFixed(1), onRoad: on, at: first.map(v => +v.toFixed(1)) }); } }
    const inf = window.game._inf ? window.game._inf() : null;
    return { map: G.mapName, roads: T.roads.length, crossings: out, inf: inf ? Object.fromEntries(Object.entries(inf.z).map(([k, v]) => [k, v && v.stat])) : null }; });
  console.log(JSON.stringify(info));
  let k = 0;
  const D = +(process.env.CAMD || 40), PITCH = +(process.env.PITCH || 1.0), only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
  const OFF = +(process.env.OFF || 0);
  for (const C of info.crossings.filter((c, i) => !only || only.includes(i)).slice(0, maxShots)) { const dl = Math.hypot(C.zx - C.x, C.zz - C.z), x = C.at[0] + (C.zx - C.x) / dl * OFF, z = C.at[1] + (C.zz - C.z) / dl * OFF;
    await p.evaluate(([x, z, C, D, PITCH]) => { window.game._camTo(x, z, D); const c = window.game._cam(); c.pitch = PITCH; c.yaw = Math.atan2(C.zz - C.z, C.zx - C.x) + Math.PI / 2; }, [x, z, C, D, PITCH]);
    await p.waitForTimeout(4000); await p.screenshot({ path: `${process.argv[3]}_${k++}.png`, timeout: 300000, clip: { x: 0, y: 60, width: 1000, height: 430 } }); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
