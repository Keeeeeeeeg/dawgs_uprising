// a Great Clench skirmish (no drawing): boots with no script errors, and nothing from the countryside inside a walled port
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  await p.addInitScript(() => { window.__dawgsTest = true; window.__noRender = true; window.__errs = []; addEventListener('error', e => window.__errs.push(String(e.error && e.error.stack || e.message))); });
  await p.route(/\.(mp3|ogg|wav|mp4)(\?|$)/, r => r.abort());
  const ready = async () => { await p.goto(process.argv[2], { waitUntil: 'load' }); await p.waitForFunction(() => typeof window.startDevtest === 'function' && (!window.DAWGS_LOAD || window.DAWGS_LOAD.ready), null, { timeout: 240000 }); };
  const inB = () => p.waitForFunction(() => window.game && window.game._G && window.__setSpeed && document.getElementById('loadScreen').hidden, null, { timeout: 400000 });
  await ready(); await p.click('#playBtn'); await p.waitForTimeout(500); await p.click('#startGame'); await inB();
  const cfg = await p.evaluate(() => JSON.stringify(window.cfg, (k, v) => typeof v === 'function' ? undefined : v));
  await ready(); await p.evaluate(c => window.bootWithT(Object.assign(JSON.parse(c), { map: 'isthmus', fog: false, _shown: true })), cfg); await inB();
  const out = await p.evaluate(() => { const G = window.game._G(), ports = G.zones.filter(z => z.wall && z.wall.port), S = window.__R.scene;
    const inYard = (x, z) => ports.some(q => { const W = q.wall, c = Math.cos(q.gate || 0), s = Math.sin(q.gate || 0), la = (x - q.x) * c + (z - q.z) * s, lb = (z - q.z) * c - (x - q.x) * s; return la > W.back && la < W.front && lb > -(W.halfL || W.half) && lb < (W.halfR || W.half); });
    let inst = 0; const M = new window.THREE.Matrix4(), V = new window.THREE.Vector3(); const kinds = {};
    S.traverse(o => { if (!o.isInstancedMesh) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); V.setFromMatrixPosition(M); if (inYard(V.x, V.z)) { inst++; {const k=o.geometry.attributes.position.count+'v:'+o.material.type+':'+(o.material.color?o.material.color.getHexString():'')+':'+(o.material.map?'map':'')+':n'+o.count+':'+(o.userData.tile?'tile':'')+(o.parent&&o.parent.type);kinds[k]=(kinds[k]||0)+1;} } } });
    const props = (G.map || {}).props ? G.map.props.filter(q => q.circles.some(c => inYard(c.x, c.z))).map(q => q.type) : 'n/a';
    return { ports: ports.map(z => [z.name, z.wall.back, z.wall.halfR]), instancesInYards: inst, kinds, props, errs: window.__errs.slice(0, 4) }; });
  console.log(JSON.stringify(out)); await b.close(); })();
