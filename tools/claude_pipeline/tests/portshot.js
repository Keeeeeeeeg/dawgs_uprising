// a walled Port on the Great Clench (Ashwick Docks), fog off: its wall/cove/sea-gate numbers, a top view and an oblique view
//   node portshot.js <url> <outprefix> [zone name]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 900), height: +(process.env.H || 640) } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  await ready(); await p.evaluate(c => window.bootWithT(Object.assign(JSON.parse(c), { map: 'isthmus', fog: false, _shown: true })), cfg); await inB();
  const name = process.argv[4] || 'Ashwick Docks';
  const info = await p.evaluate(nm => { window.__setSpeed(0); const G = window.game._G(), z = G.zones.find(q => q.name === nm) || G.zones.find(q => q.wall && q.wall.port);
    if (!z) return null; const W = z.wall || {}, r1 = v => typeof v === 'number' ? +v.toFixed(2) : v;
    const pick = o => o ? Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof v !== 'object' || Array.isArray(v) && v.length < 12).map(([k, v]) => [k, r1(v)])) : null;
    return { name: z.name, x: r1(z.x), z: r1(z.z), y: r1(z.y), r: z.r, gate: r1(z.gate), wall: pick(W), cove: pick(z.cove), seaGate: pick(z.seaGate), plots: z.plots.map(q => [r1(q.x), r1(q.z), q.fac && q.fac.type, q.portSy ? 'sy' : '']),
      walls: !!z.walled, errs: window.__errs.slice(0, 5) }; }, name);
  console.log(JSON.stringify(info));
  if (!info) { await b.close(); return; }
  const views = (process.env.VIEWS || 'top:150:1.5:0,obl:110:.75:2.4').split(',').map(s => s.split(':'));
  for (const [n, d, pitch, yaw] of views) {
    await p.evaluate(([x, z, d, pitch, yaw]) => { window.game._camTo(x, z, d); const c = window.game._cam(); c.pitch = pitch; c.yaw = yaw; }, [info.x + (+process.env.OX || 0), info.z + (+process.env.OZ || 0), +d, +pitch, +yaw]);
    await p.waitForTimeout(4000); await p.screenshot({ path: `${process.argv[3]}_${n}.png`, timeout: 400000 }); console.log('shot', n); }
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
