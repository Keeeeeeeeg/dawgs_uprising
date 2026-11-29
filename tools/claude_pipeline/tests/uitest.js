// UI check: Devtest, rovers selected, Build panel on Fortification, at several window sizes. Reports quick-action strip overflow,
// card label overflow, and screenshots the bottom bar and the right/left panels.
const { chromium } = require('playwright');
(async () => { const url = process.argv[2], out = process.argv[3], sizes = (process.argv[4] || '1920x1080,1366x768,1280x720,1100x700,900x640').split(',');
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 240000 });
  await p.waitForTimeout(25000);   // thumbnails render in idle time
  await p.evaluate(() => { document.getElementById('bBld').click(); });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const c = document.querySelector('.cbcat[data-cat="fort"]'); if (c) c.click(); });
  await p.waitForTimeout(3000);
  for (const s of sizes) { const [w, h] = s.split('x').map(Number); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const g = document.querySelector('.gstrip'), q = e => e.getBoundingClientRect();
      const gr = q(g), btn = [...g.children].map(e => { const b = q(e); return [e.id || e.textContent.trim().slice(0, 12), Math.round(b.left), Math.round(b.right), b.right <= gr.right + 1 && b.left >= gr.left - 1 && b.width > 0]; });
      const names = [...document.querySelectorAll('#cardGrid .cb .n')].map(n => [n.textContent, n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1, Math.round(n.clientWidth)]);
      const imgs = [...document.querySelectorAll('#cardGrid .cb')].map(c => [c.querySelector('.n') && c.querySelector('.n').textContent, !!c.querySelector('img.uth')]);
      return { strip: { w: Math.round(gr.width), sw: g.scrollWidth, cw: g.clientWidth, hidden: btn.filter(x => !x[3]).map(x => x[0]) }, names: names.filter(n => n[1]), imgs, cat: !!document.querySelector('.cbcat[aria-pressed="true"]') }; });
    console.log(s, JSON.stringify(r));
    await p.screenshot({ path: `${out}_${s}.png`, clip: { x: 0, y: Math.max(0, h - 330), width: w, height: Math.min(330, h) }, timeout: 300000 }); }
  await p.setViewportSize({ width: 1600, height: 900 }); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}_right.png`, clip: { x: 1600 - 380, y: 0, width: 380, height: 200 }, timeout: 300000 });
  console.log('errors', JSON.stringify(await p.evaluate(() => window.__errs.slice(0, 5))));
  await b.close(); })();
