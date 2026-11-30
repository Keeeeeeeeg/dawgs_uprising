// fog of war diagnosis: one battle, one camera, several variants of the scene (normal, no sun shadows, no fog veil,
// fog veil drawn without the depth test), each screenshotted
//   node fogdiag.js <url> <outprefix> <map id> <dx> <dz> <dist>
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const [url, out, map, dx, dz, dist] = process.argv.slice(2);
  const ready = async () => { await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 600000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  if (map) { const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
    await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, map]); await inB(); }
  const info = await p.evaluate(([dx, dz, dist]) => { window.__setSpeed(0); const G = window.game._G(); const me = G.factions.findIndex(f => f.player);
    const hq = G.zones.find(z => z.owner === me && (z.type === 'hq' || z.hq)) || G.zones.find(z => z.owner === me);
    window.game._camTo(hq.x + dx, hq.z + dz, dist); const c = window.game._cam(); c.pitch = .95;
    const sc = window.dawgsR.scene; let fog = null, sun = null; const W = G.VGW * 4;
    sc.traverse(o => { if (o.isMesh && o.renderOrder === 2 && o.material && o.material.map && o.material.map.image && o.material.map.image.width === W) fog = o; if (o.isDirectionalLight && o.castShadow) sun = o; });
    window.__FOGM = fog; window.__SUN = sun; return { map: G.mapName, fogFound: !!fog, sun: !!sun, hq: [hq.x, hq.z] }; }, [+dx, +dz, +dist]);
  console.log(JSON.stringify(info));
  const shot = async n => { await p.waitForTimeout(2500); await p.screenshot({ path: `${out}_${n}.png`, timeout: 300000, clip: { x: 0, y: 0, width: 1000, height: 440 } }); };
  await shot('a_normal');
  await p.evaluate(() => { const m = window.__FOGM.material; window.__FM0 = { map: m.map, color: m.color.clone(), op: m.opacity }; m.map = null; m.color.set(0xff00ff); m.opacity = .85; m.needsUpdate = true; }); await shot('b_magenta');
  await p.evaluate(() => { window.__FOGM.position.y = .6; window.__FOGM.updateMatrixWorld(); }); await shot('c_magenta_up06');
  await p.evaluate(() => { window.__FOGM.position.y = 0; window.__FOGM.visible = false; }); await shot('d_nofog');
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5)))); await b.close(); })();
