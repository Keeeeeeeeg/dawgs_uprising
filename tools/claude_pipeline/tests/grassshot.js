// close look at a country road and its verge (ground cover, props): node grassshot.js <url> <out.png> <map> [road index] [fraction]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
  await p.addInitScript(() => { window.__dawgsTest = true; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 300000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  await ready(); await p.evaluate(([c, m]) => window.bootWithT(Object.assign(JSON.parse(c), { map: m, _shown: true })), [cfg, process.argv[4]]); await inB();
  const at = await p.evaluate(([ri, f]) => { window.__setSpeed(0); const T = window.game._transit(); const R = T.roads.slice().sort((a, b) => b.len - a.len)[ri | 0]; const s = R.len * f;
    let lo = 0; while (lo < R.cum.length - 2 && R.cum[lo + 1] < s) lo++; const a = R.pts[lo], c = R.pts[lo + 1], t = (s - R.cum[lo]) / ((R.cum[lo + 1] - R.cum[lo]) || 1);
    const x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; window.game._camTo(x, z, 20); const cam = window.game._cam(); cam.pitch = .75; cam.yaw = Math.atan2(c[1] - a[1], c[0] - a[0]); return [x, z]; }, [+(process.argv[5] || 0), +(process.argv[6] || .5)]);
  await p.waitForTimeout(6000); await p.screenshot({ path: process.argv[3], timeout: 300000 }); console.log(JSON.stringify(at)); await b.close(); })();
