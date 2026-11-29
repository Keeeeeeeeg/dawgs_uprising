// the new Flamethrower Emplacement in a Devtest battle: spawn one, look close, then an enemy squad in its reach: the turret turns, the flame stream leaves the nozzle
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); const ce = console.error.bind(console); console.error = (...a) => { window.__errs.push(a.map(String).join(' ').slice(0, 300)); ce(...a); }; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest());
  await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 }); await p.waitForTimeout(2000);
  const info = await p.evaluate(async () => { const G = window.game._G(), act = window.game._act, c = window.game._cam(), out = {};
    window.__setSpeed(1); out.hasVK = !!(window.VTEX && window.VTEX.flamer);
    out.r1 = act({ k: 'devspawn', type: 'flamer', x: c.x, z: c.z, n: 1, enemy: false });
    const fl = G.units.filter(u => u.type === 'flamer' && u.alive).pop(); out.fl = fl && { x: fl.x, z: fl.z, ang: fl.ang, f: fl.f, plot: !!fl.plot, me: G.me, ME: window.ME }; out.n = G.units.filter(u => u.type === 'flamer').length;
    window.__fl = fl; return out; });
  console.log(JSON.stringify(info));
  await p.evaluate(() => { const f = window.__fl; window.game._camTo(f.x + Math.cos(f.ang) * 2, f.z + Math.sin(f.ang) * 2, 17); });
  await p.waitForTimeout(5000); await p.screenshot({ path: process.argv[3] + '_a.png', timeout: 300000 });
  const r2 = await p.evaluate(async () => { const G = window.game._G(), act = window.game._act, f = window.__fl;
    const ex = f.x + Math.cos(f.ang + .5) * 9, ez = f.z + Math.sin(f.ang + .5) * 9; window.__ex = [ex, ez]; act({ k: 'devspawn', type: 'rifle', x: ex, z: ez, n: 2, enemy: f.f === 0, attack: false });
    for (let i = 0; i < 40 && !(f.target); i++) await new Promise(r => setTimeout(r, 250));
    await new Promise(r => setTimeout(r, 600));
    const J = window.__JETS && window.__JETS.get(f.id), out = { ang: f.ang, tgt: !!f.target, jet: !!J, x: +f.x.toFixed(2), z: +f.z.toFixed(2), h: +G.heightAt(f.x, f.z).toFixed(2) };
    if (J) { const A = J.m.material.uniforms.A.value, B = J.m.material.uniforms.B.value; out.k = +J.k.toFixed(2); out.A = [A.x, A.y, A.z].map(v => +v.toFixed(2)); out.B = [B.x, B.y, B.z].map(v => +v.toFixed(2)); }
    return out; });
  console.log(JSON.stringify(r2));
  await p.screenshot({ path: process.argv[3] + '_b.png', timeout: 300000 });
  await p.screenshot({ path: process.argv[3] + '_c.png', timeout: 300000 });
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  await b.close(); })();
