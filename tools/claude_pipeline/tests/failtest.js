// a battle that fails while it is being built: make the last step of Devtest's build throw once, then play a normal Devtest,
// leave it, GC, and count the THREE scenes still alive (the menu backdrop's own scene is 1)
//   node failtest.js <url>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.addInitScript(() => { window.__dawgsTest = false; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.message)));
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { if (f && f.name === 'frame' && window.__failNext) { window.__failNext = 0; throw new Error('test: build failed'); } return raf.call(this, f); }; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const cdp = await p.context().newCDPSession(p);
  await p.goto(url, { waitUntil: 'load', timeout: 240000 });
  await p.waitForFunction(() => (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready) && document.getElementById('devBtn'), null, { timeout: 240000 });
  const scenes = async () => { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(400); await cdp.send('HeapProfiler.collectGarbage');
    const { result } = await cdp.send('Runtime.evaluate', { expression: 'THREE.Scene.prototype', objectGroup: 'probe' }); const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId, objectGroup: 'probe' });
    const { result: n } = await cdp.send('Runtime.callFunctionOn', { objectId: objects.objectId, functionDeclaration: 'function(){return this.length}', returnByValue: true }); await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'probe' }); return n.value; };
  const out = { menu: await scenes() };
  // 1. the failed build
  await p.evaluate(() => { window.__failNext = 1; document.getElementById('devBtn').click(); });
  await p.waitForFunction(() => document.getElementById('loadScreen').hidden && !window.__failNext, null, { timeout: 600000, polling: 1000 });
  await p.waitForTimeout(3000);
  out.afterFail = await scenes(); out.errAfterFail = await p.evaluate(() => window.__errs.slice(-2));
  // 2. a normal battle after it: it must work (the HUD's pause button opens the pause menu)
  await p.evaluate(() => document.getElementById('devBtn').click());
  await p.waitForFunction(() => !document.body.classList.contains('inmenu') && document.getElementById('loadScreen').hidden, null, { timeout: 600000, polling: 1000 });
  await p.waitForTimeout(4000);
  out.inBattle = await scenes();
  await p.evaluate(() => document.getElementById('setBtn').click()); await p.waitForTimeout(600);
  out.pauseMenuOpened = await p.evaluate(() => { const q = document.getElementById('quitBtn'); return !!q && q.offsetParent !== null; });
  await p.evaluate(() => document.getElementById('quitBtn').click()); await p.waitForTimeout(8000);
  out.afterQuit = await scenes(); out.menuShown = await p.evaluate(() => !document.getElementById('mainMenu').hidden);
  out.errs = await p.evaluate(() => window.__errs.slice(0, 4));
  console.log(JSON.stringify(out));
  await b.close();
})();
