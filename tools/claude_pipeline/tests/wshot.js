// node wshot.js <url> <outdir>: Great Isthmus, views of Crossway's wall, plus a layout check
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW||1000), height: +(process.env.VH||640) } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('pageerror:', String(e.stack || e).slice(0, 600)));
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.bootWithT === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.bootWithT({ map: 'isthmus', mode: 'teams', fog: false, ai: [{ p: 1, team: 1, diff: 'normal' }, { p: 2, team: 2, diff: 'normal' }, { p: 3, team: 2, diff: 'normal' }] }));
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.evaluate(() => window.__setSpeed(0)); await p.waitForTimeout(3000);
  const info = await p.evaluate(() => { const G = window.game._G(), z = G.zones.find(o => o.name === 'Crossway'), W = z.wall;
    const cs = G.city.filter(c => c.zone === z.id), g = z.gate || 0, loc = (x, y) => { const dx = x - z.x, dz = y - z.z; return [dx * Math.cos(g) + dz * Math.sin(g), dz * Math.cos(g) - dx * Math.sin(g)]; };
    let maxR = 0, minGap = 1e9; for (const c of cs) { const [a, bb] = loc(c.x, c.z); let od = -1e9; for (let q = 0; q < W.n; q++) od = Math.max(od, a * Math.cos(q / W.n * 6.2832) + bb * Math.sin(q / W.n * 6.2832)); maxR = Math.max(maxR, Math.hypot(a, bb) + c.br); minGap = Math.min(minGap, W.ap - W.inner - (od + c.br)); }
    const st = G.streets.filter(s => s.zone === z.id).map(s => s.pts.map(q => q.map(v => Math.round(v))));
    return { gate: g, n: W.n, ap: W.ap, big: !!z.bigWall, city: cs.length, maxR, minGap, yard: z.yard.length, cells: z.wallCells.length, streets: st, others: G.zones.filter(o => o.wall && o.wall.mega).map(o => o.name + ':' + o.wall.n) }; });
  console.log(JSON.stringify(info));
  const views = (process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [['top', 0, 0, 260, 1.5, 0], ['oblique', 0, 0, 200, .75, .6], ['gate', 70, 0, 70, .55, -1.2], ['wall', -40, 60, 60, .5, 2.6]]);
  for (const [n, x, z, d, pitch, yaw] of views) { await p.evaluate(([x, z, d, pitch, yaw]) => { const c = window.game._cam(); window.game._camTo(x, z, d); c.pitch = pitch; c.yaw = yaw; }, [x, z, d, pitch, yaw]); await p.waitForTimeout(3000); await p.screenshot({ path: process.argv[3] + '/' + n + '.png', timeout: 240000 }); console.log('shot', n); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  await b.close(); })();
