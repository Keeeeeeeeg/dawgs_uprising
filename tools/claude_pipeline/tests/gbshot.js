// 27.24 gunboat test: a walled Port handed to the player, its Shipyard building a gunboat at once: the boat in the slip, the sail-out
// (emerge 'sail': where it starts and ends, its heading), the unit's Blender model, errors. Shots: in the slip, sailing out, after.
//   node gbtest.js <url> <outprefix>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 900), height: +(process.env.H || 600) } });
  await p.addInitScript(nr => { if (nr) window.__noRender = true; window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); }, !!process.env.NR);
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  await ready(); await p.evaluate(c => window.bootWithT(Object.assign(JSON.parse(c), { map: 'isthmus', fog: false, _shown: true })), cfg); await inB();
  const info = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G();
    const z = G.zones.find(q => q.wall && q.wall.port && q.plots.some(pp => pp.portSy && pp.fac && pp.fac.type === 'dockyard'));
    if (!z) return null; const pl = z.plots.find(q => q.portSy && q.fac && q.fac.type === 'dockyard');
    for (const u of G.units) if (u.alive && u.f !== 0 && Math.hypot(u.x - z.x, u.z - z.z) < (z.r || 30) + 40) { u.hp = 0; }   // clear the garrison (else the yard is contested)
    z.owner = 0; z.threatT = -1e9; pl.fac.prodT = 4; pl.fac.prodI = 0; for (const f of (G.listeners.facility || [])) f(pl, z);
    window.__gbE = []; (G.listeners.emerge = G.listeners.emerge || []).push((u, zz) => { if (zz.id !== z.id) return; const e = u.emerge;
      window.__gbE.push({ id: u.id, type: u.type, k: e.k, fx: +e.fx.toFixed(2), fz: +e.fz.toFixed(2), tx: +e.tx.toFixed(2), tz: +e.tz.toFixed(2), T: +e.T.toFixed(2), ang: +u.ang.toFixed(3), t0: G.time, path: [] }); });
    window.__gbS = setInterval(() => { for (const r of window.__gbE) { const u = G.units.find(q => q.id === r.id); if (u && u.emerge && r.path.length < 40) r.path.push([+(G.time - r.t0).toFixed(2), +u.x.toFixed(2), +u.z.toFixed(2), +G.unitY(u).toFixed(2), +Math.hypot(u.vx || 0, u.vz || 0).toFixed(2)]); } }, 100);
    window.__gb = { zid: z.id, pi: pl.i }; window.__gbHold = setInterval(() => { z.threatT = -1e9; }, 20);   // (the test: nothing pauses the yard)
    return { name: z.name, x: z.x, z: z.z, px: +pl.x.toFixed(2), pz: +pl.z.toFixed(2), py: pl.y, water: pl.water, vtex: !!(window.VTEX && window.VTEX.boat) }; });
  console.log(JSON.stringify(info)); if (!info) { await b.close(); return; }
  const dx = info.water.x - info.px, dz = info.water.z - info.pz, L = Math.hypot(dx, dz);
  const cx = info.px + dx / L * (+process.env.CK || 7), cz = info.pz + dz / L * (+process.env.CK || 7);
  await p.addStyleTag({ content: 'body *:not(canvas){visibility:hidden !important}' });   // the shots: the 3D view only
  await p.evaluate(([x, z, d, pi, ya]) => { window.game._camTo(x, z, d); const c = window.game._cam(); c.pitch = pi; c.yaw = ya; }, [cx, cz, +(process.env.CD || 30), +(process.env.CP || .62), +(process.env.CY || 2.6)]);
  await p.waitForTimeout(6000); await p.screenshot({ path: `${process.argv[3]}_slip.png`, timeout: 400000 }); console.log('shot slip');
  await p.evaluate(() => window.__setSpeed(1));
  // freeze half way out of the slip
  await p.waitForFunction(() => { const G = window.game._G(), u = G.units.find(q => q.alive && q.type === 'boat' && q.emerge && q.emerge.zid === window.__gb.zid);
    if (u && u.emerge.t > u.emerge.T * .5) { window.__setSpeed(0); window.__gbU = u.id; return true; } return false; }, null, { timeout: 900000, polling: 30 });
  console.log('emerges', await p.evaluate(() => JSON.stringify(window.__gbE.map(r => Object.assign({}, r, { path: r.path.length })))));
  await p.waitForTimeout(3000); await p.screenshot({ path: `${process.argv[3]}_sail.png`, timeout: 400000 }); console.log('shot sail');
  await p.evaluate(() => { window.__gbT = window.game._G().time; window.__setSpeed(1); });
  await p.waitForFunction(() => { const G = window.game._G(); if (G.time > window.__gbT + 4.2) { window.__setSpeed(0); return true; } return false; }, null, { timeout: 900000, polling: 30 });
  await p.waitForTimeout(3000); await p.screenshot({ path: `${process.argv[3]}_after.png`, timeout: 400000 }); console.log('shot after');
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
