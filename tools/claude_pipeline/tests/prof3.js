// node prof.js <url>: the quick test's Devtest battle (drawing off), CPU-profiled for 12 s at 3x; top functions by self time
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort()); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 });
  await p.evaluate(() => window.startDevtest()); await p.waitForFunction(() => window.game && window.game._G && window.__setSpeed, null, { timeout: 240000 });
  await p.waitForTimeout(2000);
  await p.evaluate(() => { const G = window.game._G(), act = window.game._act, c = window.game._cam();
    const types = Object.keys(G.UTYPES).filter(k => { const t = G.UTYPES[k]; return !t.noRecruit && !t.static && !t.cvsys && !t.mange && t.cost > 0; });
    for (const [i, t] of types.entries()) for (const en of [false, true]) act({ k: 'devspawn', type: t, x: c.x + (i % 8 - 4) * 12, z: c.z + (en ? 90 : 40) + Math.floor(i / 8) * 10, n: 2, enemy: en, attack: en });
    window.__setSpeed(3); });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const g0 = await p.evaluate(() => window.game._G().time); await cdp.send('Profiler.start'); await p.waitForTimeout(12000);
  const { profile } = await cdp.send('Profiler.stop'); const g1 = await p.evaluate(() => window.game._G().time);
  const self = {}, dt = profile.timeDeltas, byId = {}; profile.nodes.forEach(n => byId[n.id] = n);
  const cnt = {}; profile.samples.forEach((s, i) => cnt[s] = (cnt[s] || 0) + (dt[i] || 0));
  let tot = 0; for (const id in cnt) { const n = byId[id], cf = n.callFrame, k = (cf.functionName || '(anon)') + ' ' + cf.url.split('/').pop().split('?')[0] + ':' + (cf.lineNumber + 1) + ':' + cf.columnNumber; self[k] = (self[k] || 0) + cnt[id]; tot += cnt[id]; }
  console.log('game seconds in 12 s:', (g1 - g0).toFixed(1));
  const par = {}; profile.nodes.forEach(n => (n.children || []).forEach(c => par[c] = n.id));
  const nm = id => { const cf = byId[id].callFrame; return (cf.functionName || '(anon)') + ':' + (cf.lineNumber + 1); };
  const sub = {}; const tsum = id => (cnt[id] || 0) + (byId[id].children || []).reduce((s, c) => s + tsum(c), 0);
  profile.nodes.forEach(n => { if (n.callFrame.functionName === 'findPath' && !(byId[par[n.id]] && byId[par[n.id]].callFrame.functionName === 'findPath')) {
    let chain = [], q = par[n.id]; for (let k = 0; k < 4 && q; k++) { chain.push(nm(q)); q = par[q]; }
    const key = chain.join(' < '); sub[key] = (sub[key] || 0) + tsum(n.id); } });
  Object.entries(sub).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, v]) => console.log('findPath ' + (v / tot * 100).toFixed(1) + '% from ' + k));
  Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log((v / tot * 100).toFixed(1).padStart(5) + '%  ' + k));
  await b.close(); })();
