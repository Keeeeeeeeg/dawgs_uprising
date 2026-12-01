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
  const info = await p.evaluate(() => { window.__setSpeed(0); const G = window.game._G(), PF = G._pf, pass = PF.pass(), T = window.game._transit();
    const out = [];
    for (const z of G.zones) { const W = z.wall; if (!W || !W.port) continue; const gB = W.gateB || 0;
      const WL = (x, zz) => { const g = z.gate || 0, c = Math.cos(g), sn = Math.sin(g), dx = x - z.x, dz = zz - z.z; return [dx * c + dz * sn, dz * c - dx * sn]; }, Wd = (a, b) => G.wallWorld(z, a, b), r1 = v => +v.toFixed(1);
      const cellOpen = (a, b) => { const p = Wd(a, b), c = PF.cellOf(p.x, p.z); return c >= 0 ? pass[c] : -1; };
      const lane = [W.front + 2, W.front + W.thick / 2, W.front - 1].map(a => cellOpen(a, gB)), old = [W.front + W.thick / 2].map(a => cellOpen(a, 0));
      const gp = Wd(W.front + .4, gB), gu = z.gateU ? [r1(z.gateU.x - gp.x), r1(z.gateU.z - gp.z)] : null;
      const sts = G.streets.filter(q => q.zone === z.id && !q.quay).map(q => q.pts.slice(0, 3).map(([x, zz]) => { const l = WL(x, zz); return [r1(l[0]), r1(l[1])]; }).concat([q.pts.length]));
      const gw = Wd(W.front + W.thick, gB); let road = null;
      for (const rd of (T.roads || [])) { const P = rd.pts || rd; if (!P || !P.length) continue; for (const e of P) { const ex = e.x != null ? e.x : e[0], ez = e.z != null ? e.z : e[1], d = Math.hypot(ex - gw.x, ez - gw.z); if (!road || d < road) road = d; } }
      out.push({ name: z.name, owner: z.owner, gateB: gB, lane, oldGate: old, gateUnitOff: gu, streets: sts, roadEndToGate: road == null ? null : r1(road) }); }
    return out; });
  console.log(JSON.stringify(info, null, 0).replace(/},{/g, '},\n{'));
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
