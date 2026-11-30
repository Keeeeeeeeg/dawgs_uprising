// the main menu as a player sees it (menu backdrop on), at a desktop and a phone size
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h, n] of [[1440, 860, 'desk'], [390, 760, 'phone']]) { const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/menu-backdrop\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2], { waitUntil: 'load', timeout: 240000 }); await p.waitForFunction(() => !document.getElementById('mainMenu').hidden, null, { timeout: 240000 });
    await p.waitForTimeout(6000); const f = await p.evaluate(() => [...document.fonts].filter(x => /Saira/.test(x.family)).map(x => x.family + ':' + x.status));
    console.log(n, JSON.stringify(f)); await p.screenshot({ path: process.argv[3] + '_' + n + '.png', timeout: 300000 }); await p.close(); }
  await b.close(); })();
