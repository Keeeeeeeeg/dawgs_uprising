// (26.93) a big group move forms up on the unit nearest the destination; units head in at full speed (also after the column sets off)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { const G = window.game._G(), act = window.game._act, c = window.game._cam(), ME = window.__ME();
    const x = c.x + 20, z = c.z + 50; act({ k: 'devspawn', type: 'rifle', x, z, n: 10, enemy: false }); act({ k: 'devspawn', type: 'ltank', x: x + 12, z: z + 6, n: 4, enemy: false });
    act({ k: 'devspawn', type: 'htank', x: x - 30, z: z - 20, n: 1, enemy: false });          // a slow straggler far behind
    act({ k: 'devspawn', type: 'mtank', x: x + 34, z: z + 22, n: 1, enemy: false });          // out in front: the closest to the goal
    const near = (u, d) => Math.hypot(u.x - x, u.z - z) < d;
    const ids = G.units.filter(u => u.alive && u.f === ME && ['rifle', 'ltank', 'htank', 'mtank'].includes(u.type) && near(u, 60)).map(u => u.id);
    const gx = x + 110, gz = z + 70, lead = ids.map(i => G.units.find(u => u.id === i)).sort((a, b) => Math.hypot(a.x - gx, a.z - gz) - Math.hypot(b.x - gx, b.z - gz))[0];
    act({ k: 'order', kind: 'move', ids, a: gx, b: gz }); window.game._sel(ids); window.__setSpeed(3);
    const F = (G._forms || []).slice(-1)[0]; window.__F = F; window.__ids = ids;
    return { n: ids.length, forms: (G._forms || []).length, lead: [lead.type, +lead.x.toFixed(1), +lead.z.toFixed(1)], anchor: F && [+F.ax.toFixed(1), +F.az.toFixed(1)], x, z }; });
  console.log(JSON.stringify(r));
  const samp = async () => p.evaluate(() => { const G = window.game._G(), F = window.__F; const us = window.__ids.map(i => G.units.find(u => u.id === i)).filter(u => u && u.alive);
    const row = t => us.filter(u => u.type === t).map(u => ({ sp: +Math.hypot(u.vx || 0, u.vz || 0).toFixed(2), max: u.def.speed, capV: u.capV == null ? null : +u.capV.toFixed(2), j: !!(F.joined && F.joined[u.id]) }));
    return { t: +G.time.toFixed(1), phase: F.phase, ax: [+F.ax.toFixed(1), +F.az.toFixed(1)], ready: Object.keys(F.joined || {}).length, htank: row('htank'), ltank: row('ltank').slice(0, 2), rifle: row('rifle').slice(0, 2), mtank: row('mtank') }; });
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(2500); console.log(JSON.stringify(await samp())); }
  await p.evaluate(() => window.__setSpeed(0));
  await p.evaluate(([x, z]) => { window.game._camTo(x + 30, z + 20, 70); const c = window.game._cam(); c.pitch = .95; }, [r.x, r.z]);
  await p.waitForTimeout(2500); await p.screenshot({ path: process.argv[3] + '/gather3.png', timeout: 300000 });
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
