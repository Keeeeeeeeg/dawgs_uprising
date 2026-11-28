// node wheeltest.js <url> <outdir>: Devtest; drive the rover and the AA vehicles, read their wheels' spin and springs
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 680 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function', null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2500);
  const info = await p.evaluate(() => { const G = window.game._G(), act = window.game._act, c = window.game._cam(), ME = window.__ME();
    const want = ['rover', 'flak', 'qaa', 'sam', 'aagun']; const have = want.filter(t => G.UTYPES[t]);
    have.forEach((t, i) => act({ k: 'devspawn', type: t, x: c.x - 30 + i * 15, z: c.z + 40, n: 1, enemy: false }));
    return { have, all: Object.keys(G.UTYPES).filter(k => /aa|sam|flak|rov/i.test(k)) }; });
  console.log('types', JSON.stringify(info));
  await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => { const G = window.game._G(), M = window.game._meshes(), ME = window.__ME(), out = [];
    for (const u of G.units) { if (!u.alive || u.f !== ME) continue; const m = M.get(u.id); if (!m) continue; const W = m.userData.wheels && m.userData.wheels.length ? m.userData.wheels : m.userData.rwh;
      if (!W || !W.length) continue; out.push({ id: u.id, type: u.type, n: W.length, roll: W[0].userData.roll, rz: W.map(g => +(g.userData.sp ? g.userData.sp.rotation.z : 0).toFixed(2)), sy: W.map(g => +g.userData.s.toFixed(3)), x: +u.x.toFixed(1), z: +u.z.toFixed(1) }); }
    return out; });
  const a = await read(); console.log('before', JSON.stringify(a));
  // drive: forward 60 m, then the camera follows
  await p.evaluate(ids => { const act = window.game._act, c = window.game._cam(); act({ k: 'order', kind: 'move', ids, a: c.x + 10, b: c.z + 120 }); window.__setSpeed(1); }, a.map(o => o.id));
  for (let k = 0; k < 4; k++) { await p.waitForTimeout(2500); const r = a.length ? await p.evaluate(id => { const u = window.game._G().units.find(u => u.id === id); return u && [u.x, u.z]; }, a[0].id) : null; if (r) await p.evaluate(([x, z]) => window.game._camTo(x, z, 16), r); }
  const bb = await read(); console.log('after', JSON.stringify(bb));
  await p.screenshot({ path: process.argv[3] + '/wheels_drive.png', timeout: 240000 }).catch(e=>console.log('shot failed'));
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
