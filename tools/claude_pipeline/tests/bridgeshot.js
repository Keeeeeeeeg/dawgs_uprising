// each road bridge in a battle: where the road meets its two ends (offset from the bridge axis), plus screenshots of both ends
//   node bridgeshot.js <url> <outprefix> [devtest|<map id>]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const which = process.argv[4] || 'devtest';
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  await ready();
  if (which === 'devtest') { await p.evaluate(() => window.startDevtest()); await inB(); }
  else { await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
    const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
    await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, which]); await inB(); }
  const info = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(), T = window.game._transit(), out = [];
    for (const n of G.bridges || []) { if (n.s0 == null) continue; const [ax, az] = n.a, [bx, bz] = n.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
      const ends = [n.high ? n.r0 : n.s0 - 6, n.high ? n.r1 : n.s1 + 6].map(s => ({ x: ax + ux * s, z: az + uz * s, s }));
      const e = ends.map(E => { let best = 1e9, bp = null; for (const R of T.roads) for (let s0 = 0; s0 <= R.len; s0 += 1) { const i = R.cum.findIndex(c => c > s0); const k = Math.max(0, (i < 0 ? R.pts.length - 1 : i) - 1), a = R.pts[k], c = R.pts[Math.min(R.pts.length - 1, k + 1)], sg = (R.cum[k + 1] - R.cum[k]) || 1, t = Math.min(1, Math.max(0, (s0 - R.cum[k]) / sg)), x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, d = Math.hypot(x - E.x, z - E.z); if (d < best) { best = d; bp = { x, z, lat: (x - ax) * nx + (z - az) * nz }; } } return { end: [Math.round(E.x), Math.round(E.z)], road: bp && [Math.round(bp.x), Math.round(bp.z)], dist: +best.toFixed(1), lateral: bp && +bp.lat.toFixed(1) }; });
      out.push({ a: n.a, b: n.b, high: !!n.high, s0: n.s0, s1: n.s1, ends: e }); }
    return { map: G.mapName, roads: T.roads.length, bridges: out }; });
  console.log(JSON.stringify(info));
  let k = 0;
  for (const B of info.bridges.slice(0, 3)) for (const E of B.ends) { const [x, z] = E.end;
    await p.evaluate(([x, z, a, b]) => { window.game._camTo(x, z, 48); const c = window.game._cam(); c.pitch = 0.95; c.yaw = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; }, [x, z, B.a, B.b]);
    await p.waitForTimeout(4000); await p.screenshot({ path: `${process.argv[3]}_${k++}.png`, timeout: 300000 }); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
