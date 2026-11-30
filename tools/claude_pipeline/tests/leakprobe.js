// memory over several battles in one page: start a battle, leave it for the main menu, force a GC, and count what's still alive
// (the query results are released each time: an inspector handle on them would keep the objects alive and inflate the next count)
//   node leakprobe.js <url> [devtest|<map id>] [battles]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], which = process.argv[3] || 'devtest', N = +(process.argv[4] || 3);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.addInitScript(() => { window.__dawgsTest = !!window.__wantTest; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const cdp = await p.context().newCDPSession(p);
  const ready = async () => { await p.goto(url, { waitUntil: 'load', timeout: 240000 }); await p.waitForFunction(() => (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready) && document.getElementById('devBtn'), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => !document.body.classList.contains('inmenu') && document.getElementById('loadScreen').hidden, null, { timeout: 600000, polling: 1000 });
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(500); await cdp.send('HeapProfiler.collectGarbage');
    const u = await cdp.send('Runtime.getHeapUsage'); return Math.round(u.usedSize / 1048576); };
  const count = async ctor => { try { const { result } = await cdp.send('Runtime.evaluate', { expression: ctor + '.prototype', objectGroup: 'probe' }); if (!result.objectId) return -1;
      const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId, objectGroup: 'probe' }); const { result: n } = await cdp.send('Runtime.callFunctionOn', { objectId: objects.objectId, functionDeclaration: 'function(){return this.length}', returnByValue: true });
      await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'probe' }); return n.value; } catch (e) { return 'err ' + e.message.slice(0, 60); } };
  await ready();
  let cfg = null;
  if (which !== 'devtest') { await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
    cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v)); await ready(); }
  const out = [{ at: 'menu', heap: await heap(), scenes: await count('THREE.Scene'), meshes: await count('THREE.Mesh') }];
  for (let k = 1; k <= N; k++) {
    if (which === 'devtest') await p.evaluate(() => document.getElementById('devBtn').click());
    else await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, which]);
    await inB(); await p.waitForTimeout(4000);
    const inBattle = await heap();
    // leave it: pause menu, Main menu
    await p.evaluate(() => { document.getElementById('setBtn').click(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { document.getElementById('quitBtn').click(); }); await p.waitForTimeout(6000);   // pending thumbnails (toBlob) finish
    const menuShown = await p.evaluate(() => !document.getElementById('mainMenu').hidden);
    out.push({ battle: k, inBattle, afterQuit: await heap(), menuShown, scenes: await count('THREE.Scene'), meshes: await count('THREE.Mesh'), geos: await count('THREE.BufferGeometry') });
    console.log(JSON.stringify(out[out.length - 1]));
  }
  console.log(JSON.stringify({ url, which, out, errs: await p.evaluate(() => window.__errs.slice(0, 3)) }));
  await b.close();
})();
